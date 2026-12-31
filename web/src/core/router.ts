// Routes with a language prefix: every page of the site lives at
// /<lang>/<path>, so a link names its language and its page, and the server
// can answer every address with that page's own preview (core/share.ts).
// The route tree (the <path> part) is:
//   /                      home: the platform catalog (professions and courses)
//   /profession/<id>       a profession: goal, skills, the program of blocks
//   /block/<id>            a block: levels, placement entry, lessons
//   /block/<id>/placement  the "show what you know" check
//   /lesson/<id>           a lesson (optionally /lesson/<id>/<section>)
//   /explainer/<id>        a process explainer on its own
//   /exam/<id>             a block exam
//   /settings              settings
//   /p/<code>              progress sent from another device (see core/progress-transfer)
//   /review                the review queue
//   /course/<id>           a hidden pilot course on its own page
//   /track/<id>            a track: the level courses of a line (General English A1–C2)
//   /lab/<id>              a standalone lab page (widget `lab:<id>`, e.g. the multi-machine lab)
//   /workshops             the list of workshops
//   /workshop/<id>         a workshop's landing page; /workshop/<id>/run is its interactive
//                          part and /workshop/<id>/host the material for running it yourself
//   /sandbox               every emulator on its own (optionally /sandbox/<id>: one emulator)
//   /time-machine          the Kubernetes Time Machine: every version on a timeline;
//                          /time-machine/<version> one version's page and sandbox;
//                          /time-machine/task/<task>[/<version>] a task solved at that version;
//                          /time-machine/compare/<task>/<a>/<b> the task in two versions side by side;
//                          /time-machine/frame/<task>/<version>[/before] only the sandbox of a task
//                          stop (an iframe of the compare page; "before" runs the stop's command
//                          on the earlier version where it fails)
//   /time-machine/map      the Kubernetes Time Machine functionality map (?feature=<id>&v=<version>);
//                          /time-machine/landscape the cloud native landscape (?project=<id>&year=<YYYY>);
//                          /time-machine/compare any versions side by side (?v=v0.2,v1.36&diff=1&feature=<id>)
//   /local-lab             how to install the local lab dtlab on your own computer
//   /origami/models        the origami model catalogue; /origami/model/<slug> one model's page
//   /about                 the «Справка» page: all the help on one page (optionally /about/<part> and
//                          /about/<part>/<section>, which scroll to that part; /help is the same route)
//
// The site used to route by '#/<path>' fragments; such links (content written
// with them, links posted before the change) are read by the same parser, and
// localHref() turns them into prefixed addresses when a page renders them.
// The standalone Time Machine (src/time-machine) has no server of its own
// that knows the routes, so it keeps '#/' routes: useHashRoutes().
//
// A copy of the site can send some pages to another host (`offsite` in
// site-config.json, core/site-config.ts): href() and localHref() give such a
// page the other host's address, and go() and a direct visit open it there.

import { isLang, lang as currentLang, LANGS, type Lang } from './i18n';
import { siteConfig } from './site-config';

export type Route =
  | { name: 'home' }
  | { name: 'profession'; id: string }
  | { name: 'block'; id: string }
  | { name: 'placement'; id: string }
  | { name: 'lesson'; id: string; section?: string }
  | { name: 'explainer'; id: string }
  | { name: 'exam'; id: string }
  | { name: 'messages' }
  | { name: 'settings' }
  | { name: 'transfer'; code: string }
  | { name: 'review' }
  | { name: 'courses' }
  | { name: 'professions' }
  | { name: 'projects' }
  | { name: 'workshops' }
  | { name: 'course'; id: string }
  | { name: 'track'; id: string }
  | { name: 'plan'; id: string; n?: number }
  | { name: 'lab'; id: string }
  | { name: 'workshop'; id: string; part?: 'run' | 'host' }
  | { name: 'local-lab' }
  | { name: 'time-machine'; version?: string; page?: 'map' | 'landscape' | 'compare'; view?: 'task' | 'compare' | 'frame' | 'before'; task?: string; b?: string }
  | { name: 'sandbox'; id?: string }
  | { name: 'about'; page?: string; section?: string }
  | { name: 'origami'; slug?: string }
  | { name: 'notfound'; path: string };

