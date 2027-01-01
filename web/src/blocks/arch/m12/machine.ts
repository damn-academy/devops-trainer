// Krokha-8 as a circuit of the logic engine (plan §6, module 12, model LOG):
// the registers are D flip-flops with a write enable, the memory is a RAM of
// 16 bytes, the control store is a ROM of 64 rows of 21 bits, and the one
// bus is a net driven by six tri-state buffers, so a microinstruction that
// lets two sources write at once gets the engine's own bus conflict with both
// drivers named. Three small chips run as behavioural models of the course
// library: the ALU, the incrementer of the program counter and the
// microsequencer, which picks the next row of the control store. The zero
// flag is a NOR of the eight bits of A.
//
// `runMachine` runs a program microstep by microstep in cycle mode and
// records, for each microstep, the row, the control word, who writes the
// bus, who reads it and the value on it. `checkTask` runs the test programs
// of a task with the learner's rows and compares the machine with the
// reference interpreter of isa.ts. This file loads with the engine (the
// models and the widget import it lazily).

import { bi, fmt, type Bi } from '../../../core/i18n';
import { chipDef, circuit, part } from '../../../engine/logic/build';
import { mapLibrary, type ChipModel, type LibEntry } from '../../../engine/logic/chip';
import type { CycleSim as CycleSimT } from '../../../engine/logic/cycle';
import type { flatten as flattenT } from '../../../engine/logic/flatten';
import type { CircuitFile } from '../../../engine/logic/types';
import { assemble, BY_NAME, controlStore, has, initialState, readersOf, reference, rowOf, SIG, SIGNAL_INFO, SIGNALS, withRows, writersOf, type MachineState, type McTask, type Signal } from './isa';

export interface Engine12 {
  flatten: typeof flattenT;
  CycleSim: typeof CycleSimT;
}

const P = (name: string, width = 1) => ({ name, width });

const model = (inputs: [string, number][], outputs: [string, number][], comb: ChipModel['comb']): ChipModel => ({
  inputs: inputs.map(([n, w]) => P(n, w)), outputs: outputs.map(([n, w]) => P(n, w)), comb,
});

/** The ALU: A + B, or A − B as A + ¬B + 1; `cu` takes the carry in from flag C instead. */
const ALU = model([['a', 8], ['b', 8], ['sub', 1], ['cu', 1], ['c', 1]], [['y', 8], ['co', 1]], (i, o) => {
  const b = i[2] ? ~i[1] & 255 : i[1];
  const cin = i[3] ? i[4] & 1 : i[2] & 1;
  const r = i[0] + b + cin;
  o[0] = r & 255; o[1] = (r >> 8) & 1;
});

const INC = model([['a', 4]], [['y', 4]], (i, o) => { o[0] = (i[0] + 1) & 15; });

/**
 * The microsequencer: dispatch by the operation code, end to row 0, or the next row. `back` is Z? and not Z,
 * made by two gates outside the model: a behavioural model gives an unknown output for any unknown input, and
 * gates let a row without Z? ignore an unknown A after a bus conflict.
 */
const SEQ = model([['upc', 6], ['op', 4], ['disp', 1], ['end', 1], ['back', 1]], [['next', 6]], (i, o) => {
  o[0] = i[2] ? rowOf(i[1]) : i[3] || i[4] ? 0 : (i[0] + 1) & 63;
});

export const KROKHA_LIBRARY = mapLibrary([
  { id: 'KR_ALU', name: bi('АЛУ Крохи-8', 'The ALU of Кроха-8'), model: ALU, builtin: true },
  { id: 'KR_INC', name: bi('прибавление единицы', 'add one'), model: INC, builtin: true },
  { id: 'KR_SEQ', name: bi('микропоследователь', 'microsequencer'), model: SEQ, builtin: true },
] as LibEntry[]);

/** The tri-state buffer of each source of the bus. */
export const DRIVER: Record<string, Signal> = { pc_o: 'pco', ram_o: 'ramo', ir_o: 'iro', a_o: 'ao', b_o: 'bo', alu_o: 'alo' };
const DRIVER_OF = Object.fromEntries(Object.entries(DRIVER).map(([k, v]) => [v, k])) as Record<string, string>;

const ctl = (s: Signal) => `ctl.y${SIG[s]}`;

