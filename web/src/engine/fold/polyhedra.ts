// Polyhedra and unit assembly maps of modular models (§5.4, requests R-P4-1…3
// and P2 request 5).
//
// An assembly names a polyhedron (a name from POLYHEDRA, a Polyhedron object,
// or a compound of placed parts) and a scheme that says where the units sit:
//
//   edge         one unit per edge of a deltahedron: the unit's diagonal lies on the edge and
//                its two halves are sides of the pyramids raised on the two adjacent faces
//                (Sonobe octahedron, icosahedron, the jewel of three units)
//   sonobe-cube  six units, the centre square of each is a face of the cube
//   face-clip    one face unit per face plus one clip per edge over the fin of two strips
//   card-cube    six business cards per cube cell, joint strips between neighbouring cells
//   flower       five petal units per face of a dodecahedron (flower kusudama)
//   ring         units in a flat ring (eight-point star)
//
// Units are numbered in the order of `slots()`; colours are indices into the
// model's `units.colours`. The joints of the map (which unit's tab goes into
// which unit's pocket) drive the colouring checks and the assembly order.

import { bi, type Bi } from '../../core/i18n';

export type Vec3 = [number, number, number];

export interface Polyhedron {
  name: string;
  vertices: Vec3[];
  /** Faces counter-clockwise seen from outside. */
  faces: number[][];
}

export interface Compound {
  name?: string;
  parts: { polyhedron: string | Polyhedron; offset: Vec3 }[];
}

export type Scheme = 'edge' | 'sonobe-cube' | 'face-clip' | 'card-cube' | 'flower' | 'ring';

export type ColouringRule = 'none' | 'three-colour' | 'faces-distinct' | 'neighbours-distinct' | 'no-same-colour-at-vertex';

/**
 * The assembly of a modular model as P2 and P4 write it: AssemblyDef plus the
 * fields of R-P4-1 and R-P4-2 (`data`, `scheme`, `parts`, `hingeAngles`, `cells`).
 */
export interface AssemblySpec {
  polyhedron: string | Polyhedron | Compound;
  slots?: { at: string; colour?: number }[];
  colouring?: ColouringRule;
  /** The polyhedron as data (wins over the name). */
  data?: Polyhedron;
  scheme?: Scheme;
  /** Further unit kinds beyond `units.unit`. */
  parts?: { unit: string; count: number; role: string }[];
  /** Bend of the face units' strips, radians (face-clip). */
  hingeAngles?: number[];
  /** Integer cube positions of a card compound. */
  cells?: Vec3[];
  /** Card compounds: one cover card on every outer face. */
  covered?: boolean;
}

// ── vector helpers ──────────────────────────────────────────────────────────

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec3): number => Math.sqrt(dot(a, a));
const norm = (a: Vec3): Vec3 => mul(a, 1 / (len(a) || 1));
const centroid = (pts: Vec3[]): Vec3 => mul(pts.reduce(add, [0, 0, 0] as Vec3), 1 / pts.length);

export function faceNormal(p: Polyhedron, f: number[]): Vec3 {
  const P = f.map((i) => p.vertices[i]);
  let n: Vec3 = [0, 0, 0];
  for (let i = 0; i < P.length; i++) n = add(n, cross(P[i], P[(i + 1) % P.length]));
  return norm(n);
}

/** Orients every face counter-clockwise seen from outside (normal away from the centre). */
export function orient(p: Polyhedron): Polyhedron {
  const c = centroid(p.vertices);
  return {
    ...p,
    faces: p.faces.map((f) => {
      const n = faceNormal(p, f);
      const fc = centroid(f.map((i) => p.vertices[i]));
      return dot(n, sub(fc, c)) < 0 ? f.slice().reverse() : f;
    }),
  };
}

/** Convex hull faces of a point set whose faces are regular-ish (coplanar groups merged). */
export function hull(name: string, pts: Vec3[]): Polyhedron {
  const faces: number[][] = [];
  const seen = new Set<string>();
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const nrm = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]));
        if (len(nrm) < 1e-9) continue;
        const u = norm(nrm);
        const d = dot(u, pts[i]);
        let pos = 0;
        let neg = 0;
        const on: number[] = [];
        for (let m = 0; m < n; m++) {
          const s = dot(u, pts[m]) - d;
          if (s > 1e-7) pos++;
          else if (s < -1e-7) neg++;
          else on.push(m);
        }
        if (pos && neg) continue;
        const key = on.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        // Order the coplanar points around their centre.
        const c = centroid(on.map((m) => pts[m]));
        const out = pos ? mul(u, -1) : u;
        const e1 = norm(sub(pts[on[0]], c));
        const e2 = cross(out, e1);
        on.sort((a, b) => Math.atan2(dot(sub(pts[a], c), e2), dot(sub(pts[a], c), e1)) - Math.atan2(dot(sub(pts[b], c), e2), dot(sub(pts[b], c), e1)));
        faces.push(on);
      }
  return orient({ name, vertices: pts, faces });
}

