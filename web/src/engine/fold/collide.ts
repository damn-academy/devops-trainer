// Self-intersection of 3D poses (FOLD-ENGINE.md §9.2). A pose is a triangle
// mesh: positions per mesh vertex and, for every mesh vertex, the paper
// vertex it comes from. Triangles that share a paper vertex are neighbours
// on the sheet (they meet along a crease or at a corner) and are not tested
// against each other; every other pair must keep apart by more than the
// tolerance. A bounding-volume hierarchy keeps the test near n log n.
//
// `rigidPose` builds the pose of a simple fold at a moment of its animation
// (AnimPlan kind 'rigid'), the same motion the player shows: the moving
// faces turn about the crease as one body, and the layers keep a small gap.

import { faceMesh } from './state';
import type { AnimPlan, FlatState, Vec2 } from './types';

export type Vec3 = [number, number, number];

export interface Pose {
  /** Mesh vertex positions. */
  pos: Vec3[];
  /** Paper vertex of every mesh vertex (neighbour test). */
  paper: number[];
  /** Three mesh vertices per triangle. */
  tris: [number, number, number][];
  /** The face of every triangle (for reports). */
  face: number[];
  /**
   * Face pairs that cannot meet in this motion (a moving and a stationary face that neither
   * overlap nor share an edge before or after the fold); their contact comes only from the
   * layer thickness at a hinge end, and the collision test skips them.
   */
  apart?: (f: number, g: number) => boolean;
}

export interface Collision {
  a: number;
  b: number;
  faceA: number;
  faceB: number;
  /** A point near the contact. */
  at: Vec3;
}

/** Default tolerance in sheet units. */
export const COLLIDE_TOL = 1e-4;
/** Gap between neighbouring layers in poses. */
export const LAYER_GAP = 0.002;

// ── Pose builders ─────────────────────────────────────────────────────────

/** The flat pose of a state: every face at the height of its stacking rank. */
export function flatPose(s: FlatState, gap = LAYER_GAP): Pose {
  return buildPose(s, () => null, gap);
}

/**
 * The pose of a rigid fold at progress t ∈ [0, 1] (0: before the fold, 1:
 * folded). `s` is the state after the step and `plan` its animation plan.
 */