/** The circuit of Кроха-8 with a control store and a program in memory. */
export function krokha(store: number[], program: number[]): CircuitFile {
  const dff = (id: string, width: number) => part(id, 'dff', { width, params: { en: true } });
  const tri = (id: string) => part(id, 'tri', { width: 8 });
  const parts = [
    part('upc', 'dff', { width: 6 }),
    part('rom', 'rom', { width: SIGNALS.length, params: { addr: 6, data: store } }),
    part('ctl', 'split', { width: SIGNALS.length }),
    part('seq', 'chip:KR_SEQ'),
    dff('pc', 4), part('pcen', 'or'), part('pcm', 'mux', { width: 4, inputs: 1 }), part('inc', 'chip:KR_INC'),
    part('k0', 'const', { width: 4, params: { value: 0 } }),
    part('pcx', 'merge', { params: { parts: [4, 4] } }), tri('pc_o'),
    part('ram', 'ram', { width: 8, params: { addr: 4, data: program } }), tri('ram_o'),
    dff('ir', 8), part('irs', 'split', { params: { parts: [4, 4] } }), part('irx', 'merge', { params: { parts: [4, 4] } }), tri('ir_o'),
    dff('ra', 8), tri('a_o'), dff('rb', 8), tri('b_o'),
    part('alu', 'chip:KR_ALU'), tri('alu_o'), dff('cf', 1),
    dff('mar', 4), part('bs', 'split', { params: { parts: [4, 4] } }),
    dff('rout', 8),
    part('as', 'split', { width: 8 }), part('zn', 'nor', { inputs: 8 }), part('nz', 'not'), part('zb', 'and'),
  ];
  const w: string[] = [
    'seq.next upc.d', 'clk upc.clk', 'upc.q rom.a', 'rom.d ctl.a', 'upc.q seq.upc', 'irs.y1 seq.op',
    `${ctl('disp')} seq.disp`, `${ctl('end')} seq.end`, `${ctl('endz')} zb.a`, 'zn.y nz.a', 'nz.y zb.b', 'zb.y seq.back',
    // The program counter: load from the bus, or add one.
    'pcm.y pc.d', 'pcen.y pc.en', 'clk pc.clk', `${ctl('pci')} pcen.a`, `${ctl('pcinc')} pcen.b`,
    'inc.y pcm.d0', 'bs.y0 pcm.d1', `${ctl('pci')} pcm.s`, 'pc.q inc.a',
    'pc.q pcx.a0', 'k0.y pcx.a1', 'pcx.y pc_o.a', `${ctl('pco')} pc_o.en`, 'pc_o.y bus',
    // Memory.
    'mar.q ram.a', 'bus ram.din', `${ctl('rami')} ram.we`, 'clk ram.clk', 'ram.dout ram_o.a', `${ctl('ramo')} ram_o.en`, 'ram_o.y bus',
    // The instruction register: the high half goes to the microsequencer, the low half to the bus.
    'bus ir.d', `${ctl('iri')} ir.en`, 'clk ir.clk', 'ir.q irs.a', 'irs.y0 irx.a0', 'k0.y irx.a1', 'irx.y ir_o.a', `${ctl('iro')} ir_o.en`, 'ir_o.y bus',
    // A, B, the ALU and flag C.
    'bus ra.d', `${ctl('ai')} ra.en`, 'clk ra.clk', 'ra.q a_o.a', `${ctl('ao')} a_o.en`, 'a_o.y bus',
    'bus rb.d', `${ctl('bi')} rb.en`, 'clk rb.clk', 'rb.q b_o.a', `${ctl('bo')} b_o.en`, 'b_o.y bus',
    'ra.q alu.a', 'rb.q alu.b', `${ctl('sub')} alu.sub`, `${ctl('cu')} alu.cu`, 'cf.q alu.c', 'alu.y alu_o.a', `${ctl('alo')} alu_o.en`, 'alu_o.y bus',
    'alu.co cf.d', `${ctl('fi')} cf.en`, 'clk cf.clk',
    // The address register takes the low half of the bus.
    'bus bs.a', 'bs.y0 mar.d', `${ctl('mari')} mar.en`, 'clk mar.clk',
    'bus rout.d', `${ctl('outi')} rout.en`, 'clk rout.clk',
    // Z = 1 when all eight bits of A are 0.
    'ra.q as.a', ...Array.from({ length: 8 }, (_, k) => `as.y${k} zn.${'abcdefgh'[k]}`),
  ];
  return circuit('krokha', chipDef('krokha', ['clk'], ['bus:8'], parts, w.join(';')));
}

export interface Regs { pc: number; mar: number; ir: number; a: number; b: number; c: number; out: number; z: number }

