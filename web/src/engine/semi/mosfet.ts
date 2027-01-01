// A simplified two-dimensional cross-section of a long-channel MOSFET
// (plan §9.4 (b), model «Поток электронов в транзисторе» of module 4).
//
// The device is an nMOS transistor on a p-type substrate (a pMOS is the same
// device with every sign reversed and holes for electrons). Instead of a full
// two-dimensional drift-diffusion solve, the file uses the two textbook steps
// that a long channel allows, and both are solved numerically, not drawn:
//
// 1. Along the channel (x), the charge-sheet model of Brews (1978): the
//    surface potential ψs at every point of the channel follows from the gate
//    voltage and the local quasi-Fermi potential V(x) through the exact
//    one-dimensional MOS capacitor equation
//
//      Vg − Vfb − ψs = γ·√F(ψs, V),
//      F = Vt·(e^(−ψs/Vt) + ψs/Vt − 1) + e^(−(2φF + V)/Vt)·Vt·(e^(ψs/Vt) − ψs/Vt − 1),
//
//    and the drain current, drift and diffusion together, is the same at every
//    x. So the position of a point in the channel is the share of the current
//    integral reached at its surface potential; V(x) follows from ψs(x).
// 2. Across the channel (y, into the substrate), for every column, the
//    Poisson–Boltzmann equation dψ/dy = −√(2qNa/εs)·√F(ψ, V) integrated from
//    the surface down, which gives the electron and hole concentrations
//    n = (ni²/Na)·e^((ψ − V)/Vt) and p = Na·e^(−ψ/Vt) on a grid up to 60 × 30.
//
// What the model leaves out, and the lesson says so: the mobility is constant
// (the bulk mobility at the substrate doping; in a real channel it is lower
// and falls with the field), the channel is long (no channel-length
// modulation, no short-channel effects), there are no quantum effects, and
// the source and drain are ideal n+ regions that are drawn, not solved.
//
// Tests (tests/arch-m04.test.ts) compare the model with the textbook: the
// threshold with Vfb + 2φF + γ√(2φF), the current in strong inversion with the
// bulk-charge model and with the square law, and the slope below threshold
// with ln 10 · Vt · (1 + γ/(2√ψs)).

import { EPS0, Q, SI, intrinsic, mobility, thermalVoltage } from './lattice';

export interface MosfetSpec {
  /** 'n': nMOS on a p-type substrate; 'p': pMOS on an n-type substrate. */
  type: 'n' | 'p';
  /** Substrate doping, cm⁻³. */
  N: number;
  /** Gate oxide thickness, cm. */
  tox: number;
  /** Channel length and width, cm. */
  L: number;
  W: number;
  /** Flat-band voltage of the nMOS form, V (the pMOS uses the same magnitude with the opposite sign). */
  Vfb: number;
  T?: number;
  /** Channel mobility, cm²/(V·s); by default the bulk mobility of the carrier at this doping. */
  mu?: number;
}

/** The transistor of the module: 1 μm long, 10 μm wide, oxide 4 nm, substrate 3·10¹⁷ cm⁻³. */
export const MOSFET_N: MosfetSpec = { type: 'n', N: 3e17, tox: 4e-7, L: 1e-4, W: 1e-3, Vfb: -0.8 };
export const MOSFET_P: MosfetSpec = { ...MOSFET_N, type: 'p' };

/** SiO₂ permittivity, F/cm. */
export const EPS_OX = 3.9 * EPS0;

export interface MosfetParams {
  Vt: number;
  phiF: number;
  /** Oxide capacitance per area, F/cm². */
  Cox: number;
  /** Body factor √(2qεsN)/Cox, √V. */
  gamma: number;
  mu: number;
  ni: number;
}

export function mosfetParams(s: MosfetSpec): MosfetParams {
  const T = s.T ?? 300;
  const Vt = thermalVoltage(T);
  const ni = intrinsic(T);
  const Cox = EPS_OX / s.tox;
  return {
    Vt, ni, Cox,
    phiF: Vt * Math.log(s.N / ni),
    gamma: Math.sqrt(2 * Q * SI.eps * s.N) / Cox,
    mu: s.mu ?? mobility(s.type === 'n' ? 'e' : 'h', T, s.N),
  };
}

