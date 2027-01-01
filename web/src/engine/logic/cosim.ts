// Co-simulation of the learner's processor with a reference RV32 emulator.
// The processor declares the ports of `cpu.rv32.v1`; the harness owns one
// memory with the program, feeds instruction and data words to the
// processor, performs its stores on the clock edge, and after every
// completed instruction compares the PC, the register write and the memory
// write with the reference. The reference is anything that implements
// `Rv32Reference` (the course's emulator rvlab, or a stub in tests).

import type { Bi } from '../../core/i18n';
import { bi, type Simulator } from './sim';
import { LogicError } from './types';

export const CPU_INTERFACE = 'cpu.rv32.v1';

/**
 * Ports of `cpu.rv32.v1`. Inputs: `clk`, `rst`, `imem_data` (32),
 * `dmem_rdata` (32). Outputs: `imem_addr` (32), `dmem_addr` (32),
 * `dmem_wdata` (32), `dmem_we` (1), optionally `dmem_size` (2: 0 byte,
 * 1 half, 2 word; default word) and the retire signals `retire` (1),
 * `retire_pc` (32), `retire_rd` (5), `retire_value` (32). Without
 * `retire`, the processor is taken as single-cycle: one instruction per
 * clock, its PC is `imem_addr` before the edge, and the register write is
 * read from the write port of the register file named in the options.
 */
export const CPU_PORTS = {
  inputs: { clk: 1, rst: 1, imem_data: 32, dmem_rdata: 32 },
  outputs: { imem_addr: 32, dmem_addr: 32, dmem_wdata: 32, dmem_we: 1 },
  optional: { dmem_size: 2, retire: 1, retire_pc: 32, retire_rd: 5, retire_value: 32 },
} as const;

/** One completed instruction. `rd` 0 means no register write. */
export interface Rv32Retire {
  pc: number;
  insn: number;
  rd: number;
  value: number;
  memWrite: { addr: number; value: number; size: 1 | 2 | 4 } | null;
}

/** What the reference emulator implements for the harness. */
export interface Rv32Reference {
  /** Loads a program image at address 0 (little-endian bytes) and resets; PC starts at `entry`. */
  reset(image: Uint8Array, entry: number): void;
  /** Executes one instruction and reports what it did. */
  step(): Rv32Retire;
  /** Optional: the text of an instruction for the report (`addi x1, x0, 5`). */
  disasm?(insn: number, pc: number): string;
}

export interface CosimOptions {
  /** Instructions to compare (default 1000). */
  maxInstructions?: number;
  /** Clock periods before giving up (default 50 per instruction). */
  maxCycles?: number;
  entry?: number;
  /** Memory size in bytes (default 64 KiB). */
  memSize?: number;
  /** Single-cycle processors without `retire`: where the register file's write port is. */
  regfile?: { we: string; addr: string; data: string };
  /** Cycles to hold reset at the start (default 1). */
  resetCycles?: number;
  /** Called for every completed instruction before the comparison: what the processor did and what the reference did (a side-by-side view). */
  onRetire?: (got: Rv32Retire, want: Rv32Retire, cycle: number) => void;
}

export interface CosimDiff {
  cycle: number;
  index: number;
  pc: number;
  insn: number;
  text: string;
  field: 'pc' | 'rd' | 'value' | 'memWrite' | 'timeout';
  got: string;
  want: string;
  message: Bi;
}

export interface CosimResult {
  pass: boolean;
  retired: number;
  cycles: number;
  cpi: number;
  diff?: CosimDiff;
}

const hex = (x: number) => `0x${(x >>> 0).toString(16).padStart(8, '0')}`;

export class Memory {
  readonly bytes: Uint8Array;
  constructor(size: number) { this.bytes = new Uint8Array(size); }
  private at(a: number) { return (a >>> 0) % this.bytes.length; }
  read32(a: number): number {
    const b = this.bytes;
    return (b[this.at(a)] | (b[this.at(a + 1)] << 8) | (b[this.at(a + 2)] << 16) | (b[this.at(a + 3)] << 24)) >>> 0;
  }
  write(a: number, v: number, size: number) {
    for (let k = 0; k < size; k++) this.bytes[this.at(a + k)] = (v >>> (8 * k)) & 255;
  }
}

function memWriteText(m: Rv32Retire['memWrite']): string {
  return m ? `${m.size} B ${hex(m.value)} → ${hex(m.addr)}` : '—';
}

