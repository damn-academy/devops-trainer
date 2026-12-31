// fold.task: virtual folding on a sheet, checked by the state reached
// (FOLD-ENGINE.md §8.1). The learner taps two points, picks how the fold line
// goes through them (through both, or one onto the other), taps the side
// that moves, chooses valley or mountain and the layers, and folds. The 3D
// stage animates the fold. With `free: true` there is no goal: the first
// lesson's live sheet, where «Развернуть» shows the creases left behind.
//
// Props: { id?, mode?: 'lesson' | 'exam', prompt?: Bi, paper?: Partial<PaperDef>,
//   start?: 'square' | { model, step } | { ops, sheet? }, goal?: { model, step } | { ops },
//   hints?: Bi[], allow?: { mirror?, turnOver?, rotate? }, free?: boolean }
// `step` counts steps done: { model, step: 3 } is the paper after the model's third step.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { opFrame, restFrame } from '../anim';
import { applyOp } from '../ops/apply';
import { mountain, turnOver, valley } from '../ops/index';
import { timeline } from '../seq';
import { initialState, paperToFolded } from '../state';
import { pointInPolygon } from '../geom';
import type { FlatState, LayerSel, ModelDef, Op, OpPlan, PaperDef, Vec2 } from '../types';
import { Stage } from '../view3d/stage';
import { extent, findModel, paintOf, stateSvg } from '../view3d/support';
import '../fold.css';

type StartSpec = 'square' | { model: string; step: number } | { ops: Op[]; sheet?: Partial<PaperDef> };
type GoalSpec = { model: string; step: number } | { ops: Op[] };

export interface TaskProps {
  id?: string;
  mode?: 'lesson' | 'exam';
  prompt?: Bi;
  paper?: Partial<PaperDef>;
  start?: StartSpec;
  goal?: GoalSpec;
  hints?: Bi[];
  allow?: { mirror?: boolean; turnOver?: boolean; rotate?: boolean };
  free?: boolean;
}

const DEFAULT_PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' };

const T = {
  pickA: bi('Нажмите на первую точку: угол, середину края или пересечение складок.', 'Tap the first point: a corner, the middle of an edge or where creases cross.'),
  pickB: bi('Нажмите на вторую точку.', 'Tap the second point.'),
  pickMode: bi('Выберите, как пройдёт линия сгиба.', 'Choose how the fold line goes.'),
  through: bi('Через обе точки', 'Through both points'),
  onto: bi('Первую точку на вторую', 'First point onto the second'),
  pickSide: bi('Нажмите на ту часть листа, которая будет двигаться.', 'Tap the part of the sheet that moves.'),
  ready: bi('Выберите сгиб и слои, затем сложите.', 'Choose the fold and the layers, then fold.'),
  valley: bi('Сложить долиной', 'Valley fold'),
  mountain: bi('Сложить горой', 'Mountain fold'),
  all: bi('Все слои', 'All layers'),
  top: bi('Верхний слой', 'Top layer'),
  turn: bi('Перевернуть', 'Turn over'),
  undo: bi('Отменить', 'Undo'),
  reset: bi('Начать сначала', 'Start again'),
  unfold: bi('Развернуть', 'Unfold'),
  refold: bi('Сложить обратно', 'Fold back'),
  hint: bi('Подсказка', 'Hint'),
  goal: bi('Цель', 'Goal'),
  solved: bi('Получилось: лист сложен так, как требует задание.', 'Done: the sheet is folded as the task asks.'),
  notYet: bi('Пока не совпадает с целью. Можно отменить сгиб или продолжить.', 'This does not match the goal yet. Undo the fold or keep going.'),
  creases: bi(
    'Лист развёрнут: синие линии остались от складок долиной, красные — от складок горой.',
    'The sheet is unfolded: blue lines are left by valley folds, red by mountain folds.',
  ),
  sheet: bi('Лист сверху: точки, на которые можно нажать, отмечены кружками', 'The sheet from above: the points you can tap are marked with circles'),
  stage: bi('Объёмный вид листа после сгиба', 'A 3D view of the sheet after the fold'),
  folds: (n: number): Bi => bi(`Сгибов: ${n}`, `Folds: ${n}`),
};

