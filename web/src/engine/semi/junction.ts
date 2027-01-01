// A one-dimensional p-n junction solved from first principles (plan §9.4 (b)):
// the Poisson equation for the potential and the steady continuity equations
// for electrons and holes with drift, diffusion and Shockley–Read–Hall
// recombination, discretised by Scharfetter and Gummel on up to 200 nodes
// and solved by Gummel's decoupled iteration with bias continuation.
//
//   d²ψ/dx² = −q(p − n + Nd − Na)/ε
//   dJn/dx =  qR,   Jn =  qμn·n·E + qDn·dn/dx
//   dJp/dx = −qR,   Jp =  qμp·p·E − qDp·dp/dx
//   R = (np − ni²) / (τp(n + ni) + τn(p + ni))
//
// The n region is on the left and the p region on the right, as the model
// «Переход» draws them. Both ends are ohmic contacts in equilibrium with the
// neutral material; the bias V is applied to the p contact, so V > 0 is the
// forward direction. A positive current J flows from p to n inside the
// device, that is, it is the forward current.
//
// Internally the potential is in units of kT/q, the concentrations in units
// of ni and lengths in cm. The tests (tests/arch-m03.test.ts) compare the
// depletion width and the built-in voltage with the depletion approximation
// and the current with the shape of the Shockley curve.

import { Q, SI, intrinsic, mobility, thermalVoltage } from './lattice';

export interface JunctionSpec {
  /** Donor concentration of the n region (left), cm⁻³. */
  Nd: number;
  /** Acceptor concentration of the p region (right), cm⁻³. */
  Na: number;
  /** Temperature, K (300 by default). */
  T?: number;
  /** Total length, cm (by default six depletion widths at −3 V, at least 1 μm). */
  length?: number;
  /** Nodes of the grid, at most 200 (200 by default). */
  nodes?: number;
  /** Minority carrier lifetime, s (1 μs by default). */
  tau?: number;
  /** Junction area, cm² (100 × 100 μm by default). */
  area?: number;
}

export interface JunctionSolution {
  V: number;
  /** Node positions, cm; the metallurgical junction is in the middle. */
  x: number[];
  /** Electrostatic potential, V (0 at the n contact in equilibrium). */
  psi: number[];
  /** Electric field, V/cm (positive to the right). */
  E: number[];
  /** Electron and hole concentrations, cm⁻³. */
  n: number[];
  p: number[];
  /** Net doping Nd − Na, cm⁻³. */
  doping: number[];
  /** The bottom of the conduction band relative to its value at the n contact, eV (−ψ). */
  Ec: number[];
  /** Current density (forward positive), A/cm², and current through the area, A. */
  J: number;
  I: number;
  /** Depletion width from the uncompensated charge on each side (∫(Nd − n + p)dx / Nd and the same for p), cm. */
  W: number;
  xn: number;
  xp: number;
  /** The potential step across the device, V: Vbi − V. */
  drop: number;
  /** Largest field magnitude, V/cm. */
  Emax: number;
  iterations: number;
  converged: boolean;
}

const B = (x: number): number => {
  const a = Math.abs(x);
  if (a < 1e-6) return 1 - x / 2;
  if (x > 700) return x * Math.exp(-x);
  return x / Math.expm1(x);
};

/** Solves a tridiagonal system in place (Thomas algorithm): a sub, b main, c super, d right side. */
function tridiag(a: Float64Array, b: Float64Array, c: Float64Array, d: Float64Array): Float64Array {
  const n = b.length;
  const cp = new Float64Array(n), dp = new Float64Array(n), x = new Float64Array(n);
  cp[0] = c[0] / b[0];
  dp[0] = d[0] / b[0];
  for (let i = 1; i < n; i++) {
    const m = b[i] - a[i] * cp[i - 1];
    cp[i] = c[i] / m;
    dp[i] = (d[i] - a[i] * dp[i - 1]) / m;
  }
  x[n - 1] = dp[n - 1];
  for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
  return x;
}

