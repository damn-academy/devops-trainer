// The origami model catalogue and the model pages (FOLD-ENGINE.md §11):
//   /<lang>/origami/models        cards with filters, search and sort
//   /<lang>/origami/model/<slug>  one model: facts, what it needs, the diagram
//                                 and the 3D build, print and photo check,
//                                 origin, alternatives, similar models
// The catalogue reads a small index of cards (engine/fold/catalog-index.ts);
// a card's picture loads its model file when the card scrolls into view, and a
// model page loads only its model and the models it needs. The diagram, the 3D
// build, printing and the photo check are fold widgets registered by the
// engine (engine/fold/module.ts); the page mounts them by id, so a widget
// that is not there yet leaves a line of text instead of breaking the page.
// The filters live in the address (?q=…&d=1,2&c=birds&sort=time), so a
// filtered catalogue can be sent as a link and survives a reload.

import './origami-catalog.css';
import { clear, h } from '../core/dom';
import { bi, count, lang, t, type Bi } from '../core/i18n';
import { registry } from '../core/registry';
import { href } from '../core/router';
import { store } from '../core/store';
import type { Mounted } from '../core/types';
import { openDoc } from '../engine/docs/viewer';
import {
  baseLabel, CATALOG_LEDE, CATALOG_TITLE, CATEGORY_LABELS, DIFFICULTY_LABELS, DIFFICULTY_SHORT, facets, filterEntries, OCCASION_LABELS,
  requirements, SHAPE_LABELS, similar, sortEntries, techniqueLabel, type CatalogEntry, type CatalogFilter, type CatalogSort,
} from '../engine/fold/catalog';
import type { Category, ModelDef, Occasion, SheetShape } from '../engine/fold/types';
import { baseConcept, origamiTerm } from '../blocks/origami/concepts';
import { origamiSource } from '../blocks/origami/sources';
import { emptyState, levelFor, setDescription, setTitle, type Page } from './common';
import { lessonStatus } from './status';

type CatalogData = typeof import('../engine/fold/catalog-index');
let data: Promise<CatalogData> | null = null;
const loadData = (): Promise<CatalogData> => (data ??= import('../engine/fold/catalog-index'));

const COURSE = 'origami';

// ── Shared pieces ──────────────────────────────────────────────────────────

function crumbs(...rest: (HTMLElement | string)[]): HTMLElement {
  return h(
    'nav.crumbs',
    { 'aria-label': 'breadcrumbs' },
    h('a', { href: href({ name: 'course', id: COURSE }) }, t(bi('Курс оригами', 'Origami course'))),
    ...rest.flatMap((x) => [' › ', x]),
  );
}

/** Five dots, as many filled as the difficulty, with the scale's words for screen readers and the tooltip. */
function dots(d: 1 | 2 | 3 | 4 | 5): HTMLElement {
  const label = `${t(bi('Сложность', 'Difficulty'))} ${d} ${t(bi('из 5', 'of 5'))}: ${t(DIFFICULTY_SHORT[d])}`;
  return h('span.oc-dots', { role: 'img', 'aria-label': label, title: label }, ...[1, 2, 3, 4, 5].map((i) => h(`span.oc-dot${i <= d ? '.on' : ''}`, { 'aria-hidden': 'true' })));
}

const minutesText = (m: number): string => count(m, ['минута', 'минуты', 'минут'], ['minute', 'minutes']);
const sheetsText = (n: number): string => count(n, ['лист', 'листа', 'листов'], ['sheet', 'sheets']);

/** Whether the learner has done (or been credited) the lesson that introduces a concept. */
function knows(concept: string): boolean {
  const lesson = registry.concepts.get(concept)?.introducedIn;
  if (!lesson) return false;
  const s = lessonStatus({ id: lesson });
  return s === 'done' || s === 'credited';
}

/** Mounts a fold widget by id; without it, a line saying what will be there. */
function mountWidget(host: HTMLElement, id: string, props: unknown, missing: Bi, mounts: Mounted[]): void {
  const w = registry.widgets.get(id);
  if (!w) {
    if (missing.ru || missing.en) host.append(h('p.small.muted', {}, t(missing)));
    return;
  }
  mounts.push(
    w.mount(host, props, {
      level: levelFor(COURSE),
      complete: () => {},
      record: (e) => store.record(e),
      openDoc: (r) => openDoc(r),
    }),
  );
}