export function rigidPose(s: FlatState, plan: AnimPlan, t: number, gap = LAYER_GAP, hinges: 'common' | 'layers' = 'common'): Pose {
  if (plan.kind !== 'rigid' || !plan.axis || !plan.moving?.length) return flatPose(s, gap);
  const moving = new Set(plan.moving);
  const [p0, p1] = plan.axis;
  const d = norm([p1[0] - p0[0], p1[1] - p0[1]]);
  const dir = plan.dir ?? 1;
  let zMinMove = Infinity;
  let zMaxMove = -Infinity;
  let zMinStay = Infinity;
  let zMaxStay = -Infinity;
  let wSum = 0;
  let wN = 0;
  // The hinge sits between the moving body and the stationary layers it covers
  // before or after the fold. Stationary faces that it never overlaps have an
  // arbitrary rank and must not lift the hinge (a narrowing to a shared tip).
  const polyOf = (f: number): Vec2[] => s.FV[f].map((v) => s.Vf[v]);
  const mirror = (q: Vec2): Vec2 => {
    const t = (q[0] - p0[0]) * d[0] + (q[1] - p0[1]) * d[1];
    const f: Vec2 = [p0[0] + t * d[0], p0[1] + t * d[1]];
    return [2 * f[0] - q[0], 2 * f[1] - q[1]];
  };
  const movingPolys: Vec2[][] = [];
  for (const f of moving) {
    const P = polyOf(f);
    movingPolys.push(P, P.map(mirror));
  }
  s.z.forEach((z, f) => {
    if (moving.has(f)) {
      zMinMove = Math.min(zMinMove, z);
      zMaxMove = Math.max(zMaxMove, z);
      for (const v of s.FV[f]) {
        const q = s.Vf[v];
        wSum += -(q[0] - p0[0]) * d[1] + (q[1] - p0[1]) * d[0];
        wN++;
      }
    } else if (plan.back || movingPolys.some((M) => convexOverlap(M, polyOf(f)) || edgeContact(M, polyOf(f)))) {
      zMinStay = Math.min(zMinStay, z);
      zMaxStay = Math.max(zMaxStay, z);
    }
  });
  const side = wSum / (wN || 1) >= 0 ? 1 : -1;
  const target = ((plan.angle ?? 180) * Math.PI) / 180;
  let hinge: number;
  let amount: number;
  if (plan.back) {
    // Fold and unfold: the state after the step is unfolded, the body turns out and back.
    const progress = t < 0.5 ? 2 * t : 2 - 2 * t;
    amount = target * progress;
    hinge = dir > 0 ? Math.max(zMaxMove, zMaxStay) + 0.5 : Math.min(zMinMove, zMinStay) - 0.5;
  } else {
    // The state after the step is folded: the body starts turned back by the full angle.
    amount = Math.PI - target * t;
    hinge = dir > 0 ? ((Number.isFinite(zMaxStay) ? zMaxStay : zMinMove - 1) + zMinMove) / 2 : ((Number.isFinite(zMinStay) ? zMinStay : zMaxMove + 1) + zMaxMove) / 2;
    // A turn by 180° about height H takes rank z to 2H − z. Where a moving face
    // lay before the fold it must start beyond every stationary face it covered
    // there, so each such pair bounds H (ranks of faces that never meet do not).
    s.z.forEach((zm, m) => {
      if (!moving.has(m)) return;
      const before = polyOf(m).map(mirror);
      s.z.forEach((zs, f) => {
        if (moving.has(f)) return;
        const P = polyOf(f);
        if (!convexOverlap(before, P) && !edgeContact(before, P)) return;
        hinge = dir > 0 ? Math.max(hinge, (zs + zm) / 2 + 0.5) : Math.min(hinge, (zs + zm) / 2 - 0.5);
      });
    });
  }
  const angle = amount * side * dir;
  const own = plan.back || hinges === 'common' ? new Map<number, number>() : layerHinges(s, moving, p0, d);
  const pose = buildPose(s, (f) => (moving.has(f) ? { p0, d, hinge: own.get(f) ?? hinge, angle } : null), gap);
  // A moving face sweeps only the paper between where it lies before and after the fold, so a
  // stationary face that it meets in neither place (two flaps touching at a point, P1 item 16)
  // cannot be crossed.
  const meets = new Set<number>();
  const n = s.FV.length;
  for (const m of moving) {
    const P = polyOf(m);
    const Q = P.map(mirror);
    for (let f = 0; f < n; f++) {
      if (moving.has(f)) continue;
      const F = polyOf(f);
      if (convexOverlap(P, F) || edgeContact(P, F) || convexOverlap(Q, F) || edgeContact(Q, F)) meets.add(m * n + f);
    }
  }
  pose.apart = (f, g) => {
    if (moving.has(f) === moving.has(g)) return false;
    const [m, x] = moving.has(f) ? [f, g] : [g, f];
    return !meets.has(m * n + x);
  };
  return pose;
}

/**
 * The height each moving face turns about. A moving face that is joined across
 * the new crease to a stationary face (its other half) turns about the height
 * between the two, so it starts flat beside that half, as the paper lay before
 * the fold: each layer bends at its own crease. A common hinge for all layers
 * would swing a moving layer that lies below it round the far side of the
 * crease and through a flap that only meets the body at a shared tip.
 */
