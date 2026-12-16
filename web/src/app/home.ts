import { categoryFilter, courseCatalog, inCategory, savedCategory } from './course-catalog';
// Home is the platform catalog: a short "what is this site" and tiles of
// professions and courses — the two structural units. A profession page
// carries the program of blocks (it used to be the home page).

import { clear, h, icon, put } from '../core/dom';
import { bi, count, t, UI, type Bi } from '../core/i18n';
import { catalogArt } from './catalog-art';
import { CATEGORY_SUMMARY, categoryById, productById, visibleProducts, productRoute, type CategoryId, type Product } from '../core/products';
import { coursePage } from './course-page';
import { registry } from '../core/registry';
import { ROUTE, type RouteEntry } from '../core/route';
import { href, navigate } from '../core/router';
import { store } from '../core/store';
import { LEVELS, type Block, type Level } from '../core/types';
import type { Page } from './common';
import { certificateSection } from './certificate';
import { infoTip } from './common';
import { PROJECTS_LEDE } from './page-texts';
import { chosenLevel, lessonComplete, lessonStatus, remainingShare, setDescription, setTitle } from './status';

// Level tiles double as the level picker: choosing here is the same record as
// the chooser on the block page, and it opens the block right away — there is
// no separate "continue" button to hunt for.
function levelsTable(b: Block, chosen: Level | undefined): HTMLElement {
  return h(
    'dl.levels',
    { role: 'radiogroup', 'aria-label': t(UI.chooseLevel) },
    ...LEVELS.map((l) =>
      h(
        'div.level',
        { class: chosen === l ? 'chosen' : undefined },
        h('dt', {},
          h('button.level-pick', {
            type: 'button',
            role: 'radio',
            'aria-checked': chosen === l ? 'true' : 'false',
            onclick: () => {
              store.record({ kind: 'level.set', block: b.id, level: l, via: 'choice' });
              navigate({ name: 'block', id: b.id });
            },
          }, t(UI.levels[l])),
          infoTip(b.levels[l])),
      ),
    ),
  );
}

function staticLevelsTable(levels: Record<Level, import('../core/i18n').Bi>): HTMLElement {
  return h(
    'dl.levels',
    {},
    ...LEVELS.map((l) => h('div.level', {}, h('dt', {}, t(UI.levels[l]), infoTip(levels[l])))),
  );
}

function blockItem(b: Block, entry: RouteEntry | undefined): HTMLElement {
  const lessons = b.lessons.map((id) => registry.lessons.get(id)).filter(Boolean) as NonNullable<ReturnType<typeof registry.lessons.get>>[];
  const doneN = lessons.filter(lessonComplete).length;
  const started = !!store.state.placement[b.id]?.length || lessons.some((l) => lessonStatus(l) !== 'new');
  const chosen = chosenLevel(b.id);
  const hasPlacement = !!registry.placementCount(b.id);
  return h(
    'li.route-item',
    { 'data-block': b.id, class: doneN === lessons.length && lessons.length ? 'complete' : started ? 'started' : undefined },
    h('div.route-mark', { 'aria-hidden': 'true' }, h('span', {}, entry?.segment === 'F' ? '0' : entry?.segment ?? String(b.order))),
    h(
      'div.route-body',
      {},
      h('h2', {}, h('a', { href: href({ name: 'block', id: b.id }) }, t(b.title))),
      h(
        'p.route-meta',
        {},
        lessons.length ? h('span', {}, `${doneN} / ${count(lessons.length, ['урок', 'урока', 'уроков'], ['lesson', 'lessons'])}`) : null,
        b.beginnerOnly ? h('span.badge', {}, t(bi('Для первого знакомства', 'beginners only'))) : null,
      ),
      h('p.route-summary', {}, t(b.summary)),
      levelsTable(b, chosen),
      lessons.length && doneN === lessons.length ? h('p.route-done', {}, h('span.badge.ok', {}, '✓ ', t(UI.done))) : null,
      hasPlacement
        ? h(
            'div.route-actions',
            {},
            h('p.small.muted', {}, t(UI.checkLevelHint)),
            h('a.btn.ghost', { href: href({ name: 'placement', id: b.id }) }, icon('check'), t(UI.checkLevel)),
          )
        : null,
    ),
  );
}

