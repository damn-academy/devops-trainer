// The cloud native landscape on the same axis as the functionality map: each
// project is a bar from the month it started, coloured by its CNCF level from
// the date it reached it (with a lettered mark at each date), grouped by
// category. The bottom lane holds the Kubernetes features the projects build
// on; selecting a project draws lines to them (CRD → operators, CSI → Rook and
// Longhorn, CRI → containerd and CRI-O). A year cursor shows the ecosystem in
// that year: which projects existed and at which level.

import { clear, h, s, type Child } from '../../../core/dom';
import { bi, count, fmt, lang, t, type Bi } from '../../../core/i18n';
import { FEATURES, featureById, type Feature } from '../data/features';
import type { Era } from '../data/versions';
import { PROJECTS, projectById, type CncfStage, type Project, type ProjectCategory } from '../data/landscape';
import { makeAxis, type Axis } from './axis';
import { cardSection, ext, makeCard, nextFrame } from './card';
import { AXIS_H, drawAxisHeader, drawFeatureBar, drawGrid, drawLabel, makeDefs, slideLabels } from './draw';
import { eraCardBody, join } from './feature-map';
import { CATEGORY_TITLES, CNCF_LETTERS, ERA_TITLES, CNCF_TITLES, LAYER_TITLES, STAGE_TITLES, TASK_TITLES, fullDate, inMonthYear } from './labels';
import { BAR_Y, ROW_H, layoutLandscape, stageMarks, type LandscapeLayout, type ProjectBar } from './layout';
import { TASK_PAGES_READY, mapHref, taskHref, versionHref } from './links';
import { cncfStageOn, ecosystemIn, firstProjectYear, projectsUsing, yearCutoff } from './slice';

export interface LandscapeOptions {
  project?: string;
  year?: number;
  taskLinks?: boolean;
  phone?: boolean;
  onState?(state: { project?: string; year: number }): void;
}

export interface LandscapeHandle {
  root: HTMLElement;
  setYear(year: number): void;
  openProject(id: string): void;
  closeCard(): void;
  dispose(): void;
}

const LAST_YEAR = 2026;
const phoneQuery = () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 700px)').matches;

/** Features of features.ts that at least one project builds on, in map order. */
export function landscapeFeatures(): Feature[] {
  const ids = new Set(PROJECTS.flatMap((p) => p.features ?? []));
  return FEATURES.filter((f) => ids.has(f.id));
}

const STARTED_BASIS: Record<Project['startedBasis'], Bi> = {
  repo: bi('был создан публичный репозиторий', 'the public repository was created'),
  tag: bi('появился первый тег', 'the first tag was cut'),
  commit: bi('был сделан первый коммит', 'the first commit was made'),
  release: bi('вышла первая публичная версия', 'the first public release came out'),
};

/** The sentence over the landscape that sums up the ecosystem in a year. */
export function ecosystemSentence(year: number): string {
  const e = ecosystemIn(year);
  const n = e.projects.length;
  const c = e.counts;
  const at = year === LAST_YEAR ? fullDate(e.date) : null;
  if (lang() === 'ru') {
    const one = (x: number) => x % 10 === 1 && x % 100 !== 11;
    const pr = (x: number) => count(x, ['проект', 'проекта', 'проектов'], ['', '']);
    const when = at ? `На ${at}` : `К концу ${year} года`;
    const levels: string[] = [];
    if (c.graduated) levels.push(`${pr(c.graduated)} на уровне Graduated`);
    if (c.incubating) levels.push(`${pr(c.incubating)} на уровне Incubating`);
    if (c.sandbox) levels.push(`${pr(c.sandbox)} на уровне Sandbox`);
    if (c.archived) levels.push(`${pr(c.archived)} в архиве`);
    const single = levels.length === 1 && one(c.graduated + c.incubating + c.sandbox + c.archived);
    const inCncf = levels.length ? `В CNCF ${single ? 'был' : 'были'} ${levels.length > 1 ? `${levels.slice(0, -1).join(', ')} и ${levels[levels.length - 1]}` : levels[0]}` : 'В CNCF ещё не было ни одного проекта карты';
    const none = c.none ? `, а ${pr(c.none)} ${one(c.none) ? 'развивался' : 'развивались'} вне CNCF или ещё не ${one(c.none) ? 'вступил' : 'вступили'} в фонд` : '';
    return `${when} ${one(n) ? 'существовал' : 'существовало'} ${pr(n)} карты. ${inCncf}${none}.`;
  }
  const when = at ? `As of ${at}` : `By the end of ${year}`;
  const levels: string[] = [];
  if (c.graduated) levels.push(`${c.graduated} graduated`);
  if (c.incubating) levels.push(`${c.incubating} incubating`);
  if (c.sandbox) levels.push(`${c.sandbox} at the Sandbox level`);
  if (c.archived) levels.push(`${c.archived} archived`);
  const counted = levels.length ? `Of these, the CNCF counted ${levels.length > 1 ? `${levels.slice(0, -1).join(', ')} and ${levels[levels.length - 1]}` : levels[0]}` : 'None of them was in the CNCF yet';
  const outside = c.none && levels.length ? `; the other ${c.none} ${at ? 'are developed outside the CNCF or have not joined it yet' : 'were developed outside the CNCF or had not joined it yet'}` : '';
  return `${when}, ${count(n, ['', '', ''], ['project', 'projects'])} on the map existed. ${counted}${outside}.`;
}