/** The depletion approximation (Sze, ch. 2): built-in voltage, width, its parts and the peak field. */
export function depletionApprox(spec: JunctionSpec, V = 0): { Vbi: number; W: number; xn: number; xp: number; Emax: number } {
  const T = spec.T ?? 300;
  const ni = intrinsic(T);
  const Vbi = thermalVoltage(T) * Math.log((spec.Na * spec.Nd) / (ni * ni));
  const eps = SI.eps;
  const W = Math.sqrt(((2 * eps * Math.max(0, Vbi - V)) / Q) * (1 / spec.Na + 1 / spec.Nd));
  const xn = (W * spec.Na) / (spec.Na + spec.Nd);
  const xp = W - xn;
  return { Vbi, W, xn, xp, Emax: (Q * spec.Nd * xn) / eps };
}

/** The default length of the device: six depletion widths at −3 V, at least 1 μm. */
export const defaultLength = (spec: JunctionSpec): number => Math.max(1e-4, 6 * depletionApprox(spec, -3).W);

/**
 * The ideal (Shockley) current density of this diode, A/cm²: J0·(exp(V/Vt) − 1)
 * with the short-diode J0 = q·ni²·(Dp/(Nd·w_n) + Dn/(Na·w_p)), where w_n and
 * w_p are the neutral widths, because the regions are much shorter than the
 * diffusion lengths.
 */
export function shockley(spec: JunctionSpec, V: number): number {
  const T = spec.T ?? 300;
  const ni = intrinsic(T);
  const L = spec.length ?? defaultLength(spec);
  const d = depletionApprox(spec, V);
  const wn = Math.max(1e-7, L / 2 - d.xn), wp = Math.max(1e-7, L / 2 - d.xp);
  const Vt = thermalVoltage(T);
  const Dp = mobility('h', T, spec.Nd) * Vt, Dn = mobility('e', T, spec.Na) * Vt;
  const J0 = Q * ni * ni * (Dp / (spec.Nd * wn) + Dn / (spec.Na * wp));
  return J0 * Math.expm1(V / Vt);
}

interface Grid {
  N: number;
  h: number;
  x: number[];
  C: Float64Array; // net doping / ni
  Dn: Float64Array; // at midpoints i+1/2, cm²/s
  Dp: Float64Array;
  lam2inv: number; // q·ni/(ε·Vt), cm⁻²
  tau: number;
  Vt: number;
  ni: number;
  uL: number;
  uR0: number;
  nL: number;
  pL: number;
  nR: number;
  pR: number;
}

function grid(spec: JunctionSpec): Grid {
  const T = spec.T ?? 300;
  const N = Math.max(21, Math.min(200, Math.round(spec.nodes ?? 200)));
  const L = spec.length ?? defaultLength(spec);
  const h = L / (N - 1);
  const ni = intrinsic(T);
  const Vt = thermalVoltage(T);
  const x = Array.from({ length: N }, (_, i) => i * h);
  const C = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const at = x[i] - L / 2;
    C[i] = (Math.abs(at) < h * 1e-6 ? (spec.Nd - spec.Na) / 2 : at < 0 ? spec.Nd : -spec.Na) / ni;
  }
  const Dn = new Float64Array(N - 1), Dp = new Float64Array(N - 1);
  for (let i = 0; i < N - 1; i++) {
    const mid = (x[i] + x[i + 1]) / 2 - L / 2;
    const Nimp = mid < 0 ? spec.Nd : spec.Na;
    Dn[i] = mobility('e', T, Nimp) * Vt;
    Dp[i] = mobility('h', T, Nimp) * Vt;
  }
  const neutral = (c: number) => (c >= 0 ? { n: c / 2 + Math.sqrt((c * c) / 4 + 1), p: 0 } : { n: 0, p: -c / 2 + Math.sqrt((c * c) / 4 + 1) });
  const l = neutral(C[0]), r = neutral(C[N - 1]);
  const nL = l.n, pL = 1 / nL, pR = r.p, nR = 1 / pR;
  return { N, h, x, C, Dn, Dp, lam2inv: (Q * ni) / (SI.eps * Vt), tau: spec.tau ?? 1e-6, Vt, ni, uL: Math.log(nL), uR0: -Math.log(pR), nL, pL, nR, pR };
}

