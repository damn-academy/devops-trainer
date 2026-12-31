// fold.sim (FOLD-ENGINE.md §2, requests R-P8-6 and R-P9-3): a whole crease
// pattern folded by the bar-and-hinge solver, live. The learner moves the
// «Насколько сложено» slider and watches the paper fold and unfold.
//
// Props:
//   { model, alternative?, percent?, slider? }   the final crease pattern of a catalogue model
//   { cp, percent?, slider? }                    a lesson's own pattern
//   { cp, edit: 'mv' | 'angle' | 'both', readout: ['maekawa', 'kawasaki'] }
//                                                one vertex: click a crease to swap mountain and
//                                                valley, drag a crease's end along the edge
//   readout: ['solver']                          the layer solver's verdict on flat folding
//   { draw: 'curve', sheet: 'square', id? }      the learner draws one curve, the solver bends it
//   { twist: { sides, angle }, slider: 'angle' } a twist regenerated as its angle changes

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import type { Assign, FlatState, Vec2 } from '../types';
import { paperHex } from '../notation/symbols';
import { createStage, poseTris, type Line3, type Stage } from '../solver/paint';
import type { CpDef, CPLike } from '../solver';

interface SimProps {
  id?: string;
  mode?: 'learn' | 'exam';
  model?: string;
  alternative?: string;
  cp?: CpDef;
  percent?: number;
  slider?: boolean | 'angle';
  edit?: 'mv' | 'angle' | 'both';
  readout?: ('maekawa' | 'kawasaki' | 'solver')[];
  draw?: 'curve';
  sheet?: 'square';
  twist?: { sides: number; angle: number };
  title?: Bi;
  prompt?: Bi;
}

type SolverMod = typeof import('../solver');

