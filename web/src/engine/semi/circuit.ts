// The analog circuit solver of the semi engine: modified nodal analysis
// (MNA) with voltage sources, resistors, wires, switches, capacitors,
// diodes after the Shockley equation, LEDs, ammeters and voltmeters.
//
// Unknowns are the voltages of every node except ground and the current of
// every voltage source. Wires, closed switches and ammeters are tiny
// resistors (RON), so two wires between the same points never make the
// matrix singular and every wire reports its own current. An open switch
// and a voltmeter are absent from the matrix; a small conductance GMIN from
// every node to ground keeps a node that only a voltmeter touches solvable,
// as SPICE does.
//
// Capacitors use the backward Euler companion model (a conductance C/dt and
// a current source C/dt · v_prev), which never rings, so a step response is
// monotone as in the analytic solution. Diodes and LEDs are linearised at
// each Newton iteration (conductance dI/dV and an equivalent current) with
// SPICE's junction voltage limiting (pnjlim), so a diode across a battery
// converges instead of overflowing exp().
//
// Pure TypeScript, no allocation in the inner loop beyond one matrix per
// solve; a 50-node circuit solves in well under a millisecond per step.

export type PartKind = 'source' | 'resistor' | 'wire' | 'switch' | 'capacitor' | 'diode' | 'led' | 'ammeter' | 'voltmeter';

export type LedColor = 'red' | 'yellow' | 'green' | 'blue' | 'white';

export interface Part {
  id: string;
  kind: PartKind;
  /** First terminal: + of a source, the anode of a diode or LED, the red lead of a meter. */
  a: string;
  /** Second terminal. */
  b: string;
  /** Volts for a source, ohms for a resistor, farads for a capacitor; unused for the rest. */
  value?: number;
  /** A switch conducts when closed. */
  closed?: boolean;
  /** A capacitor's voltage (a − b) at t = 0 of a transient. */
  v0?: number;
  /** Diode saturation current, A (1e-14 by default). */
  is?: number;
  /** Diode ideality factor (1 by default). */
  n?: number;
  color?: LedColor;
  /** An LED whose current went past its limit is open from then on (set by the caller). */
  burnt?: boolean;
}

export interface Circuit {
  parts: Part[];
  /** The reference node, 0 V. */
  ground: string;
}

export interface Solution {
  /** Model time, s (0 for a DC solve). */
  t: number;
  /** Node voltages relative to ground, V. */
  v: Record<string, number>;
  /** Current through each part from terminal a to terminal b, A. */
  i: Record<string, number>;
  /** Voltage across each part, v(a) − v(b), V. */
  vd: Record<string, number>;
  converged: boolean;
  iterations: number;
  /** Sources that deliver more than SHORT_A: a wire or a switch straight across them. */
  shorts: string[];
  /** LEDs: brightness 0…1 (1 at the rated current), and whether the current is past the limit. */
  light: Record<string, { on: boolean; level: number; over: boolean }>;
}

/** Resistance of a wire, a closed switch and an ammeter, Ω. */
export const RON = 1e-4;
/** Conductance from every node to ground, S. */
export const GMIN = 1e-12;
/** Thermal voltage kT/q at 300 K, V. */
export const VT = 0.025852;
/** A source current above this is a short circuit, A. */
export const SHORT_A = 5;

/** LED forward voltage at LED_RATED_A by colour (typical indicator LEDs; a textbook model, not one part number). */
export const LED_VF: Record<LedColor, number> = { red: 1.8, yellow: 2.0, green: 2.1, blue: 3.0, white: 3.0 };
/** The current at which an indicator LED is at full brightness, A. */
export const LED_RATED_A = 0.01;
/** The current past which an indicator LED is damaged, A. */
export const LED_MAX_A = 0.03;
/** Below this current an LED gives no visible light, A. */
export const LED_ON_A = 0.0005;
const LED_N = 2;

/** Saturation current and ideality of a diode or LED part. */
export function junction(p: Part): { is: number; n: number } {
  if (p.kind === 'led') {
    const n = p.n ?? LED_N;
    const vf = LED_VF[p.color ?? 'red'];
    return { is: p.is ?? LED_RATED_A / Math.exp(vf / (n * VT)), n };
  }
  return { is: p.is ?? 1e-14, n: p.n ?? 1 };
}