function layerHinges(s: FlatState, moving: Set<number>, p0: Vec2, d: Vec2): Map<number, number> {
  const onAxis = (q: Vec2) => Math.abs((q[0] - p0[0]) * d[1] - (q[1] - p0[1]) * d[0]) < 1e-7;
  const seed = new Map<number, number>();
  const bad = new Set<number>();
  const adj = new Map<number, number[]>();
  s.EF.forEach((F, e) => {
    if (F.length < 2) return;
    const [a, b] = F;
    const ma = moving.has(a);
    const mb = moving.has(b);
    if (ma && mb) {
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
      return;
    }
    if (ma === mb) return;
    const [u, v] = s.EV[e];
    if (!onAxis(s.Vf[u]) || !onAxis(s.Vf[v])) return;
    const m = ma ? a : b;
    const h = (s.z[a] + s.z[b]) / 2;
    const was = seed.get(m);
    if (was !== undefined && Math.abs(was - h) > 1e-9) bad.add(m);
    seed.set(m, h);
  });
  // Faces without a half of their own take the height of the nearest moving face that has one.
  const out = new Map<number, number>();
  for (const [f, h] of seed) if (!bad.has(f)) out.set(f, h);
  let frontier = [...out.keys()];
  while (frontier.length) {
    const next: number[] = [];
    for (const f of frontier)
      for (const g of adj.get(f) ?? [])
        if (!out.has(g) && !bad.has(g)) {
          out.set(g, out.get(f)!);
          next.push(g);
        }
    frontier = next;
  }
  return out;
}

/** Whether two convex polygons share interior area (touching edges or corners do not count). */
export function convexOverlap(A: Vec2[], B: Vec2[], eps = 1e-7): boolean {
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      const b = P[(i + 1) % P.length];
      const n: Vec2 = [a[1] - b[1], b[0] - a[0]];
      const len = Math.hypot(n[0], n[1]);
      if (len < 1e-12) continue;
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (const q of A) { const t = (q[0] * n[0] + q[1] * n[1]) / len; minA = Math.min(minA, t); maxA = Math.max(maxA, t); }
      for (const q of B) { const t = (q[0] * n[0] + q[1] * n[1]) / len; minB = Math.min(minB, t); maxB = Math.max(maxB, t); }
      if (maxA <= minB + eps || maxB <= minA + eps) return false;
    }
  }
  return true;
}