export function mountTask(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = (rawProps ?? {}) as TaskProps;
  const root = h('div', { class: 'fold-task' });
  el.append(root);
  let inner: { dispose(): void; describe(): string } | null = null;
  let disposed = false;
  resolveStates(props)
    .then(({ start, goal, paper }) => {
      if (disposed) return;
      inner = buildTask(root, props, ctx, start, goal, paper);
    })
    .catch((e: Error) => {
      if (!disposed) root.replaceChildren(h('p', { class: 'err' }, e.message));
    });
  return {
    dispose() {
      disposed = true;
      inner?.dispose();
      root.remove();
    },
    describe: () => inner?.describe() ?? '',
  };
}

async function stateOf(spec: StartSpec | GoalSpec, paper: PaperDef, from: FlatState): Promise<{ state: FlatState; model?: ModelDef }> {
  if (spec === 'square') return { state: initialState(paper) };
  if ('ops' in spec) {
    let s = from;
    spec.ops.forEach((op, i) => (s = applyOp(s, op, i).state));
    return { state: s };
  }
  const model = await findModel({ model: spec.model });
  const tl = timeline(model);
  const k = Math.max(0, Math.min(tl.steps.length, spec.step));
  return { state: k === 0 ? tl.start : tl.steps[k - 1].after, model };
}

async function resolveStates(p: TaskProps): Promise<{ start: FlatState; goal: FlatState | null; paper: PaperDef }> {
  const sheetSpec = p.start && p.start !== 'square' && 'ops' in p.start ? p.start.sheet : undefined;
  let paper: PaperDef = { ...DEFAULT_PAPER, ...(sheetSpec ?? {}), ...(p.paper ?? {}) };
  const sheet = initialState(paper);
  const st = await stateOf(p.start ?? 'square', paper, sheet);
  if (st.model) paper = { ...st.model.paper, ...(p.paper ?? {}) };
  const goal = p.free || !p.goal ? null : (await stateOf(p.goal, paper, st.state)).state;
  return { start: st.state, goal, paper };
}

// ── State equality (§8.1) ──────────────────────────────────────────────────

type Map2 = (p: Vec2) => Vec2;

const D8: ((x: number, y: number) => Vec2)[] = [
  (x, y) => [x, y],
  (x, y) => [-y, x],
  (x, y) => [-x, -y],
  (x, y) => [y, -x],
  (x, y) => [-x, y],
  (x, y) => [x, -y],
  (x, y) => [y, x],
  (x, y) => [-y, -x],
];

/** Symmetries of the sheet outline (the paper may be relabelled: any diagonal is a diagonal). */
function sheetSymmetries(sheet: Vec2[]): Map2[] {
  const c: Vec2 = [sheet.reduce((s, p) => s + p[0], 0) / sheet.length, sheet.reduce((s, p) => s + p[1], 0) / sheet.length];
  const out: Map2[] = [];
  for (const m of D8) {
    const f: Map2 = (p) => {
      const q = m(p[0] - c[0], p[1] - c[1]);
      return [q[0] + c[0], q[1] + c[1]];
    };
    if (sheet.every((v) => sheet.some((w) => Math.hypot(f(v)[0] - w[0], f(v)[1] - w[1]) < 1e-6))) out.push(f);
  }
  return out;
}

/** Best rigid motion of A onto B (2D Procrustes), optionally with a mirror; returns the largest residual. */
function fit(A: Vec2[], B: Vec2[], mirror: boolean): number {
  const n = A.length;
  const ca: Vec2 = [0, 0];
  const cb: Vec2 = [0, 0];
  for (let i = 0; i < n; i++) {
    ca[0] += A[i][0] / n;
    ca[1] += A[i][1] / n;
    cb[0] += B[i][0] / n;
    cb[1] += B[i][1] / n;
  }
  const sx = mirror ? -1 : 1;
  let sc = 0;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const ax = (A[i][0] - ca[0]) * sx;
    const ay = A[i][1] - ca[1];
    const bx = B[i][0] - cb[0];
    const by = B[i][1] - cb[1];
    sc += ax * bx + ay * by;
    ss += ax * by - ay * bx;
  }
  const r = Math.atan2(ss, sc);
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  let worst = 0;
  for (let i = 0; i < n; i++) {
    const ax = (A[i][0] - ca[0]) * sx;
    const ay = A[i][1] - ca[1];
    const x = ax * cos - ay * sin + cb[0];
    const y = ax * sin + ay * cos + cb[1];
    worst = Math.max(worst, Math.hypot(x - B[i][0], y - B[i][1]));
  }
  return worst;
}

