// The pages of the language sections: every page of the site at its real
// address in every language, /<lang>/<path> (core/router.ts), as a copy of
// the app's index.html with that page's own preview in its <head>. A link
// posted anywhere shows the page's title, text and picture, and the page
// starts the app directly. For every page and language the module gives
//
//   /ru/<path>/index.html   og:locale ru_RU, the page's Russian title and text
//   /en/<path>/index.html   og:locale en_US, the page's English title and text
//
// with <link rel="alternate" hreflang> for every language and x-default, and
// a canonical address. The picture is the cover of the catalog item or
// section the page belongs to, in that language: /covers/<item>.<lang>.jpg,
// a screenshot of the item's main page (scripts/build-covers.mjs, committed
// under public/covers). A lesson of Kubernetes Deep Dive shows the course's
// cover with its own title and text; every Time Machine page shows the Time
// Machine's. Short aliases (/ru/deep, /en/deep) are pages of their own whose
// canonical address is the route they stand for. A page that is not prebuilt
// (settings, a section anchor) gets /<lang>/app.html, the app with the
// section's generic preview (deploy/nginx.conf).
//
// The site used to give share pages /s/<slug>/ and /en/s/<slug>/; their slugs
// (shareSlug) still name the covers, and deploy/nginx.conf redirects them to
// the pages here. tests/share-pages.test.ts checks that every slug lands on
// its page.
//
// The pages are listed from the data (the catalog, the registry of blocks,
// lessons, explainers and exams, the workshops, the sandbox, the help and the
// Time Machine's versions and tasks), not from crawled links, so a new course
// or lesson gets its pages with the next build. manifest-plugin.ts writes the
// HTML into the build; tests/share-pages.test.ts fails when a kind of route
// is neither listed here nor excluded with a reason in SHARE_EXCLUDED.

import { ABOUT_PAGES, ABOUT_TITLE } from '../app/about-content';
import { LOCAL_LAB_LINK } from '../app/help';
import { ABOUT_LEDE, COURSES_LEDE, LOCAL_LAB_INTRO, PROFESSIONS_LEDE, PROJECTS_LEDE, WORKSHOPS_LEDE } from '../app/page-texts';
import { EMULATORS, HIDDEN_EMULATORS } from '../app/sandbox/registry';
import { L as SANDBOX_TEXT, titleOf as emulatorTitle } from '../app/sandbox/texts';
import { hostMarkdown } from '../app/workshop-host';
import { LAB_PAGES } from '../blocks/linux/reallab/labs';
import { VERSIONS } from '../blocks/time-machine/data/versions';
import { COMPARE_DESCRIPTION, COMPARE_TITLE, HUB_DESCRIPTION, LANDSCAPE_DESCRIPTION, LANDSCAPE_TITLE, MAP_DESCRIPTION, MAP_TITLE, TOOL_TITLE, versionDescription } from '../blocks/time-machine/pages/texts';
import { TASKS } from '../blocks/time-machine/tasks';
import { CATALOG_LEDE, CATALOG_TITLE, DIFFICULTY_SHORT } from '../engine/fold/catalog';
import { CATALOG } from '../engine/fold/catalog-data';
import { bi, lang as getLang, LANGS, OG_LOCALES, setLang, t, type Bi, type Lang } from './i18n';
import { PRODUCTS, productRoute, type Product } from './products';
import type { Registry } from './registry';
import type { Lesson } from './types';
import { parseRoute, ROUTE_ALIASES, routePath, type Route } from './router';

export const SITE = 'https://damn.academy';
export const SHARE_LANGS: readonly Lang[] = LANGS;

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

/** Short addresses: /<lang>/<alias> is the page of a route under a shorter path (ROUTE_ALIASES in core/router.ts). */
export const SHARE_ALIASES: { alias: string; route: string }[] = Object.entries(ROUTE_ALIASES).map(([alias, route]) => ({ alias, route }));

/** Top-level paths the site already uses: an alias never shadows them. */
export const RESERVED = [...LANGS, 's', 'w', 'go', 'learn', 'assets', 'v86', 'rv64', 'registry', 'media', 'templates', 'check', 'healthz', 'index.html', 'sw.js', 'cozystack-kw', 'covers', 'app.html'];

/** The front page: its Russian text is the one in index.html, which stays as it is. */
export const HOME: { title: Bi; description: Bi } = {
  title: bi('damn.academy — открытая бесплатная платформа с курсами', 'damn.academy — an open, free platform of courses'),
  description: bi(
    'Профессия DevOps-инженер с настоящим Linux и облаком в браузере, деловые курсы и симуляторы отделов для инфраструктурных компаний. Открытый код, бесплатно, на русском и английском.',
    'The DevOps engineer profession with real Linux and a cloud in your browser, the Kubernetes Time Machine, and business courses and department simulators for infrastructure companies. Open source, free, in English and Russian.',
  ),
};

