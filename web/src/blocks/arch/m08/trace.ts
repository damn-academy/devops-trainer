// A recorder of the event simulator for the models of module 8: it runs a
// circuit through a timed script of input changes and samples the watched
// wires at every time unit, so a model can show the trace as a waveform and
// step through it one unit at a time. A wire with an unknown value is
// sampled as -1.

import type { CircuitFile } from '../../../engine/logic/types';
import type { Engine8 } from './engine';

export interface Trace {
  /** Value of every watched wire at time units 0…T after the start of the script. */
  v: Record<string, number[]>;
  T: number;
}

type Sim = InstanceType<Engine8['EventSim']>;

/** Moves the simulator to time `t`, processing every event before it. */
export function advance(sim: Sim, t: number): void {
  sim.settle(t);
  if (sim.now < t) sim.now = t;
}

const read = (sim: Sim, n: string) => { const x = sim.get(n); return x.d & 1 ? x.v & 1 : -1; };

/**
 * Runs `file`: `pre` inputs are set and settled before time 0, then every step of `script` sets its
 * inputs at its time, and the watched wires are sampled up to time T.
 */
export function record(eng: Engine8, file: CircuitFile, watch: string[], pre: Record<string, number>[], script: { t: number; set: Record<string, number> }[], T: number): Trace {
  const sim = new eng.EventSim(eng.flatten(file), { trace: true });
  for (const p of pre) { for (const [k, x] of Object.entries(p)) sim.set(k, x); sim.settle(); }
  const t0 = sim.now + 1;
  advance(sim, t0);
  const v: Record<string, number[]> = Object.fromEntries(watch.map((n) => [n, [] as number[]]));
  const steps = [...script].sort((a, b) => a.t - b.t);
  let i = 0;
  for (let k = 0; k <= T; k++) {
    advance(sim, t0 + k);
    while (i < steps.length && steps[i].t === k) { for (const [n, x] of Object.entries(steps[i].set)) sim.set(n, x); i++; }
    // Let everything due at this moment happen, but nothing later.
    sim.settle(t0 + k + 1);
    for (const n of watch) v[n].push(read(sim, n));
  }
  return { v, T };
}
