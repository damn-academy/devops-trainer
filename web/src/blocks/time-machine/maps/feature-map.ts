// The functionality map: every feature of features.ts as a bar on the shared
// version axis, in eight collapsible layer lanes. The bar's line shows the
// stage (dashed alpha, thin beta, solid GA, hatched after deprecation, cut off
// at removal), arcs lead from a replaced feature to the one that replaced it,
// and a version cursor slices the map: bars that did not exist in that
// version fade, each lane counts its features by stage, and a list says what
// changed in that version. Tapping a bar opens its card.

import { clear, h, s, type Child } from '../../../core/dom';
import { bi, count, fmt, lang, t, type Bi } from '../../../core/i18n';
import { VERSIONS, type Era } from '../data/versions';
import { FEATURES, LAYERS, featureById, type Feature, type Layer, type Stage } from '../data/features';
import { projectById } from '../data/landscape';
import { makeAxis, type Axis } from './axis';
import { cardSection, ext, makeCard, nextFrame } from './card';
import { AXIS_H, drawAxisHeader, drawFeatureBar, drawGrid, drawSegment, makeDefs, slideLabels } from './draw';
import { ERA_TITLES, FIRST_STAGE_EVENTS, LAYER_TITLES, STAGE_EVENTS, STAGE_TITLES, TASK_TITLES, fullDate } from './labels';
import { BAR_Y, layoutFeatureMap, type FeatureMapLayout } from './layout';
import { TASK_PAGES_READY, landscapeHref, taskHref, versionHref } from './links';
import { CHANGE_ORDER, changesIn, matchesQuery, replacedBy, sliceAt, stageAtVersion, type ChangeKind, type StageCounts } from './slice';

export interface FeatureMapOptions {
  /** Feature whose card opens at start. */
  feature?: string;
  /** Cursor version at start; the latest version by default. */
  version?: string;
  /** Link task names to their pages (milestone 3). */
  taskLinks?: boolean;
  /** Force the phone layout; by default it follows the viewport width. */
  phone?: boolean;
  /** Called when the cursor moves or a card opens or closes, to keep the address in step. */
  onState?(state: { feature?: string; version: string }): void;
}

export interface FeatureMapHandle {
  root: HTMLElement;
  setVersion(id: string): void;
  openFeature(id: string): void;
  closeCard(): void;
  dispose(): void;
}

export const ERA_TEXT: Record<Era, Bi> = {
  A: bi(
    'Первые публичные версии осени 2014 года. Командная строка называлась kubecfg, объекты хранились в etcd второй версии, а узлы находили свои поды, читая etcd напрямую.',
    'The first public releases of autumn 2014. The command-line tool was kubecfg, objects were kept in etcd v2, and nodes found their pods by reading etcd directly.'),
  B: bi(
    'В v0.5 появилась командная строка kubectl, а kubecfg ещё некоторое время оставалась в комплекте. Узлы по-прежнему читали свои поды из etcd.',
    'v0.5 brought the kubectl command-line tool, while kubecfg stayed in the box for a while. Nodes still read their pods from etcd.'),
  C: bi(
    'Kubelet узнаёт о своих подах у API-сервера и сам записывает их статус. В эту эпоху вышла версия v1.0, а хранилищем оставался etcd второй версии.',
    'The kubelet learns about its pods from the API server and writes their status itself. Version v1.0 came out in this era, and etcd v2 remained the storage.'),
  D: bi(
    'С v1.6 control plane хранит данные в etcd третьей версии, а с v1.14 узел ещё и продлевает свой Lease, по которому control plane понимает, что узел работает.',
    'From v1.6 the control plane keeps its data in etcd v3, and from v1.14 a node also renews its Lease, which tells the control plane the node is alive.'),
};

const CHANGE_TITLES: Record<ChangeKind, Bi> = {
  added: bi('Появились', 'Appeared'),
  promoted: bi('Перешли в бету или GA', 'Moved to beta or GA'),
  deprecated: bi('Объявлены устаревшими', 'Deprecated'),
  removed: bi('Удалены', 'Removed'),
};

const phoneQuery = () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 700px)').matches;

