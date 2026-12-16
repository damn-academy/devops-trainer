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
import { makeCard, nextFrame } from './card';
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

/** Text of a cell: the stage, or "not yet" before the first stage. */
export const CELL_TITLES: Record<Cell, Bi> = { ...STAGE_TITLES, absent: bi('ещё нет', 'not yet') };

const KIND_TITLES: Record<CountKind, Bi> = {
  appeared: bi('появились', 'appeared'),
  matured: bi('перешли в бету или GA', 'moved to beta or GA'),
  deprecated: bi('объявлены устаревшими', 'deprecated'),
  removed: bi('удалены', 'removed'),
};

/** What happened to one feature, said about it, with the version it happened by. */
function transitionText(k: Transition, to: Cell, v: string): string {
  // Nouns, not verbs: feature names have every grammatical gender in Russian.
  const by: Record<Transition, Bi> = {
    appeared: bi('появление к {v}', 'appeared by {v}'),
    matured: to === 'ga' ? bi('GA к {v}', 'GA by {v}') : bi('бета к {v}', 'beta by {v}'),
    deprecated: bi('устаревание к {v}', 'deprecated by {v}'),
    removed: bi('удаление к {v}', 'removed by {v}'),
    restored: bi('возвращение к {v}', 'back by {v}'),
  };
  return t(fmt(by[k], { v }));
}

const MARK: Record<Transition, string> = { appeared: '+', matured: '↑', deprecated: '!', removed: '×', restored: '↺' };

/** "появились: 12 · удалены: 3", skipping zeros. */
export function kindCountsLine(c: KindCounts): string {
  const parts = COUNT_KINDS.filter((k) => c[k]).map((k) => `${t(KIND_TITLES[k])}: ${c[k]}`);
  return parts.length ? parts.join(' · ') : t(bi('без изменений', 'no changes'));
}

/** Russian verb agreeing with a number: 1, 21 → singular; otherwise plural. */
const ruVerb = (n: number, one: string, many: string) => (n % 10 === 1 && n % 100 !== 11 ? one : many);

