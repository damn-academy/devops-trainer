import { bi, t } from '../core/i18n';
import { h } from '../core/dom';
import { PRODUCTS } from '../core/products';
import { setTitle, type Page } from './common';
import { categoryFilter, courseCatalog, inCategory, savedCategory } from './course-catalog';
import { productTile } from './home';
import { COURSES_LEDE, PROFESSIONS_LEDE, PROJECTS_LEDE, WORKSHOPS_LEDE } from './page-texts';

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

export function projectsPage(): Page {
  setTitle(t(bi('Проекты', 'Projects')));
  return { el: h('div.courses-page.projects-page', {},
    h('nav.crumbs', {}, h('a', { href: '#/' }, t(bi('Начало', 'Start'))), ' › ', t(bi('Проекты', 'Projects'))),
    h('h1', {}, t(bi('Проекты', 'Projects'))),
    h('p.lede', {}, t(PROJECTS_LEDE)),
    h('ul.catalog-grid.bento', {}, ...PRODUCTS.filter(p => p.kind === 'tool' && !p.hidden).map(p => productTile(p, 'w')))) };
}

export function workshopsPage(): Page {
  setTitle(t(bi('Воркшопы', 'Workshops')));
  const workshops = PRODUCTS.filter(p => p.kind === 'workshop' && !p.hidden);
  const tiles = (list: typeof workshops) => h('ul.catalog-grid.bento', {}, ...list.map(p => productTile(p, 'w')));
  const grid = h('div.catalog-filtered', {});
  const filter = categoryFilter(workshops, savedCategory(), (c) => grid.replaceChildren(tiles(inCategory(workshops, c))));
  // With one category there is no filter, so a category saved on another page must not hide workshops.
  grid.append(tiles(filter ? inCategory(workshops, savedCategory()) : workshops));
  return { el: h('div.courses-page.workshops-page', {},
    h('nav.crumbs', {}, h('a', { href: '#/' }, t(bi('Начало', 'Start'))), ' › ', t(bi('Воркшопы', 'Workshops'))),
    h('h1', {}, t(bi('Воркшопы', 'Workshops'))),
    h('p.lede', {}, t(WORKSHOPS_LEDE)),
    filter,
    grid) };
}
