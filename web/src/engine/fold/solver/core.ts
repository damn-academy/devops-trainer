// Bar-and-hinge dynamics of a creased sheet, ported to the CPU from Amanda
// Ghassaei's Origami Simulator (MIT, see ./LICENSE.txt; upstream commit
// 903ef27afcec7113390659935ae884798ed27188, shaders positionCalcShader,
// velocityCalcShader, thetaCalcShader, normalCalc and updateCreaseGeo in
// index.html, parameters in js/globals.js, js/beam.js, js/crease.js).
//
// The model is the one of Ghassaei, Demaine and Gershenfeld, "Fast,
// Interactive Origami Simulation using GPU Computation" (7OSME, 2018): every
// edge of a triangulated sheet is an axial spring (a bar), every interior edge
// is a torsional spring between its two triangles (a hinge) that drives the
// dihedral angle to a target, and every triangle keeps its three angles
// (face stiffness). Integration is explicit with the time step taken from the
// stiffest bar.
//
// port: the GPU textures became typed arrays and one loop per pass; the sign
// of the dihedral angle follows this engine's convention (a valley, which
// folds towards the side the sheet's starting face shows, has a negative
// angle, as in the original where mountains are positive); a global velocity
// damping and a convergence test were added so the solver can stop early; the
// initial dihedral angles can be given, so a solve can start from a flat-
// folded pose whose geometry alone cannot tell +180° from -180°.

export interface SimEdge {
  a: number;
  b: number;
  /** Target dihedral angle in radians (negative: valley). */
  target: number;
  /** Hinge type: 'crease' (a fold line) or 'panel' (a triangulation edge inside a face, kept flat and stiffer). */
  kind: 'crease' | 'panel';
}

export interface SimInput {
  /** Rest positions of the vertices, 3 numbers each: the flat sheet, z = 0. */
  rest: Float64Array;
  /** Triangles, counter-clockwise on the sheet seen from its starting side. */
  tris: Uint32Array;
  /** Hinges: interior edges with targets. Edges not listed get a flat panel hinge when interior. */
  hinges: SimEdge[];
  /** Start positions (default: rest). */
  start?: Float64Array;
  /** Start dihedral angle per hinge (default: measured from the start positions). */
  theta0?: Float64Array;
  /** Vertices held in place. */
  fixed?: number[];
  /** Vertices that may be welded (see SimParams.weld): those on the sides of slits. Without it nothing is welded. */
  weldable?: ArrayLike<number>;
}

export interface SimParams {
  axialStiffness: number;
  creaseStiffness: number;
  panelStiffness: number;
  faceStiffness: number;
  percentDamping: number;
  /** Fraction of velocity kept per step (1 = none removed). */
  drag: number;
  /** Bars shorter than this are treated as this long when their stiffness is computed. */
  minBar: number;
  /**
   * Weldable vertices (SimInput.weldable) joined by a triangle edge shorter than this on the flat sheet move as one vertex.
   * The strip a slit cuts away is a thousandth of the sheet wide, and the creases clipped to its
   * sides leave edges a few ten-thousandths long and sliver triangles; their hinges get forces
   * divided by a sliver's height and spin, and the solve never settles.
   */
  weld: number;
}

export const DEFAULTS: SimParams = {
  axialStiffness: 20,
  creaseStiffness: 0.7,
  panelStiffness: 0.7,
  faceStiffness: 0.2,
  percentDamping: 0.45,
  drag: 0.995,
  minBar: 0.02,
  weld: 1.5e-3,
};

/**
 * Representative vertex per vertex: the vertices joined by triangle edges shorter than `weld`
 * on the flat sheet are merged, shortest edges first, as long as a merged group stays within
 * `weld` of its representative.
 */
