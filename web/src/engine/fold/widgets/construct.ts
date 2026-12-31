// fold.construct (FOLD-ENGINE.md §8.3, request R-P9-2): constructions with
// the Huzita–Justin operations O1–O7.
//
// The learner picks an operation, then the points and lines it needs, only
// among those already on the sheet (corners, edges, given marks, creases and
// their crossings). When the operation has several solutions, the widget
// draws all of them and the learner chooses one. Each fold adds a crease
// labelled with its operation; nothing moves, as when one folds and unfolds.
// The goal counts when it is on the sheet within the tolerance, whatever the
// sequence; the number of folds is compared with the reference.
//
// Props: `{ id?, mode?, task }`, `{ id?, mode?, tasks }`, or the playground
// `{ free: true, ops?, sheet? }` (any operation, no goal). In exam mode the
// goal mark and the explanation are hidden and every fold is recorded.

import { h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { AXIOM_NAMES } from '../axioms';
import { addCrease, AXIOM_ARGS, type Board, goalProgress, goalReached, solutions, startBoard } from '../check/construct';
import type { AxiomOp, ConstructTaskDef } from '../check/types';
import { clipLineToConvex, type Line } from '../geom';
import type { Vec2 } from '../types';
import { ensureCpCss, frameOf, hintBox, hitLine, hitPoint, L as CL, lineEl, type Result, series, svgBoard, toScreen } from './cp-common';

export interface ConstructProps {
  id?: string;
  mode?: 'learn' | 'exam';
  task?: ConstructTaskDef;
  tasks?: ConstructTaskDef[];
  /** The playground: no goal, every operation. */
  free?: boolean;
  ops?: AxiomOp[];
  sheet?: ConstructTaskDef['sheet'];
}

const ALL_OPS: AxiomOp[] = ['O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'O7'];

const L = {
  board: bi('Лист для построений', 'Construction sheet'),
  chooseOp: bi('Выберите операцию, затем точки и линии на листе.', 'Choose an operation, then the points and lines on the sheet.'),
  needPoint: (i: number, n: number) => bi(`Выберите точку (${i} из ${n}).`, `Choose a point (${i} of ${n}).`),
  needLine: (i: number, n: number) => bi(`Выберите линию (${i} из ${n}).`, `Choose a line (${i} of ${n}).`),
  none: bi('У этой операции с выбранными точками и линиями нет решения внутри листа.', 'With the chosen points and lines this operation has no solution inside the sheet.'),
  choose: (n: number) => bi(`Решений несколько (${n}): выберите складку на листе или кнопкой.`, `There are ${n} solutions: choose a crease on the sheet or with a button.`),
  variant: (i: number) => bi(`Вариант ${i}`, `Option ${i}`),
  point: (name: string) => bi(`Точка ${name}`, `Point ${name}`),
  line: (name: string) => bi(`Линия ${name}`, `Line ${name}`),
  reached: (folds: number, ref: number) =>
    folds <= ref
      ? bi(`Построено за ${folds} сгиб(а), как в эталоне или быстрее (${ref}).`, `Built in ${folds} fold(s), as fast as the reference (${ref}) or faster.`)
      : bi(`Построено за ${folds} сгиб(а); в эталоне их ${ref}, попробуйте найти путь короче.`, `Built in ${folds} fold(s); the reference needs ${ref}, try to find a shorter way.`),
  progress: (d: number, n: number) => bi(`Построено точек: ${d} из ${n}.`, `Points built: ${d} of ${n}.`),
  goal: bi('Цель', 'Goal'),
  folds: (n: number) => bi(`Сгибов: ${n}`, `Folds: ${n}`),
  cancel: bi('Отменить выбор', 'Cancel the choice'),
};

const NAMES: Record<string, Bi> = {
  bl: bi('нижний левый угол', 'bottom left corner'),
  br: bi('нижний правый угол', 'bottom right corner'),
  tr: bi('верхний правый угол', 'top right corner'),
  tl: bi('верхний левый угол', 'top left corner'),
  bottom: bi('нижний край', 'bottom edge'),
  top: bi('верхний край', 'top edge'),
  left: bi('левый край', 'left edge'),
  right: bi('правый край', 'right edge'),
};
const nameOf = (n: string) => (NAMES[n] ? t(NAMES[n]) : n);

function mountBoard(el: HTMLElement, task: ConstructTaskDef | null, opts: { ops: AxiomOp[]; sheet?: ConstructTaskDef['sheet'] }, ctx: WidgetCtx, exam: boolean, done: (r: Result) => void): () => void {
  const given = task?.given?.points ?? {};
  const start = startBoard(task ?? { sheet: opts.sheet });
  let history: Board[] = [start];
  const board = () => history[history.length - 1];
  const f = frameOf(start.sheet);
  const svg = svgBoard(f, t(L.board));
  const status = h('p', { class: 'fold-cpw-status', role: 'status', 'aria-live': 'polite' });
  const counter = h('span', { class: 'fold-cpw-count' });
  let op: AxiomOp | null = null;
  let args: { kind: 'point' | 'line'; v: Vec2 | Line; name: string }[] = [];
  let cands: Line[] = [];
  let solved = false;

  const prompt = () => {
    if (!op) return t(L.chooseOp);
    const kinds = AXIOM_ARGS[op];
    const i = args.length;
    return t(kinds[i] === 'point' ? L.needPoint(i + 1, kinds.length) : L.needLine(i + 1, kinds.length));
  };

  const toolbar = h('div', { class: 'fold-cpw-row fold-cpw-tools' });
  const opButtons = opts.ops.map((o) => {
    const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', title: t(AXIOM_NAMES[o]) }, o);
    b.setAttribute('aria-label', `${o}: ${t(AXIOM_NAMES[o])}`);
    b.addEventListener('click', () => {
      op = op === o ? null : o;
      args = [];
      cands = [];
      draw();
    });
    toolbar.append(b);
    return { o, b };
  });
  const candRow = h('div', { class: 'fold-cpw-row' });

  const commit = (l: Line) => {
    if (!op) return;
    const nb = addCrease(board(), l, op, undefined, given);
    history = [...history, nb];
    args = [];
    cands = [];
    op = null;
    evaluate();
    draw();
  };

  const evaluate = () => {
    const b = board();
    if (!task) return;
    const ok = goalReached(b, task.goal);
    const ref = task.reference.length;
    done({ solved: ok, score: ok ? 1 : task.goal.kind === 'points' ? goalProgress(b, task.goal).done / task.goal.at.length : 0, folds: b.folds });
    if (exam) {
      status.textContent = t(CL.examSaved);
      return;
    }
    if (ok && !solved) {
      solved = true;
      status.textContent = t(L.reached(b.folds, ref));
      status.className = 'fold-cpw-status ok';
      status.after(h('p', { class: 'fold-cpw-prompt' }, t(task.explain)));
    } else if (!ok && task.goal.kind === 'points') {
      const g = goalProgress(b, task.goal);
      status.textContent = t(L.progress(g.done, g.total));
      status.className = 'fold-cpw-status';
    }
  };

  const take = (kind: 'point' | 'line', v: Vec2 | Line, name: string) => {
    if (!op || cands.length) return;
    const need = AXIOM_ARGS[op][args.length];
    if (need !== kind) return;
    args = [...args, { kind, v, name }];
    if (args.length === AXIOM_ARGS[op].length) {
      const sols = solutions(board(), op, args.map((a) => a.v));
      if (!sols.length) {
        status.textContent = t(L.none);
        status.className = 'fold-cpw-status bad';
        args = [];
      } else if (sols.length === 1) return commit(sols[0]);
      else {
        cands = sols;
        status.textContent = t(L.choose(sols.length));
        status.className = 'fold-cpw-status';
      }
    }
    draw();
  };

  const draw = () => {
    const b = board();
    svg.replaceChildren();
    svg.append(s('polygon', { points: b.sheet.map((p) => toScreen(f, p).join(',')).join(' '), class: 'fold-cpw-sheet' }));
    for (const l of b.lines) {
      if (l.kind === 'edge') continue;
      svg.append(lineEl(f, l.seg[0], l.seg[1], `fold-cpw-line ${l.kind}`));
      if (l.kind === 'crease' && l.op) {
        const m: Vec2 = [(l.seg[0][0] + l.seg[1][0]) / 2, (l.seg[0][1] + l.seg[1][1]) / 2];
        const [x, y] = toScreen(f, m);
        svg.append(s('text', { x: x + 4, y: y - 4, class: 'fold-cpw-label' }, l.op));
      }
    }
    // The goal mark (not in exams).
    if (task && !exam) {
      const g = task.goal;
      if (g.kind === 'point' || g.kind === 'points')
        for (const p of g.kind === 'point' ? [g.at] : g.at) {
          const [cx, cy] = toScreen(f, p as Vec2);
          svg.append(s('circle', { cx, cy, r: 10, class: 'fold-cpw-goal' }, s('title', {}, t(g.label))));
        }
      else {
        const seg = clipLineToConvex({ p: g.through[0] as Vec2, d: unit([g.through[1][0] - g.through[0][0], g.through[1][1] - g.through[0][1]]) }, b.sheet);
        if (seg) svg.append(lineEl(f, seg[0], seg[1], 'fold-cpw-goal'));
      }
    }
    cands.forEach((l, i) => {
      const seg = clipLineToConvex(l, b.sheet);
      if (!seg) return;
      svg.append(lineEl(f, seg[0], seg[1], 'fold-cpw-line cand'));
      svg.append(hitLine(f, seg[0], seg[1], t(L.variant(i + 1)), () => commit(l)));
      const [x, y] = toScreen(f, [(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2]);
      svg.append(s('text', { x: x + 4, y: y + 14, class: 'fold-cpw-label' }, String(i + 1)));
    });
    const picked = new Set(args.map((a) => a.name));
    const wantLine = !!op && !cands.length && AXIOM_ARGS[op][args.length] === 'line';
    const wantPoint = !!op && !cands.length && AXIOM_ARGS[op][args.length] === 'point';
    for (const l of b.lines) {
      if (!wantLine && !picked.has(l.name)) continue;
      const hl = hitLine(f, l.seg[0], l.seg[1], t(L.line(nameOf(l.name))), () => take('line', l.line, l.name));
      if (picked.has(l.name)) hl.classList.add('sel');
      svg.append(hl);
    }
    for (const p of b.points) {
      const pt = hitPoint(f, p.at, t(L.point(nameOf(p.name))), `fold-cpw-pt${p.kind === 'given' ? ' given' : ''}`, () => take('point', p.at, p.name), p.kind === 'crossing' ? 5 : 6);
      if (picked.has(p.name)) pt.classList.add('sel');
      if (!wantPoint) pt.setAttribute('tabindex', '-1');
      svg.append(pt);
      if (p.kind === 'given') {
        const [x, y] = toScreen(f, p.at);
        svg.append(s('text', { x: x + 8, y: y - 8, class: 'fold-cpw-label' }, p.name));
      }
    }
    opButtons.forEach(({ o, b: btn }) => btn.setAttribute('aria-pressed', String(o === op)));
    candRow.replaceChildren(
      ...cands.map((l, i) => {
        const btn = h('button', { type: 'button', class: 'btn' }, t(L.variant(i + 1)));
        btn.addEventListener('click', () => commit(l));
        return btn;
      }),
    );
    if (op && (args.length || cands.length)) {
      const cancel = h('button', { type: 'button', class: 'btn' }, t(L.cancel));
      cancel.addEventListener('click', () => {
        args = [];
        cands = [];
        draw();
      });
      candRow.append(cancel);
    }
    counter.textContent = t(L.folds(b.folds));
    if (!cands.length && !status.classList.contains('ok') && !status.classList.contains('bad')) status.textContent = prompt();
    if (status.classList.contains('bad') && op) status.className = 'fold-cpw-status';
  };

  const undoBtn = h('button', { type: 'button', class: 'btn' }, t(CL.undo));
  undoBtn.addEventListener('click', () => {
    if (history.length > 1) history = history.slice(0, -1);
    args = [];
    cands = [];
    op = null;
    status.className = 'fold-cpw-status';
    evaluate();
    draw();
  });
  const resetBtn = h('button', { type: 'button', class: 'btn' }, t(CL.reset));
  resetBtn.addEventListener('click', () => {
    history = [start];
    args = [];
    cands = [];
    op = null;
    status.className = 'fold-cpw-status';
    evaluate();
    draw();
  });

  if (task) el.append(h('h3', {}, t(task.title)), h('p', { class: 'fold-cpw-prompt' }, t(task.prompt)));
  const hints = task ? hintBox(task.hints, ctx, exam) : null;
  el.append(toolbar, h('div', { class: 'fold-cpw-board' }, svg), candRow, status, h('div', { class: 'fold-cpw-row' }, undoBtn, resetBtn, counter));
  if (hints) el.append(hints);
  draw();
  return () => undefined;
}

const unit = (v: Vec2): Vec2 => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

export const widget: WidgetReg = {
  id: 'fold.construct',
  mount(el, props, ctx): Mounted {
    ensureCpCss();
    const p = (props ?? {}) as ConstructProps;
    const exam = p.mode === 'exam' || !!ctx.exam;
    const root = h('section', { class: 'fold-cpw' });
    el.append(root);
    if (p.free || (!p.task && !p.tasks?.length)) {
      const stop = mountBoard(root, null, { ops: p.ops ?? ALL_OPS, sheet: p.sheet }, ctx, false, () => undefined);
      return {
        dispose: () => {
          stop();
          root.remove();
        },
        describe: () => t(bi('Свободные построения на листе.', 'Free constructions on the sheet.')),
      };
    }
    const tasks = p.tasks ?? [p.task!];
    const run = series(root, tasks, { id: p.id, exam, ctx, showProgress: true }, (box, task, done) => mountBoard(box, task, { ops: task.ops ?? p.ops ?? ALL_OPS }, ctx, exam, done));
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