/** The card picture: the engine's thumbnail widget when it is registered, drawn when the card scrolls into view. */
function thumb(e: CatalogEntry, mounts: Mounted[], observer: IntersectionObserver | null): HTMLElement {
  const box = h('div.oc-thumb', { 'aria-hidden': 'true', 'data-model': e.id });
  if (!registry.widgets.get('fold.thumb')) {
    box.append(h('span.oc-thumb-mark'));
    return box;
  }
  const draw = () => mountWidget(box, 'fold.thumb', { model: e.id }, bi('', ''), mounts);
  if (observer) {
    (box as HTMLElement & { draw?: () => void }).draw = draw;
    observer.observe(box);
  } else draw();
  return box;
}

function card(e: CatalogEntry, mounts: Mounted[], observer: IntersectionObserver | null): HTMLElement {
  return h(
    'li.oc-card',
    {},
    h(
      'a.oc-card-link',
      { href: href({ name: 'origami', slug: e.slug }) },
      thumb(e, mounts, observer),
      h('span.oc-card-title', {}, t(e.title)),
      h('span.oc-card-facts', {}, dots(e.difficulty), h('span', {}, minutesText(e.minutes)), e.sheets > 1 ? h('span', {}, sheetsText(e.sheets)) : null),
    ),
  );
}

const DWELL_MS = 150;

/**
 * Draws a card's picture once the card has stayed near the screen for a moment:
 * a card that only flies past during a fast scroll loads no model file.
 */
function lazyObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  const waiting = new Map<Element, ReturnType<typeof setTimeout>>();
  const io = new IntersectionObserver(
    (items) => {
      for (const it of items) {
        const timer = waiting.get(it.target);
        if (!it.isIntersecting) {
          if (timer !== undefined) clearTimeout(timer);
          waiting.delete(it.target);
          continue;
        }
        if (timer !== undefined) continue;
        waiting.set(
          it.target,
          setTimeout(() => {
            waiting.delete(it.target);
            io.unobserve(it.target);
            (it.target as HTMLElement & { draw?: () => void }).draw?.();
          }, DWELL_MS),
        );
      }
    },
    { rootMargin: '200px' },
  );
  const disconnect = io.disconnect.bind(io);
  io.disconnect = () => {
    waiting.forEach((t) => clearTimeout(t));
    waiting.clear();
    disconnect();
  };
  return io;
}

// ── The catalogue page ─────────────────────────────────────────────────────

const SORTS: { id: CatalogSort; label: Bi }[] = [
  { id: 'difficulty', label: bi('по сложности', 'by difficulty') },
  { id: 'time', label: bi('по времени', 'by time') },
  { id: 'new', label: bi('сначала новые', 'newest first') },
];

interface CatalogState extends CatalogFilter {
  sort: CatalogSort;
}

/** The filters from the address: ?q=журавль&d=1,2&c=birds&t=origami.squash&b=origami.base.bird&s=one&o=new-year&p=square&can=1&sort=time. */
export function readQuery(search: string): CatalogState {
  const q = new URLSearchParams(search);
  const st: CatalogState = { sort: (['difficulty', 'time', 'new'] as const).find((s) => s === q.get('sort')) ?? 'difficulty' };
  if (q.get('q')) st.query = q.get('q')!;
  const d = (q.get('d') ?? '').split(',').map(Number).filter((x) => x >= 1 && x <= 5);
  if (d.length) st.difficulty = d;
  if (q.get('c') && q.get('c')! in CATEGORY_LABELS) st.category = q.get('c') as Category;
  if (q.get('t')) st.technique = q.get('t')!;
  if (q.get('b')) st.base = q.get('b')!;
  if (q.get('s') === 'one' || q.get('s') === 'many') st.sheets = q.get('s') as 'one' | 'many';
  if (q.get('o') && q.get('o')! in OCCASION_LABELS) st.occasion = q.get('o') as Occasion;
  if (q.get('p') && q.get('p')! in SHAPE_LABELS) st.shape = q.get('p') as SheetShape;
  if (q.get('can') === '1') st.canFold = true;
  return st;
}

