import { bi, t } from '../core/i18n';
import { h } from '../core/dom';
import { PRODUCTS } from '../core/products';
import { setTitle, type Page } from './common';
import { categoryFilter, courseCatalog, inCategory, savedCategory } from './course-catalog';
import { productTile } from './home';
import { COURSES_LEDE, PROFESSIONS_LEDE } from './page-texts';

export function coursesPage(): Page {
  setTitle(t(bi('Курсы', 'Courses')));
  const courses = PRODUCTS.filter(p => p.kind === 'course' && !p.hidden);
  const grid = h('div.catalog-filtered', {}, courseCatalog(inCategory(courses, savedCategory()), productTile));
  const filter = categoryFilter(courses, savedCategory(), (c) => grid.replaceChildren(courseCatalog(inCategory(courses, c), productTile)));
  return { el: h('div.courses-page', {},
    h('nav.crumbs', {}, h('a', { href: '#/' }, t(bi('Начало', 'Start'))), ' › ', t(bi('Курсы', 'Courses'))),
    h('h1', {}, t(bi('Курсы', 'Courses'))),
    h('p.lede', {}, t(COURSES_LEDE)),
    filter,
    grid) };
}

export function professionsPage(): Page {
  setTitle(t(bi('Профессии', 'Professions')));
  return { el: h('div.courses-page', {},
    h('nav.crumbs', {}, h('a', { href: '#/' }, t(bi('Начало', 'Start'))), ' › ', t(bi('Профессии', 'Professions'))),
    h('h1', {}, t(bi('Профессии', 'Professions'))),
    h('p.lede', {}, t(PROFESSIONS_LEDE)),
    h('ul.catalog-grid.bento', {}, ...PRODUCTS.filter(p => p.kind === 'profession' && !p.hidden).map(p => productTile(p, 'hero')))) };
}
