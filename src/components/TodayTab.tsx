import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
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

function AddHabitForm({
  placeholder,
  cancelLabel,
  addLabel,
  onCancel,
  onSubmitTitle,
}: {
  placeholder: string;
  cancelLabel: string;
  addLabel: string;
  onCancel: () => void;
  onSubmitTitle: (title: string) => Promise<void> | void;
}) {
  const [title, setTitle] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setTitle('');
    onCancel();
    await onSubmitTitle(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3"
    >
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={placeholder}
        maxLength={80}
        autoFocus
        className="ui-well w-full px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="ui-press min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          className="ui-press min-h-[38px] rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          {addLabel}
        </button>
      </div>
    </form>
  );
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
  const [showQazaModal, setShowQazaModal] = useState(false);
  const [qazaToast, setQazaToast] = useState<string | null>(null);
  const [hijriOffset, setHijriOffsetState] = useState<-1 | 0 | 1>(() => getHijriOffset());
  const [showHijriAdjust, setShowHijriAdjust] = useState(false);
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());
  const qazaTimerRef = useRef<number | null>(null);

  useModalA11y(showQazaModal, () => setShowQazaModal(false));

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  useEffect(() => {
    return () => {
      if (qazaTimerRef.current) window.clearTimeout(qazaTimerRef.current);
    };
  }, []);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const minuteKey = Math.floor(effectiveNowMs / 60000);
  const selectedCity = getSelectedCity(settings);
  const cityClock = useMemo(
    () => getCityClock(selectedCity.timeZone, minuteKey * 60000),
    [selectedCity.timeZone, minuteKey]
  );
  const makruh = useMemo(
    () => getMakruhState(minuteKey * 60000, settings),
    [minuteKey, settings]
  );
  const todayStr = cityClock.dateStr;
  const yesterdayStr = useMemo(() => shiftDateStr(todayStr, -1), [todayStr]);
  const isToday = selectedDate === todayStr;
  const cityName = lang === 'ky' ? selectedCity.nameKy : selectedCity.nameRu;
  const hijriLabel = useMemo(
    () => formatHijriDate(selectedDate, lang, hijriOffset),
    [selectedDate, lang, hijriOffset]
  );
  const reminder = useMemo(() => getDailyReminder(selectedDate), [selectedDate]);

  const allHabits = useMemo(
    () => [...(pinnedHabit ? [pinnedHabit] : []), ...otherHabits],
    [pinnedHabit, otherHabits]
  );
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

  const handlePayQaza = async (key: PrayerKey) => {
    const ok = await onPayOffOneQaza(key);
    if (ok) {
      setQazaToast(t.today.qazaPaidToast(t.prayers[key].name));
      if (qazaTimerRef.current) window.clearTimeout(qazaTimerRef.current);
      qazaTimerRef.current = window.setTimeout(() => setQazaToast(null), 2600);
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
      <header className="ui-card relative overflow-hidden p-4 sm:p-5">
        <MosqueLineArt className="pointer-events-none absolute -bottom-1 right-1 h-20 w-56 text-[var(--accent)] opacity-[0.14] dark:opacity-[0.18]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {isDemoMode && onSwitchUser && profiles.length > 1 ? (
              <div className="relative inline-flex items-center">
                <Users className="pointer-events-none mr-1.5 h-3.5 w-3.5 text-[var(--accent)]" />
                <select
                  aria-label={t.today.switchMemberHint}
                  value={user?.id ?? ''}
                  onChange={(e) => onSwitchUser(e.target.value)}
                  className="ui-well max-w-[140px] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                {user?.display_name ?? memberFallback}
              </p>
            )}
            <span className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              <MapPin className="h-3 w-3" />
              <span>{cityName}</span>
              <span>·</span>
              <span>{cityClock.timeLabel}</span>
            </span>
          </div>

          <div
            role="group"
            aria-label={t.today.today}
            className="ui-well inline-flex shrink-0 p-0.5"
          >
            <button
              type="button"
              onClick={() => onSelectDate(yesterdayStr)}
              aria-pressed={!isToday}
              className={`ui-press min-h-[34px] rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                !isToday
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.today.yesterday}
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(todayStr)}
              aria-pressed={isToday}
              className={`ui-press min-h-[34px] rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                isToday
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.today.today}
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-3">
          <h1 className="break-words text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatHeaderDate(selectedDate, lang)}
          </h1>
          {hijriLabel && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHijriAdjust((prev) => !prev)}
                aria-expanded={showHijriAdjust}
                className="ui-press inline-flex items-center gap-1 rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold)]"
              >
                <MoonStar className="h-3 w-3" />
                <span>{hijriLabel}</span>
                {hijriOffset !== 0 && (
                  <span className="tabular-nums opacity-80">
                    ({hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset})
                  </span>
                )}
              </button>

              {showHijriAdjust && (
                <div className="ui-well inline-flex items-center gap-1 px-2 py-0.5 text-[11px]">
                  <span className="text-[var(--text-muted)]">{hijriAdjustLabel}</span>
                  {([-1, 0, 1] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleChangeHijriOffset(val)}
                      aria-pressed={hijriOffset === val}
                      className={`tabular-nums rounded-md px-1.5 py-0.5 font-semibold transition-colors ${
                        hijriOffset === val
                          ? 'bg-[var(--gold)] text-[var(--text-on-gold)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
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

        <div className="ui-well relative z-10 mt-4 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {t.today.dayProgress}
            </span>
            <span className="tabular-nums font-bold text-[var(--text-primary)]">
              {dayProgress.done} {t.today.of} {dayProgress.total} ({dayProgress.pct}%)
            </span>
          </div>
          <div className="ui-track h-2 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)] transition-all duration-300"
              style={{ width: `${dayProgress.pct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-2.5">
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--accent)]">{t.today.fard}</span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {prayerProgress.fardDone}/{prayerProgress.fardTotal}
                </span>
              </div>
              <div className="ui-track mt-1 h-1.5 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                  style={{ width: `${fardPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--gold)]">{t.progress.habits}</span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {habitsDone}/{habitsTotal}
                </span>
              </div>
              <div className="ui-track mt-1 h-1.5 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-[var(--gold)] transition-all duration-300"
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
            className="ui-press relative z-10 mt-3 flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-gold)] bg-[var(--gold-soft)] px-3.5 py-2 text-xs transition-colors"
          >
            <span className="font-medium text-[var(--text-primary)]">
              {t.today.qazaSummaryLabel}
            </span>
            <span className="tabular-nums font-bold text-[var(--gold)]">
              {qazaStats.total} · {t.today.payQazaBtn}
            </span>
          </button>
        )}
      </header>

      {isToday && makruh.isMakruh && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-gold)] bg-[var(--gold-soft)] px-4 py-3 text-xs text-[var(--text-primary)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
          <div className="break-words">
            <p className="font-semibold">{t.today.makruhBannerTitle}</p>
            <p className="mt-0.5 text-[var(--text-secondary)]">{makruhReasonText}</p>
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

      <section aria-label={t.today.habitsTitle} className="ui-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            {t.today.habitsTitle}
          </h2>
          {user?.role === 'admin' && !showAddForm && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="ui-press inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]"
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
            className={`ui-press mb-3 flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              isPinnedDone
                ? 'border-[var(--border-accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-accent)]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  isPinnedDone
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--accent)] shadow-xs'
                }`}
              >
                <Smartphone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="break-words text-sm font-semibold text-[var(--text-primary)]">
                    {pinnedHabit.title}
                  </span>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--gold)]" />
                </div>
                <p className="break-words text-[11px] text-[var(--text-muted)]">
                  {t.today.pinnedNote}
                </p>
              </div>
            </div>

            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                isPinnedDone
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--text-on-accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              {isPinnedDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
            </span>
          </button>
        )}

        <div className="divide-y divide-[var(--border-subtle)]">
          {otherHabits.map((habit) => {
            const done = activeLog.completed_habits.includes(habit.id);
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => onToggleHabit(habit.id)}
                aria-pressed={done}
                className="ui-press flex min-h-[48px] w-full items-center justify-between gap-3 py-3 text-left first:pt-1 last:pb-1"
              >
                <span
                  className={`break-words text-[15px] font-medium transition-colors ${
                    done ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {habit.title}
                </span>

                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    done
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--text-on-accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </span>
              </button>
            );
          })}

          {otherHabits.length === 0 && !showAddForm && (
            <p className="py-2 text-xs text-[var(--text-muted)]">{t.today.noExtraHabits}</p>
          )}
        </div>

        {showAddForm && (
          <AddHabitForm
            placeholder={t.today.addHabitPlaceholder}
            cancelLabel={t.today.cancel}
            addLabel={t.today.add}
            onCancel={() => setShowAddForm(false)}
            onSubmitTitle={onAddHabit}
          />
        )}
      </section>

      <aside aria-label={t.today.dailyReminderTitle} className="ui-card px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--gold)]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{t.today.dailyReminderTitle}</span>
        </div>
        <p className="mt-1.5 break-words text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {lang === 'ky' ? reminder.ky : reminder.ru}
        </p>
        <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
          — {lang === 'ky' ? reminder.sourceKy : reminder.sourceRu}
        </p>
      </aside>

      {showQazaModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.today.payQazaTitle}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
          onClick={() => setShowQazaModal(false)}
        >
          <div className="ui-card ui-fade-in w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {t.today.payQazaTitle}
              </h3>
              <span className="tabular-nums rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--gold)]">
                {qazaStats.total}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t.today.payQazaDesc}</p>

            {qazaToast && (
              <div className="mt-2.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--text-on-accent)]">
                {qazaToast}
              </div>
            )}

            <div className="mt-3 divide-y divide-[var(--border-subtle)]">
              {PRAYERS.map((p) => {
                const count = qazaStats.byPrayer[p.key] ?? 0;
                const canPay = count > 0 || qazaStats.manualOffset > 0;
                return (
                  <div key={p.key} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {t.prayers[p.key].name}
                      </span>
                      <span className="tabular-nums ml-2 text-xs text-[var(--text-muted)]">
                        ({count > 0 ? count : qazaStats.manualOffset > 0 ? generalLabel : 0})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canPay}
                      onClick={() => handlePayQaza(p.key)}
                      className="ui-press min-h-[38px] rounded-xl bg-[var(--gold)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-on-gold)] disabled:cursor-not-allowed disabled:opacity-35"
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
              className="ui-press ui-well mt-4 flex min-h-[44px] w-full items-center justify-center px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t.today.qazaCancelBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