export function writeQuery(st: CatalogState): string {
  const q = new URLSearchParams();
  if (st.query) q.set('q', st.query);
  if (st.difficulty?.length) q.set('d', [...st.difficulty].sort().join(','));
  if (st.category) q.set('c', st.category);
  if (st.technique) q.set('t', st.technique);
  if (st.base) q.set('b', st.base);
  if (st.sheets) q.set('s', st.sheets);
  if (st.occasion) q.set('o', st.occasion);
  if (st.shape) q.set('p', st.shape);
  if (st.canFold) q.set('can', '1');
  if (st.sort !== 'difficulty') q.set('sort', st.sort);
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** A labelled select of one filter: "any" first, then the values present in the catalogue. */
function select<T extends string>(label: Bi, value: T | undefined, options: { id: T; label: string }[], onPick: (v: T | undefined) => void): HTMLElement | null {
  if (!options.length) return null;
  const sel = h('select', {}, h('option', { value: '' }, t(bi('любая', 'any'))), ...options.map((o) => h('option', { value: o.id, selected: o.id === value ? true : undefined }, o.label))) as HTMLSelectElement;
  sel.value = value ?? '';
  sel.addEventListener('change', () => onPick((sel.value || undefined) as T | undefined));
  return h('label.oc-field', {}, h('span', {}, t(label)), sel);
}

export function origamiCatalogPage(): Page {
  setTitle(t(CATALOG_TITLE));
  setDescription(t(CATALOG_LEDE));
  const body = h('div.oc-body', { 'aria-busy': 'true' }, h('p.muted', {}, t(bi('Загружаем модели…', 'Loading the models…'))));
  const el = h('div.origami-catalog', {}, crumbs(t(bi('Каталог моделей', 'Model catalogue'))), h('h1', {}, t(CATALOG_TITLE)), h('p.lede', {}, t(CATALOG_LEDE)), body);
  const mounts: Mounted[] = [];
  let observer: IntersectionObserver | null = null;
  let disposed = false;

  void loadData().then(({ CATALOG }) => {
    if (disposed) return;
    body.removeAttribute('aria-busy');
    const st = readQuery(typeof location === 'undefined' ? '' : location.search);
    const f = facets(CATALOG);
    const l = lang();

    const grid = h('ul.oc-grid', {});
    const status = h('p.oc-count', { role: 'status', 'aria-live': 'polite' });
    const controls = h('form.oc-controls', { role: 'search', onsubmit: (e: Event) => e.preventDefault() });

    const update = () => {
      mounts.splice(0).forEach((m) => m.dispose());
      observer?.disconnect();
      observer = lazyObserver();
      const shown = sortEntries(filterEntries(CATALOG, st, knows), st.sort, l);
      status.textContent = shown.length
        ? t(bi(`Найдено: ${count(shown.length, ['модель', 'модели', 'моделей'], ['model', 'models'])} из ${CATALOG.length}`, `Found ${count(shown.length, ['модель', 'модели', 'моделей'], ['model', 'models'])} of ${CATALOG.length}`))
        : t(bi('Под эти условия не подходит ни одна модель. Снимите часть фильтров или измените запрос.', 'No model matches these filters. Clear some of them or change the search.'));
      clear(grid);
      grid.append(...shown.map((e) => card(e, mounts, observer)));
      if (typeof history !== 'undefined' && typeof location !== 'undefined') history.replaceState(history.state, '', location.pathname + writeQuery(st) + location.hash);
    };
    const set = (patch: Partial<CatalogState>) => {
      Object.assign(st, patch);
      for (const k of Object.keys(patch) as (keyof CatalogState)[]) if (patch[k] === undefined || patch[k] === false) delete st[k];
      update();
    };

    const search = h('input', { type: 'search', value: st.query ?? '', placeholder: t(bi('журавль, звезда, box…', 'crane, star, box…')), autocomplete: 'off' }) as HTMLInputElement;
    search.addEventListener('input', () => set({ query: search.value.trim() || undefined }));

    const diff = h(
      'fieldset.oc-diff',
      {},
      h('legend', {}, t(bi('Сложность', 'Difficulty'))),
      h(
        'div.chips',
        {},
        ...f.difficulties.map((d) => {
          const input = h('input', { type: 'checkbox', value: String(d) }) as HTMLInputElement;
          input.checked = !!st.difficulty?.includes(d);
          input.addEventListener('change', () => {
            const now = new Set(st.difficulty ?? []);
            if (input.checked) now.add(d);
            else now.delete(d);
            set({ difficulty: now.size ? [...now] : undefined });
          });
          return h('label.chip', { title: t(DIFFICULTY_LABELS[d as 1]) }, input, String(d), ' · ', t(DIFFICULTY_SHORT[d as 1]));
        }),
      ),
    );

    const can = h('input', { type: 'checkbox' }) as HTMLInputElement;
    can.checked = !!st.canFold;
    can.addEventListener('change', () => set({ canFold: can.checked || undefined }));

    const sort = h('select', {}, ...SORTS.map((s) => h('option', { value: s.id }, t(s.label)))) as HTMLSelectElement;
    sort.value = st.sort;
    sort.addEventListener('change', () => set({ sort: sort.value as CatalogSort }));

    controls.append(
      h('label.oc-field.oc-search', {}, h('span', {}, t(bi('Поиск по названию и меткам', 'Search titles and tags'))), search),
      diff,
      h(
        'div.oc-selects',
        {},
        select(bi('Категория', 'Category'), st.category, f.categories.map((c) => ({ id: c, label: t(CATEGORY_LABELS[c]) })), (v) => set({ category: v })),
        select(bi('Базовая форма', 'Base'), st.base, f.bases.map((b) => ({ id: b, label: t(baseLabel(b)) })), (v) => set({ base: v })),
        select(bi('Приём', 'Technique'), st.technique, f.techniques.map((x) => ({ id: x, label: t(techniqueLabel(x)) })), (v) => set({ technique: v })),
        select(bi('Повод', 'Occasion'), st.occasion, f.occasions.map((o) => ({ id: o, label: t(OCCASION_LABELS[o]) })), (v) => set({ occasion: v })),
        select(bi('Форма листа', 'Paper shape'), st.shape, f.shapes.map((s) => ({ id: s, label: t(SHAPE_LABELS[s]) })), (v) => set({ shape: v })),
        f.many
          ? select(bi('Число листов', 'Sheets'), st.sheets, [{ id: 'one' as const, label: t(bi('один лист', 'one sheet')) }, { id: 'many' as const, label: t(bi('несколько листов', 'several sheets')) }], (v) => set({ sheets: v }))
          : null,
        h('label.oc-field', {}, h('span', {}, t(bi('Порядок', 'Order'))), sort),
      ),
      h('label.oc-can', {}, can, ' ', t(bi('Только то, что я уже могу сложить, то есть модели, для которых пройдены уроки всех нужных базовых форм и приёмов', 'Only what I can fold now, that is, models whose bases and techniques I have already learned in the course'))),
    );

    clear(body);
    body.append(controls, status, grid);
    update();
  });

  return {
    el,
    dispose: () => {
      disposed = true;
      observer?.disconnect();
      mounts.forEach((m) => m.dispose());
    },
  };
}

// ── The model page ─────────────────────────────────────────────────────────

const ORIGIN_LABELS: Record<ModelDef['origin']['kind'], Bi> = {
  traditional: bi('Традиционная модель', 'Traditional model'),
  mathematical: bi('Геометрический узор', 'Geometric pattern'),
  course: bi('Модель курса damn.academy', 'A damn.academy course model'),
};

const PAPER_KIND_LABELS: Record<string, Bi> = {
  kami: bi('ками, тонкая бумага для оригами', 'kami, thin origami paper'),
  washi: bi('васи', 'washi'),
  tant: bi('тант', 'tant'),
  foil: bi('фольгированная бумага', 'foil paper'),
  'tissue-foil': bi('фольга с папиросной бумагой', 'tissue foil'),
  'elephant-hide': bi('«слоновья кожа»', 'elephant hide'),
  printer: bi('офисная бумага', 'printer paper'),
  kraft: bi('крафт-бумага', 'kraft paper'),
  card: bi('картон или визитные карточки', 'card stock or business cards'),
};

function fact(term: Bi, ...value: (Node | string | null)[]): HTMLElement[] {
  return [h('dt', {}, t(term)), h('dd', {}, ...value)];
}

/** One base or technique the model needs: a link to the lesson that teaches it, with a mark when it is done. */
function needLink(concept: string, label: Bi): HTMLElement {
  const lesson = registry.concepts.get(concept)?.introducedIn;
  const done = knows(concept);
  const text = t(registry.concepts.get(concept)?.term ?? label);
  return h(
    'li',
    {},
    lesson ? h('a', { href: href({ name: 'lesson', id: lesson }) }, text) : h('span', {}, text),
    done ? h('span.oc-done', { title: t(bi('Урок пройден', 'Lesson done')) }, ' ✓', h('span.sr-only', {}, t(bi('урок пройден', 'lesson done')))) : null,
  );
}

/** The declared expected outline of the folded model (§9.3), drawn so a reviewer can compare it with the fold result. */
function outline(m: ModelDef): SVGElement | null {
  const pts = m.expect?.flat?.silhouette;
  if (!pts?.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = 0.05 * Math.max(x1 - x0, y1 - y0, 1e-6);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `${x0 - pad} ${-(y1 + pad)} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`);
  svg.setAttribute('class', 'oc-outline');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', t(bi('Ожидаемый контур сложенной модели', 'Expected outline of the folded model')));
  const poly = document.createElementNS(ns, 'polygon');
  // Sheet coordinates grow upwards; SVG coordinates grow downwards.
  poly.setAttribute('points', pts.map((p) => `${p[0]},${-p[1]}`).join(' '));
  poly.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(poly);
  return svg;
}

export function origamiModelPage(slug: string): Page {
  const body = h('div.oc-body', { 'aria-busy': 'true' }, h('p.muted', {}, t(bi('Загружаем модель…', 'Loading the model…'))));
  const el = h('div.origami-model', {}, body);
  const mounts: Mounted[] = [];
  let playerMount: Mounted | undefined;
  let disposed = false;

  void loadData().then(async ({ modelBySlug, CATALOG }) => {
    const found = await modelBySlug(slug);
    if (disposed) return;
    clear(el);
    if (!found) {
      el.append(emptyState(bi('Такой модели нет в каталоге', 'There is no such model in the catalogue'), undefined, { label: bi('Открыть каталог', 'Open the catalogue'), href: href({ name: 'origami' }) }));
      return;
    }
    const { entry, model: m } = found;
    setTitle(t(m.title), t(CATALOG_TITLE));
    setDescription(t(m.blurb));

    const paper = m.paper;
    const size = paper.sizeCm[0] === paper.sizeCm[1] ? `${paper.sizeCm[0]}` : `${paper.sizeCm[0]}–${paper.sizeCm[1]}`;
    const kinds = (paper.kinds ?? []).map((k) => t(PAPER_KIND_LABELS[k] ?? bi(k, k)));
    const facts = h(
      'dl.oc-facts',
      {},
      ...fact(bi('Сложность', 'Difficulty'), dots(m.difficulty), ' ', t(DIFFICULTY_LABELS[m.difficulty])),
      ...fact(bi('Время', 'Time'), t(bi(`около ${count(m.minutes, ['минуты', 'минут', 'минут'], ['minute', 'minutes'])}`, `about ${minutesText(m.minutes)}`))),
      ...fact(
        bi('Бумага', 'Paper'),
        t(SHAPE_LABELS[paper.shape]),
        `, ${size} ${t(bi('см', 'cm'))}`,
        kinds.length ? `; ${kinds.join(', ')}` : '',
      ),
      ...(entry.sheets > 1 ? fact(bi('Листов', 'Sheets'), String(entry.sheets)) : []),
      ...fact(bi('Категория', 'Category'), h('a', { href: href({ name: 'origami' }) + `?c=${entry.category}` }, t(CATEGORY_LABELS[entry.category]))),
    );

    const needs = requirements(entry);
    const needList = needs.length
      ? h(
          'section.oc-needs',
          {},
          h('h2', {}, t(bi('Что нужно уметь', 'What you need to know'))),
          h('p.small.muted', {}, t(bi('Каждый пункт ведёт на урок курса, где этот приём объясняют; галочка отмечает уроки, которые вы уже прошли.', 'Each item links to the course lesson that explains it; a tick marks the lessons you have done.'))),
          h(
            'ul',
            {},
            ...entry.bases.map((b) => needLink(baseConcept(b), baseLabel(b))),
            ...entry.techniques.map((x) => needLink(x, origamiTerm(x)?.term ?? bi(x, x))),
          ),
        )
      : null;

    const sources = m.origin.sources.map((id) => {
      const s = origamiSource(id);
      return s ? h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title)) : h('li', {}, id);
    });
    const origin = h(
      'section.oc-origin',
      {},
      h('h2', {}, t(bi('Откуда модель', 'Where the model comes from'))),
      h('p', {}, h('strong', {}, t(ORIGIN_LABELS[m.origin.kind])), '. ', t(m.origin.note)),
      m.designNote ? h('p', {}, t(m.designNote)) : null,
      sources.length ? h('ul.oc-sources', {}, ...sources) : null,
    );

    // The diagram and the 3D build; the tabs switch between the alternative ways of folding.
    const alts = m.alternatives ?? [];
    const player = h('div.oc-player');
    const showPlayer = (alternative?: string) => {
      playerMount?.dispose();
      clear(player);
      const before = mounts.length;
      mountWidget(player, 'fold.player', { model: m.id, mode: 'diagram', ...(alternative ? { alternative } : {}) }, bi('Схема загружается и скоро появится здесь.', 'The diagram is loading and will appear here shortly.'), mounts);
      playerMount = mounts.length > before ? mounts.pop() : undefined;
    };
    const tabs = alts.length
      ? h(
          'div.oc-tabs',
          { role: 'tablist', 'aria-label': t(bi('Способы сложить модель', 'Ways to fold the model')) },
          ...[{ id: '', title: bi('Основной способ', 'Main way'), difficulty: m.difficulty }, ...alts].map((a, i) => {
            const b = h('button', { type: 'button', role: 'tab', 'aria-selected': i === 0 ? 'true' : 'false' }, t(a.title), ' ', dots(a.difficulty));
            b.addEventListener('click', () => {
              for (const x of b.parentElement!.children) x.setAttribute('aria-selected', String(x === b));
              showPlayer(a.id || undefined);
            });
            return b;
          }),
        )
      : null;
    showPlayer();

    const finalView = h('div.oc-final');
    mountWidget(finalView, 'fold.thumb', { model: m.id, rotatable: true }, bi('', ''), mounts);

    const tools = h('div.oc-tools');
    mountWidget(tools, 'fold.print', { model: m.id }, bi('Печать схемы станет доступна, когда схема загрузится.', 'Printing becomes available once the diagram has loaded.'), mounts);
    mountWidget(tools, 'fold.photo', { model: m.id }, bi('Сверка модели по фотографии станет доступна, когда схема загрузится.', 'The photo check becomes available once the diagram has loaded.'), mounts);

    const expected = outline(m);
    const check = h(
      'details.oc-check',
      {},
      h('summary', {}, t(bi('Как проверена эта схема', 'How this diagram was checked'))),
      h('p', {}, t(bi('Прежде чем модель попала в каталог, программа сложила её из плоского листа шаг за шагом, проверила, что бумага нигде не рвётся и не проходит сквозь саму себя, и сравнила результат с ожидаемым контуром, который автор схемы задал заранее. Этот контур показан ниже.', 'Before the model entered the catalogue, a program folded it from the flat sheet step by step, checked that the paper never tears or passes through itself, and compared the result with the expected outline the author set in advance. That outline is shown below.'))),
      expected,
    );

    const near = similar(entry, CATALOG);
    const io = lazyObserver();
    const more = near.length
      ? h('section.oc-similar', {}, h('h2', {}, t(bi('Похожие модели', 'Similar models'))), h('ul.oc-grid', {}, ...near.map((e) => card(e, mounts, io))))
      : null;
    if (io) mounts.push({ dispose: () => io.disconnect() });

    el.append(
      ...[
      crumbs(h('a', { href: href({ name: 'origami' }) }, t(bi('Каталог моделей', 'Model catalogue'))), t(m.title)),
      h('h1', {}, t(m.title)),
      h('p.lede', {}, t(m.blurb)),
      h('div.oc-head', {}, finalView, facts),
      needList,
      h('section.oc-diagram', {}, h('h2', {}, t(bi('Схема и сборка', 'Diagram and build'))), tabs, player, tools),
      origin,
      check,
      more,
      ].filter((x): x is HTMLElement => !!x),
    );
  });

  return {
    el,
    dispose: () => {
      disposed = true;
      playerMount?.dispose();
      mounts.forEach((x) => x.dispose());
    },
  };
}