/** '/course/deep' → 'course-deep'; the front page is 'home'. The old share pages and the covers are named so. */
export const shareSlug = (route: string): string => route.replace(/^#?\/?/, '').replace(/\//g, '-') || 'home';

/** The address of a route in a language: '/ru/course/deep', '/en/'. */
export const pagePath = (route: string, lang: Lang): string => `/${lang}${route === '/' ? '/' : route}`;

/** The file of a route's page in the build: 'ru/course/deep/index.html', 'en/index.html'. */
export const pageFile = (route: string, lang: Lang): string => `${lang}${route === '/' ? '' : route}/index.html`;

/** The address to give people for a route in a language. */
export const shareUrl = (route: string, lang: Lang): string => SITE + pagePath(route, lang);

/** The old share page of a route (/s/<slug>/, /en/s/<slug>/), which deploy/nginx.conf redirects to pagePath(). */
export const oldSharePath = (route: string, lang: Lang): string => `${lang === 'ru' ? '' : `/${lang}`}/s/${shareSlug(route)}/`;

/** The generic page of a language section for addresses that are not prebuilt. */
export const shellFile = (lang: Lang): string => `${lang}/app.html`;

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
    const key = typeof route === 'string' ? route : routePath(route);
    if (out.has(key)) return;
    out.set(key, { route: key, title: mapBi(title, (s) => plainText(s)), description: mapBi(description, (s) => clip(s)), cover: coverOf(key, r) });
  };

  add({ name: 'home' }, HOME.title, HOME.description);
  add({ name: 'professions' }, bi('Профессии', 'Professions'), PROFESSIONS_LEDE);
  add({ name: 'courses' }, bi('Курсы', 'Courses'), COURSES_LEDE);
  add({ name: 'projects' }, bi('Проекты', 'Projects'), PROJECTS_LEDE);
  add({ name: 'workshops' }, bi('Воркшопы', 'Workshops'), WORKSHOPS_LEDE);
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

  // The origami model catalogue and every listed model (FOLD-ENGINE.md §11).
  add({ name: 'origami' }, CATALOG_TITLE, CATALOG_LEDE);
  for (const m of CATALOG)
    add(
      { name: 'origami', slug: m.slug },
      join(m.title, ' · ', bi('оригами', 'origami')),
      mapBi(m.blurb, (blurb, l) => `${blurb} ${l === 'ru' ? 'Сложность' : 'Difficulty'}: ${DIFFICULTY_SHORT[m.difficulty][l]}, ${m.minutes} ${l === 'ru' ? 'мин' : 'min'}.`),
    );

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
  { id: 'home', route: '/' },
  { id: 'about', route: '/about' },
  { id: 'sandbox', route: '/sandbox' },
  { id: 'labs', route: '/local-lab' },
  { id: 'projects', route: '/projects' },
  { id: 'workshops', route: '/workshops' },
];

/** Every cover: one per catalog item (named by its share slug, hidden items too) and one per section. */
export function shareCovers(): { id: string; route: string }[] {
  return [...SECTION_COVERS, ...PRODUCTS.map((p) => ({ id: shareSlug(routePath(productRoute(p))), route: routePath(productRoute(p)) }))];
}

/**
 * Whether a cover exists in public/covers in every language. Only the model
 * pages ask: their renders (scripts/origami-render.ts) are added model by
 * model, and a model without one shows the course cover. The share pages are
 * built in Node, where the file system is at hand; anywhere else the answer is no.
 */
function hasCover(id: string): boolean {
  const fs = (globalThis as { process?: { getBuiltinModule?: (m: string) => unknown } }).process?.getBuiltinModule?.('node:fs') as { existsSync(p: URL): boolean } | undefined;
  if (!fs) return false;
  return SHARE_LANGS.every((l) => fs.existsSync(new URL(`../../public/covers/${id}.${l}.jpg`, import.meta.url)));
}

/** The public path of a cover in a language: /covers/course-deep.en.jpg. */
export const coverPath = (id: string, lang: Lang): string => `/covers/${id}.${lang}.jpg`;

const productCover = (id: string, kinds: Product['kind'][]): string | undefined => {
  const p = PRODUCTS.find((x) => x.id === id && kinds.includes(x.kind));
  return p && shareSlug(routePath(productRoute(p)));
};

