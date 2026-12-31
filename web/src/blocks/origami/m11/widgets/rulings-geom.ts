// Geometry of the living model `origami.m11.rulings`: a paper strip folded
// along one curved crease, computed exactly rather than simulated.
//
// Construction (the reflection method of curved folding: Demaine, Demaine,
// Koschitz, Tachi, «Curved Crease Folding: a Review on Art, Design and
// Mathematics», IABSE-IASS 2011, §4.2: «We start from a single developable
// surface and cut and reflect it by planes. The reflection is a special case
// of curved folding where the crease lies on a single osculating plane»).
//
// The flat strip has paper coordinates (u, v), u ∈ [−½, ½], v ∈ [−H, H]. The
// crease drawn on it is the curve v = g(u). We bend the whole strip into a
// generalised cylinder
//     S(u, v) = (x(u), v, s·g(u)),   x(u) = ∫₀ᵘ √(1 − s²g′(w)²) dw,
// whose cross-section (x(u), s·g(u)) has unit speed, so the cylinder is
// isometric to the flat strip (it is a developable surface, and its rulings
// are the lines u = const, all parallel to the y axis). The mirror plane
// z = s·y, through the x axis with normal m ∝ (0, s, −1), meets the cylinder
// where s·v = s·g(u), that is, exactly along the drawn crease. The part v > g(u) is reflected in that
// plane. Reflection is an isometry, so the folded strip is still the same
// sheet of paper without stretching: on each side of the crease it is a
// developable surface made of straight rulings, and in the flat sheet the
// rulings of both sides are the segments u = const.
//
// What the model shows follows from the construction and is computed below:
//  - s = 0 is the flat, unfolded strip; the bending parameter s and the fold
//    grow together, so a curved crease cannot fold without the paper bending;
//  - the fold angle along the crease is 2·arccos(x′(u)/√(1+s²)), so it changes
//    along a curved crease where the crease is curved differently;
//  - the reflection reverses orientation, so the second fundamental form of
//    the reflected side has the opposite sign: across the crease the paper
//    bends in opposite senses relative to its front side;
//  - the crease is a valley seen from the front side (the reflected side
//    rises towards the front normal) and keeps that assignment along its
//    whole length, as Demaine, Demaine, Huffman, Koschitz and Tachi prove for
//    every smoothly folded curved crease (arXiv:1502.03191, Corollary 18).

export type CurveKind = 'arc' | 'parabola' | 'sine';

export interface CurveDef {
  kind: CurveKind;
  /** The crease as drawn on the flat strip: v = g(u). */
  g(u: number): number;
  /** Its derivative. */
  dg(u: number): number;
  /** max |g′| over u ∈ [−½, ½]: bounds the bending, since the cross-section must stay unit speed. */
  maxSlope: number;
}

/** Half the height of the strip in paper units (the strip is 1 long). */
export const HALF_HEIGHT = 0.32;

const R = 0.625; // circle radius of the arc: sagitta 0.25 over a chord of 1
const SAG = 0.25;

export const CURVES: Record<CurveKind, CurveDef> = {
  arc: {
    kind: 'arc',
    g: (u) => R - Math.sqrt(R * R - u * u) - SAG / 2,
    dg: (u) => u / Math.sqrt(R * R - u * u),
    maxSlope: 0.5 / Math.sqrt(R * R - 0.25),
  },
  parabola: {
    kind: 'parabola',
    g: (u) => u * u - 0.125,
    dg: (u) => 2 * u,
    maxSlope: 1,
  },
  sine: {
    kind: 'sine',
    g: (u) => 0.12 * Math.sin(2 * Math.PI * u),
    dg: (u) => 0.24 * Math.PI * Math.cos(2 * Math.PI * u),
    maxSlope: 0.24 * Math.PI,
  },
};

/** The bend slider at 1 keeps |s·g′| ≤ 0.92, so the cross-section never turns vertical. */
export const MAX_SLOPE_SHARE = 0.92;

export type Vec3 = [number, number, number];