interface State {
  u: Float64Array;
  n: Float64Array;
  p: Float64Array;
}

/** Newton on the Poisson equation with the quasi-Fermi potentials of (n, p) held fixed. Returns the largest update. */
function poisson(g: Grid, s: State, uR: number): number {
  const { N, h } = g;
  const h2 = 1 / (h * h);
  let worst = 0;
  for (let it = 0; it < 60; it++) {
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
    b[0] = 1; d[0] = 0; b[N - 1] = 1; d[N - 1] = 0;
    for (let i = 1; i < N - 1; i++) {
      const F = (s.u[i + 1] - 2 * s.u[i] + s.u[i - 1]) * h2 + g.lam2inv * (s.p[i] - s.n[i] + g.C[i]);
      a[i] = h2;
      c[i] = h2;
      b[i] = -2 * h2 - g.lam2inv * (s.p[i] + s.n[i]);
      d[i] = -F;
    }
    const du = tridiag(a, b, c, d);
    let m = 0;
    for (let i = 1; i < N - 1; i++) {
      // Damped update: at most 1 kT/q per node per step keeps the exponentials tame.
      const step = Math.max(-1, Math.min(1, du[i]));
      s.u[i] += step;
      const e = Math.exp(step);
      s.n[i] *= e;
      s.p[i] /= e;
      m = Math.max(m, Math.abs(du[i]));
    }
    s.u[0] = g.uL;
    s.u[N - 1] = uR;
    worst = Math.max(worst, m);
    if (m < 1e-10) break;
  }
  return worst;
}

/** The continuity equations for n and then p (Scharfetter–Gummel fluxes, SRH linearised around the current state). */
function continuity(g: Grid, s: State): void {
  const { N, h } = g;
  const h2 = 1 / (h * h);
  const den = (i: number) => g.tau * (s.n[i] + 1) + g.tau * (s.p[i] + 1);
  {
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
    b[0] = 1; d[0] = g.nL; b[N - 1] = 1; d[N - 1] = g.nR;
    for (let i = 1; i < N - 1; i++) {
      const dp = s.u[i + 1] - s.u[i], dm = s.u[i] - s.u[i - 1];
      const Dd = den(i);
      c[i] = g.Dn[i] * B(dp) * h2;
      a[i] = g.Dn[i - 1] * B(-dm) * h2;
      b[i] = -g.Dn[i] * B(-dp) * h2 - g.Dn[i - 1] * B(dm) * h2 - s.p[i] / Dd;
      d[i] = -1 / Dd;
    }
    const n = tridiag(a, b, c, d);
    for (let i = 0; i < N; i++) s.n[i] = Math.max(n[i], 1e-300);
  }
  {
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
    b[0] = 1; d[0] = g.pL; b[N - 1] = 1; d[N - 1] = g.pR;
    for (let i = 1; i < N - 1; i++) {
      const dp = s.u[i + 1] - s.u[i], dm = s.u[i] - s.u[i - 1];
      const Dd = den(i);
      c[i] = -g.Dp[i] * B(-dp) * h2;
      a[i] = -g.Dp[i - 1] * B(dm) * h2;
      b[i] = g.Dp[i] * B(dp) * h2 + g.Dp[i - 1] * B(-dm) * h2 + s.n[i] / Dd;
      d[i] = 1 / Dd;
    }
    const p = tridiag(a, b, c, d);
    for (let i = 0; i < N; i++) s.p[i] = Math.max(p[i], 1e-300);
  }
}

/** Gummel iterations at the contact potential uR until the potential stops changing. */
function gummel(g: Grid, s: State, uR: number): { it: number; ok: boolean } {
  s.u[g.N - 1] = uR;
  for (let it = 1; it <= 400; it++) {
    const du = poisson(g, s, uR);
    continuity(g, s);
    if (du < 1e-7) return { it, ok: true };
  }
  return { it: 400, ok: false };
}

