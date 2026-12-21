import { useState } from 'react';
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
    return 'bg-[var(--accent)] text-[var(--text-on-accent)]';
  }
  if (pct >= 45) {
    return 'bg-[var(--accent-mid)] text-white';
  }
  if (pct > 0) {
    return 'bg-[var(--accent-soft)] text-[var(--text-primary)]';
  }
  return 'bg-[var(--bg-subtle)] text-[var(--text-muted)]';
}

export function ProgressTab({
  lang,
  phoneFreeStreak,
  heatmapDays,
  weekStats,
  monthStats,
}: ProgressTabProps) {
  const t = getT(lang);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selectedDay = heatmapDays.find((d) => d.dateStr === selectedDate) ?? null;

  return (
    <div className="space-y-4">
      <header className="px-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.progress.title}
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Lock className="h-3 w-3" />
            {t.progress.privateBadge}
          </span>
        </div>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{t.progress.subtitle}</p>
      </header>

      <section className="ui-card p-4 sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--gold-soft)] text-[var(--gold)]">
            <Flame className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {t.progress.currentStreak} · {t.progress.phoneFreeTitle}
            </p>
            <p className="tabular-nums mt-0.5 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {t.progress.streakDays(phoneFreeStreak)}
            </p>
          </div>
        </div>
      </section>

      <section className="ui-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            {t.progress.last30Days}
          </h2>
          <div className="tabular-nums flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span>0%</span>
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--bg-subtle)]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-soft)]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-mid)]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent)]" />
            <span>100%</span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {heatmapDays.map((day) => {
            const isSelected = selectedDate === day.dateStr;
            return (
              <button
                key={day.dateStr}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${day.dateStr}: ${day.pct}%`}
                onClick={() =>
                  setSelectedDate((prev) => (prev === day.dateStr ? null : day.dateStr))
                }
                className={`ui-press tabular-nums flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold ${getTileClasses(
                  day.pct
                )} ${
                  isSelected
                    ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]'
                    : day.isToday
                      ? 'ring-2 ring-[var(--gold)] ring-offset-2 ring-offset-[var(--bg-surface)]'
                      : ''
                }`}
              >
                <span>{day.dayNum}</span>
              </button>
            );
          })}
        </div>

        <div className="ui-well tabular-nums mt-3 flex items-center justify-between px-3 py-2 text-xs">
          {selectedDay ? (
            <>
              <span className="font-medium text-[var(--text-secondary)]">
                {selectedDay.dateStr}
                {selectedDay.isToday ? ` · ${t.today.today}` : ''}
              </span>
              <span className="font-bold text-[var(--accent)]">{selectedDay.pct}%</span>
            </>
          ) : (
            <span className="text-[var(--text-muted)]">
              {lang === 'ky'
                ? 'Күндүн жыйынтыгын көрүү үчүн басыңыз'
                : 'Нажмите на день, чтобы увидеть процент'}
            </span>
          )}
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
    <section className="ui-card p-4">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
        {title}
      </h2>

      <div className="mt-3 space-y-3">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[var(--text-secondary)]">{prayersLabel}</span>
            <span className="tabular-nums text-base font-bold text-[var(--accent)]">
              {prayerPct}%
            </span>
          </div>
          <div className="ui-track mt-1 h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${prayerPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[var(--text-secondary)]">{habitsLabel}</span>
            <span className="tabular-nums text-base font-bold text-[var(--gold)]">
              {habitPct}%
            </span>
          </div>
          <div className="ui-track mt-1 h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-[var(--gold)]"
              style={{ width: `${habitPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
