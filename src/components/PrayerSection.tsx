import { useEffect, useRef, useState } from 'react';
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

export function PrayerSection({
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
  const tasbihStorageKey = `family_tracker_tasbih_${selectedDate}`;

  const [pastModalPrayer, setPastModalPrayer] = useState<PrayerKey | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [showTasbih, setShowTasbih] = useState(false);
  const [tasbihCount, setTasbihCount] = useState(() => readSavedTasbih(tasbihStorageKey));
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());
  const toastTimerRef = useRef<number | null>(null);

  useModalA11y(pastModalPrayer !== null, () => setPastModalPrayer(null));

  useEffect(() => {
    setTasbihCount(readSavedTasbih(tasbihStorageKey));
  }, [tasbihStorageKey]);

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const city = getSelectedCity(settings);
  const cityNow = getCityClock(city.timeZone, effectiveNowMs);
  const isTodaySelected = selectedDate === cityNow.dateStr;

  const updateTasbih = (next: number) => {
    setTasbihCount(next);
    try {
      window.localStorage.setItem(tasbihStorageKey, String(next));
    } catch {
      // ignore storage errors
    }
  };

  const showToast = (next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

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

  const handleTasbihTap = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {
        // ignore
      }
    }
    updateTasbih(tasbihCount >= 99 ? 1 : tasbihCount + 1);
  };

  const tasbihStageIdx = Math.min(2, Math.floor(tasbihCount / 33));
  const tasbihInStage = tasbihCount === 99 ? 33 : tasbihCount % 33;
  const modalPrayerLabel = pastModalPrayer ? t.prayers[pastModalPrayer].name : '';

  return (
    <section
      aria-label={t.today.prayerTitle}
      className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
          <MoonStar className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
          <span>{t.today.prayerTitle}</span>
        </h2>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          <span className="rounded-full border border-[#C59B27]/30 bg-[#C59B27]/12 px-2.5 py-0.5 text-[11px] text-[#9A7415] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]">
            {t.today.sunna} {prayerProgress.sunnaDone}/{prayerProgress.sunnaTotal}
          </span>
          <span className="rounded-full border border-[#1E6B52]/25 bg-[#1E6B52]/12 px-2.5 py-0.5 font-semibold text-[#1E6B52] dark:border-[#10B981]/30 dark:bg-[#10B981]/20 dark:text-[#34D399]">
            {t.today.fard} {prayerProgress.fardDone}/{prayerProgress.fardTotal}
          </span>
        </div>
      </div>

      <div className="divide-y divide-[#1E6B52]/10 dark:divide-[#1F3A33]">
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
                  ? '-mx-2 rounded-xl bg-[#FFFBEB]/95 px-2.5 ring-1 ring-[#F59E0B]/60 dark:bg-[#451A03]/55 dark:ring-[#F59E0B]/55'
                  : timing.isCurrent
                    ? '-mx-2 rounded-xl bg-[#1E6B52]/[0.08] px-2.5 ring-1 ring-[#1E6B52]/25 dark:bg-[#10B981]/[0.12] dark:ring-[#10B981]/35'
                    : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`break-words text-[15px] font-semibold ${
                      timing.isFardFuture
                        ? 'text-[#78716C] dark:text-[#9CA3AF]'
                        : 'text-[#1C1917] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {label.name}
                  </span>

                  {timing.isCurrent && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        highlightMakruh
                          ? 'bg-[#D97706] text-white dark:bg-[#F59E0B] dark:text-[#2B1200]'
                          : 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#06241B]'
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
                    <span className="rounded-md bg-[#C59B27]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#9A7415] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]">
                      {t.today.sunnaUntilZuhr}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#57534E] dark:text-[#D1D5DB]">
                    <Clock className="h-3 w-3 text-[#A8A29E] dark:text-[#6B7280]" />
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
                          ? 'font-semibold text-[#D97706] dark:text-[#FBBF24]'
                          : 'font-medium text-[#1E6B52] dark:text-[#34D399]'
                      }
                    >
                      · {formatDuration(remainingToEndMs, lang, 'ends')}
                    </span>
                  )}

                  {nextPrayerCfg && nextPrayerTiming && (
                    <span className="text-[#78716C] dark:text-[#9CA3AF]">
                      ·{' '}
                      {t.today.nextPrayerLabel(
                        t.prayers[nextPrayerCfg.key].name,
                        nextPrayerTiming.startTimeLabel
                      )}
                    </span>
                  )}
                </div>

                {highlightMakruh && makruhReason && (
                  <p className="mt-1 flex items-center gap-1 break-words text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>{makruhReason}</span>
                  </p>
                )}

                {statusHintText && (
                  <p
                    className={`mt-1 break-words text-[11px] leading-snug ${
                      statusHintTone === 'past'
                        ? 'font-medium text-[#B45309] dark:text-[#FBBF24]'
                        : statusHintTone === 'sunna-window'
                          ? 'font-medium text-[#9A7415] dark:text-[#FCD34D]'
                          : 'text-[#78716C] dark:text-[#8E9A96]'
                    }`}
                  >
                    {statusHintText}
                  </p>
                )}
              </div>

              <div className="flex w-full shrink-0 items-center justify-end gap-2.5 sm:w-auto">
                {prayer.hasSunna && (
                  <button
                    type="button"
                    onClick={() => handleSunnaClick(prayer.key)}
                    aria-pressed={sunnaDone}
                    aria-disabled={timing.sunnaLocked}
                    aria-label={`${label.name} — ${t.today.sunna}`}
                    className={`flex min-h-[44px] min-w-[88px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-all ${
                      sunnaDone
                        ? 'border-[#C59B27] bg-[#C59B27]/15 text-[#9A7415] dark:border-[#F59E0B] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]'
                        : timing.sunnaLocked
                          ? 'cursor-not-allowed border-[#E7E5E4]/80 bg-[#F7F5F0]/70 text-[#A8A29E] opacity-75 dark:border-[#1F3A33] dark:bg-[#0D1A16]/70 dark:text-[#6B7280]'
                          : 'border-[#C59B27]/35 bg-[#FAF7F0]/90 text-[#57534E] hover:border-[#C59B27] hover:text-[#1C1917] dark:border-[#26473E] dark:bg-[#152B25] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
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
                  className={`flex min-h-[48px] min-w-[116px] flex-1 items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition-all sm:flex-initial ${
                    isQaza
                      ? 'border-[#D97706] bg-[#D97706] text-white shadow-sm dark:border-[#F59E0B] dark:bg-[#D97706]'
                      : fardDone
                        ? 'border-[#1E6B52] bg-[#1E6B52] text-white shadow-sm dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#052018]'
                        : timing.fardLocked
                          ? 'cursor-not-allowed border-[#E7E5E4]/80 bg-[#F7F5F0]/70 text-[#8C857B] dark:border-[#1F3A33] dark:bg-[#0D1A16]/70 dark:text-[#6B7280]'
                          : timing.isFardPast
                            ? 'border-[#D97706]/55 bg-[#FFFBEB]/95 text-[#92400E] hover:border-[#D97706] dark:border-[#F59E0B]/45 dark:bg-[#2A1806]/90 dark:text-[#FDE68A]'
                            : 'border-[#1E6B52]/40 bg-white/95 text-[#1C1917] shadow-2xs hover:border-[#1E6B52] hover:bg-[#1E6B52]/[0.05] dark:border-[#10B981]/40 dark:bg-[#152B25] dark:text-[#F3F4F6] dark:hover:border-[#10B981]'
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
                            ? 'text-white dark:text-[#052018]'
                            : timing.isFardPast
                              ? 'text-[#D97706] dark:text-[#FBBF24]'
                              : 'text-[#1E6B52]/75 dark:text-[#10B981]/80'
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

      {/* Быстрый Тасбих-счётчик (сохраняется по дате в localStorage) */}
      <div className="mt-3 border-t border-[#1E6B52]/10 pt-3 dark:border-[#1F3A33]">
        {!showTasbih ? (
          <button
            type="button"
            onClick={() => setShowTasbih(true)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#C59B27]/30 bg-[#FAF7F0]/90 px-3.5 py-2.5 text-xs font-semibold text-[#1E6B52] transition-colors hover:bg-[#1E6B52]/10 dark:border-[#F59E0B]/25 dark:bg-[#0D1A16]/85 dark:text-[#34D399]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#C59B27] dark:text-[#FBBF24]" />
              {t.today.tasbihBtn}
            </span>
            <span className="text-[11px] font-normal text-[#78716C] dark:text-[#9CA3AF]">
              {tasbihCount}/99
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-[#1E6B52]/25 bg-[#FAF7F0]/95 p-3.5 dark:border-[#10B981]/30 dark:bg-[#0D1A16]/90">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                {t.today.tasbihTitle}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateTasbih(0)}
                  className="text-[11px] font-medium text-[#78716C] underline hover:text-[#1C1917] dark:text-[#9CA3AF]"
                >
                  {t.today.tasbihReset}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTasbih(false)}
                  aria-label="Close"
                  className="min-h-[32px] min-w-[32px] rounded-lg text-xs font-semibold text-[#1E6B52] hover:bg-[#1E6B52]/10 dark:text-[#34D399]"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-bold text-[#1E6B52] dark:text-[#34D399]">
                  {TASBIH_STEPS[tasbihStageIdx].ar}
                </p>
                <p className="text-xs font-medium text-[#57534E] dark:text-[#D1D5DB]">
                  {TASBIH_STEPS[tasbihStageIdx].tr} ({tasbihInStage} / 33)
                </p>
                {tasbihCount === 99 && (
                  <p className="mt-0.5 text-[11px] font-semibold text-[#C59B27] dark:text-[#FBBF24]">
                    {t.today.tasbihDoneMsg}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleTasbihTap}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#1E6B52] text-xl font-bold text-white shadow-sm active:scale-95 dark:bg-[#10B981] dark:text-[#052018]"
              >
                {tasbihInStage}
              </button>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#1C1917] px-3 py-2.5 text-xs text-white dark:bg-[#1F3A33]"
        >
          <span className="break-words">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 font-semibold text-white hover:bg-white/25"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => setPastModalPrayer(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1E6B52]/25 bg-white/95 p-5 shadow-xl backdrop-blur-md dark:border-[#10B981]/30 dark:bg-[#10221D]/95"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              {t.today.qazaModalTitle(modalPrayerLabel)}
            </h3>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onMarkPrayer(pastModalPrayer, 'ontime', false);
                  setPastModalPrayer(null);
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#1E6B52] px-4 py-3 text-sm font-semibold text-white hover:bg-[#175440] dark:bg-[#10B981] dark:text-[#052018]"
              >
                {t.today.qazaOntimeBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  onMarkPrayer(pastModalPrayer, 'qaza', false);
                  setPastModalPrayer(null);
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#D97706] px-4 py-3 text-sm font-semibold text-white hover:bg-[#B45309]"
              >
                {t.today.qazaLateBtn}
              </button>

              <button
                type="button"
                onClick={() => setPastModalPrayer(null)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#E7E5E4] bg-[#F7F5F0] px-4 py-2.5 text-xs font-medium text-[#78716C] dark:border-[#1F3A33] dark:bg-[#0D1A16] dark:text-[#9CA3AF]"
              >
                {t.today.qazaCancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
