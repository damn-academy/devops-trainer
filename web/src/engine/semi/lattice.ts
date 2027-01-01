// Carriers on a two-dimensional lattice of silicon (plan §9.4 (a)): the
// material constants of silicon, the intrinsic concentration and the
// mobilities as functions of temperature and doping, and a seeded particle
// model of free electrons and holes with thermal motion, generation,
// recombination, drift in a field and diffusion.
//
// The numbers come from the NSM archive of the Ioffe Institute (basic
// parameters, band structure and electrical properties of Si, read on
// 2027-01-01) and agree in order of magnitude with Sze, Physics of
// Semiconductor Devices: ni = 1·10¹⁰ cm⁻³ at 300 K, Eg(T) = 1.17 −
// 4.73·10⁻⁴·T²/(T + 636) eV, μn ≤ 1400 and μp ≤ 450 cm²/(V·s), donor and
// acceptor levels 0.045 eV, 5·10²² atoms per cm³, εr = 11.7.
//
// The particle model keeps the physics in its ratios and names what it
// changes, so every lesson can say «в модели… а в настоящем кристалле…»:
//   - a cell of the drawing stands for CELL_CM of crystal (the real lattice
//     step is 0.543 nm), so that drift and diffusion show in a few frames;
//   - the number of thermal pairs on the drawing follows the logarithm of
//     ni(T): one pair more means PAIR_STEP times more carriers (visiblePairs);
//   - generation and recombination keep the mass action law n·p = const
//     (rate r·n·p against generation r·N²), but run a million times faster
//     than in a real crystal, so pairs appear and vanish within a frame;
//   - every step moves a carrier by its drift μE·dt plus a random step of
//     variance 2D·dt, with D = μ·kT/q (the Einstein relation), so electrons
//     drift about three times faster than holes, as in silicon.
// The same seed gives the same run.

export const K_B = 8.617333262e-5; // eV/K
export const Q = 1.602176634e-19; // C
export const EPS0 = 8.8541878128e-14; // F/cm

/** Silicon at 300 K (NSM archive, Ioffe Institute; Sze). */
export const SI = {
  ni300: 1e10,
  eps: 11.7 * EPS0,
  atoms: 5e22,
  latticeNm: 0.5431,
  muN: 1400,
  muP: 450,
  /** Ionization energy of phosphorus and of boron, eV. */
  donorEv: 0.045,
  acceptorEv: 0.045,
} as const;

/** The band gap of silicon at temperature T, eV (Varshni form of the NSM archive). */
export function bandGap(T: number): number {
  return 1.17 - (4.73e-4 * T * T) / (T + 636);
}

/** The thermal voltage kT/q, V. */
export const thermalVoltage = (T: number): number => K_B * T;

/** The intrinsic concentration of silicon, cm⁻³: ni ∝ T^1.5·exp(−Eg/2kT), 1·10¹⁰ at 300 K. */
export function intrinsic(T: number): number {
  const e = (t: number) => bandGap(t) / (2 * K_B * t);
  return SI.ni300 * Math.pow(T / 300, 1.5) * Math.exp(e(300) - e(T));
}

export type CarrierKind = 'e' | 'h';

/**
 * The mobility of electrons or holes, cm²/(V·s): lattice scattering as
 * T^−2.42 (electrons) and T^−2.2 (holes), times the Caughey–Thomas fall
 * with the total impurity concentration N (cm⁻³).
 */
export function mobility(kind: CarrierKind, T = 300, N = 0): number {
  const lat = kind === 'e' ? SI.muN * Math.pow(T / 300, -2.42) : SI.muP * Math.pow(T / 300, -2.2);
  const [min, nref, a] = kind === 'e' ? [65, 8.5e16, 0.72] : [48, 6.3e16, 0.76];
  return min + (lat - min) / (1 + Math.pow(N / nref, a));
}

/** The diffusion coefficient D = μ·kT/q, cm²/s (the Einstein relation). */
export const diffusivity = (kind: CarrierKind, T = 300, N = 0): number => mobility(kind, T, N) * thermalVoltage(T);

