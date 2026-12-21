import type { Lang } from '../types';

const HIJRI_OFFSET_KEY = 'family_tracker_hijri_offset';

export function getHijriOffset(): -1 | 0 | 1 {
  try {
    const raw = Number(window.localStorage.getItem(HIJRI_OFFSET_KEY));
    if (raw === -1 || raw === 1) return raw;
    return 0;
  } catch {
    return 0;
  }
}

export function setHijriOffset(offset: -1 | 0 | 1): void {
  try {
    window.localStorage.setItem(HIJRI_OFFSET_KEY, String(offset));
  } catch {
    // ignore storage limits / private mode
  }
}

export function IslamicPageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Симметричное мягкое свечение без GPU-затратного blur */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 45% at 50% 0%, rgba(27,101,77,0.085) 0%, transparent 72%), radial-gradient(ellipse 50% 42% at 0% 100%, rgba(197,155,39,0.07) 0%, transparent 70%), radial-gradient(ellipse 50% 42% at 100% 100%, rgba(197,155,39,0.07) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 45% at 50% 0%, rgba(16,185,129,0.12) 0%, transparent 72%), radial-gradient(ellipse 50% 42% at 0% 100%, rgba(217,155,38,0.065) 0%, transparent 70%), radial-gradient(ellipse 50% 42% at 100% 100%, rgba(217,155,38,0.065) 0%, transparent 70%)',
        }}
      />

      {/* Бесшовный орнамент 4.8.8 (Khatam, 144×144), выровненный по центральной оси */}
      <svg
        className="h-full w-full text-[var(--accent)] opacity-[0.085] dark:opacity-[0.11]"
        style={{
          WebkitMaskImage:
            'radial-gradient(ellipse 82% 84% at 50% 48%, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.74) 56%, rgba(0,0,0,1) 100%)',
          maskImage:
            'radial-gradient(ellipse 82% 84% at 50% 48%, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.74) 56%, rgba(0,0,0,1) 100%)',
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="islamic-khatam-grid"
            x="50%"
            y="0"
            width="144"
            height="144"
            patternUnits="userSpaceOnUse"
          >
            {/* Тёплая золотистая заливка угловых 4-лучевых звёзд */}
            <g fill="#c59b27" fillOpacity="0.3">
              <path d="M 0 0 L 12.353 0 L 21.088 21.088 L 0 12.353 Z" />
              <path d="M 144 0 L 131.647 0 L 122.912 21.088 L 144 12.353 Z" />
              <path d="M 144 144 L 131.647 144 L 122.912 122.912 L 144 131.647 Z" />
              <path d="M 0 144 L 12.353 144 L 21.088 122.912 L 0 131.647 Z" />
            </g>

            {/* Центральная 8-лучевая звезда Khatam */}
            <polygon
              points="72,0 86.912,36 122.912,21.088 108,57.088 144,72 108,86.912 122.912,122.912 86.912,108 72,144 57.088,108 21.088,122.912 36,86.912 0,72 36,57.088 21.088,21.088 57.088,36"
              fill="currentColor"
              fillOpacity="0.14"
              stroke="currentColor"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />

            {/* Внутренняя малая звезда */}
            <polygon
              points="72,43.2 77.965,57.6 92.365,51.635 86.4,66.035 100.8,72 86.4,77.965 92.365,92.365 77.965,86.4 72,100.8 66.035,86.4 51.635,92.365 57.6,77.965 43.2,72 57.6,66.035 51.635,51.635 66.035,57.6"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.65"
              strokeOpacity="0.72"
              strokeLinejoin="round"
            />

            {/* Непрерывные диагональные рёбра угловых звёзд */}
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 12.353 0 L 21.088 21.088 L 0 12.353" />
              <path d="M 131.647 0 L 122.912 21.088 L 144 12.353" />
              <path d="M 131.647 144 L 122.912 122.912 L 144 131.647" />
              <path d="M 12.353 144 L 21.088 122.912 L 0 131.647" />
            </g>

            {/* Деликатные золотые точки в центрах звёзд */}
            <g fill="#c59b27" fillOpacity="0.75">
              <circle cx="72" cy="72" r="2.1" />
              <circle cx="0" cy="0" r="2.2" />
              <circle cx="144" cy="0" r="2.2" />
              <circle cx="144" cy="144" r="2.2" />
              <circle cx="0" cy="144" r="2.2" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#islamic-khatam-grid)" />
      </svg>
    </div>
  );
}

export function MosqueLineArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M204 14a10.5 10.5 0 1 0 9 16.2 8.5 8.5 0 1 1-9-16.2z"
        fill="currentColor"
        opacity="0.45"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle cx="212" cy="18" r="1.8" fill="currentColor" />
      <path
        d="M44 94V34l5.5-10 5.5 10v60M40 44h19M41 64h17"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M224 94V38l5-9 5 9v56M220 48h18M221 66h16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M84 94V66c0-24 22-40 50-40s50 16 50 40v28"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M134 14v12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="134" cy="12" r="2.2" fill="currentColor" />
      <path
        d="M59 94V74c0-11 10-19 23-19M186 55c13 0 23 8 23 19v20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M115 94V75c0-10 8.5-17 19-17s19 7 19 17v19"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const HIJRI_MONTHS_KY = [
  'Мухаррам',
  'Сафар',
  'Рабиул-аввал',
  'Рабиул-ахир',
  'Жумадил-аввал',
  'Жумадил-ахир',
  'Ражаб',
  'Шаабан',
  'Рамазан',
  'Шаввал',
  'Зулкаада',
  'Зулхижжа',
];