/** The textbook threshold of the nMOS form: Vfb + 2φF + γ√(2φF), V (negative of it for a pMOS). */
export function thresholdFormula(s: MosfetSpec): number {
  const k = mosfetParams(s);
  const v = s.Vfb + 2 * k.phiF + k.gamma * Math.sqrt(2 * k.phiF);
  return s.type === 'n' ? v : -v;
}

// ── the MOS capacitor equation ───────────────────────────────────────────────

/** F(ψ, V) of the Poisson–Boltzmann equation, V (both carriers, full ionization). */
function F(k: MosfetParams, psi: number, V: number): number {
  const u = psi / k.Vt;
  const holes = k.Vt * (Math.exp(-u) + u - 1);
  const el = k.Vt * (Math.exp(u - (2 * k.phiF + V) / k.Vt) - Math.exp(-(2 * k.phiF + V) / k.Vt) * (u + 1));
  return Math.max(0, holes + el);
}

/** The surface potential for gate voltage Vg (nMOS form) and local quasi-Fermi potential V, by bisection. */
export function surfacePotential(s: MosfetSpec, Vg: number, V: number, k = mosfetParams(s)): number {
  const vg = Vg - s.Vfb;
  const g = (psi: number) => vg - psi - Math.sign(psi) * k.gamma * Math.sqrt(F(k, psi, V));
  let lo = -2, hi = Math.max(0.1, vg + 0.5);
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (g(m) > 0) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/** The inversion charge per area of the charge-sheet model, C/cm² (electrons, as a positive number). */
export function inversionCharge(s: MosfetSpec, Vg: number, psi: number, k = mosfetParams(s)): number {
  const q = k.Cox * (Vg - s.Vfb - psi) - k.gamma * k.Cox * Math.sqrt(Math.max(0, psi - k.Vt));
  return Math.max(0, q);
}

/** The primitive of the charge-sheet current integrand, per μCox, V². */
function prim(s: MosfetSpec, k: MosfetParams, Vg: number, psi: number): number {
  const r = Math.max(0, psi - k.Vt);
  return (Vg - s.Vfb + k.Vt) * psi - (psi * psi) / 2 - (2 / 3) * k.gamma * Math.pow(r, 1.5) + k.Vt * k.gamma * Math.sqrt(r);
}

/** The quasi-Fermi potential at a point of the channel where the surface potential is ψ. */
function quasiFermi(s: MosfetSpec, k: MosfetParams, Vg: number, psi: number): number {
  const u = psi / k.Vt;
  const num = ((Vg - s.Vfb - psi) / k.gamma) ** 2 - k.Vt * (Math.exp(-u) + u - 1);
  const den = k.Vt * (Math.exp(u) - u - 1);
  if (num <= 0 || den <= 0) return Infinity;
  return -2 * k.phiF - k.Vt * Math.log(num / den);
}

// ── the solution ─────────────────────────────────────────────────────────────

export type MosfetRegion = 'cutoff' | 'linear' | 'saturation';

export interface MosfetSolution {
  spec: MosfetSpec;
  /** Gate and drain voltages relative to the source, V, with their real signs (negative for an open pMOS). */
  Vg: number;
  Vd: number;
  /** Threshold found in the model: the gate voltage at which the surface holds as many electrons as the substrate holds holes (ψs = 2φF). */
  Vt: number;
  /** Drain current, A; positive into the drain of an nMOS, negative for a pMOS. */
  Id: number;
  region: MosfetRegion;
  /** The drain voltage where the channel pinches off at the drain (bulk-charge model), V. */
  Vdsat: number;
  /** Positions along the channel from source to drain and depths into the substrate, cm. */
  x: number[];
  y: number[];
  /** Concentrations of the channel carriers (electrons of an nMOS, holes of a pMOS) and of the substrate carriers, cm⁻³, row-major [iy * nx + ix]. */
  n: Float64Array;
  p: Float64Array;
  /** Along the channel: surface potential, quasi-Fermi potential (both in the nMOS form, V) and the inversion charge, C/cm². */
  psiS: number[];
  V: number[];
  Qi: number[];
  /** Depth where the substrate carriers fall to half of the doping (edge of the depletion region), cm, per column. */
  depl: number[];
}

export interface SolveOptions {
  nx?: number;
  ny?: number;
  /** Depth of the window into the substrate, cm (150 nm by default). */
  depth?: number;
}

const memo = new Map<string, number>();

/** The threshold found in the model: the gate voltage at which ψs(V = 0) = 2φF (nMOS form). */
export function modelThreshold(s: MosfetSpec, k = mosfetParams(s)): number {
  const key = JSON.stringify(s);
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  let lo = s.Vfb, hi = s.Vfb + 5;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (surfacePotential(s, m, 0, k) < 2 * k.phiF) lo = m; else hi = m;
  }
  const v = (lo + hi) / 2;
  memo.set(key, v);
  return v;
}

