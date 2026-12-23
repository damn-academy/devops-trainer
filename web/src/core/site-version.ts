// "A newer version is available" for self-hosted copies of the course.
//
// A release image of the site (deploy/damn-academy) serves version.json with
// the version it was built from. The page compares it with the newest
// release of the platform, at most once a day, and the footer says when a
// newer one is out. damn.academy itself builds from main and serves no
// version.json, so it never asks. Without a network, or with
// `updateCheck: false` in site-config.json, nothing is shown.

import { siteConfig } from './site-config';
import { siteRoot } from './site-root';

export const RELEASES_URL = 'https://api.github.com/repos/damn-academy/devops-trainer/releases?per_page=30';
const CACHE_KEY = 'dt.update-check';
const DAY = 86_400_000;
const OWN_HOSTS = new Set(['damn.academy', 'www.damn.academy']);

export interface Update {
  current: string;
  latest: string;
  url: string;
}

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

/** Whether version b is newer than a (semver; a pre-release is older than its release). */
export function newer(a: string, b: string): boolean {
  const x = SEMVER.exec(a.trim());
  const y = SEMVER.exec(b.trim());
  if (!x || !y) return false;
  for (let i = 1; i <= 3; i++) {
    const d = Number(y[i]) - Number(x[i]);
    if (d !== 0) return d > 0;
  }
  if (x[4] && !y[4]) return true;
  if (!x[4] || !y[4]) return false;
  return y[4] > x[4];
}

interface Release {
  tag_name?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
}

/** The newest platform release (tags v1.2.3; dtlab-v* and pre-releases are skipped) from the GitHub API or a {version, url} file. */
export function latestRelease(data: unknown): { version: string; url: string } | null {
  if (data && !Array.isArray(data) && typeof data === 'object') {
    const d = data as { version?: unknown; url?: unknown };
    if (typeof d.version === 'string' && SEMVER.test(d.version)) return { version: d.version.replace(/^v/, ''), url: typeof d.url === 'string' ? d.url : '' };
    return null;
  }
  if (!Array.isArray(data)) return null;
  let best: { version: string; url: string } | null = null;
  for (const r of data as Release[]) {
    if (!r || r.draft || r.prerelease || typeof r.tag_name !== 'string' || !/^v\d+\.\d+\.\d+$/.test(r.tag_name)) continue;
    const version = r.tag_name.slice(1);
    if (!best || newer(best.version, version)) best = { version, url: typeof r.html_url === 'string' ? r.html_url : '' };
  }
  return best;
}

function cached(source: string, now: number): { version: string; url: string } | null | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; source: string; latest: { version: string; url: string } | null } | null;
    if (c && c.source === source && now - c.at < DAY) return c.latest;
  } catch {
    /* no cache */
  }
  return undefined;
}

/** The update to offer, or null: not a release build, our own site, checks off, offline, or up to date. */
export async function checkForUpdate(opts: { base?: string; host?: string; now?: number; fetch?: typeof fetch } = {}): Promise<Update | null> {
  const f = opts.fetch ?? fetch;
  const host = opts.host ?? location.hostname;
  const now = opts.now ?? Date.now();
  const check = siteConfig().updateCheck;
  if (OWN_HOSTS.has(host) || check === false) return null;
  try {
    const own = await f(new URL('version.json', opts.base ?? siteRoot()), { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!own.ok) return null;
    const current = ((await own.json()) as { version?: unknown }).version;
    if (typeof current !== 'string' || !SEMVER.test(current)) return null;
    const source = typeof check === 'string' ? check : RELEASES_URL;
    let latest = cached(source, now);
    if (latest === undefined) {
      const r = await f(source, { headers: { Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000) });
      if (!r.ok) return null;
      latest = latestRelease(await r.json());
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ at: now, source, latest }));
      } catch {
        /* storage may be off */
      }
    }
    if (!latest || !newer(current, latest.version)) return null;
    return { current: current.replace(/^v/, ''), latest: latest.version, url: latest.url || 'https://github.com/damn-academy/devops-trainer/releases' };
  } catch {
    return null;
  }
}