/** SPICE pnjlim: limits the new junction voltage so exp() cannot explode between iterations. */
export function pnjlim(vnew: number, vold: number, nvt: number, vcrit: number): number {
  if (vnew > vcrit && Math.abs(vnew - vold) > 2 * nvt) {
    if (vold > 0) {
      const arg = 1 + (vnew - vold) / nvt;
      return arg > 0 ? vold + nvt * Math.log(arg) : vcrit;
    }
    return nvt * Math.log(vnew / nvt);
  }
  return vnew;
}

const conducting = (p: Part): boolean => {
  if (p.kind === 'switch') return !!p.closed;
  if (p.kind === 'voltmeter') return false;
  if ((p.kind === 'diode' || p.kind === 'led') && p.burnt) return false;
  return true;
};

/** Solves A x = b in place by Gaussian elimination with partial pivoting; false when singular. */
export function solveLinear(a: Float64Array, b: Float64Array, n: number): boolean {
  for (let k = 0; k < n; k++) {
    let piv = k;
    let best = Math.abs(a[k * n + k]);
    for (let r = k + 1; r < n; r++) {
      const v = Math.abs(a[r * n + k]);
      if (v > best) { best = v; piv = r; }
    }
    if (best < 1e-300) return false;
    if (piv !== k) {
      for (let c = 0; c < n; c++) { const t = a[k * n + c]; a[k * n + c] = a[piv * n + c]; a[piv * n + c] = t; }
      const t = b[k]; b[k] = b[piv]; b[piv] = t;
    }
    const d = a[k * n + k];
    for (let r = k + 1; r < n; r++) {
      const f = a[r * n + k] / d;
      if (f === 0) continue;
      for (let c = k; c < n; c++) a[r * n + c] -= f * a[k * n + c];
      b[r] -= f * b[k];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let c = r + 1; c < n; c++) s -= a[r * n + c] * b[c];
    b[r] = s / a[r * n + r];
  }
  return true;
}

/** The nodes of a circuit, ground first. */
export function nodesOf(c: Circuit): string[] {
  const set = new Set<string>([c.ground]);
  for (const p of c.parts) { set.add(p.a); set.add(p.b); }
  return [...set];
}

interface Prepared {
  nodes: string[];
  index: Map<string, number>;
  sources: Part[];
  size: number;
}

function prepare(c: Circuit): Prepared {
  const nodes = nodesOf(c);
  const index = new Map<string, number>();
  nodes.forEach((n, k) => index.set(n, k - 1)); // ground → −1
  const sources = c.parts.filter((p) => p.kind === 'source');
  return { nodes, index, sources, size: nodes.length - 1 + sources.length };
}

export interface SolveOptions {
  /** Time step for capacitors, s; absent for a DC operating point (capacitors open). */
  dt?: number;
  /** Capacitor voltages at the end of the previous step, by part id. */
  vc?: Record<string, number>;
  /** Junction voltages to start Newton from, by part id (the previous step's). */
  guess?: Record<string, number>;
  /** Model time reported in the solution. */
  t?: number;
  maxIter?: number;
}

