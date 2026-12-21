import { useEffect, useRef, useState } from 'react';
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
  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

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
      schedule(() => setCopiedInvite(false), 2000);
    } else {
      setShareFeedback(copy.copyFailed);
      schedule(() => setShareFeedback(null), 3000);
    }
  };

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
      schedule(() => setShareFeedback(null), 3000);
    }
    schedule(() => {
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
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.family.title}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">{t.family.subtitle}</p>
        </div>

        <div role="group" aria-label={t.family.title} className="ui-well inline-flex p-0.5">
          <button
            type="button"
            onClick={() => onChangePeriod('week')}
            aria-pressed={period === 'week'}
            className={`ui-press min-h-[34px] rounded-[10px] px-3 py-1 text-xs font-semibold transition-colors ${
              period === 'week'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.family.week}
          </button>
          <button
            type="button"
            onClick={() => onChangePeriod('month')}
            aria-pressed={period === 'month'}
            className={`ui-press min-h-[34px] rounded-[10px] px-3 py-1 text-xs font-semibold transition-colors ${
              period === 'month'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.family.month}
          </button>
        </div>
      </header>

      {shareFeedback && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger-text)]"
        >
          {shareFeedback}
        </div>
      )}

      {familyWeeklyProgress && (
        <section className="ui-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t.family.familyGoalTitle}
              </h2>
            </div>
            <span className="tabular-nums text-xs font-bold text-[var(--accent)]">
              {familyWeeklyProgress.pct}%
            </span>
          </div>
          <p className="tabular-nums mt-1 text-xs text-[var(--text-muted)]">
            {t.family.familyGoalDesc(familyWeeklyProgress.done, familyWeeklyProgress.target)}
          </p>
          <div className="ui-track mt-3 h-2 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)] transition-all duration-300"
              style={{ width: `${familyWeeklyProgress.pct}%` }}
            />
          </div>
        </section>
      )}

      <section className="ui-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-1">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <Trophy className="h-4 w-4 text-[var(--gold)]" />
            <span>{t.family.leaderboardTitle}</span>
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">{t.family.pointsHint}</span>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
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
                    className={`tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isFirst
                        ? 'bg-[var(--gold-soft)] text-[var(--gold)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {entry.display_name}{' '}
                      {isMe && (
                        <span className="font-normal text-[var(--text-muted)]">{t.family.you}</span>
                      )}
                    </p>
                    <p className="tabular-nums flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <Flame className="h-3 w-3 text-[var(--gold)]" />
                      {t.family.streakShort(entry.phone_free_streak)}
                    </p>
                  </div>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2.5">
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => handleShareReminder(entry)}
                      className={`ui-press inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        status === 'copied'
                          ? 'border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : status === 'error'
                            ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                    <span className="tabular-nums text-base font-bold text-[var(--accent)]">
                      {entry.habit_points}
                    </span>
                    <span className="block text-[10px] text-[var(--text-muted)]">
                      {t.family.pointsLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {leaderboard.length === 0 && (
            <p className="py-3 text-xs text-[var(--text-muted)]">{t.family.emptyLeaderboard}</p>
          )}
        </div>
      </section>

      {currentUser?.role === 'admin' && (
        <section className="ui-card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">{t.family.adminTitle}</h2>
          </div>

          <div className="ui-well p-3.5">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t.family.inviteLabel}
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-sm font-semibold text-[var(--text-primary)]">
                {inviteCode || t.family.inviteFallback}
              </code>
              {inviteCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="ui-press inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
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
            <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
              {t.family.membersCount(profiles.length)}
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              {profiles.map((member) => {
                const isSelf = member.id === currentUser.id;
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {member.display_name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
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
                        className="ui-press inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
          onClick={() => {
            if (!deleting) {
              setMemberToDelete(null);
              setDeleteError(null);
            }
          }}
        >
          <div className="ui-card ui-fade-in w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-bg)] text-[var(--danger-text)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {copy.confirmTitle(memberToDelete.display_name)}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {copy.confirmDesc}
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="mt-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger-text)]">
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
                className="ui-press ui-well min-h-[44px] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-60"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="ui-press min-h-[44px] rounded-xl bg-[var(--danger-solid)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--danger-solid-hover)] disabled:opacity-60"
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
