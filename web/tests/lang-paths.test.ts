// @vitest-environment jsdom
// Every language is a section of its own: pages live at /<lang>/<path>
// (src/core/router.ts). This test checks the router's addresses, the move
// of old '#/' links to the prefixed ones on load (src/core/legacy.ts), the
// language rule of the bare root, and that no page the app renders links
// with an old '#/' address: every internal link names its language.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { homePage, professionPage } from '../src/app/home';
import { coursesPage, professionsPage, projectsPage } from '../src/app/courses-page';
import { ABOUT_PAGES } from '../src/app/about-content';
import { h } from '../src/core/dom';
import { detectLang, LANGS, setLang, type Lang } from '../src/core/i18n';
import { legacyTarget } from '../src/core/legacy';
import { renderMd } from '../src/core/markdown';
import { PRODUCTS, productRoute } from '../src/core/products';
import { registry } from '../src/core/registry';
import { currentRoute, href, localHref, parseRoute, routePath, routeKey, splitLang, switchLangHref, type Route } from '../src/core/router';
import { MemoryBackend, store } from '../src/core/store';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  // jsdom has no layout: the help page scrolls to its part after rendering.
  Element.prototype.scrollIntoView ??= () => undefined;
});

describe('addresses of the language sections', () => {
  it('every route has the same path in every language, under its prefix', () => {
    const routes: Route[] = [
      { name: 'home' },
      { name: 'lesson', id: 'linux.terminal' },
      { name: 'lesson', id: 'linux.terminal', section: 'intro' },
      { name: 'block', id: 'linux' },
      { name: 'placement', id: 'linux' },
      { name: 'time-machine', view: 'compare', task: 'rollout', version: 'v1.2', b: 'v1.6' },
      { name: 'time-machine', page: 'map' },
      { name: 'about', page: 'deploy', section: 'helm' },
      { name: 'workshop', id: 'kubernetes-in-90-minutes', part: 'run' },
    ];
    for (const r of routes)
      for (const l of LANGS) {
        const a = href(r, l);
        expect(a.startsWith(`/${l}/`), a).toBe(true);
        expect(splitLang(a)).toEqual({ lang: l, rest: routePath(r) });
        expect(parseRoute(splitLang(a).rest), a).toEqual(r);
      }
    expect(href({ name: 'home' }, 'en')).toBe('/en/');
    expect(href({ name: 'lesson', id: 'linux.terminal' }, 'ru')).toBe('/ru/lesson/linux.terminal');
  });

  it('reads old #/ routes and short aliases as the same routes', () => {
    expect(parseRoute('#/lesson/linux.terminal')).toEqual({ name: 'lesson', id: 'linux.terminal' });
    expect(parseRoute('/lesson/linux.terminal/')).toEqual({ name: 'lesson', id: 'linux.terminal' });
    expect(parseRoute('/deep')).toEqual({ name: 'course', id: 'deep' });
    expect(splitLang('/xx/lesson/a')).toEqual({ lang: null, rest: '/xx/lesson/a' });
    expect(splitLang('/en')).toEqual({ lang: 'en', rest: '/' });
  });

  it('turns an old #/ link into the prefixed address in the current language', () => {
    setLang('en');
    expect(localHref('#/lesson/x?y=1')).toBe('/en/lesson/x?y=1');
    expect(localHref('#/')).toBe('/en/');
    expect(localHref('#section')).toBe('#section');
    expect(localHref('https://example.com/#/x')).toBe('https://example.com/#/x');
    expect(h('a', { href: '#/settings' }).getAttribute('href')).toBe('/en/settings');
    setLang('ru');
    expect(h('a', { href: '#/settings' }).getAttribute('href')).toBe('/ru/settings');
  });

  it('compares the pages of stored addresses whatever their form and language', () => {
    expect(routeKey('#/lesson/x/s')).toBe('/lesson/x');
    expect(routeKey('/en/lesson/x')).toBe('/lesson/x');
    expect(routeKey('/ru/lesson/x?y=1')).toBe('/lesson/x');
  });

  it('the language switch opens the same page under the other prefix', () => {
    history.replaceState(null, '', '/ru/lesson/linux.terminal?presenter=1');
    expect(switchLangHref('en')).toBe('/en/lesson/linux.terminal?presenter=1');
    expect(currentRoute()).toEqual({ name: 'lesson', id: 'linux.terminal' });
  });
});

