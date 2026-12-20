import type { Lang, PrayerKey } from '../types';

export interface Translations {
  appName: string;
  demoMode: string;
  signOut: string;
  loading: string;
  nav: {
    today: string;
    progress: string;
    family: string;
    settings: string;
  };
  today: {
    yesterday: string;
    today: string;
    dayProgress: string;
    of: string;
    prayerTitle: string;
    fard: string;
    wajib: string;
    sunna: string;
    nowBadge: string;
    sunnaUntilZuhr: string;
    sunrise: string;
    qazaBadge: string;
    statusWaitingBtn: string;
    statusFutureLine: (timeStr: string) => string;
    statusPastFardLine: string;
    statusPastSunnaLine: string;
    statusFajrSunnaWindowLine: string;
    nextPrayerLabel: (name: string, time: string) => string;
    dailyReminderTitle: string;
    habitsTitle: string;
    addHabit: string;
    addHabitPlaceholder: string;
    cancel: string;
    add: string;
    noExtraHabits: string;
    pinnedNote: string;
    qazaModalTitle: (prayerName: string) => string;
    qazaOntimeBtn: string;
    qazaLateBtn: string;
    qazaCancelBtn: string;
    lockedFutureToast: string;
    lockedSunnaToast: string;
    uncheckedFardToast: (prayerName: string) => string;
    uncheckedSunnaToast: (prayerName: string) => string;
    undo: string;
    inTime: (h: number, m: number) => string;
    endsInTime: (h: number, m: number) => string;
    qazaSummaryLabel: string;
    makruhBannerTitle: string;
    makruhSunrise: string;
    makruhZenith: string;
    makruhSunset: string;
    switchMemberHint: string;
    payQazaTitle: string;
    payQazaDesc: string;
    payQazaBtn: string;
    qazaPaidToast: (prayerName: string) => string;
    tasbihBtn: string;
    tasbihTitle: string;
    tasbihReset: string;
    tasbihDoneMsg: string;
  };
  progress: {
    title: string;
    privateBadge: string;
    subtitle: string;
    currentStreak: string;
    phoneFreeTitle: string;
    streakDays: (n: number) => string;
    last30Days: string;
    weekTitle: string;
    monthTitle: string;
    prayers: string;
    habits: string;
  };
  family: {
    title: string;
    subtitle: string;
    week: string;
    month: string;
    leaderboardTitle: string;
    pointsHint: string;
    you: string;
    streakShort: (n: number) => string;
    pointsLabel: string;
    emptyLeaderboard: string;
    adminTitle: string;
    inviteLabel: string;
    inviteFallback: string;
    copy: string;
    copied: string;
    membersCount: (n: number) => string;
    adminRole: string;
    memberRole: string;
    deleteMember: string;
    familyGoalTitle: string;
    familyGoalDesc: (done: number, target: number) => string;
    nudgeBtn: string;
    nudgedDone: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    kyLabel: string;
    ruLabel: string;
    themeTitle: string;
    themeLight: string;
    themeDark: string;
    largeTextTitle: string;
    largeTextDesc: string;
    largeTextStandard: string;
    largeTextLarge: string;
    cityTitle: string;
    detectGeo: string;
    detectingGeo: string;
    geoActive: string;
    geoError: string;
    madhhabTitle: string;
    madhhabHanafi: string;
    madhhabStandard: string;
    qazaTitle: string;
    qazaDesc: string;
    qazaFromLogs: string;
    qazaManual: string;
    qazaTotal: string;
    notifyTitle: string;
    notifyDesc: string;
    notifyGranted: string;
    notifyDenied: string;
    backupTitle: string;
    backupDesc: string;
    exportBtn: string;
    importBtn: string;
    importSuccess: string;
    importError: string;
  };
  prayers: Record<PrayerKey, { name: string; secondary?: string }>;
}

