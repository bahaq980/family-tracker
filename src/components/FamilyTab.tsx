import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Flame,
  Share2,
  Shield,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';
import { getT } from '../lib/i18n';
import type { Lang, LeaderboardEntry, Profile } from '../types';

interface FamilyTabProps {
  lang: Lang;
  currentUser: Profile | null;
  profiles: Profile[];
  leaderboard: LeaderboardEntry[];
  familyWeeklyProgress?: { done: number; target: number; pct: number };
  period: 'week' | 'month';
  onChangePeriod: (period: 'week' | 'month') => void;
  inviteCode: string;
  onDeleteMember: (memberId: string) => Promise<void> | void;
}

const FAMILY_COPY = {
  ru: {
    shareBtn: 'Напомнить',
    copiedBtn: 'Скопировано',
    errorBtn: 'Не вышло',
    copyFailed: 'Не удалось скопировать текст в буфер обмена.',
    reminderText: (name: string) =>
      `Ассаламу алейкум, ${name}! Не забудь отметить сегодняшние намазы и привычки в «Үй-бүлөлүк Трекер».`,
    confirmTitle: (name: string) => `Удалить участника «${name}»?`,
    confirmDesc:
      'Профиль будет удалён из списка семьи. Отменить это действие из интерфейса нельзя.',
    confirmBtn: 'Удалить',
    deletingBtn: 'Удаление...',
    cancelBtn: 'Отмена',
    deleteError: 'Не удалось удалить участника.',
  },
  ky: {
    shareBtn: 'Эскертүү',
    copiedBtn: 'Көчүрүлдү',
    errorBtn: 'Болбой калды',
    copyFailed: 'Текстти алмашуу буферине көчүрүү мүмкүн болбоду.',
    reminderText: (name: string) =>
      `Ассаламу алейкум, ${name}! «Үй-бүлөлүк Трекер» тиркемесинде бүгүнкү намаздарды жана адаттарды белгилеп кой.`,
    confirmTitle: (name: string) => `«${name}» катышуучусун өчүрөсүзбү?`,
    confirmDesc:
      'Профиль үй-бүлө тизмесинен өчүрүлөт. Бул аракетти интерфейстен кайтарууга болбойт.',
    confirmBtn: 'Өчүрүү',
    deletingBtn: 'Өчүрүлүүдө...',
    cancelBtn: 'Жокко чыгаруу',
    deleteError: 'Катышуучуну өчүрүү мүмкүн болбоду.',
  },
} as const;