/** One solve: a DC operating point, or one backward Euler step when `dt` is given. */
export function solve(c: Circuit, o: SolveOptions = {}): Solution {
  const pr = prepare(c);
  const { index, sources, size } = pr;
  const nv = pr.nodes.length - 1;
  const junctions = c.parts.filter((p) => (p.kind === 'diode' || p.kind === 'led') && conducting(p));
  const vj: Record<string, number> = {};
  for (const p of junctions) vj[p.id] = o.guess?.[p.id] ?? 0.6;
  const maxIter = o.maxIter ?? 200;
  let x = new Float64Array(size);
  let converged = junctions.length === 0;
  let it = 0;
  const A = new Float64Array(size * size);
  const B = new Float64Array(size);
  for (it = 1; it <= maxIter; it++) {
    A.fill(0);
    B.fill(0);
    const g = (a: number, b: number, val: number) => {
      if (a >= 0) A[a * size + a] += val;
      if (b >= 0) A[b * size + b] += val;
      if (a >= 0 && b >= 0) { A[a * size + b] -= val; A[b * size + a] -= val; }
    };
    const cur = (a: number, b: number, val: number) => {
      // a current `val` flowing from a to b through the element: leaves a, enters b
      if (a >= 0) B[a] -= val;
      if (b >= 0) B[b] += val;
    };
    for (let k = 0; k < nv; k++) A[k * size + k] += GMIN;
    let sk = 0;
    for (const p of c.parts) {
      const a = index.get(p.a)!, b = index.get(p.b)!;
      switch (p.kind) {
        case 'source': {
          const row = nv + sk++;
          if (a >= 0) { A[a * size + row] += 1; A[row * size + a] += 1; }
          if (b >= 0) { A[b * size + row] -= 1; A[row * size + b] -= 1; }
          B[row] = p.value ?? 0;
          break;
        }
        case 'resistor': g(a, b, 1 / Math.max(p.value ?? 1000, RON)); break;
        case 'wire': case 'ammeter': g(a, b, 1 / RON); break;
        case 'switch': if (p.closed) g(a, b, 1 / RON); break;
        case 'capacitor': {
          if (o.dt) {
            const geq = (p.value ?? 1e-12) / o.dt;
            g(a, b, geq);
            cur(a, b, -geq * (o.vc?.[p.id] ?? p.v0 ?? 0));
          }
          break;
        }
        case 'diode': case 'led': {
          if (!conducting(p)) break;
          const { is, n } = junction(p);
          const nvt = n * VT;
          const v = vj[p.id];
          const e = Math.exp(Math.min(v / nvt, 700));
          const id = is * (e - 1);
          const gd = (is / nvt) * e + GMIN;
          g(a, b, gd);
          cur(a, b, id - gd * v);
          break;
        }
        case 'voltmeter': break;
      }
    }
    const xa = A.slice(), xb = B.slice();
    if (!solveLinear(xa, xb, size)) return fail(pr, o.t ?? 0, it);
    x = xb;
    if (!junctions.length) { converged = true; break; }
    let done = true;
    for (const p of junctions) {
      const a = index.get(p.a)!, b = index.get(p.b)!;
      const vnew = (a >= 0 ? x[a] : 0) - (b >= 0 ? x[b] : 0);
      const { is, n } = junction(p);
      const nvt = n * VT;
      const vcrit = nvt * Math.log(nvt / (Math.SQRT2 * is));
      const lim = pnjlim(vnew, vj[p.id], nvt, vcrit);
      if (Math.abs(lim - vj[p.id]) > 1e-9 + 1e-6 * Math.abs(lim) || lim !== vnew) done = false;
      vj[p.id] = lim;
    }
    if (done) { converged = true; break; }
  }
  return finish(c, pr, x, o, converged, Math.min(it, maxIter));
}

function fail(pr: Prepared, t: number, iterations: number): Solution {
  return { t, v: Object.fromEntries(pr.nodes.map((n) => [n, NaN])), i: {}, vd: {}, converged: false, iterations, shorts: [], light: {} };
}

