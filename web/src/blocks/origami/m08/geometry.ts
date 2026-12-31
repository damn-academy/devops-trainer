// Polyhedra of module 8 «Модульные многогранники» as data: vertices and faces
// for the five Platonic solids, the eight convex deltahedra, the Archimedean
// solids the course folds from face units, the stellated forms and the cube
// compounds of the business-card models. The module's models pass these
// objects to `fold.assembly` (request R-P4-1 in arts/origami/build/
// requests.md), and the module's own live model (m08/solids) draws them.
//
// Every polyhedron is scaled to unit edge length. Convex bodies are built from
// their vertex sets by a small exact convex hull; stellated bodies and Sonobe
// bodies by raising a pyramid on every face (a Kleetope). Faces are listed
// counter-clockwise as seen from outside.

export type Vec3 = [number, number, number];

export interface Polyhedron {
  name: string;
  vertices: Vec3[];
  faces: number[][];
}

const EPS = 1e-7;
const PHI = (1 + Math.sqrt(5)) / 2;

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: Vec3): number => Math.sqrt(dot(a, a));
export const norm = (a: Vec3): Vec3 => mul(a, 1 / len(a));

export function centroid(pts: Vec3[]): Vec3 {
  return mul(pts.reduce((s, p) => add(s, p), [0, 0, 0] as Vec3), 1 / pts.length);
}

/** All sign combinations of the non-zero coordinates of p. */
function signs(p: Vec3): Vec3[] {
  let out: Vec3[] = [[p[0], p[1], p[2]]];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(p[i]) < EPS) continue;
    out = out.flatMap((q) => {
      const r = [...q] as Vec3;
      r[i] = -r[i];
      return [q, r];
    });
  }
  return out;
}

const cyclic = (p: Vec3): Vec3[] => [p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]];
const allPerms = (p: Vec3): Vec3[] => [
  [p[0], p[1], p[2]], [p[0], p[2], p[1]], [p[1], p[0], p[2]],
  [p[1], p[2], p[0]], [p[2], p[0], p[1]], [p[2], p[1], p[0]],
];

function unique(pts: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (const p of pts) if (!out.some((q) => len(sub(p, q)) < 1e-6)) out.push(p);
  return out;
}

const evenSigned = (seeds: Vec3[], perm: (p: Vec3) => Vec3[]): Vec3[] => unique(seeds.flatMap(perm).flatMap(signs));

/** Orders the vertex indices of one face counter-clockwise about the outward normal n. */
function orderFace(vs: Vec3[], idx: number[], n: Vec3): number[] {
  const c = centroid(idx.map((i) => vs[i]));
  const u = norm(sub(vs[idx[0]], c));
  const v = cross(n, u);
  return [...idx].sort((a, b) => {
    const pa = sub(vs[a], c);
    const pb = sub(vs[b], c);
    return Math.atan2(dot(pa, v), dot(pa, u)) - Math.atan2(dot(pb, v), dot(pb, u));
  });
}

/**
 * Convex hull of a small point set: every plane through three points that has
 * all points on one side is a face plane; coplanar points are merged into one
 * face. Exact enough for the vertex sets here (at most 60 points).
 */
export function hull(name: string, pts: Vec3[]): Polyhedron {
  const vs = unique(pts);
  const c = centroid(vs);
  const planes: { n: Vec3; d: number }[] = [];
  const faces: number[][] = [];
  for (let i = 0; i < vs.length; i++)
    for (let j = i + 1; j < vs.length; j++)
      for (let k = j + 1; k < vs.length; k++) {
        let n = cross(sub(vs[j], vs[i]), sub(vs[k], vs[i]));
        if (len(n) < EPS) continue;
        n = norm(n);
        if (dot(n, sub(vs[i], c)) < 0) n = mul(n, -1);
        const d = dot(n, vs[i]);
        if (planes.some((p) => len(sub(p.n, n)) < 1e-6 && Math.abs(p.d - d) < 1e-6)) continue;
        if (vs.some((p) => dot(n, p) - d > 1e-6)) continue;
        planes.push({ n, d });
        const on = vs.map((p, idx) => [p, idx] as const).filter(([p]) => Math.abs(dot(n, p) - d) < 1e-6).map(([, idx]) => idx);
        faces.push(orderFace(vs, on, n));
      }
  return scaleToUnitEdge({ name, vertices: vs, faces });
}

/** Unique undirected edges as index pairs. */
export function edges(p: Polyhedron): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const f of p.faces)
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(a < b ? [a, b] : [b, a]);
      }
    }
  return out;
}

