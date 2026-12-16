// The shell of the standalone Kubernetes Time Machine: a top bar with the
// Time Machine's own pages, the language and the theme, and the page outlet.
// Every route outside #/time-machine opens the timeline.

import { clear, h, icon } from '../core/dom';
import { bi, lang, onLangChange, setLang, t, UI, type Bi } from '../core/i18n';
import { href, onRoute, type Route } from '../core/router';
import type { Page } from '../app/page-head';
import { getTheme, setTheme, shownTheme } from '../app/theme';
import { timeMachinePage, versionPage, TOOL_TITLE } from '../blocks/time-machine/pages';
import { featureMapPage } from '../blocks/time-machine/pages/map';
import { landscapePage } from '../blocks/time-machine/pages/landscape';
import { comparePage as versionsComparePage } from '../blocks/time-machine/pages/compare';
import { comparePage as taskComparePage, framePage, taskPage } from '../blocks/time-machine/tasks/page';

type TMRoute = Extract<Route, { name: 'time-machine' }>;

const SOURCE = 'https://github.com/damn-academy/k8s-time-machine';

function render(r: TMRoute): Page {
  if (r.view === 'task') return taskPage(r.task ?? '', r.version);
  if (r.view === 'compare') return taskComparePage(r.task ?? '', r.version ?? '', r.b ?? '');
  if (r.view === 'frame' || r.view === 'before') return framePage(r.task ?? '', r.version ?? '', r.view === 'before');
  if (r.page === 'map') return featureMapPage();
  if (r.page === 'landscape') return landscapePage();
  if (r.page === 'compare') return versionsComparePage();
  return r.version ? versionPage(r.version) : timeMachinePage();
}

/** Which item of the top bar the route belongs to. */
function section(r: TMRoute): TMRoute['page'] | 'versions' {
  return r.page ?? 'versions';
}

function topBar(r: TMRoute): HTMLElement {
  const here = section(r);
  const nav = (to: TMRoute, id: ReturnType<typeof section>, label: Bi) =>
    h('a.nav-link', { href: href(to), 'aria-current': here === id ? 'page' : undefined }, h('span', {}, t(label)));
  const themeBtn = h('button.icon-btn', { type: 'button', 'aria-label': t(UI.theme), title: t(UI.theme) }, icon(shownTheme() === 'dark' ? 'moon' : 'sun'));
  themeBtn.addEventListener('click', () => {
    const next = getTheme() === 'auto' ? (shownTheme() === 'dark' ? 'light' : 'dark') : getTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    themeBtn.replaceChildren(icon(next === 'dark' ? 'moon' : 'sun'));
  });
  const langBtn = h(
    'div.lang-switch',
    { role: 'group', 'aria-label': t(UI.language) },
    ...(['ru', 'en'] as const).map((l) => h('button', { type: 'button', 'aria-pressed': lang() === l ? 'true' : 'false', onclick: () => setLang(l) }, l.toUpperCase())),
  );
  return h(
    'header.topbar',
    {},
    h('a.brand', { href: href({ name: 'time-machine' }) }, h('span.brand-mark', { 'aria-hidden': 'true' }, icon('cube')), h('span', {}, t(TOOL_TITLE))),
    h(
      'nav.topnav',
      {},
      nav({ name: 'time-machine' }, 'versions', bi('Версии', 'Versions')),
      nav({ name: 'time-machine', page: 'map' }, 'map', bi('Карта функциональности', 'Functionality map')),
      nav({ name: 'time-machine', page: 'compare' }, 'compare', bi('Сравнение версий', 'Compare versions')),
      nav({ name: 'time-machine', page: 'landscape' }, 'landscape', bi('Проекты cloud native', 'Cloud native landscape')),
    ),
    h('div.top-tools', {}, langBtn, themeBtn),
  );
}

export function startTimeMachine(root: HTMLElement): void {
  let page: Page | null = null;
  let route: TMRoute = { name: 'time-machine' };
  const header = h('div.top');
  if (typeof ResizeObserver !== 'undefined')
    new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', `${Math.ceil(header.getBoundingClientRect().height)}px`)).observe(header);
  const main = h('main.page', { id: 'main', tabindex: -1 });
  const footer = h('footer.foot');
  root.append(h('a.skip', { href: '#main', onclick: (e: Event) => (e.preventDefault(), main.focus()) }, t(bi('К содержанию', 'Skip to content'))), header, main, footer);

  const show = (r: TMRoute, keepScroll = false): void => {
    route = r;
    page?.dispose?.();
    page = render(r);
    clear(header);
    header.append(topBar(r));
    clear(main);
    main.append(page.el);
    footer.replaceChildren(
      h(
        'p.foot-links',
        {},
        t(bi('Машина времени Kubernetes из курсов ', 'The Kubernetes Time Machine of ')),
        h('a', { href: 'https://damn.academy', rel: 'noopener' }, 'damn.academy'),
        ' · ',
        h('a', { href: SOURCE, rel: 'noopener' }, t(bi('Исходный код и установка', 'Source and installation'))),
      ),
    );
    if (!keepScroll) requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  };
  onRoute((r) => {
    if (r.name !== 'time-machine') location.replace('#/time-machine');
    else show(r);
  });
  onLangChange(() => show(route, true));
}
