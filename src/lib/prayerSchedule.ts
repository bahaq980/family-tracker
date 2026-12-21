import type { AppSettings, KyrgyzCityId, Madhhab, PrayerEntry, PrayerKey } from '../types';
import { PRAYERS } from './constants';

export interface CityInfo {
  id: Exclude<KyrgyzCityId, 'custom'> | string;
  nameKy: string;
  nameRu: string;
  lat: number;
  lng: number;
  timeZone: string;
}

export const KYRGYZ_CITIES: CityInfo[] = [
  { id: 'bishkek', nameKy: 'Бишкек', nameRu: 'Бишкек', lat: 42.8746, lng: 74.5698, timeZone: 'Asia/Bishkek' },
  { id: 'osh', nameKy: 'Ош', nameRu: 'Ош', lat: 40.5283, lng: 72.7985, timeZone: 'Asia/Bishkek' },
  { id: 'cholpon-ata', nameKy: 'Чолпон-Ата', nameRu: 'Чолпон-Ата', lat: 42.6494, lng: 77.0853, timeZone: 'Asia/Bishkek' },
  { id: 'karakol', nameKy: 'Каракол', nameRu: 'Каракол', lat: 42.4907, lng: 78.3936, timeZone: 'Asia/Bishkek' },
  { id: 'jalal-abad', nameKy: 'Жалал-Абад', nameRu: 'Джалал-Абад', lat: 40.9333, lng: 73.0, timeZone: 'Asia/Bishkek' },
  { id: 'naryn', nameKy: 'Нарын', nameRu: 'Нарын', lat: 41.4287, lng: 75.9911, timeZone: 'Asia/Bishkek' },
  { id: 'talas', nameKy: 'Талас', nameRu: 'Талас', lat: 42.5228, lng: 72.2427, timeZone: 'Asia/Bishkek' },
  { id: 'batken', nameKy: 'Баткен', nameRu: 'Баткен', lat: 40.0626, lng: 70.8194, timeZone: 'Asia/Bishkek' },
  { id: 'almaty', nameKy: 'Алматы', nameRu: 'Алматы', lat: 43.222, lng: 76.8512, timeZone: 'Asia/Almaty' },
  { id: 'moscow', nameKy: 'Москва', nameRu: 'Москва', lat: 55.7558, lng: 37.6173, timeZone: 'Europe/Moscow' },
  { id: 'istanbul', nameKy: 'Стамбул', nameRu: 'Стамбул', lat: 41.0082, lng: 28.9784, timeZone: 'Europe/Istanbul' },
  { id: 'makkah', nameKy: 'Мекке', nameRu: 'Мекка', lat: 21.4225, lng: 39.8262, timeZone: 'Asia/Riyadh' },
];

export interface CityClock {
  dateStr: string;
  timeLabel: string;
  virtualNowMs: number;
  timeZone: string;
}

export interface PrayerTimingState {
  key: PrayerKey;
  startTimeLabel: string;
  sunriseLabel?: string;
  startMs: number;
  fardEndMs: number;
  sunnaEndMs: number;
  isFardFuture: boolean;
  isFardPast: boolean;
  fardLocked: boolean;
  isSunnaFuture: boolean;
  isSunnaPast: boolean;
  sunnaLocked: boolean;
  isCurrent: boolean;
  isSunnaExtendedWindow: boolean;
  remainingToStartMs: number | null;
}

export interface MakruhState {
  isMakruh: boolean;
  reasonKey: 'sunrise' | 'zenith' | 'sunset' | null;
}

type DayTimingsStrings = Record<PrayerKey | 'sunrise', string>;

interface WeeklyPrayerCache {
  lastUpdatedMs: number;
  days: Record<string, DayTimingsStrings>;
}

const CACHE_STORAGE_KEY = 'family_tracker_prayer_net_cache_v2';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

let memoryCache: WeeklyPrayerCache | null = null;
let syncInProgress = false;

function loadCache(): WeeklyPrayerCache {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeeklyPrayerCache;
      if (parsed && typeof parsed.lastUpdatedMs === 'number' && parsed.days) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  memoryCache = { lastUpdatedMs: 0, days: {} };
  return memoryCache;
}