export function mountLandscape(host: HTMLElement, opts: LandscapeOptions = {}): LandscapeHandle {
  const phone = opts.phone ?? phoneQuery();
  const taskLinks = opts.taskLinks ?? TASK_PAGES_READY;
  const firstYear = firstProjectYear();
  const axis: Axis = makeAxis({ colW: phone ? 20 : 24, prefixFrom: `${firstYear}-01`, prefixYearW: phone ? 30 : 40 });
  const defs = makeDefs();
  const features = landscapeFeatures();
  let year = Math.min(LAST_YEAR, Math.max(firstYear, opts.year ?? LAST_YEAR));
  let selected: { kind: 'project' | 'feature'; id: string } | undefined;
  let query = '';
  const collapsed = new Set<ProjectCategory>();
  let layout: LandscapeLayout;

  const card = makeCard(() => {
    selected = undefined;
    markSelection();
    emit();
  });

  const range = h('input.tmm-range', { type: 'range', min: firstYear, max: LAST_YEAR, step: 1, value: year, 'aria-label': t(bi('Год, в котором показать экосистему', 'Year to show the ecosystem in')) }) as HTMLInputElement;
  const yearOut = h('output.tmm-ver-out', { 'aria-live': 'polite' });
  const prevBtn = h('button.btn.ghost.tmm-step', { type: 'button', 'aria-label': t(bi('Предыдущий год', 'Previous year')) }, '←');
  const nextBtn = h('button.btn.ghost.tmm-step', { type: 'button', 'aria-label': t(bi('Следующий год', 'Next year')) }, '→');
  const search = h('input.tmm-search', { type: 'search', placeholder: t(bi('Найти: Helm, Cilium, Argo…', 'Find: Helm, Cilium, Argo…')), 'aria-label': t(bi('Найти проект по названию', 'Find a project by name')) }) as HTMLInputElement;
  const toolbar = h('div.tmm-toolbar', {},
    h('div.tmm-cursor-ctl', {}, h('span.tmm-ctl-label', {}, t(bi('Год', 'Year'))), prevBtn, range, nextBtn, yearOut),
    h('div.tmm-filter-ctl', {}, search));

  const segGlyph = (stage: string) => {
    const svg = s('svg.tmm-legend-svg', { width: 40, height: 14, viewBox: `0 ${BAR_Y - 8} 40 14`, 'aria-hidden': 'true' });
    svg.append(projectSegment(stage, 2, 38));
    return svg;
  };
  const markGlyph = s('svg.tmm-legend-svg', { width: 18, height: 14, viewBox: `0 ${BAR_Y - 8} 18 14`, 'aria-hidden': 'true' }, stageMark('incubating', 9, ''));
  const linkGlyph = s('svg.tmm-legend-svg', { width: 40, height: 14, viewBox: '0 0 40 14', 'aria-hidden': 'true' }, s('path.tmm-link-line', { d: 'M4,2 C4,10 36,4 36,12' }));
  const curGlyph = h('span.tmm-legend-curline', { 'aria-hidden': 'true' });
  const item = (glyph: Element, text: Bi) => h('span.tmm-legend-item', {}, glyph, t(text));
  const legend = h('div.tmm-legend', {},
    h('span.tmm-legend-title', {}, t(bi('Легенда', 'Legend'))),
    item(segGlyph('none'), bi('проект вне CNCF или до вступления в фонд', 'outside the CNCF or before joining it')),
    item(segGlyph('sandbox'), bi('Sandbox, первый уровень CNCF', 'Sandbox, the first CNCF level')),
    item(segGlyph('incubating'), bi('Incubating, второй уровень', 'Incubating, the second level')),
    item(segGlyph('graduated'), bi('Graduated, высший уровень', 'Graduated, the top level')),
    item(segGlyph('archived'), bi('Archived, проект в архиве', 'Archived')),
    item(markGlyph, bi('буква в кружке отмечает дату, когда проект перешёл на уровень (S, I, G, A)', 'a lettered circle marks the date the project reached a level (S, I, G, A)')),
    item(linkGlyph, bi('линия к возможности Kubernetes, на которую опирается проект', 'line to a Kubernetes feature the project builds on')),
    item(curGlyph, bi('выбранный год; бледные проекты к его концу ещё не появились', 'chosen year; faded projects had not started by its end')),
    s('svg', { width: 0, height: 0, class: 'tmm-defs-holder', 'aria-hidden': 'true' }, defs.el));

  const ecoEl = h('section.tmm-eco', { 'aria-live': 'polite' });
  const axisSvg = drawAxisHeader(axis, { prefixLabel: t(bi('до Kubernetes', 'before Kubernetes')) });
  const plotHost = h('div.tmm-plot');
  const gutter = h('div.tmm-gutter');
  const corner = h('div.tmm-corner', {}, t(bi('Категория', 'Category')));
  const axisHost = h('div.tmm-axis', {}, axisSvg);
  const grid = h('div.tmm-grid', { style: `--ah:${AXIS_H}px` }, corner, axisHost, gutter, plotHost);
  const scroll = h('div.tmm-scroll', { tabindex: 0, 'aria-label': t(bi('Карта проектов cloud native, прокручивается по горизонтали', 'Cloud native landscape, scrolls horizontally')) }, grid);
  const root = h(`div.tmm.tmm-land${phone ? '.tmm-phone' : ''}`, {}, toolbar, legend, scroll, ecoEl, card.el);
  clear(host);
  host.append(root);

  let plotSvg: SVGSVGElement;
  let cursorLine: SVGElement;
  let linksG: SVGElement;
  const bars = new Map<string, SVGElement>();
  const fbars = new Map<string, SVGElement>();

  const visibleProjects = () => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => !q || p.title.toLowerCase().includes(q) || p.id.includes(q));
  };

  function render(): void {
    layout = layoutLandscape({ projects: visibleProjects(), features, axis, featureLabel: (f) => t(f.title), collapsed });
    const height = layout.height;
    plotSvg = s('svg.tmm-plot-svg', { width: axis.width, height, viewBox: `0 0 ${axis.width} ${height}` }) as SVGSVGElement;
    plotSvg.append(drawGrid(axis, height));
    bars.clear();
    fbars.clear();
    for (const lane of layout.lanes) {
      plotSvg.append(s('rect.tmm-lane-bg', { x: 0, y: lane.y, width: axis.width, height: lane.h }));
      if (lane.collapsed) {
        const g = s('g.tmm-dots', {});
        for (const b of lane.bars) g.append(s('circle.tmm-dot', { cx: b.x0, cy: lane.y + lane.h / 2, r: 3.5 }, s('title', {}, b.label)));
        plotSvg.append(g);
        continue;
      }
      for (const b of lane.bars) {
        const el = drawProjectBar(b);
        bars.set(b.id, el);
        plotSvg.append(el);
      }
    }
    const fl = layout.featureLane;
    plotSvg.append(s('rect.tmm-lane-bg.tmm-feature-lane', { x: 0, y: fl.y, width: axis.width, height: fl.h }));
    plotSvg.append(s('line.tmm-lane-sep', { x1: 0, x2: axis.width, y1: fl.y - 9, y2: fl.y - 9 }));
    for (const b of fl.bars) {
      const el = drawFeatureBar(b, defs, `${t(b.item.title)}, ${t(bi('возможность Kubernetes', 'Kubernetes feature'))}`);
      el.dataset.kind = 'feature';
      fbars.set(b.id, el);
      plotSvg.append(el);
    }
    linksG = s('g.tmm-links');
    plotSvg.append(linksG);
    cursorLine = s('g.tmm-year-cursor', {}, s('line', { x1: 0, x2: 0, y1: 0, y2: height }));
    plotSvg.append(cursorLine);
    clear(plotHost);
    plotHost.append(plotSvg);
    slideLabels(scroll, plotSvg);
    clear(gutter);
    gutter.style.height = `${height}px`;
    for (const lane of layout.lanes) {
      const toggle = h('button.tmm-lane-toggle', { type: 'button', 'aria-expanded': String(!lane.collapsed), 'data-cat': lane.key },
        h('span.tmm-caret', { 'aria-hidden': 'true' }, lane.collapsed ? '▸' : '▾'), t(CATEGORY_TITLES[lane.key]));
      toggle.addEventListener('click', () => {
        if (collapsed.has(lane.key)) collapsed.delete(lane.key);
        else collapsed.add(lane.key);
        render();
      });
      gutter.append(h('div.tmm-lane-label', { style: `top:${lane.y}px;height:${lane.h}px`, 'data-cat': lane.key }, toggle,
        h('span.tmm-lane-n', {}, count(lane.bars.length, ['проект', 'проекта', 'проектов'], ['project', 'projects']))));
    }
    gutter.append(h('div.tmm-lane-label.tmm-feature-label', { style: `top:${fl.y}px;height:${fl.h}px` },
      h('strong', {}, t(bi('Возможности Kubernetes', 'Kubernetes features'))),
      h('span.tmm-lane-n', {}, t(bi('на которые опираются проекты', 'that projects build on')))));
    if (!layout.lanes.length) plotSvg.append(s('text.tmm-empty', { x: 12, y: 24 }, t(bi('Ни один проект не подходит под поиск. Очистите поле поиска.', 'No project matches the search. Clear the search box.'))));
    updateYear(false);
    markSelection();
  }

  function drawProjectBar(b: ProjectBar): SVGElement {
    const p = b.item;
    const g = s('g.tmm-bar.tmm-pbar', { 'data-id': b.id, 'data-kind': 'project', tabindex: 0, role: 'button', transform: `translate(0,${b.y})`, 'aria-label': projectAria(p) });
    g.append(s('rect.tmm-hit', { x: b.extent[0] - 2, y: 0, width: b.extent[1] - b.extent[0] + 4, height: ROW_H }));
    for (const seg of b.segments) g.append(projectSegment(seg.stage, seg.x0, seg.x1));
    for (const m of stageMarks(p, axis)) g.append(stageMark(m.stage, m.x, `${t(CNCF_TITLES[m.stage])}: ${fullDate(m.date)}`));
    g.append(drawLabel(b));
    return g;
  }

  function projectSegment(stage: string, x0: number, x1: number): SVGElement {
    if (stage === 'none') return s('line.tmm-pseg.pseg-none', { x1: x0, x2: x1, y1: BAR_Y, y2: BAR_Y });
    if (stage === 'archived') return s('rect.tmm-pseg.pseg-archived', { x: x0, y: BAR_Y - 3.5, width: x1 - x0, height: 7, fill: `url(#${defs.hatchGrey})` });
    return s(`rect.tmm-pseg.pseg-${stage}`, { x: x0, y: BAR_Y - 3.5, width: x1 - x0, height: 7, rx: 1 });
  }

  function stageMark(stage: CncfStage, x: number, title: string): SVGElement {
    return s(`g.tmm-mark.mark-${stage}`, {},
      s('circle', { cx: x, cy: BAR_Y, r: 6 }),
      s('text', { x, y: BAR_Y + 3, 'text-anchor': 'middle' }, CNCF_LETTERS[stage]),
      title ? s('title', {}, title) : null);
  }

  function projectAria(p: Project): string {
    const st = cncfStageOn(p, yearCutoff(year));
    const started = p.started > yearCutoff(year).slice(0, 7);
    const state = started ? t(fmt(bi('в {y} году ещё не существовал', 'did not exist yet in {y}'), { y: year })) : st ? `${year}: ${t(CNCF_TITLES[st])}` : `${year}: ${t(bi('вне CNCF', 'outside CNCF'))}`;
    return `${p.title}, ${t(CATEGORY_TITLES[p.category])}, ${state}`;
  }

  function updateYear(scrollIntoView: boolean): void {
    range.value = String(year);
    yearOut.textContent = String(year);
    prevBtn.toggleAttribute('disabled', year <= firstYear);
    nextBtn.toggleAttribute('disabled', year >= LAST_YEAR);
    const cut = yearCutoff(year);
    const x = axis.xOfDate(cut);
    const line = cursorLine.querySelector('line')!;
    line.setAttribute('x1', String(x));
    line.setAttribute('x2', String(x));
    for (const [id, el] of bars) {
      const p = projectById(id)!;
      el.classList.toggle('is-off', p.started > cut.slice(0, 7));
      el.setAttribute('aria-label', projectAria(p));
    }
    renderEco();
    if (scrollIntoView) {
      const view = scroll.clientWidth - gutter.offsetWidth;
      if (x < scroll.scrollLeft || x > scroll.scrollLeft + view) scroll.scrollLeft = Math.max(0, x - view / 2);
    }
  }

  function renderEco(): void {
    const e = ecosystemIn(year);
    clear(ecoEl);
    ecoEl.append(h('h3', {}, t(fmt(bi('Экосистема в {y} году', 'The ecosystem in {y}'), { y: year }))), h('p.tmm-slice', {}, ecosystemSentence(year)));
    const byCat = new Map<ProjectCategory, typeof e.projects>();
    for (const x of e.projects) byCat.set(x.project.category, [...(byCat.get(x.project.category) ?? []), x]);
    const dl = h('dl.tmm-eco-list');
    for (const lane of layout.lanes) {
      const items = byCat.get(lane.key);
      if (!items?.length) continue;
      dl.append(h('dt', {}, t(CATEGORY_TITLES[lane.key])), h('dd', {}, ...items.map((x) =>
        h('button.tmm-eco-chip', { type: 'button', 'data-project': x.project.id, onclick: () => openProject(x.project.id, true) },
          x.project.title, ' ', h(`span.tmm-chip.cn-${x.stage ?? 'none'}`, {}, x.stage ? t(CNCF_TITLES[x.stage]) : t(bi('вне CNCF', 'outside CNCF')))))));
    }
    ecoEl.append(dl);
  }

  function setYear(y: number, scrollIntoView = true): void {
    const n = Math.min(LAST_YEAR, Math.max(firstYear, y));
    if (n === year) return;
    year = n;
    updateYear(scrollIntoView);
    emit();
  }

  function emit(): void {
    opts.onState?.({ ...(selected?.kind === 'project' ? { project: selected.id } : {}), year });
  }

  /** Lines from the selected project to its features, or from the selected feature to its projects. */
  function markSelection(): void {
    clear(linksG);
    const pairs: { p: string; f: string }[] = [];
    if (selected?.kind === 'project') for (const f of projectById(selected.id)?.features ?? []) pairs.push({ p: selected.id, f });
    if (selected?.kind === 'feature') for (const p of projectsUsing(selected.id)) pairs.push({ p: p.id, f: selected.id });
    const all = layout.lanes.flatMap((l) => (l.collapsed ? [] : l.bars));
    const linkedP = new Set(pairs.map((x) => x.p));
    const linkedF = new Set(pairs.map((x) => x.f));
    for (const { p, f } of pairs) {
      const pb = all.find((b) => b.id === p);
      const fb = layout.featureLane.bars.find((b) => b.id === f);
      if (!pb || !fb) continue;
      const ax = pb.x0;
      const ay = pb.y + BAR_Y;
      const bx = fb.x0;
      const by = fb.y + BAR_Y - 4;
      const my = (ay + by) / 2;
      linksG.append(s('path.tmm-link-line', { d: `M${ax},${ay + 6} C${ax},${my} ${bx},${my} ${bx},${by}`, 'data-p': p, 'data-f': f }));
      linksG.append(s('text.tmm-link-label', { x: (ax + bx) / 2 + 4, y: my - 3 }, t(fmt(bi('опирается на {f}', 'builds on {f}'), { f: t(fb.item.title) }))));
    }
    plotSvg.classList.toggle('has-sel', !!selected);
    for (const [id, el] of bars) {
      el.classList.toggle('is-sel', selected?.kind === 'project' && selected.id === id);
      el.classList.toggle('is-rel', linkedP.has(id) && selected?.kind === 'feature');
    }
    for (const [id, el] of fbars) {
      el.classList.toggle('is-sel', selected?.kind === 'feature' && selected.id === id);
      el.classList.toggle('is-rel', linkedF.has(id) && selected?.kind === 'project');
    }
  }

  function openProject(id: string, reveal = false): void {
    const p = projectById(id);
    if (!p) return;
    if (reveal && (collapsed.has(p.category) || !visibleProjects().includes(p))) {
      collapsed.delete(p.category);
      query = '';
      search.value = '';
      render();
    }
    selected = { kind: 'project', id };
    card.open(`project:${id}`, p.title, projectCard(p), t(CATEGORY_TITLES[p.category]));
    markSelection();
    if (reveal) reveal1(bars.get(id) ? layout.lanes.flatMap((l) => l.bars).find((b) => b.id === id) : undefined);
    emit();
  }

  function openFeature(id: string): void {
    const f = featureById(id);
    if (!f) return;
    selected = { kind: 'feature', id };
    const users = projectsUsing(id);
    const first = f.stages[0];
    card.open(`feature:${id}`, t(f.title), [
      h('p.tmm-card-summary', {}, t(f.summary)),
      h('p', {}, t(fmt(bi('Эта возможность впервые появилась в {v} в стадии «{s}».', 'This feature first appeared in {v} at the {s} stage.'), { v: first.version, s: t(STAGE_TITLES[first.stage]) })), ' ',
        h('a', { href: versionHref(first.version) }, t(fmt(bi('Страница {v}', 'The {v} page'), { v: first.version })))),
      cardSection(t(bi('Проекты, которые на неё опираются', 'Projects that build on it')),
        h('p', {}, ...join(users.map((p) => h('button.tmm-link', { type: 'button', 'data-project': p.id, onclick: () => openProject(p.id, true) }, p.title))))),
      h('p', {}, h('a.tmm-go', { href: mapHref({ feature: id }) }, t(bi('Открыть на карте функциональности', 'Open on the functionality map')))),
    ], t(fmt(bi('Возможность Kubernetes, слой «{l}»', 'Kubernetes feature, {l} layer'), { l: t(LAYER_TITLES[f.layer]) })));
    markSelection();
    emit();
  }

  function reveal1(b: ProjectBar | undefined): void {
    if (!b) return;
    const viewW = scroll.clientWidth - gutter.offsetWidth;
    const viewH = scroll.clientHeight - AXIS_H;
    if (b.x0 < scroll.scrollLeft || b.x0 > scroll.scrollLeft + viewW - 40) scroll.scrollLeft = Math.max(0, b.x0 - 60);
    if (b.y < scroll.scrollTop || b.y > scroll.scrollTop + viewH - 30) scroll.scrollTop = Math.max(0, b.y - 40);
  }

  function projectCard(p: Project): Child[] {
    const st = cncfStageOn(p, yearCutoff(year));
    const notYet = p.started > yearCutoff(year).slice(0, 7);
    const nowLine = notYet
      ? fmt(bi('В выбранном {y} году проекта ещё не было.', 'The project did not exist yet in {y}, the chosen year.'), { y: year })
      : st
        ? fmt(bi('К концу выбранного {y} года проект был на уровне {s}.', 'By the end of {y}, the chosen year, the project was at the {s} level.'), { y: year, s: t(CNCF_TITLES[st]) })
        : fmt(bi('В выбранном {y} году проект развивался вне CNCF.', 'In {y}, the chosen year, the project was developed outside the CNCF.'), { y: year });
    const fs = (p.features ?? []).map((id) => featureById(id)).filter((f): f is Feature => !!f);
    const tasks = (p.tasks ?? []).filter((id) => TASK_TITLES[id]);
    return [
      h('p.tmm-card-summary', {}, t(p.added)),
      h('p', {}, t(fmt(bi('Проект начался {m}, когда {b}.', 'The project started {m}, when {b}.'), { m: inMonthYear(p.started), b: t(STARTED_BASIS[p.startedBasis]) }))),
      h('p.tmm-card-now', {}, t(nowLine)),
      cardSection(t(bi('Какую задачу облегчил', 'What it made easier')), h('p', {}, t(p.easier)),
        tasks.length ? h('ul', {}, ...tasks.map((id) => h('li', {}, taskLinks ? h('a', { href: taskHref(id) }, t(TASK_TITLES[id])) : t(TASK_TITLES[id])))) : null),
      cardSection(t(bi('Уровни в CNCF', 'CNCF levels')), p.cncf.length
        ? h('ul.tmm-stages', {}, ...p.cncf.map((c) => h('li', {}, h(`span.tmm-chip.cn-${c.stage}`, {}, t(CNCF_TITLES[c.stage])), ` ${fullDate(c.date)}. `, ext(c.source, t(bi('источник', 'source'))))))
        : h('p', {}, t(bi('Проект не проходил уровней CNCF: он развивается вне фонда или как подпроект Kubernetes.', 'The project has never gone through the CNCF levels: it is developed outside the foundation or as a Kubernetes subproject.')))),
      fs.length ? cardSection(t(bi('Возможности Kubernetes, на которые он опирается', 'Kubernetes features it builds on')),
        h('p', {}, ...join(fs.map((f) => h('a', { href: mapHref({ feature: f.id }), 'data-feature': f.id }, t(f.title)))))) : null,
      cardSection(t(bi('Ссылки', 'Links')), h('p', {}, ext(p.url, p.url.replace(/^https:\/\//, ''))),
        h('p.tmm-sources', {}, t(bi('Источники дат: ', 'Date sources: ')), ...join(p.sources.map((u) => ext(u, u.replace(/^https:\/\//, '').replace(/\/$/, '')))))),
    ];
  }

  range.addEventListener('input', () => setYear(Number(range.value)));
  prevBtn.addEventListener('click', () => setYear(year - 1));
  nextBtn.addEventListener('click', () => setYear(year + 1));
  search.addEventListener('input', () => {
    query = search.value;
    render();
  });
  const activate = (target: EventTarget | null): boolean => {
    const el = (target as Element | null)?.closest?.('[data-id]') as SVGElement | null;
    if (!el) return false;
    if (el.dataset.kind === 'feature') openFeature(el.dataset.id!);
    else openProject(el.dataset.id!);
    return true;
  };
  plotHost.addEventListener('click', (e) => {
    if (activate(e.target)) return;
    setYear(yearAtX(e.clientX - plotSvg.getBoundingClientRect().left), false);
  });
  plotHost.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && activate(e.target)) e.preventDefault();
  });
  axisHost.addEventListener('click', (e) => {
    const era = (e.target as Element).closest?.('[data-era]') as SVGElement | null;
    if (era) {
      openEra(era.dataset.era as Era);
      return;
    }
    setYear(yearAtX(e.clientX - axisSvg.getBoundingClientRect().left), false);
  });

  function openEra(era: Era): void {
    card.open(`era:${era}`, t(ERA_TITLES[era]), eraCardBody(era, axis), t(bi('Эпоха', 'Era')));
  }
  axisHost.addEventListener('keydown', (e) => {
    const era = (e.target as Element).closest?.('[data-era]') as SVGElement | null;
    if (era && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openEra(era.dataset.era as Era);
    }
  });

  /** The year whose stretch of the axis holds x. */
  function yearAtX(x: number): number {
    return axis.years.filter((yy) => yy.x <= x).pop()?.year ?? firstYear;
  }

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
  if (opts.project && projectById(opts.project)) openProject(opts.project, true);
  else nextFrame(() => updateYear(true));

  return {
    root,
    setYear: (y) => setYear(y),
    openProject: (id) => openProject(id, true),
    closeCard: () => card.close(),
    dispose: () => card.dispose(),
  };
}
