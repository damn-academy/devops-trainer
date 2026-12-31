// fold.cp (FOLD-ENGINE.md §8.2, request R-P9-1): crease-pattern tasks.
//
//   assign    click each unassigned crease to make it a valley, a mountain or
//             unassigned again; «Проверить» runs Maekawa, Kawasaki,
//             big–little–big and a layer order around every vertex
//             (scope 'vertex') or the layer solver over the whole sheet
//             (scope 'global'). Any assignment that folds flat counts.
//   find      click the crease or the vertex that keeps the pattern from
//             folding; the widget shows how flipping or removing it repairs
//             the pattern.
//   complete  add the missing creases from a vertex (directions snap every
//             `snapDeg` degrees), assign them, check the vertex.
//   read      choose what the pattern folds into among folded renders.
//
// Props: `{ id?, mode?, task }` or `{ id?, mode?, tasks, series? }`. In exam
// mode (`mode: 'exam'` or `ctx.exam`) hints, explanations and the reasons of
// a failed check are hidden, and every change of the answer is recorded.

import { h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { globalFlat, localFlat, vertexFlat, cpToState, type VertexReport, cpGraph } from '../check/cp';
import type { CpAssign, CpCompleteTask, CpDef, CpFindTask, CpReadTask, CpAssignTask, CpTaskDef, Pt } from '../check/types';
import { clipLineToConvex, type Line } from '../geom';
import { renderState } from '../notation/render';
import type { FlatState, Vec2 } from '../types';
import { ensureCpCss, frameOf, hintBox, hitLine, hitPoint, L as CL, legend, lineEl, type Frame, type Result, series, svgBoard, toScreen } from './cp-common';

export interface CpProps {
  id?: string;
  mode?: 'learn' | 'exam';
  task?: CpTaskDef;
  tasks?: CpTaskDef[];
  series?: boolean;
}

const SQUARE: Pt[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

const L = {
  board: bi('Узор складок', 'Crease pattern'),
  creaseLabel: (i: number, as: CpAssign) =>
    bi(`Складка ${i + 1}: ${as === 'M' ? 'гора' : as === 'V' ? 'долина' : 'не назначена'}`, `Crease ${i + 1}: ${as === 'M' ? 'mountain' : as === 'V' ? 'valley' : 'not assigned'}`),
  locked: bi('задана условием', 'given by the task'),
  vertexLabel: (i: number) => bi(`Вершина ${i}`, `Vertex ${i}`),
  left: (n: number) => bi(`Осталось назначить складок: ${n}.`, `Creases left to assign: ${n}.`),
  ok: bi('Узор складывается плоско.', 'The pattern folds flat.'),
  okExam: bi('Ответ записан.', 'The answer is recorded.'),
  wrongExam: bi('Ответ записан.', 'The answer is recorded.'),
  notFound: bi('Эта складка не мешает: узор не складывается из-за другой.', 'This crease is not the problem: another one keeps the pattern from folding.'),
  notFoundV: bi('С этой вершиной всё в порядке: ищите другую.', 'This vertex is fine: look for another one.'),
  found: bi('Верно, мешает именно она.', 'Right, this is the one.'),
  fixFlip: bi('Если поменять её на противоположную, узор складывается плоско.', 'Flipped to the other kind, it lets the pattern fold flat.'),
  fixRemove: bi('Без неё узор складывается плоско.', 'Without it, the pattern folds flat.'),
  addRay: (deg: number) => bi(`Добавить складку под углом ${deg}°`, `Add a crease at ${deg}°`),
  needMore: (n: number) => bi(`Добавьте ещё складок: ${n}.`, `Add ${n} more crease(s).`),
  pick: bi('Выберите, во что сложится этот узор.', 'Choose what this pattern folds into.'),
  global: bi('Проверить весь лист', 'Check the whole sheet'),
  unknown: bi('Не удалось проверить за отведённое время.', 'Could not check within the time limit.'),
};

const nextAssign = (a: CpAssign): CpAssign => (a === 'U' ? 'V' : a === 'V' ? 'M' : 'U');
const cls = (a: CpAssign) => `fold-cpw-line ${a === 'M' ? 'm' : a === 'V' ? 'v' : 'u'}`;

/** The sheet outline of a pattern. */
const borderOf = (cp: CpDef): Vec2[] => (cp.boundary ?? SQUARE) as Vec2[];

function drawSheet(svg: SVGElement, f: Frame, border: Vec2[]): void {
  svg.append(s('polygon', { points: border.map((p) => toScreen(f, p).join(',')).join(' '), class: 'fold-cpw-sheet' }));
}

/** Marks a failing vertex with a ring. */
function ring(svg: SVGElement, f: Frame, p: Vec2): SVGElement {
  const [cx, cy] = toScreen(f, p);
  const r = s('circle', { cx, cy, r: 14, class: 'fold-cpw-ring' });
  svg.append(r);
  return r;
}

/** Interior vertices of a pattern (for find-vertex tasks), by CpDef index. */
function interiorVertices(cp: CpDef): number[] {
  const g = cpGraph(cp);
  return cp.vertices.map((_, i) => i).filter((i) => g.VI[i] >= 0 && !g.onBorder[g.VI[i]]);
}

function statusEl(): HTMLElement {
  return h('p', { class: 'fold-cpw-status', role: 'status', 'aria-live': 'polite' });
}

function say(el: HTMLElement, text: Bi | string, kind: 'ok' | 'bad' | '' = ''): void {
  el.textContent = typeof text === 'string' ? text : t(text);
  el.className = `fold-cpw-status${kind ? ` ${kind}` : ''}`;
}

// ── assign ────────────────────────────────────────────────────────────────

function mountAssign(el: HTMLElement, task: CpAssignTask, exam: boolean, done: (r: Result) => void): () => void {
  const cp = task.cp;
  const as: CpAssign[] = cp.creases.map((c) => c[2]);
  const editable = cp.creases.map((c) => c[2] === 'U');
  const border = borderOf(cp);
  const f = frameOf(border);
  const svg = svgBoard(f, t(L.board));
  const status = statusEl();
  let marks: SVGElement[] = [];
  const draw = () => {
    svg.replaceChildren();
    drawSheet(svg, f, border);
    cp.creases.forEach(([a, b], i) => {
      svg.append(lineEl(f, cp.vertices[a], cp.vertices[b], cls(as[i])));
    });
    cp.creases.forEach(([a, b], i) => {
      const label = t(L.creaseLabel(i, as[i])) + (editable[i] ? '' : `, ${t(L.locked)}`);
      if (!editable[i]) return;
      svg.append(
        hitLine(f, cp.vertices[a], cp.vertices[b], label, () => {
          as[i] = nextAssign(as[i]);
          marks.forEach((m) => m.remove());
          marks = [];
          say(status, '');
          draw();
          (svg.querySelectorAll('.fold-cpw-hit')[editable.slice(0, i).filter(Boolean).length] as SVGElement | undefined)?.focus();
        }),
      );
    });
  };
  const check = () => {
    marks.forEach((m) => m.remove());
    marks = [];
    const left = as.filter((a) => a === 'U').length;
    if (left) {
      say(status, L.left(left), 'bad');
      if (exam) done({ solved: false, score: 0 });
      return;
    }
    const def: CpDef = { ...cp, creases: cp.creases.map(([a, b], i) => [a, b, as[i]]) };
    let ok: boolean;
    let fail: VertexReport | undefined;
    let msg: Bi | undefined;
    if (task.scope === 'vertex') {
      const r = localFlat(def);
      ok = r.ok;
      fail = r.failures[0];
      msg = fail?.message;
    } else {
      const r = globalFlat(def);
      ok = r.ok === true;
      if (r.ok === false) {
        fail = r.vertex;
        msg = r.message;
      } else if (r.ok === null) msg = L.unknown;
    }
    done({ solved: ok, score: ok ? 1 : 0 });
    if (exam) return say(status, L.okExam);
    if (ok) {
      say(status, L.ok, 'ok');
      status.after(h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
    } else {
      say(status, msg ?? L.unknown, 'bad');
      if (fail) marks.push(ring(svg, f, fail.at));
    }
  };
  draw();
  const btn = h('button', { type: 'button', class: 'btn primary' }, t(CL.check));
  btn.addEventListener('click', check);
  el.append(h('div', { class: 'fold-cpw-board' }, svg), legend(true), h('div', { class: 'fold-cpw-row' }, btn), status);
  return () => undefined;
}

// ── find ──────────────────────────────────────────────────────────────────

function mountFind(el: HTMLElement, task: CpFindTask, exam: boolean, done: (r: Result) => void): () => void {
  const cp = task.cp;
  const border = borderOf(cp);
  const f = frameOf(border);
  const svg = svgBoard(f, t(L.board));
  const status = statusEl();
  let chosen = -1;
  let solved = false;
  const draw = (repaired?: CpDef) => {
    const show = repaired ?? cp;
    svg.replaceChildren();
    drawSheet(svg, f, border);
    show.creases.forEach(([a, b, as]) => svg.append(lineEl(f, show.vertices[a], show.vertices[b], cls(as))));
    if (repaired) return;
    if (task.target === 'crease')
      cp.creases.forEach(([a, b, as], i) => {
        const hl = hitLine(f, cp.vertices[a], cp.vertices[b], t(L.creaseLabel(i, as)), () => pick(i));
        if (i === chosen) hl.classList.add('sel');
        svg.append(hl);
      });
    else
      for (const i of interiorVertices(cp)) {
        const pt = hitPoint(f, cp.vertices[i], t(L.vertexLabel(i)), 'fold-cpw-pt', () => pick(i));
        if (i === chosen) pt.classList.add('sel');
        svg.append(pt);
      }
  };
  const pick = (i: number) => {
    if (solved && !exam) return;
    chosen = i;
    const right = task.answer.includes(i);
    done({ solved: right, score: right ? 1 : 0 });
    draw();
    if (exam) return say(status, CL.examSaved);
    if (!right) return say(status, task.target === 'crease' ? L.notFound : L.notFoundV, 'bad');
    solved = true;
    say(status, L.found, 'ok');
    if (task.target === 'crease' && task.fix !== 'none') {
      const repaired: CpDef =
        task.fix === 'flip'
          ? { ...cp, creases: cp.creases.map((c, k) => (k === i ? [c[0], c[1], c[2] === 'M' ? 'V' : c[2] === 'V' ? 'M' : 'U'] : c)) }
          : { ...cp, creases: cp.creases.filter((_, k) => k !== i) };
      const after = h('div', { class: 'fold-cpw-board' });
      const svg2 = svgBoard(f, t(L.board));
      drawSheet(svg2, f, border);
      repaired.creases.forEach(([a, b, as]) => svg2.append(lineEl(f, repaired.vertices[a], repaired.vertices[b], cls(as))));
      after.append(svg2);
      status.after(h('p', {}, t(task.fix === 'flip' ? L.fixFlip : L.fixRemove)), after, h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
    } else status.after(h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
  };
  draw();
  el.append(h('div', { class: 'fold-cpw-board' }, svg), legend(false), status);
  return () => undefined;
}

// ── complete ──────────────────────────────────────────────────────────────

function mountComplete(el: HTMLElement, task: CpCompleteTask, exam: boolean, done: (r: Result) => void): () => void {
  const base = task.cp;
  const border = borderOf(base);
  const f = frameOf(border);
  const svg = svgBoard(f, t(L.board));
  const status = statusEl();
  const c = base.vertices[task.vertex] as Vec2;
  let added: { deg: number; end: Vec2 }[] = [];
  let as: CpAssign[] = base.creases.map((x) => x[2]);
  let solved = false;
  const existingDirs = base.creases
    .filter(([a, b]) => a === task.vertex || b === task.vertex)
    .map(([a, b]) => {
      const o = base.vertices[a === task.vertex ? b : a];
      return Math.round(((Math.atan2(o[1] - c[1], o[0] - c[0]) * 180) / Math.PI + 360) % 360);
    });
  const rayEnd = (deg: number): Vec2 | null => {
    const d: Vec2 = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const l: Line = { p: c, d };
    const seg = clipLineToConvex(l, border);
    if (!seg) return null;
    // The end on the ray's side.
    const pick = seg.find((q) => (q[0] - c[0]) * d[0] + (q[1] - c[1]) * d[1] > 1e-9);
    return pick ?? null;
  };
  const current = (): CpDef => {
    const vertices = [...base.vertices];
    const creases = base.creases.map(([a, b], i) => [a, b, as[i]] as [number, number, CpAssign]);
    for (const r of added) {
      vertices.push([r.end[0], r.end[1]]);
      creases.push([task.vertex, vertices.length - 1, as[creases.length] ?? 'U']);
    }
    return { ...base, vertices, creases };
  };
  const draw = () => {
    svg.replaceChildren();
    drawSheet(svg, f, border);
    const cur = current();
    cur.creases.forEach(([a, b, x]) => svg.append(lineEl(f, cur.vertices[a], cur.vertices[b], cls(x))));
    cur.creases.forEach(([a, b, x], i) => {
      if (base.creases[i] && base.creases[i][2] !== 'U') return;
      svg.append(
        hitLine(f, cur.vertices[a], cur.vertices[b], t(L.creaseLabel(i, x)), () => {
          as[i] = nextAssign(as[i] ?? 'U');
          draw();
        }),
      );
    });
    if (added.length < task.missing && !solved) {
      const [cx, cy] = toScreen(f, c);
      for (let deg = 0; deg < 360; deg += task.snapDeg) {
        if (existingDirs.includes(deg) || added.some((r) => r.deg === deg)) continue;
        const end = rayEnd(deg);
        if (!end) continue;
        const rr = 40;
        const x = cx + rr * Math.cos((deg * Math.PI) / 180);
        const y = cy - rr * Math.sin((deg * Math.PI) / 180);
        const dot = s('circle', { cx: x, cy: y, r: 7, class: 'fold-cpw-dir', tabindex: 0, role: 'button', 'aria-label': t(L.addRay(deg)) });
        dot.append(s('title', {}, t(L.addRay(deg))));
        const act = () => {
          added = [...added, { deg, end }];
          as = [...as.slice(0, base.creases.length + added.length - 1), 'U'];
          say(status, '');
          draw();
        };
        dot.addEventListener('click', act);
        dot.addEventListener('keydown', (e) => {
          if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
            e.preventDefault();
            act();
          }
        });
        svg.append(dot);
      }
    }
    const [vx, vy] = toScreen(f, c);
    svg.append(s('circle', { cx: vx, cy: vy, r: 5, class: 'fold-cpw-pt given' }));
  };
  const check = () => {
    if (added.length < task.missing) return say(status, L.needMore(task.missing - added.length), 'bad');
    const cur = current();
    const left = cur.creases.filter((x) => x[2] === 'U').length;
    if (left) return say(status, L.left(left), 'bad');
    const r = vertexFlat(cur, task.vertex);
    done({ solved: r.ok, score: r.ok ? 1 : 0 });
    if (exam) return say(status, CL.examSaved);
    if (r.ok) {
      solved = true;
      say(status, L.ok, 'ok');
      status.after(h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
      draw();
    } else say(status, r.message ?? L.unknown, 'bad');
  };
  const reset = () => {
    added = [];
    as = base.creases.map((x) => x[2]);
    solved = false;
    say(status, '');
    draw();
  };
  draw();
  const b1 = h('button', { type: 'button', class: 'btn primary' }, t(CL.check));
  b1.addEventListener('click', check);
  const b2 = h('button', { type: 'button', class: 'btn' }, t(CL.reset));
  b2.addEventListener('click', reset);
  el.append(h('div', { class: 'fold-cpw-board' }, svg), legend(true), h('div', { class: 'fold-cpw-row' }, b1, b2), status);
  return () => undefined;
}

// ── read ──────────────────────────────────────────────────────────────────

const loaders = import.meta.glob<{ loadTimeline?: (id: string) => Promise<{ final: FlatState }> }>('./selfcheck.ts');

async function optionState(o: CpReadTask['options'][number]): Promise<FlatState | null> {
  try {
    if (o.cp) return cpToState(o.cp);
    if (o.model) {
      const mod = await Object.values(loaders)[0]?.();
      const tl = await mod?.loadTimeline?.(o.model);
      return tl?.final ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function mountRead(el: HTMLElement, task: CpReadTask, exam: boolean, done: (r: Result) => void): () => void {
  const cp = task.cp;
  const border = borderOf(cp);
  const f = frameOf(border, 300);
  const svg = svgBoard(f, t(L.board));
  drawSheet(svg, f, border);
  cp.creases.forEach(([a, b, as]) => svg.append(lineEl(f, cp.vertices[a], cp.vertices[b], cls(as))));
  const status = statusEl();
  const grid = h('div', { class: 'fold-cpw-opts' });
  let answered = false;
  let gone = false;
  const buttons: HTMLButtonElement[] = [];
  task.options.forEach((o, k) => {
    const b = h('button', { type: 'button', class: 'fold-cpw-opt', 'aria-pressed': 'false' }) as HTMLButtonElement;
    b.append(h('span', {}, t(o.label)));
    b.addEventListener('click', () => {
      if (answered && !exam) return;
      buttons.forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
      done({ solved: !!o.correct, score: o.correct ? 1 : 0 });
      if (exam) return say(status, CL.examSaved);
      b.classList.add(o.correct ? 'ok' : 'bad');
      say(status, o.why ?? (o.correct ? L.ok : bi('Попробуйте другой вариант.', 'Try another option.')), o.correct ? 'ok' : 'bad');
      if (o.correct) {
        answered = true;
        status.after(h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
      }
    });
    buttons.push(b);
    grid.append(b);
    void optionState(o).then((st) => {
      if (gone || !st) return;
      const pic = h('div', {});
      pic.innerHTML = renderState(st, { front: 'paper.red', back: 'paper.white', size: 160, noCreases: true, title: t(o.label) });
      b.prepend(pic);
    });
  });
  el.append(h('div', { class: 'fold-cpw-board' }, svg), legend(false), h('p', {}, t(L.pick)), grid, status);
  return () => {
    gone = true;
  };
}

// ── the widget ────────────────────────────────────────────────────────────

function mountTask(el: HTMLElement, task: CpTaskDef, ctx: WidgetCtx, exam: boolean, done: (r: Result) => void): () => void {
  el.append(h('h3', {}, t(task.title)), h('p', { class: 'fold-cpw-prompt' }, t(task.prompt)));
  const hints = hintBox(task.hints, ctx, exam);
  let stop: () => void;
  switch (task.kind) {
    case 'assign':
      stop = mountAssign(el, task, exam, done);
      break;
    case 'find':
      stop = mountFind(el, task, exam, done);
      break;
    case 'complete':
      stop = mountComplete(el, task, exam, done);
      break;
    case 'read':
      stop = mountRead(el, task, exam, done);
      break;
  }
  if (hints) el.append(hints);
  return stop;
}

export const widget: WidgetReg = {
  id: 'fold.cp',
  mount(el, props, ctx): Mounted {
    ensureCpCss();
    const p = (props ?? {}) as CpProps;
    const exam = p.mode === 'exam' || !!ctx.exam;
    const tasks = p.tasks ?? (p.task ? [p.task] : []);
    const root = h('section', { class: 'fold-cpw' });
    el.append(root);
    if (!tasks.length) {
      root.append(h('p', {}, t(bi('В задании нет узора складок.', 'The task has no crease pattern.'))));
      return { dispose: () => root.remove() };
    }
    const run = series(root, tasks, { id: p.id, exam, ctx, showProgress: p.series !== false }, (box, task, done) => mountTask(box, task, ctx, exam, done));
    return {
      dispose: () => {
        run.dispose();
        root.remove();
      },
      describe: () => run.describe(),
    };
  },
};

export default widget;