/**
 * Whether two states are the same fold: every paper point lands in the same
 * place after one rigid motion of the whole model (mirror allowed unless
 * forbidden), up to a symmetry of the sheet. Used when check/state-equal.ts
 * is not present; it does not compare layer order.
 */
export function sameFold(a: FlatState, b: FlatState, allow: { mirror?: boolean } = {}): boolean {
  const samples: Vec2[] = [];
  const [lo, hi] = [
    [Math.min(...a.sheet.map((p) => p[0])), Math.min(...a.sheet.map((p) => p[1]))],
    [Math.max(...a.sheet.map((p) => p[0])), Math.max(...a.sheet.map((p) => p[1]))],
  ];
  const n = 13;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const p: Vec2 = [lo[0] + ((hi[0] - lo[0]) * (i + 0.37)) / n, lo[1] + ((hi[1] - lo[1]) * (j + 0.61)) / n];
      if (pointInPolygon(p, a.sheet)) samples.push(p);
    }
  const B = samples.map((p) => paperToFolded(b, p));
  const mirror = allow.mirror !== false;
  for (const S of sheetSymmetries(a.sheet)) {
    const A = samples.map((p) => paperToFolded(a, S(p)));
    if (fit(A, B, false) < 1e-5 || (mirror && fit(A, B, true) < 1e-5)) return true;
  }
  return false;
}

const equalMod = import.meta.glob<Record<string, unknown>>('../check/state-equal.ts');

/** The state-equality check: check/state-equal.ts when present, else sameFold. */
async function equalFn(): Promise<(a: FlatState, b: FlatState, allow: TaskProps['allow']) => boolean> {
  const load = Object.values(equalMod)[0];
  if (load) {
    try {
      const m = await load();
      const fn = (m.stateEqual ?? m.statesEqual ?? m.equalStates) as ((a: FlatState, b: FlatState, o?: unknown) => unknown) | undefined;
      if (typeof fn === 'function')
        return (a, b, allow) => {
          const r = fn(a, b, allow ?? {});
          return typeof r === 'boolean' ? r : !!(r && typeof r === 'object' && ((r as { equal?: boolean }).equal ?? (r as { ok?: boolean }).ok));
        };
    } catch {
      /* fall back */
    }
  }
  return (a, b, allow) => sameFold(a, b, allow ?? {});
}

// ── Snap points ───────────────────────────────────────────────────────────

/** Points the learner can tap: vertices of the folded state and middles of its outline and folded edges. */
export function snapPoints(s: FlatState): Vec2[] {
  const out: Vec2[] = [];
  const add = (p: Vec2) => {
    if (!out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) out.push(p);
  };
  s.Vf.forEach(add);
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] === 'F') return;
    add([(s.Vf[a][0] + s.Vf[b][0]) / 2, (s.Vf[a][1] + s.Vf[b][1]) / 2]);
  });
  return out;
}

