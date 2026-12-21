import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { PRAYERS } from '../lib/constants';
import { getDayNumber } from '../lib/dates';
import { loadDemoState, saveDemoState, type DemoStoreState } from '../lib/demoData';
import { getT } from '../lib/i18n';
import {
  getCityClock,
  getPrayerCacheLastUpdated,
  getPrayerScheduleForDate,
  getSelectedCity,
  isSunnaChecked,
  syncAllCitiesWeekly,
} from '../lib/prayerSchedule';
import { isDemoMode, supabase } from '../lib/supabase';
import type {
  AppSettings,
  DailyLog,
  HabitDefinition,
  LeaderboardEntry,
  PeriodStats,
  PrayerEntry,
  PrayerKey,
  PrayerStatus,
  PrayersMap,
  Profile,
} from '../types';

export interface HeatmapDay {
  dateStr: string;
  dayNum: number;
  pct: number;
  isToday: boolean;
}

const SETTINGS_STORAGE_KEY = 'family_tracker_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  lang: 'ky',
  theme: 'light',
  largeText: false,
  cityId: 'bishkek',
  madhhab: 'hanafi',
  manualQazaOffset: 0,
  manualQazaByPrayer: {},
  notifyBeforeEnd: false,
  weeklyFamilyGoal: 70,
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return DEFAULT_SETTINGS;
      }
      const p = parsed as Partial<AppSettings>;
      const safeQazaByPrayer: NonNullable<AppSettings['manualQazaByPrayer']> = {};
      if (
        p.manualQazaByPrayer &&
        typeof p.manualQazaByPrayer === 'object' &&
        !Array.isArray(p.manualQazaByPrayer)
      ) {
        for (const prayer of PRAYERS) {
          const val = p.manualQazaByPrayer[prayer.key];
          if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
            safeQazaByPrayer[prayer.key] = Math.floor(val);
          }
        }
      }
      return {
        ...DEFAULT_SETTINGS,
        ...p,
        lang: p.lang === 'ru' ? 'ru' : 'ky',
        theme: p.theme === 'dark' ? 'dark' : 'light',
        madhhab: p.madhhab === 'standard' ? 'standard' : 'hanafi',
        largeText: typeof p.largeText === 'boolean' ? p.largeText : DEFAULT_SETTINGS.largeText,
        notifyBeforeEnd:
          typeof p.notifyBeforeEnd === 'boolean'
            ? p.notifyBeforeEnd
            : DEFAULT_SETTINGS.notifyBeforeEnd,
        cityId:
          typeof p.cityId === 'string' && p.cityId.trim() ? p.cityId : DEFAULT_SETTINGS.cityId,
        manualQazaOffset:
          typeof p.manualQazaOffset === 'number' && Number.isFinite(p.manualQazaOffset)
            ? Math.max(0, Math.floor(p.manualQazaOffset))
            : 0,
        manualQazaByPrayer: safeQazaByPrayer,
        weeklyFamilyGoal:
          typeof p.weeklyFamilyGoal === 'number' && Number.isFinite(p.weeklyFamilyGoal)
            ? Math.max(1, Math.floor(p.weeklyFamilyGoal))
            : DEFAULT_SETTINGS.weeklyFamilyGoal,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getCityDateStr(timeZone: string, offsetDays = 0, nowMs = Date.now()): string {
  const baseDate = getCityClock(timeZone, nowMs).dateStr;
  return offsetDays === 0 ? baseDate : shiftDateStr(baseDate, offsetDays);
}

function getLastNDaysFrom(todayStr: string, count: number): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(shiftDateStr(todayStr, -i));
  }
  return result;
}

function emptyPrayers(): PrayersMap {
  return {};
}

function countFard(prayers: PrayersMap | undefined): number {
  if (!prayers) return 0;
  return PRAYERS.reduce((acc, p) => (prayers[p.key]?.fard ? acc + 1 : acc), 0);
}

function countSunna(prayers: PrayersMap | undefined): number {
  if (!prayers) return 0;
  return PRAYERS.reduce(
    (acc, p) => (p.hasSunna && isSunnaChecked(prayers[p.key]) ? acc + 1 : acc),
    0
  );
}

