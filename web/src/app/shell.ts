import { loadDraft, saveDraft } from '../engine/trainers/storage';
import { mountFeedback } from '../engine/feedback/ui';
// The app shell: top bar (course name, professions, courses, sandbox, review;
// then the tools: messages, settings, help, progress, language, theme), the weekly "export or sign in" line, and the page outlet.

import { clear, h, icon } from '../core/dom';
import { bi, lang, LANGS, onLangChange, setLang, t, UI } from '../core/i18n';
import { blocksLoaded, itemLoaded, loadBlocks, loadItem, loadRegistry, registry } from '../core/registry';
import { productById } from '../core/products';
import { withRetry } from '../core/retry';
import { mirrorHint } from '../core/chunk-load';
import { helpParagraph } from './network-notice';
import { currentQuery, go, href, locationLang, onRoute, switchLangHref, type Route } from '../core/router';
import { store } from '../core/store';
import { checkForUpdate, type Update } from '../core/site-version';
import type { Page } from './common';
import { exportProgressFile, importProgressFile } from './progress-io';
import { helpLink } from './help';
import { coursesPage, professionsPage, projectsPage, workshopsPage } from './courses-page';
import { homePage, professionPage } from './home';
import { trackPage } from './track-page';
import { movedHash, routeNeeds, type Need } from './route-needs';
import { getTheme, setTheme, shownTheme } from './theme';

type ContentPages = typeof import('./content-pages');
let contentPages: ContentPages | null = null;

const needOf = (r: Route): Need => routeNeeds(r, { lessonBlock: (id) => registry.lessons.get(id)?.block });

/** Whether everything the page needs is already downloaded. */
function ready(need: Need): boolean {
  if (need.kind === 'manifest') return true;
  if (!contentPages) return false;
  if (need.kind === 'pages') return true;
  if (need.kind === 'blocks') return blocksLoaded(need.blocks);
  if (need.kind === 'item') return itemLoaded(need.id);
  return registry.complete;
}

/** The code of the content pages and the part of the course the page needs; each chunk download is retried. */
async function loadContent(need: Need): Promise<void> {
  const content =
    need.kind === 'blocks' ? loadBlocks(need.blocks) : need.kind === 'item' ? loadItem(need.id) : need.kind === 'all' ? loadRegistry() : Promise.resolve();
  const [pages] = await Promise.all([withRetry(() => import('./content-pages')), content]);
  contentPages = pages;
}

/** Pages that paint from the manifest alone. */
function manifestPage(r: Route): Page {
  if (r.name === 'profession') return professionPage(r.id);
  if (r.name === 'track') return trackPage(r.id);
  if (r.name === 'professions') return professionsPage();
  if (r.name === 'courses') return coursesPage();
  if (r.name === 'projects') return projectsPage();
  if (r.name === 'workshops') return workshopsPage();
  return homePage();
}

