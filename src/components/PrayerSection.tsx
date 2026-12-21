import { memo, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Clock, MoonStar, RotateCcw, Sparkles } from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';
import { PRAYERS } from '../lib/constants';
import { getT } from '../lib/i18n';
import {
  getCityClock,
  getSelectedCity,
  isSunnaChecked,
  type PrayerTimingState,
} from '../lib/prayerSchedule';
import type { AppSettings, DailyLog, Lang, PrayerEntry, PrayerKey, PrayerStatus } from '../types';

interface PrayerSectionProps {
  lang: Lang;
  settings: AppSettings;
  selectedDate: string;
  activeLog: DailyLog;
  prayerSchedule: Record<PrayerKey, PrayerTimingState>;
  prayerProgress: {
    fardDone: number;
    fardTotal: number;
    sunnaDone: number;
    sunnaTotal: number;
  };
  nowMs?: number;
  isMakruh?: boolean;
  makruhReason?: string;
  onMarkPrayer: (prayerKey: PrayerKey, status: PrayerStatus, includeSunna?: boolean) => void;
  onUnmarkFard: (prayerKey: PrayerKey) => PrayerEntry | undefined;
  onToggleSunna: (prayerKey: PrayerKey) => PrayerEntry | undefined;
  onRestoreSnapshot: (
    dateStr: string,
    prayerKey: PrayerKey,
    snapshot: PrayerEntry | undefined
  ) => void;
}

interface ToastState {
  message: string;
  undo?: () => void;
}

function formatDuration(ms: number, lang: Lang, mode: 'in' | 'ends'): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const t = getT(lang).today;
  return mode === 'in' ? t.inTime(hours, minutes) : t.endsInTime(hours, minutes);
}

function readSavedTasbih(storageKey: string): number {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? Number(raw) : 0;
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 99) return parsed;
    return 0;
  } catch {
    return 0;
  }
}

const TASBIH_STEPS = [
  { ar: 'سُبْحَانَ اللَّهِ', tr: 'Субханаллах' },
  { ar: 'الْحَمْدُ لِلَّهِ', tr: 'Альхамдулиллях' },
  { ar: 'اللَّهُ أَكْبَرُ', tr: 'Аллаху Акбар' },
];

