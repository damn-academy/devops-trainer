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
//
// The last settings read are kept in localStorage, so a page opened without
// a network behaves as it did online.
import { siteRoot } from './site-root';

export interface SiteConfig {
  feedbackUrl?: string;
  updateCheck?: boolean | string;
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
  return c;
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