function placeholderItem(e: RouteEntry): HTMLElement {
  return h(
    'li.route-item.placeholder',
    { 'data-block': e.id },
    h('div.route-mark', { 'aria-hidden': 'true' }, h('span', {}, e.segment === 'F' ? '0' : e.segment)),
    h(
      'div.route-body',
      {},
      h('h2', {}, t(e.title)),
      h('p.route-meta', {}, h('span.badge', {}, t(UI.comingSoon)), e.beginnerOnly ? h('span.badge', {}, t(bi('Для первого знакомства', 'beginners only'))) : null),
      h('p.route-summary', {}, t(e.summary)),
      staticLevelsTable(e.levels),
    ),
  );
}

export function professionPage(id: string): Page {
  const product = productById(id);
  if (!product || product.kind !== 'profession') {
    return { el: h('div.profession', {}, h('p.muted', {}, t(bi('Такой профессии пока нет.', 'There is no such profession yet.')))) };
  }
  // A profession other than DevOps is one hidden block with modules, drawn like a course page.
  if (id !== 'devops' && registry.blocks.has(id)) return coursePage(id);
  setTitle(t(product.title));
  setDescription(t(product.summary));
  if (product.courses) return courseListProfession(product);
  const root = h('div.home');
  const draw = () => {
    clear(root);
    const items = registry.routeMap();
    const anyProgress = Object.keys(store.state.lessons).length > 0;
    put(
      root,
      h(
        'section.hero',
        {},
        h('p.kicker', {}, t(bi('Профессия', 'A profession'))),
        h('h1', {}, t(product.title)),
        h(
          'p.lede',
          {},
          t(bi('Здравствуйте! Это damn.academy — платформа, где профессии и курсы проходятся с практикой на настоящих машинах, прямо в браузере. Цель этой профессии — научить вас выпускать изменения в работающие сервисы быстро и без сбоев: от первой команды в терминале до Kubernetes в облаке. За время обучения вы научитесь работать в командной строке Linux, собирать и выкладывать приложения, настраивать сети и контейнеры, запускать Kubernetes и замечать аварии раньше пользователей.', 'Welcome! This is damn.academy, a platform where professions and courses are taken with practice on real machines, right in the browser. The goal of this profession is to teach you to ship changes to running services quickly and without failures: from your first command in the terminal to Kubernetes in the cloud. Along the way you will learn the Linux command line, building and shipping applications, networks and containers, running Kubernetes, and noticing incidents before your users do.')),
        ),
        h(
          'ul.pillars',
          {},
          h('li', {}, h('strong', {}, t(bi('Учебник.', 'Textbook.'))), ' ', t(bi('Связная теория: термин появляется только после того, как его ввели.', 'Coherent theory: a term appears only after it has been introduced.'))),
          h('li', {}, h('strong', {}, t(bi('Процессы.', 'Processes.'))), ' ', t(bi('Схемы, которые вы ведёте сами: шаги, ручки, «сломайте».', 'Diagrams you drive yourself: steps, knobs, “break it”.'))),
          h('li', {}, h('strong', {}, t(bi('Документация.', 'Documentation.'))), ' ', t(bi('От «это отсюда» до экзамена, где открыта только она.', 'From “this is from” to an exam where it is all you have.'))),
        ),
        h(
          'p.how',
          {},
          t(bi('Обучение идёт на трёх уровнях — «Новичок», «Средний» и «Опытный»: выберите свой в каждом блоке. Сначала вы работаете в собранных окружениях по готовым рецептам, со временем — всё чаще самостоятельно, по документации. Виртуальный наставник отвечает прямо на страницах курса, на вашем собственном ключе. Для экспериментов поднимите локальное окружение у себя на машине или, что предпочтительнее, арендуйте виртуальные машины в облаке.', 'The course runs at three levels — Beginner, Intermediate and Experienced: pick yours in each block. At first you work in prepared environments following ready recipes; over time, more and more on your own, reading the documentation. A virtual mentor answers right on the course pages, using your own API key. For experiments, set up a local environment on your machine or, preferably, rent virtual machines in the cloud.')),
        ),
        h(
          'p.small.muted',
          {},
          t(bi('Порядок тем в профессии опирается на открытый чек-лист начинающего DevOps-инженера ', 'The order of topics in this profession follows the open checklist for beginner DevOps engineers at ')),
          h('a', { href: 'https://devops413.io/', target: '_blank', rel: 'noopener' }, 'devops413.io'),
          t(bi('. Из него взяли только последовательность и список областей, а тексты, схемы и задания написали заново.', '. Only the order of topics and the list of areas come from it; the texts, diagrams and tasks were written from scratch.')),
        ),
        paceControl(),
        anyProgress ? null : h('p.small.muted', {}, t(bi('Регистрация не нужна: прогресс сохраняется в этом браузере после каждого действия.', 'No sign-up: progress is saved in this browser after every action.'))),
      ),
      h('h2.route-title', {}, t(UI.map)),
      h('ol.route', {}, ...items.map((it) => (it.kind === 'block' ? blockItem(it.block, it.entry) : placeholderItem(it.entry)))),
      certificateSection(id, ROUTE.map((r) => r.id)),
    );
  };
  draw();
  return { el: root };
}

