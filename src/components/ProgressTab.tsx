import { Flame, Lock } from 'lucide-react';
import type { HeatmapDay } from '../hooks/useTrackerStore';
import { getT } from '../lib/i18n';
import type { Lang, PeriodStats } from '../types';

interface ProgressTabProps {
  lang: Lang;
  phoneFreeStreak: number;
  heatmapDays: HeatmapDay[];
  weekStats: PeriodStats;
  monthStats: PeriodStats;
}

function getTileClasses(pct: number): string {
  if (pct >= 80) {
    return 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]';
  }
  if (pct >= 45) {
    return 'bg-[#1E6B52]/55 text-white dark:bg-[#10B981]/50 dark:text-[#F3F4F6]';
  }
  if (pct > 0) {
    return 'bg-[#1E6B52]/22 text-[#1C1917] dark:bg-[#10B981]/22 dark:text-[#D1D5DB]';
  }
  return 'bg-[#EFECE6]/90 text-[#A8A29E] dark:bg-[#152B25] dark:text-[#6B7280]';
}

export function ProgressTab({
  lang,
  phoneFreeStreak,
  heatmapDays,
  weekStats,
  monthStats,
}: ProgressTabProps) {
  const t = getT(lang);

  return (
    <div className="space-y-4">
      <header className="px-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
            {t.progress.title}
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#1E6B52]/20 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#78716C] backdrop-blur-xs dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:text-[#9CA3AF]">
            <Lock className="h-3 w-3" />
            {t.progress.privateBadge}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.progress.subtitle}</p>
      </header>

      <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C59B27]/15 text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]">
            <Flame className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#78716C] dark:text-[#9CA3AF]">
              {t.progress.currentStreak} · {t.progress.phoneFreeTitle}
            </p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
              {t.progress.streakDays(phoneFreeStreak)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
            {t.progress.last30Days}
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
            <span>0%</span>
            <span className="h-2.5 w-2.5 rounded-xs bg-[#EFECE6] dark:bg-[#152B25]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#1E6B52]/22 dark:bg-[#10B981]/25" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#1E6B52]/55 dark:bg-[#10B981]/55" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#1E6B52] dark:bg-[#10B981]" />
            <span>100%</span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {heatmapDays.map((day) => (
            <div
              key={day.dateStr}
              title={`${day.dateStr}: ${day.pct}%`}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold transition-transform ${getTileClasses(
                day.pct
              )} ${day.isToday ? 'ring-2 ring-[#C59B27] ring-offset-1 dark:ring-[#F59E0B] dark:ring-offset-[#10221D]' : ''}`}
            >
              <span>{day.dayNum}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <StatCard
          title={t.progress.weekTitle}
          prayerPct={weekStats.prayerPct}
          habitPct={weekStats.habitPct}
          prayersLabel={t.progress.prayers}
          habitsLabel={t.progress.habits}
        />
        <StatCard
          title={t.progress.monthTitle}
          prayerPct={monthStats.prayerPct}
          habitPct={monthStats.habitPct}
          prayersLabel={t.progress.prayers}
          habitsLabel={t.progress.habits}
        />
      </div>
    </div>
  );
}

function StatCard({
  title,
  prayerPct,
  habitPct,
  prayersLabel,
  habitsLabel,
}: {
  title: string;
  prayerPct: number;
  habitPct: number;
  prayersLabel: string;
  habitsLabel: string;
}) {
  return (
    <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[#78716C] dark:text-[#9CA3AF]">
        {title}
      </h2>

      <div className="mt-3 space-y-3">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[#57534E] dark:text-[#D1D5DB]">{prayersLabel}</span>
            <span className="text-base font-bold text-[#1E6B52] dark:text-[#34D399]">
              {prayerPct}%
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFECE6] dark:bg-[#152B25]">
            <div
              className="h-full rounded-full bg-[#1E6B52] dark:bg-[#10B981]"
              style={{ width: `${prayerPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[#57534E] dark:text-[#D1D5DB]">{habitsLabel}</span>
            <span className="text-base font-bold text-[#C59B27] dark:text-[#FBBF24]">
              {habitPct}%
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFECE6] dark:bg-[#152B25]">
            <div
              className="h-full rounded-full bg-[#C59B27] dark:bg-[#F59E0B]"
              style={{ width: `${habitPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