export function weldMap(rest: Float64Array, tris: Uint32Array, weld: number, weldable?: ArrayLike<number>): Uint32Array {
  const n = rest.length / 3;
  const rep = new Uint32Array(n);
  for (let i = 0; i < n; i++) rep[i] = i;
  if (!(weld > 0) || !weldable) return rep;
  const find = (i: number): number => {
    while (rep[i] !== i) i = rep[i] = rep[rep[i]];
    return i;
  };
  const edges: [number, number, number][] = [];
  for (let t = 0; t < tris.length / 3; t++)
    for (let i = 0; i < 3; i++) {
      const a = tris[3 * t + i], b = tris[3 * t + ((i + 1) % 3)];
      const l = dist3(rest, a, b);
      if (l < weld && (weldable[a] || weldable[b])) edges.push([l, Math.min(a, b), Math.max(a, b)]);
    }
  edges.sort((x, y) => x[0] - y[0]);
  for (const [, a, b] of edges) {
    const ra = find(a), rb = find(b);
    if (ra === rb || dist3(rest, ra, rb) >= weld) continue;
    if (ra < rb) rep[rb] = ra;
    else rep[ra] = rb;
  }
  // A sliver: a vertex closer than `weld` to the opposite edge of a triangle, but off its line, joins the nearer
  // end of that edge, when that end is within four times `weld` (the bridge of paper a slit
  // leaves at its end is a thousandth wide and a few thousandths long).
  const far = 4 * weld;
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let t = 0; t < tris.length / 3; t++)
      for (let i = 0; i < 3; i++) {
        const v = find(tris[3 * t + i]), a = find(tris[3 * t + ((i + 1) % 3)]), b = find(tris[3 * t + ((i + 2) % 3)]);
        if (v === a || v === b || a === b || !weldable[tris[3 * t + i]]) continue;
        const ex = rest[3 * b] - rest[3 * a], ey = rest[3 * b + 1] - rest[3 * a + 1];
        const el = Math.hypot(ex, ey);
        if (el < 1e-12) continue;
        const h = Math.abs((rest[3 * v] - rest[3 * a]) * ey - (rest[3 * v + 1] - rest[3 * a + 1]) * ex) / el;
        // A vertex on the line of the edge (a crease ending on a straight edge) is no sliver.
        if (h >= weld || h < 1e-6) continue;
        const da = dist3(rest, v, a), db = dist3(rest, v, b);
        const w = da <= db ? a : b;
        if (Math.min(da, db) >= far) continue;
        if (v < w) rep[w] = v;
        else rep[v] = w;
        changed = true;
      }
    if (!changed) break;
  }
  for (let i = 0; i < n; i++) rep[i] = find(i);
  return rep;
}

const key = (a: number, b: number) => (a < b ? a * 1048576 + b : b * 1048576 + a);

export class Sim {
  readonly n: number;
  readonly tris: Uint32Array;
  readonly rest: Float64Array;
  /** Representative vertex per vertex (see SimParams.weld); a vertex that is not its own follows its representative. */
  readonly rep: Uint32Array;
  private followers: Uint32Array;
  /** The lowest wing height a hinge force divides by (the weld distance on a sheet with slits, else none). */
  private minWing: number;
  pos: Float64Array;
  vel: Float64Array;
  private force: Float64Array;
  private fixed: Uint8Array;
  // bars
  private barA: Uint32Array;
  private barB: Uint32Array;
  private barL: Float64Array;
  private barK: Float64Array;
  private barD: Float64Array;
  // hinges: edge a-b, wing w1 (triangle t1 holds a→b), wing w2 (t2 holds b→a)
  private hA: Uint32Array;
  private hB: Uint32Array;
  private hW1: Uint32Array;
  private hW2: Uint32Array;
  private hT1: Uint32Array;
  private hT2: Uint32Array;
  private hK: Float64Array;
  readonly target: Float64Array;
  readonly theta: Float64Array;
  /** Hinge index per input hinge (−1 when the edge is not interior). */
  readonly hingeOf: Int32Array;
  // faces
  private nominal: Float64Array;
  private normals: Float64Array;
  readonly dt: number;
  readonly params: SimParams;
  steps = 0;