/** The drain current of the charge-sheet model (nMOS form, Vg and Vd ≥ 0 relative to the source), A. */
export function drainCurrent(s: MosfetSpec, Vg: number, Vd: number, k = mosfetParams(s)): number {
  const p0 = surfacePotential(s, Vg, 0, k), pL = surfacePotential(s, Vg, Vd, k);
  return (k.mu * k.Cox * s.W / s.L) * (prim(s, k, Vg, pL) - prim(s, k, Vg, p0));
}

/** Solves the cross-section at gate voltage Vg and drain voltage Vd (relative to the source; a pMOS takes them negative). */
export function solveMosfet(s: MosfetSpec, Vg: number, Vd: number, o: SolveOptions = {}): MosfetSolution {
  const nx = Math.min(60, o.nx ?? 48), ny = Math.min(30, o.ny ?? 24), depth = o.depth ?? 1.5e-5;
  const sg = s.type === 'n' ? 1 : -1;
  // The pMOS is solved as the mirror nMOS: every voltage with its sign reversed, holes in the place of electrons.
  const vg = Math.max(0, sg * Vg), vd = Math.max(0, sg * Vd);
  const k = mosfetParams(s);
  const Vt = modelThreshold(s, k);
  const p0 = surfacePotential(s, vg, 0, k), pL = surfacePotential(s, vg, vd, k);
  const f0 = prim(s, k, vg, p0), fL = prim(s, k, vg, pL);
  const Id = (k.mu * k.Cox * s.W / s.L) * (fL - f0);
  const x: number[] = [], psiS: number[] = [], V: number[] = [], Qi: number[] = [];
  for (let i = 0; i < nx; i++) {
    const xi = (i / (nx - 1)) * s.L;
    x.push(xi);
    let psi: number;
    if (i === 0) psi = p0;
    else if (i === nx - 1 || fL - f0 < 1e-15) psi = i === nx - 1 ? pL : p0 + (pL - p0) * (i / (nx - 1));
    else {
      // The share of the current integral reached at ψ equals the share of the channel length.
      const target = f0 + (fL - f0) * (i / (nx - 1));
      let lo = p0, hi = pL;
      for (let it = 0; it < 60; it++) {
        const m = (lo + hi) / 2;
        if (prim(s, k, vg, m) < target) lo = m; else hi = m;
      }
      psi = (lo + hi) / 2;
    }
    psiS.push(psi);
    const v = i === 0 ? 0 : i === nx - 1 ? vd : Math.min(vd, Math.max(0, quasiFermi(s, k, vg, psi)));
    V.push(v);
    Qi.push(inversionCharge(s, vg, psi, k));
  }
  // Depth grid: fine at the surface (the channel is a few nanometres thick), coarse below.
  const y: number[] = [];
  const g = 1.18;
  const first = (depth * (g - 1)) / (Math.pow(g, ny - 1) - 1);
  for (let j = 0, acc = 0; j < ny; j++) { y.push(acc); acc += first * Math.pow(g, j); }
  const n = new Float64Array(nx * ny), p = new Float64Array(nx * ny);
  const depl: number[] = [];
  const a = Math.sqrt((2 * Q * s.N) / SI.eps);
  for (let i = 0; i < nx; i++) {
    let psi = psiS[i];
    const v = V[i];
    let edge = depth;
    const slope = (ps: number) => -Math.sign(ps) * a * Math.sqrt(F(k, ps, v));
    for (let j = 0; j < ny; j++) {
      if (j > 0) {
        // RK4 over the step to the next depth, in eight sub-steps.
        const hstep = (y[j] - y[j - 1]) / 8;
        for (let m = 0; m < 8; m++) {
          const k1 = slope(psi), k2 = slope(psi + (hstep * k1) / 2), k3 = slope(psi + (hstep * k2) / 2), k4 = slope(psi + hstep * k3);
          const next = psi + (hstep / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
          psi = Math.sign(next) !== Math.sign(psi) && psi !== 0 ? 0 : next;
        }
      }
      n[j * nx + i] = ((k.ni * k.ni) / s.N) * Math.exp((psi - v) / k.Vt);
      p[j * nx + i] = s.N * Math.exp(-psi / k.Vt);
      if (edge === depth && j > 0 && p[j * nx + i] >= s.N / 2 && p[(j - 1) * nx + i] < s.N / 2) edge = y[j];
    }
    if (psiS[i] <= 0) edge = 0;
    depl.push(edge);
  }
  const vgb = vg - s.Vfb;
  const Vdsat = Math.max(0, vgb - 2 * k.phiF + (k.gamma ** 2 / 2) * (1 - Math.sqrt(1 + (4 * vgb) / k.gamma ** 2)));
  const region: MosfetRegion = vg < Vt ? 'cutoff' : vd < Vdsat ? 'linear' : 'saturation';
  return { spec: s, Vg, Vd, Vt: sg * Vt, Id: sg * Id, region, Vdsat: sg * Vdsat, x, y, n, p, psiS, V, Qi, depl };
}

// ── textbook formulas the tests compare the model with ─────────────────────

/** The square law (Shockley's long-channel model): β(Vgs − Vt − Vds/2)Vds, then β/2·(Vgs − Vt)² in saturation, A (nMOS form). */
export function squareLaw(s: MosfetSpec, Vg: number, Vd: number, Vt = modelThreshold(s)): number {
  const k = mosfetParams(s);
  const beta = (k.mu * k.Cox * s.W) / s.L;
  const ov = Vg - Vt;
  if (ov <= 0) return 0;
  return Vd < ov ? beta * (ov - Vd / 2) * Vd : (beta / 2) * ov * ov;
}

/** The bulk-charge model (Sze, eq. for the long-channel MOSFET with the depletion charge varying along the channel), A (nMOS form). */
export function bulkCharge(s: MosfetSpec, Vg: number, Vd: number): number {
  const k = mosfetParams(s);
  const beta = (k.mu * k.Cox * s.W) / s.L;
  const vgb = Vg - s.Vfb;
  const Vdsat = Math.max(0, vgb - 2 * k.phiF + (k.gamma ** 2 / 2) * (1 - Math.sqrt(1 + (4 * vgb) / k.gamma ** 2)));
  const v = Math.min(Vd, Vdsat);
  const twoPhi = 2 * k.phiF;
  return beta * ((vgb - twoPhi - v / 2) * v - (2 / 3) * k.gamma * (Math.pow(v + twoPhi, 1.5) - Math.pow(twoPhi, 1.5)));
}

/** Subthreshold slope of the depletion approximation: ln 10 · Vt · (1 + γ/(2√ψs)), V per decade. */
export function subthresholdSlope(s: MosfetSpec, psi = 1.5 * mosfetParams(s).phiF): number {
  const k = mosfetParams(s);
  return Math.LN10 * k.Vt * (1 + k.gamma / (2 * Math.sqrt(psi)));
}
