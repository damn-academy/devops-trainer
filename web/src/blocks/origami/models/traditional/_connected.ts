// Helpers of the connected cranes of the 1797 book. Not a model file: it
// exports no ModelDef. Every crane of a connected model is the crane of
// crane.ts folded on one square of the sheet. A square is given by an affine
// map from the unit square to paper coordinates (a scale, a quarter turn or
// a mirror, and a shift); the crease patterns of CRANE_STAGES are carried
// through that map and collapsed together, so the cranes that stay joined
// by an uncut bridge of paper fold at the same time, as they do in the hand.

import type { CollapseCP, Op, Vec2 } from '../../../../engine/fold/types';
import { collapse, foldUnfold } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { CRANE_STAGES } from './_crane-stages';

/** A square of the sheet: the paper point of the unit point (u, v). */
export type SquareMap = (u: number, v: number) => Vec2;

/** The square with its corner (0, 0) of the unit square at `o`, side `k`, turned by `turns` quarter turns counter-clockwise, mirrored left to right first when `mirror`. */
export function square(o: Vec2, k: number, turns = 0, mirror = false): SquareMap {
  return (u, v) => {
    let x = mirror ? 1 - u : u;
    let y = v;
    for (let t = 0; t < ((turns % 4) + 4) % 4; t++) [x, y] = [1 - y, x];
    return [o[0] + k * x, o[1] + k * y];
  };
}

/** A slit of the sheet, from one paper point to another (as given to cut). */
export type Slit = [Vec2, Vec2];

/** Half the width of the strip a slit cuts away (the engine's kerf is a thousandth of the sheet). */
const H = 0.0005;

/** An end of a crease that falls inside the strip a slit cut away moves back along the crease to the edge of the strip (of every strip it lies in). */
function clip(p: Vec2, q: Vec2, slits: Slit[]): Vec2 {
  let r = p;
  for (let i = 0; i < 4; i++) {
    const next = clipOnce(r, q, slits);
    if (next === r) return r;
    r = next;
  }
  return r;
}

function clipOnce(p: Vec2, q: Vec2, slits: Slit[]): Vec2 {
  for (const [a, b] of slits) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n = [-d[1], d[0]];
    const off = (x: Vec2) => (x[0] - a[0]) * n[0] + (x[1] - a[1]) * n[1];
    const t = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1];
    const dp = off(p);
    const dq = off(q);
    if (Math.abs(dp) >= H - 1e-12 || t <= 1e-9 || t >= len - 1e-9) continue;
    if (Math.abs(dq - dp) < 1e-12) {
      // A crease along the slit leaves the strip through the end of the cut.
      const tq = (q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1];
      if (tq <= len) continue;
      return [a[0] + d[0] * len + n[0] * dp, a[1] + d[1] * len + n[1] * dp];
    }
    const lam = ((dq > 0 ? H : -H) - dp) / (dq - dp);
    return [p[0] + (q[0] - p[0]) * lam, p[1] + (q[1] - p[1]) * lam];
  }
  return p;
}

/** The crane's crease pattern of stage `n` (index into CRANE_STAGES) on every square: the new and re-assigned segments of that stage. */
/** A square of a connected model: its map, and whether its crane is folded from the other side of the paper (mountains and valleys swapped). */
export type CraneSquare = SquareMap | { map: SquareMap; flip: true };

const swap = { M: 'V', V: 'M', F: 'F' } as const;

/** The crane's crease pattern of stage `n` (index into CRANE_STAGES) on every square: the new and re-assigned segments of that stage, plus `extra` creases. */
export function stageCp(n: number, squares: CraneSquare[], slits: Slit[] = [], extra: CollapseCP['creases'] = []): CollapseCP {
  const creases: CollapseCP['creases'] = [];
  for (const sq of squares) {
    const m = typeof sq === 'function' ? sq : sq.map;
    const flip = typeof sq !== 'function';
    for (const [ax, ay, bx, by, as] of CRANE_STAGES[n]) {
      const a = m(ax, ay);
      const b = m(bx, by);
      creases.push({ a: clip(a, b, slits), b: clip(b, a, slits), assign: flip ? swap[as] : as });
    }
  }
  return { creases: [...creases, ...extra] };
}