/** Scales a polyhedron so its shortest edge is 1. */
export function unitEdge(p: Polyhedron): Polyhedron {
  const E = edgesOf(p);
  const m = Math.min(...E.map(([a, b]) => len(sub(p.vertices[a], p.vertices[b]))));
  return { ...p, vertices: p.vertices.map((v) => mul(v, 1 / m)) };
}

/** Undirected edges, each once, in order of first appearance around the faces. */
export function edgesOf(p: Polyhedron): [number, number][] {
  const out: [number, number][] = [];
  const seen = new Set<string>();
  for (const f of p.faces)
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push([a, b]);
    }
  return out;
}

/** A pyramid on every face (Kleetope), apex at height h(sides) × the face's mean edge. */
export function kleetope(name: string, base: Polyhedron, h: (sides: number) => number): Polyhedron {
  const vertices = base.vertices.slice();
  const faces: number[][] = [];
  for (const f of base.faces) {
    const P = f.map((i) => base.vertices[i]);
    const e = P.reduce((s, v, i) => s + len(sub(P[(i + 1) % P.length], v)), 0) / P.length;
    const apex = add(centroid(P), mul(faceNormal(base, f), h(f.length) * e));
    const ai = vertices.length;
    vertices.push(apex);
    for (let i = 0; i < f.length; i++) faces.push([f[i], f[(i + 1) % f.length], ai]);
  }
  return { name, vertices, faces };
}

/** The dual: one vertex per face centre, one face per vertex. */
export function dual(name: string, p: Polyhedron): Polyhedron {
  const pts = p.faces.map((f) => centroid(f.map((i) => p.vertices[i])));
  return hull(name, pts);
}

const PHI = (1 + Math.sqrt(5)) / 2;

const perms = (a: number, b: number, c: number): Vec3[] => [
  [a, b, c],
  [b, c, a],
  [c, a, b],
];
const signs = (v: Vec3): Vec3[] => {
  const out: Vec3[] = [];
  for (const sx of v[0] ? [1, -1] : [1])
    for (const sy of v[1] ? [1, -1] : [1]) for (const sz of v[2] ? [1, -1] : [1]) out.push([v[0] * sx, v[1] * sy, v[2] * sz]);
  return out;
};

/** The height of a Sonobe pyramid on a triangle of unit edge (right angles at the apex). */
export const SONOBE_H = 1 / Math.sqrt(6);

export const POLYHEDRA: Record<string, () => Polyhedron> = {
  tetrahedron: () => unitEdge(hull('tetrahedron', [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]])),
  cube: () => unitEdge(hull('cube', signs([1, 1, 1]))),
  octahedron: () => unitEdge(hull('octahedron', [...signs([1, 0, 0]), ...signs([0, 1, 0]), ...signs([0, 0, 1])])),
  icosahedron: () => unitEdge(hull('icosahedron', perms(0, 1, PHI).flatMap(signs))),
  dodecahedron: () => unitEdge(hull('dodecahedron', [...signs([1, 1, 1]), ...perms(0, 1 / PHI, PHI).flatMap(signs)])),
  'triangular-bipyramid': () => unitEdge(hull('triangular-bipyramid', [[1, 0, 0], [-0.5, Math.sqrt(3) / 2, 0], [-0.5, -Math.sqrt(3) / 2, 0], [0, 0, Math.sqrt(2 / 3) * Math.sqrt(3)], [0, 0, -Math.sqrt(2 / 3) * Math.sqrt(3)]])),
  /** Two triangles back to back: the base of the three-unit Sonobe jewel. */
  'dihedron-3': () => ({ name: 'dihedron-3', vertices: [[1 / Math.sqrt(3), 0, 0], [-0.5 / Math.sqrt(3), 0.5, 0], [-0.5 / Math.sqrt(3), -0.5, 0]], faces: [[0, 1, 2], [0, 2, 1]] }),
  'pentakis-dodecahedron': () => {
    const d = POLYHEDRA.dodecahedron();
    const r = len(d.vertices[0]);
    // Apexes on the circumsphere of the dodecahedron: the 90-edge base of the Sonobe ball.
    const k = kleetope('pentakis-dodecahedron', d, () => 0);
    const verts = k.vertices.map((v, i) => (i >= d.vertices.length ? mul(norm(v), r) : v));
    return unitEdge({ ...k, vertices: verts });
  },
  cuboctahedron: () => unitEdge(hull('cuboctahedron', [...signs([1, 1, 0]), ...signs([1, 0, 1]), ...signs([0, 1, 1])])),
  'stella-octangula': () => kleetope('stella-octangula', POLYHEDRA.octahedron(), () => Math.sqrt(2 / 3)),
};