/** The cover of a block: its course, the profession or track it belongs to, else the DevOps profession. */
function blockCover(id: string, r: Registry): string {
  const own = productCover(id, ['course', 'profession']);
  if (own) return own;
  const owner = PRODUCTS.find((p) => p.courses?.includes(id) || p.levels?.some((l) => l.block === id));
  if (owner) return shareSlug(routePath(productRoute(owner)));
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
    case 'workshops':
      return 'workshops';
    case 'about':
      return 'about';
    case 'sandbox':
      return 'sandbox';
    case 'local-lab':
    case 'lab':
      return 'labs';
    case 'origami':
      return x.slug && hasCover(`origami-${x.slug}`) ? `origami-${x.slug}` : 'course-origami';
    default:
      return 'home';
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** What a page's <head> says about it. `path` is its own address; `canonical` the address search engines should keep (an alias names its route). */
export interface PageMeta {
  lang: Lang;
  title: string;
  description: string;
  /** The picture's address, absolute. */
  image: string;
  /** The page's own address, or undefined for the generic page of a section. */
  path?: string;
  canonical?: string;
  /** hreflang → absolute address, x-default included. */
  alternates?: [string, string][];
}

/** The head tags of a page: title, description, canonical, Open Graph, Twitter card and the language alternates. */
export function headTags(m: PageMeta): string {
  const lines = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    ...(m.canonical ? [`<link rel="canonical" href="${esc(m.canonical)}" />`] : []),
    ...(m.alternates ?? []).map(([l, url]) => `<link rel="alternate" hreflang="${l}" href="${esc(url)}" />`),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="damn.academy" />`,
    ...(m.path ? [`<meta property="og:url" content="${esc(SITE + m.path)}" />`] : []),
    `<meta property="og:locale" content="${OG_LOCALES[m.lang]}" />`,
    ...SHARE_LANGS.filter((l) => l !== m.lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALES[l]}" />`),
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(m.image)}" />`,
  ];
  return lines.join('\n    ');
}

// The tags of index.html that every page replaces with its own.
const PAGE_TAG = /^[ \t]*(?:<title>[\s\S]*?<\/title>|<meta (?:name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>)[ \t]*\r?\n/gm;

/**
 * A page of a language section: the app's index.html (`shell`, as Vite built
 * it, with its scripts) with the page's own language and head tags.
 */
export function pageHtml(shell: string, m: PageMeta): string {
  if (!/<html lang="[^"]*"/.test(shell) || !/<\/head>/.test(shell)) throw new Error('index.html: no <html lang> or </head>');
  let first = true;
  const body = shell.replace(PAGE_TAG, () => {
    if (!first) return '';
    first = false;
    return `    ${headTags(m)}\n`;
  });
  if (first) throw new Error('index.html: no <title> to replace');
  return body.replace(/<html lang="[^"]*"/, `<html lang="${m.lang}"`);
}

/** The head of a route's page in a language. */
export function pageMeta(e: ShareEntry, lang: Lang, path = pagePath(e.route, lang)): PageMeta {
  if (!/^\/[\w.\-/]*$/.test(e.route)) throw new Error(`bad route ${e.route}`);
  const alternates: [string, string][] = SHARE_LANGS.map((l) => [l, SITE + pagePath(e.route, l)]);
  alternates.push(['x-default', SITE + pagePath(e.route, SHARE_LANGS[0])]);
  return {
    lang,
    title: e.title[lang],
    description: e.description[lang],
    image: `${SITE}${coverPath(e.cover, lang)}`,
    path,
    canonical: SITE + pagePath(e.route, lang),
    alternates,
  };
}

/** One file of the pages: its path under the build folder and its HTML. */
export interface ShareFile {
  file: string;
  html: string;
}

/** Every page in every language, the aliases and the generic page of each section, as files under the build folder. */
export function shareFiles(entries: ShareEntry[], shell: string): ShareFile[] {
  const byRoute = new Map(entries.map((e) => [e.route, e]));
  const files: ShareFile[] = [];
  for (const e of entries) for (const l of SHARE_LANGS) files.push({ file: pageFile(e.route, l), html: pageHtml(shell, pageMeta(e, l)) });
  for (const a of SHARE_ALIASES) {
    if (!/^[a-z][a-z0-9-]*$/.test(a.alias) || RESERVED.includes(a.alias)) throw new Error(`bad alias ${a.alias}`);
    const e = byRoute.get(a.route);
    if (!e) throw new Error(`alias ${a.alias}: no page for ${a.route}`);
    for (const l of SHARE_LANGS) files.push({ file: pageFile(`/${a.alias}`, l), html: pageHtml(shell, pageMeta(e, l, pagePath(`/${a.alias}`, l))) });
  }
  const home = byRoute.get('/');
  if (!home) throw new Error('no page for the home route');
  for (const l of SHARE_LANGS)
    files.push({ file: shellFile(l), html: pageHtml(shell, { lang: l, title: home.title[l], description: home.description[l], image: `${SITE}${coverPath('home', l)}` }) });
  return files;
}

/** sitemap-pages.xml: every page in every language, each with its hreflang pairs. */
export function sitemapXml(entries: ShareEntry[]): string {
  const urls = entries.flatMap((e) =>
    SHARE_LANGS.map((l) => {
      const alt = [...SHARE_LANGS.map((o) => [o, SITE + pagePath(e.route, o)]), ['x-default', SITE + pagePath(e.route, SHARE_LANGS[0])]]
        .map(([h, u]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${esc(u)}"/>`)
        .join('');
      return `  <url><loc>${esc(SITE + pagePath(e.route, l))}</loc>${alt}</url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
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
