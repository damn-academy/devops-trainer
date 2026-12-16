// The version comparison of the functionality map. The learner ticks two or
// more versions; every feature of the eight layers gets a row with its stage
// in each picked version, drawn with the same line language as the map
// (dashed alpha, thin beta, solid GA, hatched deprecation, red cut at
// removal), and a miniature of its whole bar on the map with the picked
// versions marked on it. Rows whose state differs are highlighted and say
// what happened (appeared by v1.0, removed by v1.16), each layer counts what
// appeared, matured, was deprecated and removed, replacements (PetSet →
// StatefulSet) link the two rows, and a tap on a name opens the feature card.

import { clear, h, s, type Child } from '../../../core/dom';
import { bi, count, fmt, lang, t, type Bi } from '../../../core/i18n';
import { VERSIONS, versionById } from '../data/versions';
import { LAYERS, featureById, type Feature, type Layer } from '../data/features';
import { makeAxis } from './axis';
import { makeCard } from './card';
import {
  COUNT_KINDS, buildComparison, compareRow, quickPicks, replacementsBetween, sortVersions,
  type Cell, type CompareState, type CountKind, type KindCounts, type QuickPick, type ReplacementSwap, type Row, type Transition,
} from './compare';
import { BAR_Y, featureSegments } from './layout';
import { drawSegment, makeDefs, type Defs } from './draw';
import { featureCardBody } from './feature-map';
import { ERA_TITLES, LAYER_TITLES, STAGE_TITLES, monthYear } from './labels';
import { TASK_PAGES_READY, mapHref, versionHref } from './links';

export interface CompareOptions extends Partial<CompareState> {
  /** Called whenever the picked versions, the switch or the open card change, to keep the address in step. */
  onState?(state: CompareState): void;
}

export interface CompareHandle {
  root: HTMLElement;
  setVersions(ids: string[]): void;
  setDiffOnly(on: boolean): void;
  openFeature(id: string): void;
  dispose(): void;
}

/** Text of a cell: the stage as a noun or an adverb, since feature names have every gender in Russian. */
export const CELL_TITLES: Record<Cell, Bi> = {
  ...STAGE_TITLES,
  deprecated: bi('устаревание', 'deprecated'),
  removed: bi('уже нет', 'removed'),
  absent: bi('ещё нет', 'not yet'),
};

const KIND_TITLES: Record<CountKind, Bi> = {
  appeared: bi('появились', 'appeared'),
  matured: bi('перешли в бету или GA', 'moved to beta or GA'),
  deprecated: bi('объявлены устаревшими', 'deprecated'),
  removed: bi('удалены', 'removed'),
};

/** What happened to one feature between the versions `from` and `v`. Nouns, not verbs: feature names have every gender in Russian. */
function transitionText(k: Transition, to: Cell, from: string, v: string): string {
  const by: Record<Transition, Bi> = {
    appeared: bi('появление к {v}', 'appeared by {v}'),
    matured: to === 'ga' ? bi('переход в GA к {v}', 'GA by {v}') : bi('переход в бету к {v}', 'beta by {v}'),
    deprecated: bi('устаревание к {v}', 'deprecated by {v}'),
    removed: bi('удаление к {v}', 'removed by {v}'),
    restored: bi('повторное появление к {v}', 'returned by {v}'),
    passed: bi('появление и удаление между {a} и {v}', 'came and went between {a} and {v}'),
  };
  return t(fmt(by[k], { v, a: from }));
}

const MARK: Record<Transition, string> = { appeared: '+', matured: '↑', deprecated: '!', removed: '×', restored: '↺', passed: '±' };

/** "появились: 12 · удалены: 3", skipping zeros. */
export function kindCountsLine(c: KindCounts): string {
  const parts = COUNT_KINDS.filter((k) => c[k]).map((k) => `${t(KIND_TITLES[k])}: ${c[k]}`);
  return parts.length ? parts.join(' · ') : t(bi('без изменений', 'no changes'));
}