/** Named assemblies of P2 request 5. */
export const ASSEMBLIES: Record<string, { polyhedron: string; scheme: Scheme; units: number }> = {
  'sonobe-3': { polyhedron: 'dihedron-3', scheme: 'edge', units: 3 },
  'sonobe-6': { polyhedron: 'cube', scheme: 'sonobe-cube', units: 6 },
  'sonobe-12': { polyhedron: 'octahedron', scheme: 'edge', units: 12 },
  'sonobe-30': { polyhedron: 'icosahedron', scheme: 'edge', units: 30 },
  'sonobe-90': { polyhedron: 'pentakis-dodecahedron', scheme: 'edge', units: 90 },
  'kusudama-12x5': { polyhedron: 'dodecahedron', scheme: 'flower', units: 60 },
  'ring-8': { polyhedron: 'ring-8', scheme: 'ring', units: 8 },
};

/** Merges the parts of a compound; faces shared by two touching parts are dropped. */
export function compound(c: Compound): Polyhedron {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const at = (v: Vec3) => {
    const i = vertices.findIndex((w) => len(sub(v, w)) < 1e-6);
    if (i >= 0) return i;
    vertices.push(v);
    return vertices.length - 1;
  };
  for (const part of c.parts) {
    const p = resolvePolyhedron(part.polyhedron);
    for (const f of p.faces) faces.push(f.map((i) => at(add(p.vertices[i], part.offset))));
  }
  const key = (f: number[]) => f.slice().sort((a, b) => a - b).join(',');
  const count = new Map<string, number>();
  for (const f of faces) count.set(key(f), (count.get(key(f)) ?? 0) + 1);
  return { name: c.name ?? 'compound', vertices, faces: faces.filter((f) => count.get(key(f)) === 1) };
}

export function resolvePolyhedron(p: string | Polyhedron | Compound): Polyhedron {
  if (typeof p !== 'string') return 'parts' in p ? compound(p) : p;
  const named = ASSEMBLIES[p];
  const name = named ? named.polyhedron : p;
  if (name === 'ring-8') return ringBase(8);
  const make = POLYHEDRA[name];
  if (!make) throw new Error(`polyhedra: unknown polyhedron "${p}"`);
  return make();
}

function ringBase(n: number): Polyhedron {
  const vertices: Vec3[] = [];
  for (let i = 0; i < n; i++) vertices.push([Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n), 0]);
  return { name: `ring-${n}`, vertices, faces: [vertices.map((_, i) => i)] };
}

// ── slots and joints ────────────────────────────────────────────────────────

export interface Slot {
  /** 'e3' edge, 'f2' face, 'c1.f4' face 4 of cube cell 1, 'f0.p2' petal 2 of face 0, 'r5' ring place. */
  at: string;
  /** The unit kind's role: 'edge', 'face', 'clip', 'cube', 'joint', 'petal', 'ring'. */
  role: string;
  /** The unit body in place, as triangles. */
  tris: [Vec3, Vec3, Vec3][];
  centre: Vec3;
  /** Direction the unit flies in from. */
  normal: Vec3;
}

export interface AssemblyMap {
  polyhedron: Polyhedron;
  scheme: Scheme;
  slots: Slot[];
  /** Tab of unit a goes into the pocket of unit b. */
  joints: [number, number][];
  /** Groups whose colours must differ under 'faces-distinct' (units around a face or vertex). */
  groups: number[][];
  /** Units meeting at each vertex. */
  vertexGroups: number[][];
}

function inferScheme(spec: AssemblySpec, p: Polyhedron): Scheme {
  if (spec.scheme) return spec.scheme;
  if (typeof spec.polyhedron === 'string' && ASSEMBLIES[spec.polyhedron]) return ASSEMBLIES[spec.polyhedron].scheme;
  if (spec.cells) return 'card-cube';
  return p.faces.every((f) => f.length === 3) ? 'edge' : 'face-clip';
}

