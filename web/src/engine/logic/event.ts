// Event mode: every primitive has an integer delay, and a change travels
// through the circuit as events on a timing wheel. The delay is inertial: if
// an input pulse is shorter than the delay of a gate, the gate swallows it
// (a new evaluation cancels the pending change). Feedback loops are allowed,
// so latches built from gates work; a circuit that never comes to rest is
// stopped after an event limit, and the engine names the ring of parts that
// keeps changing.

import { flatten, type FlattenOptions, type Netlist } from './flatten';
import { Op } from './primitives';
import { compile, exec, HDR, type Program } from './program';
import { bi, DEFAULT_CLOCKS, SimBase, type Conflict, type Oscillation, type SettleResult, type Simulator } from './sim';
import type { CircuitFile, Val } from './types';

export interface EventOptions extends FlattenOptions {
  /** Inputs that act as clocks for `tick()` (default clk, clock, CLK). */
  clocks?: string[];
  /** Events per settle before the circuit is declared oscillating. */
  maxEvents?: number;
  /** Record every net change for the waveform view. */
  trace?: boolean;
}

export interface TraceEntry {
  t: number;
  net: number;
  v: number;
  d: number;
}

export class EventSim extends SimBase implements Simulator {
  readonly mode = 'event' as const;
  now = 0;
  readonly traceLog: TraceEntry[] = [];
  private readonly wheel: number[][];
  private readonly wmask: number;
  private pending = 0;
  private readonly pendGen: Int32Array;
  private readonly pendOn: Uint8Array;
  private readonly pendV: Int32Array;
  private readonly pendD: Int32Array;
  private readonly readers: Int32Array[];
  private readonly opDelay: Int32Array;
  private readonly stamp: Int32Array;
  private stampNo = 1;
  private readonly recent = new Int32Array(4096);
  private recentPos = 0;
  private conflictOn: Uint8Array;
  private readonly maxEvents: number;
  private readonly trace: boolean;

  constructor(nl: Netlist, opts: EventOptions = {}) {
    super(nl, compile(nl, { event: true }), opts.clocks ?? DEFAULT_CLOCKS);
    const P = this.P;
    const nSlots = P.V.length;
    let maxDelay = 1;
    this.opDelay = new Int32Array(P.opAt.length);
    for (let op = 0; op < P.opAt.length; op++) {
      const ci = P.opCell[op];
      const d = ci >= 0 ? nl.cells[ci].delay : 0;
      this.opDelay[op] = d;
      if (d > maxDelay) maxDelay = d;
    }
    let size = 2;
    while (size <= maxDelay) size <<= 1;
    this.wheel = Array.from({ length: size }, () => []);
    this.wmask = size - 1;
    this.pendGen = new Int32Array(nSlots);
    this.pendOn = new Uint8Array(nSlots);
    this.pendV = new Int32Array(nSlots);
    this.pendD = new Int32Array(nSlots);
    this.stamp = new Int32Array(P.opAt.length);
    this.conflictOn = new Uint8Array(P.conflicts.length);
    const lists: number[][] = Array.from({ length: nSlots }, () => []);
    for (let op = 0; op < P.opAt.length; op++) {
      const at = P.opAt[op];
      const nIn = P.code[at + 2];
      for (let k = 0; k < nIn; k++) lists[P.code[at + HDR + k]].push(op);
    }
    // A driver slot of a shared net is read by its RESOLVE op.
    this.readers = lists.map((l) => Int32Array.from(new Set(l)));
    this.maxEvents = opts.maxEvents ?? Math.max(20000, 200 * P.opAt.length);
    this.trace = !!opts.trace;
    // Time 0: every op computes its outputs once.
    for (let op = 0; op < P.opAt.length; op++) this.evaluate(op);
    this.settle();
  }

  set(name: string, value: number | string | Val) {
    const slot = this.sourceSlot(name);
    if (this.writeSlot(slot, value)) this.changed(slot);
  }

  get(name: string): Val {
    return this.read(this.netOf(name));
  }

  protected kbdChanged(ci: number) {
    const op = this.P.cellOp[ci];
    if (op >= 0) this.evaluate(op);
  }