const VALLEY = '#1f6fd1';
const MOUNTAIN = '#c4372b';
const SQUARE: Vec2[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

// ── crease pattern generators ───────────────────────────────────────────────

/** A twist: a regular n-gon with a pleat leaving each side, turned by `angle` degrees from the side's normal. */
export function twistCp(sides: number, angleDeg: number, r = 0.16): CpDef {
  const c: Vec2 = [0.5, 0.5];
  const P: Vec2[] = [];
  for (let i = 0; i < sides; i++) {
    const a = Math.PI / 2 + Math.PI / sides + (2 * Math.PI * i) / sides;
    P.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  const vertices: Vec2[] = P.slice();
  const creases: [number, number, Assign][] = [];
  const al = (angleDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) creases.push([i, (i + 1) % sides, 'V']);
  for (let i = 0; i < sides; i++) {
    const A = P[i], B = P[(i + 1) % sides];
    const d: Vec2 = [B[0] - A[0], B[1] - A[1]];
    const l = Math.hypot(d[0], d[1]);
    const n: Vec2 = [d[1] / l, -d[0] / l];
    const u: Vec2 = [n[0] * Math.cos(al) - n[1] * Math.sin(al), n[0] * Math.sin(al) + n[1] * Math.cos(al)];
    for (const [from, as] of [
      [A, 'V'],
      [B, 'M'],
    ] as [Vec2, Assign][]) {
      const end = rayToSquare(from, u);
      vertices.push(end);
      creases.push([vertices.indexOf(from), vertices.length - 1, as]);
    }
  }
  return { vertices, creases };
}

function rayToSquare(p: Vec2, u: Vec2): Vec2 {
  let best = Infinity;
  for (const [k, lim] of [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ] as [0 | 1, number][]) {
    if (Math.abs(u[k]) < 1e-12) continue;
    const s = (lim - p[k]) / u[k];
    if (s > 1e-9 && s < best) {
      const q = p[1 - k] + s * u[1 - k];
      if (q >= -1e-9 && q <= 1 + 1e-9) best = s;
    }
  }
  return [p[0] + best * u[0], p[1] + best * u[1]];
}

/** A drawn curve as a valley crease, on a grid of flat lines that lets the paper bend. */
export function curveCp(points: Vec2[], grid = 10): CpDef {
  const vertices: Vec2[] = [];
  const creases: [number, number, Assign][] = [];
  const add = (a: Vec2, b: Vec2, as: Assign) => {
    vertices.push(a, b);
    creases.push([vertices.length - 2, vertices.length - 1, as]);
  };
  for (let i = 1; i < grid; i++) {
    add([i / grid, 0], [i / grid, 1], 'F');
    add([0, i / grid], [1, i / grid], 'F');
  }
  for (let i = 0; i + 1 < points.length; i++) add(points[i], points[i + 1], 'V');
  return { vertices, creases };
}

/** Score of a drawn curve: it must run from edge to edge, smoothly, without crossing itself. */
export function scoreCurve(points: Vec2[]): { score: number; why: Bi } {
  if (points.length < 3) return { score: 0, why: bi('Проведите линию подлиннее: от края листа до края.', 'Draw a longer line: from one edge of the sheet to another.') };
  const onEdge = (p: Vec2) => Math.min(p[0], p[1], 1 - p[0], 1 - p[1]) < 0.04;
  if (!onEdge(points[0]) || !onEdge(points[points.length - 1]))
    return { score: 0.3, why: bi('Кривая должна начинаться и заканчиваться на краю листа, иначе бумага не сможет согнуться по ней.', 'The curve has to start and end on the edge of the sheet, otherwise the paper cannot bend along it.') };
  let maxTurn = 0;
  for (let i = 1; i + 1 < points.length; i++) {
    const a = Math.atan2(points[i][1] - points[i - 1][1], points[i][0] - points[i - 1][0]);
    const b = Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]);
    let d = Math.abs(b - a);
    if (d > Math.PI) d = 2 * Math.PI - d;
    maxTurn = Math.max(maxTurn, d);
  }
  for (let i = 0; i + 1 < points.length; i++)
    for (let j = i + 2; j + 1 < points.length; j++) if (segCross(points[i], points[i + 1], points[j], points[j + 1]))
      return { score: 0.3, why: bi('Кривая пересекает саму себя: по такой складке лист не согнуть.', 'The curve crosses itself: the sheet cannot bend along such a crease.') };
  if (maxTurn > Math.PI / 5)
    return { score: 0.6, why: bi('На кривой есть резкий излом. Изогнутая складка работает, когда линия плавная.', 'The curve has a sharp kink. A curved crease works when the line is smooth.') };
  return { score: 1, why: bi('Плавная кривая от края до края: бумага сгибается по ней и сама выгибается в объём.', 'A smooth curve from edge to edge: the paper bends along it and curves into a 3D shape on its own.') };
}

function segCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o = (p: Vec2, q: Vec2, r: Vec2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

// ── single vertex readouts ──────────────────────────────────────────────────

/** The interior vertex of a single-vertex pattern: the vertex with the most creases. */
export function centreVertex(cp: CpDef): number {
  const deg = cp.vertices.map(() => 0);
  for (const [a, b, as] of cp.creases) if (as !== 'B' && as !== 'F') {
    deg[a]++;
    deg[b]++;
  }
  return deg.indexOf(Math.max(...deg));
}

export interface VertexReadout {
  m: number;
  v: number;
  /** The two alternating angle sums around the vertex, in degrees. */
  sums: [number, number];
  maekawa: boolean;
  kawasaki: boolean;
}

export function vertexReadout(cp: CpDef, v: number): VertexReadout {
  const around = cp.creases
    .filter(([a, b, as]) => (a === v || b === v) && as !== 'B' && as !== 'F')
    .map(([a, b, as]) => {
      const o = cp.vertices[a === v ? b : a];
      const p = cp.vertices[v];
      return { ang: Math.atan2(o[1] - p[1], o[0] - p[0]), as };
    })
    .sort((x, y) => x.ang - y.ang);
  const m = around.filter((c) => c.as === 'M').length;
  const vv = around.filter((c) => c.as === 'V').length;
  const sums: [number, number] = [0, 0];
  around.forEach((c, i) => {
    const next = around[(i + 1) % around.length];
    let d = next.ang - c.ang;
    if (d <= 0) d += 2 * Math.PI;
    if (around.length === 1) d = 2 * Math.PI;
    sums[i % 2] += (d * 180) / Math.PI;
  });
  return { m, v: vv, sums, maekawa: Math.abs(m - vv) === 2, kawasaki: around.length % 2 === 0 && Math.abs(sums[0] - sums[1]) < 0.01 };
}

/** Closest point of the square's border to p. */
function toBorder(p: Vec2, poly: Vec2[] = SQUARE): Vec2 {
  let best: Vec2 = poly[0];
  let bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const d: Vec2 = [b[0] - a[0], b[1] - a[1]];
    const s = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1])));
    const q: Vec2 = [a[0] + s * d[0], a[1] + s * d[1]];
    const dist = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (dist < bd) {
      bd = dist;
      best = q;
    }
  }
  return best;
}

