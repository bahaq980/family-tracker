import { useState } from 'react';
import { BarChart3, CheckCircle2, LogOut, Moon, Settings, Sun, Users } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { FamilyTab } from './components/FamilyTab';
import { IslamicPageBackdrop } from './components/IslamicDecor';
import { ProgressTab } from './components/ProgressTab';
import { SettingsTab } from './components/SettingsTab';
import { TodayTab } from './components/TodayTab';
import { useTrackerStore } from './hooks/useTrackerStore';
import { getT } from './lib/i18n';
import type { AppTab } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const store = useTrackerStore();
  const t = getT(store.settings.lang);
  const isDark = store.settings.theme === 'dark';

  if (!store.isDemoMode && !store.session) {
    if (store.loading) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#EAE4D7] text-sm text-[#78716C] dark:bg-[#061310] dark:text-[#9CA3AF]">
          {t.loading}
        </div>
      );
    }
    return (
      <AuthScreen
        lang={store.settings.lang}
        onChangeLang={(lang) => store.updateSettings({ lang })}
      />
    );
  }

  return (
    <div className="pt-safe relative min-h-dvh bg-gradient-to-b from-[#EAE4D7] via-[#F4EFE6] to-[#E6DEC8] text-[#1C1917] transition-colors dark:from-[#061310] dark:via-[#0B1F1A] dark:to-[#050E0C] dark:text-[#F3F4F6]">
      <IslamicPageBackdrop />

      <div className="relative z-10 mx-auto flex max-w-lg items-center justify-between gap-2 px-4 pt-3">
        {store.isDemoMode ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E6B52]/25 bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#57534E] backdrop-blur-md dark:border-[#10B981]/30 dark:bg-[#10221D]/85 dark:text-[#9CA3AF]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1E6B52] dark:bg-[#10B981]" />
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1E6B52]/25 bg-white/85 text-[#57534E] backdrop-blur-md transition-colors hover:text-[#1C1917] dark:border-[#10B981]/30 dark:bg-[#10221D]/85 dark:text-[#FBBF24]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {!store.isDemoMode && (
            <button
              type="button"
              onClick={store.signOut}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.signOut}
            </button>
          )}
        </div>
      </div>

      {store.error && (
        <div className="relative z-10 mx-auto mt-2 max-w-lg px-4">
          <div className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#FCA5A5]">
            <span>{store.error}</span>
            <button type="button" onClick={store.clearError} className="font-semibold underline">
              OK
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-lg px-4 pb-28 pt-3">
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
      </main>

      <nav
        aria-label="Навигация"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#1E6B52]/20 bg-white/90 backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/90"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          <NavButton
            active={activeTab === 'today'}
            onClick={() => setActiveTab('today')}
            icon={<CheckCircle2 className="h-5 w-5" />}
            label={t.nav.today}
          />
          <NavButton
            active={activeTab === 'progress'}
            onClick={() => setActiveTab('progress')}
            icon={<BarChart3 className="h-5 w-5" />}
            label={t.nav.progress}
          />
          <NavButton
            active={activeTab === 'family'}
            onClick={() => setActiveTab('family')}
            icon={<Users className="h-5 w-5" />}
            label={t.nav.family}
          />
          <NavButton
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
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
      className={`flex min-h-[54px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
        active
          ? 'text-[#1E6B52] dark:text-[#10B981]'
          : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
      }`}
    >
      {icon}
      <span className="truncate px-1">{label}</span>
    </button>
  );
}