export function counts(p: Polyhedron): { V: number; E: number; F: number } {
  return { V: p.vertices.length, E: edges(p).length, F: p.faces.length };
}

/** The shortest edge becomes 1. */
export function scaleToUnitEdge(p: Polyhedron): Polyhedron {
  const e = Math.min(...edges(p).map(([a, b]) => len(sub(p.vertices[a], p.vertices[b]))));
  return { ...p, vertices: p.vertices.map((v) => mul(v, 1 / e)) };
}

export function faceNormal(p: Polyhedron, f: number[]): Vec3 {
  const vs = f.map((i) => p.vertices[i]);
  let n: Vec3 = [0, 0, 0];
  for (let i = 0; i < vs.length; i++) n = add(n, cross(vs[i], vs[(i + 1) % vs.length]));
  return norm(n);
}

/** Interior dihedral angle in degrees at every edge, keyed "a-b". */
export function dihedrals(p: Polyhedron): Map<string, number> {
  const byEdge = new Map<string, number[]>();
  p.faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      byEdge.set(key, [...(byEdge.get(key) ?? []), fi]);
    }
  });
  const out = new Map<string, number>();
  for (const [key, fs] of byEdge) {
    if (fs.length !== 2) continue;
    const n1 = faceNormal(p, p.faces[fs[0]]);
    const n2 = faceNormal(p, p.faces[fs[1]]);
    const [a, b] = key.split('-').map(Number);
    // Sign: is the second face bent towards the inside (convex edge) or outside?
    const mid = mul(add(p.vertices[a], p.vertices[b]), 0.5);
    const c2 = centroid(p.faces[fs[1]].map((i) => p.vertices[i]));
    const convex = dot(n1, sub(c2, mid)) < 1e-9;
    const between = (Math.acos(Math.max(-1, Math.min(1, dot(n1, n2)))) * 180) / Math.PI;
    out.set(key, convex ? 180 - between : 180 + between);
  }
  return out;
}

/**
 * Raises a pyramid on every face (a Kleetope): the apex sits on the face's
 * normal through its centroid at height `h(face)` in edge units.
 */
export function kleetope(name: string, base: Polyhedron, h: (sides: number) => number): Polyhedron {
  const vertices = [...base.vertices];
  const faces: number[][] = [];
  for (const f of base.faces) {
    const apex = add(centroid(f.map((i) => base.vertices[i])), mul(faceNormal(base, f), h(f.length)));
    const ai = vertices.push(apex) - 1;
    for (let i = 0; i < f.length; i++) faces.push([f[i], f[(i + 1) % f.length], ai]);
  }
  return { name, vertices, faces };
}

/** The dual: face centroids pushed onto the midsphere's polar, kept simple — centroids, faces around each vertex. */
export function dual(name: string, p: Polyhedron): Polyhedron {
  const cs = p.faces.map((f) => centroid(f.map((i) => p.vertices[i])));
  return hull(name, cs);
}

/** Circumradius of a regular n-gon with unit edge. */
const circum = (n: number) => 1 / (2 * Math.sin(Math.PI / n));

/** Height of the Sonobe pyramid: three mutually perpendicular faces over a unit equilateral triangle. */
export const SONOBE_H = 1 / Math.sqrt(6);

function bipyramid(name: string, n: number): Polyhedron {
  const R = circum(n);
  const h = Math.sqrt(1 - R * R);
  const ring: Vec3[] = Array.from({ length: n }, (_, i) => [R * Math.cos((2 * Math.PI * i) / n), R * Math.sin((2 * Math.PI * i) / n), 0]);
  return hull(name, [...ring, [0, 0, h], [0, 0, -h]]);
}

function snubDisphenoid(): Polyhedron {
  // q: the positive root of 2q³ + 11q² + 4q − 1 = 0 (Wikipedia, Snub disphenoid), edge 2.
  let q = 0.169;
  for (let i = 0; i < 50; i++) q -= (2 * q ** 3 + 11 * q ** 2 + 4 * q - 1) / (6 * q ** 2 + 22 * q + 4);
  const r = Math.sqrt(q);
  const s = Math.sqrt((1 - q) / (2 * q));
  const t = Math.sqrt(2 - 2 * q);
  return hull('snub-disphenoid', [[t, r, 0], [-t, r, 0], [0, -r, t], [0, -r, -t], [1, -s, 0], [-1, -s, 0], [0, s, 1], [0, s, -1]]);
}