function topBar(current: Route): HTMLElement {
  // The check of a course module belongs to Courses, not to Professions.
  // A course's block page belongs to Courses too (personas C1 round 2: #/block/cozystack-app-teams lit up Professions).
  const courseExam = (current.name === 'exam' && productById(registry.exams.get(current.id)?.block ?? '')?.kind === 'course')
    || (current.name === 'block' && productById(current.id)?.kind === 'course');
  const nav = (r: Route, label: string, ic: Parameters<typeof icon>[0], also: Route['name'][] = []) =>
    h('a.nav-link', { href: href(r), 'aria-current': (current.name === r.name || also.includes(current.name)) && !(courseExam && r.name === 'professions') || (courseExam && r.name === 'courses') ? 'page' : undefined }, icon(ic), h('span', {}, label));
  // My messages and Settings are icons among the tools; the full name is in the tooltip and for screen readers.
  const tool = (r: Route, label: string, ic: Parameters<typeof icon>[0], also: Route['name'][] = [], cls = '') =>
    h(`a.icon-btn.tool-link${cls ? '.' + cls : ''}`, { href: href(r), title: label, 'aria-label': label, 'aria-current': current.name === r.name || also.includes(current.name) ? 'page' : undefined }, icon(ic));
  const themeBtn = h('button.icon-btn', { type: 'button', 'aria-label': t(UI.theme), title: t(UI.theme) }, icon(shownTheme() === 'dark' ? 'moon' : 'sun'));
  themeBtn.addEventListener('click', () => {
    const next = getTheme() === 'auto' ? (shownTheme() === 'dark' ? 'light' : 'dark') : getTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    themeBtn.replaceChildren(icon(next === 'dark' ? 'moon' : 'sun'));
  });
  const langBtn = h(
    'div.lang-switch',
    { role: 'group', 'aria-label': t(UI.language) },
    // Each language is a section of its own: the switch opens the same page under the other prefix.
    ...LANGS.map((l) => h('a', { href: switchLangHref(l), hreflang: l, lang: l, 'aria-current': lang() === l ? 'true' : undefined, onclick: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(switchLangHref(l));
    } }, l.toUpperCase())),
  );
  const exportBtn = h('button.icon-btn', { type: 'button', 'aria-label': t(UI.exportProgress), title: t(UI.exportProgress) }, icon('download'));
  exportBtn.addEventListener('click', async () => {
    await exportProgressFile();
  });
  const importBtn = h('button.icon-btn', { type: 'button', 'aria-label': t(UI.import), title: t(UI.import) }, icon('upload'));
  importBtn.addEventListener('click', () => void importProgressFile());
  // On a phone the two buttons do not fit in the bar and share one menu.
  const menu = h('details.progress-menu', {}) as HTMLDetailsElement;
  const item = (label: string, ic: Parameters<typeof icon>[0], run: () => Promise<void>) =>
    h('button', { type: 'button', role: 'menuitem', onclick: () => { menu.open = false; void run(); } }, icon(ic), h('span', {}, label));
  menu.append(
    h('summary.icon-btn', { 'aria-label': t(bi('Прогресс: выгрузить или загрузить', 'Progress: export or import')), title: t(bi('Прогресс: выгрузить или загрузить', 'Progress: export or import')) }, icon('updown')),
    h('div.progress-menu-list', { role: 'menu' }, item(t(UI.exportProgress), 'download', exportProgressFile), item(t(UI.import), 'upload', importProgressFile)),
  );
  const closeMenu = (e: Event) => { if (!menu.contains(e.target as Node)) menu.open = false; };
  menu.addEventListener('toggle', () => (menu.open ? document.addEventListener('click', closeMenu) : document.removeEventListener('click', closeMenu)));
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; (menu.querySelector('summary') as HTMLElement).focus(); } });
  return h(
    'header.topbar',
    {},
    h('a.brand', { href: href({ name: 'home' }), 'aria-label': `${t(UI.course)}: ${t(bi('на главную', 'home page'))}` }, h('span.brand-mark', { 'aria-hidden': 'true' }, icon('term')), h('span', {}, t(UI.course))),
    h(
      'nav.topnav',
      {},
      nav({ name: 'professions' }, t(bi('Профессии', 'Professions')), 'map', ['profession', 'block', 'placement', 'exam']),
      nav({ name: 'courses' }, t(bi('Курсы', 'Courses')), 'doc', ['course']),
      nav({ name: 'workshops' }, t(bi('Воркшопы', 'Workshops')), 'play', ['workshop']),
      nav({ name: 'projects' }, t(bi('Проекты', 'Projects')), 'bolt', ['time-machine']),
      nav({ name: 'sandbox' }, t(bi('Песочница', 'Sandbox')), 'cube'),
      nav({ name: 'review' }, t(UI.review), 'repeat'),
    ),
    h(
      'div.top-tools',
      {},
      tool({ name: 'messages' }, t(bi('Мои сообщения', 'My messages')), 'chat', [], 'feedback-menu'),
      tool({ name: 'settings' }, t(UI.settings), 'gear', ['transfer']),
      helpLink(current),
      h('div.progress-tools', {}, exportBtn, importBtn, menu),
      langBtn,
      themeBtn,
    ),
  );
}

