import { afterEach, describe, expect, it } from 'vitest';
import { checkForUpdate, latestRelease, newer, RELEASES_URL } from '../src/core/site-version';
import { loadSiteConfig, parseSiteConfig, setSiteConfig } from '../src/core/site-config';

class MemoryStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}
const storage = new MemoryStorage();
(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = storage;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const releases = [
  { tag_name: 'dtlab-v0.9.0', html_url: 'x' },
  { tag_name: 'v0.3.0-rc.1', prerelease: true, html_url: 'rc' },
  { tag_name: 'v0.2.0', html_url: 'https://github.com/damn-academy/devops-trainer/releases/tag/v0.2.0' },
  { tag_name: 'v0.1.0', html_url: 'old' },
];

function fakeFetch(own: unknown, list: unknown = releases, calls: string[] = []): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/version.json')) return own === 404 ? new Response('', { status: 404 }) : json(own);
    if (own === 'offline') throw new TypeError('Failed to fetch');
    return json(list);
  }) as typeof fetch;
}

afterEach(() => {
  storage.m.clear();
  setSiteConfig({});
});

describe('platform version check', () => {
  it('compares versions as semver', () => {
    expect(newer('0.1.0', '0.2.0')).toBe(true);
    expect(newer('0.10.0', '0.9.0')).toBe(false);
    expect(newer('1.0.0-rc.1', '1.0.0')).toBe(true);
    expect(newer('1.0.0', '1.0.0')).toBe(false);
    expect(newer('dev', '1.0.0')).toBe(false);
  });

  it('takes the newest platform release, not dtlab or pre-releases', () => {
    expect(latestRelease(releases)?.version).toBe('0.2.0');
    expect(latestRelease({ version: 'v1.4.0', url: 'https://mirror.example/r' })).toEqual({ version: '1.4.0', url: 'https://mirror.example/r' });
    expect(latestRelease('garbage')).toBeNull();
  });

  it('offers a newer release to a self-hosted copy, once a day', async () => {
    const calls: string[] = [];
    const f = fakeFetch({ version: '0.1.0' }, releases, calls);
    const u = await checkForUpdate({ base: 'https://academy.example.com/', host: 'academy.example.com', now: 1000, fetch: f });
    expect(u).toEqual({ current: '0.1.0', latest: '0.2.0', url: 'https://github.com/damn-academy/devops-trainer/releases/tag/v0.2.0' });
    await checkForUpdate({ base: 'https://academy.example.com/', host: 'academy.example.com', now: 2000, fetch: f });
    expect(calls.filter((c) => c === RELEASES_URL)).toHaveLength(1);
  });

  it('stays quiet on damn.academy, on builds without version.json, when up to date, offline, or turned off', async () => {
    const base = 'https://academy.example.com/';
    expect(await checkForUpdate({ base, host: 'damn.academy', fetch: fakeFetch({ version: '0.1.0' }) })).toBeNull();
    expect(await checkForUpdate({ base, host: 'academy.example.com', fetch: fakeFetch(404) })).toBeNull();
    expect(await checkForUpdate({ base, host: 'academy.example.com', fetch: fakeFetch({ version: '0.2.0' }) })).toBeNull();
    storage.m.clear();
    expect(await checkForUpdate({ base, host: 'academy.example.com', fetch: (async () => { throw new TypeError('offline'); }) as typeof fetch })).toBeNull();
    setSiteConfig({ updateCheck: false });
    expect(await checkForUpdate({ base, host: 'academy.example.com', fetch: fakeFetch({ version: '0.1.0' }) })).toBeNull();
  });

  it('asks the address from site-config.json on a closed network', async () => {
    const calls: string[] = [];
    setSiteConfig({ updateCheck: 'https://files.corp.example/damn-academy/latest.json' });
    const u = await checkForUpdate({ base: 'https://a.corp.example/', host: 'a.corp.example', fetch: fakeFetch({ version: '0.1.0' }, { version: '0.1.1', url: 'https://files.corp.example/notes' }, calls) });
    expect(u?.latest).toBe('0.1.1');
    expect(calls).toContain('https://files.corp.example/damn-academy/latest.json');
  });
});

describe('site-config.json', () => {
  it('keeps only known fields', () => {
    expect(parseSiteConfig({ feedbackUrl: ' /api/feedback ', updateCheck: 'javascript:alert(1)', x: 1 })).toEqual({ feedbackUrl: '/api/feedback' });
    expect(parseSiteConfig(null)).toEqual({});
  });

  it('falls back to the last settings seen when the network is gone', async () => {
    const real = globalThis.fetch;
    try {
      globalThis.fetch = (async () => json({ feedbackUrl: '/api/feedback', updateCheck: false })) as typeof fetch;
      expect(await loadSiteConfig('https://a.example/')).toEqual({ feedbackUrl: '/api/feedback', updateCheck: false });
      globalThis.fetch = (async () => { throw new TypeError('offline'); }) as typeof fetch;
      setSiteConfig({});
      expect(await loadSiteConfig('https://a.example/')).toEqual({ feedbackUrl: '/api/feedback', updateCheck: false });
      globalThis.fetch = (async () => new Response('', { status: 404 })) as typeof fetch;
      expect(await loadSiteConfig('https://a.example/')).toEqual({});
    } finally {
      globalThis.fetch = real;
    }
  });
});