  /** A slot got a new value now: re-evaluate what reads it. */
  private changed(slot: number) {
    if (this.trace && slot < this.P.nNets) this.traceLog.push({ t: this.now, net: slot, v: this.P.V[slot], d: this.P.D[slot] });
    const rs = this.readers[slot];
    for (let k = 0; k < rs.length; k++) {
      const op = rs[k];
      if (this.P.opCell[op] < 0) this.resolveNow(op);
      else if (this.stamp[op] !== this.stampNo) {
        this.stamp[op] = this.stampNo;
        this.dirty.push(op);
      }
    }
  }

  private dirty: number[] = [];

  private resolveNow(op: number) {
    const P = this.P;
    const net = P.resolveNet[op];
    const v = P.V[net];
    const d = P.D[net];
    const at = P.opAt[op];
    exec(P, at, true);
    const k = P.code[at + 4];
    const on = P.conflicts[k] !== 0 ? 1 : 0;
    if (on && !this.conflictOn[k]) this.conflictLog.push(this.describeConflict(net, this.now));
    this.conflictOn[k] = on;
    if (P.V[net] !== v || P.D[net] !== d) this.changed(net);
  }

  readonly conflictLog: Conflict[] = [];

  private evaluate(op: number) {
    const P = this.P;
    const at = P.opAt[op];
    this.recent[this.recentPos++ & 4095] = op;
    exec(P, at, true);
    const nIn = P.code[at + 2];
    const nOut = P.code[at + 3];
    const delay = this.opDelay[op];
    for (let j = 0; j < nOut; j++) {
      const p = P.code[at + HDR + nIn + j];
      const r = P.realOf[p];
      if (r < 0) continue; // RESOLVE writes its net directly
      const v = P.V[p];
      const d = P.D[p];
      if (this.pendOn[p]) {
        if (this.pendV[p] === v && this.pendD[p] === d) continue;
        this.pendOn[p] = 0;
        this.pendGen[p]++;
        this.pending--;
      }
      if (P.V[r] === v && P.D[r] === d) continue;
      this.pendOn[p] = 1;
      this.pendV[p] = v;
      this.pendD[p] = d;
      this.pending++;
      this.wheel[(this.now + delay) & this.wmask].push(p, this.pendGen[p], this.now + delay);
    }
  }

  /** Processes events until the circuit is quiet (or until time `until`). */
  settle(until = Infinity): SettleResult {
    const P = this.P;
    const startConflicts = this.conflictLog.length;
    let events = 0;
    for (;;) {
      while (this.dirty.length) {
        const ops = this.dirty;
        this.dirty = [];
        this.stampNo++;
        for (const op of ops) this.evaluate(op);
      }
      const slot = this.now & this.wmask;
      const bucket = this.wheel[slot];
      if (bucket.length) {
        this.wheel[slot] = [];
        for (let i = 0; i < bucket.length; i += 3) {
          const p = bucket[i];
          if (bucket[i + 1] !== this.pendGen[p] || !this.pendOn[p]) continue;
          this.pendOn[p] = 0;
          this.pending--;
          const r = P.realOf[p];
          if (P.V[r] !== this.pendV[p] || P.D[r] !== this.pendD[p]) {
            P.V[r] = this.pendV[p];
            P.D[r] = this.pendD[p];
            events++;
            this.changed(r);
          }
        }
        if (events > this.maxEvents) {
          return { stable: false, time: this.now, events, oscillation: this.oscillation(), conflicts: this.conflictLog.slice(startConflicts) };
        }
        continue;
      }
      if (this.pending === 0 || this.now + 1 >= until) break;
      this.now++;
    }
    return { stable: this.pending === 0, time: this.now, events, conflicts: this.conflictLog.slice(startConflicts) };
  }

  tick(n = 1): SettleResult {
    let last: SettleResult = { stable: true, time: this.now, events: 0, conflicts: [] };
    let events = 0;
    const conflicts: Conflict[] = [];
    for (let k = 0; k < n; k++) {
      for (const level of [1, 0]) {
        for (const s of this.clockSlots) if (this.writeSlot(s, level)) this.changed(s);
        last = this.settle();
        events += last.events;
        conflicts.push(...last.conflicts);
        if (!last.stable) return { ...last, events, conflicts };
      }
    }
    return { ...last, events, conflicts };
  }