async function copyTextSafely(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to legacy copy
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function FamilyTab({
  lang,
  currentUser,
  profiles,
  leaderboard,
  familyWeeklyProgress,
  period,
  onChangePeriod,
  inviteCode,
  onDeleteMember,
}: FamilyTabProps) {
  const t = getT(lang);
  const copy = FAMILY_COPY[lang];

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [remindStatus, setRemindStatus] = useState<Record<string, 'copied' | 'error'>>({});
  const [memberToDelete, setMemberToDelete] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useModalA11y(memberToDelete !== null, () => {
    if (!deleting) {
      setMemberToDelete(null);
      setDeleteError(null);
    }
  });

  const handleCopyCode = async () => {
    if (!inviteCode) return;
    const ok = await copyTextSafely(inviteCode);
    if (ok) {
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } else {
      setShareFeedback(copy.copyFailed);
      window.setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  // Честная альтернатива фейковому nudge: системный Share или копирование текста напоминания
  const handleShareReminder = async (entry: LeaderboardEntry) => {
    const text = copy.reminderText(entry.display_name);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    const ok = await copyTextSafely(text);
    setRemindStatus((prev) => ({ ...prev, [entry.user_id]: ok ? 'copied' : 'error' }));
    if (!ok) {
      setShareFeedback(copy.copyFailed);
      window.setTimeout(() => setShareFeedback(null), 3000);
    }
    window.setTimeout(() => {
      setRemindStatus((prev) => {
        const next = { ...prev };
        delete next[entry.user_id];
        return next;
      });
    }, 2500);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteMember(memberToDelete.id);
      setMemberToDelete(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : copy.deleteError);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
            {t.family.title}
          </h1>
          <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.family.subtitle}</p>
        </div>

        <div
          role="group"
          aria-label={t.family.title}
          className="inline-flex rounded-xl border border-[#1E6B52]/20 bg-white/85 p-0.5 backdrop-blur-xs dark:border-[#10B981]/25 dark:bg-[#10221D]/85"
        >
          <button
            type="button"
            onClick={() => onChangePeriod('week')}
            aria-pressed={period === 'week'}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              period === 'week'
                ? 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]'
                : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF]'
            }`}
          >
            {t.family.week}
          </button>
          <button
            type="button"
            onClick={() => onChangePeriod('month')}
            aria-pressed={period === 'month'}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              period === 'month'
                ? 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]'
                : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF]'
            }`}
          >
            {t.family.month}
          </button>
        </div>
      </header>

      {shareFeedback && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/90 px-3 py-2 text-xs text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/80 dark:text-[#FCA5A5]"
        >
          {shareFeedback}
        </div>
      )}

      {familyWeeklyProgress && (
        <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
              <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                {t.family.familyGoalTitle}
              </h2>
            </div>
            <span className="text-xs font-bold text-[#1E6B52] dark:text-[#34D399]">
              {familyWeeklyProgress.pct}%
            </span>
          </div>
          <p className="mt-1 text-xs text-[#78716C] dark:text-[#9CA3AF]">
            {t.family.familyGoalDesc(familyWeeklyProgress.done, familyWeeklyProgress.target)}
          </p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6] dark:bg-[#152B25]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1E6B52] to-[#C59B27] transition-all duration-300 dark:from-[#10B981] dark:to-[#F59E0B]"
              style={{ width: `${familyWeeklyProgress.pct}%` }}
            />
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-1">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
            <Trophy className="h-4 w-4 text-[#C59B27] dark:text-[#FBBF24]" />
            <span>{t.family.leaderboardTitle}</span>
          </h2>
          <span className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">{t.family.pointsHint}</span>
        </div>

        <div className="divide-y divide-[#1E6B52]/10 dark:divide-[#1F3A33]">
          {leaderboard.map((entry, idx) => {
            const isMe = entry.user_id === currentUser?.id;
            const isFirst = idx === 0 && entry.habit_points > 0;
            const status = remindStatus[entry.user_id];

            return (
              <div
                key={entry.user_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isFirst
                        ? 'bg-[#C59B27]/20 text-[#9A7415] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]'
                        : 'bg-[#F7F5F0] text-[#78716C] dark:bg-[#152B25] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                      {entry.display_name}{' '}
                      {isMe && (
                        <span className="font-normal text-[#78716C] dark:text-[#9CA3AF]">
                          {t.family.you}
                        </span>
                      )}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                      <Flame className="h-3 w-3 text-[#C59B27] dark:text-[#FBBF24]" />
                      {t.family.streakShort(entry.phone_free_streak)}
                    </p>
                  </div>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2.5">
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => handleShareReminder(entry)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        status === 'copied'
                          ? 'border-[#1E6B52]/30 bg-[#1E6B52]/10 text-[#1E6B52] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]'
                          : status === 'error'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                            : 'border-[#E7E5E4] bg-[#F7F5F0] text-[#57534E] hover:text-[#1C1917] dark:border-[#26473E] dark:bg-[#152B25] dark:text-[#D1D5DB]'
                      }`}
                    >
                      {status === 'copied' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Share2 className="h-3 w-3" />
                      )}
                      <span>
                        {status === 'copied'
                          ? copy.copiedBtn
                          : status === 'error'
                            ? copy.errorBtn
                            : copy.shareBtn}
                      </span>
                    </button>
                  )}

                  <div className="text-right">
                    <span className="text-base font-bold text-[#1E6B52] dark:text-[#34D399]">
                      {entry.habit_points}
                    </span>
                    <span className="block text-[10px] text-[#78716C] dark:text-[#9CA3AF]">
                      {t.family.pointsLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {leaderboard.length === 0 && (
            <p className="py-3 text-xs text-[#78716C] dark:text-[#9CA3AF]">
              {t.family.emptyLeaderboard}
            </p>
          )}
        </div>
      </section>

      {currentUser?.role === 'admin' && (
        <section className="rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
          <div className="mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
            <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              {t.family.adminTitle}
            </h2>
          </div>

          <div className="rounded-xl border border-[#C59B27]/30 bg-[#FAF7F0]/85 p-3 dark:border-[#1F3A33] dark:bg-[#0D1A16]/85">
            <p className="text-[11px] font-medium text-[#78716C] dark:text-[#9CA3AF]">
              {t.family.inviteLabel}
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                {inviteCode || t.family.inviteFallback}
              </code>
              {inviteCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] dark:border-[#26473E] dark:bg-[#152B25] dark:text-[#F3F4F6]"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1E6B52] dark:text-[#34D399]" />
                      {t.family.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t.family.copy}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-[#78716C] dark:text-[#9CA3AF]">
              {t.family.membersCount(profiles.length)}
            </p>
            <div className="divide-y divide-[#1E6B52]/10 dark:divide-[#1F3A33]">
              {profiles.map((member) => {
                const isSelf = member.id === currentUser.id;
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#1C1917] dark:text-[#F3F4F6]">
                        {member.display_name}
                      </p>
                      <p className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                        {member.role === 'admin' ? t.family.adminRole : t.family.memberRole}
                      </p>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setMemberToDelete(member);
                        }}
                        aria-label={`${t.family.deleteMember} ${member.display_name}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#F87171] dark:hover:bg-[#450A0A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.family.deleteMember}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {memberToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.confirmTitle(memberToDelete.display_name)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => {
            if (!deleting) {
              setMemberToDelete(null);
              setDeleteError(null);
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#FECACA] bg-white/95 p-5 shadow-xl backdrop-blur-md dark:border-[#7F1D1D] dark:bg-[#10221D]/95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A] dark:text-[#F87171]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                  {copy.confirmTitle(memberToDelete.display_name)}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#78716C] dark:text-[#9CA3AF]">
                  {copy.confirmDesc}
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#FCA5A5]">
                {deleteError}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setMemberToDelete(null);
                  setDeleteError(null);
                }}
                className="min-h-[44px] rounded-xl border border-[#E7E5E4] bg-[#F7F5F0] px-3 py-2 text-xs font-medium text-[#57534E] disabled:opacity-60 dark:border-[#1F3A33] dark:bg-[#0D1A16] dark:text-[#D1D5DB]"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[44px] rounded-xl bg-[#B91C1C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60"
              >
                {deleting ? copy.deletingBtn : copy.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