// ── the widget ──────────────────────────────────────────────────────────────

const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag: string, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

function mount(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as SimProps;
  const root = h('section', { class: 'fold-sim' });
  el.append(root);
  let disposed = false;
  let stage: Stage | null = null;
  let raf = 0;
  let touched = false;
  let summary = '';

  const title = props.title ? h('h3', { class: 'fold-title' }, t(props.title)) : null;
  const prompt = props.prompt ? h('p', {}, t(props.prompt)) : null;
  const note = h('p', { class: 'fold-note' }, t(bi('Загружаем решатель…', 'Loading the solver…')));
  if (title) root.append(title);
  if (prompt) root.append(prompt);
  root.append(note);

  const touch = () => {
    if (!touched) {
      touched = true;
      ctx.complete();
    }
  };

  void (async () => {
    const S: SolverMod = await import('../solver');
    if (disposed) return;
    let state: FlatState | null = null;
    let front = 'paper.crimson';
    let back = 'paper.white';
    let startIsFront = false;
    if (props.model) {
      const { loadAllModels } = await import('../models');
      const { getModel, timeline } = await import('../seq');
      if (!getModel(props.model)) await loadAllModels();
      const m = getModel(props.model);
      if (!m) throw new Error(`fold.sim: no model '${props.model}'`);
      state = timeline(m, props.alternative).final;
      front = m.paper.front;
      back = m.paper.back;
      startIsFront = m.paper.start === 'colour-up';
    }
    if (disposed) return;
    let cp: CpDef | null = props.cp ? structuredClone(props.cp) : null;
    let twistAngle = props.twist?.angle ?? 20;
    if (props.twist) cp = twistCp(props.twist.sides, twistAngle);
    let drawn: Vec2[] = [];
    let percent = props.percent ?? (props.draw ? 0.5 : 0.6);
    note.remove();

    const stageBox = h('div', { class: 'fold-stage' });
    stage = createStage(stageBox, t(bi('Объёмный вид сложенной бумаги. Перетащите, чтобы повернуть.', 'A 3D view of the folded paper. Drag to turn it.')));
    const readout = h('p', { class: 'fold-sim-readout', 'aria-live': 'polite' });
    const controls = h('div', { class: 'fold-tools' });
    const side = h('div', { class: 'fold-sim-cp' });
    root.append(h('div', { class: 'fold-task-board' }, side, h('div', { class: 'fold-task-side' }, stageBox, controls, readout)));

    // The live solver: rebuilt when the pattern changes, retargeted when the slider moves.
    let sim: InstanceType<SolverMod['Sim']> | null = null;
    let mesh: ReturnType<SolverMod['stateMesh']> | null = null;
    let graph: CPLike | null = null;
    let goal: number[] = [];
    let error = '';

    const rebuild = () => {
      error = '';
      try {
        graph = state ?? S.cpGraph(cp ?? curveCp(drawn));
        const target = S.poseTargets(state ?? graph, { percent: 1 });
        mesh = S.stateMesh(graph, () => 0);
        goal = mesh.edge.map((e) => target(e));
        sim = new S.Sim(S.simInput(mesh));
        stage!.fit(mesh.paper.map((p) => [p[0], p[1], 0]));
        retarget();
      } catch (e) {
        sim = null;
        error = e instanceof Error ? e.message : String(e);
      }
      renderCp();
      run();
    };
    const retarget = () => {
      if (!sim) return;
      goal.forEach((a, i) => sim!.setTarget(i, a * Math.min(percent, 0.98)));
    };

    const startSide = paperHex(startIsFront ? front : back);
    const otherSide = paperHex(startIsFront ? back : front);
    const draw = () => {
      if (!stage || !sim || !mesh) return;
      const lines: Line3[] = [];
      if (graph) {
        graph.EV.forEach(([a, b], e) => {
          const as = graph!.EA[e];
          if (as !== 'M' && as !== 'V') return;
          const p = sim!.pos;
          lines.push({ a: [p[3 * a], p[3 * a + 1], p[3 * a + 2]], b: [p[3 * b], p[3 * b + 1], p[3 * b + 2]], colour: as === 'V' ? VALLEY : MOUNTAIN, width: 1.5, dash: as === 'V' ? [5, 3] : [6, 2, 1, 2] });
        });
      }
      stage.draw(poseTris(sim.pos, mesh.tris, startSide, otherSide), lines);
    };

    const calmNow = typeof document !== 'undefined' && (document.documentElement.hasAttribute('data-calm') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const run = () => {
      cancelAnimationFrame(raf);
      if (!sim) {
        updateReadout();
        return;
      }
      if (calmNow) {
        sim.run(6000, 1e-4, 300);
        draw();
        updateReadout();
        return;
      }
      let quiet = 0;
      const tick = () => {
        if (disposed || !sim) return;
        const t0 = performance.now();
        let v = 0;
        while (performance.now() - t0 < 8) v = sim.step();
        draw();
        updateReadout();
        quiet = v < 1e-4 ? quiet + 1 : 0;
        if (quiet < 20) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const updateReadout = () => {
      const parts: string[] = [];
      if (error) parts.push(t(bi('Узор не удалось построить: ', 'The pattern could not be built: ')) + error);
      if (sim) {
        const strain = sim.strain();
        parts.push(
          strain > 0.02
            ? t(bi(`Бумага растянута на ${(strain * 100).toFixed(1)} %: эти складки не складываются, не растягивая лист.`, `The paper is stretched by ${(strain * 100).toFixed(1)} %: these creases cannot fold without stretching the sheet.`))
            : t(bi('Бумага складывается, не растягиваясь.', 'The paper folds without stretching.')),
        );
      }
      if (cp && props.readout?.length && (props.edit || props.readout.includes('maekawa') || props.readout.includes('kawasaki'))) {
        const r = vertexReadout(cp, centreVertex(cp));
        if (props.readout.includes('maekawa'))
          parts.push(t(bi(`Горных складок ${r.m}, долинных ${r.v}, разность ${Math.abs(r.m - r.v)}: ${r.maekawa ? 'теорема Маекавы выполняется' : 'по теореме Маекавы разность должна быть равна двум'}.`, `${r.m} mountain and ${r.v} valley creases, difference ${Math.abs(r.m - r.v)}: ${r.maekawa ? 'Maekawa’s theorem holds' : 'Maekawa’s theorem needs a difference of two'}.`)));
        if (props.readout.includes('kawasaki'))
          parts.push(t(bi(`Суммы углов через один: ${r.sums[0].toFixed(1)}° и ${r.sums[1].toFixed(1)}°; ${r.kawasaki ? 'обе равны 180°, теорема Кавасаки выполняется' : 'по теореме Кавасаки каждая должна быть равна 180°'}.`, `Alternate angle sums: ${r.sums[0].toFixed(1)}° and ${r.sums[1].toFixed(1)}°; ${r.kawasaki ? 'both are 180°, Kawasaki’s theorem holds' : 'Kawasaki’s theorem needs 180° for each'}.`)));
      }
      if (props.readout?.includes('solver') && graph) parts.push(layerVerdict(graph));
      summary = parts.join(' ');
      readout.textContent = summary;
    };

    let verdictCache: { g: CPLike; text: string } | null = null;
    const layerVerdict = (g: CPLike): string => {
      if (verdictCache?.g === g) return verdictCache.text;
      let text: string;
      if (g.EA.some((a) => a === 'U')) text = t(bi('Не у всех складок выбран тип, поэтому порядок слоёв ещё не проверить.', 'Not every crease has a type yet, so the layer order cannot be checked.'));
      else
        try {
          const ff = S.layerCheck(g);
          text = ff.ok
            ? t(bi(`Решатель слоёв рассмотрел ${ff.pairs} пар перекрывающихся граней и нашёл порядок, при котором лист складывается плоско.`, `The layer solver looked at ${ff.pairs} pairs of overlapping faces and found an order in which the sheet folds flat.`))
            : t(bi(`Решатель слоёв не нашёл порядка: ${ff.reason}.`, `The layer solver found no order: ${ff.reason}.`));
        } catch (e) {
          text = t(bi('Решатель слоёв не смог разобрать узор: ', 'The layer solver could not read the pattern: ')) + (e instanceof Error ? e.message : String(e));
        }
      verdictCache = { g, text };
      return text;
    };

    // ── the 2D pattern beside the stage ──
    const svg = svgEl('svg', { viewBox: '-0.05 -0.05 1.1 1.1', role: 'img' }) as SVGSVGElement;
    svg.style.width = '100%';
    svg.style.maxWidth = '360px';
    svg.style.touchAction = 'none';
    svg.setAttribute('aria-label', t(bi('Узор складок на развёрнутом листе.', 'The crease pattern on the unfolded sheet.')));
    const toSheet = (e: PointerEvent): Vec2 => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 1.1 - 0.05;
      const y = ((e.clientY - r.top) / r.height) * 1.1 - 0.05;
      return [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, 1 - y))];
    };
    const renderCp = () => {
      svg.replaceChildren();
      svg.append(svgEl('rect', { x: 0, y: 0, width: 1, height: 1, fill: otherSide, stroke: '#333', 'stroke-width': 0.006 }));
      const lines = cp ? cp.creases.map(([a, b, as]) => [cp!.vertices[a], cp!.vertices[b], as] as [Vec2, Vec2, Assign]) : graph ? graph.EV.map(([a, b], e) => [graph!.V[a], graph!.V[b], graph!.EA[e]] as [Vec2, Vec2, Assign]) : [];
      lines.forEach(([a, b, as], i) => {
        if (as === 'B') return;
        const colour = as === 'V' ? VALLEY : as === 'M' ? MOUNTAIN : '#9a978f';
        const ln = svgEl('line', { x1: a[0], y1: 1 - a[1], x2: b[0], y2: 1 - b[1], stroke: colour, 'stroke-width': as === 'F' ? 0.004 : 0.012, 'stroke-dasharray': as === 'V' ? '0.04 0.02' : as === 'M' ? '0.05 0.015 0.01 0.015' : '' });
        if (cp && (props.edit === 'mv' || props.edit === 'both') && (as === 'M' || as === 'V' || as === 'U')) {
          const hit = svgEl('line', { x1: a[0], y1: 1 - a[1], x2: b[0], y2: 1 - b[1], stroke: 'transparent', 'stroke-width': 0.06, tabindex: 0, role: 'button' });
          hit.setAttribute('aria-label', t(bi(`Складка ${i + 1}, ${as === 'V' ? 'долина' : as === 'M' ? 'гора' : 'тип не выбран'}. Нажмите, чтобы поменять.`, `Crease ${i + 1}, ${as === 'V' ? 'valley' : as === 'M' ? 'mountain' : 'no type yet'}. Press to change it.`)));
          const flip = () => {
            cp!.creases[i][2] = as === 'M' ? 'V' : 'M';
            touch();
            rebuild();
          };
          hit.addEventListener('click', flip);
          hit.addEventListener('keydown', (e) => {
            if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
              e.preventDefault();
              flip();
            }
          });
          svg.append(ln, hit);
        } else svg.append(ln);
      });
      if (cp && (props.edit === 'angle' || props.edit === 'both')) {
        const c = centreVertex(cp);
        cp.creases.forEach(([a, b, as]) => {
          if (as === 'B' || as === 'F' || (a !== c && b !== c)) return;
          const end = a === c ? b : a;
          const p = cp!.vertices[end];
          const knob = svgEl('circle', { cx: p[0], cy: 1 - p[1], r: 0.03, fill: '#fff', stroke: '#333', 'stroke-width': 0.006, tabindex: 0, role: 'slider' });
          knob.setAttribute('aria-label', t(bi('Конец складки: перетащите вдоль края листа, чтобы изменить угол.', 'End of a crease: drag it along the edge of the sheet to change the angle.')));
          knob.addEventListener('pointerdown', (e) => {
            const pe = e as PointerEvent;
            (knob as Element).setPointerCapture?.(pe.pointerId);
            const mv = (ev: Event) => {
              cp!.vertices[end] = toBorder(toSheet(ev as PointerEvent));
              renderCp();
              updateReadout();
            };
            const upFn = () => {
              svg.removeEventListener('pointermove', mv);
              svg.removeEventListener('pointerup', upFn);
              touch();
              rebuild();
            };
            svg.addEventListener('pointermove', mv);
            svg.addEventListener('pointerup', upFn);
          });
          svg.append(knob);
        });
      }
      if (props.draw === 'curve' && drawn.length > 1)
        svg.append(svgEl('polyline', { points: drawn.map((p) => `${p[0]},${1 - p[1]}`).join(' '), fill: 'none', stroke: VALLEY, 'stroke-width': 0.012 }));
    };
    side.append(svg);

    // ── controls ──
    const slider = (label: Bi, min: number, max: number, value: number, onInput: (v: number) => void) => {
      const id = `fold-sim-${Math.random().toString(36).slice(2, 8)}`;
      const input = h('input', { type: 'range', id, min, max, value, step: 1, class: 'fold-scrub' }) as HTMLInputElement;
      input.addEventListener('input', () => onInput(Number(input.value)));
      controls.append(h('label', { for: id }, t(label)), input);
      return input;
    };
    if (props.slider !== false || props.draw)
      slider(bi('Насколько сложено', 'How far it is folded'), 0, 100, Math.round(percent * 100), (v) => {
        percent = v / 100;
        touch();
        retarget();
        run();
      });
    if (props.twist && (props.slider === 'angle' || props.slider === undefined)) {
      const max = Math.floor(90 - 180 / props.twist.sides);
      slider(bi('Угол поворота закрутки, градусы', 'Twist angle, degrees'), 0, max, twistAngle, (v) => {
        twistAngle = v;
        cp = twistCp(props.twist!.sides, twistAngle);
        touch();
        rebuild();
      });
    }
    if (props.draw === 'curve') {
      const result = h('p', { class: 'fold-sim-score', 'aria-live': 'polite' });
      const hint = h('p', { class: 'fold-note' }, t(bi('Проведите пальцем или мышью по листу одну плавную кривую от края до края.', 'Drag one smooth curve across the sheet with your finger or mouse, from edge to edge.')));
      side.append(hint, result);
      let drawing = false;
      svg.addEventListener('pointerdown', (e) => {
        drawing = true;
        drawn = [toSheet(e)];
        svg.setPointerCapture?.(e.pointerId);
      });
      svg.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const p = toSheet(e);
        const q = drawn[drawn.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.03 && drawn.length < 48) {
          drawn.push(p);
          renderCp();
        }
      });
      svg.addEventListener('pointerup', () => {
        if (!drawing) return;
        drawing = false;
        const sc = scoreCurve(drawn);
        result.textContent = t(sc.why);
        if (props.id) ctx.record({ kind: 'x.fold.result', id: props.id, score: sc.score, solved: sc.score >= 1 });
        touch();
        if (sc.score >= 0.6) rebuild();
      });
    }

    if (props.draw === 'curve') {
      renderCp();
      updateReadout();
    } else rebuild();
  })().catch((e: unknown) => {
    root.replaceChildren(h('p', { role: 'alert' }, t(bi('Решатель не удалось запустить: ', 'The solver could not start: ')) + (e instanceof Error ? e.message : String(e))));
  });

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      stage?.dispose();
      root.remove();
    },
    describe: () => summary || root.textContent || '',
  };
}

export const widget: WidgetReg = { id: 'fold.sim', mount };
