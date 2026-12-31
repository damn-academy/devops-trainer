// Independent checks of the exam references, without the fold engine and
// without DOM: the exam test (tests/origami-exams.test.ts) proves with them
// that every crease-pattern task, construction and packing of the exams has a
// working reference solution and that the untouched task does not count. The
// engine's own checks (check/cp.ts, check/construct.ts, fold.design) judge the
// learner; these functions only make sure the exams can be passed.
//
// Crease patterns: a vertex folds flat when its assignment survives the crimp
// reduction (Demaine & O'Rourke, «Geometric Folding Algorithms», §12.2):
// repeatedly take a sector not larger than its neighbours whose two creases
// have opposite assignments, crimp it away (the three sectors become one of
// size a(i−1) − a(i) + a(i+1)), until two creases remain, which must be equal
// sectors with equal assignments. Maekawa and Kawasaki follow from it.

import type { CpDef } from '../../../engine/fold/check/types';
import type { ConstructStep, ConstructTaskDef, Pt } from '../../../engine/fold/check/types';
import type { TreeDef } from './types';

const EPS = 1e-9;
const deg = (r: number) => (r * 180) / Math.PI;

/** Does one vertex fold flat with the given sector angles (degrees, in cyclic order; crease i ends sector i) and assignments? */
export function vertexFolds(sectors: number[], assign: string[]): boolean {
  let s = [...sectors];
  let a = [...assign];
  if (Math.abs(s.reduce((x, y) => x + y, 0) - 360) > 1e-6) return false;
  if (a.some((x) => x !== 'M' && x !== 'V')) return false;
  while (s.length > 2) {
    const n = s.length;
    let done = false;
    for (let i = 0; i < n && !done; i++) {
      const prev = s[(i - 1 + n) % n];
      const next = s[(i + 1) % n];
      // Sector i lies between crease i-1 and crease i (crease i ends sector i).
      const ca = (i - 1 + n) % n;
      const cb = i;
      if (s[i] <= prev + 1e-7 && s[i] <= next + 1e-7 && a[ca] !== a[cb]) {
        // Creases i-1 and i go; sectors i-1, i, i+1 become one, which ends at crease i+1.
        s = rotateSectors(s, i, prev - s[i] + next);
        a = rotateCreases(a, i);
        done = true;
      }
    }
    if (!done) return false;
  }
  return Math.abs(s[0] - s[1]) < 1e-6 && a[0] === a[1];
}

/** Sectors after crimping sector i: sectors i-1, i, i+1 become one; order starts at the merged sector. */
function rotateSectors(s: number[], i: number, merged: number): number[] {
  const n = s.length;
  const out = [merged];
  for (let k = 2; k < n - 1; k++) out.push(s[(i + k) % n]);
  return out;
}

/** Creases after crimping sector i (creases i-1 and i removed); order matches rotateSectors: crease j ends sector j. */
function rotateCreases(a: string[], i: number): string[] {
  const n = a.length;
  const out: string[] = [];
  // The merged sector ends at crease i+1; then creases i+2 … i-2.
  for (let k = 1; k < n - 1; k++) out.push(a[(i + k) % n]);
  return out;
}

const onBorder = (p: Pt) => p[0] < EPS || p[1] < EPS || p[0] > 1 - EPS || p[1] > 1 - EPS;

/** The interior vertices of a pattern with their creases in angular order. */
export function vertexStars(cp: CpDef): { v: number; creases: number[]; angles: number[] }[] {
  const out: { v: number; creases: number[]; angles: number[] }[] = [];
  cp.vertices.forEach((p, v) => {
    if (onBorder(p)) return;
    const inc = cp.creases.map((c, i) => ({ c, i })).filter(({ c }) => c[0] === v || c[1] === v);
    const withAng = inc.map(({ c, i }) => {
      const q = cp.vertices[c[0] === v ? c[1] : c[0]];
      return { i, ang: (deg(Math.atan2(q[1] - p[1], q[0] - p[0])) + 360) % 360 };
    });
    withAng.sort((x, y) => x.ang - y.ang);
    out.push({ v, creases: withAng.map((x) => x.i), angles: withAng.map((x) => x.ang) });
  });
  return out;
}

/** Every interior vertex folds flat under `assign` (one letter per crease). */
export function locallyFlat(cp: CpDef, assign: string[]): boolean {
  return vertexStars(cp).every(({ creases, angles }) => {
    const n = angles.length;
    // Sector k runs from crease k-1 to crease k, so that crease k ends sector k.
    const sectors = angles.map((a, k) => (k === 0 ? a + 360 - angles[n - 1] : a - angles[k - 1]));
    return vertexFolds(sectors, creases.map((c) => assign[c]));
  });
}