function buildTask(root: HTMLElement, p: TaskProps, ctx: WidgetCtx, start: FlatState, goal: FlatState | null, paper: PaperDef): { dispose(): void; describe(): string } {
  const exam = p.mode === 'exam' || !!ctx.exam;
  const paint = paintOf({ paper });
  let history: FlatState[] = [start];
  let s = start;
  let a: Vec2 | null = null;
  let b: Vec2 | null = null;
  let how: 'through' | 'onto' = 'through';
  let movingAt: Vec2 | null = null;
  let layers: LayerSel = 'all';
  let unfolded = false;
  let solved = false;
  let hintShown = 0;
  let anim = 0;
  const check = equalFn();

  const msg = h('p', { class: 'fold-task-msg', 'aria-live': 'polite' });
  const sheetHost = h('div', { class: 'fold-task-sheet' });
  const stage = new Stage({ paint, label: t(T.stage) });
  stage.show(restFrame(s));
  stage.frameOn([s]);
  const count = h('span', { class: 'muted small' });
  const modeRow = h('div', { class: 'fold-task-controls', hidden: true });
  const throughBtn = h('button', { type: 'button', class: 'btn small', onclick: () => setHow('through') }, t(T.through));
  const ontoBtn = h('button', { type: 'button', class: 'btn small', onclick: () => setHow('onto') }, t(T.onto));
  modeRow.append(throughBtn, ontoBtn);
  const foldRow = h('div', { class: 'fold-task-controls', hidden: true });
  const layerSel = h('select', { 'aria-label': t(bi('Какие слои сгибать', 'Which layers to fold')) }, h('option', { value: 'all' }, t(T.all)), h('option', { value: 'top' }, t(T.top))) as HTMLSelectElement;
  layerSel.addEventListener('change', () => (layers = layerSel.value === 'top' ? 'top' : 'all'));
  foldRow.append(
    h('button', { type: 'button', class: 'btn small primary', onclick: () => doFold('valley') }, t(T.valley)),
    h('button', { type: 'button', class: 'btn small primary', onclick: () => doFold('mountain') }, t(T.mountain)),
    layerSel,
  );
  const unfoldBtn = h('button', { type: 'button', class: 'btn small ghost', onclick: () => toggleUnfold() }, t(T.unfold)) as HTMLButtonElement;
  unfoldBtn.setAttribute('aria-pressed', 'false');
  const general = h(
    'div',
    { class: 'fold-task-controls' },
    p.allow?.turnOver === false ? null : h('button', { type: 'button', class: 'btn small ghost', onclick: () => apply(turnOver()) }, t(T.turn)),
    h('button', { type: 'button', class: 'btn small ghost', onclick: () => undo() }, t(T.undo)),
    h('button', { type: 'button', class: 'btn small ghost', onclick: () => reset() }, t(T.reset)),
    unfoldBtn,
    count,
  );
  const hintBox = h('div', { class: 'small' });
  const hintBtn =
    !exam && p.hints?.length
      ? (h('button', {
          type: 'button',
          class: 'btn small ghost',
          onclick: () => {
            if (hintShown < (p.hints?.length ?? 0)) hintBox.append(h('p', {}, t(p.hints![hintShown++])));
            if (hintShown >= (p.hints?.length ?? 0)) hintBtn?.setAttribute('disabled', '');
          },
        }, t(T.hint)) as HTMLButtonElement)
      : null;
  const goalBox = goal && !exam ? h('div', { class: 'fold-task-goal' }, h('p', { class: 'small muted' }, t(T.goal)), stateSvg(goal, paint, { size: 120 })) : null;
  root.append(
    ...[
      p.prompt ? h('p', { class: 'fold-task-prompt' }, t(p.prompt)) : null,
      h('div', { class: 'fold-task-board' }, sheetHost, h('div', { class: 'fold-task-side' }, stage.el, goalBox)),
      msg,
      modeRow,
      foldRow,
      general,
      hintBtn,
      hintBox,
    ].filter((x) => !!x) as HTMLElement[],
  );

  function setHow(v: 'through' | 'onto'): void {
    how = v;
    throughBtn.setAttribute('aria-pressed', String(v === 'through'));
    ontoBtn.setAttribute('aria-pressed', String(v === 'onto'));
    movingAt = null;
    draw();
  }

  function line(): [Vec2, Vec2] | null {
    if (!a || !b) return null;
    if (how === 'through') return [a, b];
    const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const d: Vec2 = [-(b[1] - a[1]), b[0] - a[0]];
    return [m, [m[0] + d[0], m[1] + d[1]]];
  }

  function prompt(): void {
    if (unfolded) msg.textContent = t(T.creases);
    else if (!a) msg.textContent = t(T.pickA);
    else if (!b) msg.textContent = t(T.pickB);
    else if (!movingAt) msg.textContent = `${t(T.pickMode)} ${t(T.pickSide)}`;
    else msg.textContent = t(T.ready);
    msg.className = 'fold-task-msg';
    modeRow.hidden = !(a && b) || unfolded;
    foldRow.hidden = !movingAt || unfolded;
    count.textContent = t(T.folds(history.length - 1));
  }

  function draw(): void {
    const svg = stateSvg(s, paint, { pad: 0.08 });
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', t(T.sheet));
    const g = svg.firstChild as SVGGElement;
    const [lo, hi] = extent(s);
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    const NS = 'http://www.w3.org/2000/svg';
    const L = line();
    if (L) {
      const d: Vec2 = [L[1][0] - L[0][0], L[1][1] - L[0][1]];
      const len = Math.hypot(d[0], d[1]) || 1;
      const k = 3 * size;
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', String(L[0][0] - (d[0] / len) * k));
      ln.setAttribute('y1', String(L[0][1] - (d[1] / len) * k));
      ln.setAttribute('x2', String(L[0][0] + (d[0] / len) * k));
      ln.setAttribute('y2', String(L[0][1] + (d[1] / len) * k));
      ln.setAttribute('stroke', 'rgb(41,107,217)');
      ln.setAttribute('stroke-width', String(size * 0.01));
      ln.setAttribute('stroke-dasharray', `${size * 0.04} ${size * 0.025}`);
      ln.setAttribute('pointer-events', 'none');
      g.append(ln);
      if (movingAt) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', String(movingAt[0]));
        c.setAttribute('cy', String(movingAt[1]));
        c.setAttribute('r', String(size * 0.02));
        c.setAttribute('fill', 'rgb(255,158,13)');
        c.setAttribute('pointer-events', 'none');
        g.append(c);
      }
    }
    if (!unfolded)
      for (const q of snapPoints(s)) {
        const chosen = (a && Math.hypot(a[0] - q[0], a[1] - q[1]) < 1e-9) || (b && Math.hypot(b[0] - q[0], b[1] - q[1]) < 1e-9);
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', String(q[0]));
        c.setAttribute('cy', String(q[1]));
        c.setAttribute('r', String(size * (chosen ? 0.028 : 0.018)));
        c.setAttribute('fill', chosen ? 'rgb(41,107,217)' : 'rgba(40,40,48,0.55)');
        c.setAttribute('stroke', 'white');
        c.setAttribute('stroke-width', String(size * 0.004));
        c.setAttribute('class', 'fold-snap');
        c.setAttribute('tabindex', '0');
        c.setAttribute('role', 'button');
        c.setAttribute('aria-label', `${q[0].toFixed(2)}, ${q[1].toFixed(2)}`);
        const pick = (e: Event) => {
          e.stopPropagation();
          pickPoint(q);
        };
        c.addEventListener('click', pick);
        c.addEventListener('keydown', (e) => {
          if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
            e.preventDefault();
            pick(e);
          }
        });
        // A larger invisible target, at least 24 px on a phone.
        const hit = document.createElementNS(NS, 'circle');
        hit.setAttribute('cx', String(q[0]));
        hit.setAttribute('cy', String(q[1]));
        hit.setAttribute('r', String(size * 0.045));
        hit.setAttribute('fill', 'transparent');
        hit.addEventListener('click', pick);
        g.append(hit, c);
      }
    svg.addEventListener('click', (e) => {
      if (!a || !b || unfolded) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const m = svg.getScreenCTM();
      if (!m) return;
      const q = pt.matrixTransform(m.inverse());
      pickSide([q.x, -q.y]);
    });
    sheetHost.replaceChildren(svg);
    prompt();
  }

  function pickPoint(q: Vec2): void {
    if (unfolded) return;
    if (!a || (a && b)) {
      a = q;
      b = null;
      movingAt = null;
    } else if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 1e-9) {
      a = null;
    } else {
      b = q;
      setHow(how);
      return;
    }
    draw();
  }

  function pickSide(q: Vec2): void {
    const L = line();
    if (!L) return;
    const d: Vec2 = [L[1][0] - L[0][0], L[1][1] - L[0][1]];
    const sideOf = (r: Vec2) => d[0] * (r[1] - L[0][1]) - d[1] * (r[0] - L[0][0]);
    const sg = Math.sign(sideOf(q));
    if (!sg) return;
    // A point of paper on that side: the tapped point if it lies on the paper, else near the farthest vertex.
    const onPaper = s.FV.some((F) => pointInPolygon(q, F.map((v) => s.Vf[v])));
    if (onPaper) movingAt = q;
    else {
      let best: Vec2 | null = null;
      let bd = 0;
      for (const v of s.Vf) {
        const sd = sideOf(v) * sg;
        if (sd > bd) {
          bd = sd;
          best = v;
        }
      }
      if (!best) return;
      const c = extent(s);
      const mid: Vec2 = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2];
      movingAt = [best[0] + (mid[0] - best[0]) * 0.08, best[1] + (mid[1] - best[1]) * 0.08];
      if (sideOf(movingAt) * sg <= 0) movingAt = best;
    }
    draw();
  }

  function doFold(kind: 'valley' | 'mountain'): void {
    const L = line();
    if (!L || !movingAt) return;
    const args = { line: { k: 'now' as const, a: L[0], b: L[1] }, moving: { k: 'now' as const, x: movingAt[0], y: movingAt[1] }, layers };
    apply(kind === 'valley' ? valley(args) : mountain(args));
  }

  function apply(op: Op): void {
    let r: { state: FlatState; plan: OpPlan };
    try {
      r = applyOp(s, op, history.length - 1);
    } catch (e) {
      msg.textContent = (e as Error).message;
      msg.className = 'fold-task-msg err';
      return;
    }
    const before = s;
    s = r.state;
    history = [...history, s];
    a = b = movingAt = null;
    animate(before, s, r.plan, history.length - 2);
    draw();
    judge();
  }

  function animate(before: FlatState, after: FlatState, plan: OpPlan, step: number): void {
    cancelAnimationFrame(anim);
    stage.frameOn([before, after]);
    const t0 = performance.now();
    const dur = 1200;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      stage.show(opFrame(before, after, plan, k, step));
      if (k < 1) anim = requestAnimationFrame(tick);
      else stage.show(restFrame(after, step));
    };
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) stage.show(restFrame(after, step));
    else anim = requestAnimationFrame(tick);
  }

  function undo(): void {
    if (history.length < 2) return;
    history = history.slice(0, -1);
    s = history[history.length - 1];
    a = b = movingAt = null;
    stage.show(restFrame(s));
    stage.frameOn([s]);
    draw();
    judge();
  }

  function reset(): void {
    history = [start];
    s = start;
    a = b = movingAt = null;
    if (unfolded) toggleUnfold();
    stage.show(restFrame(s));
    stage.frameOn([s]);
    draw();
    judge();
  }

  function toggleUnfold(): void {
    unfolded = !unfolded;
    unfoldBtn.textContent = t(unfolded ? T.refold : T.unfold);
    unfoldBtn.setAttribute('aria-pressed', String(unfolded));
    if (unfolded) stage.showCreases(s, history.length - 2);
    else stage.show(restFrame(s));
    draw();
  }

  async function judge(): Promise<void> {
    if (!goal) return;
    const eq = await check;
    const now = history.length > 1 && eq(s, goal, p.allow);
    if (now) {
      msg.textContent = t(T.solved);
      msg.className = 'fold-task-msg ok';
      if (!exam) ctx.complete();
    } else if (history.length > 1 && !exam) {
      msg.textContent = t(T.notYet);
      msg.className = 'fold-task-msg';
    }
    if (now !== solved) {
      solved = now;
      if (p.id) ctx.record({ kind: 'x.fold.result', id: p.id, score: now ? 1 : 0, solved: now, folds: history.length - 1 });
    }
  }

  setHow('through');
  draw();
  return {
    dispose() {
      cancelAnimationFrame(anim);
      stage.dispose();
    },
    describe: () => `${msg.textContent ?? ''} ${t(T.folds(history.length - 1))}`,
  };
}

export const widget: WidgetReg = { id: 'fold.task', mount: mountTask };