function equilibrium(g: Grid): State {
  const u = new Float64Array(g.N), n = new Float64Array(g.N), p = new Float64Array(g.N);
  for (let i = 0; i < g.N; i++) {
    u[i] = Math.asinh(g.C[i] / 2);
    n[i] = Math.exp(u[i]);
    p[i] = Math.exp(-u[i]);
  }
  const s = { u, n, p };
  poisson(g, s, g.uR0);
  return s;
}

function result(spec: JunctionSpec, g: Grid, s: State, V: number, it: number, ok: boolean): JunctionSolution {
  const { N, h, ni, Vt } = g;
  const psi = Array.from(s.u, (u) => (u - g.uL) * Vt);
  const E = psi.map((_, i) => -(psi[Math.min(N - 1, i + 1)] - psi[Math.max(0, i - 1)]) / ((Math.min(N - 1, i + 1) - Math.max(0, i - 1)) * h));
  const n = Array.from(s.n, (v) => v * ni), p = Array.from(s.p, (v) => v * ni);
  const doping = Array.from(g.C, (v) => v * ni);
  // The current from the flux at every midpoint; the mean of the middle half is the reported value.
  const flux: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    const d = s.u[i + 1] - s.u[i];
    const jn = (g.Dn[i] / h) * (B(d) * s.n[i + 1] - B(-d) * s.n[i]);
    const jp = (g.Dp[i] / h) * (B(d) * s.p[i] - B(-d) * s.p[i + 1]);
    flux.push(-(jn + jp) * Q * ni);
  }
  const mid = flux.slice(Math.floor(N / 4), Math.ceil((3 * N) / 4));
  const J = mid.reduce((a, b) => a + b, 0) / mid.length;
  let qn = 0, qp = 0;
  for (let i = 0; i < N; i++) {
    const w = i === 0 || i === N - 1 ? h / 2 : h;
    const rho = doping[i] - n[i] + p[i];
    if (doping[i] > 0) qn += Math.max(0, rho) * w;
    else if (doping[i] < 0) qp += Math.max(0, -rho) * w;
  }
  const xn = qn / spec.Nd, xp = qp / spec.Na;
  return {
    V, x: g.x, psi, E, n, p, doping, Ec: psi.map((v) => -v), J, I: J * (spec.area ?? 1e-4), W: xn + xp, xn, xp,
    drop: psi[0] - psi[N - 1], Emax: Math.max(...E.map(Math.abs)), iterations: it, converged: ok,
  };
}

/**
 * Solves the junction at each bias in `Vs` (volts, from −3 to +1 by the model's
 * knob). Each bias is reached from equilibrium in steps of at most 0.05 V, and
 * the sweep reuses the last solution, so a sorted list costs little more than
 * its last point.
 */
export function sweepJunction(spec: JunctionSpec, Vs: number[]): JunctionSolution[] {
  const g = grid(spec);
  const eq = equilibrium(g);
  const out = new Map<number, JunctionSolution>();
  for (const dir of [1, -1]) {
    const targets = [...new Set(Vs.filter((v) => (dir > 0 ? v >= 0 : v < 0)))].sort((a, b) => dir * (a - b));
    const s: State = { u: eq.u.slice(), n: eq.n.slice(), p: eq.p.slice() };
    let at = 0;
    let its = 0;
    let ok = true;
    if (dir > 0 && targets[0] === 0) {
      const r = gummel(g, s, g.uR0);
      out.set(0, result(spec, g, s, 0, r.it, r.ok));
      targets.shift();
    }
    for (const V of targets) {
      while (Math.abs(V - at) > 1e-12) {
        at = dir > 0 ? Math.min(V, at + 0.05) : Math.max(V, at - 0.05);
        const r = gummel(g, s, g.uR0 + at / g.Vt);
        its += r.it;
        ok = ok && r.ok;
      }
      out.set(V, result(spec, g, s, V, its, ok));
    }
  }
  return Vs.map((v) => out.get(v)!);
}

/** The solution at one bias. */
export const solveJunction = (spec: JunctionSpec, V: number): JunctionSolution => sweepJunction(spec, [V])[0];