/** Creases whose flip makes a locally flat pattern of `assign` (the answers of a «find» task). */
export function repairingFlips(cp: CpDef, assign: string[]): number[] {
  return assign.flatMap((x, i) => {
    const b = [...assign];
    b[i] = x === 'M' ? 'V' : 'M';
    return locallyFlat(cp, b) ? [i] : [];
  });
}

// ── Constructions ────────────────────────────────────────────────────────

/** A line n·x = c with a unit normal n. */
type Line = { n: Pt; c: number };

const lineThrough = (p: Pt, q: Pt): Line => {
  const d: Pt = [q[0] - p[0], q[1] - p[1]];
  const len = Math.hypot(d[0], d[1]);
  const n: Pt = [-d[1] / len, d[0] / len];
  return { n, c: n[0] * p[0] + n[1] * p[1] };
};
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const reflect = (p: Pt, l: Line): Pt => {
  const d = dot(p, l.n) - l.c;
  return [p[0] - 2 * d * l.n[0], p[1] - 2 * d * l.n[1]];
};
const meet = (a: Line, b: Line): Pt | null => {
  const det = a.n[0] * b.n[1] - a.n[1] * b.n[0];
  if (Math.abs(det) < 1e-12) return null;
  return [(a.c * b.n[1] - a.n[1] * b.c) / det, (a.n[0] * b.c - a.c * b.n[0]) / det];
};
/** Direction of a line in [0°, 180°). */
const dir = (l: Line) => (deg(Math.atan2(l.n[0], -l.n[1])) + 360) % 180;
const centreDist = (l: Line) => Math.abs(dot([0.5, 0.5], l.n) - l.c);
const crossesSheet = (l: Line) => {
  const corners: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const s = corners.map((p) => dot(p, l.n) - l.c);
  return Math.min(...s) < -EPS && Math.max(...s) > EPS;
};
const order = (ls: Line[]) => ls.filter(crossesSheet).sort((a, b) => (Math.abs(dir(a) - dir(b)) > 1e-7 ? dir(a) - dir(b) : centreDist(a) - centreDist(b)));

function o3(l1: Line, l2: Line): Line[] {
  const p = meet(l1, l2);
  if (!p) {
    // Parallel: the midline. Make the normals agree first.
    const s = dot(l1.n, l2.n) > 0 ? 1 : -1;
    return [{ n: l1.n, c: (l1.c + s * l2.c) / 2 }];
  }
  const b1: Pt = [l1.n[0] + l2.n[0], l1.n[1] + l2.n[1]];
  const b2: Pt = [l1.n[0] - l2.n[0], l1.n[1] - l2.n[1]];
  return [b1, b2].map((b) => {
    const len = Math.hypot(b[0], b[1]);
    const n: Pt = [b[0] / len, b[1] / len];
    return { n, c: dot(n, p) };
  });
}

/** O6 by scanning the direction of the fold line and solving the offset from the first condition. */
function o6(p1: Pt, l1: Line, p2: Pt, l2: Line): Line[] {
  const f = (phi: number): { r: number; l: Line } | null => {
    const n: Pt = [Math.cos(phi), Math.sin(phi)];
    const mn = dot(l1.n, n);
    if (Math.abs(mn) < 1e-9) return null;
    const c = dot(p1, n) - (dot(l1.n, p1) - l1.c) / (2 * mn);
    const l = { n, c };
    const q = reflect(p2, l);
    return { r: dot(l2.n, q) - l2.c, l };
  };
  const out: Line[] = [];
  const N = 20000;
  let prev = f(0);
  for (let i = 1; i <= N; i++) {
    const phi = (i / N) * Math.PI;
    const cur = f(phi);
    if (prev && cur && Math.sign(prev.r) !== Math.sign(cur.r) && Math.abs(prev.r - cur.r) < 1) {
      let lo = ((i - 1) / N) * Math.PI;
      let hi = phi;
      let flo = prev.r;
      for (let k = 0; k < 80; k++) {
        const mid = (lo + hi) / 2;
        const fm = f(mid);
        if (!fm) break;
        if (Math.sign(fm.r) === Math.sign(flo)) {
          lo = mid;
          flo = fm.r;
        } else hi = mid;
      }
      const sol = f((lo + hi) / 2);
      if (sol && Math.abs(sol.r) < 1e-9) out.push(sol.l);
    }
    prev = cur;
  }
  return out;
}

/**
 * Run a reference construction with the operations the exams use (O1, O3, O4, O6)
 * and the naming rules of module 13; returns the lines made, by name.
 */