const TM_VERSION = /^v\d+\.\d+$/;

/** Short addresses: /<lang>/<alias> opens the route it stands for (core/share.ts gives it a page). */
export const ROUTE_ALIASES: Record<string, string> = { deep: '/course/deep' };

/**
 * Parses a route path: '/lesson/x', 'lesson/x', the old '#/lesson/x' or a
 * whole address '/en/lesson/x' (a language prefix is skipped: no route is
 * named after a language); a query string is ignored.
 */
export function parseRoute(hash: string): Route {
  let path = hash.split('?')[0].replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  const first = path.split('/')[0];
  if (isLang(first)) path = path.slice(first.length).replace(/^\/+/, '');
  if (path === '') return { name: 'home' };
  if (Object.hasOwn(ROUTE_ALIASES, path)) return parseRoute(ROUTE_ALIASES[path]);
  const parts = path.split('/').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const [head, id, extra] = parts;
  switch (head) {
    case 'profession':
      if (id && parts.length === 2) return { name: 'profession', id };
      break;
    case 'block':
      if (id && extra === 'placement' && parts.length === 3) return { name: 'placement', id };
      if (id && parts.length === 2) return { name: 'block', id };
      break;
    case 'lesson':
      if (id && parts.length <= 3) return extra ? { name: 'lesson', id, section: extra } : { name: 'lesson', id };
      break;
    case 'explainer':
    case 'exam':
    case 'lab':
      if (id && parts.length === 2) return { name: head, id };
      break;
    case 'time-machine':
      if (parts.length === 1) return { name: 'time-machine' };
      if ((id === 'map' || id === 'landscape' || id === 'compare') && parts.length === 2) return { name: 'time-machine', page: id };
      if (id && /^v\d+\.\d+$/.test(id) && parts.length === 2) return { name: 'time-machine', version: id };
      if (id === 'task' && extra && parts.length === 3) return { name: 'time-machine', view: 'task', task: extra };
      if (id === 'task' && extra && TM_VERSION.test(parts[3] ?? '') && parts.length === 4) return { name: 'time-machine', view: 'task', task: extra, version: parts[3] };
      if (id === 'compare' && extra && TM_VERSION.test(parts[3] ?? '') && TM_VERSION.test(parts[4] ?? '') && parts.length === 5)
        return { name: 'time-machine', view: 'compare', task: extra, version: parts[3], b: parts[4] };
      if (id === 'frame' && extra && TM_VERSION.test(parts[3] ?? '') && (parts.length === 4 || (parts.length === 5 && parts[4] === 'before')))
        return { name: 'time-machine', view: parts.length === 5 ? 'before' : 'frame', task: extra, version: parts[3] };
      break;
    case 'sandbox':
      if (parts.length === 1) return { name: 'sandbox' };
      if (id && parts.length === 2) return { name: 'sandbox', id };
      break;
    case 'about':
    case 'help':
      if (parts.length === 1) return { name: 'about' };
      if (id && parts.length === 2) return { name: 'about', page: id };
      if (id && extra && parts.length === 3) return { name: 'about', page: id, section: extra };
      break;
    case 'origami':
      if (id === 'models' && parts.length === 2) return { name: 'origami' };
      if (id === 'model' && extra && parts.length === 3) return { name: 'origami', slug: extra };
      break;
    case 'p':
      if (id && parts.length === 2) return { name: 'transfer', code: id };
      break;
    case 'course':
      if (id && parts.length === 2) return { name: 'course', id };
      break;
    case 'track':
      if (id && parts.length === 2) return { name: 'track', id };
      break;
    case 'workshop':
      if (id && parts.length === 2) return { name: 'workshop', id };
      if (id && (extra === 'run' || extra === 'host') && parts.length === 3) return { name: 'workshop', id, part: extra };
      break;
    case 'plan':
      if (id && extra && /^\d+$/.test(extra) && parts.length === 3) return { name: 'plan', id, n: Number(extra) };
      if (id && parts.length === 2) return { name: 'plan', id };
      break;
    case 'messages':
    case 'settings':
    case 'review':
    case 'courses':
    case 'professions':
    case 'projects':
    case 'workshops':
    case 'local-lab':
      if (parts.length === 1) return { name: head };
      break;
  }
  return { name: 'notfound', path };
}

