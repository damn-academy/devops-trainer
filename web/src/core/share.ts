// Share pages: two permanent addresses for every page of the site, one per
// language, each with that page's own preview. The app routes by '#/...'
// fragments, which messengers and social networks never send to the server,
// so a '#/' link always shows the front page's Russian preview. For every
// page this module gives a static page per language,
//
//   /s/<slug>/      Russian: og:locale ru_RU, the page's Russian title and text
//   /en/s/<slug>/   English: og:locale en_US, the page's English title and text
//
// whose picture is the cover of the catalog item or section the page belongs
// to, in that language: /covers/<item>.<lang>.jpg, a screenshot of the item's
// main page (scripts/build-covers.mjs, committed under public/covers). A lesson
// of Kubernetes Deep Dive shows the course's cover with its own title and
// text; every Time Machine page shows the Time Machine's. The page sets the language
// and forwards the reader to the route. Short aliases (/deep, /en/deep,
// /time-machine, /en/time-machine) are the same pages under a shorter
// address, and /en/ is the English front page.
//
// The pages are listed from the data (the catalog, the registry of blocks,
// lessons, explainers and exams, the workshops, the sandbox, the help and the
// Time Machine's versions and tasks), not from crawled links, so a new course
// or lesson gets its pages with the next build. manifest-plugin.ts writes the
// HTML into the build; tests/share-pages.test.ts fails when a kind of route
// is neither listed here nor excluded with a reason in SHARE_EXCLUDED.

import { ABOUT_PAGES, ABOUT_TITLE } from '../app/about-content';
import { LOCAL_LAB_LINK } from '../app/help';
import { ABOUT_LEDE, COURSES_LEDE, LOCAL_LAB_INTRO, PROFESSIONS_LEDE, PROJECTS_LEDE } from '../app/page-texts';
import { EMULATORS, HIDDEN_EMULATORS } from '../app/sandbox/registry';
import { L as SANDBOX_TEXT, titleOf as emulatorTitle } from '../app/sandbox/texts';
import { hostMarkdown } from '../app/workshop-host';
import { LAB_PAGES } from '../blocks/linux/reallab/labs';
import { VERSIONS } from '../blocks/time-machine/data/versions';
import { COMPARE_DESCRIPTION, COMPARE_TITLE, HUB_DESCRIPTION, LANDSCAPE_DESCRIPTION, LANDSCAPE_TITLE, MAP_DESCRIPTION, MAP_TITLE, TOOL_TITLE, versionDescription } from '../blocks/time-machine/pages/texts';
import { TASKS } from '../blocks/time-machine/tasks';
import { bi, lang as getLang, setLang, t, type Bi, type Lang } from './i18n';
import { PRODUCTS, productRoute, type Product } from './products';
import type { Registry } from './registry';
import type { Lesson } from './types';
import { href, parseRoute, type Route } from './router';

export const SITE = 'https://damn.academy';
export const SHARE_LANGS = ['ru', 'en'] as const satisfies readonly Lang[];

/** One page to share: its route and, per language, its title and description. */
export interface ShareEntry {
  route: string;
  title: Bi;
  description: Bi;
  /** The cover the preview shows: a catalog item's or a section's (SHARE_COVERS). */
  cover: string;
}

/**
 * Routes that have no share page, with the reason. A new kind of route must
 * be either listed by shareEntries() or named here; the test checks both.
 */
export const SHARE_EXCLUDED: Partial<Record<Route['name'], string>> = {
  placement: 'the level check a learner starts from the block page; it has no text of its own',
  messages: 'the learner’s own messages',
  settings: 'the learner’s own settings',
  transfer: 'a one-off code that moves one learner’s progress',
  review: 'the learner’s own review queue',
  plan: 'the presenter’s plan of a lesson, opened from the lesson by whoever runs it',
  notfound: 'not a page',
};

/**
 * Lab widgets (`lab:<id>`) whose #/lab/<id> page is not shared, with the reason:
 * every other lab page is shared under the title and text of the exam, sandbox
 * emulator or workshop that it belongs to.
 */
