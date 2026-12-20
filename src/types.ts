export type PrayerKey = 'fajr' | 'zuhr' | 'asr' | 'maghrib' | 'isha' | 'witr';

export type PrayerStatus = 'ontime' | 'qaza';

export type Lang = 'ky' | 'ru';

export type ThemeMode = 'light' | 'dark';

export type Madhhab = 'hanafi' | 'standard';

export type KyrgyzCityId =
  | 'bishkek'
  | 'osh'
  | 'cholpon-ata'
  | 'karakol'
  | 'jalal-abad'
  | 'naryn'
  | 'talas'
  | 'batken'
  | 'almaty'
  | 'moscow'
  | 'istanbul'
  | 'makkah'
  | 'custom';

export interface AppSettings {
  lang: Lang;
  theme?: ThemeMode;
  largeText: boolean;
  cityId: KyrgyzCityId;
  customCoords?: { lat: number; lng: number };
  madhhab: Madhhab;
  manualQazaOffset: number;
  manualQazaByPrayer?: Partial<Record<PrayerKey, number>>;
  notifyBeforeEnd?: boolean;
  weeklyFamilyGoal?: number;
}

export interface PrayerEntry {
  fard: boolean;
  fardStatus?: PrayerStatus;
  sunnaDone?: boolean;
  sunna?: {
    before?: boolean;
    after?: boolean;
  };
}

export type PrayersMap = Partial<Record<PrayerKey, PrayerEntry>>;

export interface DailyLog {
  id?: string;
  user_id: string;
  log_date: string;
  prayers: PrayersMap;
  completed_habits: string[];
  updated_at?: string;
}

export interface Profile {
  id: string;
  display_name: string;
  role: 'admin' | 'member';
  created_at?: string;
}

export interface HabitDefinition {
  id: string;
  title: string;
  is_pinned: boolean;
  points: number;
  sort_order: number;
}

export interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  habit_points: number;
  phone_free_streak: number;
}

export interface PeriodStats {
  prayerPct: number;
  habitPct: number;
}

export type AppTab = 'today' | 'progress' | 'family' | 'settings';
