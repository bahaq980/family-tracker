import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  MapPin,
  MoonStar,
  Plus,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';
import { PRAYERS } from '../lib/constants';
import { formatHeaderDate } from '../lib/dates';
import { getT } from '../lib/i18n';
import {
  getCityClock,
  getMakruhState,
  getSelectedCity,
  type PrayerTimingState,
} from '../lib/prayerSchedule';
import type {
  AppSettings,
  DailyLog,
  HabitDefinition,
  Lang,
  PrayerEntry,
  PrayerKey,
  PrayerStatus,
  Profile,
} from '../types';
import {
  formatHijriDate,
  getDailyReminder,
  getHijriOffset,
  MosqueLineArt,
  setHijriOffset,
} from './IslamicDecor';
import { PrayerSection } from './PrayerSection';

interface TodayTabProps {
  lang: Lang;
  settings: AppSettings;
  user: Profile | null;
  profiles?: Profile[];
  isDemoMode?: boolean;
  nowMs?: number;
  onSwitchUser?: (userId: string) => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  activeLog: DailyLog;
  prayerSchedule: Record<PrayerKey, PrayerTimingState>;
  prayerProgress: {
    fardDone: number;
    fardTotal: number;
    sunnaDone: number;
    sunnaTotal: number;
  };
  qazaStats: {
    fromLogs: number;
    byPrayer: Record<PrayerKey, number>;
    manualOffset: number;
    total: number;
  };
  onPayOffOneQaza: (prayerKey: PrayerKey) => Promise<boolean>;
  dayProgress: { done: number; total: number; pct: number };
  pinnedHabit: HabitDefinition | undefined;
  otherHabits: HabitDefinition[];
  onMarkPrayer: (prayerKey: PrayerKey, status: PrayerStatus, includeSunna?: boolean) => void;
  onUnmarkFard: (prayerKey: PrayerKey) => PrayerEntry | undefined;
  onToggleSunna: (prayerKey: PrayerKey) => PrayerEntry | undefined;
  onRestorePrayerSnapshot: (
    dateStr: string,
    prayerKey: PrayerKey,
    snapshot: PrayerEntry | undefined
  ) => void;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string) => Promise<void> | void;
}

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function TodayTab({
  lang,
  settings,
  user,
  profiles = [],
  isDemoMode = false,
  nowMs,
  onSwitchUser,
  selectedDate,
  onSelectDate,
  activeLog,
  prayerSchedule,
  prayerProgress,
  qazaStats,
  onPayOffOneQaza,
  dayProgress,
  pinnedHabit,
  otherHabits,
  onMarkPrayer,
  onUnmarkFard,
  onToggleSunna,
  onRestorePrayerSnapshot,
  onToggleHabit,
  onAddHabit,
}: TodayTabProps) {
  const t = getT(lang);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [showQazaModal, setShowQazaModal] = useState(false);
  const [qazaToast, setQazaToast] = useState<string | null>(null);
  const [hijriOffset, setHijriOffsetState] = useState<-1 | 0 | 1>(() => getHijriOffset());
  const [showHijriAdjust, setShowHijriAdjust] = useState(false);
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());

  useModalA11y(showQazaModal, () => setShowQazaModal(false));

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const selectedCity = getSelectedCity(settings);
  const cityClock = getCityClock(selectedCity.timeZone, effectiveNowMs);
  const makruh = getMakruhState(effectiveNowMs, settings);
  const todayStr = cityClock.dateStr;
  const yesterdayStr = shiftDateStr(todayStr, -1);
  const isToday = selectedDate === todayStr;
  const cityName = lang === 'ky' ? selectedCity.nameKy : selectedCity.nameRu;
  const hijriLabel = formatHijriDate(selectedDate, lang, hijriOffset);
  const reminder = getDailyReminder(selectedDate);

  const allHabits = [...(pinnedHabit ? [pinnedHabit] : []), ...otherHabits];
  const habitsTotal = allHabits.length;
  const habitsDone = allHabits.filter((h) => activeLog.completed_habits.includes(h.id)).length;
  const fardPct =
    prayerProgress.fardTotal > 0
      ? Math.round((prayerProgress.fardDone / prayerProgress.fardTotal) * 100)
      : 0;
  const habitsPct = habitsTotal > 0 ? Math.round((habitsDone / habitsTotal) * 100) : 0;

  const handleChangeHijriOffset = (next: -1 | 0 | 1) => {
    setHijriOffset(next);
    setHijriOffsetState(next);
  };

  const handleSubmitHabit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newHabitTitle.trim();
    if (!trimmed) return;
    setNewHabitTitle('');
    setShowAddForm(false);
    await onAddHabit(trimmed);
  };

  const handlePayQaza = async (key: PrayerKey) => {
    const ok = await onPayOffOneQaza(key);
    if (ok) {
      setQazaToast(t.today.qazaPaidToast(t.prayers[key].name));
      window.setTimeout(() => setQazaToast(null), 2600);
    }
  };

  const isPinnedDone = pinnedHabit
    ? activeLog.completed_habits.includes(pinnedHabit.id)
    : false;

  const makruhReasonText =
    makruh.reasonKey === 'sunrise'
      ? t.today.makruhSunrise
      : makruh.reasonKey === 'zenith'
        ? t.today.makruhZenith
        : t.today.makruhSunset;

  const memberFallback = lang === 'ky' ? 'Катышуучу' : 'Участник';
  const generalLabel = lang === 'ky' ? 'жалпы' : 'общий';
  const hijriAdjustLabel = lang === 'ky' ? 'Хижра оңдоо:' : 'Поправка Хиджры:';

  return (
    <div className="space-y-4">
      <header className="relative overflow-hidden rounded-2xl border border-[#1E6B52]/25 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.07)] backdrop-blur-md dark:border-[#10B981]/30 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
        <svg
          viewBox="0 0 200 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-5 w-44 text-[#C59B27]/40 dark:text-[#F59E0B]/35"
        >
          <path d="M10 24 C50 24, 80 6, 100 2 C120 6, 150 24, 190 24" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <MosqueLineArt className="pointer-events-none absolute -bottom-1 right-1 h-20 w-56 text-[#1E6B52] opacity-[0.22] dark:text-[#34D399] dark:opacity-[0.26]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {isDemoMode && onSwitchUser && profiles.length > 1 ? (
              <div className="relative inline-flex items-center">
                <Users className="pointer-events-none mr-1 h-3.5 w-3.5 text-[#1E6B52] dark:text-[#10B981]" />
                <select
                  aria-label={t.today.switchMemberHint}
                  value={user?.id ?? ''}
                  onChange={(e) => onSwitchUser(e.target.value)}
                  className="max-w-[135px] rounded-lg border border-[#1E6B52]/25 bg-[#FAF7F0]/90 px-2 py-1 text-xs font-semibold text-[#1C1917] focus:border-[#1E6B52] focus:outline-none dark:border-[#26473E] dark:bg-[#152B25] dark:text-[#F3F4F6]"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-sm font-medium text-[#78716C] dark:text-[#9CA3AF]">
                {user?.display_name ?? memberFallback}
              </p>
            )}
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1E6B52]/20 bg-[#1E6B52]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E6B52] dark:border-[#10B981]/25 dark:bg-[#10B981]/15 dark:text-[#34D399]">
              <MapPin className="h-3 w-3" />
              <span>{cityName}</span>
              <span>·</span>
              <span>{cityClock.timeLabel}</span>
            </span>
          </div>

          <div
            role="group"
            aria-label={t.today.today}
            className="inline-flex shrink-0 rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 p-0.5 dark:border-[#1F3A33] dark:bg-[#0D1A16]/90"
          >
            <button
              type="button"
              onClick={() => onSelectDate(yesterdayStr)}
              aria-pressed={!isToday}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                !isToday
                  ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#152B25] dark:text-[#F3F4F6]'
                  : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF]'
              }`}
            >
              {t.today.yesterday}
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(todayStr)}
              aria-pressed={isToday}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                isToday
                  ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#152B25] dark:text-[#F3F4F6]'
                  : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF]'
              }`}
            >
              {t.today.today}
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-2.5">
          <h1 className="break-words text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
            {formatHeaderDate(selectedDate, lang)}
          </h1>
          {hijriLabel && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHijriAdjust((prev) => !prev)}
                aria-expanded={showHijriAdjust}
                className="inline-flex items-center gap-1 rounded-full border border-[#C59B27]/35 bg-[#C59B27]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#8C6810] transition-colors hover:bg-[#C59B27]/20 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]"
              >
                <MoonStar className="h-3 w-3" />
                <span>{hijriLabel}</span>
                {hijriOffset !== 0 && (
                  <span className="opacity-80">({hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset})</span>
                )}
              </button>

              {showHijriAdjust && (
                <div className="inline-flex items-center gap-1 rounded-full border border-[#C59B27]/30 bg-white/90 px-2 py-0.5 text-[11px] dark:border-[#F59E0B]/30 dark:bg-[#0D1A16]/90">
                  <span className="text-[#78716C] dark:text-[#9CA3AF]">{hijriAdjustLabel}</span>
                  {([-1, 0, 1] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleChangeHijriOffset(val)}
                      aria-pressed={hijriOffset === val}
                      className={`rounded-md px-1.5 py-0.5 font-semibold transition-colors ${
                        hijriOffset === val
                          ? 'bg-[#C59B27] text-white dark:bg-[#F59E0B] dark:text-[#2B1200]'
                          : 'text-[#57534E] hover:bg-[#FAF7F0] dark:text-[#D1D5DB]'
                      }`}
                    >
                      {val > 0 ? `+${val}` : String(val)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative z-10 mt-3.5 rounded-xl border border-[#C59B27]/25 bg-[#FAF7F0]/75 p-2.5 dark:border-[#1F3A33] dark:bg-[#0D1A16]/70">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#57534E] dark:text-[#9CA3AF]">
              {t.today.dayProgress}
            </span>
            <span className="font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              {dayProgress.done} {t.today.of} {dayProgress.total} ({dayProgress.pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6DFD1] dark:bg-[#1C2C27]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1E6B52] to-[#C59B27] transition-all duration-300 dark:from-[#10B981] dark:to-[#F59E0B]"
              style={{ width: `${dayProgress.pct}%` }}
            />
          </div>

          {/* Раздельный учёт Парз и Привычек */}
          <div className="mt-2.5 grid grid-cols-2 gap-3 border-t border-[#1E6B52]/10 pt-2 dark:border-[#1F3A33]">
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#1E6B52] dark:text-[#34D399]">
                  {t.today.fard}
                </span>
                <span className="font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                  {prayerProgress.fardDone}/{prayerProgress.fardTotal}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E6DFD1] dark:bg-[#1C2C27]">
                <div
                  className="h-full rounded-full bg-[#1E6B52] transition-all duration-300 dark:bg-[#10B981]"
                  style={{ width: `${fardPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#9A7415] dark:text-[#FBBF24]">
                  {t.progress.habits}
                </span>
                <span className="font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                  {habitsDone}/{habitsTotal}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E6DFD1] dark:bg-[#1C2C27]">
                <div
                  className="h-full rounded-full bg-[#C59B27] transition-all duration-300 dark:bg-[#F59E0B]"
                  style={{ width: `${habitsPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {qazaStats.total > 0 && (
          <button
            type="button"
            onClick={() => setShowQazaModal(true)}
            className="relative z-10 mt-3 flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/95 px-3 py-2 text-xs transition-colors hover:bg-[#FEF3C7] dark:border-[#92400E]/60 dark:bg-[#451A03]/75 dark:hover:bg-[#451A03]/90"
          >
            <span className="font-medium text-[#92400E] dark:text-[#FDE68A]">
              {t.today.qazaSummaryLabel}
            </span>
            <span className="font-bold text-[#B45309] dark:text-[#FBBF24]">
              {qazaStats.total} · {t.today.payQazaBtn}
            </span>
          </button>
        )}
      </header>

      {isToday && makruh.isMakruh && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB]/90 px-4 py-3 text-xs text-[#92400E] backdrop-blur-md dark:border-[#B45309]/50 dark:bg-[#451A03]/80 dark:text-[#FDE68A]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
          <div className="break-words">
            <p className="font-semibold">{t.today.makruhBannerTitle}</p>
            <p className="mt-0.5 opacity-90">{makruhReasonText}</p>
          </div>
        </div>
      )}

      <PrayerSection
        lang={lang}
        settings={settings}
        selectedDate={selectedDate}
        activeLog={activeLog}
        prayerSchedule={prayerSchedule}
        prayerProgress={prayerProgress}
        nowMs={effectiveNowMs}
        isMakruh={isToday && makruh.isMakruh}
        makruhReason={makruhReasonText}
        onMarkPrayer={onMarkPrayer}
        onUnmarkFard={onUnmarkFard}
        onToggleSunna={onToggleSunna}
        onRestoreSnapshot={onRestorePrayerSnapshot}
      />

      <section
        aria-label={t.today.habitsTitle}
        className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
            {t.today.habitsTitle}
          </h2>
          {user?.role === 'admin' && !showAddForm && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#1E6B52] hover:bg-[#1E6B52]/10 dark:text-[#34D399]"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.today.addHabit}
            </button>
          )}
        </div>

        {pinnedHabit && (
          <button
            type="button"
            onClick={() => onToggleHabit(pinnedHabit.id)}
            aria-pressed={isPinnedDone}
            className={`mb-3 flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
              isPinnedDone
                ? 'border-[#1E6B52]/45 bg-[#1E6B52]/12 dark:border-[#10B981]/45 dark:bg-[#10B981]/16'
                : 'border-[#C59B27]/30 bg-[#FAF7F0]/85 hover:border-[#1E6B52]/40 dark:border-[#1F3A33] dark:bg-[#0D1A16]/80'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isPinnedDone
                    ? 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]'
                    : 'bg-white text-[#1E6B52] shadow-2xs dark:bg-[#152B25] dark:text-[#34D399]'
                }`}
              >
                <Smartphone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="break-words text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                    {pinnedHabit.title}
                  </span>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C59B27] dark:text-[#FBBF24]" />
                </div>
                <p className="break-words text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                  {t.today.pinnedNote}
                </p>
              </div>
            </div>

            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                isPinnedDone
                  ? 'border-[#1E6B52] bg-[#1E6B52] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#052018]'
                  : 'border-[#D6D3D1] bg-white dark:border-[#26473E] dark:bg-[#152B25]'
              }`}
            >
              {isPinnedDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
            </span>
          </button>
        )}

        <div className="divide-y divide-[#1E6B52]/10 dark:divide-[#1F3A33]">
          {otherHabits.map((habit) => {
            const done = activeLog.completed_habits.includes(habit.id);
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => onToggleHabit(habit.id)}
                aria-pressed={done}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 py-3 text-left first:pt-1 last:pb-1"
              >
                <span
                  className={`break-words text-[15px] transition-colors ${
                    done
                      ? 'text-[#78716C] line-through dark:text-[#6B7280]'
                      : 'text-[#1C1917] dark:text-[#F3F4F6]'
                  }`}
                >
                  {habit.title}
                </span>

                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    done
                      ? 'border-[#1E6B52] bg-[#1E6B52] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#052018]'
                      : 'border-[#D6D3D1] bg-white dark:border-[#26473E] dark:bg-[#152B25]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </span>
              </button>
            );
          })}

          {otherHabits.length === 0 && !showAddForm && (
            <p className="py-2 text-xs text-[#A8A29E] dark:text-[#6B7280]">
              {t.today.noExtraHabits}
            </p>
          )}
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmitHabit}
            className="mt-3 space-y-2 border-t border-[#1E6B52]/10 pt-3 dark:border-[#1F3A33]"
          >
            <input
              type="text"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
              placeholder={t.today.addHabitPlaceholder}
              maxLength={80}
              autoFocus
              className="w-full rounded-xl border border-[#D6D3D1] bg-[#FAF7F0] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E6B52] focus:bg-white focus:outline-none dark:border-[#26473E] dark:bg-[#0D1A16] dark:text-[#F3F4F6]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setNewHabitTitle('');
                }}
                className="min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-medium text-[#78716C] hover:bg-[#F5F5F4] dark:text-[#9CA3AF]"
              >
                {t.today.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[38px] rounded-xl bg-[#1E6B52] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#175440] dark:bg-[#10B981] dark:text-[#052018]"
              >
                {t.today.add}
              </button>
            </div>
          </form>
        )}
      </section>

      <aside
        aria-label={t.today.dailyReminderTitle}
        className="rounded-2xl border border-[#C59B27]/35 bg-white/82 px-4 py-3.5 shadow-[0_4px_16px_rgba(197,155,39,0.06)] backdrop-blur-md dark:border-[#F59E0B]/25 dark:bg-[#10221D]/80"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#9A7415] dark:text-[#FBBF24]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{t.today.dailyReminderTitle}</span>
        </div>
        <p className="mt-1.5 break-words text-xs leading-relaxed text-[#44403C] dark:text-[#D1D5DB]">
          {lang === 'ky' ? reminder.ky : reminder.ru}
        </p>
        <p className="mt-1 text-[11px] font-medium text-[#8C857B] dark:text-[#8E9A96]">
          — {lang === 'ky' ? reminder.sourceKy : reminder.sourceRu}
        </p>
      </aside>

      {showQazaModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.today.payQazaTitle}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => setShowQazaModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1E6B52]/25 bg-white/95 p-5 shadow-xl backdrop-blur-md dark:border-[#10B981]/30 dark:bg-[#10221D]/95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                {t.today.payQazaTitle}
              </h3>
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#B45309] dark:bg-[#451A03] dark:text-[#FBBF24]">
                {qazaStats.total}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.today.payQazaDesc}</p>

            {qazaToast && (
              <div className="mt-2.5 rounded-xl bg-[#1E6B52] px-3 py-2 text-xs font-medium text-white dark:bg-[#10B981] dark:text-[#052018]">
                {qazaToast}
              </div>
            )}

            <div className="mt-3 divide-y divide-[#1E6B52]/10 dark:divide-[#1F3A33]">
              {PRAYERS.map((p) => {
                const count = qazaStats.byPrayer[p.key] ?? 0;
                const canPay = count > 0 || qazaStats.manualOffset > 0;
                return (
                  <div key={p.key} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="text-sm font-medium text-[#1C1917] dark:text-[#F3F4F6]">
                        {t.prayers[p.key].name}
                      </span>
                      <span className="ml-2 text-xs text-[#78716C] dark:text-[#9CA3AF]">
                        ({count > 0 ? count : qazaStats.manualOffset > 0 ? generalLabel : 0})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canPay}
                      onClick={() => handlePayQaza(p.key)}
                      className="min-h-[38px] rounded-xl bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B45309] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      {t.today.payQazaBtn}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowQazaModal(false)}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#E7E5E4] bg-[#F7F5F0] px-4 py-2 text-xs font-medium text-[#78716C] dark:border-[#1F3A33] dark:bg-[#0D1A16] dark:text-[#9CA3AF]"
            >
              {t.today.qazaCancelBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