function reminder(): HTMLElement | null {
  if (!store.reminderDue()) return null;
  store.record({ kind: 'reminder.shown' });
  const bar = h('div.reminder', { role: 'status' });
  const exp = h('button.btn.small', { type: 'button' }, icon('download'), t(UI.export));
  exp.addEventListener('click', async () => {
    await exportProgressFile();
    bar.remove();
  });
  const dismiss = h('button.btn.ghost.small', { type: 'button' }, t(UI.dismiss));
  dismiss.addEventListener('click', () => {
    store.record({ kind: 'reminder.dismissed' });
    bar.remove();
  });
  const imp = h('button.btn.ghost.small', { type: 'button' }, icon('upload'), t(UI.import));
  imp.addEventListener('click', () => void importProgressFile());
  bar.append(h('span', {}, t(UI.reminder)), exp, imp, dismiss);
  return bar;
}

// A self-hosted copy looks for a newer platform release once per page load (cached for a day).
let updateCheck: Promise<Update | null> | null = null;
function updateLine(u: Update): HTMLElement {
  return h(
    'p.foot-update',
    { role: 'status' },
    t(bi(`Вышла версия платформы ${u.latest}, а здесь работает ${u.current}. `, `Platform version ${u.latest} is out; this copy runs ${u.current}. `)),
    h('a', { href: u.url, rel: 'noopener', target: '_blank' }, t(bi('Что нового и как обновить', 'What is new and how to update'))),
  );
}

