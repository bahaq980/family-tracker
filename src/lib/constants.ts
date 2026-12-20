import type { PrayerKey } from '../types';

export interface PrayerConfig {
  key: PrayerKey;
  name: string;
  secondaryName?: string;
  defaultStart: string;
  hasSunna: boolean;
  isWajib?: boolean;
}

export const SUNRISE_DEFAULT = '07:15';

export const PRAYERS: PrayerConfig[] = [
  {
    key: 'fajr',
    name: 'Багымдат',
    secondaryName: 'Фаджр',
    defaultStart: '05:30',
    hasSunna: true,
  },
  {
    key: 'zuhr',
    name: 'Бешим',
    secondaryName: 'Зухр',
    defaultStart: '12:30',
    hasSunna: true,
  },
  {
    key: 'asr',
    name: 'Аср',
    defaultStart: '15:15',
    hasSunna: false,
  },
  {
    key: 'maghrib',
    name: 'Шам',
    secondaryName: 'Магриб',
    defaultStart: '17:45',
    hasSunna: true,
  },
  {
    key: 'isha',
    name: 'Куптан',
    secondaryName: 'Иша',
    defaultStart: '19:15',
    hasSunna: true,
  },
  {
    key: 'witr',
    name: 'Витр',
    secondaryName: 'Ваджиб',
    defaultStart: '19:30',
    hasSunna: false,
    isWajib: true,
  },
];

export const PINNED_HABIT_NOTE = 'Отмечается после утреннего ритуала';