function triaugmentedPrism(): Polyhedron {
  const R = circum(3);
  const tri: Vec3[] = [0, 1, 2].map((i) => [R * Math.cos((2 * Math.PI * i) / 3), R * Math.sin((2 * Math.PI * i) / 3), 0]);
  const prism: Vec3[] = [...tri.map((p): Vec3 => [p[0], p[1], 0.5]), ...tri.map((p): Vec3 => [p[0], p[1], -0.5])];
  const apexes: Vec3[] = [0, 1, 2].map((i) => {
    const m = mul(add(tri[i], tri[(i + 1) % 3]), 0.5);
    return add(m, mul(norm(m), Math.SQRT1_2));
  });
  return hull('triaugmented-triangular-prism', [...prism, ...apexes]);
}

function gyroelongatedSquareBipyramid(): Polyhedron {
  const R = Math.SQRT1_2;
  const h = Math.sqrt(1 - (1 - Math.cos(Math.PI / 4)));
  const top: Vec3[] = [0, 1, 2, 3].map((i) => [R * Math.cos((Math.PI * i) / 2), R * Math.sin((Math.PI * i) / 2), h / 2]);
  const bottom: Vec3[] = [0, 1, 2, 3].map((i) => [R * Math.cos((Math.PI * i) / 2 + Math.PI / 4), R * Math.sin((Math.PI * i) / 2 + Math.PI / 4), -h / 2]);
  return hull('gyroelongated-square-bipyramid', [...top, ...bottom, [0, 0, h / 2 + Math.SQRT1_2], [0, 0, -h / 2 - Math.SQRT1_2]]);
}

/** A flat "dihedron": two triangles back to back, the base of Toshie's jewel (Sonobe pyramids on both sides). */
function dihedron(): Polyhedron {
  const R = circum(3);
  const vs: Vec3[] = [0, 1, 2].map((i) => [R * Math.cos((2 * Math.PI * i) / 3), R * Math.sin((2 * Math.PI * i) / 3), 0]);
  return { name: 'triangular-dihedron', vertices: vs, faces: [[0, 1, 2], [0, 2, 1]] };
}

/** Unit cubes at integer positions, joined into one body with the shared faces removed (business-card compounds). */
export function cubeCompound(name: string, cells: Vec3[]): Polyhedron {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const vi = (p: Vec3) => {
    const k = vertices.findIndex((q) => len(sub(p, q)) < 1e-9);
    return k >= 0 ? k : vertices.push(p) - 1;
  };
  const has = (c: Vec3) => cells.some((d) => d[0] === c[0] && d[1] === c[1] && d[2] === c[2]);
  const dirs: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const c of cells)
    for (const d of dirs) {
      if (has(add(c, d))) continue;
      const axis = d.findIndex((x) => x !== 0);
      const [u, w] = [0, 1, 2].filter((i) => i !== axis);
      const corner = (su: number, sw: number): Vec3 => {
        const p = add(c, mul(d, 0.5));
        p[u] += su * 0.5;
        p[w] += sw * 0.5;
        return p;
      };
      const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      const n = cross(sub(quad[1], quad[0]), sub(quad[2], quad[0]));
      if (dot(n, d) < 0) quad.reverse();
      faces.push(quad.map(vi));
    }
  return { name, vertices, faces };
}

/** The 20 cubes of the level-1 Menger sponge: the 3×3×3 block without the centre and the six face centres. */
export const MENGER_1_CELLS: Vec3[] = (() => {
  const out: Vec3[] = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) if ([x, y, z].filter((c) => c === 0).length < 2) out.push([x, y, z]);
  return out;
})();

const memo = new Map<string, Polyhedron>();
const make = (key: string, f: () => Polyhedron) => (): Polyhedron => {
  let p = memo.get(key);
  if (!p) memo.set(key, (p = f()));
  return p;
};

/** Every polyhedron of module 8 by name. */
/** A prism over a regular n-gon with unit edges (sides and height 1). */
export function prism(name: string, n: number): Polyhedron {
  const r = 1 / (2 * Math.sin(Math.PI / n));
  const ring = (z: number): Vec3[] => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), z] as Vec3);
  return hull(name, [...ring(0), ...ring(1)]);
}

export const POLY: Record<
  | 'tetrahedron' | 'cube' | 'octahedron' | 'dodecahedron' | 'icosahedron'
  | 'cuboctahedron' | 'icosidodecahedron' | 'truncatedOctahedron' | 'truncatedIcosahedron' | 'truncatedTetrahedron' | 'rhombicuboctahedron'
  | 'triangularBipyramid' | 'pentagonalBipyramid' | 'snubDisphenoid' | 'triaugmentedPrism' | 'gyroelongatedBipyramid' | 'dihedron'
  | 'pentakisDodecahedron' | 'stellaOctangula' | 'smallStellatedDodecahedron' | 'hexagonalPrism',
  () => Polyhedron