/** Whether two polygons share a piece of boundary of positive length (a shared point does not count). */
export function edgeContact(A: Vec2[], B: Vec2[], eps = 1e-7): boolean {
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    const b = A[(i + 1) % A.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy);
    if (L < 1e-12) continue;
    for (let j = 0; j < B.length; j++) {
      const c = B[j];
      const e = B[(j + 1) % B.length];
      // Both ends of B's edge on the line of A's edge.
      if (Math.abs(((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / L) > eps || Math.abs(((e[0] - a[0]) * dy - (e[1] - a[1]) * dx) / L) > eps) continue;
      const t1 = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L;
      const t2 = ((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / L;
      if (Math.min(L, Math.max(t1, t2)) - Math.max(0, Math.min(t1, t2)) > 1e-6) return true;
    }
  }
  return false;
}

/**
 * Where the moved pieces of a reverse fold lie among the stationary layers that
 * overlap them: 'inside' when every moved piece has a stationary layer above it
 * and one below it; 'outside' when none has and the pieces wrap the stack from
 * both sides; 'folded' when they all lie on one side (a plain fold of the whole
 * flap, not a reverse); 'mixed' otherwise (FOLD-ENGINE.md §9).
 */
export function reverseSide(s: FlatState, moved: number[]): 'inside' | 'outside' | 'folded' | 'mixed' {
  const M = new Set(moved);
  const poly = (f: number): Vec2[] => s.FV[f].map((v) => s.Vf[v]);
  let between = 0;
  let outer = 0;
  let onTop = 0;
  let beneath = 0;
  for (const m of moved) {
    const P = poly(m);
    let above = false;
    let below = false;
    for (let f = 0; f < s.FV.length; f++) {
      if (M.has(f) || !convexOverlap(P, poly(f))) continue;
      if (s.z[f] > s.z[m]) above = true;
      else below = true;
    }
    if (above && below) between++;
    else outer++;
    if (above && !below) beneath++;
    if (below && !above) onTop++;
  }
  if (outer === 0) return 'inside';
  if (between > 0) return 'mixed';
  return moved.length > 1 && (onTop === 0 || beneath === 0) ? 'folded' : 'outside';
}

interface Turn {
  p0: Vec2;
  d: Vec2;
  /** Hinge height in layer ranks. */
  hinge: number;
  /** Signed rotation angle about the hinge line (radians). */
  angle: number;
}

function buildPose(s: FlatState, turnOf: (f: number) => Turn | null, gap: number): Pose {
  const mesh = faceMesh(s);
  const pos: Vec3[] = [];
  const paper: number[] = [];
  const tris: [number, number, number][] = [];
  const face: number[] = [];
  // One copy of each paper vertex per face, so faces of one paper vertex may sit at different heights.
  const copy = new Map<number, number>();
  for (let i = 0; i < mesh.faceOf.length; i++) {
    const f = mesh.faceOf[i];
    const turn = turnOf(f);
    const ids = [0, 1, 2].map((k) => {
      const v = mesh.tris[3 * i + k];
      const key = f * 1e6 + v;
      let id = copy.get(key);
      if (id === undefined) {
        id = pos.length;
        copy.set(key, id);
        const q = s.Vf[v];
        let p: Vec3 = [q[0], q[1], s.z[f] * gap];
        if (turn) p = turnAbout(p, turn, gap);
        pos.push(p);
        paper.push(v);
      }
      return id;
    }) as [number, number, number];
    tris.push(ids);
    face.push(f);
  }
  return { pos, paper, tris, face };
}

/** Rotate a point about the hinge line (in the plane at the hinge height) by the remaining angle. */
function turnAbout(p: Vec3, t: Turn, gap: number): Vec3 {
  const h = t.hinge * gap;
  // Coordinates relative to the hinge: u along it, w across it in the plane, z up.
  const rx = p[0] - t.p0[0];
  const ry = p[1] - t.p0[1];
  const u = rx * t.d[0] + ry * t.d[1];
  const w = -rx * t.d[1] + ry * t.d[0];
  const z = p[2] - h;
  const a = t.angle;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const w2 = w * ca - z * sa;
  const z2 = w * sa + z * ca;
  return [t.p0[0] + u * t.d[0] - w2 * t.d[1], t.p0[1] + u * t.d[1] + w2 * t.d[0], z2 + h];
}

const norm = (v: Vec2): Vec2 => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

// ── Intersection test ─────────────────────────────────────────────────────

interface Node {
  lo: Vec3;
  hi: Vec3;
  left?: Node;
  right?: Node;
  tris?: number[];
}

function triBox(pose: Pose, i: number): { lo: Vec3; hi: Vec3 } {
  const [a, b, c] = pose.tris[i].map((k) => pose.pos[k]);
  return {
    lo: [Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1]), Math.min(a[2], b[2], c[2])],
    hi: [Math.max(a[0], b[0], c[0]), Math.max(a[1], b[1], c[1]), Math.max(a[2], b[2], c[2])],
  };
}

function build(pose: Pose, ids: number[], boxes: { lo: Vec3; hi: Vec3 }[]): Node {
  const lo: Vec3 = [Infinity, Infinity, Infinity];
  const hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const i of ids)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], boxes[i].lo[k]);
      hi[k] = Math.max(hi[k], boxes[i].hi[k]);
    }
  if (ids.length <= 8) return { lo, hi, tris: ids };
  const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const axis = ext[0] >= ext[1] && ext[0] >= ext[2] ? 0 : ext[1] >= ext[2] ? 1 : 2;
  const sorted = [...ids].sort((x, y) => boxes[x].lo[axis] + boxes[x].hi[axis] - boxes[y].lo[axis] - boxes[y].hi[axis]);
  const m = sorted.length >> 1;
  return { lo, hi, left: build(pose, sorted.slice(0, m), boxes), right: build(pose, sorted.slice(m), boxes) };
}