function finish(c: Circuit, pr: Prepared, x: Float64Array, o: SolveOptions, converged: boolean, iterations: number): Solution {
  const nv = pr.nodes.length - 1;
  const v: Record<string, number> = {};
  for (const n of pr.nodes) { const k = pr.index.get(n)!; v[n] = k >= 0 ? x[k] : 0; }
  const i: Record<string, number> = {};
  const vd: Record<string, number> = {};
  const shorts: string[] = [];
  const light: Solution['light'] = {};
  let sk = 0;
  for (const p of c.parts) {
    const d = v[p.a] - v[p.b];
    vd[p.id] = d;
    switch (p.kind) {
      case 'source': {
        // The MNA unknown is the current into the + terminal from the circuit side; a→b through the source is the same.
        const cur = x[nv + sk++];
        i[p.id] = cur;
        if (Math.abs(cur) > SHORT_A) shorts.push(p.id);
        break;
      }
      case 'resistor': i[p.id] = d / Math.max(p.value ?? 1000, RON); break;
      case 'wire': case 'ammeter': i[p.id] = d / RON; break;
      case 'switch': i[p.id] = p.closed ? d / RON : 0; break;
      case 'capacitor': i[p.id] = o.dt ? ((p.value ?? 1e-12) / o.dt) * (d - (o.vc?.[p.id] ?? p.v0 ?? 0)) : 0; break;
      case 'diode': case 'led': {
        if (!conducting(p)) { i[p.id] = 0; break; }
        const { is, n } = junction(p);
        i[p.id] = is * (Math.exp(Math.min(d / (n * VT), 700)) - 1);
        break;
      }
      case 'voltmeter': i[p.id] = 0; break;
    }
    if (p.kind === 'led') {
      const cur = i[p.id];
      light[p.id] = { on: cur > LED_ON_A, level: Math.max(0, Math.min(1, cur / LED_RATED_A)), over: cur > LED_MAX_A };
    }
  }
  return { t: o.t ?? 0, v, i, vd, converged, iterations, shorts, light };
}

/** A transient run: capacitors start at their v0 and each step advances by dt with backward Euler. */
export class Transient {
  t = 0;
  vc: Record<string, number> = {};
  private guess: Record<string, number> = {};
  constructor(public circuit: Circuit, public dt: number) {
    for (const p of circuit.parts) if (p.kind === 'capacitor') this.vc[p.id] = p.v0 ?? 0;
  }
  /** The solution at the current time, before any step (capacitors hold their voltages). */
  now(): Solution {
    return solve(this.circuit, { dt: this.dt * 1e-9, vc: this.vc, guess: this.guess, t: this.t });
  }
  step(): Solution {
    this.t += this.dt;
    const s = solve(this.circuit, { dt: this.dt, vc: this.vc, guess: this.guess, t: this.t });
    for (const p of this.circuit.parts) {
      if (p.kind === 'capacitor') this.vc[p.id] = s.vd[p.id];
      if (p.kind === 'diode' || p.kind === 'led') this.guess[p.id] = s.vd[p.id];
    }
    return s;
  }
}

export interface Crossing {
  node: string;
  level: number;
  /** Seconds from the start, linearly interpolated between steps; null when the node never got there. */
  t: number | null;
}

/** Runs a transient for `tEnd` seconds in `steps` steps and returns the samples of the nodes asked for. */
export function runTransient(c: Circuit, tEnd: number, steps: number, nodes: string[]): { t: number[]; v: Record<string, number[]>; last: Solution } {
  const tr = new Transient(c, tEnd / steps);
  const first = tr.now();
  const t = [0];
  const v: Record<string, number[]> = Object.fromEntries(nodes.map((n) => [n, [first.v[n] ?? 0]]));
  let last = first;
  for (let k = 0; k < steps; k++) {
    last = tr.step();
    t.push(last.t);
    for (const n of nodes) v[n].push(last.v[n] ?? 0);
  }
  return { t, v, last };
}

/** The first time a sampled curve reaches `level` (rising or falling), interpolated; null when it never does. */
export function crossing(t: number[], v: number[], level: number): number | null {
  const rising = v[v.length - 1] >= v[0];
  for (let k = 1; k < v.length; k++) {
    const a = v[k - 1], b = v[k];
    if (rising ? a < level && b >= level : a > level && b <= level) return t[k - 1] + ((level - a) / (b - a)) * (t[k] - t[k - 1]);
  }
  return rising ? (v[0] >= level ? 0 : null) : v[0] <= level ? 0 : null;
}

/** Sum of the currents leaving `node` through every conducting part: zero by Kirchhoff's current law, up to GMIN leaks. */
export function kclResidual(c: Circuit, s: Solution, node: string): number {
  let sum = 0;
  for (const p of c.parts) {
    if (p.a === node) sum += s.i[p.id] ?? 0;
    if (p.b === node) sum -= s.i[p.id] ?? 0;
  }
  return sum;
}