function computeStreak(
  logsByDate: Record<string, DailyLog>,
  pinnedHabitId: string | undefined,
  cityTodayStr: string
): number {
  if (!pinnedHabitId) return 0;

  const hasPinnedOn = (offset: number) => {
    const dateStr = shiftDateStr(cityTodayStr, offset);
    return Boolean(logsByDate[dateStr]?.completed_habits?.includes(pinnedHabitId));
  };

  let offset = hasPinnedOn(0) ? 0 : hasPinnedOn(-1) ? -1 : null;
  if (offset === null) return 0;

  let streak = 0;
  while (hasPinnedOn(offset)) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

function computePeriodStats(
  logsByDate: Record<string, DailyLog>,
  habits: HabitDefinition[],
  daysCount: number,
  cityTodayStr: string
): PeriodStats {
  const days = getLastNDaysFrom(cityTodayStr, daysCount);
  const habitIds = new Set(habits.map((h) => h.id));

  let fardDone = 0;
  let habitsDone = 0;

  for (const d of days) {
    const log = logsByDate[d];
    if (!log) continue;
    fardDone += countFard(log.prayers);
    const uniqueCompleted = new Set(log.completed_habits ?? []);
    uniqueCompleted.forEach((id) => {
      if (habitIds.has(id)) habitsDone += 1;
    });
  }

  const prayerTotal = daysCount * PRAYERS.length;
  const habitTotal = daysCount * Math.max(habits.length, 1);

  return {
    prayerPct: Math.round((fardDone / prayerTotal) * 100),
    habitPct: habits.length === 0 ? 0 : Math.round((habitsDone / habitTotal) * 100),
  };
}

export function useTrackerStore() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(!isDemoMode);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [prayerCacheUpdatedAt, setPrayerCacheUpdatedAt] = useState<number>(() =>
    getPrayerCacheLastUpdated()
  );
  const [isSyncingPrayers, setIsSyncingPrayers] = useState<boolean>(false);
  const sentNotifKeysRef = useRef<Set<string>>(new Set());

  const triggerPrayerSync = useCallback(async (force = false) => {
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const lastUpdated = getPrayerCacheLastUpdated();
    if (!force && lastUpdated > 0 && Date.now() - lastUpdated < SEVEN_DAYS_MS) {
      return;
    }
    setIsSyncingPrayers(true);
    try {
      const updated = await syncAllCitiesWeekly(force);
      setPrayerCacheUpdatedAt(updated);
      setNowMs(Date.now());
    } catch {
      // Офлайн или сбой сети: остаёмся на локальном расчёте
    } finally {
      setIsSyncingPrayers(false);
    }
  }, []);

  useEffect(() => {
    triggerPrayerSync(false);

    const onOnline = () => triggerPrayerSync(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
        triggerPrayerSync(false);
      }
    };

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    const weeklyCheckInterval = window.setInterval(() => triggerPrayerSync(false), 6 * 60 * 60 * 1000);

    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(weeklyCheckInterval);
    };
  }, [triggerPrayerSync]);

  const selectedCity = useMemo(() => getSelectedCity(settings), [settings]);
  const cityTodayStr = useMemo(
    () => getCityDateStr(selectedCity.timeZone, 0, nowMs),
    [selectedCity.timeZone, nowMs]
  );

  const [demoState, setDemoState] = useState<DemoStoreState | null>(() =>
    isDemoMode ? loadDemoState() : null
  );

  const [profiles, setProfiles] = useState<Profile[]>(() => (demoState ? demoState.profiles : []));
  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    demoState ? demoState.currentUserId : ''
  );
  const [habits, setHabits] = useState<HabitDefinition[]>(() => (demoState ? demoState.habits : []));
  const [myLogs, setMyLogs] = useState<DailyLog[]>(() =>
    demoState ? demoState.logs.filter((l) => l.user_id === demoState.currentUserId) : []
  );

  const switchActiveUser = useCallback(
    (nextUserId: string) => {
      if (!isDemoMode || !demoState) return;
      if (!demoState.profiles.some((p) => p.id === nextUserId)) return;
      setCurrentUserId(nextUserId);
      setMyLogs(demoState.logs.filter((l) => l.user_id === nextUserId));
      setDemoState((prev) => (prev ? { ...prev, currentUserId: nextUserId } : prev));
    },
    [demoState]
  );

  const [selectedDate, setSelectedDateRaw] = useState<string>(() => cityTodayStr);
  const prevCityTodayRef = useRef<string>(cityTodayStr);

  useEffect(() => {
    if (prevCityTodayRef.current !== cityTodayStr) {
      setSelectedDateRaw((prev) =>
        prev === prevCityTodayRef.current ? cityTodayStr : prev
      );
      prevCityTodayRef.current = cityTodayStr;
    }
  }, [cityTodayStr]);

  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'week' | 'month'>('week');
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [inviteCode, setInviteCode] = useState<string>(() =>
    demoState ? demoState.inviteCode : ''
  );

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    const isDark = settings.theme === 'dark';
    root.style.fontSize = settings.largeText ? '120%' : '100%';
    root.lang = settings.lang;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    const themeMeta = document.getElementById('theme-color-meta');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0b1412' : '#f7f5ef');
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      manualQazaOffset:
        patch.manualQazaOffset !== undefined && Number.isFinite(patch.manualQazaOffset)
          ? Math.max(0, Math.floor(patch.manualQazaOffset))
          : prev.manualQazaOffset,
      weeklyFamilyGoal:
        patch.weeklyFamilyGoal !== undefined && Number.isFinite(patch.weeklyFamilyGoal)
          ? Math.max(1, Math.floor(patch.weeklyFamilyGoal))
          : prev.weeklyFamilyGoal,
    }));
  }, []);

  useEffect(() => {
    let timerId: number | null = null;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const syncClock = () => {
      const now = Date.now();
      setNowMs((prev) =>
        Math.floor(prev / 60000) === Math.floor(now / 60000) ? prev : now
      );
    };

    const scheduleNextMinute = () => {
      clearTimer();
      if (document.hidden) return;
      const msToNextMinute = 60000 - (Date.now() % 60000) + 50;
      timerId = window.setTimeout(() => {
        setNowMs(Date.now());
        scheduleNextMinute();
      }, msToNextMinute);
    };

    const handleVisibilityOrFocus = () => {
      if (document.hidden) {
        clearTimer();
      } else {
        syncClock();
        scheduleNextMinute();
      }
    };

    scheduleNextMinute();
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    if (!settings.notifyBeforeEnd) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const cityNow = getCityClock(selectedCity.timeZone, nowMs);
    const todaySched = getPrayerScheduleForDate(cityNow.dateStr, nowMs, settings);
    const todayLog = myLogs.find((l) => l.log_date === cityNow.dateStr);
    const t = getT(settings.lang);

    const NOTIF_LOG_KEY = 'family_tracker_sent_notifs_v1';
    let savedKeysCache: string[] | null = null;
    const getSavedKeys = (): string[] => {
      if (savedKeysCache !== null) return savedKeysCache;
      let loaded: string[] = [];
      try {
        const parsedNotif = JSON.parse(window.localStorage.getItem(NOTIF_LOG_KEY) || 'null');
        if (parsedNotif?.date === cityNow.dateStr && Array.isArray(parsedNotif.keys)) {
          loaded = parsedNotif.keys;
        }
      } catch {
        // ignore
      }
      savedKeysCache = loaded;
      return loaded;
    };

    for (const p of PRAYERS) {
      if (todayLog?.prayers?.[p.key]?.fard) continue;
      const st = todaySched[p.key];
      const remMs = st.fardEndMs - cityNow.virtualNowMs;
      if (remMs > 0 && remMs <= 15 * 60000) {
        const key = `${cityNow.dateStr}_${p.key}_${currentUserId}`;
        if (sentNotifKeysRef.current.has(key)) continue;
        const savedKeys = getSavedKeys();
        if (!savedKeys.includes(key)) {
          sentNotifKeysRef.current.add(key);
          savedKeys.push(key);
          try {
            window.localStorage.setItem(
              NOTIF_LOG_KEY,
              JSON.stringify({ date: cityNow.dateStr, keys: savedKeys })
            );
          } catch {
            // ignore
          }
          const minsLeft = Math.max(1, Math.ceil(remMs / 60000));
          const title = t.prayers[p.key].name;
          const body =
            settings.lang === 'ky'
              ? `${title} убактысы бүтөрүнө ${minsLeft} мүнөт калды`
              : `До окончания времени намаза ${title} осталось ${minsLeft} мин.`;
          try {
            new Notification(title, { body, tag: key });
          } catch {
            // ignore
          }
        }
      }
    }
  }, [nowMs, settings, selectedCity.timeZone, myLogs, currentUserId]);

  const isCityEditableDate = useCallback(
    (dateStr: string) => {
      const yesterdayStr = shiftDateStr(cityTodayStr, -1);
      return dateStr === cityTodayStr || dateStr === yesterdayStr;
    },
    [cityTodayStr]
  );

  const setSelectedDate = useCallback(
    (nextDate: string) => {
      if (isCityEditableDate(nextDate)) {
        setSelectedDateRaw(nextDate);
      }
    },
    [isCityEditableDate]
  );

  useEffect(() => {
    if (isDemoMode && demoState) {
      saveDemoState(demoState);
    }
  }, [demoState]);

  useEffect(() => {
    if (isDemoMode || !supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setCurrentUserId(data.session?.user.id ?? '');
      if (!data.session) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setCurrentUserId(nextSession?.user.id ?? '');
      if (!nextSession) {
        setProfiles([]);
        setHabits([]);
        setMyLogs([]);
        setRemoteLeaderboard([]);
        setInviteCode('');
        setLoading(false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const fetchSupabaseData = useCallback(async () => {
    if (isDemoMode || !supabase || !session?.user) return;
    setLoading(true);
    setError(null);

    try {
      const sinceDate = shiftDateStr(cityTodayStr, -35);
      const [profilesRes, habitsRes, logsRes] = await Promise.all([
        supabase.from('profiles').select('id, display_name, role, created_at').order('created_at'),
        supabase
          .from('habit_definitions')
          .select('id, title, is_pinned, points, sort_order')
          .order('sort_order'),
        supabase
          .from('daily_logs')
          .select('id, user_id, log_date, prayers, completed_habits')
          .eq('user_id', session.user.id)
          .gte('log_date', sinceDate),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (habitsRes.error) throw habitsRes.error;
      if (logsRes.error) throw logsRes.error;

      const loadedProfiles = (profilesRes.data ?? []) as Profile[];
      setProfiles(loadedProfiles);
      setHabits((habitsRes.data ?? []) as HabitDefinition[]);
      setMyLogs(
        ((logsRes.data ?? []) as DailyLog[]).map((l) => ({
          ...l,
          prayers: l.prayers ?? {},
          completed_habits: l.completed_habits ?? [],
        }))
      );

      const me = loadedProfiles.find((p) => p.id === session.user.id);
      if (me?.role === 'admin') {
        const codeRes = await supabase.rpc('get_family_invite_code');
        if (!codeRes.error && typeof codeRes.data === 'string') {
          setInviteCode(codeRes.data);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, [session, cityTodayStr]);

  useEffect(() => {
    if (!isDemoMode && session?.user) {
      fetchSupabaseData();
    }
  }, [session, fetchSupabaseData]);

  const fetchLeaderboard = useCallback(
    async (period: 'week' | 'month') => {
      if (isDemoMode || !supabase || !session?.user) return;
      const { data, error: rpcErr } = await supabase.rpc('get_family_leaderboard', { period });
      if (!rpcErr && Array.isArray(data)) {
        setRemoteLeaderboard(
          data.map((row) => ({
            user_id: String(row.user_id),
            display_name: String(row.display_name),
            habit_points: Number(row.habit_points ?? 0),
            phone_free_streak: Number(row.phone_free_streak ?? 0),
          }))
        );
      }
    },
    [session]
  );

  useEffect(() => {
    if (!isDemoMode && session?.user) {
      fetchLeaderboard(leaderboardPeriod);
    }
  }, [session, leaderboardPeriod, fetchLeaderboard]);

  const currentUser = useMemo(
    () => profiles.find((p) => p.id === currentUserId) ?? null,
    [profiles, currentUserId]
  );

  const logsByDate = useMemo(() => {
    const map: Record<string, DailyLog> = {};
    for (const log of myLogs) {
      map[log.log_date] = log;
    }
    return map;
  }, [myLogs]);

  const activeLog: DailyLog = useMemo(() => {
    return (
      logsByDate[selectedDate] ?? {
        user_id: currentUserId,
        log_date: selectedDate,
        prayers: emptyPrayers(),
        completed_habits: [],
      }
    );
  }, [logsByDate, selectedDate, currentUserId]);

  const prayerSchedule = useMemo(
    () => getPrayerScheduleForDate(selectedDate, nowMs, settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, nowMs, settings, prayerCacheUpdatedAt]
  );

  const prayerProgress = useMemo(() => {
    const fardDone = countFard(activeLog.prayers);
    const sunnaDone = countSunna(activeLog.prayers);
    const sunnaTotal = PRAYERS.filter((p) => p.hasSunna).length;
    return {
      fardDone,
      fardTotal: PRAYERS.length,
      sunnaDone,
      sunnaTotal,
    };
  }, [activeLog]);

  const qazaStats = useMemo(() => {
    const byPrayer: Record<PrayerKey, number> = {
      fajr: 0,
      zuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
      witr: 0,
    };
    let fromLogs = 0;
    for (const log of myLogs) {
      for (const p of PRAYERS) {
        const entry = log.prayers?.[p.key];
        if (entry?.fard && entry.fardStatus === 'qaza') {
          fromLogs += 1;
          byPrayer[p.key] += 1;
        }
      }
    }
    return {
      fromLogs,
      byPrayer,
      manualOffset: settings.manualQazaOffset,
      total: fromLogs + settings.manualQazaOffset,
    };
  }, [myLogs, settings.manualQazaOffset]);

  const payOffOneQaza = useCallback(
    async (prayerKey: PrayerKey): Promise<boolean> => {
      const sortedLogs = [...myLogs].sort((a, b) => a.log_date.localeCompare(b.log_date));
      const targetLog = sortedLogs.find(
        (l) => l.prayers?.[prayerKey]?.fard && l.prayers?.[prayerKey]?.fardStatus === 'qaza'
      );

      if (targetLog) {
        const currentEntry = targetLog.prayers?.[prayerKey];
        if (!currentEntry) return false;
        const nextLog: DailyLog = {
          ...targetLog,
          prayers: {
            ...targetLog.prayers,
            [prayerKey]: {
              ...currentEntry,
              fard: true,
              fardStatus: 'ontime',
            },
          },
        };

        setMyLogs((prev) =>
          prev.map((l) => (l.log_date === targetLog.log_date ? nextLog : l))
        );

        if (isDemoMode) {
          setDemoState((prev) =>
            prev
              ? {
                  ...prev,
                  logs: prev.logs.map((l) =>
                    l.user_id === currentUserId && l.log_date === targetLog.log_date ? nextLog : l
                  ),
                }
              : prev
          );
          return true;
        }

        if (supabase && currentUserId) {
          const { error: upsertErr } = await supabase.from('daily_logs').upsert(
            {
              user_id: currentUserId,
              log_date: targetLog.log_date,
              prayers: nextLog.prayers,
              completed_habits: nextLog.completed_habits,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,log_date' }
          );
          if (upsertErr) {
            setMyLogs((prev) =>
              prev.map((l) => (l.log_date === targetLog.log_date ? targetLog : l))
            );
            setError(upsertErr.message || 'Ошибка сохранения');
            return false;
          }
        }
        return true;
      }

      if (settings.manualQazaOffset > 0) {
        setSettings((prev) => ({
          ...prev,
          manualQazaOffset: Math.max(0, prev.manualQazaOffset - 1),
        }));
        return true;
      }

      return false;
    },
    [myLogs, currentUserId, settings.manualQazaOffset]
  );

  const pinnedHabit = useMemo(
    () => habits.find((h) => h.is_pinned) ?? habits[0],
    [habits]
  );

  const otherHabits = useMemo(
    () => habits.filter((h) => h.id !== pinnedHabit?.id),
    [habits, pinnedHabit]
  );

  const dayProgress = useMemo(() => {
    const fardDone = countFard(activeLog.prayers);
    const habitIds = new Set(habits.map((h) => h.id));
    const uniqueDone = new Set(activeLog.completed_habits ?? []);
    let habitsDone = 0;
    uniqueDone.forEach((id) => {
      if (habitIds.has(id)) habitsDone += 1;
    });
    const total = PRAYERS.length + habits.length;
    const done = fardDone + habitsDone;
    return {
      done,
      total,
      pct: total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100)),
    };
  }, [activeLog, habits]);

  const phoneFreeStreak = useMemo(
    () => computeStreak(logsByDate, pinnedHabit?.id, cityTodayStr),
    [logsByDate, pinnedHabit, cityTodayStr]
  );

  const heatmapDays: HeatmapDay[] = useMemo(() => {
    const habitIds = new Set(habits.map((h) => h.id));
    const total = PRAYERS.length + habits.length;

    return getLastNDaysFrom(cityTodayStr, 30).map((dateStr) => {
      const log = logsByDate[dateStr];
      const fardDone = countFard(log?.prayers);
      const uniqueDone = new Set(log?.completed_habits ?? []);
      let habitsDone = 0;
      uniqueDone.forEach((id) => {
        if (habitIds.has(id)) habitsDone += 1;
      });
      const pct = total === 0 ? 0 : Math.min(100, Math.round(((fardDone + habitsDone) / total) * 100));
      return {
        dateStr,
        dayNum: getDayNumber(dateStr),
        pct,
        isToday: dateStr === cityTodayStr,
      };
    });
  }, [logsByDate, habits, cityTodayStr]);

  const weekStats = useMemo(
    () => computePeriodStats(logsByDate, habits, 7, cityTodayStr),
    [logsByDate, habits, cityTodayStr]
  );

  const monthStats = useMemo(
    () => computePeriodStats(logsByDate, habits, 30, cityTodayStr),
    [logsByDate, habits, cityTodayStr]
  );

  const leaderboard: LeaderboardEntry[] = useMemo(() => {
    if (!isDemoMode) return remoteLeaderboard;
    if (!demoState) return [];

    const daysCount = leaderboardPeriod === 'month' ? 30 : 7;
    const allowedDates = new Set(getLastNDaysFrom(cityTodayStr, daysCount));
    const habitPointsMap = new Map(
      habits.map((h) => [
        h.id,
        typeof h.points === 'number' && Number.isFinite(h.points) && h.points > 0
          ? h.points
          : h.is_pinned
            ? 20
            : 10,
      ])
    );

    const entries = profiles.map((profile) => {
      const userLogs = demoState.logs.filter((l) => l.user_id === profile.id);
      const userLogsByDate: Record<string, DailyLog> = {};
      let points = 0;

      for (const l of userLogs) {
        userLogsByDate[l.log_date] = l;
        if (allowedDates.has(l.log_date)) {
          for (const hId of new Set(l.completed_habits ?? [])) {
            points += habitPointsMap.get(hId) ?? 0;
          }
        }
      }

      return {
        user_id: profile.id,
        display_name: profile.display_name,
        habit_points: points,
        phone_free_streak: computeStreak(userLogsByDate, pinnedHabit?.id, cityTodayStr),
      };
    });

    const locale = settings.lang === 'ky' ? 'ky' : 'ru';
    return entries.sort(
      (a, b) =>
        b.habit_points - a.habit_points ||
        b.phone_free_streak - a.phone_free_streak ||
        a.display_name.localeCompare(b.display_name, locale)
    );
  }, [
    demoState,
    habits,
    leaderboardPeriod,
    pinnedHabit,
    profiles,
    remoteLeaderboard,
    cityTodayStr,
    settings.lang,
  ]);

  const familyWeeklyProgress = useMemo(() => {
    const target = Math.max(10, profiles.length * 25);
    if (!isDemoMode || !demoState) {
      const totalPoints = leaderboard.reduce(
        (acc, item) => acc + Math.round(item.habit_points / 10),
        0
      );
      return {
        done: totalPoints,
        target,
        pct: Math.min(100, Math.round((totalPoints / target) * 100)),
      };
    }
    const weekDates = new Set(getLastNDaysFrom(cityTodayStr, 7));
    const habitPointsMap = new Map(
      habits.map((h) => [
        h.id,
        typeof h.points === 'number' && Number.isFinite(h.points) && h.points > 0
          ? h.points
          : h.is_pinned
            ? 20
            : 10,
      ])
    );
    const memberIds = new Set(profiles.map((p) => p.id));
    let totalPts = 0;
    for (const l of demoState.logs) {
      if (!memberIds.has(l.user_id) || !weekDates.has(l.log_date)) continue;
      for (const hId of new Set(l.completed_habits ?? [])) {
        totalPts += habitPointsMap.get(hId) ?? 0;
      }
    }
    const done = Math.round(totalPts / 10);
    return {
      done,
      target,
      pct: Math.min(100, Math.round((done / target) * 100)),
    };
  }, [demoState, habits, profiles, cityTodayStr, leaderboard]);

  const logsSnapshotRef = useRef<{ userId: string; byDate: Record<string, DailyLog> }>({
    userId: currentUserId,
    byDate: logsByDate,
  });
  const logReqSeqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    logsSnapshotRef.current = { userId: currentUserId, byDate: logsByDate };
  }, [currentUserId, logsByDate]);

  const updateLogOptimistic = useCallback(
    async (dateStr: string, updater: (prev: DailyLog) => DailyLog) => {
      if (!isCityEditableDate(dateStr) || !currentUserId) return;

      const baseByDate =
        logsSnapshotRef.current.userId === currentUserId
          ? logsSnapshotRef.current.byDate
          : logsByDate;
      const existed = Boolean(baseByDate[dateStr]);
      const prevLog: DailyLog = baseByDate[dateStr] ?? {
        user_id: currentUserId,
        log_date: dateStr,
        prayers: {},
        completed_habits: [],
      };
      const nextLog = updater(prevLog);
      if (nextLog === prevLog) return;

      logsSnapshotRef.current = {
        userId: currentUserId,
        byDate: { ...baseByDate, [dateStr]: nextLog },
      };

      const reqKey = currentUserId + '_' + dateStr;
      const reqSeq = (logReqSeqRef.current[reqKey] ?? 0) + 1;
      logReqSeqRef.current[reqKey] = reqSeq;

      setMyLogs((prev) => {
        const exists = prev.some((l) => l.log_date === dateStr);
        return exists
          ? prev.map((l) => (l.log_date === dateStr ? nextLog : l))
          : [...prev, nextLog];
      });

      if (isDemoMode) {
        setDemoState((prev) => {
          if (!prev) return prev;
          const exists = prev.logs.some(
            (l) => l.user_id === currentUserId && l.log_date === dateStr
          );
          const nextLogs = exists
            ? prev.logs.map((l) =>
                l.user_id === currentUserId && l.log_date === dateStr ? nextLog : l
              )
            : [...prev.logs, nextLog];
          return { ...prev, logs: nextLogs };
        });
        return;
      }

      if (!supabase) return;

      const { error: upsertErr } = await supabase.from('daily_logs').upsert(
        {
          user_id: currentUserId,
          log_date: dateStr,
          prayers: nextLog.prayers,
          completed_habits: nextLog.completed_habits,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,log_date' }
      );

      if (upsertErr) {
        if (logReqSeqRef.current[reqKey] !== reqSeq) return;
        if (logsSnapshotRef.current.userId === currentUserId) {
          const rollbackByDate = { ...logsSnapshotRef.current.byDate };
          if (existed) {
            rollbackByDate[dateStr] = prevLog;
          } else {
            delete rollbackByDate[dateStr];
          }
          logsSnapshotRef.current = { userId: currentUserId, byDate: rollbackByDate };
        }
        setMyLogs((prev) =>
          existed
            ? prev.map((l) => (l.log_date === dateStr ? prevLog : l))
            : prev.filter((l) => l.log_date !== dateStr)
        );
        setError(settings.lang === 'ky' ? 'Сактоо катасы' : 'Ошибка сохранения');
      } else {
        fetchLeaderboard(leaderboardPeriod);
      }
    },
    [
      currentUserId,
      logsByDate,
      fetchLeaderboard,
      leaderboardPeriod,
      isCityEditableDate,
      settings.lang,
    ]
  );

  const setPrayerEntry = useCallback(
    (
      dateStr: string,
      prayerKey: PrayerKey,
      nextEntry:
        | PrayerEntry
        | undefined
        | ((current: PrayerEntry | undefined) => PrayerEntry | undefined),
      bypassLock = false
    ) => {
      updateLogOptimistic(dateStr, (prev) => {
        if (!bypassLock) {
          const schedule = getPrayerScheduleForDate(dateStr, Date.now(), settings);
          const t = schedule[prayerKey];
          if (t.fardLocked && t.sunnaLocked) return prev;
        }
        const currentEntry = prev.prayers?.[prayerKey];
        const computed = typeof nextEntry === 'function' ? nextEntry(currentEntry) : nextEntry;
        if (computed === currentEntry) return prev;
        const nextPrayers = { ...(prev.prayers ?? {}) };
        if (!computed) {
          delete nextPrayers[prayerKey];
        } else {
          nextPrayers[prayerKey] = computed;
        }
        return { ...prev, prayers: nextPrayers };
      });
    },
    [settings, updateLogOptimistic]
  );

  const markPrayer = useCallback(
    (prayerKey: PrayerKey, status: PrayerStatus = 'ontime', includeSunna = false) => {
      const timing = getPrayerScheduleForDate(selectedDate, Date.now(), settings)[prayerKey];
      if (timing.fardLocked) return;
      const cfg = PRAYERS.find((p) => p.key === prayerKey);

      setPrayerEntry(selectedDate, prayerKey, (current) => {
        const keepSunna = cfg?.hasSunna ? includeSunna || isSunnaChecked(current) : false;
        return {
          fard: true,
          fardStatus: status,
          sunnaDone: keepSunna,
        };
      });
    },
    [selectedDate, settings, setPrayerEntry]
  );

  const unmarkFard = useCallback(
    (prayerKey: PrayerKey): PrayerEntry | undefined => {
      const timing = getPrayerScheduleForDate(selectedDate, Date.now(), settings)[prayerKey];
      if (timing.fardLocked) return undefined;
      let snapshot: PrayerEntry | undefined;
      setPrayerEntry(selectedDate, prayerKey, (current) => {
        snapshot = current;
        const keepLockedSunna = timing.sunnaLocked ? isSunnaChecked(current) : false;
        return {
          fard: false,
          sunnaDone: keepLockedSunna,
        };
      });
      return snapshot;
    },
    [selectedDate, settings, setPrayerEntry]
  );

  const toggleSunna = useCallback(
    (prayerKey: PrayerKey): PrayerEntry | undefined => {
      const timing = getPrayerScheduleForDate(selectedDate, Date.now(), settings)[prayerKey];
      if (timing.sunnaLocked) return undefined;
      const cfg = PRAYERS.find((p) => p.key === prayerKey);
      if (!cfg?.hasSunna) return undefined;

      let undoSnapshot: PrayerEntry | undefined;
      setPrayerEntry(selectedDate, prayerKey, (current) => {
        const wasSunnaDone = isSunnaChecked(current);
        if (!wasSunnaDone) {
          const shouldAutoMarkFard = !timing.isFardFuture && !timing.isFardPast && !current?.fard;
          return {
            fard: Boolean(current?.fard) || shouldAutoMarkFard,
            fardStatus: current?.fard
              ? (current.fardStatus ?? 'ontime')
              : shouldAutoMarkFard
                ? 'ontime'
                : undefined,
            sunnaDone: true,
          };
        }
        undoSnapshot = current;
        return {
          fard: Boolean(current?.fard),
          fardStatus: current?.fard ? (current.fardStatus ?? 'ontime') : undefined,
          sunnaDone: false,
        };
      });
      return undoSnapshot;
    },
    [selectedDate, settings, setPrayerEntry]
  );

  const restorePrayerSnapshot = useCallback(
    (dateStr: string, prayerKey: PrayerKey, snapshot: PrayerEntry | undefined) => {
      setPrayerEntry(dateStr, prayerKey, snapshot, true);
    },
    [setPrayerEntry]
  );

  const toggleHabit = useCallback(
    (habitId: string) => {
      updateLogOptimistic(selectedDate, (prev) => {
        const list = prev.completed_habits ?? [];
        const exists = list.includes(habitId);
        return {
          ...prev,
          completed_habits: exists
            ? list.filter((id) => id !== habitId)
            : [...list, habitId],
        };
      });
    },
    [selectedDate, updateLogOptimistic]
  );

  const addHabit = useCallback(
    async (rawTitle: string) => {
      const title = rawTitle.trim().slice(0, 80);
      if (!title || currentUser?.role !== 'admin') return;

      const normalized = title.toLocaleLowerCase();
      if (habits.some((h) => h.title.trim().toLocaleLowerCase() === normalized)) {
        setError(
          settings.lang === 'ky' ? 'Мындай адат мурунтан бар' : 'Такая привычка уже есть'
        );
        return;
      }

      const nextSortOrder =
        habits.reduce((max, h) => Math.max(max, Number(h.sort_order) || 0), 0) + 1;

      if (isDemoMode) {
        const newId =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? 'habit-' + crypto.randomUUID()
            : 'habit-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
        const newHabit: HabitDefinition = {
          id: newId,
          title,
          is_pinned: false,
          points: 10,
          sort_order: nextSortOrder,
        };
        setHabits((prev) =>
          prev.some((h) => h.title.trim().toLocaleLowerCase() === normalized)
            ? prev
            : [...prev, newHabit]
        );
        setDemoState((prev) => {
          if (!prev) return prev;
          if (prev.habits.some((h) => h.title.trim().toLocaleLowerCase() === normalized)) {
            return prev;
          }
          return { ...prev, habits: [...prev.habits, newHabit] };
        });
        return;
      }

      if (!supabase) return;
      const { data, error: insertErr } = await supabase
        .from('habit_definitions')
        .insert({
          title,
          is_pinned: false,
          points: 10,
          sort_order: nextSortOrder,
          created_by: currentUserId,
        })
        .select('id, title, is_pinned, points, sort_order')
        .single();

      if (insertErr || !data) {
        setError(settings.lang === 'ky' ? 'Кошуу катасы' : 'Ошибка добавления');
      } else {
        const inserted = data as HabitDefinition;
        setHabits((prev) => (prev.some((h) => h.id === inserted.id) ? prev : [...prev, inserted]));
      }
    },
    [currentUser, currentUserId, habits, settings.lang]
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      if (!memberId || currentUser?.role !== 'admin' || memberId === currentUserId) return;

      const removedIndex = profiles.findIndex((p) => p.id === memberId);
      const removedProfile = removedIndex >= 0 ? profiles[removedIndex] : null;
      if (!removedProfile) return;

      setProfiles((prev) => prev.filter((p) => p.id !== memberId));

      if (isDemoMode) {
        setDemoState((prev) =>
          prev
            ? {
                ...prev,
                profiles: prev.profiles.filter((p) => p.id !== memberId),
                logs: prev.logs.filter((l) => l.user_id !== memberId),
              }
            : prev
        );
        return;
      }

      if (!supabase) return;
      const { error: delErr } = await supabase.from('profiles').delete().eq('id', memberId);
      if (delErr) {
        setProfiles((prev) => {
          if (prev.some((p) => p.id === memberId)) return prev;
          const next = [...prev];
          const insertAt = Math.min(Math.max(0, removedIndex), next.length);
          next.splice(insertAt, 0, removedProfile);
          return next;
        });
        const msg = settings.lang === 'ky' ? 'Өчүрүү катасы' : 'Ошибка удаления';
        setError(msg);
        throw new Error(delErr.message || msg);
      } else {
        fetchLeaderboard(leaderboardPeriod);
      }
    },
    [currentUser, currentUserId, profiles, fetchLeaderboard, leaderboardPeriod, settings.lang]
  );

  const exportBackup = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      demoState: isDemoMode ? demoState : undefined,
      myLogs: !isDemoMode ? myLogs : undefined,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-tracker-backup-${cityTodayStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [demoState, myLogs, settings, cityTodayStr]);

  const importBackup = useCallback(async (file: File): Promise<boolean> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        settings?: Partial<AppSettings>;
        demoState?: DemoStoreState;
        myLogs?: DailyLog[];
      };
      if (!parsed || typeof parsed !== 'object') return false;

      if (parsed.settings && typeof parsed.settings === 'object') {
        const s = parsed.settings;
        setSettings((prev) => ({
          ...prev,
          ...s,
          lang: s.lang === 'ru' ? 'ru' : 'ky',
          theme: s.theme === 'dark' ? 'dark' : 'light',
          madhhab: s.madhhab === 'standard' ? 'standard' : 'hanafi',
          cityId: typeof s.cityId === 'string' && s.cityId.trim() ? s.cityId : prev.cityId,
          largeText: typeof s.largeText === 'boolean' ? s.largeText : prev.largeText,
          notifyBeforeEnd:
            typeof s.notifyBeforeEnd === 'boolean' ? s.notifyBeforeEnd : prev.notifyBeforeEnd,
          manualQazaOffset:
            typeof s.manualQazaOffset === 'number' && Number.isFinite(s.manualQazaOffset)
              ? Math.max(0, Math.floor(s.manualQazaOffset))
              : prev.manualQazaOffset,
        }));
      }

      const isValidLog = (l: unknown): l is DailyLog =>
        Boolean(
          l &&
            typeof l === 'object' &&
            typeof (l as DailyLog).user_id === 'string' &&
            (l as DailyLog).prayers &&
            typeof (l as DailyLog).prayers === 'object' &&
            Array.isArray((l as DailyLog).completed_habits)
        );

      if (isDemoMode && parsed.demoState && typeof parsed.demoState === 'object') {
        const ds = parsed.demoState;
        const validProfiles = Array.isArray(ds.profiles)
          ? ds.profiles.filter((p) => p && typeof p === 'object' && typeof p.id === 'string')
          : [];
        const validHabits = Array.isArray(ds.habits)
          ? ds.habits.filter((h) => h && typeof h === 'object' && typeof h.id === 'string')
          : [];
        const validLogs = Array.isArray(ds.logs) ? ds.logs.filter(isValidLog) : [];

        if (validProfiles.length === 0) return false;
        const safeUserId = validProfiles.some((p) => p.id === ds.currentUserId)
          ? ds.currentUserId
          : validProfiles[0].id;
        const safeDemo: DemoStoreState = {
          ...ds,
          profiles: validProfiles,
          habits: validHabits,
          logs: validLogs,
          currentUserId: safeUserId,
        };
        setDemoState(safeDemo);
        setProfiles(validProfiles);
        setHabits(validHabits);
        setMyLogs(validLogs.filter((l) => l.user_id === safeUserId));
        return true;
      }

      if (!isDemoMode && Array.isArray(parsed.myLogs)) {
        setMyLogs(parsed.myLogs.filter(isValidLog));
        return true;
      }
      return Boolean(parsed.settings);
    } catch {
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (isDemoMode || !supabase) return;
    await supabase.auth.signOut();
  }, []);

  return {
    isDemoMode,
    session,
    loading,
    error,
    clearError: () => setError(null),
    nowMs,
    settings,
    updateSettings,
    prayerCacheUpdatedAt,
    isSyncingPrayers,
    syncPrayersNow: () => triggerPrayerSync(true),
    currentUser,
    switchActiveUser,
    profiles,
    pinnedHabit,
    otherHabits,
    selectedDate,
    setSelectedDate,
    activeLog,
    prayerSchedule,
    prayerProgress,
    qazaStats,
    payOffOneQaza,
    dayProgress,
    phoneFreeStreak,
    heatmapDays,
    weekStats,
    monthStats,
    leaderboardPeriod,
    setLeaderboardPeriod,
    leaderboard,
    familyWeeklyProgress,
    inviteCode,
    markPrayer,
    unmarkFard,
    toggleSunna,
    restorePrayerSnapshot,
    toggleHabit,
    addHabit,
    deleteMember,
    exportBackup,
    importBackup,
    signOut,
  };
}