/** The sentence over the comparison: which versions, and what happened between them. */
export function compareSentence(versions: readonly string[], c: KindCounts, differing: number, shown: number): string {
  const vs = versions.map((id) => `${id} (${monthYear(versionById(id)!.date)})`);
  const list = vs.length > 1 ? `${vs.slice(0, -1).join(', ')} ${t(bi('и', 'and'))} ${vs[vs.length - 1]}` : vs[0];
  if (lang() === 'ru') {
    const parts = [
      `${ruVerb(c.appeared, 'появилась', 'появились')} ${count(c.appeared, ['возможность', 'возможности', 'возможностей'], ['', ''])} карты`,
      `${c.matured} ${ruVerb(c.matured, 'перешла', 'перешли')} в бету или GA`,
      `${c.deprecated} ${ruVerb(c.deprecated, 'объявлена устаревшей', 'объявлены устаревшими')}`,
      `${c.removed} ${ruVerb(c.removed, 'удалена', 'удалены')}`,
    ];
    return `Выбраны ${list}. Между ними ${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}. Состояние различается у ${differing} из ${count(shown, ['возможности', 'возможностей', 'возможностей'], ['', ''])}, которые есть хотя бы в одной из версий.`;
  }
  return `Picked: ${list}. Between them, ${count(c.appeared, ['', '', ''], ['feature', 'features'])} of the map appeared, ${c.matured} moved to beta or GA, ${c.deprecated} ${c.deprecated === 1 ? 'was' : 'were'} deprecated and ${c.removed} ${c.removed === 1 ? 'was' : 'were'} removed. The state differs for ${differing} of the ${shown} features present in at least one of the versions.`;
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
    ...(['absent', 'alpha', 'beta', 'ga', 'deprecated', 'removed'] as Cell[]).map((c) => h('span.tmm-legend-item', {}, glyph(c), t(c === 'alpha' ? bi('альфа, включают флагом', 'alpha, switched on by a flag') : c === 'ga' ? bi('GA, общедоступна', 'GA, generally available') : CELL_TITLES[c]))),
    h('span.tmm-legend-item', {}, h('span.tmc-legend-diff', { 'aria-hidden': 'true' }), t(bi('подсвеченная строка различается в выбранных версиях', 'a highlighted row differs between the picked versions'))),
    h('span.tmm-legend-item', {}, h('span.tmc-legend-pick', { 'aria-hidden': 'true' }), t(bi('выбранная версия на миниатюре карты', 'a picked version on the miniature of the map'))),
    s('svg', { width: 0, height: 0, class: 'tmm-defs-holder', 'aria-hidden': 'true' }, defs.el));

  const summaryEl = h('p.tmm-slice.tmc-summary', { 'aria-live': 'polite' });
  const swapsEl = h('section.tmc-swaps');
  const controls = h('div.tmm-toolbar.tmc-controls', {}, diffLabel, foldBtn);
  const scroll = h('div.tmc-scroll', { tabindex: 0, 'aria-label': t(bi('Сравнение версий, прокручивается по горизонтали', 'Version comparison, scrolls horizontally')) });
  const root = h(`div.tmm.tmc${phone ? '.tmm-phone' : ''}`, {}, picker, controls, summaryEl, swapsEl, legend, scroll, card.el);
  clear(host);
  host.append(root);

  let rows = new Map<string, HTMLTableRowElement>();
  let swaps: ReplacementSwap[] = [];

  function render(): void {
    for (const [id, box] of boxes) box.checked = picked.includes(id);
    // Two versions are the least a comparison needs: their boxes cannot be unticked.
    for (const id of picked) boxes.get(id)!.disabled = picked.length <= 2;
    diffBox.checked = diffOnly;
    clear(chipsEl);
    chipsEl.append(...picked.map((id) => h('span.tmc-chip', { 'data-version': id }, h('b', {}, id), ' ', h('span.tmm-muted', {}, monthYear(versionById(id)!.date)),
      picked.length > 2 ? h('button.tmc-chip-x', { type: 'button', 'aria-label': t(fmt(bi('Убрать {v} из сравнения', 'Remove {v} from the comparison'), { v: id })), onclick: () => toggleVersion(id, false) }, '×') : null)));
    pickNote.textContent = picked.length <= 2
      ? t(bi('Отметьте ещё версии, чтобы увидеть путь через них; снять галочку можно, когда выбрано больше двух.', 'Tick more versions to see the road through them; a box can be unticked once more than two are picked.'))
      : '';
    const cmp = buildComparison(picked);
    summaryEl.textContent = compareSentence(picked, cmp.counts, cmp.differing, cmp.shown);
    swaps = replacementsBetween(picked);
    renderSwaps();
    renderTable(cmp);
  }

  function renderSwaps(): void {
    clear(swapsEl);
    if (!swaps.length) return;
    swapsEl.append(h('h3', {}, t(bi('Замены между выбранными версиями', 'Replacements between the picked versions'))),
      h('ul', {}, ...swaps.map((r) => h('li', { 'data-from': r.from.id, 'data-to': r.to.id },
        featBtn(r.from), ` (${r.before}: ${t(CELL_TITLES[cellOf(r.from, r.before)])})`, h('span.tmc-arrow', { 'aria-hidden': 'true' }, ' → '),
        h('span.sr-only', {}, t(bi(' заменена на ', ' replaced by '))),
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
      const headRow = h('tr.tmc-layer', { 'data-layer': lc.layer },
        h('th', { scope: 'rowgroup', colspan: picked.length + 2 },
          h('div.tmc-layer-in', {}, toggle,
            h('span.tmc-layer-counts', { 'data-layer-counts': lc.layer }, kindCountsLine(lc.counts)),
            h('span.tmm-muted', {}, t(fmt(bi('различаются {d} из {n}', '{d} of {n} differ'), { d: lc.differing, n: lc.rows.length }))))));
      const body = h('tbody', { 'data-layer': lc.layer }, headRow);
      if (isCollapsed) return body;
      if (!shownRows.length) {
        body.append(h('tr.tmc-none', {}, h('td', { colspan: picked.length + 2 }, t(diffOnly
          ? bi('В этом слое ни одна возможность не изменилась между выбранными версиями.', 'No feature of this layer changed between the picked versions.')
          : bi('Ни одной возможности этого слоя нет в выбранных версиях.', 'No feature of this layer exists in the picked versions.')))));
        return body;
      }
      for (const r of shownRows) body.append(featureRow(r));
      return body;
    });
    const table = h('table', { class: 'tmc-table' }, h('caption.sr-only', {}, t(bi('Стадии возможностей Kubernetes в выбранных версиях', 'Stages of Kubernetes features in the picked versions'))),
      h('thead', {}, head), ...bodies);
    clear(scroll);
    scroll.append(table);
    scroll.scrollTop = top;
    scroll.scrollLeft = left;
    // Layer headings stick under the version headings, whose height depends on the font.
    nextFrame(() => scroll.style.setProperty('--tmc-head', `${table.tHead?.offsetHeight ?? 64}px`));
    foldBtn.textContent = collapsed.size ? t(bi('Развернуть все слои', 'Expand all layers')) : t(bi('Свернуть все слои', 'Collapse all layers'));
    markSelected();
  }

  function featureRow(r: Row): HTMLTableRowElement {
    const f = r.feature;
    const notes: Child[] = [];
    r.transitions.forEach((k, i) => {
      if (k) notes.push(h(`span.tmc-badge.tr-${k}`, {}, `${MARK[k]} ${transitionText(k, r.cells[i + 1], picked[i + 1])}`));
    });
    for (const sw of swaps) {
      if (sw.from.id === f.id) notes.push(h('span.tmc-swap', {}, t(bi('→ на смену пришла возможность «', '→ replaced by “')), jumpBtn(sw.to), t(bi('»', '”'))));
      if (sw.to.id === f.id) notes.push(h('span.tmc-swap', {}, t(bi('← пришла на смену возможности «', '← replaced “')), jumpBtn(sw.from), t(bi('»', '”'))));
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

  const jumpBtn = (f: Feature) => h('button.tmm-link', { type: 'button', 'data-jump': f.id, onclick: () => jumpTo(f.id) }, t(f.title));

  /** Scrolls to a feature's row (revealing it when the switch or a folded layer hides it) and flashes it. */
  function jumpTo(id: string): void {
    const f = featureById(id);
    if (!f) return;
    let changed = false;
    if (collapsed.delete(f.layer)) changed = true;
    if (diffOnly && !compareRow(f, picked).differs) { diffOnly = false; changed = true; }
    if (changed) { renderTable(); diffBox.checked = diffOnly; emit(); }
    const tr = rows.get(id);
    if (!tr) return;
    tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
    tr.classList.remove('is-flash');
    void tr.offsetWidth;
    tr.classList.add('is-flash');
    tr.querySelector<HTMLButtonElement>('.tmc-fname')?.focus({ preventScroll: true });
  }

  /** Version labels over the miniature column, at the positions of the picked versions. */
  function miniHeader(): SVGElement {
    const svg = s('svg.tmc-mini-svg', { width: mini.width, height: 34, viewBox: `0 0 ${mini.width} 34`, role: 'img', 'aria-label': t(fmt(bi('Миниатюра карты с {a} по {b}', 'Miniature of the map from {a} to {b}'), { a: VERSIONS[0].id, b: VERSIONS[VERSIONS.length - 1].id })) });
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
    const now = h('p.tmm-card-now.tmc-card-now', {}, t(bi('В выбранных версиях: ', 'In the picked versions: ')),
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
    if (next.length < 2) { render(); return; }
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

