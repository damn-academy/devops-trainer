// The numbers behind «Пластина» (plan §6, module 5): how many square dies fit
// on a round 300 mm wafer (counted geometrically, die by die, so the loss at
// the round edge comes out by itself), the Poisson yield model Y = e^(−A·D0)
// (Leachman, IEOR 130; MIT 2.830J), the cost of a good die as the wafer cost
// over the good dies (Patterson and Hennessy), random defects dropped with a
// seed, and the reticle field of 26 × 33 mm (IEEE Spectrum, van Schoot).

/** Wafer diameter, mm. */
export const WAFER_MM = 300;
/** The largest field one exposure prints, mm × mm, and its area. */
export const FIELD_MM: [number, number] = [26, 33];
export const RETICLE_MM2 = FIELD_MM[0] * FIELD_MM[1];

export interface Die { x: number; y: number; s: number }

/** Square dies of area `areaMm2` whose four corners lie inside the wafer; the best of four grid offsets. */
export function diesOnWafer(areaMm2: number, diameter = WAFER_MM): Die[] {
  const s = Math.sqrt(areaMm2);
  const r = diameter / 2;
  let best: Die[] = [];
  for (const ox of [0, s / 2]) for (const oy of [0, s / 2]) {
    const dies: Die[] = [];
    const n = Math.ceil(r / s) + 1;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = i * s + ox - s / 2, y = j * s + oy - s / 2;
      const far = Math.max(Math.hypot(x, y), Math.hypot(x + s, y), Math.hypot(x, y + s), Math.hypot(x + s, y + s));
      if (far <= r) dies.push({ x, y, s });
    }
    if (dies.length > best.length) best = dies;
  }
  return best;
}

/** Dies per wafer by the textbook approximation: wafer area over die area, with no edge loss. */
export const diesByArea = (areaMm2: number, diameter = WAFER_MM): number => (Math.PI * (diameter / 2) ** 2) / areaMm2;

/** The Poisson yield model: the share of dies with no defect, Y = e^(−A·D0); A in cm², D0 in defects per cm². */
export const poissonYield = (areaCm2: number, d0: number): number => Math.exp(-areaCm2 * d0);

/** The cost of one good die: the wafer cost over the good dies. */
export const goodDieCost = (waferCost: number, dies: number, yieldShare: number): number => waferCost / (dies * yieldShare);

export interface WaferCalc {
  area: number;
  d0: number;
  dies: number;
  yield: number;
  good: number;
  cost: number;
  fits: boolean;
}

export function waferCalc(areaMm2: number, d0: number, waferCost: number): WaferCalc {
  const dies = diesOnWafer(areaMm2).length;
  const y = poissonYield(areaMm2 / 100, d0);
  return { area: areaMm2, d0, dies, yield: y, good: dies * y, cost: goodDieCost(waferCost, dies, y), fits: areaMm2 <= RETICLE_MM2 };
}

/** A small deterministic generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random point defects over the wafer: their number is Poisson with mean D0 × wafer area, positions uniform on the disc. */
export function defects(d0: number, seed: number, diameter = WAFER_MM): [number, number][] {
  const r = rng(seed);
  const mean = d0 * (Math.PI * (diameter / 20) ** 2);
  // Poisson by the sum of exponential gaps (mean up to a few hundred).
  let n = 0, t = -Math.log(1 - r());
  while (t < mean) { n++; t += -Math.log(1 - r()); }
  const out: [number, number][] = [];
  const R = diameter / 2;
  for (let k = 0; k < n; k++) {
    const rad = R * Math.sqrt(r()), ang = 2 * Math.PI * r();
    out.push([rad * Math.cos(ang), rad * Math.sin(ang)]);
  }
  return out;
}

/** Which dies a set of defects kills. */
export function killed(dies: Die[], pts: [number, number][]): boolean[] {
  return dies.map((d) => pts.some(([x, y]) => x >= d.x && x < d.x + d.s && y >= d.y && y < d.y + d.s));
}
