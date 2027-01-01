// The trace stream `arch.trace/v1`: one event per step of the machine, for
// the microarchitecture simulators (pipeline, caches, predictors) of the
// course. A stream is a header followed by events; as JSON Lines it is the
// header on the first line and one event per line.
//
//   header  { format: 'arch.trace/v1', isa: 'rv32ima_zicsr', harts, seed }
//   event   { k, n, h, t, pc, insn, priv, rd?, rdv?, rs1?, rs2?, ld?, st?, br?, trap?, next }
//
//   k      'i' retired instruction, 'x' instruction that raised an exception,
//          'q' entry into an interrupt handler, 'w' all harts waited (time jump)
//   n      sequence number of retired instructions (all harts)
//   h, t   hart and model time in ticks
//   pc, insn, priv   address, instruction word, mode before the step (0 U, 1 S, 3 M)
//   rd, rdv          destination register and the value written (when rd ≠ 0)
//   rs1, rs2         source registers read (when not x0)
//   ld, st           data reads and writes: [[addr, size, value, pa?], …], pa only when it differs from addr
//   br               branches and jumps: [taken ? 1 : 0, target]
//   trap             [cause, interrupt ? 1 : 0, tval, mode the handler runs in]
//   next             the program counter after the step

import type { Machine, StepRecord } from './machine';

export const TRACE_FORMAT = 'arch.trace/v1';

export interface TraceHeader {
  format: typeof TRACE_FORMAT;
  isa: 'rv32ima_zicsr';
  harts: number;
  seed: number | string;
}

export interface TraceEvent {
  k: 'i' | 'x' | 'q' | 'w';
  n: number;
  h: number;
  t: number;
  pc: number;
  insn: number;
  priv: number;
  rd?: number;
  rdv?: number;
  rs1?: number;
  rs2?: number;
  ld?: number[][];
  st?: number[][];
  br?: [number, number];
  trap?: [number, number, number, number];
  next: number;
}

const KIND = { insn: 'i', trap: 'x', irq: 'q', idle: 'w' } as const;

export function traceEvent(r: StepRecord): TraceEvent {
  const acc = (a: StepRecord['reads']) => a.map((x) => (x.addr === x.pa ? [x.addr >>> 0, x.size, x.value] : [x.addr >>> 0, x.size, x.value, x.pa >>> 0]));
  const e: TraceEvent = { k: KIND[r.kind], n: r.seq, h: r.hart, t: r.time, pc: r.pc >>> 0, insn: r.insn >>> 0, priv: r.priv, next: r.nextPc >>> 0 };
  if (r.rd) {
    e.rd = r.rd;
    e.rdv = r.rdValue >>> 0;
  }
  if (r.rs1) e.rs1 = r.rs1;
  if (r.rs2) e.rs2 = r.rs2;
  if (r.reads.length) e.ld = acc(r.reads);
  if (r.writes.length) e.st = acc(r.writes);
  if (r.branch) e.br = [r.branch.taken ? 1 : 0, r.branch.target >>> 0];
  if (r.trap) e.trap = [r.trap.cause, r.trap.irq ? 1 : 0, r.trap.tval >>> 0, r.trap.to];
  return e;
}

export function traceHeader(m: Machine): TraceHeader {
  return { format: TRACE_FORMAT, isa: 'rv32ima_zicsr', harts: m.harts.length, seed: m.cfg.seed ?? 1 };
}

/** Runs the machine for up to `limit` retired instructions and returns the trace. */
export function captureTrace(m: Machine, limit: number): { header: TraceHeader; events: TraceEvent[] } {
  const events: TraceEvent[] = [];
  m.setTrace((r) => events.push(traceEvent(r)));
  try {
    m.run(limit);
  } finally {
    m.setTrace(null);
  }
  return { header: traceHeader(m), events };
}

/** The trace as JSON Lines. */
export function traceToJsonl(t: { header: TraceHeader; events: TraceEvent[] }): string {
  return [t.header, ...t.events].map((x) => JSON.stringify(x)).join('\n') + '\n';
}