let hijriEnFmt: Intl.DateTimeFormat | null | false = null;
let hijriRuFmt: Intl.DateTimeFormat | null | false = null;
const hijriDateCache = new Map<string, string>();

function getHijriFormatter(lang: 'en' | 'ru'): Intl.DateTimeFormat | null {
  if (lang === 'en') {
    if (hijriEnFmt === false) return null;
    if (!hijriEnFmt) {
      try {
        hijriEnFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
          day: 'numeric',
          month: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        });
      } catch {
        hijriEnFmt = false;
        return null;
      }
    }
    return hijriEnFmt;
  }

  if (hijriRuFmt === false) return null;
  if (!hijriRuFmt) {
    try {
      hijriRuFmt = new Intl.DateTimeFormat('ru-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
    } catch {
      hijriRuFmt = false;
      return null;
    }
  }
  return hijriRuFmt;
}

export function formatHijriDate(dateStr: string, lang: Lang, offsetDays = 0): string {
  const cacheKey = `${dateStr}|${lang}|${offsetDays}`;
  const cached = hijriDateCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let result = '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return '';
    const utcDate = new Date(Date.UTC(y, m - 1, d + offsetDays, 12, 0, 0));
    const enFmt = getHijriFormatter('en');
    if (!enFmt) {
      hijriDateCache.set(cacheKey, '');
      return '';
    }

    const parts = enFmt.formatToParts(utcDate);
    let yearRaw = '';
    let dayRaw = '';
    let monthRaw = '';
    for (const p of parts) {
      if (p.type === 'year') yearRaw = p.value;
      else if (p.type === 'day') dayRaw = p.value;
      else if (p.type === 'month') monthRaw = p.value;
    }

    const yearNum = Number(yearRaw.replace(/\D/g, ''));
    // Защита от fallback на григорианский календарь в старых WebView
    if (!yearNum || yearNum > 1700) {
      hijriDateCache.set(cacheKey, '');
      return '';
    }

    if (lang === 'ky') {
      const dayNum = Number(dayRaw.replace(/\D/g, ''));
      const monthIdx = Number(monthRaw.replace(/\D/g, '')) - 1;
      const monthName = Number.isInteger(monthIdx) ? (HIJRI_MONTHS_KY[monthIdx] ?? '') : '';
      result = dayNum && monthName ? `${dayNum} ${monthName} ${yearNum} х.ж.` : '';
    } else {
      const ruFmt = getHijriFormatter('ru');
      if (ruFmt) {
        const formatted = ruFmt.format(utcDate);
        result = /\b(19|20|21)\d{2}\b/.test(formatted) ? '' : formatted;
      }
    }
  } catch {
    result = '';
  }

  if (hijriDateCache.size > 64) hijriDateCache.clear();
  hijriDateCache.set(cacheKey, result);
  return result;
}

interface DailyReminder {
  ky: string;
  ru: string;
  sourceKy: string;
  sourceRu: string;
}

const DAILY_REMINDERS: DailyReminder[] = [
  {
    ky: '«Чындыгында, намаз момундарга белгиленген убакыттарда парз кылынды».',
    ru: '«Воистину, намаз предписан верующим в определённое время».',
    sourceKy: 'Куран, Ниса сүрөсү, 103-аят',
    sourceRu: 'Коран, сура Ан-Ниса, аят 103',
  },
  {
    ky: '«Аллахка эң сүйүктүү амал — аз болсо да туруктуу аткарылганы».',
    ru: '«Самое любимое дело для Аллаха — то, которое совершается постоянно, даже если оно мало».',
    sourceKy: 'Сахих аль-Бухари, Муслим',
    sourceRu: 'Сахих аль-Бухари, Муслим',
  },
  {
    ky: '«Эки салкын намазды (Багымдат жана Асрды) окуган адам Бейишке кирет».',
    ru: '«Кто совершает два прохладных намаза (Фаджр и Аср), тот войдёт в Рай».',
    sourceKy: 'Сахих аль-Бухари',
    sourceRu: 'Сахих аль-Бухари',
  },
  {
    ky: '«Сабырдуулук жана намаз менен жардам сурагыла».',
    ru: '«Обратитесь за помощью к терпению и намазу».',
    sourceKy: 'Куран, Бакара сүрөсү, 45-аят',
    sourceRu: 'Коран, сура Аль-Бакара, аят 45',
  },
  {
    ky: '«Силердин эң жакшыңар — үй-бүлөсүнө эң жакшы мамиле кылганыңар».',
    ru: '«Лучший из вас тот, кто лучше всех относится к своей семье».',
    sourceKy: 'Тирмизи',
    sourceRu: 'Ат-Тирмизи',
  },
  {
    ky: '«Ким намаздарын сактаса, ал Кыямат күнү ага нур, далил жана кутулуу болот».',
    ru: '«Для того, кто оберегает свои намазы, они станут светом, доказательством и спасением в День Суда».',
    sourceKy: 'Ахмад',
    sourceRu: 'Ахмад',
  },
  {
    ky: '«Аллахты эстөө менен жүрөктөр тынчтык табат».',
    ru: '«Разве не поминанием Аллаха утешаются сердца?»',
    sourceKy: 'Куран, Раад сүрөсү, 28-аят',
    sourceRu: 'Коран, сура Ар-Рад, аят 28',
  },
];

export function getDailyReminder(dateStr: string): DailyReminder {
  const [y, m, d] = dateStr.split('-').map(Number);
  const seed = Math.abs(y * 372 + m * 31 + d);
  return DAILY_REMINDERS[seed % DAILY_REMINDERS.length];
}