// Изолированный виджет: быстрые тапы по тасбиху не перерисовывают список намазов
function TasbihWidget({ selectedDate, lang }: { selectedDate: string; lang: Lang }) {
  const t = getT(lang);
  const storageKey = `family_tracker_tasbih_${selectedDate}`;
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(() => readSavedTasbih(storageKey));

  useEffect(() => {
    setCount(readSavedTasbih(storageKey));
  }, [storageKey]);

  const updateCount = (next: number) => {
    setCount(next);
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleTap = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {
        // ignore
      }
    }
    updateCount(count >= 99 ? 1 : count + 1);
  };

  const stageIdx = Math.min(2, Math.floor(count / 33));
  const inStage = count === 99 ? 33 : count % 33;

  return (
    <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3.5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ui-press ui-well flex min-h-[44px] w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-accent)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" />
            {t.today.tasbihBtn}
          </span>
          <span className="tabular-nums text-[11px] font-medium text-[var(--text-muted)]">
            {count}/99
          </span>
        </button>
      ) : (
        <div className="ui-well p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {t.today.tasbihTitle}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateCount(0)}
                className="text-[11px] font-medium text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
              >
                {t.today.tasbihReset}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="ui-press flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-lg font-bold text-[var(--accent)]">
                {TASBIH_STEPS[stageIdx].ar}
              </p>
              <p className="tabular-nums text-xs font-medium text-[var(--text-secondary)]">
                {TASBIH_STEPS[stageIdx].tr} ({inStage} / 33)
              </p>
              {count === 99 && (
                <p className="mt-0.5 text-[11px] font-semibold text-[var(--gold)]">
                  {t.today.tasbihDoneMsg}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleTap}
              className="ui-press tabular-nums flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-xl font-bold text-[var(--text-on-accent)] shadow-sm hover:bg-[var(--accent-hover)]"
            >
              {inStage}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export const PrayerSection = memo(function PrayerSection({
  lang,
  settings,
  selectedDate,
  activeLog,
  prayerSchedule,
  prayerProgress,
  nowMs,
  isMakruh = false,
  makruhReason = '',
  onMarkPrayer,
  onUnmarkFard,
  onToggleSunna,
  onRestoreSnapshot,
}: PrayerSectionProps) {
  const t = getT(lang);

  const [pastModalPrayer, setPastModalPrayer] = useState<PrayerKey | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());
  const toastTimerRef = useRef<number | null>(null);

  useModalA11y(pastModalPrayer !== null, () => setPastModalPrayer(null));

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const city = getSelectedCity(settings);
  const cityNow = getCityClock(city.timeZone, effectiveNowMs);
  const isTodaySelected = selectedDate === cityNow.dateStr;

  const showToast = (next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  };

  const handleFardClick = (prayerKey: PrayerKey) => {
    const timing = prayerSchedule[prayerKey];
    const entry = activeLog.prayers[prayerKey];
    const prayerName = t.prayers[prayerKey].name;

    if (timing.isFardFuture) {
      showToast({ message: t.today.lockedFutureToast });
      return;
    }

    if (entry?.fard) {
      const snapshot = onUnmarkFard(prayerKey);
      showToast({
        message: t.today.uncheckedFardToast(prayerName),
        undo: () => onRestoreSnapshot(selectedDate, prayerKey, snapshot),
      });
      return;
    }

    if (timing.isFardPast) {
      setPastModalPrayer(prayerKey);
      return;
    }

    onMarkPrayer(prayerKey, 'ontime', false);
  };

  const handleSunnaClick = (prayerKey: PrayerKey) => {
    const timing = prayerSchedule[prayerKey];
    const prayerName = t.prayers[prayerKey].name;

    if (timing.isSunnaFuture) {
      showToast({ message: t.today.lockedFutureToast });
      return;
    }
    if (timing.isSunnaPast) {
      showToast({ message: t.today.lockedSunnaToast });
      return;
    }

    const snapshot = onToggleSunna(prayerKey);
    if (snapshot) {
      showToast({
        message: t.today.uncheckedSunnaToast(prayerName),
        undo: () => onRestoreSnapshot(selectedDate, prayerKey, snapshot),
      });
    }
  };

  const modalPrayerLabel = pastModalPrayer ? t.prayers[pastModalPrayer].name : '';

  return (
    <section aria-label={t.today.prayerTitle} className="ui-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--text-primary)]">
          <MoonStar className="h-4 w-4 text-[var(--accent)]" />
          <span>{t.today.prayerTitle}</span>
        </h2>

        <div className="tabular-nums flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[var(--gold)]">
            {t.today.sunna} {prayerProgress.sunnaDone}/{prayerProgress.sunnaTotal}
          </span>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent)]">
            {t.today.fard} {prayerProgress.fardDone}/{prayerProgress.fardTotal}
          </span>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {PRAYERS.map((prayer, idx) => {
          const entry = activeLog.prayers[prayer.key];
          const timing = prayerSchedule[prayer.key];
          const fardDone = Boolean(entry?.fard);
          const isQaza = fardDone && entry?.fardStatus === 'qaza';
          const sunnaDone = isSunnaChecked(entry);
          const label = t.prayers[prayer.key];
          const mainRoleLabel = prayer.isWajib ? t.today.wajib : t.today.fard;

          const remainingToEndMs =
            isTodaySelected && timing.isCurrent
              ? Math.max(0, timing.fardEndMs - cityNow.virtualNowMs)
              : null;
          const isUrgentEnd = remainingToEndMs !== null && remainingToEndMs <= 20 * 60000;
          const highlightMakruh = Boolean(isMakruh && isTodaySelected && timing.isCurrent);

          const nextPrayerCfg =
            isTodaySelected && timing.isCurrent && idx + 1 < PRAYERS.length
              ? PRAYERS[idx + 1]
              : null;
          const nextPrayerTiming = nextPrayerCfg ? prayerSchedule[nextPrayerCfg.key] : null;

          let statusHintText: string | null = null;
          let statusHintTone: 'future' | 'past' | 'sunna-past' | 'sunna-window' = 'future';

          if (timing.isFardFuture && timing.remainingToStartMs !== null) {
            statusHintText = t.today.statusFutureLine(
              formatDuration(timing.remainingToStartMs, lang, 'in')
            );
            statusHintTone = 'future';
          } else if (timing.isFardPast && !fardDone) {
            statusHintText = t.today.statusPastFardLine;
            statusHintTone = 'past';
          } else if (timing.isSunnaExtendedWindow && !sunnaDone) {
            statusHintText = t.today.statusFajrSunnaWindowLine;
            statusHintTone = 'sunna-window';
          } else if (prayer.hasSunna && timing.isSunnaPast && !sunnaDone && !timing.isFardFuture) {
            statusHintText = t.today.statusPastSunnaLine;
            statusHintTone = 'sunna-past';
          }

          return (
            <div
              key={prayer.key}
              className={`flex flex-col gap-2.5 py-3.5 transition-colors first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between ${
                highlightMakruh
                  ? '-mx-2.5 rounded-xl border border-[var(--border-gold)] bg-[var(--gold-soft)] px-2.5'
                  : timing.isCurrent
                    ? '-mx-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5'
                    : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`break-words text-[15px] font-semibold ${
                      timing.isFardFuture
                        ? 'text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {label.name}
                  </span>

                  {timing.isCurrent && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        highlightMakruh
                          ? 'bg-[var(--gold)] text-[var(--text-on-gold)]'
                          : 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                      }`}
                    >
                      {highlightMakruh ? (
                        <AlertTriangle className="h-2.5 w-2.5" />
                      ) : (
                        <MoonStar className="h-2.5 w-2.5" />
                      )}
                      {t.today.nowBadge}
                    </span>
                  )}

                  {timing.isSunnaExtendedWindow && (
                    <span className="rounded-md bg-[var(--gold-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--gold)]">
                      {t.today.sunnaUntilZuhr}
                    </span>
                  )}
                </div>

                <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3 opacity-70" />
                    {timing.startTimeLabel}
                  </span>

                  {timing.sunriseLabel && (
                    <span>
                      · {t.today.sunrise} {timing.sunriseLabel}
                    </span>
                  )}

                  {remainingToEndMs !== null && remainingToEndMs > 0 && (
                    <span
                      className={
                        isUrgentEnd
                          ? 'font-semibold text-[var(--gold)]'
                          : 'font-semibold text-[var(--accent)]'
                      }
                    >
                      · {formatDuration(remainingToEndMs, lang, 'ends')}
                    </span>
                  )}

                  {nextPrayerCfg && nextPrayerTiming && (
                    <span>
                      ·{' '}
                      {t.today.nextPrayerLabel(
                        t.prayers[nextPrayerCfg.key].name,
                        nextPrayerTiming.startTimeLabel
                      )}
                    </span>
                  )}
                </div>

                {highlightMakruh && makruhReason && (
                  <p className="mt-1 flex items-center gap-1 break-words text-[11px] font-semibold text-[var(--gold)]">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>{makruhReason}</span>
                  </p>
                )}

                {statusHintText && (
                  <p
                    className={`mt-1 break-words text-[11px] leading-snug ${
                      statusHintTone === 'past' || statusHintTone === 'sunna-window'
                        ? 'font-medium text-[var(--gold)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {statusHintText}
                  </p>
                )}
              </div>

              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                {prayer.hasSunna && (
                  <button
                    type="button"
                    onClick={() => handleSunnaClick(prayer.key)}
                    aria-pressed={sunnaDone}
                    aria-disabled={timing.sunnaLocked}
                    aria-label={`${label.name} — ${t.today.sunna}`}
                    className={`ui-press flex min-h-[44px] min-w-[86px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      sunnaDone
                        ? 'border-[var(--border-gold)] bg-[var(--gold-soft)] text-[var(--gold)]'
                        : timing.sunnaLocked
                          ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-70'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-gold)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {timing.sunnaLocked && !sunnaDone ? (
                      <Clock className="h-3 w-3 opacity-60" />
                    ) : (
                      <Check
                        className={`h-3.5 w-3.5 transition-opacity ${
                          sunnaDone ? 'opacity-100' : 'opacity-35'
                        }`}
                      />
                    )}
                    <span>{t.today.sunna}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleFardClick(prayer.key)}
                  aria-pressed={fardDone}
                  aria-disabled={timing.fardLocked}
                  aria-label={`${label.name} — ${mainRoleLabel}`}
                  className={`ui-press flex min-h-[46px] min-w-[114px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors sm:flex-initial ${
                    isQaza
                      ? 'border-[var(--gold)] bg-[var(--gold)] text-[var(--text-on-gold)] shadow-xs'
                      : fardDone
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--text-on-accent)] shadow-xs'
                        : timing.fardLocked
                          ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-75'
                          : timing.isFardPast
                            ? 'border-[var(--border-gold)] bg-[var(--gold-soft)] text-[var(--gold)] hover:border-[var(--gold)]'
                            : 'border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  {timing.fardLocked ? (
                    <>
                      <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      <span className="text-xs font-semibold">{t.today.statusWaitingBtn}</span>
                    </>
                  ) : (
                    <>
                      <Check
                        className={`h-4 w-4 shrink-0 stroke-[2.75] ${
                          fardDone
                            ? 'text-current'
                            : timing.isFardPast
                              ? 'text-[var(--gold)]'
                              : 'text-[var(--accent)]'
                        }`}
                      />
                      <span>{isQaza ? t.today.qazaBadge : mainRoleLabel}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <TasbihWidget selectedDate={selectedDate} lang={lang} />

      {toast && (
        <div
          role="status"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-toast)] px-3.5 py-2.5 text-xs text-white"
        >
          <span className="break-words">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="ui-press inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 font-semibold text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" />
              {t.today.undo}
            </button>
          )}
        </div>
      )}

      {pastModalPrayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.today.qazaModalTitle(modalPrayerLabel)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
          onClick={() => setPastModalPrayer(null)}
        >
          <div className="ui-card ui-fade-in w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {t.today.qazaModalTitle(modalPrayerLabel)}
            </h3>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onMarkPrayer(pastModalPrayer, 'ontime', false);
                  setPastModalPrayer(null);
                }}
                className="ui-press flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
              >
                {t.today.qazaOntimeBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  onMarkPrayer(pastModalPrayer, 'qaza', false);
                  setPastModalPrayer(null);
                }}
                className="ui-press flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[var(--gold)] px-4 py-3 text-sm font-semibold text-[var(--text-on-gold)]"
              >
                {t.today.qazaLateBtn}
              </button>

              <button
                type="button"
                onClick={() => setPastModalPrayer(null)}
                className="ui-press ui-well flex min-h-[44px] w-full items-center justify-center px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {t.today.qazaCancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
