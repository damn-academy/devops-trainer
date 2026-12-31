// A crease pattern folded flat, in the plane: the faces of the pattern, where
// each lands when every M and V crease is folded by 180°, which side of the
// paper faces up, the local flat-foldability conditions at every inner vertex
// (Maekawa: |M − V| = 2; Kawasaki: alternate angles sum to 180°) and the
// silhouette of the folded result. Layer order is not computed here: that is
// the Flat-Folder port of the kernel (FOLD-ENGINE.md §1.5). fold.design uses
// this for previews and the design models use it to write `expect`.

import { add, angleOf, area, centroid, dist, EPS, inside, mul, reflect, segX, sub } from './geom';
import type { Assign, CreasePattern, FoldFile, Vec } from './types';

export interface Arrangement {
  vertices: Vec[];
  edges: { a: number; b: number; assign: Assign }[];
  /** Faces as vertex index loops, counter-clockwise. */
  faces: number[][];
}

const KEY = (p: Vec) => `${Math.round(p[0] * 1e7)},${Math.round(p[1] * 1e7)}`;

/** Split boundary and creases at all intersections and find the faces. */
export function arrange(cp: CreasePattern): Arrangement {
  const segs: { a: Vec; b: Vec; assign: Assign }[] = [];
  for (let i = 0; i < cp.boundary.length; i++) segs.push({ a: cp.boundary[i], b: cp.boundary[(i + 1) % cp.boundary.length], assign: 'B' });
  for (const c of cp.creases) if (dist(c.a, c.b) > 1e-9) segs.push({ a: c.a, b: c.b, assign: c.assign });
  // split points along each segment
  const cuts: number[][] = segs.map(() => [0, 1]);
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const x = segX(segs[i].a, segs[i].b, segs[j].a, segs[j].b);
      if (x) { cuts[i].push(x.t); cuts[j].push(x.u); }
      else {
        // collinear overlap: split at the other's endpoints
        for (const [s, o, k] of [[segs[i], segs[j], i], [segs[j], segs[i], j]] as const)
          for (const q of [o.a, o.b]) {
            const ab = sub(s.b, s.a);
            const l2 = ab[0] * ab[0] + ab[1] * ab[1];
            const t = ((q[0] - s.a[0]) * ab[0] + (q[1] - s.a[1]) * ab[1]) / l2;
            if (t > 1e-9 && t < 1 - 1e-9 && dist(add(s.a, mul(ab, t)), q) < 1e-7) cuts[k].push(t);
          }
      }
    }
  const vidx = new Map<string, number>();
  const vertices: Vec[] = [];
  const vid = (p: Vec) => {
    const k = KEY(p);
    let i = vidx.get(k);
    if (i === undefined) { i = vertices.length; vertices.push(p); vidx.set(k, i); }
    return i;
  };
  const emap = new Map<string, { a: number; b: number; assign: Assign }>();
  segs.forEach((s, i) => {
    const ts = [...new Set(cuts[i].map((t) => Math.round(t * 1e9) / 1e9))].sort((x, y) => x - y);
    for (let k = 0; k + 1 < ts.length; k++) {
      const a = vid(add(s.a, mul(sub(s.b, s.a), ts[k])));
      const b = vid(add(s.a, mul(sub(s.b, s.a), ts[k + 1])));
      if (a === b) continue;
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      const prev = emap.get(key);
      // the boundary wins over creases on it; a folded crease wins over a flat one
      if (!prev || rank(s.assign) > rank(prev.assign)) emap.set(key, { a, b, assign: s.assign });
    }
  });
  const edges = [...emap.values()];
  const adj: number[][] = vertices.map(() => []);
  for (const e of edges) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
  adj.forEach((ns, u) => ns.sort((x, y) => angleOf(sub(vertices[x], vertices[u])) - angleOf(sub(vertices[y], vertices[u]))));
  const used = new Set<string>();
  const faces: number[][] = [];
  for (const e of edges)
    for (const [u0, v0] of [[e.a, e.b], [e.b, e.a]]) {
      if (used.has(`${u0}>${v0}`)) continue;
      const f: number[] = [];
      let u = u0, v = v0, g = 0;
      while (!used.has(`${u}>${v}`) && g++ < 10000) {
        used.add(`${u}>${v}`);
        f.push(u);
        const around = adj[v];
        const i = around.indexOf(u);
        const next = around[(i - 1 + around.length) % around.length];
        u = v; v = next;
      }
      if (area(f.map((i) => vertices[i])) > EPS) faces.push(f);
    }
  return { vertices, edges, faces };
}

