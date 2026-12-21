import type { Lang } from '../types';

export function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isEditableDate(dateStr: string): boolean {
  const today = getLocalDateStr(0);
  const minDate = getLocalDateStr(-2);
  return dateStr >= minDate && dateStr <= today;
}

const KY_WEEKDAYS = [
  'Жекшемби',
  'Дүйшөмбү',
  'Шейшемби',
  'Шаршемби',
  'Бейшемби',
  'Жума',
  'Ишемби',
];

const KY_MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];

let ruHeaderDateFmt: Intl.DateTimeFormat | null = null;
const headerDateCache = new Map<string, string>();

function getRuHeaderDateFmt(): Intl.DateTimeFormat {
  if (!ruHeaderDateFmt) {
    ruHeaderDateFmt = new Intl.DateTimeFormat('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  }
  return ruHeaderDateFmt;
}

export function formatHeaderDate(dateStr: string, lang: Lang = 'ky'): string {
  const cacheKey = `${dateStr}|${lang}`;
  const cached = headerDateCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;

  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const result =
    lang === 'ky'
      ? `${KY_WEEKDAYS[utcDate.getUTCDay()]}, ${d}-${KY_MONTHS[utcDate.getUTCMonth()]}`
      : getRuHeaderDateFmt().format(utcDate);

  if (headerDateCache.size > 64) headerDateCache.clear();
  headerDateCache.set(cacheKey, result);
  return result;
}

export function getLastNDays(n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(getLocalDateStr(-i));
  }
  return days;
}

export function getDayNumber(dateStr: string): number {
  return Number(dateStr.split('-')[2]);
}