/** Free electron and hole concentrations at full ionization of donors Nd and acceptors Na, cm⁻³ (n·p = ni²). */
export function carriers(T: number, Nd: number, Na: number): { n: number; p: number } {
  const ni = intrinsic(T);
  const half = (Nd - Na) / 2;
  const big = Math.sqrt(half * half + ni * ni);
  // The larger of the two is computed directly, the smaller from n·p = ni², so a strong doping does not lose it to rounding.
  if (half >= 0) { const n = half + big; return { n, p: (ni * ni) / n }; }
  const p = -half + big;
  return { n: (ni * ni) / p, p };
}

/** Conductivity σ = q(nμn + pμp), S/cm. */
export function conductivity(T: number, Nd: number, Na: number): number {
  const { n, p } = carriers(T, Nd, Na);
  const N = Nd + Na;
  return Q * (n * mobility('e', T, N) + p * mobility('h', T, N));
}

/** The drift velocity μE of a carrier in a field E (V/cm), cm/s; electrons move against the field. */
export const driftVelocity = (kind: CarrierKind, E: number, T = 300, N = 0): number => (kind === 'e' ? -1 : 1) * mobility(kind, T, N) * E;

// ── the particle model ─────────────────────────────────────────────────────

/** A cell of the drawing stands for this much crystal, cm (2 μm). */
export const CELL_CM = 2e-4;
/** Model time of one step, s: an electron's random step at 300 K is about half a cell. */
export const STEP_S = 1.2e-10;
/** One thermal pair more on the drawing means this many times more carriers in the crystal. */
export const PAIR_STEP = 3;
/** Thermal pairs on the drawing at 300 K. */
export const PAIRS_300 = 5;

/** The number of thermal electron-hole pairs the drawing keeps at temperature T: logarithmic in ni(T). */
export function visiblePairs(T: number, max = 16): number {
  const k = PAIRS_300 + Math.log(intrinsic(T) / SI.ni300) / Math.log(PAIR_STEP);
  return Math.max(0, Math.min(max, Math.round(k)));
}

export interface Carrier {
  id: number;
  kind: CarrierKind;
  /** Position in cells: x from 0 to w, y from 0 to h. */
  x: number;
  y: number;
  /** Where it came from: a broken bond, a donor atom, an acceptor atom. */
  from: 'thermal' | 'donor' | 'acceptor';
}

/** A dopant atom at a lattice site: phosphorus gives an electron, boron takes one. */
export interface Dopant {
  col: number;
  row: number;
  el: 'P' | 'B';
}

export type LatticeEvent =
  | { kind: 'gen'; e: number; h: number; x: number; y: number }
  | { kind: 'rec'; e: number; h: number; x: number; y: number }
  | { kind: 'wrap'; id: number; to: number };

export interface LatticeState {
  w: number;
  h: number;
  /** Model time, s. */
  t: number;
  step: number;
  carriers: Carrier[];
  dopants: Dopant[];
  /** Events of the last advance, in order. */
  events: LatticeEvent[];
  /** Net charge carried across the right edge, in carriers (electrons leftwards and holes rightwards both count +1). */
  crossed: number;
  nextId: number;
  seed: number;
}

export interface LatticeOpts {
  /** Lattice size in cells (atoms per row and rows). */
  w: number;
  h: number;
  /** Temperature, K. */
  T: number;
  /** Field along x, V/cm (positive to the right). */
  E?: number;
  seed: number;
  dopants?: Dopant[];
  /** Thermal generation on (the doping brush turns it off: at its doping levels thermal pairs are invisible). */
  thermal?: boolean;
  /** Pairs kept in equilibrium (visiblePairs(T) by default). */
  pairs?: number;
  /** Substeps per advance. */
  sub?: number;
  /** The impurity concentration the mobilities are taken at, cm⁻³ (0 for pure silicon). */
  doping?: number;
  /** Carriers leaving at the left or right edge come back on the other side (true), or stop at the edge (false). */
  wrap?: boolean;
}