  constructor(input: SimInput, params: Partial<SimParams> = {}) {
    const P = (this.params = { ...DEFAULTS, ...params });
    this.rest = input.rest;
    this.n = input.rest.length / 3;
    // port: very short edges are welded, and the triangles they collapse are left out.
    const rep = (this.rep = weldMap(input.rest, input.tris, P.weld, input.weldable));
    this.minWing = input.weldable ? P.weld : 0;
    const kept: number[] = [];
    for (let t = 0; t < input.tris.length / 3; t++) {
      const a = rep[input.tris[3 * t]], b = rep[input.tris[3 * t + 1]], c = rep[input.tris[3 * t + 2]];
      if (a === b || b === c || a === c) continue;
      // A welded triangle whose corners came to lie on one line has no shape to keep.
      if (input.weldable) {
        const r = input.rest;
        const cr = (r[3 * b] - r[3 * a]) * (r[3 * c + 1] - r[3 * a + 1]) - (r[3 * b + 1] - r[3 * a + 1]) * (r[3 * c] - r[3 * a]);
        const lmax = Math.max(dist3(r, a, b), dist3(r, b, c), dist3(r, a, c));
        if (Math.abs(cr) / lmax < 1e-6) continue;
      }
      kept.push(a, b, c);
    }
    this.tris = Uint32Array.from(kept);
    const fol: number[] = [];
    for (let i = 0; i < this.n; i++) if (rep[i] !== i) fol.push(i);
    this.followers = Uint32Array.from(fol);
    this.pos = Float64Array.from(input.start ?? input.rest);
    this.vel = new Float64Array(this.n * 3);
    this.force = new Float64Array(this.n * 3);
    this.fixed = new Uint8Array(this.n);
    for (const v of input.fixed ?? []) this.fixed[rep[v]] = 1;

    // Edges of the triangles: bars, and the triangles on each side.
    const nt = this.tris.length / 3;
    const left = new Map<number, [number, number, number]>(); // key → [a, b, tri] with a→b in tri
    const right = new Map<number, number>();
    const bars: [number, number][] = [];
    for (let t = 0; t < nt; t++)
      for (let i = 0; i < 3; i++) {
        const a = this.tris[3 * t + i];
        const b = this.tris[3 * t + ((i + 1) % 3)];
        const k = key(a, b);
        const l = left.get(k);
        if (!l) {
          left.set(k, [a, b, t]);
          bars.push([a, b]);
        } else right.set(k, t);
      }
    this.barA = Uint32Array.from(bars.map((e) => e[0]));
    this.barB = Uint32Array.from(bars.map((e) => e[1]));
    this.barL = Float64Array.from(bars.map(([a, b]) => dist3(this.rest, a, b)));
    // port: bars shorter than `minBar` are as stiff as a bar of that length, so a
    // sliver face does not shrink the time step for the whole sheet.
    this.barK = Float64Array.from(this.barL, (l) => P.axialStiffness / Math.max(l, P.minBar));
    this.barD = Float64Array.from(this.barK, (k) => P.percentDamping * 2 * Math.sqrt(k));

    // Hinges: every interior edge; listed ones carry their targets.
    const listed = new Map<number, number>();
    input.hinges.forEach((h, i) => {
      if (rep[h.a] === rep[h.b]) return;
      // Welding can lay a flat seam on a fold beside it: the folded hinge keeps the edge.
      const k = key(rep[h.a], rep[h.b]);
      const j = listed.get(k);
      if (j === undefined || Math.abs(h.target) > Math.abs(input.hinges[j].target)) listed.set(k, i);
    });
    const H: { a: number; b: number; w1: number; w2: number; t1: number; t2: number; k: number; target: number; src: number }[] = [];
    for (const [k, [a, b, t1]] of left) {
      const t2 = right.get(k);
      if (t2 === undefined) continue;
      const src = listed.get(k) ?? -1;
      const spec = src >= 0 ? input.hinges[src] : undefined;
      const w1 = third(this.tris, t1, a, b);
      const w2 = third(this.tris, t2, a, b);
      const len = dist3(this.rest, a, b);
      const kind = spec?.kind ?? 'panel';
      H.push({ a, b, w1, w2, t1, t2, src, target: spec?.target ?? 0, k: (kind === 'crease' ? P.creaseStiffness : P.panelStiffness) * len });
    }
    this.hA = Uint32Array.from(H.map((h) => h.a));
    this.hB = Uint32Array.from(H.map((h) => h.b));
    this.hW1 = Uint32Array.from(H.map((h) => h.w1));
    this.hW2 = Uint32Array.from(H.map((h) => h.w2));
    this.hT1 = Uint32Array.from(H.map((h) => h.t1));
    this.hT2 = Uint32Array.from(H.map((h) => h.t2));
    this.hK = Float64Array.from(H.map((h) => h.k));
    this.target = Float64Array.from(H.map((h) => h.target));
    this.hingeOf = new Int32Array(input.hinges.length).fill(-1);
    H.forEach((h, i) => {
      if (h.src >= 0) this.hingeOf[h.src] = i;
    });

    this.nominal = new Float64Array(nt * 3);
    for (let t = 0; t < nt; t++) {
      const ang = triAngles(this.rest, this.tris[3 * t], this.tris[3 * t + 1], this.tris[3 * t + 2]);
      if (ang) this.nominal.set(ang, 3 * t);
    }
    this.normals = new Float64Array(nt * 3);
    this.syncFollowers();
    this.computeNormals();
    this.theta = new Float64Array(H.length);
    if (input.theta0) {
      // theta0 is given per input hinge; panels start from the measured angle.
      for (let i = 0; i < H.length; i++) this.theta[i] = this.measure(i);
      input.hinges.forEach((_, s) => {
        const i = this.hingeOf[s];
        if (i >= 0) this.theta[i] = input.theta0![s];
      });
    } else for (let i = 0; i < H.length; i++) this.theta[i] = this.measure(i);

    let maxFreq = 0;
    for (let i = 0; i < this.barK.length; i++) maxFreq = Math.max(maxFreq, Math.sqrt(this.barK[i]));
    this.dt = (1 / (2 * Math.PI * maxFreq)) * 0.9;
  }

