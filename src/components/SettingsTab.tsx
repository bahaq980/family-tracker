import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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

const GROUP_LABEL =
  'px-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)]';

const SEG_BASE =
  'ui-press flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold transition-colors';
const SEG_ACTIVE =
  'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.08)]';
const SEG_IDLE = 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]';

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
  const importTimerRef = useRef<number | null>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [notifyDenied, setNotifyDenied] = useState(false);
  const [hijriOffset, setHijriOffsetState] = useState<-1 | 0 | 1>(() => getHijriOffset());
  const [fallbackNowMs, setFallbackNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setFallbackNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  useEffect(() => {
    return () => {
      if (importTimerRef.current) window.clearTimeout(importTimerRef.current);
    };
  }, []);

  const effectiveNowMs = nowMs ?? fallbackNowMs;
  const minuteKey = Math.floor(effectiveNowMs / 60000);
  const selectedCity = getSelectedCity(settings);

  // Вычисляем время один раз на каждую уникальную таймзону в минуту
  const cityClocks = useMemo(() => {
    const map: Record<string, string> = {};
    const bucketMs = minuteKey * 60000;
    for (const city of KYRGYZ_CITIES) {
      if (!map[city.timeZone]) {
        map[city.timeZone] = getCityClock(city.timeZone, bucketMs).timeLabel;
      }
    }
    return map;
  }, [minuteKey]);

  const selectedCityTime = cityClocks[selectedCity.timeZone] ?? '';

  const lastSyncLabel = useMemo(() => {
    if (!prayerCacheUpdatedAt) {
      return settings.lang === 'ky' ? 'офлайн эсеп' : 'офлайн расчёт';
    }
    return new Date(prayerCacheUpdatedAt).toLocaleDateString(
      settings.lang === 'ky' ? 'ky-KG' : 'ru-RU',
      { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
    );
  }, [prayerCacheUpdatedAt, settings.lang]);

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
    setImportStatus({
      ok,
      text: ok ? t.settings.importSuccess : t.settings.importError,
    });
    e.target.value = '';
    if (importTimerRef.current) window.clearTimeout(importTimerRef.current);
    importTimerRef.current = window.setTimeout(() => setImportStatus(null), 3200);
  };

  const dayUnit = settings.lang === 'ky' ? 'к.' : 'д.';
  const hijriTitle = settings.lang === 'ky' ? 'Хижра датасын оңдоо' : 'Поправка Хиджры';
  const hijriDesc =
    settings.lang === 'ky'
      ? 'Айдын көрүнүшү же КМДБ календары менен айырмаланса'
      : 'Сдвиг ±1 день относительно календаря ДУМК';

  const groupLabels =
    settings.lang === 'ky'
      ? {
          appearance: 'Көрүнүш жана тил',
          prayer: 'Намаз убактысы',
          data: 'Каза жана маалыматтар',
        }
      : {
          appearance: 'Оформление и язык',
          prayer: 'Расчёт намазов',
          data: 'Каза и резервные копии',
        };

  return (
    <div className="space-y-6 pb-4">
      <header className="px-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{t.settings.subtitle}</p>
      </header>

      <div className="space-y-2">
        <p className={GROUP_LABEL}>{groupLabels.appearance}</p>
        <div className="ui-card divide-y divide-[var(--border-subtle)] overflow-hidden">
          <div className="p-4">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Globe className="h-4 w-4 text-[var(--accent)]" />
              <span>{t.settings.languageTitle}</span>
            </div>
            <div className="ui-well grid grid-cols-2 gap-1 p-1">
              {(['ky', 'ru'] as Lang[]).map((code) => {
                const active = settings.lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ lang: code })}
                    className={`${SEG_BASE} ${active ? SEG_ACTIVE : SEG_IDLE}`}
                  >
                    {code === 'ky' ? t.settings.kyLabel : t.settings.ruLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Moon className="h-4 w-4 text-[var(--accent)]" />
              <span>{t.settings.themeTitle}</span>
            </div>
            <div className="ui-well grid grid-cols-2 gap-1 p-1">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => {
                const active = (settings.theme ?? 'light') === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ theme: mode })}
                    className={`${SEG_BASE} ${active ? SEG_ACTIVE : SEG_IDLE}`}
                  >
                    {mode === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    <span>{mode === 'light' ? t.settings.themeLight : t.settings.themeDark}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Type className="h-4 w-4 text-[var(--accent)]" />
                <span>{t.settings.largeTextTitle}</span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {t.settings.largeTextDesc} ·{' '}
                {settings.largeText ? t.settings.largeTextLarge : t.settings.largeTextStandard}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.largeText}
              aria-label={t.settings.largeTextTitle}
              onClick={() => onUpdateSettings({ largeText: !settings.largeText })}
              className={`ui-press relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.largeText ? 'bg-[var(--accent)]' : 'bg-[var(--switch-off)]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  settings.largeText ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Bell className="h-4 w-4 text-[var(--accent)]" />
                  <span>{t.settings.notifyTitle}</span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.settings.notifyDesc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(settings.notifyBeforeEnd)}
                aria-label={t.settings.notifyTitle}
                onClick={handleToggleNotify}
                className={`ui-press relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  settings.notifyBeforeEnd ? 'bg-[var(--accent)]' : 'bg-[var(--switch-off)]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    settings.notifyBeforeEnd ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            {notifyDenied && (
              <p className="mt-2 rounded-lg bg-[var(--danger-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--danger-text)]">
                {t.settings.notifyDenied}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className={GROUP_LABEL}>{groupLabels.prayer}</p>
        <div className="ui-card divide-y divide-[var(--border-subtle)] overflow-hidden">
          <div className="p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <MapPin className="h-4 w-4 text-[var(--accent)]" />
                <span>{t.settings.cityTitle}</span>
              </div>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                <Clock className="h-3.5 w-3.5" />
                {selectedCityTime}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {KYRGYZ_CITIES.map((city) => {
                const active = settings.cityId === city.id;
                const cityTime = cityClocks[city.timeZone] ?? '';
                return (
                  <button
                    key={city.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ cityId: city.id as KyrgyzCityId })}
                    className={`ui-press flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    <span className="truncate">
                      {settings.lang === 'ky' ? city.nameKy : city.nameRu}
                    </span>
                    <span className="tabular-nums ml-1.5 shrink-0 text-[11px] font-normal opacity-65">
                      {cityTime}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="ui-well mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px] text-[var(--text-muted)]">
              <span>
                {settings.lang === 'ky' ? 'Жумалык жаңылоо' : 'Автообновление (7 дн.)'}:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">{lastSyncLabel}</strong>
              </span>
              {onSyncPrayersNow && (
                <button
                  type="button"
                  disabled={isSyncingPrayers}
                  onClick={onSyncPrayersNow}
                  className="ui-press inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent)] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${isSyncingPrayers ? 'animate-spin' : ''}`} />
                  <span>{settings.lang === 'ky' ? 'Жаңылоо' : 'Обновить'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-4">
            <div className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]">
              {t.settings.madhhabTitle}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {(['hanafi', 'standard'] as Madhhab[]).map((m) => {
                const active = settings.madhhab === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ madhhab: m })}
                    className={`ui-press flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    <span>
                      {m === 'hanafi' ? t.settings.madhhabHanafi : t.settings.madhhabStandard}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? 'bg-[var(--accent)]' : 'bg-[var(--switch-off)]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <MoonStar className="h-4 w-4 text-[var(--gold)]" />
              <span>{hijriTitle}</span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{hijriDesc}</p>
            <div className="ui-well mt-3 grid grid-cols-3 gap-1 p-1">
              {([-1, 0, 1] as const).map((val) => {
                const active = hijriOffset === val;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleChangeHijriOffset(val)}
                    className={`tabular-nums ${SEG_BASE} ${
                      active
                        ? 'bg-[var(--gold)] text-[var(--text-on-gold)] shadow-sm'
                        : SEG_IDLE
                    }`}
                  >
                    {val > 0 ? `+${val} ${dayUnit}` : val < 0 ? `${val} ${dayUnit}` : '0'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className={GROUP_LABEL}>{groupLabels.data}</p>
        <div className="ui-card divide-y divide-[var(--border-subtle)] overflow-hidden">
          <div className="p-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.settings.qazaTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.settings.qazaDesc}</p>

            <div className="ui-well mt-3 flex items-center justify-between gap-3 p-3.5">
              <div className="space-y-1 text-xs">
                <p className="text-[var(--text-secondary)]">
                  {t.settings.qazaFromLogs}:{' '}
                  <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {qazaStats.fromLogs}
                  </strong>
                </p>
                <p className="text-[var(--text-secondary)]">
                  {t.settings.qazaManual}:{' '}
                  <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {qazaStats.manualOffset}
                  </strong>
                </p>
                <p className="tabular-nums pt-0.5 text-sm font-bold text-[var(--gold)]">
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
                  className="ui-press flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Qaza +1"
                  onClick={() => onUpdateSettings({ manualQazaOffset: qazaStats.manualOffset + 1 })}
                  className="ui-press flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--gold)] text-[var(--text-on-gold)] shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.settings.backupTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.settings.backupDesc}</p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="ui-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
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
                className="ui-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-accent)]"
              >
                <Upload className="h-4 w-4" />
                <span>{t.settings.importBtn}</span>
              </button>
            </div>

            {importStatus && (
              <p
                className={`mt-2.5 rounded-lg px-3 py-1.5 text-center text-xs font-medium ${
                  importStatus.ok
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                }`}
              >
                {importStatus.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
