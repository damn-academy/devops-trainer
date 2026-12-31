// The silhouette of a folded state and its comparison with an expected shape
// (FOLD-ENGINE.md §9.3). The silhouette is the outline of the union of the
// folded faces: every folded edge is split where it meets another, and a
// piece belongs to the outline when paper lies on one side of it only. Two
// outlines are compared by the Hausdorff distance of their boundaries after
// the best rigid motion, mirror included (request P6-2): a package's own
// reference simulator may have produced the expected shape mirrored.

import { area, type Affine, applyA, dist, pointInPolygon, segDistance } from '../geom';
import { facesAt, foldedPoly, paperToFolded } from '../state';
import type { ExpectDef, FlatState, Vec2 } from '../types';

export type Seg = [Vec2, Vec2];

const silCache = new WeakMap<FlatState, { segs: Seg[]; loops: Vec2[][] }>();

const key = (p: Vec2) => `${Math.round(p[0] * 1e7)},${Math.round(p[1] * 1e7)}`;

/** Is the folded point covered by paper? */
export function covered(s: FlatState, q: Vec2): boolean {
  for (let f = 0; f < s.FV.length; f++) if (pointInPolygon(q, foldedPoly(s, f))) return true;
  return false;
}

/** The outline of a folded state: boundary segments and closed loops (largest first, counter-clockwise for outer loops). */
export function silhouette(s: FlatState): { segs: Seg[]; loops: Vec2[][] } {
  const hit = silCache.get(s);
  if (hit) return hit;
  // Distinct folded edges.
  const seen = new Set<string>();
  const edges: Seg[] = [];
  for (const F of s.FV)
    for (let i = 0; i < F.length; i++) {
      const a = s.Vf[F[i]];
      const b = s.Vf[F[(i + 1) % F.length]];
      if (dist(a, b) < 1e-9) continue;
      const k1 = key(a);
      const k2 = key(b);
      const k = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push([a, b]);
    }
  // Split every edge at the points where other edges touch or cross it.
  const pieces: Seg[] = [];
  for (const [a, b] of edges) {
    const d: Vec2 = [b[0] - a[0], b[1] - a[1]];
    const L2 = d[0] * d[0] + d[1] * d[1];
    const ts = [0, 1];
    for (const [c, e] of edges) {
      for (const p of [c, e]) {
        const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2;
        if (t > 1e-9 && t < 1 - 1e-9 && segDistance(p, a, b) < 1e-8) ts.push(t);
      }
      const x = segCross(a, b, c, e);
      if (x !== null && x > 1e-9 && x < 1 - 1e-9) ts.push(x);
    }
    ts.sort((x, y) => x - y);
    for (let i = 0; i + 1 < ts.length; i++) {
      if (ts[i + 1] - ts[i] < 1e-9) continue;
      pieces.push([
        [a[0] + d[0] * ts[i], a[1] + d[1] * ts[i]],
        [a[0] + d[0] * ts[i + 1], a[1] + d[1] * ts[i + 1]],
      ]);
    }
  }
  const pk = new Set<string>();
  const segs: Seg[] = [];
  for (const [a, b] of pieces) {
    const k1 = key(a);
    const k2 = key(b);
    const k = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
    if (pk.has(k)) continue;
    pk.add(k);
    const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n: Vec2 = [(-(b[1] - a[1]) / l) * 1e-6, ((b[0] - a[0]) / l) * 1e-6];
    const left = covered(s, [m[0] + n[0], m[1] + n[1]]);
    const right = covered(s, [m[0] - n[0], m[1] - n[1]]);
    // Keep it oriented with paper on the left, so outer loops run counter-clockwise.
    if (left && !right) segs.push([a, b]);
    else if (right && !left) segs.push([b, a]);
  }
  // A crack between two faces that meet along a crease can leave a loop of no
  // area inside the outline (the probe beside the edge found no paper); drop it.
  // Holes smaller than about a square millimetre on a 15 cm sheet (where the kerfs of two crossing slits meet) are not part of the shape.
  const loops = chain(segs).filter((l) => (area(l) < 0 ? -area(l) > 2e-5 : area(l) > 1e-7));
  const out = { segs: loops.flatMap(polySegs), loops };
  silCache.set(s, out);
  return out;
}

function segCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): number | null {
  const r: Vec2 = [b[0] - a[0], b[1] - a[1]];
  const q: Vec2 = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-14) return null;
  const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return u > -1e-9 && u < 1 + 1e-9 ? t : null;
}

function chain(segs: Seg[]): Vec2[][] {
  const from = new Map<string, number[]>();
  segs.forEach(([a], i) => {
    const k = key(a);
    from.set(k, [...(from.get(k) ?? []), i]);
  });
  const used = new Array<boolean>(segs.length).fill(false);
  const loops: Vec2[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    const loop: Vec2[] = [];
    let j = i;
    while (j >= 0 && !used[j]) {
      used[j] = true;
      loop.push(segs[j][0]);
      const next = (from.get(key(segs[j][1])) ?? []).find((n) => !used[n]);
      j = next ?? -1;
    }
    if (loop.length >= 3) loops.push(simplify(loop));
  }
  return loops.sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)));
}

/** Drops vertices with a straight angle. */
function simplify(loop: Vec2[]): Vec2[] {
  const out = loop.filter((b, i) => {
    const a = loop[(i + loop.length - 1) % loop.length];
    const c = loop[(i + 1) % loop.length];
    return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-12;
  });
  return out.length >= 3 ? out : loop;
}

/** The outline of a polygon as segments. */
export const polySegs = (poly: Vec2[]): Seg[] => poly.map((p, i) => [p, poly[(i + 1) % poly.length]] as Seg);

function sample(segs: Seg[], step: number): Vec2[] {
  const out: Vec2[] = [];
  for (const [a, b] of segs) {
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  }
  return out;
}

function distToSegs(q: Vec2, segs: Seg[]): number {
  let m = Infinity;
  for (const [a, b] of segs) {
    const d = segDistance(q, a, b);
    if (d < m) m = d;
  }
  return m;
}

/** Symmetric Hausdorff distance of two outlines (sampled every `step`). */
export function hausdorff(a: Seg[], b: Seg[], step = 0.004): number {
  if (!a.length || !b.length) return a.length === b.length ? 0 : Infinity;
  let h = 0;
  for (const q of sample(a, step)) h = Math.max(h, distToSegs(q, b));
  for (const q of sample(b, step)) h = Math.max(h, distToSegs(q, a));
  return h;
}

const transformSegs = (segs: Seg[], m: Affine): Seg[] => segs.map(([a, b]) => [applyA(m, a), applyA(m, b)] as Seg);

function centroidOf(segs: Seg[]): Vec2 {
  // Centroid of the outline curve (length-weighted), stable for any outline.
  let L = 0;
  let x = 0;
  let y = 0;
  for (const [a, b] of segs) {
    const l = dist(a, b);
    L += l;
    x += ((a[0] + b[0]) / 2) * l;
    y += ((a[1] + b[1]) / 2) * l;
  }
  return L ? [x / L, y / L] : [0, 0];
}