/** Runs the learner's processor and the reference side by side. */
export function cosim(sim: Simulator, ref: Rv32Reference, image: Uint8Array, opts: CosimOptions = {}): CosimResult {
  const maxN = opts.maxInstructions ?? 1000;
  const maxC = opts.maxCycles ?? maxN * 50;
  const entry = opts.entry ?? 0;
  const mem = new Memory(opts.memSize ?? 65536);
  mem.bytes.set(image.subarray(0, mem.bytes.length));
  ref.reset(image, entry);
  const has = (name: string) => { try { sim.get(name); return true; } catch { return false; } };
  for (const p of [...Object.keys(CPU_PORTS.inputs), ...Object.keys(CPU_PORTS.outputs)]) {
    if (p !== 'clk' && !has(p)) {
      throw new LogicError({ code: 'cpu-ports', message: bi(`У процессора нет порта ${p}, а интерфейс ${CPU_INTERFACE} его требует.`, `The processor has no port ${p}, which interface ${CPU_INTERFACE} requires.`) });
    }
  }
  const retireSig = has('retire');
  if (!retireSig && !opts.regfile) {
    throw new LogicError({ code: 'cpu-retire', message: bi('Процессор не выводит сигнал retire, и в настройках сверки не указан порт записи регистрового файла, поэтому движок не видит, какие регистры меняются.', 'The processor has no retire signal, and the check settings name no write port of the register file, so the engine cannot see which registers change.') });
  }
  const sizeSig = has('dmem_size');
  const num = (name: string) => { const v = sim.get(name); return (v.v & v.d) >>> 0; };
  const bit = (name: string) => { const v = sim.get(name); return (v.d & v.v & 1) === 1; };
  /** Feeds memory to the processor until its addresses stop changing. */
  const feed = () => {
    for (let k = 0; k < 4; k++) {
      const ia = num('imem_addr');
      const da = num('dmem_addr');
      sim.set('imem_data', mem.read32(ia));
      sim.set('dmem_rdata', mem.read32(da));
      sim.settle();
      if (num('imem_addr') === ia && num('dmem_addr') === da) return;
    }
  };
  sim.set('rst', 1);
  for (let k = 0; k < (opts.resetCycles ?? 1); k++) { feed(); sim.tick(); }
  sim.set('rst', 0);
  let cycles = 0;
  let retired = 0;
  const fail = (field: CosimDiff['field'], r: Rv32Retire, gotS: string, wantS: string): CosimResult => {
    const text = ref.disasm?.(r.insn, r.pc) ?? hex(r.insn);
    const what: Record<CosimDiff['field'], Bi> = {
      pc: bi('адрес команды', 'instruction address'),
      rd: bi('номер записанного регистра', 'written register'),
      value: bi('значение, записанное в регистр', 'value written to the register'),
      memWrite: bi('запись в память', 'memory write'),
      timeout: bi('завершение команды', 'instruction completion'),
    };
    const message = field === 'timeout'
      ? bi(`После команды номер ${retired} (${text} по адресу ${hex(r.pc)}) процессор за ${cycles} тактов не завершил следующую команду. Проверьте, доходит ли сигнал retire или запись в счётчик команд.`,
          `After instruction ${retired} (${text} at ${hex(r.pc)}) the processor did not complete the next one within ${cycles} clock periods. Check that the retire signal or the program counter update gets through.`)
      : bi(`На такте ${cycles} команда номер ${retired + 1} (${text} по адресу ${hex(r.pc)}) разошлась с эталоном: ${what[field].ru} у вашего процессора ${gotS}, а должно быть ${wantS}.`,
          `At clock period ${cycles}, instruction ${retired + 1} (${text} at ${hex(r.pc)}) differs from the reference: the ${what[field].en} of your processor is ${gotS}, and it should be ${wantS}.`);
    return { pass: false, retired, cycles, cpi: retired ? cycles / retired : 0, diff: { cycle: cycles, index: retired + 1, pc: r.pc, insn: r.insn, text, field, got: gotS, want: wantS, message } };
  };
  let lastOk: Rv32Retire = { pc: entry, insn: 0, rd: 0, value: 0, memWrite: null };
  while (retired < maxN) {
    if (cycles >= maxC) return fail('timeout', lastOk, '', '');
    feed();
    // Observe this cycle before the edge.
    const pc = num('imem_addr');
    const we = bit('dmem_we');
    const store = we ? { addr: num('dmem_addr'), value: num('dmem_wdata'), size: (sizeSig ? [1, 2, 4, 4][num('dmem_size') & 3] : 4) as 1 | 2 | 4 } : null;
    let done = !retireSig;
    let got: Rv32Retire | null = null;
    if (retireSig && bit('retire')) {
      done = true;
      got = { pc: num('retire_pc'), insn: 0, rd: num('retire_rd') & 31, value: num('retire_value'), memWrite: store };
    } else if (!retireSig) {
      const rf = opts.regfile!;
      const w = bit(rf.we);
      got = { pc, insn: mem.read32(pc), rd: w ? num(rf.addr) & 31 : 0, value: w ? num(rf.data) : 0, memWrite: store };
    }
    if (store) mem.write(store.addr, store.value, store.size);
    sim.tick();
    cycles++;
    if (!done || !got) continue;
    const want = ref.step();
    if (got.rd === 0) got.value = 0;
    opts.onRetire?.(got, want, cycles);
    const wantRd = want.rd === 0 ? 0 : want.rd;
    const wantVal = want.rd === 0 ? 0 : want.value >>> 0;
    const wm = want.memWrite;
    const mask = wm ? (wm.size === 4 ? 0xffffffff : (1 << (8 * wm.size)) - 1) : 0;
    if (got.pc >>> 0 !== want.pc >>> 0) return fail('pc', want, hex(got.pc), hex(want.pc));
    if (got.rd !== wantRd) return fail('rd', want, got.rd ? `x${got.rd}` : '—', wantRd ? `x${wantRd}` : '—');
    if (got.value >>> 0 !== wantVal) return fail('value', want, hex(got.value), hex(wantVal));
    const gm = got.memWrite;
    const sameMem = !gm && !wm ? true : !!gm && !!wm && gm.addr >>> 0 === wm.addr >>> 0 && gm.size === wm.size && ((gm.value ^ wm.value) & mask) === 0;
    if (!sameMem) return fail('memWrite', want, memWriteText(gm), memWriteText(wm));
    retired++;
    lastOk = want;
  }
  return { pass: true, retired, cycles, cpi: retired ? cycles / retired : 0 };
}
