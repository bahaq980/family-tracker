import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, MoonStar } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Lang } from '../types';
import { IslamicPageBackdrop, MosqueLineArt } from './IslamicDecor';

interface AuthScreenProps {
  lang?: Lang;
  onChangeLang?: (lang: Lang) => void;
}

const AUTH_LANG_KEY = 'family_tracker_auth_lang';

const AUTH_COPY = {
  ru: {
    title: 'Үй-бүлөлүк Трекер',
    subtitle: 'Закрытый доступ по семейному инвайт-коду',
    loginTab: 'Вход',
    signupTab: 'Регистрация',
    nameLabel: 'Имя',
    namePlaceholder: 'Например, Амир',
    inviteLabel: 'Инвайт-код семьи',
    invitePlaceholder: 'Код от администратора',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Пароль',
    passwordPlaceholder: 'Минимум 6 символов',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    loading: 'Подождите...',
    loginBtn: 'Войти',
    signupBtn: 'Присоединиться к семье',
    signupSuccess:
      'Регистрация выполнена. Если требуется подтверждение почты, проверьте email.',
    fallbackError: 'Ошибка авторизации',
    supabaseMissing: 'Сервис входа не настроен (отсутствует подключение к Supabase).',
    nameRequired: 'Введите имя.',
    inviteShort: 'Введите корректный семейный инвайт-код.',
    invalidCreds: 'Неверный email или пароль.',
    alreadyExists: 'Этот email уже зарегистрирован.',
    emailNotConfirmed: 'Почта ещё не подтверждена. Проверьте входящие и папку «Спам».',
    invalidInvite: 'Неверный семейный инвайт-код.',
    weakPassword: 'Пароль должен содержать минимум 6 символов.',
  },
  ky: {
    title: 'Үй-бүлөлүк Трекер',
    subtitle: 'Үй-бүлөлүк инвайт-код аркылуу жабык кирүү',
    loginTab: 'Кирүү',
    signupTab: 'Катталуу',
    nameLabel: 'Аты-жөнү',
    namePlaceholder: 'Мисалы, Амир',
    inviteLabel: 'Үй-бүлөлүк инвайт-код',
    invitePlaceholder: 'Администратордун коду',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Сыр сөз',
    passwordPlaceholder: 'Кеминде 6 белги',
    showPassword: 'Сыр сөздү көрсөтүү',
    hidePassword: 'Сыр сөздү жашыруу',
    loading: 'Күтө туруңуз...',
    loginBtn: 'Кирүү',
    signupBtn: 'Үй-бүлөгө кошулуу',
    signupSuccess:
      'Каттоо ийгиликтүү өттү. Эгер почтаны ырастоо талап кылынса, email дарегиңизди текшериңиз.',
    fallbackError: 'Кирүүдө ката кетти',
    supabaseMissing: 'Кирүү сервиси туташтырылган эмес (Supabase жөндөөлөрү жок).',
    nameRequired: 'Атыңызды жазыңыз.',
    inviteShort: 'Туура үй-бүлөлүк инвайт-код жазыңыз.',
    invalidCreds: 'Email же сыр сөз туура эмес.',
    alreadyExists: 'Бул email мурда катталган.',
    emailNotConfirmed: 'Почта ырастала элек. Кирүүчү каттарды жана «Спам» папкасын текшериңиз.',
    invalidInvite: 'Үй-бүлөлүк инвайт-код туура эмес.',
    weakPassword: 'Сыр сөз кеминде 6 белгиден турушу керек.',
  },
} as const;

function translateAuthError(message: string, lang: Lang): string {
  const copy = AUTH_COPY[lang];
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return copy.invalidCreds;
  if (lower.includes('user already registered')) return copy.alreadyExists;
  if (lower.includes('email not confirmed')) return copy.emailNotConfirmed;
  if (lower.includes('invite')) return copy.invalidInvite;
  if (lower.includes('password should be at least')) return copy.weakPassword;
  return message || copy.fallbackError;
}

const INPUT_CLASS =
  'min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none disabled:opacity-60';

const LABEL_CLASS =
  'mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]';