export interface Micro {
  /** The number of the microstep from the start, from 0. */
  k: number;
  row: number;
  ctl: number;
  /** The value on the bus, or null when nobody drives it or it is unknown. */
  bus: number | null;
  writers: Signal[];
  readers: Signal[];
  /** The engine's bus conflict: the sources that drive different values, with those values. */
  conflict?: { drivers: { sig: Signal; value: number }[] };
  /** The registers before the clock edge of this microstep. */
  regs: Regs;
  /** The address of the instruction this microstep belongs to. */
  at: number;
  /** The memory before the edge; `wrote` marks the cell written on the edge. */
  mem: number[];
}

export interface Run {
  steps: Micro[];
  final: MachineState & { regs: Regs };
  halted: boolean;
  conflict?: Micro;
}

const num = (x: { v: number; d: number }, w: number): number | null => ((x.d & ((1 << w) - 1)) === (1 << w) - 1 ? x.v & ((1 << w) - 1) : null);

/** Runs Кроха-8 from reset until HLT (or `limit` microsteps) in the engine's cycle mode. */
export function runMachine(eng: Engine12, store: number[], program: number[], limit = 600): Run {
  const sim = new eng.CycleSim(eng.flatten(krokha(store, program), { library: KROKHA_LIBRARY }));
  sim.settle();
  const g = (n: string, w: number) => num(sim.get(n), w) ?? 0;
  const regs = (): Regs => ({ pc: g('pc.q', 4), mar: g('mar.q', 4), ir: g('ir.q', 8), a: g('ra.q', 8), b: g('rb.q', 8), c: g('cf.q', 1), out: g('rout.q', 8), z: g('zn.y', 1) });
  const mem = () => Array.from({ length: 16 }, (_, i) => num(sim.peek('ram', i), 8) ?? 0);
  const steps: Micro[] = [];
  const out: number[] = [];
  let at = 0;
  let halted = false;
  let conflict: Micro | undefined;
  for (let k = 0; k < limit; k++) {
    const row = g('upc.q', 6);
    const w = num(sim.get('rom.d'), SIGNALS.length) ?? 0;
    if (row === 0) at = g('pc.q', 4);
    const cs = sim.activeConflicts();
    const m: Micro = { k, row, ctl: w, bus: num(sim.get('bus'), 8), writers: writersOf(w), readers: readersOf(w), regs: regs(), at, mem: mem() };
    if (cs.length) m.conflict = { drivers: cs[0].drivers.map((d) => DRIVER[d]).filter(Boolean).map((sig) => ({ sig, value: g(`${DRIVER_OF[sig]}.a`, 8) })) };
    steps.push(m);
    if (m.conflict && !conflict) conflict = m;
    if (has(w, 'hlt')) { halted = true; break; }
    if (has(w, 'outi') && m.bus !== null) out.push(m.bus);
    sim.tick();
  }
  const r = regs();
  return {
    steps, halted, conflict,
    final: { ...initialState(program), a: r.a, b: r.b, c: r.c, pc: r.pc, mem: mem(), out, halted, steps: steps.length, regs: r },
  };
}

// ── the check ──

export const sigName = (s: Signal): Bi => SIGNAL_INFO[SIG[s]].head;

export interface TestOutcome {
  name: Bi;
  pass: boolean;
  message?: Bi;
  run: Run;
  expect: MachineState;
}

export interface TaskResult {
  pass: boolean;
  passed: number;
  total: number;
  /** The first failure, in a full sentence. */
  message?: Bi;
  /** The test that failed first (its run can be replayed step by step). */
  failed?: TestOutcome;
  conflicts: number;
}

const seq = (xs: number[]) => (xs.length ? xs.join(', ') : '—');

/** A sentence in both languages with its own values for each language. */
const say = (ru: string, en: string, vru: Record<string, string | number>, ven: Record<string, string | number> = vru): Bi => ({ ru: fmt(bi(ru, ru), vru).ru, en: fmt(bi(en, en), ven).en });