/** The assembly map of a spec: unit slots, tab-pocket joints, colouring groups. */
export function assemblyMap(spec: AssemblySpec): AssemblyMap {
  const p = orient(spec.data ?? resolvePolyhedron(spec.polyhedron));
  const scheme = inferScheme(spec, p);
  switch (scheme) {
    case 'edge':
      return edgeMap(p);
    case 'sonobe-cube':
      return faceMap(p, scheme, false);
    case 'face-clip':
      return faceMap(p, scheme, true);
    case 'card-cube':
      return cardMap(spec.cells ?? [[0, 0, 0]], !!spec.covered);
    case 'flower':
      return flowerMap(p);
    case 'ring':
      return ringMap(p.vertices.length);
  }
}

function edgeMap(p: Polyhedron): AssemblyMap {
  const E = edgesOf(p);
  const ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const index = new Map(E.map(([a, b], i) => [ek(a, b), i]));
  const apex = p.faces.map((f) => {
    const P = f.map((i) => p.vertices[i]);
    const e = P.reduce((s, v, i) => s + len(sub(P[(i + 1) % P.length], v)), 0) / P.length;
    return add(centroid(P), mul(faceNormal(p, f), SONOBE_H * e));
  });
  const facesOfEdge = E.map(() => [] as number[]);
  const groups: number[][] = [];
  const joints: [number, number][] = [];
  p.faces.forEach((f, fi) => {
    const around: number[] = [];
    for (let i = 0; i < f.length; i++) {
      const e = index.get(ek(f[i], f[(i + 1) % f.length]))!;
      facesOfEdge[e].push(fi);
      around.push(e);
    }
    groups.push(around);
    // Each unit's tab on this face goes into the pocket of the next unit around it.
    for (let i = 0; i < around.length; i++) joints.push([around[i], around[(i + 1) % around.length]]);
  });
  const slots: Slot[] = E.map(([a, b], i) => {
    const A = p.vertices[a], B = p.vertices[b];
    const tris = facesOfEdge[i].map((fi, k) => (k === 0 ? [A, B, apex[fi]] : [B, A, apex[fi]]) as [Vec3, Vec3, Vec3]);
    const centre = mul(add(A, B), 0.5);
    return { at: `e${i}`, role: 'edge', tris, centre, normal: norm(centre) };
  });
  return { polyhedron: p, scheme: 'edge', slots, joints, groups, vertexGroups: vertexGroupsOf(p, E.map((e) => e)) };
}

function vertexGroupsOf(p: Polyhedron, elems: [number, number][] | number[][]): number[][] {
  return p.vertices.map((_, v) => elems.flatMap((el, i) => ((el as number[]).includes(v) ? [i] : [])));
}

function faceMap(p: Polyhedron, scheme: Scheme, clips: boolean): AssemblyMap {
  const E = edgesOf(p);
  const ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const facesOfEdge = new Map<string, number[]>();
  p.faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      const k = ek(f[i], f[(i + 1) % f.length]);
      facesOfEdge.set(k, [...(facesOfEdge.get(k) ?? []), fi]);
    }
  });
  const slots: Slot[] = p.faces.map((f, fi) => {
    const P = f.map((i) => p.vertices[i]);
    const c = centroid(P);
    const tris = P.map((v, i) => [c, v, P[(i + 1) % P.length]] as [Vec3, Vec3, Vec3]);
    return { at: `f${fi}`, role: 'face', tris, centre: c, normal: faceNormal(p, f) };
  });
  const joints: [number, number][] = [];
  E.forEach(([a, b], ei) => {
    const fs = facesOfEdge.get(ek(a, b)) ?? [];
    if (fs.length < 2) return;
    if (clips) {
      const A = p.vertices[a], B = p.vertices[b];
      const out = norm(add(slots[fs[0]].normal, slots[fs[1]].normal));
      const fin = mul(out, 0.15 * len(sub(A, B)));
      const ci = slots.length;
      slots.push({ at: `e${ei}`, role: 'clip', tris: [[A, B, add(B, fin)], [A, add(B, fin), add(A, fin)]], centre: add(mul(add(A, B), 0.5), mul(fin, 0.5)), normal: out });
      joints.push([fs[0], ci], [fs[1], ci]);
    } else joints.push([fs[0], fs[1]]);
  });
  const faceCount = p.faces.length;
  const vertexGroups = p.vertices.map((_, v) => p.faces.flatMap((f, fi) => (f.includes(v) ? [fi] : [])));
  // faces-distinct for face units means: units meeting at a vertex differ (a cube in three colours).
  return { polyhedron: p, scheme, slots, joints, groups: clips ? [] : vertexGroups, vertexGroups: vertexGroups.map((g) => g.filter((i) => i < faceCount)) };
}

