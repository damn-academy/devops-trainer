// @vitest-environment jsdom
// The Workshops section: its own address /<lang>/workshops, a tab in the top
// bar after Courses, and a page that lists the visible workshops.
import { afterEach, describe, expect, it } from 'vitest';
import { workshopsPage } from '../src/app/courses-page';
import { routeNeeds } from '../src/app/route-needs';
import { setLang } from '../src/core/i18n';
import { visibleProducts } from '../src/core/products';
import { href, parseRoute, routePath } from '../src/core/router';

afterEach(() => {
  setLang('ru');
  sessionStorage.clear();
});

describe('the Workshops section', () => {
  it('has its own address, painted from the manifest', () => {
    expect(parseRoute('/workshops')).toEqual({ name: 'workshops' });
    expect(routePath({ name: 'workshops' })).toBe('/workshops');
    expect(routeNeeds({ name: 'workshops' }, { lessonBlock: () => undefined })).toEqual({ kind: 'manifest' });
  });

  for (const lang of ['ru', 'en'] as const) {
    it(`lists every visible workshop, Kubernetes in 90 minutes among them, in ${lang}`, () => {
      setLang(lang);
      const page = workshopsPage().el;
      expect(page.querySelector('h1')?.textContent).toBe(lang === 'ru' ? 'Воркшопы' : 'Workshops');
      expect(page.querySelector('p.lede')?.textContent).toMatch(lang === 'ru' ? /^Воркшоп — занятие на одну тему/ : /^A workshop is a session on one topic/);
      const links = [...page.querySelectorAll('a.catalog-tile')].map((a) => a.getAttribute('href'));
      expect(links).toEqual(visibleProducts('workshop').map((p) => href({ name: 'workshop', id: p.id })));
      expect(links).toContain(href({ name: 'workshop', id: 'kubernetes-in-90-minutes' }));
    });
  }

  it('ignores a category saved on another page when there is nothing to filter', () => {
    sessionStorage.setItem('dt.catalogCategory', 'languages');
    const page = workshopsPage().el;
    expect(page.querySelectorAll('a.catalog-tile').length).toBe(visibleProducts('workshop').length);
  });
});