/** The language-neutral path of a route: '/', '/lesson/x', '/time-machine/map'. */
export function routePath(r: Route): string {
  const e = encodeURIComponent;
  switch (r.name) {
    case 'home':
      return '/';
    case 'profession':
      return `/profession/${e(r.id)}`;
    case 'block':
      return `/block/${e(r.id)}`;
    case 'placement':
      return `/block/${e(r.id)}/placement`;
    case 'lesson':
      return r.section ? `/lesson/${e(r.id)}/${e(r.section)}` : `/lesson/${e(r.id)}`;
    case 'explainer':
      return `/explainer/${e(r.id)}`;
    case 'exam':
      return `/exam/${e(r.id)}`;
    case 'messages':
      return '/messages';
    case 'settings':
      return '/settings';
    case 'transfer':
      return `/p/${e(r.code)}`;
    case 'review':
      return '/review';
    case 'courses':
      return '/courses';
    case 'professions':
      return '/professions';
    case 'projects':
      return '/projects';
    case 'workshops':
      return '/workshops';
    case 'course':
      return `/course/${e(r.id)}`;
    case 'track':
      return `/track/${e(r.id)}`;
    case 'plan':
      return r.n ? `/plan/${e(r.id)}/${r.n}` : `/plan/${e(r.id)}`;
    case 'lab':
      return `/lab/${e(r.id)}`;
    case 'workshop':
      return `/workshop/${e(r.id)}${r.part ? `/${r.part}` : ''}`;
    case 'local-lab':
      return '/local-lab';
    case 'time-machine':
      if (r.view === 'task') return `/time-machine/task/${e(r.task ?? '')}${r.version ? `/${e(r.version)}` : ''}`;
      if (r.view === 'compare') return `/time-machine/compare/${e(r.task ?? '')}/${e(r.version ?? '')}/${e(r.b ?? '')}`;
      if (r.view === 'frame' || r.view === 'before') return `/time-machine/frame/${e(r.task ?? '')}/${e(r.version ?? '')}${r.view === 'before' ? '/before' : ''}`;
      return r.page ? `/time-machine/${r.page}` : r.version ? `/time-machine/${e(r.version)}` : '/time-machine';
    case 'sandbox':
      return r.id ? `/sandbox/${e(r.id)}` : '/sandbox';
    case 'about':
      return r.page ? `/about/${e(r.page)}${r.section ? `/${e(r.section)}` : ''}` : '/about';
    case 'origami':
      return r.slug ? `/origami/model/${e(r.slug)}` : '/origami/models';
    case 'notfound':
      return `/${r.path}`;
  }
}

type Mode = 'path' | 'hash';
let mode: Mode = 'path';

/** The standalone Time Machine routes by '#/' fragments: it is served from any folder. */
export function useHashRoutes(): void {
  mode = 'hash';
}

export function routeMode(): Mode {
  return mode;
}

/**
 * The address of a page on the host named by site-config.json's `offsite`,
 * when this copy of the site sends that page there, or null:
 * '/lesson/x/s?y=1' in 'en' → 'https://host/en/lesson/x/s?y=1'. The path is
 * language-neutral and may carry a query and a fragment.
 */