/** Height step of joint strips above the outer face they lie on (cover cards go above all of them). */
const STRIP_LIFT = 0.01;

function cardMap(cells: Vec3[], covered = false): AssemblyMap {
  const has = (c: Vec3) => cells.some((d) => d[0] === c[0] && d[1] === c[1] && d[2] === c[2]);
  const dirs: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const slots: Slot[] = [];
  const joints: [number, number][] = [];
  const cube = POLYHEDRA.cube();
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  cells.forEach((c, ci) => {
    const base = slots.length;
    dirs.forEach((d, di) => {
      // A card's body is the face of the cell in direction d.
      const ctr = add(c, mul(d, 0.5));
      const u: Vec3 = d[0] ? [0, 1, 0] : [1, 0, 0];
      const w = cross(d, u);
      const q = (s: number, t: number) => add(ctr, add(mul(u, s * 0.5), mul(w, t * 0.5)));
      slots.push({ at: `c${ci}.f${di}`, role: 'cube', tris: [[q(-1, -1), q(1, -1), q(1, 1)], [q(-1, -1), q(1, 1), q(-1, 1)]], centre: ctr, normal: d });
      if (!has(add(c, d))) {
        const vi = vertices.length;
        vertices.push(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1));
        faces.push([vi, vi + 1, vi + 2, vi + 3]);
      }
    });
    // The cards of one cube lock into the cards on the four neighbouring faces.
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) if (Math.floor(a / 2) !== Math.floor(b / 2)) joints.push([base + a, base + b]);
  });
  // Joint strips: across each seam, one strip on every plane where both cubes have an outer
  // face side by side; it lies under the flaps of the two cards on that plane.
  cells.forEach((c, ci) =>
    dirs.forEach((d, di) => {
      const n = add(c, d);
      const nj = cells.findIndex((x) => x[0] === n[0] && x[1] === n[1] && x[2] === n[2]);
      if (nj <= ci) return;
      dirs.forEach((u, ui) => {
        if (Math.floor(ui / 2) === Math.floor(di / 2)) return;
        if (has(add(c, u)) || has(add(n, u))) return;
        // Strips of seams in different directions cross on a plane where a cube has two
        // neighbours: they lie at different heights, one above the other.
        const lift = STRIP_LIFT * (1 + Math.floor(di / 2));
        const centre = add(add(c, mul(d, 0.5)), mul(u, 0.5 + lift));
        const w = cross(d, u);
        // Inset by more than the lift, so strips on two planes meeting at an inner edge stay apart.
        const half = 0.5 - 2 * lift;
        const q = (s: number, t: number) => add(centre, add(mul(d, s * 0.25), mul(w, t * half)));
        const ji = slots.length;
        slots.push({ at: `j${ci}-${nj}.f${ui}`, role: 'joint', tris: [[q(-1, -1), q(1, -1), q(1, 1)], [q(-1, -1), q(1, 1), q(-1, 1)]], centre, normal: u });
        joints.push([ci * 6 + ui, ji], [nj * 6 + ui, ji]);
      });
    }),
  );
  // Cover cards: one on every outer face, over the cube card there.
  if (covered)
    cells.forEach((c, ci) =>
      dirs.forEach((d, di) => {
        if (has(add(c, d))) return;
        const ctr = add(c, mul(d, 0.5 + 4 * STRIP_LIFT));
        const u: Vec3 = d[0] ? [0, 1, 0] : [1, 0, 0];
        const w = cross(d, u);
        // Inset as the strips are: covers on two faces meeting at an inner edge stay apart.
        const half = 0.5 - 8 * STRIP_LIFT;
        const q = (s: number, t: number) => add(ctr, add(mul(u, s * half), mul(w, t * half)));
        const vi = slots.length;
        slots.push({ at: `c${ci}.f${di}.cover`, role: 'cover', tris: [[q(-1, -1), q(1, -1), q(1, 1)], [q(-1, -1), q(1, 1), q(-1, 1)]], centre: ctr, normal: d });
        joints.push([ci * 6 + di, vi]);
      }),
    );
  void cube;
  return { polyhedron: { name: 'card-compound', vertices, faces }, scheme: 'card-cube', slots, joints, groups: [], vertexGroups: [] };
}

