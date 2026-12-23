// Two languages, one text. Every learner-facing string in content is a Bi: the
// Russian and the English version side by side. Russian is the primary language
// of the course; English is written as a first-class text, not a gloss.
// Commands, terminal output and documentation pages stay English in both
// languages, as on real servers.

export type Lang = 'ru' | 'en';
/** The languages of the site, the first one the default. Each is a section of its own under /<lang>/ (core/router.ts). */
export const LANGS: readonly Lang[] = ['ru', 'en'];

/** Each language's name in itself, for the language switch in Settings. */
export const LANG_NAMES: Record<Lang, string> = { ru: 'Русский', en: 'English' };

/** og:locale of each language. */
export const OG_LOCALES: Record<Lang, string> = { ru: 'ru_RU', en: 'en_US' };

/** A bilingual string. Both halves are required; the linter fails on an empty one. */
export interface Bi {
  ru: string;
  en: string;
}

const KEY = 'dt.lang';
let current: Lang = 'ru';
const listeners = new Set<(l: Lang) => void>();

export function isLang(s: unknown): s is Lang {
  return typeof s === 'string' && (LANGS as readonly string[]).includes(s);
}

/** The cookie that tells the server the stored choice, so '/' opens the reader's language (deploy/nginx.conf). */
export const LANG_COOKIE = 'dt_lang';

/** Stores the choice in localStorage and in the cookie the server reads. */
export function storeLang(l: Lang): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private mode: the choice lives for this tab only */
  }
  try {
    if (typeof document !== 'undefined') document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    /* cookies off */
  }
}