  /**
   * Per hinge, the largest fold angle the hinge may reach (0: no limit). A hinge past its limit
   * gets a stiff spring back: two layers folded almost flat onto each other may close, but the
   * moving layer must not swing through the other one to its far side.
   */
  private limit: Float64Array | null = null;

  /** Limit an input hinge to |angle| <= lim on the side of its current fold (see `limit`). */
  setLimit(src: number, lim: number): void {
    const i = this.hingeOf[src];
    if (i < 0) return;
    if (!this.limit) this.limit = new Float64Array(this.theta.length);
    this.limit[i] = lim;
  }

  /** Welded vertices take the position and velocity of their representative. */
  private syncFollowers(): void {
    const p = this.pos, v = this.vel, rep = this.rep;
    for (const i of this.followers) {
      const r = rep[i];
      for (let k = 0; k < 3; k++) {
        p[3 * i + k] = p[3 * r + k];
        v[3 * i + k] = v[3 * r + k];
      }
    }
  }

  /** Set the target of an input hinge. */
  setTarget(src: number, angle: number): void {
    const i = this.hingeOf[src];
    if (i >= 0) this.target[i] = angle;
  }

  private computeNormals(): void {
    const p = this.pos;
    const T = this.tris;
    for (let t = 0; t < T.length / 3; t++) {
      const a = 3 * T[3 * t];
      const b = 3 * T[3 * t + 1];
      const c = 3 * T[3 * t + 2];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l; ny /= l; nz /= l;
      this.normals[3 * t] = nx;
      this.normals[3 * t + 1] = ny;
      this.normals[3 * t + 2] = nz;
    }
  }

