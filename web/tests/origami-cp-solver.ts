// An independent flat-foldability checker for the crease-pattern tasks of
// module 12, written apart from the engine's check/cp.ts so that the tasks
// are checked twice. Two solvers for one vertex:
//  - `vertexByCrimps`: Kawasaki, then repeated crimps of a locally smallest
//    sector whose two creases have opposite assignments (Demaine & O'Rourke,
//    Geometric Folding Algorithms, §12.2);
//  - `vertexByLayers`: brute force over every stacking order of the sectors
//    folded onto a line, with the mountain/valley sense of every crease and
//    no crease crossing another layer (ground truth for small degrees).
// The test cross-checks them on random vertices and uses the brute force on
// every task vertex of degree ≤ 8.

import type { Assign, CpDef, Pt } from '../src/blocks/origami/m12/cp-types';

export const EPS_DEG = 1e-6 * (180 / Math.PI);
const SQ: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export const boundaryOf = (cp: CpDef): Pt[] => cp.boundary ?? SQ;

function onSegment(p: Pt, a: Pt, b: Pt): boolean {
  const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  if (Math.abs(cross) > 1e-9) return false;
  const dot = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  const len = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  return dot >= -1e-12 && dot <= len + 1e-12;
}

export function onBoundary(cp: CpDef, p: Pt): boolean {
  const B = boundaryOf(cp);
  return B.some((a, i) => onSegment(p, a, B[(i + 1) % B.length]));
}

/** Interior vertices of the pattern and, for each, its creases sorted by direction. */
export function vertexStars(cp: CpDef): { v: number; creases: { idx: number; deg: number }[] }[] {
  const out: { v: number; creases: { idx: number; deg: number }[] }[] = [];
  cp.vertices.forEach((p, v) => {
    if (onBoundary(cp, p)) return;
    const cs: { idx: number; deg: number }[] = [];
    cp.creases.forEach(([a, b], idx) => {
      if (a !== v && b !== v) return;
      const q = cp.vertices[a === v ? b : a];
      let deg = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      cs.push({ idx, deg });
    });
    if (cs.length === 0) return;
    cs.sort((x, y) => x.deg - y.deg);
    out.push({ v, creases: cs });
  });
  return out;
}

export function sectorsOf(degs: number[]): number[] {
  return degs.map((d, i) => (i + 1 < degs.length ? degs[i + 1] - d : 360 - d + degs[0]));
}

export function maekawa(as: Assign[]): boolean {
  const m = as.filter((a) => a === 'M').length;
  const v = as.filter((a) => a === 'V').length;
  return Math.abs(m - v) === 2;
}

export function kawasaki(sec: number[]): boolean {
  if (sec.length % 2) return false;
  const odd = sec.reduce((s, a, i) => s + (i % 2 ? 0 : a), 0);
  return Math.abs(odd - 180) < EPS_DEG;
}

/**
 * Crimp solver. Sector i lies between crease i and crease i+1. Returns
 * whether the assigned vertex folds flat.
 */
export function vertexByCrimps(sec: number[], as: Assign[]): boolean {
  if (as.some((a) => a === 'U')) return false;
  if (!kawasaki(sec)) return false;
  let a = [...sec];
  let c = [...as];
  while (c.length > 2) {
    const n = c.length;
    let done = false;
    for (let i = 0; i < n; i++) {
      const prev = a[(i - 1 + n) % n];
      const next = a[(i + 1) % n];
      if (a[i] <= prev + EPS_DEG && a[i] <= next + EPS_DEG && c[i] !== c[(i + 1) % n]) {
        // Crimp sector i: creases i and i+1 vanish, sectors i-1, i, i+1 merge into one
        // sector between crease i-1 and crease i+2. Sector j of the result lies between
        // the remaining creases j and j+1, in cyclic order.
        const merged = prev - a[i] + next;
        const nc: Assign[] = [];
        const sectorsByLeft: number[] = [];
        for (let k = 0; k < n; k++) {
          if (k === i || k === (i + 1) % n) continue;
          nc.push(c[k]);
          sectorsByLeft.push(k === (i - 1 + n) % n ? merged : a[k]);
        }
        a = sectorsByLeft;
        c = nc;
        done = true;
        break;
      }
    }
    if (!done) return false;
  }
  return c.length === 2 ? c[0] === c[1] : false;
}

/**
 * Brute force: fold the sectors onto a line and try every stacking order.
 * Sector i (between crease i and i+1) faces up for even i. Crease k joins
 * sector k-1 and sector k.
 */