export const UNSHARED_LABS: Record<string, string> = {
  cloud: 'the cloud of the IaC lessons, shown inside the lessons',
  'speech-bench': 'a measuring bench for developers of the speech engine',
  editors: 'the developers’ demo of the editor machine; learners open the editors in the sandbox (#/sandbox/vim and others)',
  linux: 'the bare real-machine page, shared as the sandbox page #/sandbox/v86',
  proof: 'the sample page of the proofreading trainers for their developers; learners meet the trainers in the lessons',
};

/** Short addresses: /<alias>/ and /en/<alias>/ are the share pages of a route under a shorter path. */
export const SHARE_ALIASES: { alias: string; route: string }[] = [
  { alias: 'deep', route: '#/course/deep' },
  { alias: 'time-machine', route: '#/time-machine' },
];

/** Top-level paths the site already uses: an alias never shadows them. */
export const RESERVED = ['en', 's', 'w', 'go', 'learn', 'assets', 'v86', 'rv64', 'registry', 'media', 'templates', 'check', 'healthz', 'index.html', 'sw.js', 'stevens', 'cozystack-kw'];

/** The front page: its Russian text is the one in index.html, which stays as it is. */
export const HOME: { title: Bi; description: Bi } = {
  title: bi('damn.academy — открытая бесплатная платформа с курсами', 'damn.academy — an open, free platform of courses'),
  description: bi(
    'Профессия DevOps-инженер с настоящим Linux и облаком в браузере, деловые курсы и симуляторы отделов для инфраструктурных компаний. Открытый код, бесплатно, на русском и английском.',
    'The DevOps engineer profession with real Linux and a cloud in your browser, the Kubernetes Time Machine, and business courses and department simulators for infrastructure companies. Open source, free, in English and Russian.',
  ),
};

/** '#/course/deep' → 'course-deep'; the front page is 'home'. */
export const shareSlug = (route: string): string => route.replace(/^#\/?/, '').replace(/\//g, '-') || 'home';

/** The public path of a route's share page: /s/course-deep/ or /en/s/course-deep/. */
export const sharePath = (route: string, lang: Lang): string => `${lang === 'ru' ? '' : '/en'}/s/${shareSlug(route)}/`;

/** The public path of an alias: /deep/ or /en/deep/. */
export const aliasPath = (alias: string, lang: Lang): string => `${lang === 'ru' ? '' : '/en'}/${alias}/`;

/** The address to give people for a route in a language. */
export const shareUrl = (route: string, lang: Lang): string => SITE + sharePath(route, lang);

/** Markdown and line breaks reduced to one line of plain text. */
export function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]+/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The first paragraph of Markdown, as plain text. */
const firstParagraph = (md: string): string => plainText(md.trim().split(/\n\s*\n/).find((p) => plainText(p).length > 40) ?? md);

/** Text clipped at a word boundary for a preview. */
export function clip(s: string, n = 240): string {
  s = plainText(s);
  if (s.length <= n) return s;
  const cut = s.lastIndexOf(' ', n - 1);
  return s.slice(0, cut > n / 2 ? cut : n - 1).replace(/[,;:.\s]+$/, '') + '…';
}

/** Both languages of a text computed in the current language (fmt, dates). */
function both(fn: () => string): Bi {
  const was = getLang();
  try {
    const out = {} as Bi;
    for (const l of SHARE_LANGS) {
      setLang(l);
      out[l] = fn();
    }
    return out;
  } finally {
    setLang(was);
  }
}

const mapBi = (b: Bi, fn: (s: string, l: Lang) => string): Bi => ({ ru: fn(b.ru, 'ru'), en: fn(b.en, 'en') });
const join = (a: Bi, sep: string, b: Bi): Bi => ({ ru: `${a.ru}${sep}${b.ru}`, en: `${a.en}${sep}${b.en}` });

