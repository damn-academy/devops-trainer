// Constructions with the Huzita–Justin operations (FOLD-ENGINE.md §8.3).
//
// A construction lives on a flat sheet: every operation adds a crease line,
// nothing moves. The board knows its points (corners, given marks, every
// intersection of two lines inside the sheet) and its lines (edges, given
// lines, creases). `runConstruct` replays a list of steps written with names
// (see check/types.ts for the naming) and says whether the goal is there.
// The widget fold.construct uses the same board, so lessons and tests agree.

import { axiom1, axiom2, axiom3, axiom4, axiom5, axiom6, axiom7 } from '../axioms';
import { clipLineToConvex, dist, intersectLines, type Line, lineAngle, lineThrough, side } from '../geom';
import type { Vec2 } from '../types';
import type { AxiomOp, ConstructGoal, ConstructStep, ConstructTaskDef, Pt } from './types';

/** Presence tolerance of a goal (§8.3 says 1e-9; floating point through O6 needs a little more). */
export const GOAL_EPS = 1e-7;

/** Argument kinds of each operation, in the order of §4.2. */
export const AXIOM_ARGS: Record<AxiomOp, ('point' | 'line')[]> = {
  O1: ['point', 'point'],
  O2: ['point', 'point'],
  O3: ['line', 'line'],
  O4: ['point', 'line'],
  O5: ['point', 'line', 'point'],
  O6: ['point', 'line', 'point', 'line'],
  O7: ['point', 'line', 'line'],
};

export interface BoardLine {
  name: string;
  line: Line;
  /** The part inside the sheet. */
  seg: [Vec2, Vec2];
  kind: 'edge' | 'given' | 'crease';
  /** For creases: the operation that made it. */
  op?: AxiomOp;
}

export interface BoardPoint {
  name: string;
  at: Vec2;
  kind: 'corner' | 'given' | 'crossing';
}

export interface Board {
  sheet: Vec2[];
  lines: BoardLine[];
  points: BoardPoint[];
  /** Number of creases made. */
  folds: number;
}

/** The sheet of a task: the unit square or a rectangle width × 1. */
export function taskSheet(task: Pick<ConstructTaskDef, 'sheet'>): Vec2[] {
  const w = task.sheet && task.sheet.kind === 'rect' ? task.sheet.width : 1;
  return [
    [0, 0],
    [w, 0],
    [w, 1],
    [0, 1],
  ];
}

const EDGE_NAMES = ['bottom', 'right', 'top', 'left'];
const CORNER_NAMES = ['bl', 'br', 'tr', 'tl'];

/** The starting board of a task. */
export function startBoard(task: Pick<ConstructTaskDef, 'sheet' | 'given'>): Board {
  const sheet = taskSheet(task);
  const lines: BoardLine[] = sheet.map((p, i) => {
    const q = sheet[(i + 1) % 4];
    return { name: EDGE_NAMES[i], line: lineThrough(p, q), seg: [p, q], kind: 'edge' };
  });
  for (const [name, [a, b]] of Object.entries(task.given?.lines ?? {})) {
    const line = lineThrough(a, b);
    lines.push({ name, line, seg: clipLineToConvex(line, sheet) ?? [a, b], kind: 'given' });
  }
  const board: Board = { sheet, lines, points: [], folds: 0 };
  board.points = pointsOf(board, task.given?.points ?? {});
  return board;
}

function pointsOf(b: Board, given: Record<string, Pt>): BoardPoint[] {
  const pts: BoardPoint[] = b.sheet.map((p, i) => ({ name: CORNER_NAMES[i], at: p, kind: 'corner' }));
  for (const [name, at] of Object.entries(given)) pts.push({ name, at, kind: 'given' });
  const has = (q: Vec2) => pts.some((p) => dist(p.at, q) < 1e-9);
  for (let i = 0; i < b.lines.length; i++)
    for (let j = i + 1; j < b.lines.length; j++) {
      const x = intersectLines(b.lines[i].line, b.lines[j].line);
      if (!x || !insideOrOn(b.sheet, x) || has(x)) continue;
      pts.push({ name: `x(${b.lines[i].name},${b.lines[j].name})`, at: x, kind: 'crossing' });
    }
  return pts;
}

function insideOrOn(sheet: Vec2[], q: Vec2): boolean {
  const xs = sheet.map((p) => p[0]);
  const ys = sheet.map((p) => p[1]);
  return q[0] >= Math.min(...xs) - 1e-9 && q[0] <= Math.max(...xs) + 1e-9 && q[1] >= Math.min(...ys) - 1e-9 && q[1] <= Math.max(...ys) + 1e-9;
}

/** Find a point by name: a corner, a given point, a crossing 'x(a,b)' in either order, or any crossing at the same place. */
export function findPoint(b: Board, name: string): Vec2 | undefined {
  const hit = b.points.find((p) => p.name === name);
  if (hit) return hit.at;
  const m = /^x\((.+),(.+)\)$/.exec(name);
  if (m) {
    const l1 = findLine(b, m[1]);
    const l2 = findLine(b, m[2]);
    if (l1 && l2) {
      const x = intersectLines(l1.line, l2.line);
      if (x && insideOrOn(b.sheet, x)) return x;
    }
  }
  return undefined;
}

export function findLine(b: Board, name: string): BoardLine | undefined {
  return b.lines.find((l) => l.name === name);
}