> = {
  tetrahedron: make('tetrahedron', () => hull('tetrahedron', [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]])),
  cube: make('cube', () => hull('cube', signs([1, 1, 1]))),
  octahedron: make('octahedron', () => hull('octahedron', evenSigned([[1, 0, 0]], allPerms))),
  dodecahedron: make('dodecahedron', () => hull('dodecahedron', [...signs([1, 1, 1]), ...evenSigned([[0, 1 / PHI, PHI]], cyclic)])),
  icosahedron: make('icosahedron', () => hull('icosahedron', evenSigned([[0, 1, PHI]], cyclic))),
  cuboctahedron: make('cuboctahedron', () => hull('cuboctahedron', evenSigned([[1, 1, 0]], allPerms))),
  icosidodecahedron: make('icosidodecahedron', () =>
    hull('icosidodecahedron', evenSigned([[0, 0, PHI], [0.5, PHI / 2, (PHI * PHI) / 2]], cyclic)),
  ),
  truncatedOctahedron: make('truncated-octahedron', () => hull('truncated-octahedron', evenSigned([[0, 1, 2]], allPerms))),
  truncatedIcosahedron: make('truncated-icosahedron', () =>
    hull('truncated-icosahedron', evenSigned([[0, 1, 3 * PHI], [1, 2 + PHI, 2 * PHI], [PHI, 2, PHI ** 3]], cyclic)),
  ),
  truncatedTetrahedron: make('truncated-tetrahedron', () =>
    hull('truncated-tetrahedron', evenSigned([[3, 1, 1]], allPerms).filter((v) => v.filter((x) => x < 0).length % 2 === 0)),
  ),
  rhombicuboctahedron: make('rhombicuboctahedron', () => hull('rhombicuboctahedron', evenSigned([[1, 1, 1 + Math.SQRT2]], allPerms))),
  triangularBipyramid: make('triangular-bipyramid', () => bipyramid('triangular-bipyramid', 3)),
  pentagonalBipyramid: make('pentagonal-bipyramid', () => bipyramid('pentagonal-bipyramid', 5)),
  snubDisphenoid: make('snub-disphenoid', snubDisphenoid),
  triaugmentedPrism: make('triaugmented-triangular-prism', triaugmentedPrism),
  gyroelongatedBipyramid: make('gyroelongated-square-bipyramid', gyroelongatedSquareBipyramid),
  dihedron: make('triangular-dihedron', dihedron),
  /** Dodecahedron with equilateral pentagonal pyramids: the base of the 90-unit Sonobe ball. */
  pentakisDodecahedron: make('pentakis-dodecahedron', () => {
    const d = POLY.dodecahedron();
    const R = circum(5);
    return kleetope('pentakis-dodecahedron', d, () => Math.sqrt(1 - R * R));
  }),
  /** Kepler's stella octangula: regular tetrahedra on the faces of the octahedron. */
  stellaOctangula: make('stella-octangula', () => kleetope('stella-octangula', POLY.octahedron(), () => Math.sqrt(2 / 3))),
  /** Kepler's small stellated dodecahedron: golden pyramids (lateral edge φ) on the dodecahedron's faces. */
  smallStellatedDodecahedron: make('small-stellated-dodecahedron', () => {
    const R = circum(5);
    return kleetope('small-stellated-dodecahedron', POLY.dodecahedron(), () => Math.sqrt(PHI * PHI - R * R));
  }),
  hexagonalPrism: make('hexagonal-prism', () => prism('hexagonal-prism', 6)),
};

export type PolyName = keyof typeof POLY;

/** The shape a Sonobe assembly takes on a deltahedron: a cube-corner pyramid on every triangle. */
export function sonobeBody(base: Polyhedron): Polyhedron {
  return kleetope(`sonobe-${base.name}`, base, () => SONOBE_H);
}

/** Dihedral angles of a polyhedron rounded to 0.01°, distinct values only (for hinge units and lesson tables). */
export function dihedralSet(p: Polyhedron): number[] {
  const out: number[] = [];
  for (const a of dihedrals(p).values()) {
    const r = Math.round(a * 100) / 100;
    if (!out.some((x) => Math.abs(x - r) < 0.02)) out.push(r);
  }
  return out.sort((a, b) => a - b);
}