/**
 * The stage-`n` creases of a square on a flap of paper folded onto it: the
 * part of the square inside `box` (paper coordinates, [min, max]) is carried
 * across the fold line (`axis` 'y' or 'x' = `at`), where the flap lies, and its
 * mountains and valleys swap, since the flap shows its other side. Creases
 * along the fold line or along the flap's cut edge are left out.
 */
export function onFlap(n: number, sq: SquareMap, box: [Vec2, Vec2], axis: 'x' | 'y', at: number, slits: Slit[] = []): CollapseCP['creases'] {
  const out: CollapseCP['creases'] = [];
  const [lo, hi] = box;
  const ref = (p: Vec2): Vec2 => (axis === 'y' ? [p[0], 2 * at - p[1]] : [2 * at - p[0], p[1]]);
  const onBorder = (p: Vec2, q: Vec2) => [0, 1].some((k) => [lo[k], hi[k]].some((c) => Math.abs(p[k] - c) < 1e-9 && Math.abs(q[k] - c) < 1e-9));
  for (const [ax, ay, bx, by, as] of CRANE_STAGES[n]) {
    const a = sq(ax, ay);
    const b = sq(bx, by);
    // Liang–Barsky clip of the segment to the box.
    let t0 = 0;
    let t1 = 1;
    const d = [b[0] - a[0], b[1] - a[1]];
    let ok = true;
    for (let k = 0; k < 2 && ok; k++) {
      for (const [pp, qq] of [[-d[k], a[k] - lo[k]], [d[k], hi[k] - a[k]]] as [number, number][]) {
        if (Math.abs(pp) < 1e-15) { if (qq < -1e-12) ok = false; continue; }
        const r = qq / pp;
        if (pp < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
      }
    }
    if (!ok || t1 - t0 < 1e-9) continue;
    const p: Vec2 = [a[0] + d[0] * t0, a[1] + d[1] * t0];
    const q: Vec2 = [a[0] + d[0] * t1, a[1] + d[1] * t1];
    if (onBorder(p, q)) continue;
    const P2 = ref(p);
    const Q2 = ref(q);
    out.push({ a: clip(P2, Q2, slits), b: clip(Q2, P2, slits), assign: swap[as] });
  }
  return out;
}

/** Collapse every square to the crane's stage `n`, holding the paper at `fixed`. */
export const collapseStage = (n: number, squares: CraneSquare[], fixed: Vec2, slits: Slit[] = [], extra: CollapseCP['creases'] = []): Op =>
  collapse({ cp: stageCp(n, squares, slits, extra), fixed: P.paper(fixed[0], fixed[1]) });

/** Fold and unfold one square along the segment from unit point a to b, moving the unit point `mv`; the ends stop the fraction `e` of the segment short of the edge. */
export function precrease(m: SquareMap, a: Vec2, b: Vec2, mv: Vec2, e = 0.004): Op {
  // The ends stop just short of the edge, so that an end on a slit still lies on the paper.
  const A = m(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e);
  const B = m(b[0] + (a[0] - b[0]) * e, b[1] + (a[1] - b[1]) * e);
  const M = m(mv[0], mv[1]);
  return foldUnfold({ line: L.through(P.paper(A[0], A[1]), P.paper(B[0], B[1])), from: P.paper(A[0], A[1]), to: P.paper(B[0], B[1]), moving: P.paper(M[0], M[1]) });
}

/** The two middle lines of a square (valley from the side up); the unit points name the halves that move. */
export const middles = (m: SquareMap, mvH: Vec2 = [0.5, 0.1], mvV: Vec2 = [0.1, 0.5], e?: number): Op[] => [precrease(m, [0, 0.5], [1, 0.5], mvH, e), precrease(m, [0.5, 0], [0.5, 1], mvV, e)];
/** The two diagonals of a square; the unit points name the halves that move. */
export const diagonals = (m: SquareMap, mv1: Vec2 = [0.1, 0.6], mv2: Vec2 = [0.1, 0.1], e?: number): Op[] => [precrease(m, [0, 0], [1, 1], mv1, e), precrease(m, [0, 1], [1, 0], mv2, e)];