/** The solutions of an operation on the board, in `pick` order: crossing the sheet's inside, by direction in [0°, 180°), then by distance from the centre. */
export function solutions(b: Board, op: AxiomOp, args: (Vec2 | Line)[]): Line[] {
  const P = (i: number) => args[i] as Vec2;
  const Lr = (i: number) => args[i] as Line;
  let ls: Line[];
  switch (op) {
    case 'O1':
      ls = axiom1(P(0), P(1));
      break;
    case 'O2':
      ls = axiom2(P(0), P(1));
      break;
    case 'O3':
      ls = axiom3(Lr(0), Lr(1));
      break;
    case 'O4':
      ls = axiom4(P(0), Lr(1));
      break;
    case 'O5':
      ls = axiom5(P(0), Lr(1), P(2));
      break;
    case 'O6':
      ls = axiom6(P(0), Lr(1), P(2), Lr(3));
      break;
    case 'O7':
      ls = axiom7(P(0), Lr(1), Lr(2));
      break;
  }
  const c = centre(b.sheet);
  const inside = ls.filter((l) => {
    const seg = clipLineToConvex(l, b.sheet);
    return !!seg && dist(seg[0], seg[1]) > 1e-9;
  });
  return inside.sort((x, y) => lineAngle(x) - lineAngle(y) || Math.abs(side(x, c)) - Math.abs(side(y, c)));
}

const centre = (sheet: Vec2[]): Vec2 => [sheet.reduce((s, p) => s + p[0], 0) / sheet.length, sheet.reduce((s, p) => s + p[1], 0) / sheet.length];

/** Adds a crease to the board (a new board; an already present line is not added twice). */
export function addCrease(b: Board, line: Line, op: AxiomOp, name?: string, given: Record<string, Pt> = {}): Board {
  const seg = clipLineToConvex(line, b.sheet);
  if (!seg) return b;
  const folds = b.folds + 1;
  if (b.lines.some((l) => sameLine(l.line, line))) return { ...b, folds };
  const lines = [...b.lines, { name: name ?? `f${folds}`, line, seg, kind: 'crease' as const, op }];
  const nb: Board = { ...b, lines, folds };
  nb.points = pointsOf(nb, given);
  return nb;
}

const sameLine = (a: Line, b: Line): boolean => Math.abs(a.d[0] * b.d[1] - a.d[1] * b.d[0]) < 1e-9 && Math.abs(side(a, b.p)) < 1e-9;

export interface ConstructResult {
  board: Board;
  /** Lines the steps made, in order. */
  lines: BoardLine[];
  reached: boolean;
  folds: number;
  /** The first step that could not be applied, with the reason. */
  error?: { step: number; reason: string };
}

/** Replays named steps on the task's board and checks the goal. */
export function runConstruct(task: ConstructTaskDef, steps: ConstructStep[] = task.reference): ConstructResult {
  const given = task.given?.points ?? {};
  let b = startBoard(task);
  const made: BoardLine[] = [];
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const kinds = AXIOM_ARGS[st.op];
    if (st.args.length !== kinds.length) return { board: b, lines: made, reached: goalReached(b, task.goal), folds: b.folds, error: { step: i, reason: `${st.op} takes ${kinds.length} arguments, ${st.args.length} given` } };
    const args: (Vec2 | Line)[] = [];
    for (let k = 0; k < kinds.length; k++) {
      const a = kinds[k] === 'point' ? findPoint(b, st.args[k]) : findLine(b, st.args[k])?.line;
      if (!a) return { board: b, lines: made, reached: goalReached(b, task.goal), folds: b.folds, error: { step: i, reason: `no ${kinds[k]} named '${st.args[k]}'` } };
      args.push(a);
    }
    const sol = solutions(b, st.op, args);
    const l = sol[st.pick ?? 0];
    if (!l) return { board: b, lines: made, reached: goalReached(b, task.goal), folds: b.folds, error: { step: i, reason: `${st.op} has ${sol.length} solutions inside the sheet, pick ${st.pick ?? 0} asked` } };
    b = addCrease(b, l, st.op, st.name ?? `f${i + 1}`, given);
    made.push(b.lines[b.lines.length - 1]);
  }
  return { board: b, lines: made, reached: goalReached(b, task.goal), folds: b.folds };
}

/** Is the goal on the board: a point among the board's points, a line among its lines? */
export function goalReached(b: Board, goal: ConstructGoal): boolean {
  const hasPoint = (q: Pt) => b.points.some((p) => dist(p.at, q) < GOAL_EPS);
  switch (goal.kind) {
    case 'point':
      return hasPoint(goal.at);
    case 'points':
      return goal.at.every(hasPoint);
    case 'line': {
      const [p, q] = goal.through;
      return b.lines.some((l) => Math.abs(side(l.line, p)) < GOAL_EPS && Math.abs(side(l.line, q)) < GOAL_EPS);
    }
  }
}

/** Which goal points are already present (for the progress of a 'points' goal). */
export function goalProgress(b: Board, goal: ConstructGoal): { done: number; total: number } {
  if (goal.kind === 'points') return { done: goal.at.filter((q) => b.points.some((p) => dist(p.at, q) < GOAL_EPS)).length, total: goal.at.length };
  return { done: goalReached(b, goal) ? 1 : 0, total: 1 };
}