  /** Runs for `dt` time units, toggling clock parts every `half` units (default 10). */
  run(dt: number): SettleResult {
    const end = this.now + dt;
    const clocks = this.nl.cells.map((c, i) => ({ half: Math.max(1, Number(c.part.params?.half ?? 10)), c, slot: this.P.cellSlot[i] })).filter((x) => x.c.type === 'clock');
    let events = 0;
    const conflicts: Conflict[] = [];
    for (;;) {
      let next = end;
      for (const { half } of clocks) next = Math.min(next, (Math.floor(this.now / half) + 1) * half);
      const r = this.settle(next);
      events += r.events;
      conflicts.push(...r.conflicts);
      if (r.oscillation) return { ...r, events, conflicts };
      if (next >= end) { this.now = Math.max(this.now, end); return { ...r, events, conflicts, time: this.now }; }
      this.now = next;
      for (const { half, slot } of clocks) {
        if (this.now % half === 0 && this.writeSlot(slot, Math.floor(this.now / half) % 2)) this.changed(slot);
      }
    }
  }

  /** The ring of parts that keeps changing, found among the last evaluated ops. */
  private oscillation(): Oscillation {
    const P = this.P;
    const hot = new Set<number>();
    for (let k = 0; k < Math.min(this.recentPos, 4096); k++) hot.add(this.recent[k]);
    // op → ops it feeds (through RESOLVE ops as well).
    const next = (op: number): number[] => {
      const at = P.opAt[op];
      const nIn = P.code[at + 2];
      const out: number[] = [];
      for (let j = 0; j < P.code[at + 3]; j++) {
        const p = P.code[at + HDR + nIn + j];
        const r = P.realOf[p] >= 0 ? P.realOf[p] : p;
        for (const q of this.readers[r]) {
          if (P.opCell[q] < 0) { for (const q2 of this.readers[P.resolveNet[q]]) out.push(q2); } else out.push(q);
        }
      }
      return out.filter((q) => hot.has(q));
    };
    const ring = findCycle([...hot], next);
    const names = (ring.length ? ring : [...hot].slice(0, 8)).filter((op) => P.opCell[op] >= 0).map((op) => this.nl.cells[P.opCell[op]].path);
    const chain = names.join(' → ');
    return {
      ring: names,
      message: bi(
        `Схема колеблется: изменение бежит по кольцу ${chain}${names.length > 1 ? ' → ' + names[0] : ''} и не затихает, поэтому выходы не приходят к постоянному значению. Так бывает, когда кольцо замыкается через нечётное число инверсий. Разорвите кольцо или добавьте в него управляющий вход, который его остановит.`,
        `The circuit oscillates: a change runs around the ring ${chain}${names.length > 1 ? ' → ' + names[0] : ''} and never dies down, so the outputs never settle. This happens when a ring closes through an odd number of inversions. Break the ring or add a control input that stops it.`,
      ),
    };
  }

  /** Bus conflicts at this moment. */
  conflicts(): Conflict[] {
    return this.currentConflicts(this.now);
  }
}

/** A directed cycle among `nodes` (iterative DFS), as a list of nodes, or []. */
export function findCycle(nodes: number[], next: (n: number) => number[]): number[] {
  const color = new Map<number, number>();
  for (const start of nodes) {
    if (color.get(start)) continue;
    const stack: { n: number; it: number[]; i: number }[] = [{ n: start, it: next(start), i: 0 }];
    const path = [start];
    color.set(start, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i >= top.it.length) {
        color.set(top.n, 2);
        stack.pop();
        path.pop();
        continue;
      }
      const m = top.it[top.i++];
      const cm = color.get(m) ?? 0;
      if (cm === 1) return path.slice(path.indexOf(m));
      if (cm === 0) {
        color.set(m, 1);
        path.push(m);
        stack.push({ n: m, it: next(m), i: 0 });
      }
    }
  }
  return [];
}

export function eventSim(file: CircuitFile, opts: EventOptions = {}): EventSim {
  return new EventSim(flatten(file, opts), opts);
}

export { Op };
export type { Program };