export function runConstruction(task: ConstructTaskDef): { lines: Map<string, Line>; points: (name: string) => Pt } {
  const lines = new Map<string, Line>([
    ['bottom', lineThrough([0, 0], [1, 0])],
    ['top', lineThrough([0, 1], [1, 1])],
    ['left', lineThrough([0, 0], [0, 1])],
    ['right', lineThrough([1, 0], [1, 1])],
  ]);
  for (const [k, [a, b]] of Object.entries(task.given?.lines ?? {})) lines.set(k, lineThrough(a, b));
  const named: Record<string, Pt> = { bl: [0, 0], br: [1, 0], tl: [0, 1], tr: [1, 1], ...(task.given?.points ?? {}) };
  const L = (s: string) => {
    const l = lines.get(s);
    if (!l) throw new Error(`no line ${s}`);
    return l;
  };
  const point = (s: string): Pt => {
    const m = /^x\((.+),(.+)\)$/.exec(s);
    if (m) {
      const p = meet(L(m[1]), L(m[2]));
      if (!p) throw new Error(`lines ${s} do not meet`);
      return p;
    }
    const p = named[s];
    if (!p) throw new Error(`no point ${s}`);
    return p;
  };
  task.reference.forEach((st: ConstructStep, i) => {
    let sols: Line[];
    const a = st.args;
    if (st.op === 'O1') sols = [lineThrough(point(a[0]), point(a[1]))];
    else if (st.op === 'O3') sols = o3(L(a[0]), L(a[1]));
    else if (st.op === 'O4') {
      const p = point(a[0]);
      const l = L(a[1]);
      sols = [lineThrough(p, [p[0] + l.n[0], p[1] + l.n[1]])];
    } else if (st.op === 'O6') sols = o6(point(a[0]), L(a[1]), point(a[2]), L(a[3]));
    else throw new Error(`operation ${st.op} is not used by the exams`);
    const chosen = order(sols)[st.pick ?? 0];
    if (!chosen) throw new Error(`step ${i + 1}: no solution ${st.pick ?? 0}`);
    lines.set(st.name ?? `f${i + 1}`, chosen);
    lines.set(`f${i + 1}`, chosen);
  });
  return { lines, points: point };
}

/** Is the goal of a construction present among the lines made (and their intersections)? */
export function goalReached(task: ConstructTaskDef, made: Map<string, Line>): boolean {
  const ls = [...made.values()];
  const g = task.goal;
  const hasPoint = (p: Pt) => ls.some((a, i) => ls.some((b, j) => j > i && (() => { const q = meet(a, b); return !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9; })()));
  if (g.kind === 'point') return hasPoint(g.at);
  if (g.kind === 'points') return g.at.every(hasPoint);
  const t = lineThrough(g.through[0], g.through[1]);
  return ls.some((l) => Math.abs(Math.abs(dot(l.n, t.n)) - 1) < 1e-9 && Math.abs(dot(l.n, g.through[0]) - l.c) < 1e-9);
}

// ── Packings ─────────────────────────────────────────────────────────────

/** Path length between two nodes of a tree. */
export function treeDistance(tree: TreeDef, a: string, b: string): number {
  const adj = new Map<string, [string, number][]>();
  for (const [x, y, w] of tree.edges) {
    (adj.get(x) ?? adj.set(x, []).get(x)!).push([y, w]);
    (adj.get(y) ?? adj.set(y, []).get(y)!).push([x, w]);
  }
  const seen = new Map<string, number>([[a, 0]]);
  const stack = [a];
  while (stack.length) {
    const u = stack.pop()!;
    for (const [v, w] of adj.get(u) ?? []) if (!seen.has(v)) {
      seen.set(v, seen.get(u)! + w);
      stack.push(v);
    }
  }
  const d = seen.get(b);
  if (d === undefined) throw new Error(`${a} and ${b} are not connected`);
  return d;
}

export const leaves = (tree: TreeDef) => tree.nodes.filter((n) => tree.edges.filter(([x, y]) => x === n || y === n).length === 1);

/** A packing is valid when every leaf is on the sheet and every two leaves are at least scale × their tree distance apart. */
export function packingValid(tree: TreeDef, scale: number, at: Record<string, Pt>): boolean {
  const ls = leaves(tree);
  if (ls.some((l) => !at[l])) return false;
  if (ls.some((l) => at[l][0] < -EPS || at[l][1] < -EPS || at[l][0] > 1 + EPS || at[l][1] > 1 + EPS)) return false;
  return ls.every((a, i) => ls.every((b, j) => j <= i || Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]) >= scale * treeDistance(tree, a, b) - 1e-9));
}