/** How far a petal's axis rises from the face towards the outside, radians. */
const PETAL_TILT = (40 * Math.PI) / 180;
/** Half the opening angle of a petal cone: five cones round a flower touch along their sides. */
const PETAL_HALF = (26 * Math.PI) / 180;
const PETAL_SIDES = 12;

/**
 * One petal of a flower kusudama as it is after gluing: an open cone whose tip sits at the
 * flower's centre `c` and whose mouth opens outwards, towards the middle `m` of the face's
 * edge and up along the face normal `n`. Five such cones glued side by side make the flower.
 */
function petalCone(c: Vec3, n: Vec3, m: Vec3): [Vec3, Vec3, Vec3][] {
  const radial = norm(sub(m, c));
  const axis = norm(add(mul(radial, Math.cos(PETAL_TILT)), mul(n, Math.sin(PETAL_TILT))));
  const length = 1.15 * len(sub(m, c));
  const r = length * Math.tan(PETAL_HALF);
  const u = norm(cross(axis, n));
  const v = cross(axis, u);
  const mouth = add(c, mul(axis, length));
  const rim = Array.from({ length: PETAL_SIDES }, (_, j) => {
    const a = (2 * Math.PI * j) / PETAL_SIDES;
    return add(mouth, add(mul(u, r * Math.cos(a)), mul(v, r * Math.sin(a))));
  });
  return rim.map((q, j) => [c, q, rim[(j + 1) % PETAL_SIDES]] as [Vec3, Vec3, Vec3]);
}

function flowerMap(p: Polyhedron): AssemblyMap {
  const slots: Slot[] = [];
  const joints: [number, number][] = [];
  const groups: number[][] = [];
  const petalsOf: number[][] = [];
  p.faces.forEach((f, fi) => {
    const P = f.map((i) => p.vertices[i]);
    const c = centroid(P);
    const n = faceNormal(p, f);
    const ids: number[] = [];
    for (let i = 0; i < f.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length];
      const m = mul(add(A, B), 0.5);
      ids.push(slots.length);
      const axis = norm(add(mul(norm(sub(m, c)), Math.cos(PETAL_TILT)), mul(n, Math.sin(PETAL_TILT))));
      slots.push({ at: `f${fi}.p${i}`, role: 'petal', tris: petalCone(c, n, m), centre: add(c, mul(axis, 0.6 * len(sub(m, c)))), normal: axis });
    }
    petalsOf.push(ids);
    groups.push(ids);
    for (let i = 0; i < ids.length; i++) joints.push([ids[i], ids[(i + 1) % ids.length]]);
  });
  // Flowers are glued at the petals that face each other across an edge.
  const E = edgesOf(p);
  E.forEach(([a, b]) => {
    const touching: number[] = [];
    p.faces.forEach((f, fi) => {
      for (let i = 0; i < f.length; i++) {
        const x = f[i], y = f[(i + 1) % f.length];
        if ((x === a && y === b) || (x === b && y === a)) touching.push(petalsOf[fi][i]);
      }
    });
    if (touching.length === 2) joints.push([touching[0], touching[1]]);
  });
  return { polyhedron: p, scheme: 'flower', slots, joints, groups, vertexGroups: [] };
}

function ringMap(n: number): AssemblyMap {
  const slots: Slot[] = [];
  const joints: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n;
    const A: Vec3 = [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0];
    const B: Vec3 = [Math.cos(b) * 0.4, Math.sin(b) * 0.4, 0];
    const T: Vec3 = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
    slots.push({ at: `r${i}`, role: 'ring', tris: [[[0, 0, 0], A, B], [A, T, B]], centre: mul(add(A, B), 0.6), normal: [0, 0, 1] });
    joints.push([i, (i + 1) % n]);
  }
  return { polyhedron: ringBase(n), scheme: 'ring', slots, joints, groups: [], vertexGroups: [] };
}

// ── checks ──────────────────────────────────────────────────────────────────

export interface ColouringResult {
  ok: boolean;
  /** Pairs of units with the same colour that the rule forbids. */
  clashes: [number, number][];
  message: Bi;
}