const KY: Translations = {
  appName: 'Үй-бүлөлүк Трекер',
  demoMode: 'Үй-бүлө режими',
  signOut: 'Чыгуу',
  loading: 'Жүктөлүүдө...',
  nav: {
    today: 'Бүгүн',
    progress: 'Прогресс',
    family: 'Үй-бүлө',
    settings: 'Жөндөөлөр',
  },
  today: {
    yesterday: 'Кечээ',
    today: 'Бүгүн',
    dayProgress: 'Күндүн жүрүшү',
    of: '/',
    prayerTitle: 'Намаз',
    fard: 'Парз',
    wajib: 'Важиб',
    sunna: 'Сүннөт',
    nowBadge: 'Азыр',
    sunnaUntilZuhr: 'Бешимге чейин сүннөт',
    sunrise: 'Күн',
    qazaBadge: 'КАЗА',
    statusWaitingBtn: 'Күтүүдө',
    statusFutureLine: (timeStr) => `Убактысы келе элек · ${timeStr}`,
    statusPastFardLine: 'Убактысы өттү (бассаңыз: Убагында / Каза)',
    statusPastSunnaLine: 'Сүннөт убактысы өттү',
    statusFajrSunnaWindowLine: 'Бешимге чейин сүннөт окуса болот',
    nextPrayerLabel: (name, time) => `Кийинки: ${name} ${time}`,
    dailyReminderTitle: 'Күндүн эскертмеси',
    habitsTitle: 'Адаттар',
    addHabit: 'Кошуу',
    addHabitPlaceholder: 'Жаңы адаттын аталышы...',
    cancel: 'Жокко чыгаруу',
    add: 'Кошуу',
    noExtraHabits: 'Кошумча адаттар азырынча жок',
    pinnedNote: 'Эртең мененки ритуалдан кийин белгиленет',
    qazaModalTitle: (prayerName) => `${prayerName} намазы кантип окулду?`,
    qazaOntimeBtn: 'Убагында (белгилегенди унутупмун)',
    qazaLateBtn: 'Каза кылдым (кийин окудум)',
    qazaCancelBtn: 'Жабуу',
    lockedFutureToast: 'Бул намаздын убактысы келе элек',
    lockedSunnaToast: 'Убактысы өткөн сүннөт белгиленбейт',
    uncheckedFardToast: (prayerName) => `Белги алынды: ${prayerName}`,
    uncheckedSunnaToast: (prayerName) => `Сүннөт алынды: ${prayerName}`,
    undo: 'Кайтаруу',
    inTime: (h, m) =>
      h > 0 && m > 0 ? `${h} с ${m} м кийин` : h > 0 ? `${h} с кийин` : `${m} м кийин`,
    endsInTime: (h, m) =>
      h > 0 && m > 0 ? `Аягына ${h} с ${m} м калды` : h > 0 ? `Аягына ${h} с калды` : `Аягына ${m} м калды`,
    qazaSummaryLabel: 'Каза намаздар',
    makruhBannerTitle: 'Макрух убакыт — азыр намаз окулбайт',
    makruhSunrise: 'Күн чыккандан кийинки 20 мүнөт',
    makruhZenith: 'Бешимге 10 мүнөт калганда (чак түш)',
    makruhSunset: 'Күн батар алдындагы 20 мүнөт (бүгүнкү Асрдан башка)',
    switchMemberHint: 'Кимдин атынан белгилөө',
    payQazaTitle: 'Каза намазды өтөө (карызды азайтуу)',
    payQazaDesc: 'Өтөлгөн намазды бассаңыз, жалпы каза саны 1ге азаят:',
    payQazaBtn: 'Өтөдүм (-1)',
    qazaPaidToast: (prayerName) => `Каза өтөлдү: ${prayerName} (-1)`,
    tasbihBtn: 'Тасбих (33×3)',
    tasbihTitle: 'Намаздан кийинки зикир (Тасбих)',
    tasbihReset: 'Кайра баштоо',
    tasbihDoneMsg: 'МашаАллах! 33×3 толук айтылды',
  },
  progress: {
    title: 'Жеке прогресс',
    privateBadge: 'Купуя',
    subtitle: 'Намаз статистикасын сиз гана көрөсүз',
    currentStreak: 'Учурдагы серия',
    phoneFreeTitle: 'Ойгонгондон кийин 20+ мүнөт телефонсуз',
    streakDays: (n) => `${n} күн катары менен`,
    last30Days: 'Акыркы 30 күн',
    weekTitle: '7 күн',
    monthTitle: '30 күн',
    prayers: 'Намаз',
    habits: 'Адаттар',
  },
  family: {
    title: 'Үй-бүлө',
    subtitle: 'Бири-бирибизди жакшылыкка колдойбуз',
    week: 'Апта',
    month: 'Ай',
    leaderboardTitle: 'Адаттар рейтинги',
    pointsHint: '+20 эртең мененки · +10 башка',
    you: '(Сиз)',
    streakShort: (n) => `Телефонсуз: ${n} күн`,
    pointsLabel: 'упай',
    emptyLeaderboard: 'Тандалган мезгилде белгиленген адаттар жок',
    adminTitle: 'Үй-бүлө башчысынын панели',
    inviteLabel: 'Үй-бүлөлүк чакыруу коду',
    inviteFallback: 'PostgreSQL ичинде орнотулат',
    copy: 'Көчүрүү',
    copied: 'Көчүрүлдү',
    membersCount: (n) => `Үй-бүлө мүчөлөрү (${n})`,
    adminRole: 'Үй-бүлө башчысы (admin)',
    memberRole: 'Мүчө',
    deleteMember: 'Өчүрүү',
    familyGoalTitle: 'Апталык үй-бүлөлүк максат',
    familyGoalDesc: (done, target) => `Жалпы аткарылган амалдар: ${done} / ${target}`,
    nudgeBtn: 'Эскертүү',
    nudgedDone: 'Эскертилди',
  },
  settings: {
    title: 'Жөндөөлөр',
    subtitle: 'Тил, тема, шрифт, шаар жана эскертүүлөр',
    languageTitle: 'Тил / Язык',
    kyLabel: 'Кыргызча',
    ruLabel: 'Русский',
    themeTitle: 'Көрүнүш (Тема)',
    themeLight: 'Күндүзгү (Жарык)',
    themeDark: 'Түнкү (Караңгы)',
    largeTextTitle: 'Чоң шрифт (улуулар үчүн)',
    largeTextDesc: 'Баскычтарды жана текстти 120% чоңойтот',
    largeTextStandard: 'Стандарт (100%)',
    largeTextLarge: 'Чоң (120%)',
    cityTitle: 'Шаар',
    detectGeo: 'Геолокация боюнча аныктоо',
    detectingGeo: 'Аныкталууда...',
    geoActive: 'Учурдагы координаттар',
    geoError: 'Геолокация жеткиликсиз',
    madhhabTitle: 'Эсептөө ыкмасы (Мазхаб)',
    madhhabHanafi: 'Ханафи (Аср 2 көлөкө + Витр важиб)',
    madhhabStandard: 'Стандарт (Аср 1 көлөкө)',
    qazaTitle: 'Каза намаздар эсеби',
    qazaDesc: 'Каза деп белгиленгендер жана эски карыздар',
    qazaFromLogs: 'Жазуулардан',
    qazaManual: 'Кошумча карыз',
    qazaTotal: 'Жалпы каза',
    notifyTitle: 'Убакыт бүтөрүнө 15 мүнөт калганда эскертүү',
    notifyDesc: 'Намаз каза болуп калбашы үчүн телефонго билдирүү келет',
    notifyGranted: 'Күйүк',
    notifyDenied: 'Браузерде уруксат берилген эмес',
    backupTitle: 'Үй-бүлө маалыматын сактоо',
    backupDesc: 'Телефон алмаштырганда тарыхты сактап калуу үчүн',
    exportBtn: 'Маалыматты сактоо (Экспорт)',
    importBtn: 'Жүктөө (Импорт)',
    importSuccess: 'Маалымат ийгиликтүү жүктөлдү',
    importError: 'Файл форматы туура эмес',
  },
  prayers: {
    fajr: { name: 'Багымдат', secondary: 'Фаджр' },
    zuhr: { name: 'Бешим', secondary: 'Зухр' },
    asr: { name: 'Аср' },
    maghrib: { name: 'Шам', secondary: 'Магриб' },
    isha: { name: 'Куптан', secondary: 'Иша' },
    witr: { name: 'Витр', secondary: 'Важиб' },
  },
};