export interface FoldedStrip {
  curve: CurveKind;
  /** 0..1, the slider «Насколько согнута складка». */
  bend: number;
  /** The bending parameter s of the construction. */
  s: number;
  /** Sample counts along u and, per side, along v. */
  nu: number;
  nv: number;
  /** Side A (v below the crease) and side B (v above), each (nu+1)×(nv+1) points, row-major by u. */
  a: Vec3[];
  b: Vec3[];
  /** Paper coordinates of the same grid points, for the flat view. */
  flatA: [number, number][];
  flatB: [number, number][];
  /** Fold angle in degrees at each u sample along the crease. */
  foldDeg: number[];
  /** The sign of the normal curvature of side A at each u sample relative to the front side: +1 concave towards the front, −1 convex, 0 flat. */
  bendSignA: number[];
}

const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** x(u) of the unit-speed cross-section, by the trapezoid rule on a fine grid. */
function crossSection(c: CurveDef, s: number, us: number[]): number[] {
  const fine = 800;
  const xs = new Float64Array(fine + 1);
  const at = (i: number) => -0.5 + i / fine;
  const speed = (u: number) => Math.sqrt(Math.max(0, 1 - s * s * c.dg(u) ** 2));
  for (let i = 1; i <= fine; i++) xs[i] = xs[i - 1]! + ((speed(at(i - 1)) + speed(at(i))) / 2) / fine;
  // Shift so that x(0) = 0 and interpolate at the requested u.
  const x0 = xs[fine / 2]!;
  return us.map((u) => {
    const f = (u + 0.5) * fine;
    const i = Math.min(fine - 1, Math.max(0, Math.floor(f)));
    const t = f - i;
    return xs[i]! * (1 - t) + xs[i + 1]! * t - x0;
  });
}

export function foldStrip(kind: CurveKind, bend: number, nu = 36, nv = 10): FoldedStrip {
  const c = CURVES[kind];
  const b01 = Math.min(1, Math.max(0, bend));
  const s = (b01 * MAX_SLOPE_SHARE) / c.maxSlope;
  const us = Array.from({ length: nu + 1 }, (_, i) => -0.5 + i / nu);
  const xs = crossSection(c, s, us);
  const len = Math.sqrt(1 + s * s);
  const m: Vec3 = [0, s / len, -1 / len];
  const reflect = (p: Vec3): Vec3 => {
    const d = 2 * dot(p, m);
    return [p[0] - d * m[0], p[1] - d * m[1], p[2] - d * m[2]];
  };
  const a: Vec3[] = [];
  const b: Vec3[] = [];
  const flatA: [number, number][] = [];
  const flatB: [number, number][] = [];
  const foldDeg: number[] = [];
  const bendSignA: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = us[i]!;
    const gu = c.g(u);
    const z = s * gu;
    const x = xs[i]!;
    for (let j = 0; j <= nv; j++) {
      const va = -HALF_HEIGHT + ((gu + HALF_HEIGHT) * j) / nv;
      const vb = gu + ((HALF_HEIGHT - gu) * j) / nv;
      a.push([x, va, z]);
      b.push(reflect([x, vb, z]));
      flatA.push([u, va]);
      flatB.push([u, vb]);
    }
    const xPrime = Math.sqrt(Math.max(0, 1 - s * s * c.dg(u) ** 2));
    foldDeg.push((2 * Math.acos(Math.min(1, xPrime / len)) * 180) / Math.PI);
    // Curvature of the unit-speed cross-section, x′z″ − z′x″ = s·g″/x′, signed
    // against the front normal (−z′, 0, x′): its sign is the sign of s·g″,
    // with g″ from a central difference of g′.
    const h = 1e-4;
    const g2 = (c.dg(Math.min(0.5, u + h)) - c.dg(Math.max(-0.5, u - h))) / (Math.min(0.5, u + h) - Math.max(-0.5, u - h));
    const k = s * g2;
    bendSignA.push(Math.abs(k) < 1e-6 ? 0 : Math.sign(k));
  }
  return { curve: kind, bend: b01, s, nu, nv, a, b, flatA, flatB, foldDeg, bendSignA };
}

/** Index of grid point (i along u, j along v) in a side's arrays. */
export const gridIndex = (strip: Pick<FoldedStrip, 'nv'>, i: number, j: number): number => i * (strip.nv + 1) + j;
