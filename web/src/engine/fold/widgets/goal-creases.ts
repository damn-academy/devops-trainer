// Crease goals of fold.task (FOLD-ENGINE.md §8.1, request P1-4): the task is
// solved when the paper carries the named creases, folded or opened out. A
// precreased and unfolded sheet lies like a plain sheet, so state equality
// cannot see such a goal; this check reads the creases themselves, as paper
// segments with their assignment (a precrease keeps the one it was made with).
//
// A goal is written as '<kind>:<line>': kind is 'valley', 'mountain' or 'any';
// line is 'diag-a' (lower left to upper right), 'diag-b' (lower right to upper
// left), 'mid-h' (the horizontal middle line) or 'mid-v' (the vertical one),
// on the bounding box of the sheet. Valley and mountain are seen from the
// side that faced up at the start.

import type { FlatState, Mark, Vec2 } from '../types';

export type CreaseGoal = string;

export interface CreaseGoalOptions {
  /** 'any-diagonal': a diagonal goal is met by either diagonal. */
  accept?: string;
  /** Also accept every assignment reversed (the learner turned the sheet over first). */
  flip?: boolean;
}

const UNIT: Record<string, [Vec2, Vec2]> = {
  'diag-a': [[0, 0], [1, 1]],
  'diag-b': [[1, 0], [0, 1]],
  'mid-h': [[0, 0.5], [1, 0.5]],
  'mid-v': [[0.5, 0], [0.5, 1]],
};

interface Parsed {
  kind: 'valley' | 'mountain' | 'any';
  line: string;
}

export function parseCreaseGoal(g: CreaseGoal): Parsed {
  const [kind, line] = g.includes(':') ? (g.split(':') as [string, string]) : ['any', g];
  if (kind !== 'valley' && kind !== 'mountain' && kind !== 'any') throw new Error(`unknown crease kind in goal "${g}"`);
  if (!UNIT[line]) throw new Error(`unknown crease line in goal "${g}"`);
  return { kind, line };
}

function box(sheet: Vec2[]): [Vec2, Vec2] {
  const xs = sheet.map((p) => p[0]);
  const ys = sheet.map((p) => p[1]);
  return [
    [Math.min(...xs), Math.min(...ys)],
    [Math.max(...xs), Math.max(...ys)],
  ];
}

/** The segment of a named line on a sheet, in paper coordinates. */
export function goalSegment(sheet: Vec2[], line: string): [Vec2, Vec2] {
  const [[x0, y0], [x1, y1]] = box(sheet);
  const [a, b] = UNIT[line];
  const at = (p: Vec2): Vec2 => [x0 + p[0] * (x1 - x0), y0 + p[1] * (y1 - y0)];
  return [at(a), at(b)];
}

const onSegment = (p: Vec2, a: Vec2, b: Vec2, tol: number): boolean => {
  const d: Vec2 = [b[0] - a[0], b[1] - a[1]];
  const L2 = d[0] * d[0] + d[1] * d[1];
  if (L2 < 1e-18) return false;
  const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2;
  if (t < -1e-9 || t > 1 + 1e-9) return false;
  return Math.hypot(a[0] + t * d[0] - p[0], a[1] + t * d[1] - p[1]) < tol;
};

/** The assignment a crease carries now or carried when it was made ('M', 'V'), or null for an unassigned one. */
function assignOf(as: string, pre?: 'M' | 'V'): 'M' | 'V' | 'U' | null {
  if (as === 'M' || as === 'V') return as;
  if (as === 'F') return pre ?? 'U';
  if (as === 'U') return 'U';
  return null;
}

/** Whether every sampled point of the line lies on a crease of the right kind. */
function lineCreased(s: FlatState, seg: [Vec2, Vec2], kind: Parsed['kind'], flip: boolean): boolean {
  const want = kind === 'any' ? null : (kind === 'valley') !== flip ? 'V' : 'M';
  const len = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]);
  const tol = 1e-4 * Math.max(1, len);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const p: Vec2 = [seg[0][0] + t * (seg[1][0] - seg[0][0]), seg[0][1] + t * (seg[1][1] - seg[0][1])];
    const hit = s.creases.some((c) => {
      const as = assignOf(c.as, c.pre);
      if (!as) return false;
      if (want && as !== 'U' && as !== want) return false;
      return onSegment(p, c.a, c.b, tol);
    });
    if (!hit) return false;
  }
  return true;
}

/** Whether the state carries every crease the goal names. */
export function creasesMet(s: FlatState, goals: CreaseGoal[], o: CreaseGoalOptions = {}): boolean {
  const parsed = goals.map(parseCreaseGoal);
  const anyDiag = o.accept === 'any-diagonal';
  const tryFlip = (flip: boolean) =>
    parsed.every((g) => {
      const lines = anyDiag && g.line.startsWith('diag-') ? ['diag-a', 'diag-b'] : [g.line];
      return lines.some((l) => lineCreased(s, goalSegment(s.sheet, l), g.kind, flip));
    });
  return tryFlip(false) || (!!o.flip && tryFlip(true));
}

/** Marks that draw the goal's creases on the open sheet. */
export function goalMarks(sheet: Vec2[], goals: CreaseGoal[]): Mark[] {
  return goals.map((g) => {
    const { kind, line } = parseCreaseGoal(g);
    const [a, b] = goalSegment(sheet, line);
    return { symbol: kind === 'mountain' ? 'mountain-line' : 'valley-line', a, b } as Mark;
  });
}