/** Rigid motions (with mirror when allowed) that may carry outline a onto outline b: centroid to centroid, rotations from matching segment directions. */
export function candidateMotions(a: Seg[], b: Seg[], opts: { mirror?: boolean; rotate?: boolean } = {}): Affine[] {
  const ca = centroidOf(a);
  const cb = centroidOf(b);
  const out: Affine[] = [];
  const dirs = (segs: Seg[]) => {
    const longest = [...segs].sort((x, y) => dist(y[0], y[1]) - dist(x[0], x[1])).slice(0, 12);
    return longest.map(([p, q]) => ({ ang: Math.atan2(q[1] - p[1], q[0] - p[0]), len: dist(p, q) }));
  };
  const da = dirs(a);
  const db = dirs(b);
  for (const mirror of opts.mirror === false ? [false] : [false, true]) {
    const angles: number[] = [0];
    if (opts.rotate !== false)
      for (const x of da)
        for (const y of db) {
          // Any direction of one outline may map onto any of the other: the engine splits edges where
          // other edges touch them, so matching lengths would miss the rotation (R-P8-9).
          const ax = mirror ? Math.PI - x.ang : x.ang;
          for (const flip of [0, Math.PI]) {
            let t = y.ang - ax + flip;
            t = Math.atan2(Math.sin(t), Math.cos(t));
            if (!angles.some((x) => Math.abs(x - t) < 1e-9)) angles.push(t);
          }
        }
    for (const t of angles) {
      const c = Math.cos(t);
      const s = Math.sin(t);
      // Linear part: rotation ∘ (mirror about the vertical axis).
      const m = mirror ? -1 : 1;
      const L: [number, number, number, number] = [c * m, s * m, -s, c];
      const tx = cb[0] - (L[0] * ca[0] + L[2] * ca[1]);
      const ty = cb[1] - (L[1] * ca[0] + L[3] * ca[1]);
      out.push([L[0], L[1], L[2], L[3], tx, ty]);
    }
  }
  return out;
}

/** The rigid motion that carries outline a closest to outline b, and the remaining Hausdorff distance. */
export function bestMotion(a: Seg[], b: Seg[], opts: { mirror?: boolean; rotate?: boolean } = {}): { motion: Affine; distance: number } {
  let best: { motion: Affine; distance: number } = { motion: [1, 0, 0, 1, 0, 0], distance: hausdorff(a, b) };
  if (best.distance < 1e-9) return best;
  for (const m of candidateMotions(a, b, opts)) {
    const d = hausdorff(transformSegs(a, m), b, 0.01);
    if (d < best.distance + 0.01) {
      const fine = hausdorff(transformSegs(a, m), b);
      if (fine < best.distance) best = { motion: m, distance: fine };
    }
  }
  return best;
}

/** The pose a 3D ending reaches (from the solver), for `expect.pose` (request R-P8-5). */
export interface PoseInput {
  /** Vertex positions in sheet units. */
  positions: [number, number, number][];
}

export interface ExpectPose {
  bbox: [number, number, number];
  tol?: number;
}

export interface ShapeReport {
  ok: boolean;
  /** One sentence per failed condition. */
  failures: string[];
  /** Hausdorff distance of the silhouettes after the best motion. */
  distance: number;
  /** The motion from the engine's frame to the expected frame. */
  motion: Affine;
  silhouette: Vec2[][];
}

/** Extents of a point cloud along its principal axes, largest first. */
export function principalExtents(pts: [number, number, number][]): [number, number, number] {
  const n = pts.length;
  if (!n) return [0, 0, 0];
  const c = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) c[k] += p[k] / n;
  const C = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const p of pts)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += ((p[i] - c[i]) * (p[j] - c[j])) / n;
  // Jacobi eigenvectors of the 3×3 covariance.
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 30; sweep++) {
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (Math.abs(C[p][q]) < 1e-15) continue;
      const th = 0.5 * Math.atan2(2 * C[p][q], C[q][q] - C[p][p]);
      const cs = Math.cos(th);
      const sn = Math.sin(th);
      for (let k = 0; k < 3; k++) {
        const ckp = C[k][p];
        const ckq = C[k][q];
        C[k][p] = cs * ckp - sn * ckq;
        C[k][q] = sn * ckp + cs * ckq;
      }
      for (let k = 0; k < 3; k++) {
        const cpk = C[p][k];
        const cqk = C[q][k];
        C[p][k] = cs * cpk - sn * cqk;
        C[q][k] = sn * cpk + cs * cqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = V[k][p];
        const vkq = V[k][q];
        V[k][p] = cs * vkp - sn * vkq;
        V[k][q] = sn * vkp + cs * vkq;
      }
    }
  }
  const ext = [0, 1, 2].map((axis) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of pts) {
      const t = (p[0] - c[0]) * V[0][axis] + (p[1] - c[1]) * V[1][axis] + (p[2] - c[2]) * V[2][axis];
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
    return hi - lo;
  });
  return ext.sort((a, b) => b - a) as [number, number, number];
}