export function vertexByLayers(sec: number[], as: Assign[]): boolean {
  if (as.some((a) => a === 'U')) return false;
  if (!kawasaki(sec)) return false;
  const n = sec.length;
  const pos: number[] = [0];
  for (let i = 0; i < n; i++) pos.push(pos[i] + (i % 2 ? -sec[i] : sec[i]));
  // crease k is at pos[k]; sector i spans [min(pos[i],pos[i+1]), max(...)]
  const span = (i: number) => [Math.min(pos[i], pos[i + 1]), Math.max(pos[i], pos[i + 1])];
  const order = Array.from({ length: n }, (_, i) => i);
  const level: number[] = new Array(n);
  const creaseOk = (lv: number[]) => {
    for (let k = 0; k < n; k++) {
      const s0 = (k - 1 + n) % n;
      const s1 = k;
      const up = s0 % 2 === 0;
      const below = lv[s1] > lv[s0];
      const sense: Assign = below === up ? 'M' : 'V';
      if (sense !== as[k]) return false;
    }
    return true;
  };
  // The side (+1 right, -1 left) to which the two sectors of crease k run from it.
  const side = (k: number) => (span(k)[0] < pos[k] - EPS_DEG ? -1 : 1);
  const noCrossing = (lv: number[]) => {
    for (let k = 0; k < n; k++) {
      const x = pos[k];
      const s0 = (k - 1 + n) % n;
      const lo = Math.min(lv[s0], lv[k]);
      const hi = Math.max(lv[s0], lv[k]);
      // No layer between the two sectors may pass through the fold.
      for (let s = 0; s < n; s++) {
        if (s === s0 || s === k || lv[s] <= lo || lv[s] >= hi) continue;
        const [a, b] = span(s);
        if (a < x - EPS_DEG && b > x + EPS_DEG) return false;
      }
      // Another fold at the same place: facing the same way they nest or stay apart;
      // facing opposite ways their layer ranges must not overlap at all.
      for (let j = k + 1; j < n; j++) {
        if (Math.abs(pos[j] - x) > EPS_DEG) continue;
        const t0 = (j - 1 + n) % n;
        const lo2 = Math.min(lv[t0], lv[j]);
        const hi2 = Math.max(lv[t0], lv[j]);
        if (side(j) === side(k)) {
          if ((lo < lo2 && lo2 < hi && hi < hi2) || (lo2 < lo && lo < hi2 && hi2 < hi)) return false;
        } else if (!(hi < lo2 || hi2 < lo)) return false;
      }
    }
    return true;
  };
  const permute = (k: number): boolean => {
    if (k === n) {
      order.forEach((s, l) => (level[s] = l));
      return creaseOk(level) && noCrossing(level);
    }
    for (let i = k; i < n; i++) {
      [order[k], order[i]] = [order[i], order[k]];
      if (permute(k + 1)) return true;
      [order[k], order[i]] = [order[i], order[k]];
    }
    return false;
  };
  return permute(0);
}

/** Local flat-foldability of every interior vertex; returns the failing vertex indices. */
export function badVertices(cp: CpDef, as?: Assign[], solver: 'crimps' | 'layers' = 'crimps'): number[] {
  const asg = as ?? cp.creases.map((c) => c[2]);
  const bad: number[] = [];
  for (const star of vertexStars(cp)) {
    const sec = sectorsOf(star.creases.map((c) => c.deg));
    const a = star.creases.map((c) => asg[c.idx]);
    const ok = solver === 'layers' && a.length <= 8 ? vertexByLayers(sec, a) : vertexByCrimps(sec, a);
    if (!ok) bad.push(star.v);
  }
  return bad;
}

/** Every assignment of the U creases (locked ones kept) that folds locally; up to `limit`. */
export function solutions(cp: CpDef, limit = 1 << 16): Assign[][] {
  const base = cp.creases.map((c) => c[2]);
  const free = base.map((a, i) => (a === 'U' ? i : -1)).filter((i) => i >= 0);
  if (free.length > 16) throw new Error(`solutions: ${free.length} free creases is too many to enumerate`);
  const out: Assign[][] = [];
  for (let m = 0; m < 1 << free.length && out.length < limit; m++) {
    const as = [...base];
    free.forEach((ci, b) => (as[ci] = m & (1 << b) ? 'M' : 'V'));
    if (badVertices(cp, as).length === 0) out.push(as);
  }
  return out;
}

/** Two creases cross (or overlap) anywhere except at a shared end. */
export function crossings(cp: CpDef): [number, number][] {
  const out: [number, number][] = [];
  const P = cp.vertices;
  const segX = (a: Pt, b: Pt, c: Pt, d: Pt) => {
    const d1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const d3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]);
    const d4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
    return d1 * d2 < -1e-15 && d3 * d4 < -1e-15;
  };
  cp.creases.forEach(([a, b], i) => {
    cp.creases.forEach(([c, d], j) => {
      if (j <= i) return;
      if (a === c || a === d || b === c || b === d) return;
      if (segX(P[a], P[b], P[c], P[d])) out.push([i, j]);
    });
  });
  return out;
}