/** The choice stored in this browser, if any. */
export function storedLang(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

export function lang(): Lang {
  return current;
}

/** Switch language, persist the choice and notify subscribers (the app re-renders). */
export function setLang(l: Lang): void {
  if (l === current) return;
  current = l;
  storeLang(l);
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  for (const fn of listeners) fn(l);
}

export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Stored choice first, then the browser languages: the first language of the
 * site the browser names, unless it also names Russian anywhere; Russian
 * otherwise. deploy/nginx.conf repeats the rule for the Accept-Language header.
 */
export function detectLang(stored?: string | null, browser?: readonly string[]): Lang {
  if (isLang(stored)) return stored;
  const list = browser ?? [];
  if (list.some((b) => /^ru\b/i.test(b))) return 'ru';
  for (const b of list) {
    const l = LANGS.find((x) => x !== 'ru' && new RegExp(`^${x}\\b`, 'i').test(b));
    if (l) return l;
  }
  return 'ru';
}

/** The language a shared link asks for: `?lang=en` or `?lang=ru` in the query string. */
export function langFromQuery(search: string): Lang | null {
  const v = new URLSearchParams(search).get('lang');
  return isLang(v) ? v : null;
}

/** The query string with `lang` removed, so the header switch is not overridden on reload. */
export function searchWithoutLang(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('lang');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

/**
 * The language of the page: the address's prefix when it has one (the URL
 * decides, and the choice is stored), else the `?lang=` of an old link, the
 * stored choice and the browser languages.
 */
export function initLang(fromPath: Lang | null = null): Lang {
  if (fromPath) {
    current = fromPath;
    storeLang(fromPath);
    if (typeof document !== 'undefined') document.documentElement.lang = current;
    return current;
  }
  let stored: string | null = null;
  const asked = typeof location !== 'undefined' ? langFromQuery(location.search) : null;
  try {
    if (asked) localStorage.setItem(KEY, asked);
    stored = localStorage.getItem(KEY);
  } catch {
    /* ignore */
  }
  if (asked) {
    stored = asked;
    try {
      history.replaceState(history.state, '', location.pathname + searchWithoutLang(location.search) + location.hash);
    } catch {
      /* ignore */
    }
  }
  const nav = typeof navigator !== 'undefined' ? navigator.languages : [];
  current = detectLang(stored, nav);
  if (typeof document !== 'undefined') document.documentElement.lang = current;
  return current;
}

/**
 * A target-language string of a language course: an example, a dialogue line,
 * an exercise or an answer. It is the material being learnt, so the interface
 * switch never translates it and it has no Russian half (the linter checks
 * only that the text is there). `ipa` and `audio` (a clip id of the course's
 * audio manifest) are optional.
 */
export interface En {
  target: string;
  ipa?: string;
  audio?: string;
}

export function isEn(v: unknown): v is En {
  return typeof v === 'object' && v !== null && typeof (v as En).target === 'string' && !('ru' in v);
}

/** Shorthand for a target-language string: en('I was walking home when it started to rain.'). */
export function en(target: string, extra: Omit<En, 'target'> = {}): En {
  return { target, ...extra };
}

/** Pick the current language from a Bi. Plain strings pass through (commands, identifiers), and so does target-language text. */
export function t(b: Bi | En | string | undefined | null, l: Lang = current): string {
  if (b === undefined || b === null) return '';
  if (typeof b === 'string') return b;
  if (isEn(b)) return b.target;
  return b[l] || b.ru || b.en || '';
}

/** Shorthand for writing a Bi inline: bi('Процесс', 'Process'). */
export function bi(ru: string, en: string): Bi {
  return { ru, en };
}

/** Fill {name} placeholders in both halves. */
export function fmt(b: Bi, vars: Record<string, string | number>): Bi {
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return { ru: fill(b.ru), en: fill(b.en) };
}

/** Russian plural form: 1 урок, 2 урока, 5 уроков, 21 урок, 11 уроков. */
export function pluralRu(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b === 1) return forms[0];
  if (b >= 2 && b <= 4) return forms[1];
  return forms[2];
}

/** "5 уроков" / "5 lessons"; in Russian the number and the word are joined by a non-breaking space. */
export function count(n: number, ru: [string, string, string], en: [string, string]): string {
  return current === 'ru' ? `${n}\u00a0${pluralRu(n, ru)}` : `${n} ${n === 1 ? en[0] : en[1]}`;
}

/** Interface strings of the platform itself. Content strings live in the blocks. */
export const UI = {
  course: bi('damn.academy', 'damn.academy'),
  tagline: bi(
    'Учебник и тренажёр для входа в DevOps: связная теория, процессы, которые можно двигать руками, и привычка читать документацию.',
    'A textbook and trainer for getting into DevOps: coherent theory, processes you drive with your own hands, and the habit of reading documentation.',
  ),
  map: bi('Программа', 'Syllabus'),
  review: bi('Повторение', 'Review'),
  settings: bi('Настройки', 'Settings'),
  theme: bi('Тема', 'Theme'),
  themeAuto: bi('Как в системе', 'System'),
  themeLight: bi('Светлая', 'Light'),
  themeDark: bi('Тёмная', 'Dark'),
  calm: bi('По шагам', 'Step by step'),
  calmHint: bi('Спокойный режим: без анимации, переходы мгновенные', 'Calm mode: no animation, instant transitions'),
  language: bi('Язык', 'Language'),
  levels: {
    beginner: bi('Новичок', 'Beginner'),
    intermediate: bi('Средний', 'Intermediate'),
    experienced: bi('Опытный', 'Experienced'),
  },
  tiers: { core: bi('Основной урок', 'Core lesson'), plus: bi('Необязательный урок', 'Optional lesson'), pro: bi('Углублённый урок', 'Advanced lesson') },
  checkLevel: bi('Определить уровень', 'Check your level'),
  checkLevelHint: bi('Не знаете, какой уровень выбрать? Пройдите проверку, и курс подскажет подходящий.', 'Not sure which level to choose? Take the check and we will recommend one.'),
  chooseLevel: bi('Выберите уровень для этого блока', 'Choose your level for this block'),
  levelChosen: bi('Ваш уровень', 'Your level'),
  checklistStep: bi('Шаг чек-листа', 'Checklist step'),
  comingSoon: bi('Блок в работе', 'Block in progress'),
  lessons: bi('Уроки', 'Lessons'),
  start: bi('Начать', 'Start'),
  continue: bi('Продолжить', 'Continue'),
  done: bi('Пройдено', 'Done'),
  inProgress: bi('Начато', 'Started'),
  next: bi('Дальше', 'Next'),
  prev: bi('Назад', 'Back'),
  sources: bi('Источники', 'Sources'),
  sourcesEn: bi('На английском', 'In English'),
  sourcesRu: bi('На русском', 'In Russian'),
  introduces: bi('Вводит', 'Introduces'),
  uses: bi('Опирается на', 'Builds on'),
  hours: bi('ч', 'h'),
  notFound: bi('Такой страницы нет', 'No such page'),
  backHome: bi('К программе', 'Back to the syllabus'),
  exportProgress: bi('Выгрузить прогресс', 'Export progress'),
  check: bi('Проверить', 'Check'),
  retry: bi('Ещё раз', 'Try again'),
  correct: bi('Верно', 'Correct'),
  wrong: bi('Не совсем', 'Not quite'),
  confidence: bi('Насколько вы уверены?', 'How sure are you?'),
  conf1: bi('Угадываю', 'Guessing'),
  conf2: bi('Думаю, что так', 'I think so'),
  conf3: bi('Знаю', 'I know'),
  hint: bi('Подсказка', 'Hint'),
  whereToLook: bi('Где искать?', 'Where to look?'),
  whereDidYouLook: bi('Где вы уже смотрели? Какие команды справки запускали?', 'Where have you looked already? Which help commands did you run?'),
  reset: bi('Сбросить машину', 'Reset machine'),
  goals: bi('Задания', 'Tasks'),
  export: bi('Выгрузить прогресс', 'Export progress'),
  import: bi('Загрузить прогресс', 'Import progress'),
  progress: bi('Прогресс', 'Progress'),
  reminder: bi(
    'Прогресс хранится только в этом браузере. Выгрузите файл прогресса, чтобы его не потерять.',
    'Your progress lives only in this browser. Export a progress file or sign in so you do not lose it.',
  ),
  dismiss: bi('Скрыть', 'Dismiss'),
  close: bi('Закрыть', 'Close'),
  wholePage: bi('Вся страница', 'Whole page'),
  openDocs: bi('Открыть документацию', 'Open documentation'),
  fromHere: bi('это отсюда', 'this is from'),
  ask: bi('Спросить нейросеть', 'Ask the AI'),
} as const;
