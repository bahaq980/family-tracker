import { lazy, Suspense, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, LogOut, Moon, Settings, Sun, Users } from 'lucide-react';
import { IslamicPageBackdrop } from './components/IslamicDecor';
import { TodayTab } from './components/TodayTab';
import { useTrackerStore } from './hooks/useTrackerStore';
import { getT } from './lib/i18n';
import type { AppTab } from './types';

const AuthScreen = lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const ProgressTab = lazy(() =>
  import('./components/ProgressTab').then((m) => ({ default: m.ProgressTab }))
);
const FamilyTab = lazy(() =>
  import('./components/FamilyTab').then((m) => ({ default: m.FamilyTab }))
);
const SettingsTab = lazy(() =>
  import('./components/SettingsTab').then((m) => ({ default: m.SettingsTab }))
);

function TabSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="ui-card h-24 animate-pulse" />
      <div className="ui-card h-56 animate-pulse" />
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const store = useTrackerStore();
  const t = getT(store.settings.lang);
  const isDark = store.settings.theme === 'dark';

  // Предзагрузка ленивых вкладок после первого рендера — быстро и готово для офлайн PWA
  useEffect(() => {
    const timer = window.setTimeout(() => {
      import('./components/ProgressTab').catch(() => {});
      import('./components/FamilyTab').catch(() => {});
      import('./components/SettingsTab').catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  if (!store.isDemoMode && !store.session) {
    if (store.loading) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
          {t.loading}
        </div>
      );
    }
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
            {t.loading}
          </div>
        }
      >
        <AuthScreen
          lang={store.settings.lang}
          onChangeLang={(lang) => store.updateSettings({ lang })}
        />
      </Suspense>
    );
  }

  return (
    <div className="pt-safe relative min-h-dvh text-[var(--text-primary)]">
      <IslamicPageBackdrop />

      <div className="relative z-10 mx-auto flex max-w-lg items-center justify-between gap-2 px-4 pt-3">
        {store.isDemoMode ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            {t.demoMode}
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => store.updateSettings({ theme: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? t.settings.themeLight : t.settings.themeDark}
            className="ui-press inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:text-[var(--gold)]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {!store.isDemoMode && (
            <button
              type="button"
              onClick={store.signOut}
              className="ui-press inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.signOut}
            </button>
          )}
        </div>
      </div>

      {store.error && (
        <div className="relative z-10 mx-auto mt-2.5 max-w-lg px-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger-text)]">
            <span>{store.error}</span>
            <button type="button" onClick={store.clearError} className="shrink-0 font-semibold underline">
              OK
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-lg px-4 pb-28 pt-3">
        <div key={activeTab} className="ui-fade-in">
          {activeTab === 'today' && (
            <TodayTab
              lang={store.settings.lang}
              settings={store.settings}
              user={store.currentUser}
              profiles={store.profiles}
              isDemoMode={store.isDemoMode}
              nowMs={store.nowMs}
              onSwitchUser={store.switchActiveUser}
              selectedDate={store.selectedDate}
              onSelectDate={store.setSelectedDate}
              activeLog={store.activeLog}
              prayerSchedule={store.prayerSchedule}
              prayerProgress={store.prayerProgress}
              qazaStats={store.qazaStats}
              onPayOffOneQaza={store.payOffOneQaza}
              dayProgress={store.dayProgress}
              pinnedHabit={store.pinnedHabit}
              otherHabits={store.otherHabits}
              onMarkPrayer={store.markPrayer}
              onUnmarkFard={store.unmarkFard}
              onToggleSunna={store.toggleSunna}
              onRestorePrayerSnapshot={store.restorePrayerSnapshot}
              onToggleHabit={store.toggleHabit}
              onAddHabit={store.addHabit}
            />
          )}

          {activeTab !== 'today' && (
            <Suspense fallback={<TabSkeleton />}>
              {activeTab === 'progress' && (
                <ProgressTab
                  lang={store.settings.lang}
                  phoneFreeStreak={store.phoneFreeStreak}
                  heatmapDays={store.heatmapDays}
                  weekStats={store.weekStats}
                  monthStats={store.monthStats}
                />
              )}

              {activeTab === 'family' && (
                <FamilyTab
                  lang={store.settings.lang}
                  currentUser={store.currentUser}
                  profiles={store.profiles}
                  leaderboard={store.leaderboard}
                  familyWeeklyProgress={store.familyWeeklyProgress}
                  period={store.leaderboardPeriod}
                  onChangePeriod={store.setLeaderboardPeriod}
                  inviteCode={store.inviteCode}
                  onDeleteMember={store.deleteMember}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  nowMs={store.nowMs}
                  settings={store.settings}
                  onUpdateSettings={store.updateSettings}
                  prayerCacheUpdatedAt={store.prayerCacheUpdatedAt}
                  isSyncingPrayers={store.isSyncingPrayers}
                  onSyncPrayersNow={store.syncPrayersNow}
                  qazaStats={store.qazaStats}
                  onExportBackup={store.exportBackup}
                  onImportBackup={store.importBackup}
                />
              )}
            </Suspense>
          )}
        </div>
      </main>

      <nav
        aria-label={store.settings.lang === 'ky' ? 'Бөлүмдөр' : 'Навигация'}
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-nav)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-1.5">
          <NavButton
            active={activeTab === 'today'}
            onClick={() => handleSelectTab('today')}
            icon={<CheckCircle2 className="h-5 w-5" />}
            label={t.nav.today}
          />
          <NavButton
            active={activeTab === 'progress'}
            onClick={() => handleSelectTab('progress')}
            icon={<BarChart3 className="h-5 w-5" />}
            label={t.nav.progress}
          />
          <NavButton
            active={activeTab === 'family'}
            onClick={() => handleSelectTab('family')}
            icon={<Users className="h-5 w-5" />}
            label={t.nav.family}
          />
          <NavButton
            active={activeTab === 'settings'}
            onClick={() => handleSelectTab('settings')}
            icon={<Settings className="h-5 w-5" />}
            label={t.nav.settings}
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`ui-press flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors ${
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
