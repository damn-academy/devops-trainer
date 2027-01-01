// Cycle mode: no delays, one clock. The combinational ops between registers
// are sorted topologically once; a clock period then runs the sequential
// ops (flip-flops, memories, keyboard, framebuffer, sequential chips) and the
// sorted ops in one tight loop over the op records, without allocating and
// without generating code. A combinational loop has no meaning without
// delays, so the compiler rejects it and names the parts of the loop.

import { flatten, type FlattenOptions, type Netlist } from './flatten';
import { Op } from './primitives';
import { compile, exec, HDR, isSeqOp, latchOp, opInputs, opOutputs } from './program';
import { findCycle } from './event';
import { bi, DEFAULT_CLOCKS, SEQ_CLOCK_INPUT, SimBase, type SettleResult, type Simulator } from './sim';
import { LogicError, type CircuitFile, type Val } from './types';

export interface CycleOptions extends FlattenOptions {
  clocks?: string[];
}

export class CycleSim extends SimBase implements Simulator {
  readonly mode = 'cycle' as const;
  /** Offsets of the combinational op records in evaluation order. */
  readonly order: Int32Array;
  /** Offsets of the sequential op records. */
  readonly seq: Int32Array;
  cycles = 0;
  private dirty = true;

  constructor(nl: Netlist, opts: CycleOptions = {}) {
    super(nl, compile(nl), opts.clocks ?? DEFAULT_CLOCKS);
    const P = this.P;
    const nOps = P.opAt.length;
    const writer = new Int32Array(P.V.length).fill(-1);
    for (let op = 0; op < nOps; op++) for (const s of opOutputs(P, op)) writer[s] = op;
    const succ: number[][] = Array.from({ length: nOps }, () => []);
    const indeg = new Int32Array(nOps);
    for (let op = 0; op < nOps; op++) {
      for (const s of new Set(opInputs(P, op).comb)) {
        const w = writer[s];
        if (w >= 0) { succ[w].push(op); indeg[op]++; }
      }
    }
    const order: number[] = [];
    const queue: number[] = [];
    for (let op = 0; op < nOps; op++) if (indeg[op] === 0) queue.push(op);
    while (queue.length) {
      const op = queue.pop()!;
      order.push(op);
      for (const q of succ[op]) if (--indeg[q] === 0) queue.push(q);
    }
    if (order.length < nOps) {
      const left = [];
      for (let op = 0; op < nOps; op++) if (indeg[op] > 0) left.push(op);
      const ring = findCycle(left, (op) => succ[op].filter((q) => indeg[q] > 0));
      const names = ring.filter((op) => P.opCell[op] >= 0).map((op) => nl.cells[P.opCell[op]].path);
      const chain = names.join(' → ');
      throw new LogicError({
        code: 'comb-loop',
        parts: names,
        message: bi(
          `В схеме есть петля без триггера: ${chain} → ${names[0]}. Выход этой цепочки снова приходит на её вход, и значение на петле зависит от того, какой вентиль переключится раньше. Потактовый режим такие петли не моделирует. Разорвите петлю триггером или соберите эту часть отдельной микросхемой, проверьте её в событийном режиме и используйте как проверенную.`,
          `The circuit has a loop without a flip-flop: ${chain} → ${names[0]}. The output of this chain comes back to its input, and the value on the loop depends on which gate switches first. Cycle mode does not simulate such loops. Break the loop with a flip-flop, or build this part as a separate chip, check it in event mode and use it as a verified chip.`,
        ),
      });
    }
    this.order = Int32Array.from(order.map((op) => P.opAt[op]));
    const seq: number[] = [];
    for (let op = 0; op < nOps; op++) {
      const at = P.opAt[op];
      const kind = P.code[at];
      if (!isSeqOp(kind)) continue;
      let clkIdx = SEQ_CLOCK_INPUT[kind as Op];
      if (kind === Op.BEHAV) {
        const b = P.behav[P.code[at + 5]];
        if (b.clk < 0) continue;
        clkIdx = b.clk;
      }
      if (clkIdx === undefined) continue;
      const clkNet = P.code[at + HDR + clkIdx];
      const ds = P.drivers[clkNet] ?? [];
      if (!ds.length || !ds.every((s) => this.clockSlots.has(s))) {
        const path = nl.cells[P.opCell[op]].path;
        throw new LogicError({
          code: 'clock',
          parts: [path],
          message: bi(
            `Элемент ${path} получает такт не от генератора такта и не от входа такта схемы. В потактовом режиме все триггеры и память переключаются одним общим тактом; если такт проходит через вентили, проверьте схему в событийном режиме.`,
            `Part ${path} takes its clock from something other than the clock generator or the circuit's clock input. In cycle mode all flip-flops and memories switch on one common clock; if the clock passes through gates, check the circuit in event mode.`,
          ),
        });
      }
      seq.push(at);
    }
    this.seq = Int32Array.from(seq);
    this.comb();
  }

  /** One pass over the combinational ops. */
  comb() {
    const P = this.P;
    const order = this.order;
    for (let k = 0; k < order.length; k++) exec(P, order[k], false);
    this.dirty = false;
  }

  set(name: string, value: number | string | Val) {
    const slot = this.sourceSlot(name);
    if (this.clockSlots.has(slot)) return; // the clock is driven by tick()
    if (this.writeSlot(slot, value)) this.dirty = true;
  }

  get(name: string): Val {
    if (this.dirty) this.comb();
    return this.read(this.netOf(name));
  }

  settle(): SettleResult {
    if (this.dirty) this.comb();
    return { stable: true, time: this.cycles, events: 0, conflicts: this.currentConflicts(this.cycles) };
  }

  tick(n = 1): SettleResult {
    const P = this.P;
    const seq = this.seq;
    for (let k = 0; k < n; k++) {
      if (this.dirty) this.comb();
      for (let j = 0; j < seq.length; j++) latchOp(P, seq[j]);
      this.comb();
      this.cycles++;
    }
    return { stable: true, time: this.cycles, events: 0, conflicts: this.currentConflicts(this.cycles) };
  }

  /** `tick` without building the result: the fast path for long runs. */
  run(n: number) {
    const P = this.P;
    const seq = this.seq;
    const order = this.order;
    if (this.dirty) this.comb();
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < seq.length; j++) latchOp(P, seq[j]);
      for (let j = 0; j < order.length; j++) exec(P, order[j], false);
    }
    this.cycles += n;
  }

  protected kbdChanged() {
    this.dirty = true;
  }
}

export function cycleSim(file: CircuitFile, opts: CycleOptions = {}): CycleSim {
  return new CycleSim(flatten(file, opts), opts);
}