// A profession built from courses rather than the route map: its summary and the list of its courses.
function courseListProfession(product: Product): Page {
  const courses = (product.courses ?? []).map(productById).filter((p): p is Product => !!p);
  return {
    el: h('div.home', {},
      h('section.hero', {}, h('p.kicker', {}, t(bi('Профессия', 'A profession'))), h('h1', {}, t(product.title)), h('p.lede', {}, t(product.summary))),
      h('ul.catalog-grid.bento', {}, ...courses.map((c) => productTile(c)))),
  };
}

export function durationWeeks(hours: number, weekly: number): number {
  return Math.ceil(hours / Math.max(1, Math.min(168, weekly || 10)));
}

function paceControl(): HTMLElement {
  let weekly = 10;
  try { weekly = Number(localStorage.getItem('dt.weeklyHours')) || 10; } catch { /* Storage is optional. */ }
  const input = h('input', { type: 'number', min: 1, max: 168, value: weekly }) as HTMLInputElement;
  const output = h('p.time', { 'aria-live': 'polite' });
  const draw = () => {
    const hours = ROUTE.reduce((sum, entry) => sum + Math.ceil((registry.blocks.get(entry.id)?.hours ?? entry.hours)[chosenLevel(entry.id) ?? 'beginner'] * remainingShare(entry.id)), 0);
    output.textContent = t(bi('При выбранных уровнях курс займёт примерно ', 'At your chosen levels the course takes about ')) + count(hours, ['час', 'часа', 'часов'], ['hour', 'hours']) + ', ' + count(durationWeeks(hours, weekly), ['неделю', 'недели', 'недель'], ['week', 'weeks']) + '.';
  };
  input.addEventListener('input', () => {
    if (!input.validity.valid || !input.value) return;
    weekly = Number(input.value);
    try { localStorage.setItem('dt.weeklyHours', String(weekly)); } catch { /* Storage is optional. */ }
    draw();
  });
  draw();
  return h('div.pace', {}, h('label', {}, t(bi('Сколько часов в неделю вы готовы заниматься? ', 'How many hours a week can you study? ')), input), output);
}