/** "GA 12 · бета 5 · альфа 3 · устарели 1", skipping zeros. */
export function countsLine(c: StageCounts): string {
  const parts: string[] = [];
  if (c.ga) parts.push(`GA ${c.ga}`);
  if (c.beta) parts.push(`${t(bi('бета', 'beta'))} ${c.beta}`);
  if (c.alpha) parts.push(`${t(bi('альфа', 'alpha'))} ${c.alpha}`);
  if (c.deprecated) parts.push(`${t(bi('устаревание', 'deprecated'))} ${c.deprecated}`);
  return parts.length ? parts.join(' · ') : t(bi('ещё ни одной', 'none yet'));
}

/** The sentence over the map that describes the slice at the cursor. */
export function sliceSentence(version: string): string {
  const v = VERSIONS.find((x) => x.id === version)!;
  const c = sliceAt(version).total;
  const n = c.alpha + c.beta + c.ga + c.deprecated;
  if (lang() === 'ru') {
    const one = (x: number) => x % 10 === 1 && x % 100 !== 11;
    const parts: string[] = [];
    if (c.ga) parts.push(`${c.ga} ${one(c.ga) ? 'общедоступна' : 'общедоступны'} (GA)`);
    if (c.beta) parts.push(`${c.beta} ${one(c.beta) ? 'находится' : 'находятся'} в бете`);
    if (c.alpha) parts.push(`${c.alpha} ${one(c.alpha) ? 'находится' : 'находятся'} в альфе`);
    if (c.deprecated) parts.push(`ещё ${c.deprecated} ${one(c.deprecated) ? 'объявлена устаревшей, но пока работает' : 'объявлены устаревшими, но пока работают'}`);
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')}, а ${parts[parts.length - 1]}` : parts[0];
    return `Kubernetes ${v.id} вышел ${fullDate(v.date)}. В этой версии есть ${count(n, ['возможность', 'возможности', 'возможностей'], ['', ''])} карты.${list ? ` Из них ${list}.` : ''}`;
  }
  const parts: string[] = [];
  if (c.ga) parts.push(`${c.ga} generally available (GA)`);
  if (c.beta) parts.push(`${c.beta} in beta`);
  if (c.alpha) parts.push(`${c.alpha} in alpha`);
  if (c.deprecated) parts.push(`${c.deprecated} deprecated but still working`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `Kubernetes ${v.id} came out on ${fullDate(v.date)}. ${n} of the features on this map ${n === 1 ? 'works' : 'work'} in it${list ? `: ${list}` : ''}.`;
}

export function mountFeatureMap(host: HTMLElement, opts: FeatureMapOptions = {}): FeatureMapHandle {
  const phone = opts.phone ?? phoneQuery();
  const taskLinks = opts.taskLinks ?? TASK_PAGES_READY;
  const axis: Axis = makeAxis({ colW: phone ? 22 : 24 });
  const defs = makeDefs();
  // An unknown version in the address falls back to the latest, like no version at all.
  const asked = VERSIONS.findIndex((v) => v.id === opts.version);
  let cursor = asked >= 0 ? asked : VERSIONS.length - 1;
  let selected: string | undefined;
  let query = '';
  let onlyLayer: Layer | '' = '';
  const first = opts.feature ? featureById(opts.feature) : undefined;
  const collapsed = new Set<Layer>(phone ? LAYERS.filter((l) => l !== (first?.layer ?? 'workloads')) : []);
  let layout: FeatureMapLayout;

  const card = makeCard(() => {
    selected = undefined;
    markSelection();
    emit();
  });

  // ── toolbar ──
  const range = h('input.tmm-range', { type: 'range', min: 0, max: VERSIONS.length - 1, step: 1, value: cursor, 'aria-label': t(bi('Версия Kubernetes на срезе', 'Kubernetes version of the slice')) }) as HTMLInputElement;
  const verOut = h('output.tmm-ver-out', { 'aria-live': 'polite' });
  const prevBtn = h('button.btn.ghost.tmm-step', { type: 'button', 'aria-label': t(bi('Предыдущая версия', 'Previous version')) }, '←');
  const nextBtn = h('button.btn.ghost.tmm-step', { type: 'button', 'aria-label': t(bi('Следующая версия', 'Next version')) }, '→');
  const search = h('input.tmm-search', { type: 'search', placeholder: t(bi('Найти: StatefulSet, CRD, Ingress…', 'Find: StatefulSet, CRD, Ingress…')), 'aria-label': t(bi('Найти возможность по названию', 'Find a feature by name')) }) as HTMLInputElement;
  const layerSel = h('select.tmm-layer-sel', { 'aria-label': t(bi('Показать слой', 'Show layer')) },
    h('option', { value: '' }, t(bi('Все слои', 'All layers'))),
    ...LAYERS.map((l) => h('option', { value: l }, t(LAYER_TITLES[l])))) as HTMLSelectElement;
  const foldBtn = h('button.btn.ghost.tmm-fold', { type: 'button' });
  const toolbar = h('div.tmm-toolbar', {},
    h('div.tmm-cursor-ctl', {}, h('span.tmm-ctl-label', {}, t(bi('Версия', 'Version'))), prevBtn, range, nextBtn, verOut),
    h('div.tmm-filter-ctl', {}, search, layerSel, foldBtn));

  // ── legend ──
  const sample = (stage: string) => {
    const svg = s('svg.tmm-legend-svg', { width: 40, height: 14, viewBox: `0 ${BAR_Y - 8} 40 14`, 'aria-hidden': 'true' });
    svg.append(drawSegment(stage, 2, 38, defs));
    return svg;
  };
  const legendItem = (glyph: Element, text: Bi) => h('span.tmm-legend-item', {}, glyph, t(text));
  const cutGlyph = s('svg.tmm-legend-svg', { width: 40, height: 14, viewBox: `0 ${BAR_Y - 8} 40 14`, 'aria-hidden': 'true' },
    s('rect.tmm-seg.seg-ga', { x: 2, y: BAR_Y - 3.5, width: 22, height: 7 }), s('path.tmm-cut', { d: `M24,${BAR_Y - 6} v12 M21,${BAR_Y - 6} l6,12` }));
  const arcGlyph = s('svg.tmm-legend-svg', { width: 40, height: 14, viewBox: '0 0 40 14', 'aria-hidden': 'true' },
    s('path.tmm-arc', { d: 'M2,3 C14,3 24,11 36,11', 'marker-end': `url(#${defs.arrow})` }));
  const curGlyph = h('span.tmm-legend-cur', { 'aria-hidden': 'true' });
  const legendDefs = s('svg', { width: 0, height: 0, class: 'tmm-defs-holder', 'aria-hidden': 'true' }, defs.el);
  const legend = h('div.tmm-legend', {},
    h('span.tmm-legend-title', {}, t(bi('Легенда', 'Legend'))),
    legendItem(sample('alpha'), bi('альфа-версия, её включают флагом', 'alpha, switched on by a flag')),
    legendItem(sample('beta'), bi('бета', 'beta')),
    legendItem(sample('ga'), bi('GA, общедоступная возможность', 'GA, generally available')),
    legendItem(sample('deprecated'), bi('объявлена устаревшей', 'deprecated')),
    legendItem(cutGlyph, bi('удалена', 'removed')),
    legendItem(arcGlyph, bi('дуга от старой возможности к той, что пришла ей на смену', 'replacement: from the old feature to the new one')),
    legendItem(curGlyph, bi('выбранная версия; бледные полосы показывают возможности, которых в ней нет', 'chosen version; faded bars are features it does not have')),
    legendDefs);

  const sliceEl = h('p.tmm-slice', { 'aria-live': 'polite' });

  // ── map ──
  const axisSvg = drawAxisHeader(axis);
  const plotHost = h('div.tmm-plot');
  const gutter = h('div.tmm-gutter');
  const corner = h('div.tmm-corner', {}, t(bi('Слой', 'Layer')));
  const axisHost = h('div.tmm-axis', {}, axisSvg);
  const grid = h('div.tmm-grid', { style: `--ah:${AXIS_H}px` }, corner, axisHost, gutter, plotHost);
  const scroll = h('div.tmm-scroll', { tabindex: 0, 'aria-label': t(bi('Карта функциональности, прокручивается по горизонтали', 'Functionality map, scrolls horizontally')) }, grid);
  const changesEl = h('section.tmm-changes');
  const root = h(`div.tmm.tmm-fmap${phone ? '.tmm-phone' : ''}`, {}, toolbar, legend, sliceEl, scroll, changesEl, card.el);
  clear(host);
  host.append(root);

  let plotSvg: SVGSVGElement;
  let cursorBand: SVGElement;
  let bars = new Map<string, SVGElement>();
  let laneCounts = new Map<Layer, HTMLElement>();
  let histos = new Map<Layer, SVGElement>();

  const visible = () => FEATURES.filter((f) => matchesQuery(f, query) && (!onlyLayer || f.layer === onlyLayer));

  function render(): void {
    const features = visible();
    layout = layoutFeatureMap({ features, axis, label: (f) => t(f.title), collapsed, layers: onlyLayer ? [onlyLayer] : LAYERS });
    const height = Math.max(layout.height, 40);
    plotSvg = s('svg.tmm-plot-svg', { width: axis.width, height, viewBox: `0 0 ${axis.width} ${height}` }) as SVGSVGElement;
    plotSvg.append(drawGrid(axis, height));
    cursorBand = s('rect.tmm-cursor-band', { x: 0, y: 0, width: axis.colW, height });
    plotSvg.append(cursorBand);
    bars = new Map();
    histos = new Map();
    for (const lane of layout.lanes) {
      plotSvg.append(s('rect.tmm-lane-bg', { x: 0, y: lane.y, width: axis.width, height: lane.h }));
      if (lane.collapsed) {
        const g = s('g.tmm-histo', { transform: `translate(0,${lane.y})`, 'data-layer': lane.key });
        histos.set(lane.key, g);
        drawHisto(g, lane.key, features.filter((f) => f.layer === lane.key), lane.h);
        plotSvg.append(g);
        continue;
      }
    }
    const arcs = s('g.tmm-arcs');
    for (const a of layout.arcs) {
      arcs.append(s(`g.tmm-arc-g${a.far ? '.is-far' : ''}`, { 'data-from': a.from.id, 'data-to': a.to.id },
        s('path.tmm-arc', { d: a.d, 'marker-end': `url(#${defs.arrow})` }),
        s('text.tmm-arc-label', { x: a.mid.x - 3, y: a.mid.y + 3, 'text-anchor': 'end' }, t(bi('замена', 'replaced')))));
    }
    for (const lane of layout.lanes) {
      if (lane.collapsed) continue;
      for (const b of lane.bars) {
        const el = drawFeatureBar(b, defs, barAria(b.item));
        bars.set(b.id, el);
        plotSvg.append(el);
      }
    }
    plotSvg.append(arcs);
    clear(plotHost);
    plotHost.append(plotSvg);
    slideLabels(scroll, plotSvg);
    // Gutter with the lane labels.
    clear(gutter);
    gutter.style.height = `${height}px`;
    laneCounts = new Map();
    for (const lane of layout.lanes) {
      const n = features.filter((f) => f.layer === lane.key).length;
      const countEl = h('span.tmm-lane-counts');
      laneCounts.set(lane.key, countEl);
      const toggle = h('button.tmm-lane-toggle', { type: 'button', 'aria-expanded': String(!lane.collapsed), 'data-layer': lane.key },
        h('span.tmm-caret', { 'aria-hidden': 'true' }, lane.collapsed ? '▸' : '▾'), t(LAYER_TITLES[lane.key]));
      toggle.addEventListener('click', () => {
        if (collapsed.has(lane.key)) collapsed.delete(lane.key);
        else collapsed.add(lane.key);
        render();
      });
      gutter.append(h('div.tmm-lane-label', { style: `top:${lane.y}px;height:${lane.h}px`, 'data-layer': lane.key }, toggle,
        h('span.tmm-lane-n', {}, count(n, ['возможность', 'возможности', 'возможностей'], ['feature', 'features'])), countEl));
    }
    if (!layout.lanes.some((l) => l.bars.length)) {
      plotSvg.append(s('text.tmm-empty', { x: 12, y: 24 }, t(bi('Ни одна возможность не подходит под поиск. Очистите поле поиска или выберите «Все слои».', 'No feature matches the search. Clear the search box or choose “All layers”.'))));
    }
    foldBtn.textContent = collapsed.size ? t(bi('Развернуть все слои', 'Expand all layers')) : t(bi('Свернуть все слои', 'Collapse all layers'));
    updateCursor(false);
    markSelection();
  }

  /** The collapsed lane: per version, a column as tall as the number of features alive, darker for GA. */
  function drawHisto(g: SVGElement, layer: Layer, fs: Feature[], laneH: number): void {
    const max = Math.max(1, ...VERSIONS.map((v) => fs.filter((f) => { const st = stageAtVersion(f, v.id); return st && st !== 'removed'; }).length));
    const hMax = laneH - 10;
    VERSIONS.forEach((v, i) => {
      let ga = 0;
      let rest = 0;
      for (const f of fs) {
        const st = stageAtVersion(f, v.id);
        if (st === 'ga' || st === 'deprecated') ga++;
        else if (st === 'alpha' || st === 'beta') rest++;
      }
      const x = axis.xOfIndex(i) + 3;
      const w = axis.colW - 6;
      const hg = (ga / max) * hMax;
      const hr = (rest / max) * hMax;
      g.append(s('rect.tmm-histo-ga', { x, y: laneH - 5 - hg, width: w, height: hg, 'data-ver': i }));
      g.append(s('rect.tmm-histo-pre', { x, y: laneH - 5 - hg - hr, width: w, height: hr }));
    });
    g.append(s('title', {}, t(fmt(bi('Слой «{l}» свёрнут: высота столбика показывает, сколько возможностей работало в каждой версии, а тёмная часть столбика показывает, сколько из них были общедоступны (GA).', 'The “{l}” layer is collapsed: each column shows how many of its features worked in that version, and the dark part shows the generally available ones.'), { l: t(LAYER_TITLES[layer]) }))));
  }

  function barAria(f: Feature): string {
    const v = VERSIONS[cursor].id;
    const st = stageAtVersion(f, v);
    const at = st ? `${v}: ${t(STAGE_TITLES[st])}` : `${v}: ${t(bi('ещё нет', 'not yet'))}`;
    return `${t(f.title)}, ${t(LAYER_TITLES[f.layer])}, ${at}`;
  }

  function updateCursor(scrollIntoView: boolean): void {
    const v = VERSIONS[cursor];
    range.value = String(cursor);
    verOut.textContent = `${v.id} · ${fullDate(v.date)}`;
    prevBtn.toggleAttribute('disabled', cursor === 0);
    nextBtn.toggleAttribute('disabled', cursor === VERSIONS.length - 1);
    const x = axis.xOfIndex(cursor);
    cursorBand.setAttribute('x', String(x));
    axisSvg.querySelector('.tmm-axis-cur')?.setAttribute('x', String(x));
    for (const el of axisSvg.querySelectorAll('.tmm-ver')) el.classList.toggle('is-cur', Number((el as SVGElement).dataset.ver) === cursor);
    for (const [id, el] of bars) {
      const f = featureById(id)!;
      const st = stageAtVersion(f, v.id);
      el.classList.toggle('is-off', !st || st === 'removed');
      el.setAttribute('aria-label', barAria(f));
    }
    for (const g of plotSvg.querySelectorAll('.tmm-arc-g')) {
      const to = featureById((g as SVGElement).dataset.to!)!;
      const st = stageAtVersion(to, v.id);
      g.classList.toggle('is-off', !st);
    }
    for (const el of histos.values()) for (const r of el.querySelectorAll('[data-ver]')) r.classList.toggle('is-cur', Number((r as SVGElement).dataset.ver) === cursor);
    const slice = sliceAt(v.id, visible());
    for (const [layer, el] of laneCounts) el.textContent = `${v.id}: ${countsLine(slice.byLayer[layer])}`;
    sliceEl.textContent = sliceSentence(v.id);
    renderChanges();
    if (scrollIntoView) {
      const left = scroll.scrollLeft;
      const gw = gutter.offsetWidth;
      const view = scroll.clientWidth - gw;
      if (x < left || x + axis.colW > left + view) scroll.scrollLeft = Math.max(0, x - view / 2);
    }
  }

  function renderChanges(): void {
    const v = VERSIONS[cursor];
    const list = changesIn(v.id);
    clear(changesEl);
    changesEl.append(h('h3', {}, t(fmt(bi('Что изменилось в {v}', 'What changed in {v}'), { v: v.id }))));
    if (!list.length) {
      changesEl.append(h('p', {}, t(bi('В этой версии ни одна возможность карты не сменила стадию. Передвиньте бегунок к соседней версии.', 'No feature on the map changed stage in this version. Move the slider to a neighbouring version.'))));
    }
    for (const kind of CHANGE_ORDER) {
      const items = list.filter((c) => c.kind === kind);
      if (!items.length) continue;
      changesEl.append(h('div.tmm-change-group', { 'data-kind': kind },
        h('h4', {}, `${t(CHANGE_TITLES[kind])} (${items.length})`),
        h('ul', {}, ...items.map((c) => h('li', {},
          h('button.tmm-link', { type: 'button', 'data-feature': c.feature.id, onclick: () => openFeature(c.feature.id, true) }, t(c.feature.title)),
          ' ', h(`span.tmm-chip.st-${c.stage}`, {}, t(STAGE_TITLES[c.stage])),
          ' ', h('span.tmm-muted', {}, t(LAYER_TITLES[c.feature.layer])))))));
    }
    changesEl.append(h('p.tmm-version-link', {}, h('a', { href: versionHref(v.id) }, t(fmt(bi('Страница версии {v}: что нового, документация и песочница', 'The {v} page: what’s new, documentation and a sandbox'), { v: v.id })))));
  }

  function setCursor(i: number, scrollIntoView = true): void {
    const n = Math.max(0, Math.min(VERSIONS.length - 1, i));
    if (n === cursor) return;
    cursor = n;
    updateCursor(scrollIntoView);
    emit();
  }

  function emit(): void {
    opts.onState?.({ ...(selected ? { feature: selected } : {}), version: VERSIONS[cursor].id });
  }

  function markSelection(): void {
    const sel = selected ? featureById(selected) : undefined;
    const related = new Set<string>([...(sel?.replaces ?? []), ...(sel ? replacedBy(sel.id).map((f) => f.id) : [])]);
    plotSvg.classList.toggle('has-sel', !!sel);
    for (const [id, el] of bars) {
      el.classList.toggle('is-sel', id === selected);
      el.classList.toggle('is-rel', related.has(id));
    }
    for (const g of plotSvg.querySelectorAll('.tmm-arc-g')) {
      const d = (g as SVGElement).dataset;
      g.classList.toggle('is-sel', !!sel && (d.from === selected || d.to === selected));
    }
  }

  function openFeature(id: string, reveal = false): void {
    const f = featureById(id);
    if (!f) return;
    if (reveal && (collapsed.has(f.layer) || (onlyLayer && onlyLayer !== f.layer) || !matchesQuery(f, query))) {
      collapsed.delete(f.layer);
      if (onlyLayer && onlyLayer !== f.layer) { onlyLayer = ''; layerSel.value = ''; }
      if (!matchesQuery(f, query)) { query = ''; search.value = ''; }
      render();
    }
    selected = id;
    card.open(`feature:${id}`, t(f.title), featureCard(f), t(LAYER_TITLES[f.layer]));
    markSelection();
    if (reveal) revealBar(id);
    emit();
  }

  function revealBar(id: string): void {
    const el = bars.get(id);
    if (!el) return;
    const b = layout.lanes.flatMap((l) => l.bars).find((x) => x.id === id)!;
    const gw = gutter.offsetWidth;
    const viewW = scroll.clientWidth - gw;
    const viewH = scroll.clientHeight - AXIS_H;
    if (b.x0 < scroll.scrollLeft || b.x0 > scroll.scrollLeft + viewW - 40) scroll.scrollLeft = Math.max(0, b.x0 - 60);
    if (b.y < scroll.scrollTop || b.y > scroll.scrollTop + viewH - 30) scroll.scrollTop = Math.max(0, b.y - 40);
  }

  function featureCard(f: Feature): Child[] {
    const v = VERSIONS[cursor].id;
    const st = stageAtVersion(f, v);
    const NOW: Record<Stage, Bi> = {
      alpha: bi('В выбранной версии {v} эта возможность находится в альфе, и её включают флагом.', 'In the chosen version, {v}, this feature is in alpha and is switched on by a flag.'),
      beta: bi('В выбранной версии {v} эта возможность находится в бете.', 'In the chosen version, {v}, this feature is in beta.'),
      ga: bi('В выбранной версии {v} эта возможность общедоступна (GA).', 'In the chosen version, {v}, this feature is generally available (GA).'),
      deprecated: bi('В выбранной версии {v} эта возможность объявлена устаревшей, но ещё работает.', 'In the chosen version, {v}, this feature is deprecated but still works.'),
      removed: bi('В выбранной версии {v} этой возможности уже нет: её удалили раньше.', 'In the chosen version, {v}, this feature is gone: it was removed earlier.'),
    };
    const nowLine = fmt(st ? NOW[st] : bi('В выбранной версии {v} этой возможности ещё нет.', 'This feature does not exist yet in the chosen version, {v}.'), { v });
    return featureCardBody(f, { now: [h('p.tmm-card-now', {}, t(nowLine))], onFeature: (id) => openFeature(id, true), taskLinks });
  }

  function eraCard(era: Era): void {
    card.open(`era:${era}`, t(ERA_TITLES[era]), eraCardBody(era, axis), t(bi('Эпоха', 'Era')));
  }

  // ── events ──
  range.addEventListener('input', () => setCursor(Number(range.value)));
  prevBtn.addEventListener('click', () => setCursor(cursor - 1));
  nextBtn.addEventListener('click', () => setCursor(cursor + 1));
  search.addEventListener('input', () => {
    query = search.value;
    render();
  });
  layerSel.addEventListener('change', () => {
    onlyLayer = layerSel.value as Layer | '';
    if (onlyLayer) collapsed.delete(onlyLayer);
    render();
  });
  foldBtn.addEventListener('click', () => {
    if (collapsed.size) collapsed.clear();
    else for (const l of LAYERS) collapsed.add(l);
    render();
  });
  const activate = (target: EventTarget | null): boolean => {
    const el = (target as Element | null)?.closest?.('[data-id],[data-era]') as SVGElement | null;
    if (!el) return false;
    if (el.dataset.id) openFeature(el.dataset.id);
    else if (el.dataset.era) eraCard(el.dataset.era as Era);
    return true;
  };
  plotHost.addEventListener('click', (e) => {
    if (activate(e.target)) return;
    const box = plotSvg.getBoundingClientRect();
    setCursor(axis.indexAtX(e.clientX - box.left), false);
  });
  const onKey = (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && activate(e.target)) e.preventDefault();
  };
  plotHost.addEventListener('keydown', onKey);
  axisHost.addEventListener('keydown', onKey);
  let dragging = false;
  axisHost.addEventListener('pointerdown', (e) => {
    if (activate(e.target)) return;
    const box = axisSvg.getBoundingClientRect();
    const i = axis.indexAtX(e.clientX - box.left);
    dragging = Math.abs(i - cursor) <= 1;
    setCursor(i, false);
    if (dragging) axisHost.setPointerCapture(e.pointerId);
  });
  axisHost.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const box = axisSvg.getBoundingClientRect();
    setCursor(axis.indexAtX(e.clientX - box.left), false);
  });
  const stopDrag = () => { dragging = false; };
  axisHost.addEventListener('pointerup', stopDrag);
  axisHost.addEventListener('pointercancel', stopDrag);

  let slideQueued = false;
  scroll.addEventListener('scroll', () => {
    if (slideQueued) return;
    slideQueued = true;
    nextFrame(() => {
      slideQueued = false;
      slideLabels(scroll, plotSvg);
    });
  });

  render();
  if (first) openFeature(first.id, true);
  else nextFrame(() => updateCursor(true));

  return {
    root,
    setVersion: (id) => setCursor(VERSIONS.findIndex((v) => v.id === id)),
    openFeature: (id) => openFeature(id, true),
    closeCard: () => card.close(),
    dispose: () => card.dispose(),
  };
}