const rank = (a: Assign) => ({ B: 4, M: 3, V: 3, U: 2, F: 1 })[a];

export interface Folded {
  arr: Arrangement;
  /** Folded position of every vertex (null if unreachable). */
  at: (Vec | null)[];
  /** Per face: folded polygon, and whether it shows the back of the paper (odd number of folds). */
  faces: { paper: Vec[]; folded: Vec[]; flipped: boolean }[];
  /** Vertices where the folded position disagrees between faces: the pattern tears. */
  conflicts: number[];
}

/** Fold every M, V and U crease by 180°, keeping face 0 (the face containing `anchor`, or the first) in place. */
export function foldFlat(cp: CreasePattern, anchor?: Vec): Folded {
  const arr = arrange(cp);
  const F = arr.faces;
  const folds = new Map<string, boolean>();
  for (const e of arr.edges) folds.set(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`, e.assign === 'M' || e.assign === 'V' || e.assign === 'U');
  // face adjacency over shared edges
  const owner = new Map<string, number[]>();
  F.forEach((f, fi) => f.forEach((u, k) => {
    const v = f[(k + 1) % f.length];
    const key = u < v ? `${u}|${v}` : `${v}|${u}`;
    owner.set(key, [...(owner.get(key) ?? []), fi]);
  }));
  let root = 0;
  if (anchor) root = Math.max(0, F.findIndex((f) => inside(anchor, f.map((i) => arr.vertices[i]))));
  // each face gets an affine map: a reflection composition, stored as (origin image, x-axis image, y-axis image)
  type Map2 = { o: Vec; x: Vec; y: Vec };
  const id: Map2 = { o: [0, 0], x: [1, 0], y: [0, 1] };
  const apply = (m: Map2, p: Vec): Vec => add(m.o, add(mul(m.x, p[0]), mul(m.y, p[1])));
  const maps: (Map2 | null)[] = F.map(() => null);
  const flips: boolean[] = F.map(() => false);
  maps[root] = id;
  const q = [root];
  while (q.length) {
    const fi = q.shift()!;
    const f = F[fi];
    for (let k = 0; k < f.length; k++) {
      const u = f[k], v = f[(k + 1) % f.length];
      const key = u < v ? `${u}|${v}` : `${v}|${u}`;
      for (const gj of owner.get(key) ?? []) {
        if (gj === fi || maps[gj]) continue;
        const m = maps[fi]!;
        if (folds.get(key)) {
          // reflect in the image of edge uv
          const A = apply(m, arr.vertices[u]), B = apply(m, arr.vertices[v]);
          const R = (p: Vec) => reflect(p, A, B);
          const o = R(m.o);
          maps[gj] = { o, x: sub(R(add(m.o, m.x)), o), y: sub(R(add(m.o, m.y)), o) };
          flips[gj] = !flips[fi];
        } else {
          maps[gj] = m;
          flips[gj] = flips[fi];
        }
        q.push(gj);
      }
    }
  }
  const at: (Vec | null)[] = arr.vertices.map(() => null);
  const conflicts = new Set<number>();
  F.forEach((f, fi) => {
    const m = maps[fi];
    if (!m) return;
    for (const u of f) {
      const p = apply(m, arr.vertices[u]);
      if (at[u] && dist(at[u]!, p) > 1e-6) conflicts.add(u);
      else at[u] = p;
    }
  });
  return {
    arr,
    at,
    faces: F.map((f, fi) => ({ paper: f.map((i) => arr.vertices[i]), folded: f.map((i) => (maps[fi] ? apply(maps[fi]!, arr.vertices[i]) : arr.vertices[i])), flipped: flips[fi] })),
    conflicts: [...conflicts],
  };
}

export interface VertexCheck {
  v: Vec;
  maekawa: boolean;
  kawasaki: boolean;
  m: number;
  vv: number;
}

/** Maekawa and Kawasaki at every inner vertex with folded creases. */
export function localChecks(cp: CreasePattern): VertexCheck[] {
  const arr = arrange(cp);
  const out: VertexCheck[] = [];
  arr.vertices.forEach((v, i) => {
    const es = arr.edges.filter((e) => e.a === i || e.b === i);
    if (es.some((e) => e.assign === 'B')) return;
    const fold = es.filter((e) => e.assign === 'M' || e.assign === 'V' || e.assign === 'U');
    if (!fold.length) return;
    const angs = fold.map((e) => angleOf(sub(arr.vertices[e.a === i ? e.b : e.a], v))).sort((a, b) => a - b);
    let alt = 0;
    for (let k = 0; k < angs.length; k++) {
      const next = k + 1 < angs.length ? angs[k + 1] : angs[0] + 2 * Math.PI;
      alt += (k % 2 ? -1 : 1) * (next - angs[k]);
    }
    const m = fold.filter((e) => e.assign === 'M').length;
    const vv = fold.filter((e) => e.assign === 'V').length;
    const assigned = fold.every((e) => e.assign !== 'U');
    out.push({ v, m, vv, kawasaki: angs.length % 2 === 0 && Math.abs(alt) < 1e-6, maekawa: !assigned || Math.abs(m - vv) === 2 });
  });
  return out;
}

/** The outline of the folded result: the boundary of the union of folded faces, the longest loop. */
export function silhouette(fd: Folded): Vec[] {
  const polys = fd.faces.map((f) => f.folded);
  const segs: [Vec, Vec][] = [];
  for (const p of polys) for (let i = 0; i < p.length; i++) segs.push([p[i], p[(i + 1) % p.length]]);
  const pieces: [Vec, Vec][] = [];
  const seenPiece = new Set<string>();
  segs.forEach((s, i) => {
    const ts = [0, 1];
    const ab = sub(s[1], s[0]);
    const l2 = ab[0] * ab[0] + ab[1] * ab[1];
    segs.forEach((o, j) => {
      if (i === j) return;
      const x = segX(s[0], s[1], o[0], o[1]);
      if (x) ts.push(x.t);
      else
        for (const q of o) {
          const t = ((q[0] - s[0][0]) * ab[0] + (q[1] - s[0][1]) * ab[1]) / l2;
          if (t > 1e-9 && t < 1 - 1e-9 && dist(add(s[0], mul(ab, t)), q) < 1e-7) ts.push(t);
        }
    });
    ts.sort((a, b) => a - b);
    for (let k = 0; k + 1 < ts.length; k++) {
      if (ts[k + 1] - ts[k] < 1e-9) continue;
      const a = add(s[0], mul(sub(s[1], s[0]), ts[k])), b = add(s[0], mul(sub(s[1], s[0]), ts[k + 1]));
      const mid = mul(add(a, b), 0.5);
      const d = sub(b, a), l = Math.hypot(d[0], d[1]);
      const nrm: Vec = [(-d[1] / l) * 1e-6, (d[0] / l) * 1e-6];
      const inL = polys.some((p) => inside(add(mid, nrm), p));
      const inR = polys.some((p) => inside(sub(mid, nrm), p));
      if (inL === inR) continue;
      const piece: [Vec, Vec] = inL ? [a, b] : [b, a]; // keep the inside on the left: ccw outline
      const pk = `${KEY(piece[0])}>${KEY(piece[1])}`;
      if (!seenPiece.has(pk)) { seenPiece.add(pk); pieces.push(piece); }
    }
  });
  // chain pieces into loops
  const byStart = new Map<string, [Vec, Vec][]>();
  for (const p of pieces) byStart.set(KEY(p[0]), [...(byStart.get(KEY(p[0])) ?? []), p]);
  const usedP = new Set<[Vec, Vec]>();
  let best: Vec[] = [];
  for (const p of pieces) {
    if (usedP.has(p)) continue;
    const loop: Vec[] = [];
    let cur: [Vec, Vec] | undefined = p;
    let g = 0;
    while (cur && !usedP.has(cur) && g++ < 10000) {
      usedP.add(cur);
      loop.push(cur[0]);
      cur = (byStart.get(KEY(cur[1])) ?? []).find((x) => !usedP.has(x));
    }
    if (Math.abs(area(loop)) > Math.abs(area(best))) best = loop;
  }
  return simplify(best);
}

/** Drop collinear and duplicate points of a loop. */
export function simplify(loop: Vec[]): Vec[] {
  let pts = loop.filter((p, i) => dist(p, loop[(i + 1) % loop.length]) > 1e-9);
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(cr) < 1e-9) { pts = pts.filter((_, k) => k !== i); changed = true; break; }
    }
  }
  return pts;
}

/** The pattern as a FOLD file (vertices, edges, assignments). */
export function toFold(cp: CreasePattern, creator = 'damn.academy fold.design'): FoldFile {
  const arr = arrange(cp);
  return {
    file_spec: 1.1,
    file_creator: creator,
    frame_classes: ['creasePattern'],
    vertices_coords: arr.vertices.map((v) => [Math.round(v[0] * 1e9) / 1e9, Math.round(v[1] * 1e9) / 1e9] as Vec),
    edges_vertices: arr.edges.map((e) => [e.a, e.b] as [number, number]),
    edges_assignment: arr.edges.map((e) => e.assign),
  };
}

export { centroid };