const overlap = (a: Node | { lo: Vec3; hi: Vec3 }, b: Node | { lo: Vec3; hi: Vec3 }, tol: number) =>
  a.lo[0] <= b.hi[0] + tol && b.lo[0] <= a.hi[0] + tol && a.lo[1] <= b.hi[1] + tol && b.lo[1] <= a.hi[1] + tol && a.lo[2] <= b.hi[2] + tol && b.lo[2] <= a.hi[2] + tol;

/** Every pair of non-neighbouring triangles that come closer than the tolerance (up to `limit` pairs). */
/**
 * Self-intersections of a pose. `thickness` (default 0) is the paper
 * thickness the pose stands for: a triangle that pokes through another's
 * plane by no more than that is contact inside the paper, not a crossing.
 * Solver poses keep stacked layers a gap apart only approximately (their
 * hinges have no thickness), so their check passes a few layer gaps.
 */
export function collisions(pose: Pose, tol = COLLIDE_TOL, limit = 16, thickness = 0): Collision[] {
  const n = pose.tris.length;
  if (n < 2) return [];
  const boxes = pose.tris.map((_, i) => triBox(pose, i));
  const root = build(
    pose,
    pose.tris.map((_, i) => i),
    boxes,
  );
  const out: Collision[] = [];
  const pv = pose.tris.map((t) => t.map((k) => pose.paper[k]));
  const test = (i: number, j: number) => {
    if (i >= j || out.length >= limit) return;
    if (!overlap(boxes[i], boxes[j], tol)) return;
    const a = pv[i];
    const b = pv[j];
    if (a.some((x) => b.includes(x))) return;
    if (pose.apart?.(pose.face[i], pose.face[j])) return;
    const A = pose.tris[i].map((k) => pose.pos[k]) as [Vec3, Vec3, Vec3];
    const B = pose.tris[j].map((k) => pose.pos[k]) as [Vec3, Vec3, Vec3];
    const hit = trianglesIntersect(A, B, tol, thickness);
    if (hit) out.push({ a: i, b: j, faceA: pose.face[i], faceB: pose.face[j], at: hit });
  };
  const walk = (x: Node, y: Node) => {
    if (out.length >= limit || !overlap(x, y, tol)) return;
    if (x.tris && y.tris) {
      for (const i of x.tris) for (const j of y.tris) test(Math.min(i, j), Math.max(i, j));
      return;
    }
    if (x === y) {
      walk(x.left!, x.left!);
      walk(x.right!, x.right!);
      walk(x.left!, x.right!);
      return;
    }
    if (x.tris || (y.left && volume(y) > volume(x))) {
      walk(x, y.left!);
      walk(x, y.right!);
    } else {
      walk(x.left!, y);
      walk(x.right!, y);
    }
  };
  walk(root, root);
  return out;
}

const volume = (n: Node) => (n.hi[0] - n.lo[0]) * (n.hi[1] - n.lo[1]) + (n.hi[1] - n.lo[1]) * (n.hi[2] - n.lo[2]) + (n.hi[0] - n.lo[0]) * (n.hi[2] - n.lo[2]);