// Facts that set a profession apart from a course: its size and how it is checked.
function professionFacts(): HTMLElement {
  const hours = Math.round(ROUTE.reduce((sum, e) => sum + (e.hours.beginner ?? 0), 0) / 10) * 10;
  const facts = [
    t(count(ROUTE.length, ['блок', 'блока', 'блоков'], ['block', 'blocks'])),
    hours ? t(bi(`около ${hours} часов`, `about ${hours} hours`)) : null,
    t(bi('три уровня', 'three levels')),
    t(bi('экзамены на настоящих машинах', 'exams on real machines')),
  ].filter(Boolean) as string[];
  return h('span.catalog-facts', {}, ...facts.map(f => h('span.catalog-fact', {}, f)));
}

export function productTile(p: Product, size?: string): HTMLElement {
  const art = catalogArt(p);
  const ghost = art.svg.cloneNode(true) as SVGElement;
  ghost.setAttribute('class', 'catalog-ghost');
  const item = h(
    'li.catalog-item',
    { 'data-kind': p.kind, ...(size ? { 'data-size': size } : {}) },
    h(
      'a.catalog-tile',
      { href: href(productRoute(p)) },
      ghost,
      h('span.catalog-head', {},
        h('span.catalog-badge', {}, art.svg),
        h('span.catalog-kind', {}, t(TILE_TEXT[p.kind].kind))),
      h('span.catalog-title', {}, t(p.title)),
      h('span.catalog-summary', {}, t(p.card ?? p.summary)),
      size === 'hero' ? professionFacts() : null,
      h('span.catalog-cta', {}, t(TILE_TEXT[p.kind].cta)),
    ),
  );
  item.style.setProperty('--hue', String(art.hue));
  return item;
}

/** The kind label and the call to action on a catalog tile. */
const TILE_TEXT: Record<Product['kind'], { kind: Bi; cta: Bi }> = {
  profession: { kind: bi('Профессия', 'Profession'), cta: bi('Начать профессию', 'Start the profession') },
  course: { kind: bi('Курс', 'Course'), cta: bi('Открыть курс', 'Open the course') },
  track: { kind: bi('Линейка уровней', 'Level track'), cta: bi('Открыть линейку', 'Open the track') },
  workshop: { kind: bi('Воркшоп', 'Workshop'), cta: bi('Открыть воркшоп', 'Open the workshop') },
  tool: { kind: bi('Инструмент', 'Tool'), cta: bi('Открыть инструмент', 'Open the tool') },
};

// Home: the platform catalog. A short explanation of what the site is, then
// professions and courses as tiles — each opens its own page.
export function homePage(): Page {
  setTitle();
  const all = { professions: visibleProducts('profession'), courses: visibleProducts('course'), tracks: visibleProducts('track'), workshops: visibleProducts('workshop'), projects: visibleProducts('tool') };
  const sections = h('div.catalog-sections', {}, ...catalogSections(all, savedCategory()));
  const filter = categoryFilter(Object.values(all).flat(), savedCategory(), (c) => sections.replaceChildren(...catalogSections(all, c)));
  return {
    el: h(
      'div.home.catalog',
      {},
      h(
        'section.hero',
        {},
        h('p.kicker', {}, t(bi('Учебная платформа', 'A learning platform'))),
        h('h1', {}, 'damn.academy'),
        h(
          'p.lede',
          {},
          t(bi('Открытая бесплатная платформа с профессиями и курсами. В каждом из них, кроме текста, есть практика: где-то терминал с настоящим Linux прямо в браузере, где-то схемы, которые можно ломать, тренажёры и симуляторы отделов компании с нейросетью в роли ведущего. Регистрация не нужна: прогресс хранится в вашем браузере.', 'An open, free platform with professions and courses. Besides text, each of them has practice: in some, a terminal with real Linux right in the browser, in others diagrams you can break, trainers and simulators of company departments with an AI as the game master. No sign-up: progress stays in your browser.')),
        ),
        h(
          'p.hero-contribute',
          {},
          t(bi('Есть свой курс или идея курса и нужна помощь с подготовкой и оформлением? Хотите, чтобы появился курс на нужную вам тему? Платформа открыта, её код лежит ', 'Have your own course or a course idea and need help preparing and publishing it? Want a course on a topic you need? The platform is open, its code is ')),
          h('a', { href: 'https://github.com/damn-academy/devops-trainer', target: '_blank', rel: 'noopener' }, t(bi('на GitHub', 'on GitHub'))),
          t(bi(', и мы бесплатно помогаем довести идею до опубликованного курса. Прочитайте страницу ', ', and we help turn an idea into a published course for free. Read ')),
          h('a', { href: '#/about/contribute' }, t(bi('«Как поучаствовать»', '“Contributing”'))),
          t(bi(' и ', ' and ')),
          h('a', { href: '#', onclick: (e: Event) => { e.preventDefault(); window.dispatchEvent(new Event('feedback-contact')); } }, t(bi('напишите автору платформы', 'write to the author of the platform'))),
          t(bi('.', '.')),
        ),
      ),
      filter,
      sections,
    ),
  };
}