/** Where a named point of `expect.points` is in the folded state: a vertex tag, a corner name, 'center', or a paper point 'x,y'. */
export function namedPoint(s: FlatState, name: string): Vec2 | undefined {
  const t = s.tags[name];
  if (t && t.kind === 'vertex') return paperToFolded(s, t.p);
  if (t && t.kind === 'flap') return paperToFolded(s, t.tip);
  const xs = s.sheet.map((p) => p[0]);
  const ys = s.sheet.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const corners: Record<string, Vec2> = { bl: [x0, y0], br: [x1, y0], tr: [x1, y1], tl: [x0, y1], center: [(x0 + x1) / 2, (y0 + y1) / 2] };
  if (corners[name]) return paperToFolded(s, corners[name]);
  const m = /^(-?[\d.]+),\s*(-?[\d.]+)$/.exec(name);
  if (m) return paperToFolded(s, [Number(m[1]), Number(m[2])]);
  return undefined;
}

/** Compares a final flat state with the model's `expect` (§9.3). `pose` is the solver's 3D ending, when the model has one. */
export function checkExpect(s: FlatState, expect: ExpectDef & { pose?: ExpectPose }, pose?: PoseInput): ShapeReport {
  const failures: string[] = [];
  const sil = silhouette(s);
  const tol = expect.flat.tol ?? 0.01;
  // The outline and the holes are compared together: a hole the model does not declare, or one it lacks, shows as distance.
  const target = [...polySegs(expect.flat.silhouette), ...(expect.flat.others ?? []).flatMap(polySegs), ...(expect.flat.holes ?? []).flatMap(polySegs)];
  const { motion, distance } = bestMotion(sil.segs, target);
  const holes = sil.loops.filter((l) => area(l) < 0).length;
  const want = expect.flat.holes?.length ?? 0;
  if (!(distance <= tol)) failures.push(`the silhouette differs from expect.flat.silhouette${want ? ' and expect.flat.holes' : ''} by ${distance.toFixed(4)} (allowed ${tol})`);
  // Models that declare no holes keep the older form (an outline with a bridge to the hole); the count is checked once holes are declared.
  else if (expect.flat.holes && holes !== want) failures.push(`the outline has ${holes} hole(s), expect.flat.holes declares ${want}`);
  for (const [name, want] of Object.entries(expect.points ?? {})) {
    let got: Vec2 | undefined;
    try {
      got = namedPoint(s, name);
    } catch {
      got = undefined;
    }
    if (!got) {
      failures.push(`expect.points: no point named '${name}' (tag a vertex with that name)`);
      continue;
    }
    const at = applyA(motion, got);
    if (dist(at, want) > tol) failures.push(`expect.points.${name}: at (${at[0].toFixed(3)}, ${at[1].toFixed(3)}), expected (${want[0]}, ${want[1]})`);
  }
  if (expect.layersAt?.length) {
    const inv = invert(motion);
    for (const { at, count } of expect.layersAt) {
      const n = facesAt(s, applyA(inv, at)).length;
      if (n !== count) failures.push(`expect.layersAt (${at[0]}, ${at[1]}): ${n} layers, expected ${count}`);
    }
  }
  if (expect.pose) {
    if (!pose) failures.push('expect.pose is set, but the model has no solved 3D pose');
    else {
      const got = principalExtents(pose.positions);
      const want = [...expect.pose.bbox].sort((a, b) => b - a);
      const ptol = expect.pose.tol ?? 0.02;
      if (got.some((g, i) => Math.abs(g - want[i]) > ptol))
        failures.push(`expect.pose: extents ${got.map((g) => g.toFixed(3)).join(' × ')}, expected ${want.join(' × ')} (±${ptol})`);
    }
  }
  return { ok: failures.length === 0, failures, distance, motion, silhouette: sil.loops };
}

function invert(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}