export function AuthScreen({ lang: propLang, onChangeLang }: AuthScreenProps) {
  const [fallbackLang, setFallbackLang] = useState<Lang>(() => {
    try {
      return window.localStorage.getItem(AUTH_LANG_KEY) === 'ky' ? 'ky' : 'ru';
    } catch {
      return 'ru';
    }
  });
  const lang: Lang = propLang ?? fallbackLang;
  const copy = AUTH_COPY[lang];

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleLangSwitch = (next: Lang) => {
    setFallbackLang(next);
    try {
      window.localStorage.setItem(AUTH_LANG_KEY, next);
    } catch {
      // ignore
    }
    onChangeLang?.(next);
    setMessage(null);
  };

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setMessage({ text: copy.supabaseMissing, isError: true });
      return;
    }

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setMessage({ text: copy.nameRequired, isError: true });
        return;
      }
      if (inviteCode.trim().length < 3) {
        setMessage({ text: copy.inviteShort, isError: true });
        return;
      }
    }

    setSubmitting(true);
    setMessage(null);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim(),
              family_invite_code: inviteCode.trim(),
            },
          },
        });
        if (error) throw error;
        setMessage({ text: copy.signupSuccess, isError: false });
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : copy.fallbackError;
      setMessage({ text: translateAuthError(raw, lang), isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-safe pb-safe relative flex min-h-dvh items-center justify-center px-4 py-8 text-[var(--text-primary)]">
      <IslamicPageBackdrop />

      <div className="ui-card ui-fade-in relative z-10 w-full max-w-sm overflow-hidden p-6">
        <MosqueLineArt className="pointer-events-none absolute inset-x-0 top-3 mx-auto h-20 w-56 text-[var(--accent)] opacity-[0.12] dark:opacity-[0.18]" />

        <div className="relative z-10 mb-3 flex justify-end">
          <div role="group" aria-label="Language" className="ui-well inline-flex p-0.5">
            {(['ky', 'ru'] as Lang[]).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLangSwitch(code)}
                  aria-pressed={active}
                  className={`ui-press min-h-[28px] rounded-[7px] px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code === 'ky' ? 'КЫР' : 'РУС'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-gold)] bg-[var(--accent)] text-[var(--text-on-accent)] shadow-sm">
            <MoonStar className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {copy.title}
          </h1>
          <p className="mt-1 flex items-center justify-center gap-1 text-xs text-[var(--text-muted)]">
            <Lock className="h-3 w-3 shrink-0 text-[var(--gold)]" />
            <span>{copy.subtitle}</span>
          </p>
        </div>

        <div role="group" aria-label={copy.title} className="ui-well relative z-10 mb-4 grid grid-cols-2 gap-1 p-1">
          <button
            type="button"
            aria-pressed={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`ui-press min-h-[38px] rounded-[9px] py-1.5 text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {copy.loginTab}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'signup'}
            onClick={() => switchMode('signup')}
            className={`ui-press min-h-[38px] rounded-[9px] py-1.5 text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {copy.signupTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 space-y-3">
          {mode === 'signup' && (
            <>
              <div>
                <label htmlFor="auth-name" className={LABEL_CLASS}>
                  {copy.nameLabel}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  disabled={submitting}
                  autoComplete="name"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="auth-invite" className={LABEL_CLASS}>
                  {copy.inviteLabel}
                </label>
                <input
                  id="auth-invite"
                  type="text"
                  required
                  disabled={submitting}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={40}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder={copy.invitePlaceholder}
                  className={`${INPUT_CLASS} font-mono placeholder:font-sans`}
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className={LABEL_CLASS}>
              {copy.emailLabel}
            </label>
            <input
              id="auth-email"
              type="email"
              required
              disabled={submitting}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={copy.emailPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className={LABEL_CLASS}>
              {copy.passwordLabel}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                disabled={submitting}
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={copy.passwordPlaceholder}
                className={`${INPUT_CLASS} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                className="ui-press absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {message && (
            <p
              role={message.isError ? 'alert' : 'status'}
              className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                message.isError
                  ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                  : 'border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ui-press mt-1 min-h-[46px] w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--text-on-accent)] shadow-sm hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting
              ? copy.loading
              : mode === 'login'
                ? copy.loginBtn
                : copy.signupBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
