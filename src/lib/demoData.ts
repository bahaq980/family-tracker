import type { DailyLog, HabitDefinition, PrayersMap, Profile } from '../types';
import { getLocalDateStr } from './dates';

export interface DemoStoreState {
  currentUserId: string;
  inviteCode: string;
  profiles: Profile[];
  habits: HabitDefinition[];
  logs: DailyLog[];
}

const STORAGE_KEY = 'family_tracker_demo_v2';

const DEFAULT_HABITS: HabitDefinition[] = [
  {
    id: 'h-phone-free',
    title: '20+ минут без телефона после пробуждения',
    is_pinned: true,
    points: 20,
    sort_order: 1,
  },
  {
    id: 'h-reading',
    title: 'Чтение 15 минут',
    is_pinned: false,
    points: 10,
    sort_order: 2,
  },
  {
    id: 'h-exercise',
    title: 'Зарядка / прогулка',
    is_pinned: false,
    points: 10,
    sort_order: 3,
  },
  {
    id: 'h-sleep',
    title: 'Сон до 23:00',
    is_pinned: false,
    points: 10,
    sort_order: 4,
  },
];

const DEFAULT_PROFILES: Profile[] = [
  { id: 'demo-amir', display_name: 'Амир', role: 'admin' },
  { id: 'demo-madina', display_name: 'Мадина', role: 'member' },
  { id: 'demo-yusuf', display_name: 'Юсуф', role: 'member' },
  { id: 'demo-leyla', display_name: 'Лейла', role: 'member' },
];

function makePrayers(completedCount: number, withSunna = false): PrayersMap {
  const keys = ['fajr', 'zuhr', 'asr', 'maghrib', 'isha'] as const;
  const map: PrayersMap = {};
  keys.forEach((k, idx) => {
    const done = idx < completedCount;
    map[k] = {
      fard: done,
      fardStatus: done ? 'ontime' : undefined,
      sunnaDone: done && withSunna && k !== 'asr',
    };
  });
  return map;
}

function seedDemoData(): DemoStoreState {
  const logs: DailyLog[] = [];

  for (let offset = -29; offset <= 0; offset++) {
    const dateStr = getLocalDateStr(offset);

    if (offset === 0) {
      logs.push({
        user_id: 'demo-amir',
        log_date: dateStr,
        prayers: {
          fajr: { fard: true, fardStatus: 'ontime', sunnaDone: true },
        },
        completed_habits: ['h-reading'],
      });
    } else {
      const amirStreakActive = offset >= -6;
      const amirHabits = amirStreakActive
        ? ['h-phone-free', ...(Math.abs(offset) % 2 === 0 ? ['h-reading', 'h-exercise'] : ['h-sleep'])]
        : Math.abs(offset) % 3 !== 0
          ? ['h-phone-free', 'h-reading']
          : ['h-exercise'];

      const prayerScore = offset === -1 ? 4 : Math.abs(offset) % 4 === 0 ? 4 : 5;
      logs.push({
        user_id: 'demo-amir',
        log_date: dateStr,
        prayers: makePrayers(prayerScore, offset >= -5),
        completed_habits: amirHabits,
      });
    }

    const madinaHabits =
      offset >= -9
        ? ['h-phone-free', 'h-reading', ...(Math.abs(offset) % 2 === 0 ? ['h-sleep'] : ['h-exercise'])]
        : ['h-reading', 'h-sleep'];
    logs.push({
      user_id: 'demo-madina',
      log_date: dateStr,
      prayers: {},
      completed_habits: offset === 0 ? ['h-phone-free', 'h-reading'] : madinaHabits,
    });

    const yusufHabits =
      offset >= -3
        ? ['h-phone-free', 'h-exercise']
        : Math.abs(offset) % 2 === 0
          ? ['h-exercise', 'h-sleep']
          : ['h-reading'];
    logs.push({
      user_id: 'demo-yusuf',
      log_date: dateStr,
      prayers: {},
      completed_habits: offset === 0 ? ['h-exercise'] : yusufHabits,
    });

    const leylaHabits =
      offset >= -4
        ? ['h-phone-free', 'h-reading', 'h-sleep']
        : Math.abs(offset) % 3 === 0
          ? ['h-phone-free']
          : ['h-reading'];
    logs.push({
      user_id: 'demo-leyla',
      log_date: dateStr,
      prayers: {},
      completed_habits: offset === 0 ? ['h-phone-free'] : leylaHabits,
    });
  }

  return {
    currentUserId: 'demo-amir',
    inviteCode: 'NUR-FAMILY-2026',
    profiles: DEFAULT_PROFILES,
    habits: DEFAULT_HABITS,
    logs,
  };
}

export function loadDemoState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStoreState;
      if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.habits)) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const fresh = seedDemoData();
  saveDemoState(fresh);
  return fresh;
}

export function saveDemoState(state: DemoStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