function compare(t: McTask, name: Bi, run: Run, want: MachineState): Bi | undefined {
  const n = { n: name.ru }, ne = { n: name.en };
  const two = (ru: string, en: string, v: Record<string, string | number>) => say(ru, en, { ...v, ...n }, { ...v, ...ne });
  if (run.conflict) {
    const c = run.conflict;
    const [x, y] = c.conflict!.drivers;
    const v = { k: c.k + 1, r: c.row, a: x ? sigName(x.sig).ru : '?', b: y ? sigName(y.sig).ru : '?', va: x?.value ?? 0, vb: y?.value ?? 0 };
    const ve = { ...v, a: x ? sigName(x.sig).en : '?', b: y ? sigName(y.sig).en : '?' };
    return say(
      'В программе «{n}» на микрошаге {k} (строка {r}) на шину одновременно пишут {a} со значением {va} и {b} со значением {vb}. Движок схем отметил конфликт на шине, и регистры, которые читали шину, получили неизвестное значение. Оставьте в каждой строке не больше одной точки в группе «пишут на шину».',
      'In the program “{n}”, at microstep {k} (row {r}), {a} with the value {va} and {b} with the value {vb} write to the bus at once. The circuit engine reports a bus conflict, and the registers that read the bus got an unknown value. Keep at most one dot in the group “write to the bus” in every row.',
      { ...v, ...n }, { ...ve, ...ne },
    );
  }
  if (!run.halted) return two('Программа «{n}» не дошла до команды HLT за {k} микрошагов. Скорее всего, в последней строке вашей микропрограммы нет точки КОН, и курсор уходит в строки следующей команды, или переход уводит программу по кругу.', 'The program “{n}” did not reach HLT within {k} microsteps. Most likely the last row of your microprogram has no END dot, and the cursor runs on into the rows of the next instruction, or a jump sends the program round in a loop.', { k: run.steps.length });
  const f = run.final;
  if (seq(f.out) !== seq(want.out)) return two('Программа «{n}» вывела {g}, а должна была вывести {w}.', 'The program “{n}” output {g}, but it should have output {w}.', { g: seq(f.out), w: seq(want.out) });
  if (f.a !== want.a) return two('После программы «{n}» в аккумуляторе A лежит {g}, а должно быть {w}.', 'After the program “{n}” accumulator A holds {g}, but it should hold {w}.', { g: f.a, w: want.a });
  if (t.checkB && f.b !== want.b) return two('После программы «{n}» в регистре B лежит {g}, а должно быть {w}.', 'After the program “{n}” register B holds {g}, but it should hold {w}.', { g: f.b, w: want.b });
  for (let i = 0; i < 16; i++) if (f.mem[i] !== want.mem[i]) return two('После программы «{n}» в ячейке памяти {i} лежит {g}, а должно быть {w}.', 'After the program “{n}” memory cell {i} holds {g}, but it should hold {w}.', { i, g: f.mem[i], w: want.mem[i] });
  if (f.c !== want.c) return two('После программы «{n}» флаг C равен {g}, а должен быть {w}. Посмотрите, стоит ли точка →C там, где АЛУ считает результат команды, и нет ли её там, где флаг надо сохранить.', 'After the program “{n}” flag C is {g}, but it should be {w}. Check whether the →C dot stands where the ALU computes the instruction’s result, and whether it is absent where the flag must be kept.', { g: f.c, w: want.c });
  if (f.pc !== want.pc) return two('Программа «{n}» остановилась на адресе {g}, а должна была на адресе {w}.', 'The program “{n}” stopped at address {g}, but it should have stopped at address {w}.', { g: (f.pc + 15) & 15, w: (want.pc + 15) & 15 });
  return undefined;
}

/** A row where two sources write the bus is wrong even if in these tests they happened to carry equal values. */
function doubleWriter(rows: number[]): Bi | undefined {
  for (let r = 0; r < rows.length; r++) {
    const ws = writersOf(rows[r]);
    if (ws.length > 1) {
      const v = { r: r + 1, a: sigName(ws[0]).ru, b: sigName(ws[1]).ru }, ve = { ...v, a: sigName(ws[0]).en, b: sigName(ws[1]).en };
      return say('В строке {r} вашей микропрограммы на шину пишут сразу {a} и {b}. В тестах их значения совпали, но с другими числами на шине будет конфликт. Оставьте в строке одну точку в группе «пишут на шину».', 'In row {r} of your microprogram, {a} and {b} write the bus at once. In the tests their values were equal, but with other numbers the bus would have a conflict. Keep one dot in the group “write to the bus” in the row.', v, ve);
    }
  }
  return undefined;
}

/** Runs every test program of `task` with the learner's four rows in place of the instruction's microprogram. */
export function checkTask(eng: Engine12, task: McTask, rows: number[]): TaskResult {
  const store = withRows(controlStore([task.insn]), task.insn, rows);
  let passed = 0, conflicts = 0;
  let first: TestOutcome | undefined;
  for (const tp of task.tests) {
    const program = assemble(tp.src);
    const run = runMachine(eng, store, program);
    const want = reference(program);
    if (run.conflict) conflicts++;
    const message = compare(task, tp.name, run, want);
    if (!message) passed++;
    else if (!first) first = { name: tp.name, pass: false, message, run, expect: want };
  }
  const dbl = first ? undefined : doubleWriter(rows);
  const pass = !first && !dbl;
  return { pass, passed, total: task.tests.length, message: first?.message ?? dbl, failed: first, conflicts };
}

export { BY_NAME };