/** Checks a colouring (colour index per unit, in slot order) against a rule. */
export function checkColouring(map: AssemblyMap, colours: (number | undefined)[], rule: ColouringRule, maxColours?: number): ColouringResult {
  const clashes: [number, number][] = [];
  const pairsIn = (groups: number[][]) => {
    for (const g of groups)
      for (let i = 0; i < g.length; i++)
        for (let j = i + 1; j < g.length; j++) if (colours[g[i]] !== undefined && colours[g[i]] === colours[g[j]]) clashes.push([g[i], g[j]]);
  };
  const missing = map.slots.some((s, i) => (s.role === 'edge' || s.role === 'face' || s.role === 'petal' || s.role === 'ring' || s.role === 'cube') && colours[i] === undefined);
  if (rule === 'faces-distinct' || rule === 'three-colour') pairsIn(map.groups.length ? map.groups : map.vertexGroups);
  else if (rule === 'no-same-colour-at-vertex') pairsIn(map.vertexGroups);
  else if (rule === 'neighbours-distinct') {
    // Through a clip or a joint strip: the two units held by it are neighbours.
    const held = new Map<number, number[]>();
    for (const [a, b] of map.joints) {
      const rb = map.slots[b].role;
      if (rb === 'clip' || rb === 'joint') held.set(b, [...(held.get(b) ?? []), a]);
      else if (colours[a] !== undefined && colours[a] === colours[b]) clashes.push([a, b]);
    }
    for (const g of held.values()) pairsIn([g]);
  }
  const used = new Set(colours.filter((c) => c !== undefined)).size;
  const tooMany = (rule === 'three-colour' && used > 3) || (maxColours !== undefined && used > maxColours);
  const ok = !missing && !clashes.length && !tooMany;
  const message = missing
    ? bi('Не у всех модулей выбран цвет.', 'Not every unit has a colour yet.')
    : tooMany
      ? bi(`Правило разрешает не больше ${rule === 'three-colour' ? 3 : maxColours} цветов, а в раскраске их ${used}.`, `${used} colours are used, but only ${rule === 'three-colour' ? 3 : maxColours} are allowed.`)
      : clashes.length
        ? bi(
            `Модули ${clashes[0][0] + 1} и ${clashes[0][1] + 1} одного цвета, хотя правило требует, чтобы они различались.`,
            `Units ${clashes[0][0] + 1} and ${clashes[0][1] + 1} have the same colour, but the rule needs them to differ.`,
          )
        : bi('Раскраска соответствует правилу.', 'The colouring follows the rule.');
  return { ok, clashes, message };
}

/** A valid colouring with at most k colours by backtracking (null when there is none). */
export function findColouring(map: AssemblyMap, rule: ColouringRule, k: number): number[] | null {
  const n = map.slots.length;
  const conflicts: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  const link = (g: number[]) => {
    for (const a of g) for (const b of g) if (a !== b) conflicts[a].add(b);
  };
  if (rule === 'faces-distinct' || rule === 'three-colour') (map.groups.length ? map.groups : map.vertexGroups).forEach(link);
  else if (rule === 'no-same-colour-at-vertex') map.vertexGroups.forEach(link);
  else if (rule === 'neighbours-distinct') {
    const held = new Map<number, number[]>();
    for (const [a, b] of map.joints) {
      const rb = map.slots[b].role;
      if (rb === 'clip' || rb === 'joint') held.set(b, [...(held.get(b) ?? []), a]);
      else link([a, b]);
    }
    held.forEach(link);
  }
  const col = new Array<number>(n).fill(-1);
  const order = [...Array(n).keys()].sort((a, b) => conflicts[b].size - conflicts[a].size);
  let budget = 200000;
  const go = (i: number): boolean => {
    if (i === order.length) return true;
    if (--budget < 0) return false;
    const u = order[i];
    for (let c = 0; c < k; c++) {
      let okc = true;
      for (const v of conflicts[u]) if (col[v] === c) okc = false;
      if (!okc) continue;
      col[u] = c;
      if (go(i + 1)) return true;
    }
    col[u] = -1;
    return false;
  };
  return go(0) ? col : null;
}

/**
 * The colour of each unit in an assembly picture. Colours given per slot win;
 * otherwise, when a rule is asked for (the widget's `colouring`, else the
 * spec's), the units get a colouring that follows it, with three colours for
 * 'three-colour' and the palette's size for the other rules; without a rule,
 * or when the rule cannot be met, the palette cycles in slot order.
 */
export function assemblyColours(map: AssemblyMap, spec: AssemblySpec, paletteSize: number, rule?: ColouringRule): number[] {
  const cycle = map.slots.map((_, i) => i % paletteSize);
  if (map.slots.every((_, i) => spec.slots?.[i]?.colour !== undefined)) return map.slots.map((_, i) => spec.slots![i].colour!);
  const r = rule ?? spec.colouring;
  const found = r && r !== 'none' ? findColouring(map, r, r === 'three-colour' ? Math.min(3, paletteSize) : paletteSize) : null;
  return map.slots.map((_, i) => spec.slots?.[i]?.colour ?? found?.[i] ?? cycle[i]);
}

