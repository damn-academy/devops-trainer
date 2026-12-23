// A copy of the site that sends some pages to another host: `offsite` in
// site-config.json (core/site-config.ts) and its handling in core/router.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { go, href, localHref, offsiteHref, offsiteTarget } from '../src/core/router';
import { parseSiteConfig, setSiteConfig } from '../src/core/site-config';

const MAIN = 'https://main.example';

function stubPage(origin: string, pathname = '/ru/', search = '', hash = '') {
  const loc = { origin, pathname, search, hash, assign: vi.fn(), replace: vi.fn() };
  const hist = { pushState: vi.fn(), replaceState: vi.fn() };
  vi.stubGlobal('location', loc);
  vi.stubGlobal('history', hist);
  vi.stubGlobal('window', { dispatchEvent: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() });
  return { loc, hist };
}

describe('offsite in site-config.json', () => {
  it('keeps an http(s) origin and cleaned route paths', () => {
    expect(parseSiteConfig({ offsite: { host: 'https://main.example/some/path', routes: ['/lesson/a/', ' course/b ', 'lesson/a', '', 7, 'x?y'] } })).toEqual({
      offsite: { host: MAIN, routes: ['lesson/a', 'course/b'] },
    });
  });

  it('drops a host that is not http(s), a missing list and an empty one', () => {
    expect(parseSiteConfig({ offsite: { host: 'javascript:alert(1)', routes: ['lesson/a'] } })).toEqual({});
    expect(parseSiteConfig({ offsite: { host: 'not a url', routes: ['lesson/a'] } })).toEqual({});
    expect(parseSiteConfig({ offsite: { host: MAIN } })).toEqual({});
    expect(parseSiteConfig({ offsite: { host: MAIN, routes: ['/', ''] } })).toEqual({});
    expect(parseSiteConfig({ offsite: 'lesson/a' })).toEqual({});
  });
});

describe('pages sent to another host', () => {
  beforeEach(() => {
    stubPage('https://copy.example');
    setSiteConfig({ offsite: { host: MAIN, routes: ['lesson/a', 'course/deep', 'block/b'] } });
  });
  afterEach(() => {
    setSiteConfig({});
    vi.unstubAllGlobals();
  });

  it('gives a listed route and the pages under it the other host', () => {
    expect(offsiteHref('/lesson/a', 'ru')).toBe(`${MAIN}/ru/lesson/a`);
    expect(offsiteHref('/lesson/a/lab?x=1#t', 'en')).toBe(`${MAIN}/en/lesson/a/lab?x=1#t`);
    expect(offsiteHref('/deep', 'ru')).toBe(`${MAIN}/ru/course/deep`);
    expect(offsiteHref('/lesson/ab', 'ru')).toBeNull();
    expect(offsiteHref('/block/b/placement', 'ru')).toBe(`${MAIN}/ru/block/b/placement`);
    expect(offsiteHref('/', 'ru')).toBeNull();
  });

  it('turns links to such pages into links to the other host and leaves the rest', () => {
    expect(href({ name: 'lesson', id: 'a' }, 'en')).toBe(`${MAIN}/en/lesson/a`);
    expect(href({ name: 'lesson', id: 'c' }, 'en')).toBe('/en/lesson/c');
    expect(href({ name: 'course', id: 'deep' }, 'ru')).toBe(`${MAIN}/ru/course/deep`);
    expect(localHref('#/lesson/a/theory?q=1', 'ru')).toBe(`${MAIN}/ru/lesson/a/theory?q=1`);
    expect(localHref('#/lesson/c', 'ru')).toBe('/ru/lesson/c');
  });

  it('opens such a page on the other host instead of showing it here', () => {
    const { loc, hist } = stubPage('https://copy.example');
    go('/ru/lesson/a');
    expect(loc.assign).toHaveBeenCalledWith(`${MAIN}/ru/lesson/a`);
    go(href({ name: 'block', id: 'b' }, 'en'), true);
    expect(loc.replace).toHaveBeenCalledWith(`${MAIN}/en/block/b`);
    expect(hist.pushState).not.toHaveBeenCalled();
    expect(hist.replaceState).not.toHaveBeenCalled();
    go('/ru/lesson/c');
    expect(hist.pushState).toHaveBeenCalledWith(null, '', '/ru/lesson/c');
  });

  it('names the other host for a direct visit to such a page', () => {
    stubPage('https://copy.example', '/en/lesson/a/lab', '?x=1');
    expect(offsiteTarget()).toBe(`${MAIN}/en/lesson/a/lab?x=1`);
    stubPage('https://copy.example', '/en/lesson/c');
    expect(offsiteTarget()).toBeNull();
  });

  it('does nothing on the host the pages are sent to, or without the setting', () => {
    stubPage(MAIN, '/ru/lesson/a');
    expect(offsiteTarget()).toBeNull();
    expect(href({ name: 'lesson', id: 'a' }, 'ru')).toBe('/ru/lesson/a');
    stubPage('https://copy.example', '/ru/lesson/a');
    setSiteConfig({});
    expect(offsiteTarget()).toBeNull();
    expect(href({ name: 'lesson', id: 'a' }, 'ru')).toBe('/ru/lesson/a');
  });
});
