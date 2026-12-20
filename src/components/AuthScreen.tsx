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
    namePlaceholder: 'Имя (например, Амир)',
    invitePlaceholder: 'Семейный инвайт-код',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Пароль (минимум 6 символов)',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    loading: 'Подождите...',
    loginBtn: 'Войти',
    signupBtn: 'Присоединиться к семье',
    signupSuccess:
      'Регистрация выполнена. Если требуется подтверждение почты, проверьте email.',
    fallbackError: 'Ошибка авторизации',
    supabaseMissing: 'Сервис входа не настроен (отсутствует подключение к Supabase).',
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
    namePlaceholder: 'Аты-жөнү (мисалы, Амир)',
    invitePlaceholder: 'Үй-бүлөлүк инвайт-код',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Сыр сөз (кеминде 6 белги)',
    showPassword: 'Сыр сөздү көрсөтүү',
    hidePassword: 'Сыр сөздү жашыруу',
    loading: 'Күтө туруңуз...',
    loginBtn: 'Кирүү',
    signupBtn: 'Үй-бүлөгө кошулуу',
    signupSuccess:
      'Каттоо ийгиликтүү өттү. Эгер почтаны ырастоо талап кылынса, email дарегиңизди текшериңиз.',
    fallbackError: 'Кирүүдө ката кетти',
    supabaseMissing: 'Кирүү сервиси туташтырылган эмес (Supabase жөндөөлөрү жок).',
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setMessage({ text: copy.supabaseMissing, isError: true });
      return;
    }

    if (mode === 'signup' && inviteCode.trim().length < 3) {
      setMessage({ text: copy.inviteShort, isError: true });
      return;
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
        setMessage({
          text: copy.signupSuccess,
          isError: false,
        });
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : copy.fallbackError;
      setMessage({
        text: translateAuthError(raw, lang),
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-gradient-to-b from-[#EAE4D7] via-[#F4EFE6] to-[#E6DEC8] px-4 py-8 text-[#1C1917] transition-colors dark:from-[#061310] dark:via-[#0B1F1A] dark:to-[#050E0C] dark:text-[#F3F4F6]">
      <IslamicPageBackdrop />

      <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-[#1E6B52]/25 bg-white/82 p-6 shadow-[0_8px_32px_rgba(30,107,82,0.09)] backdrop-blur-md dark:border-[#10B981]/30 dark:bg-[#10221D]/80 dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
        <svg
          viewBox="0 0 200 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-5 w-44 text-[#C59B27]/45 dark:text-[#F59E0B]/35"
        >
          <path
            d="M10 24 C50 24, 80 6, 100 2 C120 6, 150 24, 190 24"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        <MosqueLineArt className="pointer-events-none absolute inset-x-0 top-3 mx-auto h-20 w-56 text-[#1E6B52] opacity-[0.14] dark:text-[#34D399] dark:opacity-[0.18]" />

        <div className="relative z-10 mb-3 flex justify-end">
          <div className="inline-flex rounded-lg border border-[#1E6B52]/20 bg-[#FAF7F0]/90 p-0.5 dark:border-[#1F3A33] dark:bg-[#0D1A16]/90">
            <button
              type="button"
              onClick={() => handleLangSwitch('ky')}
              aria-pressed={lang === 'ky'}
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                lang === 'ky'
                  ? 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]'
                  : 'text-[#78716C] dark:text-[#9CA3AF]'
              }`}
            >
              КЫР
            </button>
            <button
              type="button"
              onClick={() => handleLangSwitch('ru')}
              aria-pressed={lang === 'ru'}
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                lang === 'ru'
                  ? 'bg-[#1E6B52] text-white dark:bg-[#10B981] dark:text-[#052018]'
                  : 'text-[#78716C] dark:text-[#9CA3AF]'
              }`}
            >
              РУС
            </button>
          </div>
        </div>

        <div className="relative z-10 mb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C59B27]/35 bg-[#1E6B52] text-white shadow-sm dark:border-[#F59E0B]/35 dark:bg-[#10B981] dark:text-[#052018]">
            <MoonStar className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
            {copy.title}
          </h1>
          <p className="mt-1 flex items-center justify-center gap-1 text-xs text-[#78716C] dark:text-[#9CA3AF]">
            <Lock className="h-3 w-3 shrink-0 text-[#C59B27] dark:text-[#FBBF24]" />
            <span>{copy.subtitle}</span>
          </p>
        </div>

        <div className="relative z-10 mb-4 grid grid-cols-2 rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 p-0.5 dark:border-[#1F3A33] dark:bg-[#0D1A16]/90">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setMessage(null);
            }}
            className={`min-h-[38px] rounded-lg py-1.5 text-xs font-medium transition-colors ${
              mode === 'login'
                ? 'bg-[#1E6B52] text-white shadow-xs dark:bg-[#10B981] dark:text-[#052018]'
                : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
            }`}
          >
            {copy.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setMessage(null);
            }}
            className={`min-h-[38px] rounded-lg py-1.5 text-xs font-medium transition-colors ${
              mode === 'signup'
                ? 'bg-[#1E6B52] text-white shadow-xs dark:bg-[#10B981] dark:text-[#052018]'
                : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
            }`}
          >
            {copy.signupTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 space-y-3">
          {mode === 'signup' && (
            <>
              <input
                type="text"
                required
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={copy.namePlaceholder}
                className="w-full rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E6B52] focus:bg-white focus:outline-none dark:border-[#26473E] dark:bg-[#0D1A16]/90 dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
              />
              <input
                type="text"
                required
                autoComplete="off"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder={copy.invitePlaceholder}
                className="w-full rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E6B52] focus:bg-white focus:outline-none dark:border-[#26473E] dark:bg-[#0D1A16]/90 dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
              />
            </>
          )}

          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={copy.emailPlaceholder}
            className="w-full rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E6B52] focus:bg-white focus:outline-none dark:border-[#26473E] dark:bg-[#0D1A16]/90 dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
          />

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={copy.passwordPlaceholder}
              className="w-full rounded-xl border border-[#1E6B52]/20 bg-[#FAF7F0]/90 px-3 py-2.5 pr-11 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E6B52] focus:bg-white focus:outline-none dark:border-[#26473E] dark:bg-[#0D1A16]/90 dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? copy.hidePassword : copy.showPassword}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {message && (
            <p
              role="alert"
              className={`rounded-xl border px-3 py-2 text-xs ${
                message.isError
                  ? 'border-[#FECACA] bg-[#FEF2F2]/90 text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/80 dark:text-[#FCA5A5]'
                  : 'border-[#1E6B52]/25 bg-[#1E6B52]/10 text-[#1E6B52] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]'
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] w-full rounded-xl bg-[#1E6B52] py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#175440] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#052018] dark:hover:bg-[#34D399]"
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