/** Pairs of units whose bodies pass through each other (touching at shared edges and corners is allowed). */
export function unitCollisions(map: AssemblyMap): [number, number][] {
  const out: [number, number][] = [];
  const shrunk = map.slots.map((s) =>
    s.tris.map((t) => {
      const c = centroid(t);
      return t.map((v) => add(c, mul(sub(v, c), 0.98))) as [Vec3, Vec3, Vec3];
    }),
  );
  for (let a = 0; a < shrunk.length; a++)
    for (let b = a + 1; b < shrunk.length; b++) {
      if (len(sub(map.slots[a].centre, map.slots[b].centre)) > 3) continue;
      if (shrunk[a].some((ta) => shrunk[b].some((tb) => trisCross(ta, tb)))) out.push([a, b]);
    }
  return out;
}

function trisCross(a: [Vec3, Vec3, Vec3], b: [Vec3, Vec3, Vec3]): boolean {
  for (let i = 0; i < 3; i++) if (segTri(a[i], a[(i + 1) % 3], b) || segTri(b[i], b[(i + 1) % 3], a)) return true;
  return false;
}

/** Does segment pq cross the interior of triangle t (Möller–Trumbore)? */
function segTri(p: Vec3, q: Vec3, t: [Vec3, Vec3, Vec3]): boolean {
  const d = sub(q, p);
  const e1 = sub(t[1], t[0]), e2 = sub(t[2], t[0]);
  const h = cross(d, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return false;
  const f = 1 / det;
  const s = sub(p, t[0]);
  const u = f * dot(s, h);
  if (u <= 1e-6 || u >= 1 - 1e-6) return false;
  const qv = cross(s, e1);
  const v = f * dot(d, qv);
  if (v <= 1e-6 || u + v >= 1 - 1e-6) return false;
  const w = f * dot(e2, qv);
  return w > 1e-6 && w < 1 - 1e-6;
}

export interface AssemblyStep {
  unit: number;
  /** The unit already in place whose pocket takes this unit's tab (none for the first). */
  into: number | null;
  say: Bi;
}

/** Assembly order: breadth first over the joints from unit 0, each unit joined to one already placed. */
export function assemblySteps(map: AssemblyMap): AssemblyStep[] {
  const n = map.slots.length;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of map.joints) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const placed = new Array<boolean>(n).fill(false);
  const steps: AssemblyStep[] = [];
  const queue: number[] = [];
  for (let s = 0; s < n; s++) {
    if (placed[s]) continue;
    placed[s] = true;
    queue.push(s);
    steps.push({ unit: s, into: null, say: bi(`Возьмите модуль ${s + 1}: с него начинается сборка.`, `Take unit ${s + 1}: the assembly starts with it.`) });
    while (queue.length) {
      const u = queue.shift()!;
      for (const v of adj[u]) {
        if (placed[v]) continue;
        placed[v] = true;
        queue.push(v);
        const role = map.slots[v].role;
        steps.push({
          unit: v,
          into: u,
          say:
            role === 'clip'
              ? bi(`Наденьте скрепку ${v + 1} на ребро, где сошлись полосы граней, рядом с модулем ${u + 1}.`, `Slide clip ${v + 1} over the fin where the strips of two faces meet, next to unit ${u + 1}.`)
              : bi(`Вставьте клапан модуля ${v + 1} в кармашек модуля ${u + 1}.`, `Insert the tab of unit ${v + 1} into the pocket of unit ${u + 1}.`),
        });
      }
    }
  }
  return steps;
}

/** Dihedral angle (radians, interior) at every edge of a polyhedron, keyed "a,b" with a < b. */
export function dihedrals(p: Polyhedron): Map<string, number> {
  const ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const normals = new Map<string, Vec3[]>();
  for (const f of p.faces) {
    const n = faceNormal(p, f);
    for (let i = 0; i < f.length; i++) {
      const k = ek(f[i], f[(i + 1) % f.length]);
      normals.set(k, [...(normals.get(k) ?? []), n]);
    }
  }
  const out = new Map<string, number>();
  for (const [k, ns] of normals) if (ns.length === 2) out.set(k, Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(ns[0], ns[1])))));
  return out;
}