function saveCache(cache: WeeklyPrayerCache): void {
  memoryCache = cache;
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export function getPrayerCacheLastUpdated(): number {
  return loadCache().lastUpdatedMs;
}

function cleanTimeStr(raw: string): string {
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function addMinutesToTimeStr(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function hasCompleteTimings(t: DayTimingsStrings | undefined): t is DayTimingsStrings {
  return Boolean(
    t && t.fajr && t.sunrise && t.zuhr && t.asr && t.maghrib && t.isha && t.witr
  );
}

async function fetchMonthForCity(
  city: CityInfo,
  year: number,
  month: number,
  madhhab: Madhhab
): Promise<Record<string, DayTimingsStrings>> {
  const school = madhhab === 'hanafi' ? 1 : 0;
  const url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${city.lat}&longitude=${city.lng}&method=3&school=${school}&timezonestring=${encodeURIComponent(city.timeZone)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];

    const result: Record<string, DayTimingsStrings> = {};
    for (const item of list) {
      const gregDate: string | undefined = item?.date?.gregorian?.date;
      const t = item?.timings;
      if (!gregDate || !t) continue;
      const [dd, mm, yyyy] = gregDate.split('-');
      if (!dd || !mm || !yyyy) continue;
      const isoDate = `${yyyy}-${mm}-${dd}`;
      const key = `${city.id}_${madhhab}_${isoDate}`;
      const ishaClean = cleanTimeStr(String(t.Isha ?? ''));
      result[key] = {
        fajr: cleanTimeStr(String(t.Fajr ?? '')),
        sunrise: cleanTimeStr(String(t.Sunrise ?? '')),
        zuhr: cleanTimeStr(String(t.Dhuhr ?? '')),
        asr: cleanTimeStr(String(t.Asr ?? '')),
        maghrib: cleanTimeStr(String(t.Maghrib ?? '')),
        isha: ishaClean,
        witr: addMinutesToTimeStr(ishaClean, 15),
      };
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}

export async function syncAllCitiesWeekly(
  force = false,
  onlyCityId?: string,
  onlyMadhhab?: Madhhab
): Promise<number> {
  const current = loadCache();
  const now = Date.now();
  if (!force && current.lastUpdatedMs > 0 && now - current.lastUpdatedMs < SEVEN_DAYS_MS) {
    return current.lastUpdatedMs;
  }
  if (syncInProgress) return current.lastUpdatedMs;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return current.lastUpdatedMs;
  }

  syncInProgress = true;
  try {
    const baseDate = new Date(now);
    const y1 = baseDate.getUTCFullYear();
    const m1 = baseDate.getUTCMonth() + 1;
    const nextMonthDate = new Date(Date.UTC(y1, m1, 1));
    const y2 = nextMonthDate.getUTCFullYear();
    const m2 = nextMonthDate.getUTCMonth() + 1;

    const cutoff = new Date(now - 40 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const mergedDays: Record<string, DayTimingsStrings> = {};
    for (const [k, v] of Object.entries(current.days)) {
      const datePart = k.slice(-10);
      if (datePart >= cutoff) mergedDays[k] = v;
    }

    const citiesToSync = onlyCityId
      ? KYRGYZ_CITIES.filter((c) => c.id === onlyCityId)
      : KYRGYZ_CITIES;
    const madhhabs: Madhhab[] = onlyMadhhab ? [onlyMadhhab] : ['hanafi', 'standard'];

    let fetchedCount = 0;
    // Мягкий батчинг по 1 городу с паузой, чтобы не упираться в rate limit API
    for (let i = 0; i < citiesToSync.length; i += 1) {
      const city = citiesToSync[i];
      const tasks: Promise<Record<string, DayTimingsStrings>>[] = [];
      for (const m of madhhabs) {
        tasks.push(fetchMonthForCity(city, y1, m1, m));
        tasks.push(fetchMonthForCity(city, y2, m2, m));
      }
      const settled = await Promise.allSettled(tasks);
      for (const item of settled) {
        if (item.status === 'fulfilled') {
          Object.assign(mergedDays, item.value);
          fetchedCount += 1;
        }
      }
      if (i + 1 < citiesToSync.length) {
        await new Promise((r) => setTimeout(r, 200));
      }
    }

    if (fetchedCount > 0) {
      const updatedMs = Date.now();
      saveCache({ lastUpdatedMs: updatedMs, days: mergedDays });
      return updatedMs;
    }
    return current.lastUpdatedMs;
  } finally {
    syncInProgress = false;
  }
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const fixAngle = (a: number): number => ((a % 360) + 360) % 360;
const fixHour = (h: number): number => ((h % 24) + 24) % 24;

export function getSelectedCity(
  settings?: Pick<AppSettings, 'cityId' | 'customCoords' | 'madhhab'>
): CityInfo {
  return KYRGYZ_CITIES.find((c) => c.id === settings?.cityId) ?? KYRGYZ_CITIES[0];
}

const cityClockFormatters = new Map<string, Intl.DateTimeFormat>();
const tzOffsetCache = new Map<string, number>();

function getCityClockFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = cityClockFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    cityClockFormatters.set(timeZone, fmt);
  }
  return fmt;
}

export function getCityClock(timeZone: string, nowMs: number = Date.now()): CityClock {
  const parts = getCityClockFormatter(timeZone).formatToParts(new Date(nowMs));

  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const p of parts) {
    switch (p.type) {
      case 'year': year = Number(p.value); break;
      case 'month': month = Number(p.value); break;
      case 'day': day = Number(p.value); break;
      case 'hour': hour = p.value === '24' ? 0 : Number(p.value); break;
      case 'minute': minute = Number(p.value); break;
      case 'second': second = Number(p.value); break;
    }
  }

  const dateStr = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const virtualNowMs = Date.UTC(year, month - 1, day, hour, minute, second);

  return { dateStr, timeLabel, virtualNowMs, timeZone };
}

function getTzOffsetHoursForDate(dateStr: string, timeZone: string): number {
  const key = `${dateStr}|${timeZone}`;
  const cached = tzOffsetCache.get(key);
  if (cached !== undefined) return cached;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const cityNoon = getCityClock(timeZone, utcNoon.getTime());
  const offset = (cityNoon.virtualNowMs - utcNoon.getTime()) / 3600000;
  if (tzOffsetCache.size > 128) tzOffsetCache.clear();
  tzOffsetCache.set(key, offset);
  return offset;
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function computeSunTimesHours(
  dateStr: string,
  lat: number,
  lng: number,
  madhhab: Madhhab,
  tzOffsetHours: number
): Record<PrayerKey | 'sunrise', number> {
  const [year, month, day] = dateStr.split('-').map(Number);
  const jd = julianDay(year, month, day) - lng / (15 * 24);
  const d = jd - 2451545.0;

  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const L = fixAngle(q + 1.915 * Math.sin(g * RAD) + 0.02 * Math.sin(2 * g * RAD));
  const e = 23.439 - 0.00000036 * d;

  const ra = fixHour(
    (Math.atan2(Math.cos(e * RAD) * Math.sin(L * RAD), Math.cos(L * RAD)) * DEG) / 15
  );
  // Защита от скачка ±24 ч на границе весеннего равноденствия (0°/360°)
  let eqTime = q / 15 - ra;
  if (eqTime > 12) eqTime -= 24;
  if (eqTime < -12) eqTime += 24;

  const decl = Math.asin(Math.sin(e * RAD) * Math.sin(L * RAD)) * DEG;
  const zuhr = 12 + tzOffsetHours - lng / 15 - eqTime;

  const hourAngle = (angleDeg: number): number => {
    const cosH =
      (Math.sin(angleDeg * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
      (Math.cos(lat * RAD) * Math.cos(decl * RAD));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return (Math.acos(clamped) * DEG) / 15;
  };

  const fajr = zuhr - hourAngle(-18);
  const sunrise = zuhr - hourAngle(-0.833);
  const maghrib = zuhr + hourAngle(-0.833);
  const isha = zuhr + hourAngle(-17);
  const witr = isha + 0.25;

  const shadowFactor = madhhab === 'hanafi' ? 2 : 1;
  const asrAngle = Math.atan(1 / (shadowFactor + Math.tan(Math.abs(lat - decl) * RAD))) * DEG;
  const asr = zuhr + hourAngle(asrAngle);

  return { fajr, sunrise, zuhr, asr, maghrib, isha, witr };
}

function hoursToVirtualMsAndLabel(
  dateStr: string,
  hoursFloat: number,
  addDays = 0
): { ms: number; label: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const totalMinutes = Math.round(hoursFloat * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = ((totalMinutes % 60) + 60) % 60;
  const ms = Date.UTC(y, m - 1, d + addDays, hh, mm, 0, 0);
  const label = `${String(((hh % 24) + 24) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  return { ms, label };
}

function labelToVirtualMs(
  dateStr: string,
  label: string,
  addDays = 0
): { ms: number; label: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = label.split(':').map(Number);
  const ms = Date.UTC(y, m - 1, d + addDays, hh, mm, 0, 0);
  return { ms, label };
}

export function getMakruhState(
  nowMs: number,
  settings?: Pick<AppSettings, 'cityId' | 'customCoords' | 'madhhab'>
): MakruhState {
  const city = getSelectedCity(settings);
  const cityNow = getCityClock(city.timeZone, nowMs);
  const schedule = getPrayerScheduleForDate(cityNow.dateStr, nowMs, settings);

  const sunriseMs = schedule.fajr.fardEndMs;
  const zuhrMs = schedule.zuhr.startMs;
  const maghribMs = schedule.maghrib.startMs;
  const vNow = cityNow.virtualNowMs;

  if (vNow >= sunriseMs && vNow < sunriseMs + 20 * 60000) {
    return { isMakruh: true, reasonKey: 'sunrise' };
  }
  if (vNow >= zuhrMs - 10 * 60000 && vNow < zuhrMs) {
    return { isMakruh: true, reasonKey: 'zenith' };
  }
  if (vNow >= maghribMs - 20 * 60000 && vNow < maghribMs) {
    return { isMakruh: true, reasonKey: 'sunset' };
  }
  return { isMakruh: false, reasonKey: null };
}

export function getPrayerScheduleForDate(
  dateStr: string,
  nowMs: number = Date.now(),
  settings?: Pick<AppSettings, 'cityId' | 'customCoords' | 'madhhab'>
): Record<PrayerKey, PrayerTimingState> {
  const city = getSelectedCity(settings);
  const madhhab: Madhhab = settings?.madhhab ?? 'hanafi';
  const cityNow = getCityClock(city.timeZone, nowMs);

  const cache = loadCache();
  const cachedToday = cache.days[`${city.id}_${madhhab}_${dateStr}`];
  const nextDateStr = shiftIsoDate(dateStr, 1);
  const cachedTomorrow = cache.days[`${city.id}_${madhhab}_${nextDateStr}`];

  let getInfo: (key: PrayerKey | 'sunrise', addDays?: number) => { ms: number; label: string };

  if (hasCompleteTimings(cachedToday)) {
    getInfo = (key, addDays = 0) => labelToVirtualMs(dateStr, cachedToday[key], addDays);
  } else {
    const tzOffsetHours = getTzOffsetHoursForDate(dateStr, city.timeZone);
    const todayTimes = computeSunTimesHours(dateStr, city.lat, city.lng, madhhab, tzOffsetHours);
    getInfo = (key, addDays = 0) => hoursToVirtualMsAndLabel(dateStr, todayTimes[key], addDays);
  }

  const sunriseInfo = getInfo('sunrise', 0);
  const nextFajrInfo =
    cachedTomorrow && cachedTomorrow.fajr
      ? labelToVirtualMs(nextDateStr, cachedTomorrow.fajr, 0)
      : getInfo('fajr', 1);
  const zuhrInfo = getInfo('zuhr', 0);

  const currentVirtualMs = cityNow.virtualNowMs;
  const result = {} as Record<PrayerKey, PrayerTimingState>;

  PRAYERS.forEach((prayer, index) => {
    const startInfo = getInfo(prayer.key, 0);
    const startMs = startInfo.ms;

    // Куптан и Витр идут до утреннего Багымдата следующего дня
    const fardEndMs =
      prayer.key === 'fajr'
        ? sunriseInfo.ms
        : prayer.key === 'isha' || prayer.key === 'witr'
          ? nextFajrInfo.ms
          : index < PRAYERS.length - 1
            ? getInfo(PRAYERS[index + 1].key, 0).ms
            : nextFajrInfo.ms;

    const sunnaEndMs = prayer.key === 'fajr' ? zuhrInfo.ms : fardEndMs;

    const isFardFuture = currentVirtualMs < startMs;
    const isFardPast = currentVirtualMs >= fardEndMs;
    const fardLocked = isFardFuture;

    const isSunnaFuture = currentVirtualMs < startMs;
    const isSunnaPast = currentVirtualMs >= sunnaEndMs;
    const sunnaLocked = !prayer.hasSunna || isSunnaFuture || isSunnaPast;

    // Витр активен строго после своего наступления, без конфликта с «Ожидается»
    const isCurrent = currentVirtualMs >= startMs && currentVirtualMs < fardEndMs;

    const isSunnaExtendedWindow =
      prayer.key === 'fajr' && currentVirtualMs >= fardEndMs && currentVirtualMs < sunnaEndMs;

    result[prayer.key] = {
      key: prayer.key,
      startTimeLabel: startInfo.label,
      sunriseLabel: prayer.key === 'fajr' ? sunriseInfo.label : undefined,
      startMs,
      fardEndMs,
      sunnaEndMs,
      isFardFuture,
      isFardPast,
      fardLocked,
      isSunnaFuture,
      isSunnaPast,
      sunnaLocked,
      isCurrent,
      isSunnaExtendedWindow,
      remainingToStartMs: isFardFuture ? startMs - currentVirtualMs : null,
    };
  });

  return result;
}

export function isSunnaChecked(entry: PrayerEntry | undefined): boolean {
  if (!entry) return false;
  if (entry.sunnaDone !== undefined) return entry.sunnaDone;
  if (entry.sunna) return Object.values(entry.sunna).some(Boolean);
  return false;
}
