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
      <svg
        className="h-full w-full text-[var(--accent)] opacity-[0.1] dark:opacity-[0.13]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="islamic-girih-rich"
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              transform="rotate(45 48 48)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <rect
              x="31"
              y="31"
              width="34"
              height="34"
              fill="none"
              stroke="#C59B27"
              strokeWidth="0.9"
              opacity="0.85"
            />
            <rect
              x="31"
              y="31"
              width="34"
              height="34"
              transform="rotate(45 48 48)"
              fill="none"
              stroke="#C59B27"
              strokeWidth="0.9"
              opacity="0.85"
            />
            <circle
              cx="48"
              cy="48"
              r="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <circle cx="48" cy="48" r="2.2" fill="#C59B27" />
            <path
              d="M0 48h14M82 48h14M48 0v14M48 82v14"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M0 0l16 16M96 0L80 16M0 96l16-16M96 96L80 80"
              stroke="#C59B27"
              strokeWidth="0.9"
              opacity="0.7"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#islamic-girih-rich)" />
      </svg>

      <MandalaRosette className="absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 text-[#1E6B52] opacity-[0.16] dark:text-[#F59E0B] dark:opacity-[0.14]" />
      <MandalaRosette className="hidden lg:block absolute top-1/3 -left-24 h-80 w-80 text-[#C59B27] opacity-[0.15] dark:text-[#10B981] dark:opacity-[0.14]" />
      <MandalaRosette className="hidden lg:block absolute top-1/2 -right-24 h-80 w-80 text-[#1E6B52] opacity-[0.15] dark:text-[#F59E0B] dark:opacity-[0.14]" />
    </div>
  );
}

export function MandalaRosette({ className = '' }: { className?: string }) {
  const angles = [0, 30, 60, 90, 120, 150];
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="1.3" strokeDasharray="4 4" />
      <circle cx="100" cy="100" r="82" stroke="currentColor" strokeWidth="1.5" />
      {angles.map((deg) => (
        <rect
          key={deg}
          x="44"
          y="44"
          width="112"
          height="112"
          rx="4"
          transform={`rotate(${deg} 100 100)`}
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ))}
      <circle cx="100" cy="100" r="34" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="14" stroke="currentColor" strokeWidth="1.3" />
    </svg>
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