export function offsiteHref(path: string, l: Lang = currentLang()): string | null {
  const off = siteConfig().offsite;
  if (!off || mode === 'hash') return null;
  // Never send a page to the host that is already serving it.
  if (typeof location !== 'undefined' && location.origin === off.host) return null;
  const q = path.search(/[?#]/);
  const tail = q < 0 ? '' : path.slice(q);
  let clean = (q < 0 ? path : path.slice(0, q)).replace(/^\/+/, '').replace(/\/+$/, '');
  if (Object.hasOwn(ROUTE_ALIASES, clean)) clean = ROUTE_ALIASES[clean].replace(/^\/+/, '');
  let plain = clean;
  try {
    plain = decodeURI(clean);
  } catch {
    /* keep the address as written */
  }
  const covers = (p: string) => off.routes.some((r) => p === r || p.startsWith(`${r}/`));
  if (clean === '' || !(covers(clean) || covers(plain))) return null;
  return `${off.host}/${l}/${clean}${tail}`;
}

/** The other host's address of a prefixed address of this site ('/en/lesson/x?y'), or null. */
function offsiteOf(address: string): string | null {
  const q = address.search(/[?#]/);
  const { lang, rest } = splitLang(q < 0 ? address : address.slice(0, q));
  return lang ? offsiteHref(rest + (q < 0 ? '' : address.slice(q)), lang) : null;
}

/** Where the current address belongs when this copy sends its page to another host, or null. */
export function offsiteTarget(): string | null {
  if (mode === 'hash' || typeof location === 'undefined') return null;
  return offsiteOf(location.pathname + location.search + location.hash);
}

/** The address of a route in a language: '/ru/lesson/x', '/en/' (or '#/lesson/x' with hash routes). */
export function href(r: Route, l: Lang = currentLang()): string {
  const p = routePath(r);
  if (mode === 'hash') return `#${p}`;
  return offsiteHref(p, l) ?? `/${l}${p}`;
}

/** The language prefix of a path and the route path after it: '/en/lesson/x' → { lang: 'en', rest: '/lesson/x' }. */
export function splitLang(pathname: string): { lang: Lang | null; rest: string } {
  const m = /^\/([^/?#]+)(\/[^?#]*)?$/.exec(pathname);
  if (m && isLang(m[1])) return { lang: m[1], rest: m[2] && m[2] !== '' ? m[2] : '/' };
  return { lang: null, rest: pathname };
}

/** Every language prefix, for the link interceptor and the tests: ['/ru/', '/en/']. */
export const LANG_PREFIXES: readonly string[] = LANGS.map((l) => `/${l}/`);

/**
 * An internal link in the current language: '#/lesson/x?y=1' → '/ru/lesson/x?y=1'.
 * Other links (external, '#section', already prefixed) pass through, and so
 * does everything with hash routes.
 */
export function localHref(raw: string, l: Lang = currentLang()): string {
  if (mode === 'hash' || !raw.startsWith('#/')) return raw;
  const body = raw.slice(1);
  const q = body.search(/[?#]/);
  const path = q < 0 ? body : body.slice(0, q);
  const tail = q < 0 ? '' : body.slice(q);
  const clean = path.replace(/\/+$/, '');
  return offsiteHref(clean + tail, l) ?? `/${l}${clean === '' ? '/' : clean}${tail}`;
}

/** The query string of the current address, '?feature=crd' or ''. */
export function currentQuery(): string {
  if (typeof location === 'undefined') return '';
  if (mode === 'hash') {
    const i = location.hash.indexOf('?');
    return i < 0 ? '' : location.hash.slice(i);
  }
  return location.search;
}

/** The language the address names, or null when it has no prefix (hash routes never have one). */
export function locationLang(): Lang | null {
  if (mode === 'hash' || typeof location === 'undefined') return null;
  return splitLang(location.pathname).lang;
}

const ROUTE_EVENT = 'dt-route';

/** Opens an address of the site (from href() or localHref()); `replace` keeps the history entry. */
export function go(url: string, replace = false): void {
  if (mode === 'hash') {
    const target = url.startsWith('#') ? url : `#${url.replace(/^\/[^/]+/, '')}`;
    if (location.hash === target) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else if (replace) location.replace(target);
    else location.hash = target;
    return;
  }
  const next = localHref(url);
  // A page this copy sends to another host opens there.
  const away = /^https?:\/\//.test(next) ? next : offsiteOf(next);
  if (away) {
    if (replace) location.replace(away);
    else location.assign(away);
    return;
  }
  if (replace) history.replaceState(null, '', next);
  else if (location.pathname + location.search + location.hash !== next) history.pushState(null, '', next);
  window.dispatchEvent(new Event(ROUTE_EVENT));
}

export function navigate(r: Route, replace = false): void {
  go(href(r), replace);
}

/** Shows the current page again (a presenter toggle, a reloaded section). */
export function rerender(): void {
  window.dispatchEvent(new Event(mode === 'hash' ? 'hashchange' : ROUTE_EVENT));
}

/** The same page in another language: with path routes the address changes; the caller's onRoute sets the language. */
export function switchLangHref(l: Lang): string {
  if (typeof location === 'undefined') return `/${l}/`;
  const { rest } = splitLang(location.pathname);
  return `/${l}${rest}${location.search}${location.hash}`;
}

/**
 * The page part of a stored address, for comparing pages: '#/lesson/x/s',
 * '/en/lesson/x' and '/lesson/x' all give '/lesson/x' (the first two segments).
 */
export function routeKey(address: string): string {
  const path = address.replace(/^#/, '').split(/[?#]/)[0];
  return splitLang(path).rest.split('/').slice(0, 3).join('/');
}

/** The language-neutral path of the current address: '/lesson/x' (no query). */
export function currentPath(): string {
  if (typeof location === 'undefined') return '/';
  if (mode === 'hash') return location.hash.replace(/^#/, '').split('?')[0] || '/';
  return splitLang(location.pathname).rest;
}

export function currentRoute(): Route {
  if (mode === 'hash') return parseRoute(location.hash);
  return parseRoute(splitLang(location.pathname).rest);
}

/** Calls fn now and on every route change; returns the unsubscribe function. */
export function onRoute(fn: (r: Route) => void): () => void {
  const handler = () => fn(currentRoute());
  const events = mode === 'hash' ? ['hashchange'] : ['popstate', ROUTE_EVENT];
  for (const ev of events) window.addEventListener(ev, handler);
  handler();
  return () => {
    for (const ev of events) window.removeEventListener(ev, handler);
  };
}

/** Calls fn on every route change, not now (widgets that close or reset on leaving the page). */
export function onRouteChange(fn: () => void): () => void {
  const events = mode === 'hash' ? ['hashchange'] : ['popstate', ROUTE_EVENT];
  for (const ev of events) window.addEventListener(ev, fn);
  return () => {
    for (const ev of events) window.removeEventListener(ev, fn);
  };
}

/**
 * Clicks on links of the site open the page without reloading: a link whose
 * path starts with a language prefix, or an old '#/' link left in some text.
 * Links with a target, a download, a modifier key or another origin are left
 * to the browser.
 */
export function installLinkInterceptor(doc: Document = document): void {
  if (mode === 'hash') return;
  // A script or an old bookmarklet that sets location.hash = '#/<path>' opens that page.
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#/')) go(localHref(location.hash), true);
  });
  // Back and forward never show a page this copy sends to another host.
  window.addEventListener('popstate', () => {
    const away = offsiteTarget();
    if (away) location.replace(away);
  });
  doc.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const raw = a.getAttribute('href') ?? '';
    if (raw.startsWith('#/')) {
      e.preventDefault();
      go(localHref(raw));
      return;
    }
    if (raw.startsWith('#')) return;
    let url: URL;
    try {
      url = new URL(a.href, location.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin || splitLang(url.pathname).lang === null) return;
    // A link to the same page with only a fragment scrolls as the browser does.
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
    e.preventDefault();
    go(url.pathname + url.search + url.hash);
  });
}
