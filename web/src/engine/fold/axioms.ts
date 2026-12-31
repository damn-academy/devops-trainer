// The Huzita–Justin operations O1–O7 (contract §4.2). The constructors build
// LineRef data; `solveAxiom` computes every solution in the current state,
// ordered by line angle counter-clockwise from +x, and `pick` chooses one.

import { add, dot, EPS, intersectLines, type Line, lineAngle, lineThrough, mid, mul, perp, reflect, side, sub, unit } from './geom';
import type { LineRef, PointRef, Vec2 } from './types';

export const O1 = (p: PointRef, q: PointRef): LineRef => ({ k: 'O1', p, q });
export const O2 = (p: PointRef, q: PointRef): LineRef => ({ k: 'O2', p, q });
export const O3 = (l1: LineRef, l2: LineRef, pick?: number): LineRef => ({ k: 'O3', l1, l2, pick });
export const O4 = (p: PointRef, l: LineRef): LineRef => ({ k: 'O4', p, l });
export const O5 = (p: PointRef, l: LineRef, q: PointRef, pick?: number): LineRef => ({ k: 'O5', p, l, q, pick });
export const O6 = (p1: PointRef, l1: LineRef, p2: PointRef, l2: LineRef, pick?: number): LineRef => ({ k: 'O6', p1, l1, p2, l2, pick });
export const O7 = (p: PointRef, l1: LineRef, l2: LineRef): LineRef => ({ k: 'O7', p, l1, l2 });

const byAngle = (ls: Line[]): Line[] => {
  const out: Line[] = [];
  for (const l of ls.sort((a, b) => lineAngle(a) - lineAngle(b))) {
    if (!out.some((m) => Math.abs(lineAngle(m) - lineAngle(l)) < 1e-9 && Math.abs(side(m, l.p)) < 1e-9)) out.push(l);
  }
  return out;
};

export function axiom1(p: Vec2, q: Vec2): Line[] {
  return Math.hypot(q[0] - p[0], q[1] - p[1]) < EPS ? [] : [lineThrough(p, q)];
}

export function axiom2(p: Vec2, q: Vec2): Line[] {
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < EPS) return [];
  return [{ p: mid(p, q), d: perp(unit(sub(q, p))) }];
}

export function axiom3(a: Line, b: Line): Line[] {
  // Lines within 1e-6 rad of parallel (folded edges carry rounding) are treated as parallel.
  const x = Math.abs(a.d[0] * b.d[1] - a.d[1] * b.d[0]) < 1e-6 ? null : intersectLines(a, b);
  if (!x) {
    // Parallel lines: the midline.
    const m: Vec2 = mul(add(a.p, add(b.p, mul(a.d, dot(sub(a.p, b.p), a.d)))), 0.5);
    return Math.abs(side(a, b.p)) < EPS ? [] : [{ p: m, d: a.d }];
  }
  const d1 = unit(add(a.d, b.d));
  const d2 = unit(sub(a.d, b.d));
  return byAngle([
    { p: x, d: d1 },
    { p: x, d: d2 },
  ]);
}

export function axiom4(p: Vec2, l: Line): Line[] {
  return [{ p, d: perp(l.d) }];
}

export function axiom5(p: Vec2, l: Line, q: Vec2): Line[] {
  // Circle around q through p meets l at p'; the fold is the bisector of p p' (it passes through q).
  const r = Math.hypot(p[0] - q[0], p[1] - q[1]);
  const foot = add(l.p, mul(l.d, dot(sub(q, l.p), l.d)));
  const h = Math.hypot(foot[0] - q[0], foot[1] - q[1]);
  if (h > r + EPS) return [];
  const s = Math.sqrt(Math.max(0, r * r - h * h));
  const out: Line[] = [];
  for (const sg of s < EPS ? [0] : [-1, 1]) {
    const pp = add(foot, mul(l.d, sg * s));
    if (Math.hypot(pp[0] - p[0], pp[1] - p[1]) < EPS) continue;
    out.push(...axiom2(p, pp));
  }
  return byAngle(out);
}

export function axiom6(p1: Vec2, l1: Line, p2: Vec2, l2: Line): Line[] {
  // p1' = l1.p + t l1.d; the fold is the bisector of p1 p1'; it must reflect p2 onto l2.
  const f = (t: number): number => {
    const pp = add(l1.p, mul(l1.d, t));
    const ls = axiom2(p1, pp);
    if (!ls.length) return NaN;
    return side(l2, reflect(ls[0], p2));
  };
  const roots: number[] = [];
  const N = 4000;
  const T = 8;
  let t0 = -T;
  let f0 = f(t0);
  for (let i = 1; i <= N; i++) {
    const t1 = -T + (2 * T * i) / N;
    const f1 = f(t1);
    if (Number.isFinite(f0) && Number.isFinite(f1) && (f0 === 0 || f0 * f1 < 0)) {
      let a = t0;
      let b = t1;
      let fa = f0;
      for (let k = 0; k < 80; k++) {
        const m = (a + b) / 2;
        const fm = f(m);
        if (fa * fm <= 0) b = m;
        else {
          a = m;
          fa = fm;
        }
      }
      const r = (a + b) / 2;
      if (Math.abs(f(r)) < 1e-7 && !roots.some((x) => Math.abs(x - r) < 1e-7)) roots.push(r);
    }
    t0 = t1;
    f0 = f1;
  }
  return byAngle(roots.flatMap((t) => axiom2(p1, add(l1.p, mul(l1.d, t)))));
}

export function axiom7(p: Vec2, l1: Line, l2: Line): Line[] {
  // The fold is perpendicular to l2, so p moves along l2.d: p' = p + s l2.d must lie on l1.
  const den = dot(perp(l1.d), l2.d);
  if (Math.abs(den) < EPS) return [];
  const s = -dot(perp(l1.d), sub(p, l1.p)) / den;
  if (Math.abs(s) < EPS) return [];
  const pp = add(p, mul(l2.d, s));
  return axiom2(p, pp);
}

/** The words of each operation, for the text alternative and module 13. */
export const AXIOM_NAMES: Record<'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6' | 'O7', { ru: string; en: string }> = {
  O1: { ru: 'сгиб через две точки', en: 'a fold through two points' },
  O2: { ru: 'сгиб, который совмещает одну точку с другой', en: 'a fold that places one point onto another' },
  O3: { ru: 'сгиб, который совмещает одну линию с другой', en: 'a fold that places one line onto another' },
  O4: { ru: 'сгиб через точку перпендикулярно линии', en: 'a fold through a point, perpendicular to a line' },
  O5: { ru: 'сгиб через точку, который переносит другую точку на линию', en: 'a fold through a point that places another point onto a line' },
  O6: { ru: 'сгиб, который переносит две точки на две линии (складка Белох)', en: 'a fold that places two points onto two lines (the Beloch fold)' },
  O7: { ru: 'сгиб перпендикулярно линии, который переносит точку на другую линию', en: 'a fold that places a point onto a line, perpendicular to another line' },
};
