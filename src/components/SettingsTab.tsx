import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Bell,
  Clock,
  Download,
  Globe,
  MapPin,
  Minus,
  Moon,
  MoonStar,
  Plus,
  RefreshCw,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import { getT } from '../lib/i18n';
import { getCityClock, getSelectedCity, KYRGYZ_CITIES } from '../lib/prayerSchedule';
import type { AppSettings, KyrgyzCityId, Lang, Madhhab, ThemeMode } from '../types';
import { getHijriOffset, setHijriOffset } from './IslamicDecor';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  prayerCacheUpdatedAt?: number;
  isSyncingPrayers?: boolean;
  onSyncPrayersNow?: () => void;
  nowMs?: number;
  qazaStats: {
    fromLogs: number;
    manualOffset: number;
    total: number;
  };
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<boolean>;
}

const CARD_CLS =
  'rounded-2xl border border-[#1E6B52]/20 bg-white/82 p-4 shadow-[0_4px_18px_rgba(30,107,82,0.06)] backdrop-blur-md dark:border-[#10B981]/25 dark:bg-[#10221D]/80 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]';
const INACTIVE_BTN_CLS =
  'border-[#1E6B52]/20 bg-[#FAF7F0]/90 text-[#1C1917] hover:bg-[#F1EBE0] dark:border-[#26473E] dark:bg-[#0D1A16]/90 dark:text-[#F3F4F6] dark:hover:bg-[#152B25]';