  /** The dihedral angle of hinge i measured from the geometry, in (−π, π]. */
  private measure(i: number): number {
    const N = this.normals;
    const t1 = 3 * this.hT1[i], t2 = 3 * this.hT2[i];
    const a = 3 * this.hA[i], b = 3 * this.hB[i];
    const p = this.pos;
    let cx = p[b] - p[a], cy = p[b + 1] - p[a + 1], cz = p[b + 2] - p[a + 2];
    const cl = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
    cx /= cl; cy /= cl; cz /= cl;
    const n1x = N[t1], n1y = N[t1 + 1], n1z = N[t1 + 2];
    const n2x = N[t2], n2y = N[t2 + 1], n2z = N[t2 + 2];
    const x = Math.max(-1, Math.min(1, n1x * n2x + n1y * n2y + n1z * n2z));
    const kx = n1y * n2z - n1z * n2y, ky = n1z * n2x - n1x * n2z, kz = n1x * n2y - n1y * n2x;
    return Math.atan2(kx * cx + ky * cy + kz * cz, x);
  }

  /** One explicit step; returns the largest speed. */
  step(): number {
    const p = this.pos, v = this.vel, F = this.force, N = this.normals;
    F.fill(0);
    this.computeNormals();

    // Dihedral angles, unwrapped from the previous step (thetaCalcShader).
    for (let i = 0; i < this.theta.length; i++) {
      const m = this.measure(i);
      const last = this.theta[i];
      let d = m - last;
      d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      this.theta[i] = last + d;
    }

    // Bars (velocityCalcShader, beams).
    for (let e = 0; e < this.barA.length; e++) {
      const a = 3 * this.barA[e], b = 3 * this.barB[e];
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-12;
      const s = (this.barK[e] * (l - this.barL[e])) / l;
      const d = this.barD[e];
      const fx = dx * s + (v[b] - v[a]) * d;
      const fy = dy * s + (v[b + 1] - v[a + 1]) * d;
      const fz = dz * s + (v[b + 2] - v[a + 2]) * d;
      F[a] += fx; F[a + 1] += fy; F[a + 2] += fz;
      F[b] -= fx; F[b + 1] -= fy; F[b + 2] -= fz;
    }

    // Hinges (velocityCalcShader creases + updateCreaseGeo).
    for (let i = 0; i < this.theta.length; i++) {
      const a = 3 * this.hA[i], b = 3 * this.hB[i];
      const w1 = 3 * this.hW1[i], w2 = 3 * this.hW2[i];
      let cx = p[b] - p[a], cy = p[b + 1] - p[a + 1], cz = p[b + 2] - p[a + 2];
      const cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (cl < 1e-6) continue;
      cx /= cl; cy /= cl; cz /= cl;
      const v1x = p[w1] - p[a], v1y = p[w1 + 1] - p[a + 1], v1z = p[w1 + 2] - p[a + 2];
      const v2x = p[w2] - p[a], v2y = p[w2 + 1] - p[a + 1], v2z = p[w2 + 2] - p[a + 2];
      const pr1 = cx * v1x + cy * v1y + cz * v1z;
      const pr2 = cx * v2x + cy * v2y + cz * v2z;
      const h1 = Math.sqrt(Math.abs(v1x * v1x + v1y * v1y + v1z * v1z - pr1 * pr1));
      const h2 = Math.sqrt(Math.abs(v2x * v2x + v2y * v2y + v2z * v2z - pr2 * pr2));
      if (h1 < 1e-6 || h2 < 1e-6) continue;
      const c1 = pr1 / cl, c2 = pr2 / cl;
      let ang = this.hK[i] * (this.target[i] - this.theta[i]);
      const lim = this.limit ? this.limit[i] : 0;
      if (lim && Math.abs(this.theta[i]) > lim && Math.sign(this.theta[i]) === Math.sign(this.target[i])) {
        ang -= Math.sign(this.theta[i]) * this.hK[i] * LIMIT_STIFFNESS * (Math.abs(this.theta[i]) - lim);
      }
      const t1 = 3 * this.hT1[i], t2 = 3 * this.hT2[i];
      // port: on a sheet with slits, a wing lower than the weld distance is taken as that high, so
      // the torque of a sliver triangle beside a slit does not turn into a force that throws it around.
      const hm = this.minWing;
      const g1 = ang / Math.max(h1, hm), g2 = ang / Math.max(h2, hm);
      for (let k = 0; k < 3; k++) {
        const n1 = N[t1 + k], n2 = N[t2 + k];
        F[w1 + k] -= g1 * n1;
        F[w2 + k] -= g2 * n2;
        F[a + k] += (1 - c1) * g1 * n1 + (1 - c2) * g2 * n2;
        F[b + k] += c1 * g1 * n1 + c2 * g2 * n2;
      }
    }

    // Face angles (velocityCalcShader, faces).
    const fs = this.params.faceStiffness;
    const T = this.tris;
    for (let t = 0; t < T.length / 3; t++) {
      const ia = 3 * T[3 * t], ib = 3 * T[3 * t + 1], ic = 3 * T[3 * t + 2];
      let abx = p[ib] - p[ia], aby = p[ib + 1] - p[ia + 1], abz = p[ib + 2] - p[ia + 2];
      let acx = p[ic] - p[ia], acy = p[ic + 1] - p[ia + 1], acz = p[ic + 2] - p[ia + 2];
      let bcx = p[ic] - p[ib], bcy = p[ic + 1] - p[ib + 1], bcz = p[ic + 2] - p[ib + 2];
      const lab = Math.sqrt(abx * abx + aby * aby + abz * abz), lac = Math.sqrt(acx * acx + acy * acy + acz * acz), lbc = Math.sqrt(bcx * bcx + bcy * bcy + bcz * bcz);
      if (lab < 1e-7 || lac < 1e-7 || lbc < 1e-7) continue;
      abx /= lab; aby /= lab; abz /= lab;
      acx /= lac; acy /= lac; acz /= lac;
      bcx /= lbc; bcy /= lbc; bcz /= lbc;
      const A0 = Math.acos(clamp(abx * acx + aby * acy + abz * acz));
      const A1 = Math.acos(clamp(-(abx * bcx + aby * bcy + abz * bcz)));
      const A2 = Math.acos(clamp(acx * bcx + acy * bcy + acz * bcz));
      const d0 = (this.nominal[3 * t] - A0) * fs;
      const d1 = (this.nominal[3 * t + 1] - A1) * fs;
      const d2 = (this.nominal[3 * t + 2] - A2) * fs;
      const nx = N[3 * t], ny = N[3 * t + 1], nz = N[3 * t + 2];
      // normal × ac / |ac|, normal × ab / |ab|, normal × bc / |bc|
      const acX = (ny * acz - nz * acy) / lac, acY = (nz * acx - nx * acz) / lac, acZ = (nx * acy - ny * acx) / lac;
      const abX = (ny * abz - nz * aby) / lab, abY = (nz * abx - nx * abz) / lab, abZ = (nx * aby - ny * abx) / lab;
      const bcX = (ny * bcz - nz * bcy) / lbc, bcY = (nz * bcx - nx * bcz) / lbc, bcZ = (nx * bcy - ny * bcx) / lbc;
      F[ia] += -d0 * (acX - abX) - d1 * abX + d2 * acX;
      F[ia + 1] += -d0 * (acY - abY) - d1 * abY + d2 * acY;
      F[ia + 2] += -d0 * (acZ - abZ) - d1 * abZ + d2 * acZ;
      F[ib] += -d0 * abX + d1 * (abX + bcX) - d2 * bcX;
      F[ib + 1] += -d0 * abY + d1 * (abY + bcY) - d2 * bcY;
      F[ib + 2] += -d0 * abZ + d1 * (abZ + bcZ) - d2 * bcZ;
      F[ic] += d0 * acX - d1 * bcX + d2 * (bcX - acX);
      F[ic + 1] += d0 * acY - d1 * bcY + d2 * (bcY - acY);
      F[ic + 2] += d0 * acZ - d1 * bcZ + d2 * (bcZ - acZ);
    }

    // Integrate (velocityCalcShader + positionCalcShader), mass 1.
    const dt = this.dt, drag = this.params.drag;
    let vmax = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.fixed[i]) {
        v[3 * i] = v[3 * i + 1] = v[3 * i + 2] = 0;
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const j = 3 * i + k;
        v[j] = (v[j] + F[j] * dt) * drag;
        p[j] += v[j] * dt;
      }
      vmax = Math.max(vmax, Math.abs(v[3 * i]) + Math.abs(v[3 * i + 1]) + Math.abs(v[3 * i + 2]));
    }
    this.syncFollowers();
    this.steps++;
    return vmax;
  }

  /** Run until the largest speed falls under `tol` (sheet units per unit time) or `max` steps. */
  run(max: number, tol = 1e-3, min = 0): number {
    let i = 0;
    for (; i < max; i++) {
      const s = this.step();
      if (i >= min && s < tol) break;
    }
    return i;
  }

  /** Largest relative bar strain: how far the sheet is stretched. */
  strain(): number {
    let m = 0;
    for (let e = 0; e < this.barA.length; e++) m = Math.max(m, Math.abs(dist3(this.pos, this.barA[e], this.barB[e]) / this.barL[e] - 1));
    return m;
  }

  /** The largest gap between a hinge's angle and its target, in radians. */
  angleError(): number {
    let m = 0;
    for (let i = 0; i < this.theta.length; i++) m = Math.max(m, Math.abs(this.target[i] - this.theta[i]));
    return m;
  }

  /**
   * The dihedral angle of an input hinge measured from the current geometry,
   * on the branch nearest to `near` (a flat fold measures ±π either way).
   */
  measuredOf(src: number, near = 0): number {
    const i = this.hingeOf[src];
    if (i < 0) return 0;
    let d = this.measure(i) - near;
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    return near + d;
  }

  /** Current dihedral angle of an input hinge. */
  angleOf(src: number): number {
    const i = this.hingeOf[src];
    return i >= 0 ? this.theta[i] : 0;
  }
}