/** Russian form by a number: 1, 21 → one; otherwise many. */
const ruOne = (n: number) => n % 10 === 1 && n % 100 !== 11;
const ruVerb = (n: number, one: string, many: string) => (ruOne(n) ? one : many);
const FEAT_RU: [string, string, string] = ['возможность', 'возможности', 'возможностей'];

/** "различаются 3 из 13", "различаются все 17", "не различается ни одна из 30". */
export function differLine(d: number, n: number): string {
  if (lang() === 'ru') {
    if (!n) return 'в выбранных версиях возможностей слоя ещё нет';
    if (!d) return `не различается ни одна из ${n}`;
    if (d === n) return `различаются все ${n}`;
    return `${ruVerb(d, 'различается', 'различаются')} ${d} из ${n}`;
  }
  if (!n) return 'no features yet';
  if (!d) return `none of ${n} differ`;
  if (d === n) return `all ${n} differ`;
  return `${d} of ${n} ${d === 1 ? 'differs' : 'differ'}`;
}

/** The sentence over the comparison: which versions, and what happened between them. Zero counts are left out. */
export function compareSentence(versions: readonly string[], c: KindCounts, differing: number, shown: number, passed = 0): string {
  const vs = versions.map((id) => `${id} (${monthYear(versionById(id)!.date)})`);
  const list = vs.length > 1 ? `${vs.slice(0, -1).join(', ')} ${t(bi('и', 'and'))} ${vs[vs.length - 1]}` : vs[0];
  const join = (p: string[], and: string) => (p.length > 1 ? `${p.slice(0, -1).join(', ')} ${and} ${p[p.length - 1]}` : p[0]);
  if (lang() === 'ru') {
    const n = (x: number) => count(x, FEAT_RU, ['', '']);
    const parts: string[] = [];
    if (c.appeared) parts.push(`${ruVerb(c.appeared, 'появилась', 'появились')} ${n(c.appeared)} карты`);
    if (c.matured) parts.push(`${n(c.matured)} ${ruVerb(c.matured, 'перешла в бету или стала общедоступной (GA)', 'перешли в бету или стали общедоступными (GA)')}`);
    if (c.deprecated) parts.push(`${n(c.deprecated)} ${ruVerb(c.deprecated, 'объявлена устаревшей', 'объявлены устаревшими')}`);
    if (c.removed) parts.push(`${n(c.removed)} ${ruVerb(c.removed, 'удалена', 'удалены')}${passed ? ` (из них ${passed} ${ruVerb(passed, 'появилась и исчезла', 'появились и исчезли')} между выбранными версиями)` : ''}`);
    const what = parts.length ? `Между ними ${join(parts, 'и')}.` : 'Между ними ни одна возможность карты не сменила стадию.';
    const diff = !differing ? '' : differing === shown
      ? `Стадии различаются у всех ${shown} ${ruOne(shown) ? 'возможности' : 'возможностей'}, которые есть хотя бы в одной из версий.`
      : `Стадии различаются у ${differing} из ${count(shown, ['возможности', 'возможностей', 'возможностей'], ['', ''])}, которые есть хотя бы в одной из версий.`;
    return `Выбраны ${list}. ${what}${diff ? ` ${diff}` : ''}`;
  }
  const parts: string[] = [];
  if (c.appeared) parts.push(`${count(c.appeared, ['', '', ''], ['feature', 'features'])} on the map appeared`);
  if (c.matured) parts.push(`${c.matured} moved to beta or GA`);
  if (c.deprecated) parts.push(`${c.deprecated} ${c.deprecated === 1 ? 'was' : 'were'} deprecated`);
  if (c.removed) parts.push(`${c.removed} ${c.removed === 1 ? 'was' : 'were'} removed${passed ? ` (${passed} of them came and went between the selected versions)` : ''}`);
  const what = parts.length ? `Between these versions, ${join(parts, 'and')}.` : 'No feature on the map changed stage between these versions.';
  const diff = !differing ? '' : differing === shown
    ? `All ${shown} features found in at least one of these versions differ between them.`
    : `${differing} of the ${shown} features found in at least one of these versions ${differing === 1 ? 'differs' : 'differ'} between them.`;
  return `You are comparing ${list}. ${what}${diff ? ` ${diff}` : ''}`;
}