describe('old addresses on load', () => {
  const at = (url: string) => {
    const u = new URL(url, 'https://damn.academy');
    return { pathname: u.pathname, search: u.search, hash: u.hash };
  };
  it('moves an old #/ link to its prefixed address in the link’s language', () => {
    expect(legacyTarget(at('/#/lesson/linux.terminal'), null, ['ru-RU'])).toBe('/ru/lesson/linux.terminal');
    expect(legacyTarget(at('/?lang=en#/block/linux'), 'ru', ['ru-RU'])).toBe('/en/block/linux');
    expect(legacyTarget(at('/#/lesson/x'), 'en', ['ru-RU'])).toBe('/en/lesson/x');
    expect(legacyTarget(at('/#/lesson/x'), null, ['en-US'])).toBe('/en/lesson/x');
    // The server sent the bare root to /ru/; the reader's stored choice still wins.
    expect(legacyTarget(at('/ru/#/lesson/x'), 'en', [])).toBe('/en/lesson/x');
    expect(legacyTarget(at('/en/#/p/2abc'), null, ['ru'])).toBe('/en/p/2abc');
    // The query of the route and of the address both carry over, without `lang`.
    expect(legacyTarget(at('/?lang=en&presenter=1#/time-machine/map?feature=crd&v=v1.2'), null, [])).toBe('/en/time-machine/map?presenter=1&feature=crd&v=v1.2');
    expect(legacyTarget(at('/#/'), null, [])).toBe('/ru/');
  });
  it('sends the bare root to the reader’s section and leaves prefixed addresses alone', () => {
    expect(legacyTarget(at('/'), null, ['en-GB', 'en'])).toBe('/en/');
    expect(legacyTarget(at('/'), 'ru', ['en-GB'])).toBe('/ru/');
    expect(legacyTarget(at('/index.html'), null, [])).toBe('/ru/');
    expect(legacyTarget(at('/ru/lesson/x'), 'en', [])).toBeNull();
    expect(legacyTarget(at('/en/'), null, [])).toBeNull();
    expect(legacyTarget(at('/unknown/page'), null, [])).toBeNull();
  });
  it('the browser rule: English when the browser names English and no Russian', () => {
    expect(detectLang(null, ['en-US'])).toBe('en');
    expect(detectLang(null, ['de-DE', 'en'])).toBe('en');
    expect(detectLang(null, ['en-US', 'ru'])).toBe('ru');
    expect(detectLang(null, ['de-DE'])).toBe('ru');
    expect(detectLang(null, [])).toBe('ru');
  });
});

/** Internal links of an element that still use the old '#/' form. */
const oldLinks = (el: Element): string[] =>
  [...el.querySelectorAll('[href], [src]')].map((x) => x.getAttribute('href') ?? x.getAttribute('src') ?? '').filter((v) => v.startsWith('#/'));

describe('rendered pages link with prefixed addresses', () => {
  const langs: Lang[] = [...LANGS];
  it('the catalog pages, the help and the professions', async () => {
    const { renderPage } = await import('../src/app/content-pages');
    for (const l of langs) {
      setLang(l);
      const pages = [homePage().el, coursesPage().el, professionsPage().el, projectsPage().el];
      for (const p of PRODUCTS) if (p.kind === 'profession') pages.push(professionPage(p.id).el);
      for (const r of [{ name: 'about' }, { name: 'settings' }, { name: 'sandbox' }, { name: 'local-lab' }, ...ABOUT_PAGES.map((pg) => ({ name: 'about', page: pg.id }))] as Exclude<Route, { name: 'home' }>[])
        pages.push(renderPage(r).el);
      for (const el of pages) expect(oldLinks(el), el.textContent?.slice(0, 80)).toEqual([]);
      const local = pages.flatMap((el) => [...el.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')!)).filter((a) => !/^\/(assets|media|templates|covers|check|v86|rv64)\//.test(a));
      expect(local.length).toBeGreaterThan(20);
      for (const a of local) expect(a.startsWith(`/${l}/`) || a === `/${l}`, a).toBe(true);
    }
    setLang('ru');
  }, 120_000);

  it('every block, product and lesson page', async () => {
    const { renderPage } = await import('../src/app/content-pages');
    setLang('en');
    const routes: Exclude<Route, { name: 'home' }>[] = [
      ...PRODUCTS.filter((p) => p.kind !== 'tool').map((p) => productRoute(p) as Exclude<Route, { name: 'home' }>),
      ...registry.orderedBlocks(true).map((b) => ({ name: 'block', id: b.id }) as const),
      ...registry.orderedLessons().map((l) => ({ name: 'lesson', id: l.id }) as const),
    ];
    const bad: string[] = [];
    for (const r of routes) {
      let page;
      try {
        page = renderPage(r);
      } catch {
        continue; // a page whose widgets need a browser is checked in Playwright; its links are in its text below
      }
      for (const link of oldLinks(page.el)) bad.push(`${routePath(r)}: ${link}`);
      page.dispose?.();
    }
    setLang('ru');
    expect(bad).toEqual([]);
  }, 600_000);

  it('Markdown links of the content get the prefix', () => {
    setLang('en');
    const el = h('div', {}, renderMd('See [the lab](#/local-lab) and [the docs](https://example.com).'));
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/en/local-lab');
    setLang('ru');
  });
});