/** mulberry32: a small seeded generator; the state is the seed number. */
function rnd(st: { seed: number }): number {
  st.seed = (st.seed + 0x6d2b79f5) | 0;
  let t = st.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function gauss(st: { seed: number }): number {
  const u = Math.max(1e-12, rnd(st)), v = rnd(st);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A bond lies between two neighbouring atoms: its middle in cells. Atoms sit at (col + 0.5, row + 0.5). */
function randomBond(st: { seed: number }, w: number, h: number): [number, number] {
  const col = Math.floor(rnd(st) * w), row = Math.floor(rnd(st) * h);
  return rnd(st) < 0.5 ? [Math.min(w - 0.01, col + 1), row + 0.5] : [col + 0.5, Math.min(h - 0.01, row + 1)];
}

/** The starting state: thermal pairs already in equilibrium, and an electron beside every donor and a hole beside every acceptor. */
export function latticeStart(o: LatticeOpts): LatticeState {
  const st = { seed: o.seed >>> 0 || 1 };
  const carriers: Carrier[] = [];
  let id = 1;
  const dopants = o.dopants ?? [];
  for (const d of dopants) {
    const dx = rnd(st) < 0.5 ? 0.45 : -0.45;
    carriers.push({ id: id++, kind: d.el === 'P' ? 'e' : 'h', x: clampX(d.col + 0.5 + dx, o.w), y: d.row + 0.5 + (rnd(st) - 0.5) * 0.4, from: d.el === 'P' ? 'donor' : 'acceptor' });
  }
  const s0 = minority(o, carriers);
  for (let i = 0; i < s0.pairs; i++) {
    // At equilibrium the electron of a pair has long wandered away from its hole.
    const [x, y] = randomBond(st, o.w, o.h);
    const [ex, ey] = randomBond(st, o.w, o.h);
    carriers.push({ id: id++, kind: 'e', x: ex, y: ey, from: 'thermal' });
    carriers.push({ id: id++, kind: 'h', x, y, from: 'thermal' });
  }
  return { w: o.w, h: o.h, t: 0, step: 0, carriers, dopants, events: [], crossed: 0, nextId: id, seed: st.seed };
}

const clampX = (x: number, w: number) => Math.max(0.05, Math.min(w - 0.05, x));

/** How many thermal pairs the start keeps: N² = n·p, fewer where doping already supplies one kind. */
function minority(o: LatticeOpts, carriers: Carrier[]): { pairs: number } {
  if (o.thermal === false) return { pairs: 0 };
  const N = o.pairs ?? visiblePairs(o.T);
  const ne = carriers.filter((c) => c.kind === 'e').length, nh = carriers.length - ne;
  const extra = Math.abs(ne - nh);
  // n·p = N² with n = extra + k, p = k for the minority kind: k = (−extra + √(extra² + 4N²)) / 2.
  return { pairs: Math.round((-extra + Math.sqrt(extra * extra + 4 * N * N)) / 2) };
}

/**
 * Advances the model by `steps` steps of STEP_S each. Every substep moves each
 * carrier by its drift and a random thermal step, lets thermal generation add
 * pairs at rate r·N² and lets each electron recombine with the nearest hole
 * at rate r·p, so n·p stays at N² on average (the mass action law).
 */
export function latticeAdvance(prev: LatticeState, o: LatticeOpts, steps = 1): LatticeState {
  const st = { seed: prev.seed };
  const sub = o.sub ?? 4;
  const dt = STEP_S / sub;
  const E = o.E ?? 0;
  const N = o.thermal === false ? 0 : o.pairs ?? visiblePairs(o.T);
  const wrap = o.wrap ?? true;
  // The rate constant: a pair lives about 6 steps on average at equilibrium.
  const tau = 6 * STEP_S;
  const r = N > 0 ? 1 / (tau * N) : 0;
  let carriers = prev.carriers.map((c) => ({ ...c }));
  let nextId = prev.nextId;
  let crossed = prev.crossed;
  const events: LatticeEvent[] = [];
  const Ntot = o.doping ?? 0;
  const move = (kind: CarrierKind) => {
    const D = diffusivity(kind, o.T, Ntot);
    return { sigma: Math.sqrt(2 * D * dt) / CELL_CM, drift: (driftVelocity(kind, E, o.T, Ntot) * dt) / CELL_CM };
  };
  const mv = { e: move('e'), h: move('h') };
  for (let k = 0; k < steps * sub; k++) {
    for (const c of carriers) {
      const m = mv[c.kind];
      c.x += m.drift + m.sigma * gauss(st);
      c.y += m.sigma * gauss(st);
      // Top and bottom edges reflect; the left and right edges are the contacts.
      if (c.y < 0.05) c.y = 0.1 - c.y;
      if (c.y > o.h - 0.05) c.y = 2 * (o.h - 0.05) - c.y;
      c.y = Math.max(0.05, Math.min(o.h - 0.05, c.y));
      if (c.x >= o.w || c.x < 0) {
        const right = c.x >= o.w;
        if (wrap) {
          // A carrier leaving through one contact is replaced by a new one entering at the other, as a current in a closed circuit.
          crossed += (right ? 1 : -1) * (c.kind === 'h' ? 1 : -1);
          const id = nextId++;
          events.push({ kind: 'wrap', id: c.id, to: id });
          c.id = id;
          c.x = right ? c.x - o.w : c.x + o.w;
        } else c.x = clampX(c.x, o.w);
      }
    }
    if (r > 0) {
      // Generation at rate r·N² per unit time.
      let g = r * N * N * dt;
      while (g > 0) {
        if (rnd(st) < Math.min(1, g)) {
          const [x, y] = randomBond(st, o.w, o.h);
          const e = nextId++, h = nextId++;
          // The electron flies off the broken bond: it starts most of a cell away from its hole.
          const ex = clampX(x + (rnd(st) < 0.5 ? 0.7 : -0.7), o.w), ey = Math.max(0.05, Math.min(o.h - 0.05, y + (rnd(st) - 0.5) * 0.8));
          carriers.push({ id: e, kind: 'e', x: ex, y: ey, from: 'thermal' }, { id: h, kind: 'h', x, y, from: 'thermal' });
          events.push({ kind: 'gen', e, h, x, y });
        }
        g -= 1;
      }
      // Recombination: each electron meets a hole at rate r·p; the nearest hole is the one it fills.
      const holes = carriers.filter((c) => c.kind === 'h');
      const gone = new Set<number>();
      for (const c of carriers) {
        if (c.kind !== 'e' || gone.has(c.id)) continue;
        const free = holes.filter((x) => !gone.has(x.id));
        if (!free.length) break;
        if (rnd(st) >= r * free.length * dt) continue;
        let best = free[0], bd = Infinity;
        for (const x of free) {
          const d = (x.x - c.x) ** 2 + (x.y - c.y) ** 2;
          if (d < bd) { bd = d; best = x; }
        }
        gone.add(c.id).add(best.id);
        events.push({ kind: 'rec', e: c.id, h: best.id, x: best.x, y: best.y });
      }
      if (gone.size) carriers = carriers.filter((c) => !gone.has(c.id));
    }
  }
  return { ...prev, t: prev.t + steps * STEP_S, step: prev.step + steps, carriers, events, crossed, nextId, seed: st.seed };
}

/** A whole run: the start and `frames` advances of `steps` each. */
export function latticeRun(o: LatticeOpts, frames: number, steps = 1): LatticeState[] {
  const out = [latticeStart(o)];
  for (let i = 0; i < frames; i++) out.push(latticeAdvance(out[out.length - 1], o, steps));
  return out;
}

export const count = (s: LatticeState, kind: CarrierKind): number => s.carriers.reduce((a, c) => a + (c.kind === kind ? 1 : 0), 0);

/** The mean x of carriers of one kind, cells (to see which way they drift). */
export function meanX(s: LatticeState, kind: CarrierKind): number {
  const xs = s.carriers.filter((c) => c.kind === kind);
  return xs.length ? xs.reduce((a, c) => a + c.x, 0) / xs.length : NaN;
}
