// @vitest-environment jsdom
// The Projects section: the academy's open tools (the Kubernetes Time Machine)
// shown on home and on #/projects, apart from professions and courses.
import { afterEach, describe, expect, it } from 'vitest';
import { projectsPage } from '../src/app/courses-page';
import { homePage } from '../src/app/home';
import { routeNeeds } from '../src/app/route-needs';
import { setLang } from '../src/core/i18n';
import { productById, visibleProducts } from '../src/core/products';
import { href, localHref, parseRoute } from '../src/core/router';

afterEach(() => {
  setLang('ru');
  sessionStorage.clear();
});

describe('the Projects section', () => {
  it('has its own address, painted from the manifest', () => {
    expect(parseRoute(localHref('#/projects'))).toEqual({ name: 'projects' });
    expect(href({ name: 'projects' })).toBe(localHref('#/projects'));
    expect(routeNeeds({ name: 'projects' }, { lessonBlock: () => undefined })).toEqual({ kind: 'manifest' });
  });

  it('shows the Time Machine, which is no longer hidden', () => {
    expect(productById('time-machine')?.hidden).toBeFalsy();
    expect(visibleProducts('tool').map((p) => p.id)).toEqual(['time-machine']);
  });

  for (const lang of ['ru', 'en'] as const) {
    it(`lists the Time Machine on home and on the projects page in ${lang}`, () => {
      setLang(lang);
      const home = homePage().el;
      const section = home.querySelector('.catalog-projects')!;
      expect(section.querySelector('h2')?.textContent).toBe(lang === 'ru' ? 'Проекты' : 'Projects');
      expect([...section.querySelectorAll('a.catalog-tile')].map((a) => a.getAttribute('href'))).toEqual([localHref('#/time-machine')]);
      // The courses shelf keeps only courses.
      expect(home.querySelector('.catalog-shelf a.catalog-tile[href$="/time-machine"]')).toBeNull();
      const page = projectsPage().el;
      expect(page.querySelector('h1')?.textContent).toBe(lang === 'ru' ? 'Проекты' : 'Projects');
      expect([...page.querySelectorAll('a.catalog-tile')].map((a) => a.getAttribute('href'))).toEqual([localHref('#/time-machine')]);
      expect(page.textContent).toContain(productById('time-machine')!.card![lang]);
    });
  }
});