export function startApp(root: HTMLElement): void {
  let page: Page | null = null;
  let route: Route = { name: 'home' };
  const header = h('div.top');
  // Sticky parts of pages sit under the bar, whose height changes with the width, the reminder and the language.
  if (typeof ResizeObserver !== 'undefined')
    new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', `${Math.ceil(header.getBoundingClientRect().height)}px`)).observe(header);
  const main = h('main.page', { id: 'main', tabindex: -1 });
  const footer = h(
    'footer.foot',
    {},
    h('p', {}, t(bi('Прогресс сохраняется в этом браузере после каждого действия.', 'Progress is saved in this browser after every action.'))),
  );
  // Shown while the full content loads; outside <main>, which stays empty until the page is ready.
  const loadingLine = h('p.boot-loading', { role: 'status', hidden: true }, t(bi('Загружаем учебник…', 'Loading the textbook…')));
  root.append(h('a.skip', { href: '#main', onclick: (e: Event) => (e.preventDefault(), main.focus()) }, t(bi('К содержанию', 'Skip to content'))), header, loadingLine, main, footer);

  let shown = 0;
  let readingKey: string | undefined;
  let restoring = false;
  const saveReading = () => { if (readingKey && !restoring) saveDraft(readingKey, window.scrollY); };
  window.addEventListener('scroll', saveReading, { passive: true });
  window.addEventListener('pagehide', saveReading);

  let failures = 0;
  const waitForContent = (r: Route, seq: number, keepScroll: boolean) => {
    clear(main);
    loadingLine.textContent = t(bi('Загружаем учебник…', 'Loading the textbook…'));
    loadingLine.hidden = false;
    loadContent(needOf(r)).then(
      () => {
        if (seq === shown) show(r, keepScroll);
      },
      () => {
        if (seq !== shown) return;
        loadingLine.hidden = true;
        failures++;
        // Every download was already retried; a second failure in a row reloads the page, which drops anything the browser kept from the failed requests.
        const retry = h('button.btn', { type: 'button', onclick: () => (failures > 1 ? location.reload() : show(r, keepScroll)) }, t(bi('Попробовать ещё раз', 'Try again')));
        const mirror = mirrorHint(location.hostname);
        main.replaceChildren(h('div.empty', {}, h('p', {}, t(bi('Не удалось загрузить учебник. Проверьте соединение с сетью.', 'The textbook could not be loaded. Check the network connection.'))), mirror ? helpParagraph(mirror) : null, retry));
      },
    );
  };
  const show = (r: Route, keepScroll = false): void => {
    saveReading();
    readingKey = undefined;
    route = r;
    const seq = ++shown;
    contentPages?.closeDoc();
    page?.dispose?.();
    page = null;
    clear(header);
    header.append(topBar(r));
    // The route map, professions and course list need only the manifest; other pages need their part of the content.
    const need = needOf(r);
    if (!ready(need)) {
      waitForContent(r, seq, keepScroll);
      return;
    }
    failures = 0;
    loadingLine.hidden = true;
    const rem = reminder();
    if (rem) header.append(rem);
    page = need.kind === 'manifest' || r.name === 'home' || !contentPages ? manifestPage(r) : contentPages.renderPage(r);
    clear(main);
    main.append(page.el);
    footer.replaceChildren(h('p', {}, t(bi('Прогресс сохраняется в этом браузере после каждого действия. Здесь учатся, а не играют: без очков, значков и серий.', 'Progress is saved in this browser after every action. This is a place to learn, not to play: no points, badges or streaks.'))));
    footer.append(
      h(
        'p.foot-links',
        {},
        h('a', { href: href({ name: 'about' }) }, t(bi('Справка о платформе', 'About the platform'))),
        ' · ',
        h('a', { href: href({ name: 'about', page: 'deploy' }) }, t(bi('Развернуть у себя', 'Run it yourself'))),
        ' · ',
        h('a', { href: href({ name: 'about', page: 'contribute' }) }, t(bi('Как поучаствовать', 'Contributing'))),
        ' · ',
        h('a', { href: href({ name: 'about', page: 'projects' }) }, t(bi('Наши проекты', 'Our projects'))),
        // The channel is in Russian, so only the Russian interface links to it.
        ...(lang() === 'ru' ? [' · ', h('a', { href: 'https://t.me/damn_academy', rel: 'noopener' }, 'Телеграм-канал')] : []),
      ),
    );
    const exportBtn = h('button.btn.ghost', { type: 'button' }, icon('download'), t(UI.export));
    exportBtn.addEventListener('click', async () => {
      await exportProgressFile();
    });
    footer.append(
      h(
        'div.foot-actions',
        {},
        exportBtn,
        h('button.btn.ghost', { type: 'button', onclick: () => void importProgressFile() }, icon('upload'), t(UI.import)),
        h('button.btn.ghost', { type: 'button', onclick: () => window.dispatchEvent(new Event('feedback-contact')) }, t(bi('Написать автору', 'Contact the author'))),
      ),
    );
    updateCheck ??= checkForUpdate();
    void updateCheck.then((u) => {
      if (u && !footer.querySelector('.foot-update')) footer.append(updateLine(u));
    });
    window.dispatchEvent(new Event('feedback-page'));
    readingKey = r.name === 'lesson' ? `reading.${r.id}` : undefined;
    if (!keepScroll) {
      const top = readingKey ? loadDraft(readingKey, 0) : 0;
      restoring = true;
      requestAnimationFrame(() => {
        if (seq !== shown) return;
        window.scrollTo({ top: Number.isFinite(top) ? top : 0, behavior: 'instant' });
        restoring = false;
      });
    }

  };
  mountFeedback();
  onRoute((r) => {
    const moved = movedHash(r, currentQuery());
    if (moved) return go(moved, true);
    // The address decides the language: a link to the other section switches it, and the page is shown once.
    const l = locationLang();
    if (l && l !== lang()) {
      route = r;
      setLang(l);
      return;
    }
    show(r);
  });
  onLangChange(() => show(route, true));
}