/** The catalog sections of home, kept to one category or to all of them. */
function catalogSections(all: { professions: Product[]; courses: Product[]; tracks: Product[]; workshops: Product[]; projects: Product[] }, category: CategoryId | null): HTMLElement[] {
  const professions = inCategory(all.professions, category);
  const courses = inCategory(all.courses, category);
  const tracks = inCategory(all.tracks, category);
  const workshops = inCategory(all.workshops, category);
  const projects = inCategory(all.projects, category);
  const languages = categoryById('languages')!;
  return [
    professions.length ? h(
      'section.catalog-section',
      {},
      h('h2', {}, t(bi('Профессии', 'Professions'))),
      h('p.small.muted', {}, t(bi('Долгий путь к новой профессии: теория, практика, проверки уровня и экзамены.', 'A long road to a new profession: theory, practice, level checks and exams.'))),
      h('ul.catalog-grid.bento', {}, ...professions.map(p => productTile(p, 'hero'))),
    ) : null,
    courses.length || !category ? h(
      'section.catalog-section',
      {},
      h('h2', {}, t(bi('Курсы', 'Courses'))),
      h('p.small.muted', {}, t(bi('Отдельный навык или область работы, которую можно освоить без смены профессии.', 'One skill or area of work you can learn without changing your profession.'))),
      courses.length ? courseCatalog(courses, productTile) : h('p.small.muted', {}, t(bi('Курсы появятся чуть позже.', 'Courses are coming soon.'))),
    ) : null,
    workshops.length ? h(
      'section.catalog-section.catalog-workshops',
      {},
      h('h2', {}, t(bi('Воркшопы', 'Workshops'))),
      h('p.small.muted', {}, t(bi('Практическое занятие на полтора-два часа: его проводят вживую с ведущим или проходят самостоятельно.', 'A hands-on session of an hour or two, run live with a presenter or taken on your own.'))),
      h('ul.catalog-grid.bento', {}, ...workshops.map(p => productTile(p, 'w'))),
    ) : null,
    projects.length ? h(
      'section.catalog-section.catalog-projects',
      {},
      h('h2', {}, t(bi('Проекты', 'Projects'))),
      h('p.small.muted', {}, t(PROJECTS_LEDE)),
      h('ul.catalog-grid.bento', {}, ...projects.map(p => productTile(p, 'w'))),
    ) : null,
    tracks.length ? h(
      'section.catalog-section.catalog-languages',
      {},
      h('h2', {}, t(languages.title)),
      h('p.small.muted', {}, t(CATEGORY_SUMMARY.languages!)),
      h('ul.catalog-grid.bento', {}, ...tracks.map(p => productTile(p, 'w'))),
    ) : null,
  ].filter((s): s is HTMLElement => !!s);
}