/** How much stiffer than the hinge's own spring the spring back past a limit is. */
const LIMIT_STIFFNESS = 40;

function clamp(x: number): number {
  return x < -1 ? -1 : x > 1 ? 1 : x;
}

function dist3(p: Float64Array, a: number, b: number): number {
  return Math.sqrt((p[3 * b] - p[3 * a]) * (p[3 * b] - p[3 * a]) + (p[3 * b + 1] - p[3 * a + 1]) * (p[3 * b + 1] - p[3 * a + 1]) + (p[3 * b + 2] - p[3 * a + 2]) * (p[3 * b + 2] - p[3 * a + 2]));
}

function third(T: Uint32Array, t: number, a: number, b: number): number {
  for (let i = 0; i < 3; i++) {
    const v = T[3 * t + i];
    if (v !== a && v !== b) return v;
  }
  return T[3 * t];
}

function triAngles(p: Float64Array, a: number, b: number, c: number): [number, number, number] | null {
  const u = (i: number, j: number) => {
    const x = p[3 * j] - p[3 * i], y = p[3 * j + 1] - p[3 * i + 1], z = p[3 * j + 2] - p[3 * i + 2];
    const l = Math.sqrt(x * x + y * y + z * z);
    return l < 1e-12 ? null : [x / l, y / l, z / l];
  };
  const ab = u(a, b), ac = u(a, c), bc = u(b, c);
  if (!ab || !ac || !bc) return null;
  const d = (x: number[], y: number[]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return [Math.acos(clamp(d(ab, ac))), Math.acos(clamp(-d(ab, bc))), Math.acos(clamp(d(ac, bc)))];
}