export interface FeatureCardContext {
  /** What the feature is like in the version(s) the learner looks at, shown under the summary. */
  now: Child[];
  /** Opens another feature's card (replaced, replaced by). */
  onFeature(id: string): void;
  taskLinks: boolean;
  /** Extra links at the end of the card. */
  more?: Child[];
}

/** The card of a feature, shared by the map and the comparison: summary, stages with sources, KEP, replacements, tasks, projects. */
export function featureCardBody(f: Feature, ctx: FeatureCardContext): Child[] {
  const stages = h('ol.tmm-stages', {}, ...f.stages.map((sg, i) => {
    const ver = VERSIONS.find((x) => x.id === sg.version)!;
    return h('li', {},
      h(`span.tmm-chip.st-${sg.stage}`, {}, t(STAGE_TITLES[sg.stage])), ' ',
      t(bi('В ', 'In ')), h('a', { href: versionHref(sg.version) }, sg.version), ` (${fullDate(ver.date)}) `,
      t(bi('возможность ', 'it ')), t(i === 0 && sg.stage !== 'deprecated' && sg.stage !== 'removed' ? FIRST_STAGE_EVENTS[sg.stage] : STAGE_EVENTS[sg.stage]), '. ',
      sg.note ? h('span', {}, t(sg.note), ' ') : null,
      ext(sg.source, t(bi('источник', 'source'))));
  }));
  const replaced = (f.replaces ?? []).map((id) => featureById(id)).filter((x): x is Feature => !!x);
  const by = replacedBy(f.id);
  const featBtn = (x: Feature) => h('button.tmm-link', { type: 'button', 'data-feature': x.id, onclick: () => ctx.onFeature(x.id) }, t(x.title));
  const tasks = (f.tasks ?? []).filter((id) => TASK_TITLES[id]);
  const projects = (f.projects ?? []).map((id) => projectById(id)).filter((p) => !!p);
  // A feature whose last stage is an old alpha or beta: the sources announce nothing after it.
  const last = f.stages[f.stages.length - 1];
  const stale = (last.stage === 'alpha' || last.stage === 'beta') && VERSIONS.findIndex((x) => x.id === last.version) <= VERSIONS.length - 9;
  return [
    h('p.tmm-card-summary', {}, t(f.summary)),
    ...ctx.now,
    stale ? h('p.tmm-muted.tmm-stale', {}, t(fmt(bi('Источники не объявляют для неё следующей стадии, поэтому карта оставляет последнюю объявленную: «{s}» с {v}.', 'The sources announce no later stage for it, so the map keeps the last one announced: {s} since {v}.'), { s: t(STAGE_TITLES[last.stage]), v: last.version }))) : null,
    cardSection(t(bi('Стадии', 'Stages')), stages),
    f.kep ? h('p', {}, ext(f.kep, t(bi('Предложение об улучшении (KEP) в kubernetes/enhancements', 'Enhancement proposal (KEP) in kubernetes/enhancements')))) : null,
    replaced.length ? cardSection(t(bi('Какие возможности она заменила', 'Replaces')), h('p', {}, ...join(replaced.map(featBtn)))) : null,
    by.length ? cardSection(t(bi('На смену ей пришла', 'Replaced by')), h('p', {}, ...join(by.map(featBtn)))) : null,
    tasks.length ? cardSection(t(bi('Задачи, в которых она нужна', 'Tasks that need it')), h('ul', {}, ...tasks.map((id) => h('li', {}, ctx.taskLinks ? h('a', { href: taskHref(id) }, t(TASK_TITLES[id])) : t(TASK_TITLES[id]))))) : null,
    projects.length ? cardSection(t(bi('Проекты cloud native вокруг неё', 'Cloud native projects built on it')), h('p', {}, ...join(projects.map((p) => h('a', { href: landscapeHref({ project: p!.id }) }, p!.title))))) : null,
    ...(ctx.more ?? []),
  ];
}

/** The card of a harness era, opened from the era band over the axis. */
export function eraCardBody(era: Era, axis: Axis): Child[] {
  const e = axis.eras.find((x) => x.era === era)!;
  return [
    h('p.tmm-card-summary', {}, t(ERA_TEXT[era])),
    h('p', {}, t(fmt(bi('Эпоха охватывает версии от {a} до {b}. Новая эпоха начинается, когда меняются хранилище, командная строка или способ, которым узел узнаёт о своих подах.', 'The era spans versions {a} to {b}. A new era starts when the storage, the command-line tool or the way a node learns about its pods changes.'), { a: e.from, b: e.to }))),
    h('p', {}, h('a', { href: versionHref(e.from) }, t(fmt(bi('Открыть страницу {v}', 'Open the {v} page'), { v: e.from })))),
  ];
}

/** Children separated by commas. */
export function join(items: Node[]): (Node | string)[] {
  return items.flatMap((x, i) => (i ? [', ', x] : [x]));
}