const RU: Translations = {
  appName: 'Семейный Трекер',
  demoMode: 'Семейный режим',
  signOut: 'Выйти',
  loading: 'Загрузка...',
  nav: {
    today: 'Сегодня',
    progress: 'Прогресс',
    family: 'Семья',
    settings: 'Настройки',
  },
  today: {
    yesterday: 'Вчера',
    today: 'Сегодня',
    dayProgress: 'Прогресс дня',
    of: 'из',
    prayerTitle: 'Намаз',
    fard: 'Фард',
    wajib: 'Ваджиб',
    sunna: 'Сунна',
    nowBadge: 'Сейчас',
    sunnaUntilZuhr: 'Сунна до Бешима',
    sunrise: 'Восход',
    qazaBadge: 'КАЗА',
    statusWaitingBtn: 'Ожидается',
    statusFutureLine: (timeStr) => `Время ещё не наступило · ${timeStr}`,
    statusPastFardLine: 'Время вышло (нажмите: Вовремя / Каза)',
    statusPastSunnaLine: 'Время сунны прошло',
    statusFajrSunnaWindowLine: 'Сунну можно восполнить до Бешима',
    nextPrayerLabel: (name, time) => `Следующий: ${name} ${time}`,
    dailyReminderTitle: 'Напоминание дня',
    habitsTitle: 'Привычки',
    addHabit: 'Добавить',
    addHabitPlaceholder: 'Название новой привычки...',
    cancel: 'Отмена',
    add: 'Добавить',
    noExtraHabits: 'Пока нет дополнительных привычек',
    pinnedNote: 'Отмечается после утреннего ритуала',
    qazaModalTitle: (prayerName) => `Как совершён намаз ${prayerName}?`,
    qazaOntimeBtn: 'Вовремя (забыл отметить)',
    qazaLateBtn: 'Каза (восполнил позже)',
    qazaCancelBtn: 'Отмена',
    lockedFutureToast: 'Время этого намаза ещё не наступило',
    lockedSunnaToast: 'Сунна после выхода времени недоступна',
    uncheckedFardToast: (prayerName) => `Отметка снята: ${prayerName}`,
    uncheckedSunnaToast: (prayerName) => `Сунна снята: ${prayerName}`,
    undo: 'Отменить',
    inTime: (h, m) =>
      h > 0 && m > 0 ? `через ${h} ч ${m} м` : h > 0 ? `через ${h} ч` : `через ${m} м`,
    endsInTime: (h, m) =>
      h > 0 && m > 0 ? `До конца ${h} ч ${m} м` : h > 0 ? `До конца ${h} ч` : `До конца ${m} м`,
    qazaSummaryLabel: 'Каза намазы',
    makruhBannerTitle: 'Макрух-время — сейчас намаз не читается',
    makruhSunrise: '20 минут после восхода солнца',
    makruhZenith: '10 минут до зенита (перед Бешимом)',
    makruhSunset: '20 минут перед закатом (кроме фарда сегодняшнего Асра)',
    switchMemberHint: 'Член семьи',
    payQazaTitle: 'Восполнение долга (Каза)',
    payQazaDesc: 'Нажмите на намаз, который восполнили сегодня, чтобы уменьшить долг:',
    payQazaBtn: 'Восполнил (-1)',
    qazaPaidToast: (prayerName) => `Восполнено Каза: ${prayerName} (-1)`,
    tasbihBtn: 'Тасбих (33×3)',
    tasbihTitle: 'Зикр после намаза (Тасбих)',
    tasbihReset: 'Сбросить',
    tasbihDoneMsg: 'МашаАллах! 33×3 завершено',
  },
  progress: {
    title: 'Личный прогресс',
    privateBadge: 'Приватно',
    subtitle: 'Статистику намазов видите только вы',
    currentStreak: 'Текущая серия',
    phoneFreeTitle: '20+ минут без телефона',
    streakDays: (n) => {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return `${n} день подряд`;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} дня подряд`;
      return `${n} дней подряд`;
    },
    last30Days: 'Последние 30 дней',
    weekTitle: 'За 7 дней',
    monthTitle: 'За 30 дней',
    prayers: 'Намазы',
    habits: 'Привычки',
  },
  family: {
    title: 'Семья',
    subtitle: 'Поддерживаем друг друга в благих делах',
    week: 'Неделя',
    month: 'Месяц',
    leaderboardTitle: 'Рейтинг привычек',
    pointsHint: '+20 утренний · +10 др.',
    you: '(Вы)',
    streakShort: (n) => `Без телефона: ${n} дн.`,
    pointsLabel: 'баллов',
    emptyLeaderboard: 'Пока нет отмеченных привычек за период',
    adminTitle: 'Панель главы семьи',
    inviteLabel: 'Семейный инвайт-код для входа',
    inviteFallback: 'Задаётся в PostgreSQL',
    copy: 'Копировать',
    copied: 'Скопировано',
    membersCount: (n) => `Участники семьи (${n})`,
    adminRole: 'Глава семьи (admin)',
    memberRole: 'Участник',
    deleteMember: 'Удалить',
    familyGoalTitle: 'Общая цель семьи на неделю',
    familyGoalDesc: (done, target) => `Выполнено действий всей семьёй: ${done} из ${target}`,
    nudgeBtn: 'Напомнить',
    nudgedDone: 'Отправлено',
  },
  settings: {
    title: 'Настройки',
    subtitle: 'Язык, тема, крупный шрифт, город и уведомления',
    languageTitle: 'Тил / Язык',
    kyLabel: 'Кыргызча',
    ruLabel: 'Русский',
    themeTitle: 'Тема оформления',
    themeLight: 'Светлая',
    themeDark: 'Тёмная (ночная)',
    largeTextTitle: 'Крупный текст (для старших)',
    largeTextDesc: 'Увеличивает масштаб текста и кнопок до 120%',
    largeTextStandard: 'Обычный (100%)',
    largeTextLarge: 'Крупный (120%)',
    cityTitle: 'Город',
    detectGeo: 'Определить по геолокации',
    detectingGeo: 'Определение...',
    geoActive: 'Текущие координаты',
    geoError: 'Геолокация недоступна',
    madhhabTitle: 'Метод расчёта (Мазхаб)',
    madhhabHanafi: 'Ханафи (Аср по 2 теням + Витр ваджиб)',
    madhhabStandard: 'Стандарт (Аср по 1 тени)',
    qazaTitle: 'Счётчик долгов (Каза)',
    qazaDesc: 'Отмеченные как Каза + ручной учёт старых долгов',
    qazaFromLogs: 'Из отметок',
    qazaManual: 'Старые долги',
    qazaTotal: 'Всего Каза',
    notifyTitle: 'Напоминать за 15 мин до конца намаза',
    notifyDesc: 'Мягкое уведомление в браузере, чтобы не пропустить время',
    notifyGranted: 'Включено',
    notifyDenied: 'Разрешите уведомления в браузере',
    backupTitle: 'Резервная копия данных',
    backupDesc: 'Чтобы не потерять историю при смене телефона',
    exportBtn: 'Сохранить данные (Экспорт)',
    importBtn: 'Загрузить (Импорт)',
    importSuccess: 'Данные успешно загружены',
    importError: 'Неверный формат файла',
  },
  prayers: {
    fajr: { name: 'Багымдат', secondary: 'Фаджр' },
    zuhr: { name: 'Бешим', secondary: 'Зухр' },
    asr: { name: 'Аср' },
    maghrib: { name: 'Шам', secondary: 'Магриб' },
    isha: { name: 'Куптан', secondary: 'Иша' },
    witr: { name: 'Витр', secondary: 'Важиб' },
  },
};

export function getT(lang: Lang): Translations {
  return lang === 'ru' ? RU : KY;
}