const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * Do two triangles intersect, counting only penetration deeper than `tol`?
 * Each triangle's vertices are tested against the other's plane; when both
 * straddle, the intervals of the two triangles on the line where the planes
 * meet must overlap by more than `tol`. Coplanar triangles (closer than
 * `tol` to each other's plane everywhere) intersect when their projections
 * overlap by more than `tol`.
 */
export function trianglesIntersect(A: [Vec3, Vec3, Vec3], B: [Vec3, Vec3, Vec3], tol = COLLIDE_TOL, thickness = 0): Vec3 | null {
  const nB = unit3(cross3(sub3(B[1], B[0]), sub3(B[2], B[0])));
  const nA = unit3(cross3(sub3(A[1], A[0]), sub3(A[2], A[0])));
  if (!nA || !nB) return null;
  const dA = A.map((p) => dot3(nB, sub3(p, B[0])));
  const dB = B.map((p) => dot3(nA, sub3(p, A[0])));
  const coplanar = dA.every((d) => Math.abs(d) <= tol) && dB.every((d) => Math.abs(d) <= tol);
  if (coplanar) return coplanarOverlap(A, B, nA, tol);
  // Separated by a plane: no intersection (allowing the tolerance as a gap).
  if (dA.every((d) => d > -tol) || dA.every((d) => d < tol)) return null;
  if (dB.every((d) => d > -tol) || dB.every((d) => d < tol)) return null;
  if (thickness > 0) {
    // How far each triangle pokes through the other's plane: the smaller of its two sides.
    const poke = (d: number[]) => Math.min(Math.max(...d), -Math.min(...d));
    if (Math.min(poke(dA), poke(dB)) <= thickness) return null;
  }
  const L = cross3(nA, nB);
  const ln = Math.hypot(L[0], L[1], L[2]);
  if (ln < 1e-12) return null;
  const dir: Vec3 = [L[0] / ln, L[1] / ln, L[2] / ln];
  const ia = interval(A, dA, dir);
  const ib = interval(B, dB, dir);
  if (!ia || !ib) return null;
  const lo = Math.max(ia[0], ib[0]);
  const hi = Math.min(ia[1], ib[1]);
  if (hi - lo <= tol) return null;
  // A point on the overlap: the crossing of A's edge nearest to the overlap's middle.
  const c = A[0];
  return [c[0], c[1], c[2]];
}

const unit3 = (v: Vec3): Vec3 | null => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l < 1e-14 ? null : [v[0] / l, v[1] / l, v[2] / l];
};

/** The interval of a triangle on the planes' common line, from the points where its edges cross the other plane. */
function interval(T: [Vec3, Vec3, Vec3], d: number[], dir: Vec3): [number, number] | null {
  const ts: number[] = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    if (Math.abs(d[i]) < 1e-15) ts.push(dot3(T[i], dir));
    if ((d[i] < 0 && d[j] > 0) || (d[i] > 0 && d[j] < 0)) {
      const s = d[i] / (d[i] - d[j]);
      const p: Vec3 = [T[i][0] + (T[j][0] - T[i][0]) * s, T[i][1] + (T[j][1] - T[i][1]) * s, T[i][2] + (T[j][2] - T[i][2]) * s];
      ts.push(dot3(p, dir));
    }
  }
  if (ts.length < 2) return null;
  return [Math.min(...ts), Math.max(...ts)];
}

/** Coplanar triangles: separating axis test in the plane, overlap deeper than tol counts. */
function coplanarOverlap(A: [Vec3, Vec3, Vec3], B: [Vec3, Vec3, Vec3], n: Vec3, tol: number): Vec3 | null {
  const axes: Vec3[] = [];
  for (const T of [A, B]) for (let i = 0; i < 3; i++) axes.push(cross3(n, sub3(T[(i + 1) % 3], T[i])));
  for (const ax of axes) {
    const l = Math.hypot(ax[0], ax[1], ax[2]);
    if (l < 1e-14) continue;
    const u: Vec3 = [ax[0] / l, ax[1] / l, ax[2] / l];
    const pa = A.map((p) => dot3(p, u));
    const pb = B.map((p) => dot3(p, u));
    if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) <= tol) return null;
  }
  return [(A[0][0] + A[1][0] + A[2][0]) / 3, (A[0][1] + A[1][1] + A[2][1]) / 3, (A[0][2] + A[1][2] + A[2][2]) / 3];
}