const QUICK_TITLES: Record<QuickPick['id'], Bi> = {
  'first-latest': bi('Первая и последняя', 'First and latest'),
  'v1-latest': bi('v1.0 и последняя', 'v1.0 and latest'),
  eras: bi('По одной на эпоху', 'One per era'),
  'last-year': bi('Последние четыре', 'Last four'),
};

const phoneQuery = () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 700px)').matches;


export function mountCompare(host: HTMLElement, opts: CompareOptions = {}): CompareHandle {
  const phone = phoneQuery();
  let picked = sortVersions(opts.versions ?? []);
  if (picked.length < 2) picked = ['v0.2', VERSIONS[VERSIONS.length - 1].id];
  let diffOnly = !!opts.diffOnly;
  let selected: string | undefined;
  const collapsed = new Set<Layer>();
  const defs = makeDefs();
  // Width of one version column on the miniature of the map in each row.
  const MINI_COL = phone ? 5 : 8;
  const mini = makeAxis({ colW: MINI_COL });

  const card = makeCard(() => {
    selected = undefined;
    markSelected();
    emit();
  });

  // ── version picker ──
  const chipsEl = h('div.tmc-chips', { 'aria-live': 'polite' });
  const pickNote = h('p.tmc-pick-note');
  const boxes = new Map<string, HTMLInputElement>();
  const eraGroups: HTMLElement[] = [];
  let era = '';
  let group: HTMLElement | undefined;
  for (const v of VERSIONS) {
    if (v.era !== era) {
      era = v.era;
      group = h('div.tmc-vgroup', {});
      eraGroups.push(h('fieldset.tmc-era', { 'data-era': v.era }, h('legend', {}, t(ERA_TITLES[v.era])), group));
    }
    const box = h('input', { type: 'checkbox', value: v.id, 'data-version': v.id, 'aria-label': `Kubernetes ${v.id}, ${monthYear(v.date)}` }) as HTMLInputElement;
    box.addEventListener('change', () => toggleVersion(v.id, box.checked));
    boxes.set(v.id, box);
    group!.append(h('label.tmc-vbox', { title: monthYear(v.date) }, box, h('span', {}, v.id)));
  }
  const quick = h('div.tmc-quick', {},
    h('span.tmm-ctl-label', {}, t(bi('Быстрый выбор:', 'Quick pick:'))),
    ...quickPicks().map((q) => h('button.btn.ghost.tmc-qp', { type: 'button', 'data-pick': q.id, title: q.versions.join(', '), onclick: () => setVersions(q.versions) }, t(QUICK_TITLES[q.id]))));
  const all = h('details.tmc-all', phone ? {} : { open: true },
    h('summary', {}, t(bi('Отметьте галочками версии, которые хотите сравнить', 'Tick the versions you want to compare'))),
    h('div.tmc-eras', {}, ...eraGroups));
  const diffBox = h('input', { type: 'checkbox', role: 'switch', 'data-diff-only': '' }) as HTMLInputElement;
  diffBox.addEventListener('change', () => setDiffOnly(diffBox.checked));
  const diffLabel = h('label.tmc-switch', {}, diffBox, h('span', {}, t(bi('Только различия', 'Differences only'))));
  const foldBtn = h('button.btn.ghost.tmm-fold', { type: 'button' });
  foldBtn.addEventListener('click', () => {
    if (collapsed.size) collapsed.clear();
    else for (const l of LAYERS) collapsed.add(l);
    renderTable();
  });
  const picker = h('section.tmc-picker', { 'aria-label': t(bi('Выбор версий', 'Version picker')) },
    h('div.tmc-picked', {}, h('span.tmm-ctl-label', {}, t(bi('Сравниваются:', 'Comparing:'))), chipsEl),
    pickNote, quick, all);

  // ── legend ──
  const glyph = (c: Cell) => cellGlyph(c, defs);
  const legend = h('div.tmm-legend', {},
    h('span.tmm-legend-title', {}, t(bi('Легенда', 'Legend'))),
    ...(['absent', 'alpha', 'beta', 'ga', 'deprecated', 'removed'] as Cell[]).map((c) => h('span.tmm-legend-item', {}, glyph(c), t(c === 'alpha' ? bi('альфа-версия, её включают флагом', 'alpha, switched on by a flag') : c === 'ga' ? bi('GA, общедоступная возможность', 'GA, generally available') : CELL_TITLES[c]))),
    h('span.tmm-legend-item', {}, h('span.tmc-legend-diff', { 'aria-hidden': 'true' }), t(bi('подсвечена строка, у которой в выбранных версиях разные стадии', 'a highlighted row has different stages in the selected versions'))),
    h('span.tmm-legend-item', {}, h('span.tmc-legend-pick', { 'aria-hidden': 'true' }), t(bi('выбранная версия на миниатюре карты', 'a selected version on the mini-map'))),
    s('svg', { width: 0, height: 0, class: 'tmm-defs-holder', 'aria-hidden': 'true' }, defs.el));

  const summaryEl = h('p.tmm-slice.tmc-summary', { 'aria-live': 'polite' });
  const swapsEl = h('section.tmc-swaps');
  const controls = h('div.tmm-toolbar.tmc-controls', {}, diffLabel, foldBtn);
  const scroll = h('div.tmc-scroll', { tabindex: 0, 'aria-label': t(bi('Сравнение версий; столбцы прокручиваются по горизонтали', 'Version comparison; the columns scroll sideways')) });
  const root = h(`div.tmm.tmc${phone ? '.tmm-phone' : ''}`, {}, picker, controls, summaryEl, swapsEl, legend, scroll, card.el);
  clear(host);
  host.append(root);

  let rows = new Map<string, HTMLTableRowElement>();
  let swaps: ReplacementSwap[] = [];

  function render(): void {
    for (const [id, box] of boxes) box.checked = picked.includes(id);
    // One version can be unticked to swap it for another; the last one stays.
    for (const id of picked) boxes.get(id)!.disabled = picked.length === 1;
    diffBox.checked = diffOnly;
    clear(chipsEl);
    chipsEl.append(...picked.map((id) => h('span.tmc-chip', { 'data-version': id }, h('b', {}, id), ' ', h('span.tmm-muted', {}, monthYear(versionById(id)!.date)),
      picked.length > 1 ? h('button.tmc-chip-x', { type: 'button', 'aria-label': t(fmt(bi('Убрать {v} из сравнения', 'Remove {v} from the comparison'), { v: id })), onclick: () => toggleVersion(id, false) }, '×') : null)));
    pickNote.textContent = picked.length === 1
      ? t(fmt(bi('Отметьте ещё одну версию, и таблица покажет, чем она отличается от {v}.', 'Tick one more version, and the table will show how it differs from {v}.'), { v: picked[0] }))
      : picked.length === 2
        ? t(bi('Чтобы заменить версию, снимите её галочку и отметьте другую. Отметьте больше двух версий, и сравнение покажет, что менялось на каждом отрезке между ними.', 'To swap a version, untick it and tick another. Tick more than two versions to see what changed on each step between them.'))
        : '';
    for (const el of [controls, summaryEl, swapsEl, legend, scroll]) el.hidden = picked.length < 2;
    if (picked.length < 2) return;
    const cmp = buildComparison(picked);
    summaryEl.textContent = compareSentence(picked, cmp.counts, cmp.differing, cmp.shown, cmp.passed);
    swaps = replacementsBetween(picked);
    renderSwaps();
    renderTable(cmp);
  }

  function renderSwaps(): void {
    clear(swapsEl);
    if (!swaps.length) return;
    swapsEl.append(h('h3', {}, t(bi('Замены между выбранными версиями', 'Replacements between the selected versions'))),
      h('ul', {}, ...swaps.map((r) => h('li', { 'data-from': r.from.id, 'data-to': r.to.id },
        featBtn(r.from), ` (${cellOf(r.from, r.before) === 'absent' ? t(fmt(bi('появление и удаление между {a} и {b}', 'came and went between {a} and {b}'), { a: r.before, b: r.after })) : `${r.before}: ${t(CELL_TITLES[cellOf(r.from, r.before)])}`})`, h('span.tmc-arrow', { 'aria-hidden': 'true' }, ' → '),
        h('span.sr-only', {}, t(bi(' — на смену пришла возможность ', ' — replaced by '))),
        featBtn(r.to), ` (${r.after}: ${t(CELL_TITLES[cellOf(r.to, r.after)])})`))));
  }

  const cellOf = (f: Feature, v: string) => compareRow(f, [v]).cells[0];

  const featBtn = (f: Feature) => h('button.tmm-link', { type: 'button', 'data-feature': f.id, onclick: () => openFeature(f.id) }, t(f.title));

  function renderTable(cmp = buildComparison(picked)): void {
    const top = scroll.scrollTop;
    const left = scroll.scrollLeft;
    rows = new Map();
    const head = h('tr', {},
      h('th.tmc-corner', { scope: 'col' }, t(bi('Возможность', 'Feature'))),
      ...picked.map((id) => {
        const v = versionById(id)!;
        return h('th.tmc-vhead', { scope: 'col', 'data-version': id },
          h('a.tmc-vid', { href: versionHref(id), title: t(fmt(bi('Страница {v} с песочницей', 'The {v} page with its sandbox'), { v: id })) }, id),
          h('span.tmc-vdate', {}, monthYear(v.date)),
          h('span.tmc-vlinks', {},
            h('a', { href: versionHref(id) }, t(bi('песочница', 'sandbox'))), ' · ',
            h('a', { href: mapHref({ v: id }) }, t(bi('на карте', 'on the map')))));
      }),
      h('th.tmc-mini-head', { scope: 'col' }, miniHeader()));
    const bodies = cmp.layers.map((lc) => {
      const shownRows = diffOnly ? lc.rows.filter((r) => r.differs) : lc.rows;
      const isCollapsed = collapsed.has(lc.layer);
      const toggle = h('button.tmc-layer-toggle', { type: 'button', 'aria-expanded': String(!isCollapsed), 'data-layer': lc.layer, onclick: () => {
        if (collapsed.has(lc.layer)) collapsed.delete(lc.layer);
        else collapsed.add(lc.layer);
        renderTable();
      } }, h('span.tmm-caret', { 'aria-hidden': 'true' }, isCollapsed ? '▸' : '▾'), t(LAYER_TITLES[lc.layer]));
      // The layer heading repeats the version names, since the table scrolls with the page and its head goes out of view.
      const headRow = h('tr.tmc-layer', { 'data-layer': lc.layer },
        h('th.tmc-layer-name', { scope: 'rowgroup' },
          h('div.tmc-layer-in', {}, toggle,
            h('span.tmc-layer-counts', { 'data-layer-counts': lc.layer }, kindCountsLine(lc.counts)),
            h('span.tmm-muted', {}, differLine(lc.differing, lc.rows.length)))),
        ...picked.map((id) => h('td.tmc-layer-ver', { 'aria-hidden': 'true' }, id)),
        h('td.tmc-mini'));
      const body = h('tbody', { 'data-layer': lc.layer }, headRow);
      if (isCollapsed) return body;
      if (!shownRows.length) {
        body.append(h('tr.tmc-none', {}, h('td', { colspan: picked.length + 2 }, t(diffOnly
          ? bi('В этом слое ни одна возможность не изменилась между выбранными версиями.', 'No feature in this layer changed between the selected versions.')
          : bi('Ни одной возможности этого слоя нет в выбранных версиях.', 'None of this layer’s features exist in the selected versions.')))));
        return body;
      }
      for (const r of shownRows) body.append(featureRow(r));
      return body;
    });
    const table = h('table', { class: 'tmc-table' }, h('caption.sr-only', {}, t(bi('Стадии возможностей Kubernetes в выбранных версиях', 'Stages of Kubernetes features in the selected versions'))),
      h('thead', {}, head), ...bodies);
    clear(scroll);
    scroll.append(table);
    scroll.scrollTop = top;
    scroll.scrollLeft = left;
    foldBtn.textContent = collapsed.size ? t(bi('Развернуть все слои', 'Expand all layers')) : t(bi('Свернуть все слои', 'Collapse all layers'));
    markSelected();
  }

  function featureRow(r: Row): HTMLTableRowElement {
    const f = r.feature;
    const notes: Child[] = [];
    r.transitions.forEach((k, i) => {
      if (k) notes.push(h(`span.tmc-badge.tr-${k}`, {}, `${MARK[k]} ${transitionText(k, r.cells[i + 1], picked[i], picked[i + 1])}`));
    });
    for (const sw of swaps) {
      if (sw.from.id === f.id) notes.push(h('span.tmc-swap', {}, t(bi('→ на смену пришла возможность ', '→ replaced by ')), jumpBtn(sw.to)));
      if (sw.to.id === f.id) notes.push(h('span.tmc-swap', {}, t(bi('← пришла на смену возможности ', '← replaces ')), jumpBtn(sw.from)));
    }
    const tr = h('tr.tmc-row', { 'data-feature': f.id, class: [r.differs ? 'is-diff' : '', swaps.some((x) => x.from.id === f.id || x.to.id === f.id) ? 'is-swap' : ''].filter(Boolean).join(' ') },
      h('th.tmc-name', { scope: 'row' },
        h('button.tmc-fname', { type: 'button', onclick: () => openFeature(f.id) }, t(f.title)),
        notes.length ? h('span.tmc-notes', {}, ...notes) : null),
      ...r.cells.map((c, i) => h(`td.tmc-cell.c-${c}${i && r.transitions[i - 1] ? `.tr-${r.transitions[i - 1]}` : ''}`, { 'data-version': picked[i], 'data-stage': c },
        glyph(c), h('span.tmc-stage', {}, t(CELL_TITLES[c])))),
      h('td.tmc-mini', {}, miniBar(f))) as HTMLTableRowElement;
    rows.set(f.id, tr);
    return tr;
  }

  // The quotes are part of the button so that a line break never leaves one of them alone.
  const jumpBtn = (f: Feature) => h('button.tmm-link', { type: 'button', 'data-jump': f.id, onclick: () => jumpTo(f.id) }, lang() === 'ru' ? `«${t(f.title)}»` : t(f.title));

  /** Scrolls to a feature's row (revealing it when the switch or a folded layer hides it) and flashes it. */
  function jumpTo(id: string): void {
    const f = featureById(id);
    if (!f) return;
    if (collapsed.delete(f.layer)) renderTable();
    const tr = rows.get(id);
    // A row hidden by "Differences only" stays hidden: its card says what it is instead.
    if (!tr) { openFeature(id); return; }
    tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
    tr.classList.remove('is-flash');
    void tr.offsetWidth;
    tr.classList.add('is-flash');
    tr.querySelector<HTMLButtonElement>('.tmc-fname')?.focus({ preventScroll: true });
  }

  /** Version labels over the miniature column, at the positions of the picked versions. */
  function miniHeader(): SVGElement {
    const svg = s('svg.tmc-mini-svg', { width: mini.width, height: 34, viewBox: `0 0 ${mini.width} 34`, role: 'img', 'aria-label': t(fmt(bi('Миниатюра карты с {a} по {b}', 'Mini-map from {a} to {b}'), { a: VERSIONS[0].id, b: VERSIONS[VERSIONS.length - 1].id })) });
    for (const y of mini.years) if (y.year % 2 === 0 && y.year >= 2014) svg.append(s('text.tmc-mini-year', { x: y.x + 1, y: 10 }, String(y.year)));
    for (const id of picked) {
      const x = mini.xOfVersion(id) + MINI_COL / 2;
      svg.append(s('line.tmc-pick-line', { x1: x, x2: x, y1: 14, y2: 34 }));
      svg.append(s('text.tmc-mini-ver', { x: x + 2, y: 22 }, id));
    }
    return svg;
  }

  /** The feature's whole bar from the map, shrunk, with the picked versions marked. */
  function miniBar(f: Feature): SVGElement {
    const svg = s('svg.tmc-mini-svg', { width: mini.width, height: 14, viewBox: `0 ${BAR_Y - 7} ${mini.width} 14`, 'aria-hidden': 'true' });
    const { segments, endX } = featureSegments(f, mini);
    for (const seg of segments) svg.append(drawSegment(seg.stage, seg.x0, seg.x1, defs));
    if (endX !== undefined) svg.append(s('path.tmm-cut', { d: `M${endX},${BAR_Y - 5} v10` }));
    for (const id of picked) {
      const x = mini.xOfVersion(id) + MINI_COL / 2;
      svg.append(s('line.tmc-pick-line', { x1: x, x2: x, y1: BAR_Y - 7, y2: BAR_Y + 7 }));
    }
    return svg;
  }

  function markSelected(): void {
    for (const [id, tr] of rows) tr.classList.toggle('is-sel', id === selected);
  }

  function openFeature(id: string): void {
    const f = featureById(id);
    if (!f) return;
    selected = id;
    const r = compareRow(f, picked);
    const now = h('p.tmm-card-now.tmc-card-now', {}, t(bi('В выбранных версиях: ', 'In the selected versions: ')),
      ...picked.flatMap((v, i) => [i ? ' · ' : '', h('b', {}, v), ' ', h(`span.tmm-chip.st-${r.cells[i] === 'absent' ? 'absent' : r.cells[i]}`, {}, t(CELL_TITLES[r.cells[i]]))]));
    card.open(`feature:${id}`, t(f.title), featureCardBody(f, {
      now: [now],
      onFeature: (x) => { jumpTo(x); openFeature(x); },
      taskLinks: TASK_PAGES_READY,
      more: [h('p.tmm-go', {}, h('a', { href: mapHref({ feature: f.id, v: picked[picked.length - 1] }) }, t(bi('Показать на карте функциональности →', 'Show on the functionality map →'))))],
    }), t(LAYER_TITLES[f.layer]));
    markSelected();
    emit();
  }

  function toggleVersion(id: string, on: boolean): void {
    const next = on ? sortVersions([...picked, id]) : picked.filter((x) => x !== id);
    if (!next.length) { render(); return; }
    if (next.length === 1) {
      // Half of a swap: wait for the next tick, keep the address as it was.
      picked = next;
      card.close();
      render();
      return;
    }
    setVersions(next);
  }

  function setVersions(ids: string[]): void {
    const next = sortVersions(ids);
    if (next.length < 2) return;
    picked = next;
    render();
    if (selected) openFeature(selected);
    else emit();
  }

  function setDiffOnly(on: boolean): void {
    diffOnly = on;
    diffBox.checked = on;
    renderTable();
    emit();
  }

  function emit(): void {
    opts.onState?.({ versions: picked, diffOnly, ...(selected ? { feature: selected } : {}) });
  }

  render();
  if (opts.feature && featureById(opts.feature)) openFeature(opts.feature);
  // The address may have named unknown versions: write back what is shown.
  else emit();

  return {
    root,
    setVersions,
    setDiffOnly,
    openFeature,
    dispose: () => card.dispose(),
  };
}

/** The stage of a cell as a short piece of the map's bar. */
export function cellGlyph(c: Cell, defs: Defs): SVGElement {
  const svg = s('svg.tmm-legend-svg.tmc-glyph', { width: 40, height: 14, viewBox: `0 ${BAR_Y - 7} 40 14`, 'aria-hidden': 'true' });
  if (c === 'absent') svg.append(s('line.tmc-absent', { x1: 4, x2: 36, y1: BAR_Y, y2: BAR_Y }));
  else if (c === 'removed') svg.append(s('rect.tmm-seg.seg-ga.tmc-gone', { x: 2, y: BAR_Y - 3.5, width: 16, height: 7 }), s('path.tmm-cut', { d: `M18,${BAR_Y - 6} v12 M15,${BAR_Y - 6} l6,12` }));
  else svg.append(drawSegment(c, 2, 38, defs));
  return svg;
}

