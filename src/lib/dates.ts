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

export function formatHeaderDate(dateStr: string, lang: Lang = 'ky'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12, 0, 0);
  if (lang === 'ky') {
    const weekday = KY_WEEKDAYS[date.getDay()];
    const monthName = KY_MONTHS[date.getMonth()];
    return `${weekday}, ${d}-${monthName}`;
  }
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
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