export function SettingsTab({
  settings,
  onUpdateSettings,
  prayerCacheUpdatedAt = 0,
  isSyncingPrayers = false,
  onSyncPrayersNow,
  nowMs,
  qazaStats,
  onExportBackup,
  onImportBackup,
}: SettingsTabProps) {
  const t = getT(settings.lang);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [notifyDenied, setNotifyDenied] = useState(false);
  const [hijriOffset, setHijriOffsetState] = useState<-1 | 0 | 1>(() => getHijriOffset());
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const selectedCity = getSelectedCity(settings);
  const selectedCityClock = getCityClock(selectedCity.timeZone, effectiveNowMs);

  const lastSyncLabel = prayerCacheUpdatedAt
    ? new Date(prayerCacheUpdatedAt).toLocaleDateString(
        settings.lang === 'ky' ? 'ky-KG' : 'ru-RU',
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
      )
    : settings.lang === 'ky'
      ? 'офлайн эсеп'
      : 'офлайн расчёт';

  const handleToggleNotify = async () => {
    if (settings.notifyBeforeEnd) {
      onUpdateSettings({ notifyBeforeEnd: false });
      return;
    }
    if (typeof Notification === 'undefined') {
      setNotifyDenied(true);
      return;
    }
    if (Notification.permission === 'granted') {
      onUpdateSettings({ notifyBeforeEnd: true });
      setNotifyDenied(false);
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateSettings({ notifyBeforeEnd: true });
        setNotifyDenied(false);
      } else {
        setNotifyDenied(true);
      }
    } catch {
      setNotifyDenied(true);
    }
  };

  const handleChangeHijriOffset = (next: -1 | 0 | 1) => {
    setHijriOffset(next);
    setHijriOffsetState(next);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await onImportBackup(file);
    setImportStatus(ok ? t.settings.importSuccess : t.settings.importError);
    e.target.value = '';
    window.setTimeout(() => setImportStatus(null), 3000);
  };

  const hijriTitle = settings.lang === 'ky' ? 'Хижра датасын оңдоо' : 'Поправка даты по Хиджре';
  const hijriDesc =
    settings.lang === 'ky'
      ? 'КМДБ календары же айдын көрүнүшү менен 1 күнгө айырмаланса тууралаңыз'
      : 'Сдвиг на ±1 день, если дата расходится с календарём ДУМК или наблюдением луны';

  return (
    <div className="space-y-4">
      <header className="px-1">
        <h1 className="text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
          {t.settings.title}
        </h1>
        <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.settings.subtitle}</p>
      </header>

      <section className={CARD_CLS}>
        <div className="mb-3 flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
          <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
            {t.settings.languageTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['ky', 'ru'] as Lang[]).map((code) => {
            const active = settings.lang === code;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ lang: code })}
                className={`min-h-[48px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#1E6B52] bg-[#1E6B52] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#052018]'
                    : INACTIVE_BTN_CLS
                }`}
              >
                {code === 'ky' ? t.settings.kyLabel : t.settings.ruLabel}
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLS}>
        <div className="mb-3 flex items-center gap-2">
          <Moon className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
          <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
            {t.settings.themeTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['light', 'dark'] as ThemeMode[]).map((mode) => {
            const active = (settings.theme ?? 'light') === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ theme: mode })}
                className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#1E6B52] bg-[#1E6B52] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#052018]'
                    : INACTIVE_BTN_CLS
                }`}
              >
                {mode === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{mode === 'light' ? t.settings.themeLight : t.settings.themeDark}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLS}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              <Type className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
              {t.settings.largeTextTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">
              {t.settings.largeTextDesc}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.largeText}
            aria-label={t.settings.largeTextTitle}
            onClick={() => onUpdateSettings({ largeText: !settings.largeText })}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              settings.largeText
                ? 'bg-[#1E6B52] dark:bg-[#10B981]'
                : 'bg-[#D6D3D1] dark:bg-[#26473E]'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                settings.largeText ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-2 text-[11px] font-medium text-[#78716C] dark:text-[#9CA3AF]">
          {settings.largeText ? t.settings.largeTextLarge : t.settings.largeTextStandard}
        </div>
      </section>

      <section className={CARD_CLS}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              <Bell className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
              {t.settings.notifyTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">
              {t.settings.notifyDesc}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.notifyBeforeEnd)}
            aria-label={t.settings.notifyTitle}
            onClick={handleToggleNotify}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              settings.notifyBeforeEnd
                ? 'bg-[#1E6B52] dark:bg-[#10B981]'
                : 'bg-[#D6D3D1] dark:bg-[#26473E]'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                settings.notifyBeforeEnd ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {notifyDenied && (
          <p className="mt-2 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]">
            {t.settings.notifyDenied}
          </p>
        )}
      </section>

      <section className={CARD_CLS}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
            <MapPin className="h-4 w-4 text-[#1E6B52] dark:text-[#10B981]" />
            {t.settings.cityTitle}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#1E6B52]/20 bg-[#1E6B52]/10 px-2.5 py-1 text-xs font-bold text-[#1E6B52] dark:border-[#10B981]/25 dark:bg-[#10B981]/15 dark:text-[#34D399]">
            <Clock className="h-3.5 w-3.5" />
            {selectedCityClock.timeLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {KYRGYZ_CITIES.map((city) => {
            const active = settings.cityId === city.id;
            const cityTime = getCityClock(city.timeZone, effectiveNowMs).timeLabel;
            return (
              <button
                key={city.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ cityId: city.id as KyrgyzCityId })}
                className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#1E6B52] bg-[#1E6B52]/12 text-[#1E6B52] dark:border-[#10B981] dark:bg-[#10B981]/18 dark:text-[#34D399]'
                    : INACTIVE_BTN_CLS
                }`}
              >
                <span className="truncate">
                  {settings.lang === 'ky' ? city.nameKy : city.nameRu}
                </span>
                <span className="ml-1.5 shrink-0 text-[11px] font-normal opacity-70">
                  {cityTime}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C59B27]/25 bg-[#FAF7F0]/85 px-3 py-2 text-[11px] text-[#78716C] dark:border-[#1F3A33] dark:bg-[#0D1A16]/85 dark:text-[#9CA3AF]">
          <span>
            {settings.lang === 'ky' ? 'Жумалык жаңылоо' : 'Автообновление (7 дн.)'}:{' '}
            <strong className="text-[#1C1917] dark:text-[#F3F4F6]">{lastSyncLabel}</strong>
          </span>
          {onSyncPrayersNow && (
            <button
              type="button"
              disabled={isSyncingPrayers}
              onClick={onSyncPrayersNow}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#1E6B52]/20 bg-[#1E6B52]/10 px-2.5 py-1 font-semibold text-[#1E6B52] hover:bg-[#1E6B52]/20 disabled:opacity-50 dark:border-[#10B981]/25 dark:bg-[#10B981]/15 dark:text-[#34D399]"
            >
              <RefreshCw className={`h-3 w-3 ${isSyncingPrayers ? 'animate-spin' : ''}`} />
              <span>{settings.lang === 'ky' ? 'Жаңылоо' : 'Обновить'}</span>
            </button>
          )}
        </div>
      </section>

      <section className={CARD_CLS}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
          <MoonStar className="h-4 w-4 text-[#C59B27] dark:text-[#FBBF24]" />
          {hijriTitle}
        </h2>
        <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{hijriDesc}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {([-1, 0, 1] as const).map((val) => {
            const active = hijriOffset === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={active}
                onClick={() => handleChangeHijriOffset(val)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#C59B27] bg-[#C59B27] text-white dark:border-[#F59E0B] dark:bg-[#F59E0B] dark:text-[#2B1200]'
                    : INACTIVE_BTN_CLS
                }`}
              >
                {val > 0 ? `+${val} д.` : val < 0 ? `${val} д.` : '0'}
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLS}>
        <h2 className="mb-2.5 text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
          {t.settings.madhhabTitle}
        </h2>
        <div className="space-y-2">
          {(['hanafi', 'standard'] as Madhhab[]).map((m) => {
            const active = settings.madhhab === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ madhhab: m })}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#1E6B52] bg-[#1E6B52]/12 text-[#1E6B52] dark:border-[#10B981] dark:bg-[#10B981]/18 dark:text-[#34D399]'
                    : INACTIVE_BTN_CLS
                }`}
              >
                <span>{m === 'hanafi' ? t.settings.madhhabHanafi : t.settings.madhhabStandard}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLS}>
        <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
          {t.settings.qazaTitle}
        </h2>
        <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.settings.qazaDesc}</p>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-[#C59B27]/25 bg-[#FAF7F0]/85 p-3 dark:border-[#1F3A33] dark:bg-[#0D1A16]/85">
          <div className="space-y-0.5 text-xs">
            <p className="text-[#78716C] dark:text-[#9CA3AF]">
              {t.settings.qazaFromLogs}:{' '}
              <strong className="text-[#1C1917] dark:text-[#F3F4F6]">{qazaStats.fromLogs}</strong>
            </p>
            <p className="text-[#78716C] dark:text-[#9CA3AF]">
              {t.settings.qazaManual}:{' '}
              <strong className="text-[#1C1917] dark:text-[#F3F4F6]">{qazaStats.manualOffset}</strong>
            </p>
            <p className="pt-1 text-sm font-bold text-[#B45309] dark:text-[#FBBF24]">
              {t.settings.qazaTotal}: {qazaStats.total}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Qaza -1"
              onClick={() =>
                onUpdateSettings({ manualQazaOffset: Math.max(0, qazaStats.manualOffset - 1) })
              }
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#1E6B52]/25 bg-white text-[#1C1917] hover:bg-[#F5F5F4] dark:border-[#26473E] dark:bg-[#152B25] dark:text-[#F3F4F6]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Qaza +1"
              onClick={() => onUpdateSettings({ manualQazaOffset: qazaStats.manualOffset + 1 })}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D97706] text-white hover:bg-[#B45309]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className={CARD_CLS}>
        <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
          {t.settings.backupTitle}
        </h2>
        <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9CA3AF]">{t.settings.backupDesc}</p>

        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E6B52] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#175440] dark:bg-[#10B981] dark:text-[#052018]"
          >
            <Download className="h-4 w-4" />
            <span>{t.settings.exportBtn}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${INACTIVE_BTN_CLS}`}
          >
            <Upload className="h-4 w-4" />
            <span>{t.settings.importBtn}</span>
          </button>

          {importStatus && (
            <p className="text-center text-xs font-medium text-[#1E6B52] dark:text-[#34D399]">
              {importStatus}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
