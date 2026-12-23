// Settings of this copy of the course that its operator changes without
// rebuilding the site: `site-config.json` next to index.html. The Helm chart
// deploy/damn-academy renders it from its values; the copy in this repository
// (web/public/site-config.json) is `{}`, which keeps the build-time defaults.
//
//   feedbackUrl   where learners' reports go ("" turns sending off);
//                 when absent, VITE_FEEDBACK_URL of the build
//   updateCheck   false: never look for a newer release; a URL: where to
//                 look (a GitHub releases API address or a JSON file
//                 {"version": "1.2.3", "url": "..."} on the company's network)
//   offsite       pages this copy sends to another host, for a copy of the
//                 site that does not serve every page itself:
//                 {"host": "https://damn.academy", "routes": ["lesson/x", "course/y"]}.
//                 A route covers its own address and everything under it
//                 (lesson/x covers lesson/x/<section>); links to such pages
//                 point to the host, and opening one goes there
//                 (core/router.ts, offsiteHref)
//
// The last settings read are kept in localStorage, so a page opened without
// a network behaves as it did online.
import { siteRoot } from './site-root';

export interface Offsite {
  /** The origin the pages open on: 'https://damn.academy'. */
  host: string;
  /** Route paths without the language prefix: 'lesson/x', 'course/y'. */
  routes: string[];
}

export interface SiteConfig {
  feedbackUrl?: string;
  updateCheck?: boolean | string;
  offsite?: Offsite;
}

const KEY = 'dt.site-config';
let current: SiteConfig = {};

/** Keeps only the known fields of the right types. */
export function parseSiteConfig(raw: unknown): SiteConfig {
  const c: SiteConfig = {};
  if (!raw || typeof raw !== 'object') return c;
  const r = raw as Record<string, unknown>;
  if (typeof r.feedbackUrl === 'string') c.feedbackUrl = r.feedbackUrl.trim();
  if (typeof r.updateCheck === 'boolean') c.updateCheck = r.updateCheck;
  else if (typeof r.updateCheck === 'string' && /^https?:\/\//.test(r.updateCheck)) c.updateCheck = r.updateCheck;
  const offsite = parseOffsite(r.offsite);
  if (offsite) c.offsite = offsite;
  return c;
}

/** An http(s) origin and route paths cleaned of slashes; nothing when either is missing. */
function parseOffsite(raw: unknown): Offsite | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  if (typeof o.host !== 'string' || !Array.isArray(o.routes)) return undefined;
  let host: string;
  try {
    const u = new URL(o.host.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
    host = u.origin;
  } catch {
    return undefined;
  }
  const routes = o.routes
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.trim().replace(/^\/+/, '').replace(/\/+$/, ''))
    .filter((x) => x !== '' && !/[?#\s]/.test(x));
  return routes.length ? { host, routes: [...new Set(routes)] } : undefined;
}

export function siteConfig(): SiteConfig {
  return current;
}

/** For tests and for loadSiteConfig. */
export function setSiteConfig(c: SiteConfig): void {
  current = c;
}

/** Reads site-config.json; on any failure keeps the last settings this browser saw. */
export async function loadSiteConfig(base: string = siteRoot(), timeoutMs = 3000): Promise<SiteConfig> {
  try {
    const r = await fetch(new URL('site-config.json', base), { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    if (r.status === 404) current = {};
    else if (!r.ok) throw new Error(String(r.status));
    else current = parseSiteConfig(await r.json());
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      /* storage may be off */
    }
  } catch {
    try {
      current = parseSiteConfig(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    } catch {
      current = {};
    }
  }
  return current;
}