/** Every page to share, in a stable order, from the data of the registry `r` (loaded in full). */
export function shareEntries(r: Registry): ShareEntry[] {
  const out = new Map<string, ShareEntry>();
  const add = (route: Route | string, title: Bi, description: Bi) => {
    const key = typeof route === 'string' ? route : href(route);
    if (out.has(key)) return;
    out.set(key, { route: key, title: mapBi(title, (s) => plainText(s)), description: mapBi(description, (s) => clip(s)), cover: coverOf(key, r) });
  };

  add({ name: 'home' }, HOME.title, HOME.description);
  add({ name: 'professions' }, bi('Профессии', 'Professions'), PROFESSIONS_LEDE);
  add({ name: 'courses' }, bi('Курсы', 'Courses'), COURSES_LEDE);
  add({ name: 'projects' }, bi('Проекты', 'Projects'), PROJECTS_LEDE);
  add({ name: 'local-lab' }, LOCAL_LAB_LINK, LOCAL_LAB_INTRO);
  add({ name: 'about' }, ABOUT_TITLE, ABOUT_LEDE);
  for (const pg of ABOUT_PAGES) add({ name: 'about', page: pg.id }, join(pg.title, ' · ', ABOUT_TITLE), pg.lede);

  // The catalog: professions, courses, tracks, workshops; the tool is the Time Machine below.
  for (const p of PRODUCTS) {
    if (p.kind === 'tool') continue;
    add(productRoute(p), p.title, p.summary);
    if (p.kind === 'workshop') {
      if (r.widgets.has(`lab:${p.id}`)) add({ name: 'workshop', id: p.id, part: 'run' }, p.title, p.card ?? p.summary);
      const host = both(() => hostMarkdown(p.id) ?? '');
      if (host.ru && host.en) {
        const heading = mapBi(host, (md) => /^#\s+(.+)$/m.exec(md)?.[1] ?? '');
        add({ name: 'workshop', id: p.id, part: 'host' }, join(heading, ' · ', p.title), mapBi(host, (md) => firstParagraph(md.replace(/^#\s+.+\n?/, ''))));
      }
    }
  }

  // Blocks of every profession and course, hidden ones included, then lessons, explainers and exams.
  // A course is one block, and its page is #/course/<id>, so #/block/<id> of a course is not shared twice.
  for (const b of r.orderedBlocks(true)) if (!isCourseBlock(b.id)) add({ name: 'block', id: b.id }, b.title, b.summary);
  for (const l of r.orderedLessons()) {
    const block = r.blocks.get(l.block);
    add({ name: 'lesson', id: l.id }, block ? join(l.title, ' · ', block.title) : l.title, l.summary ?? lessonOpening(l));
  }
  for (const x of r.explainers.values()) {
    const block = r.blocks.get(x.block);
    add({ name: 'explainer', id: x.id }, block ? join(x.title, ' · ', block.title) : x.title, x.summary ?? x.title);
  }
  for (const e of r.exams.values()) {
    const block = r.blocks.get(e.block);
    add({ name: 'exam', id: e.id }, block ? join(e.title, ' · ', block.title) : e.title, e.intro);
  }

  // The sandbox and its emulators; a lab page is shared under the emulator, exam or workshop it belongs to.
  add({ name: 'sandbox' }, SANDBOX_TEXT.title, SANDBOX_TEXT.lede);
  const labOwners = new Map<string, { title: Bi; description: Bi }>();
  for (const e of [...EMULATORS, ...HIDDEN_EMULATORS]) {
    const title = both(() => t(emulatorTitle(e)));
    add({ name: 'sandbox', id: e.id }, join(title, ' · ', SANDBOX_TEXT.title), e.intro ?? e.tagline);
    if (e.run.kind === 'widget' && e.run.widget.startsWith('lab:')) labOwners.set(e.run.widget.slice(4), { title, description: e.tagline });
  }
  // The in-tab variants of the Linux exams open with their own heading and story.
  for (const [id, props] of Object.entries(LAB_PAGES)) {
    if (!props.intro) continue;
    const heading = mapBi(props.intro, (md) => /^#+\s+(.+)$/m.exec(md)?.[1] ?? '');
    labOwners.set(id, { title: heading, description: mapBi(props.intro, (md) => firstParagraph(md.replace(/^#+\s+.+\n?/, ''))) });
  }
  for (const w of r.widgets.values()) {
    if (!w.id.startsWith('lab:')) continue;
    const id = w.id.slice(4);
    // The lab of a workshop is its interactive part, shared as #/workshop/<id>/run.
    const owner = isWorkshop(id) ? undefined : labOwners.get(id);
    if (owner) add({ name: 'lab', id }, join(owner.title, ' · ', bi('лаборатория', 'lab')), owner.description);
  }

  // The Kubernetes Time Machine: the hub, its maps, every version, every task and every stop of a task.
  add({ name: 'time-machine' }, TOOL_TITLE, HUB_DESCRIPTION);
  add({ name: 'time-machine', page: 'map' }, MAP_TITLE, MAP_DESCRIPTION);
  add({ name: 'time-machine', page: 'landscape' }, LANDSCAPE_TITLE, LANDSCAPE_DESCRIPTION);
  add({ name: 'time-machine', page: 'compare' }, COMPARE_TITLE, COMPARE_DESCRIPTION);
  for (const v of VERSIONS) add({ name: 'time-machine', version: v.id }, both(() => `Kubernetes ${v.id} · ${t(TOOL_TITLE)}`), both(() => versionDescription(v)));
  for (const task of TASKS) {
    add({ name: 'time-machine', view: 'task', task: task.id }, join(task.title, ' · ', TOOL_TITLE), task.situation);
    task.stops.forEach((s, i) => {
      add(
        { name: 'time-machine', view: 'task', task: task.id, version: s.version },
        mapBi(task.title, (title, l) => `${title} · ${s.version}: ${s.title[l]}`),
        join(s.title, '. ', s.explain),
      );
      // Each stop compared with the previous one: what this version changed for the task.
      const prev = task.stops[i - 1];
      if (prev)
        add(
          { name: 'time-machine', view: 'compare', task: task.id, version: prev.version, b: s.version },
          mapBi(task.title, (title) => `${title} · ${prev.version} / ${s.version}`),
          mapBi(s.easier, (easier, l) => `${prev.version}: ${prev.title[l]}. ${s.version}: ${s.title[l]}. ${easier}`),
        );
    });
  }
  return [...out.values()];
}

/** The block of a course (or of a profession drawn as a course): its page is the product's page. */
export const isCourseBlock = (id: string): boolean => PRODUCTS.some((p) => p.id === id && p.kind !== 'track' && p.kind !== 'workshop' && p.kind !== 'tool');

/** A workshop id: its lab page #/lab/<id> is the workshop's interactive part. */
export const isWorkshop = (id: string): boolean => PRODUCTS.some((p) => p.id === id && p.kind === 'workshop');

/** A lesson without a summary is described by its first text section. */
function lessonOpening(l: Lesson): Bi {
  const body = l.sections?.find((x) => x.kind === 'text' && 'body' in x)?.body as Bi | undefined;
  return body ? mapBi(body, firstParagraph) : l.title;
}

/** The sections that have a cover of their own besides the catalog items. */
export const SECTION_COVERS: { id: string; route: string }[] = [
  { id: 'home', route: '#/' },
  { id: 'about', route: '#/about' },
  { id: 'sandbox', route: '#/sandbox' },
  { id: 'labs', route: '#/local-lab' },
  { id: 'projects', route: '#/projects' },
];

/** Every cover: one per catalog item (named by its share slug, hidden items too) and one per section. */
export function shareCovers(): { id: string; route: string }[] {
  return [...SECTION_COVERS, ...PRODUCTS.map((p) => ({ id: shareSlug(href(productRoute(p))), route: href(productRoute(p)) }))];
}

/** The public path of a cover in a language: /covers/course-deep.en.jpg. */
export const coverPath = (id: string, lang: Lang): string => `/covers/${id}.${lang}.jpg`;

const productCover = (id: string, kinds: Product['kind'][]): string | undefined => {
  const p = PRODUCTS.find((x) => x.id === id && kinds.includes(x.kind));
  return p && shareSlug(href(productRoute(p)));
};

/** The cover of a block: its course, the profession or track it belongs to, else the DevOps profession. */
function blockCover(id: string, r: Registry): string {
  const own = productCover(id, ['course', 'profession']);
  if (own) return own;
  const owner = PRODUCTS.find((p) => p.courses?.includes(id) || p.levels?.some((l) => l.block === id));
  if (owner) return shareSlug(href(productRoute(owner)));
  return r.blocks.get(id)?.hidden ? 'home' : 'profession-devops';
}

/** The cover a page's preview shows: the catalog item or section the page belongs to. */
export function coverOf(route: string, r: Registry): string {
  const x = parseRoute(route);
  switch (x.name) {
    case 'profession':
    case 'course':
    case 'track':
    case 'workshop':
      return productCover(x.id, ['profession', 'course', 'track', 'workshop']) ?? 'home';
    case 'block':
      return blockCover(x.id, r);
    case 'lesson': {
      const b = r.lessons.get(x.id)?.block;
      return b ? blockCover(b, r) : 'home';
    }
    case 'explainer': {
      const b = r.explainers.get(x.id)?.block;
      return b ? blockCover(b, r) : 'home';
    }
    case 'exam': {
      const b = r.exams.get(x.id)?.block;
      return b ? blockCover(b, r) : 'home';
    }
    case 'time-machine':
      return 'time-machine';
    case 'projects':
      return 'projects';
    case 'about':
      return 'about';
    case 'sandbox':
      return 'sandbox';
    case 'local-lab':
    case 'lab':
      return 'labs';
    default:
      return 'home';
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The HTML of a share page: the preview tags in `lang`, the picture of the
 * route's share page in that language, and a script that sets the language
 * and opens the route. `path` is the public address of this copy (the share
 * page itself, an alias or /en/).
 */
export function sharePage(e: ShareEntry, lang: Lang, path = sharePath(e.route, lang)): string {
  if (!/^#\/[\w.\-/]*$/.test(e.route)) throw new Error(`bad route ${e.route}`);
  const title = e.title[lang];
  const desc = e.description[lang];
  const img = `${SITE}${coverPath(e.cover, lang)}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="damn.academy">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${lang === 'ru' ? 'ru_RU' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<script>try{localStorage.setItem('dt.lang','${lang}')}catch(e){}location.replace('/?lang=${lang}${e.route}')</script>
</head>
<body><p><a href="/?lang=${lang}${e.route}">${esc(title)}</a></p></body>
</html>
`;
}

/** One file of the share pages: its path under the build folder and its HTML. */
export interface ShareFile {
  file: string;
  html: string;
}

/** Every share page, alias and the English front page, as files under the build folder. */
export function shareFiles(entries: ShareEntry[]): ShareFile[] {
  const byRoute = new Map(entries.map((e) => [e.route, e]));
  const files: ShareFile[] = [];
  const put = (e: ShareEntry, lang: Lang, path: string) => files.push({ file: `${path.slice(1)}index.html`, html: sharePage(e, lang, path) });
  for (const e of entries) for (const l of SHARE_LANGS) put(e, l, sharePath(e.route, l));
  for (const a of SHARE_ALIASES) {
    if (!/^[a-z][a-z0-9-]*$/.test(a.alias) || RESERVED.includes(a.alias)) throw new Error(`bad alias ${a.alias}`);
    const e = byRoute.get(a.route);
    if (!e) throw new Error(`alias ${a.alias}: no share page for ${a.route}`);
    for (const l of SHARE_LANGS) put(e, l, aliasPath(a.alias, l));
  }
  put(byRoute.get('#/')!, 'en', '/en/');
  return files;
}

/** Share of Cyrillic among the letters of a text. */
const cyrillicShare = (s: string): number => {
  const letters = s.match(/\p{L}/gu) ?? [];
  return letters.length ? letters.filter((c) => /[Ѐ-ӿ]/.test(c)).length / letters.length : 0;
};

/**
 * What is wrong with the share pages, one line each: a page without a title
 * or description, a description used by two pages, an English preview in
 * Russian or a Russian preview that is not. The build and the test fail on any.
 */
export function shareProblems(entries: ShareEntry[]): string[] {
  const problems: string[] = [];
  for (const l of SHARE_LANGS) {
    const seen = new Map<string, string>();
    for (const e of entries) {
      if (!e.title[l] || !e.description[l]) problems.push(`${l} ${e.route}: no title or description`);
      const other = seen.get(e.description[l]);
      if (other) problems.push(`${l} ${e.route}: the same description as ${other}`);
      else seen.set(e.description[l], e.route);
    }
  }
  for (const e of entries) {
    if (e.description.en === e.description.ru) problems.push(`${e.route}: the English description is the Russian one`);
    // The Russian proofreading course names Russian spellings in English text, so a share, not every letter.
    if (cyrillicShare(e.title.en + ' ' + e.description.en) > 0.2) problems.push(`en ${e.route}: the preview is not in English`);
    if (cyrillicShare(e.title.ru + ' ' + e.description.ru) < 0.2 && cyrillicShare(e.description.ru) < 0.2) problems.push(`ru ${e.route}: the preview is not in Russian`);
  }
  return problems;
}
