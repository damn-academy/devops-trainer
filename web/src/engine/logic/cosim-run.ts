// The processor check of module 11: co-simulation of the learner's circuit
// with the rvlab reference, wired into specs (`ChipSpec.cosim`), the worker
// (the `check` of such a spec and the `cosim-trace` request) and the
// editor's processor tab. Every program of the spec is assembled by rvlab's
// assembler (`.text` at address 0, `.data` at `dataBase`), run first on the
// reference alone to count the instructions before `ebreak`, and then on the
// circuit and the reference side by side (`cosim()` in cosim.ts). The first
// difference becomes one full sentence in the words of the plan: the clock
// period, the instruction, what the processor did, what the reference did,
// and which part of the datapath to look at.
//
// This file imports the rvlab engine, so the worker loads it on demand and
// the simulation core (index.ts) does not carry it.

import type { Bi } from '../../core/i18n';
import { assemble } from '../rvlab/asm';
import { rv32Reference, RvlabStoppedError } from '../rvlab/cosim';
import type { ChipModel, Library } from './chip';
import { cosim, type CosimDiff, type CosimResult, type Rv32Retire } from './cosim';
import { CycleSim } from './cycle';
import { flatten } from './flatten';
import { bi } from './sim';
import { constraintProblems, portProblems, statsOf, type CheckResult, type ChipSpec, type CosimProgram } from './spec';
import { courseDisasm } from './insn-text';
import { LogicError, type CircuitFile } from './types';

const EBREAK = 0x00100073;
const hex = (x: number) => `0x${(x >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
const up = (s: string) => (s.startsWith('0x') ? `0x${s.slice(2).toUpperCase()}` : s);

export interface Assembled { image: Uint8Array; errors: string[] }

/** Assembles a program for the processor: `.text` at 0, `.data` at `dataBase`. */
export function assembleProgram(source: string, dataBase = 0x1000): Assembled {
  const r = assemble(source, { textBase: 0, dataBase });
  const errors = r.errors.map((e) => `${e.line}: ${e.msg.en}`);
  const size = Math.max(r.text.addr + r.text.bytes.length, r.data.bytes.length ? r.data.addr + r.data.bytes.length : 0, 16);
  const image = new Uint8Array(Math.min(65536, (size + 3) & ~3));
  image.set(r.text.bytes.subarray(0, image.length - r.text.addr), r.text.addr);
  if (r.data.bytes.length) image.set(r.data.bytes.subarray(0, Math.max(0, image.length - r.data.addr)), r.data.addr);
  return { image, errors };
}

/** One instruction of a trace, as the processor tab shows it. */
export interface TraceStep {
  cycle: number;
  pc: number;
  insn: number;
  text: string;
  rd: number;
  value: number;
  mem: { addr: number; value: number; size: number } | null;
}

export interface TraceRow { got: TraceStep; want: TraceStep }

const stepOf = (r: Rv32Retire, cycle: number, text: string): TraceStep => ({ cycle, pc: r.pc >>> 0, insn: r.insn >>> 0, text, rd: r.rd, value: r.rd ? r.value >>> 0 : 0, mem: r.memWrite ? { ...r.memWrite } : null });

/** The reference alone: every instruction the program retires before `ebreak` (at most `max`). */
export function referenceTrace(image: Uint8Array, max = 2000): TraceStep[] {
  const ref = rv32Reference();
  ref.reset(image, 0);
  const out: TraceStep[] = [];
  try {
    while (out.length < max) {
      const r = ref.step();
      if (r.insn >>> 0 === EBREAK) break;
      out.push(stepOf(r, out.length + 1, textOf(r.insn, r.pc, ref)));
    }
  } catch (e) {
    if (!(e instanceof RvlabStoppedError)) throw e;
  }
  return out;
}

const textOf = (w: number, pc: number, ref: { disasm(w: number, pc: number): string }) => courseDisasm(w >>> 0) ?? ref.disasm(w, pc);

type Kind = 'branch' | 'jal' | 'jalr' | 'load' | 'store' | 'op' | 'opimm' | 'lui' | 'auipc' | 'other';
function kindOf(insn: number): Kind {
  switch (insn & 0x7f) {
    case 0x63: return 'branch';
    case 0x6f: return 'jal';
    case 0x67: return 'jalr';
    case 0x03: return 'load';
    case 0x23: return 'store';
    case 0x33: return 'op';
    case 0x13: return 'opimm';
    case 0x37: return 'lui';
    case 0x17: return 'auipc';
    default: return 'other';
  }
}

const PC_HINT: Record<Kind, Bi> = {
  branch: bi('Проверьте, какое смещение получает сумматор адреса перехода и что решает условие перехода по выходу АЛУ.', 'Check which offset the branch target adder receives and what the branch condition decides from the ALU output.'),
  jal: bi('Проверьте, какое смещение получает сумматор адреса перехода: у jal оно собрано из полей формата J.', 'Check which offset the branch target adder receives: for jal it is assembled from the fields of the J format.'),
  jalr: bi('Проверьте, что адрес перехода jalr берётся из АЛУ (rs1 плюс смещение) и что его младший бит обнуляется.', 'Check that the jalr target comes from the ALU (rs1 plus the offset) and that its lowest bit is cleared.'),
  load: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  store: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  op: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  opimm: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  lui: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  auipc: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
  other: bi('Проверьте, что счётчик команд получает PC + 4, когда команда не переход.', 'Check that the program counter receives PC + 4 when the instruction is not a jump.'),
};

const VALUE_HINT: Record<Kind, Bi> = {
  op: bi('Проверьте, какой код операции получает АЛУ (младшие три бита — funct3, старший — бит 30 команды) и что мультиплексор результата выбирает выход АЛУ.', 'Check which operation code the ALU receives (the low three bits are funct3, the top bit is bit 30 of the instruction) and that the result multiplexer chooses the ALU output.'),
  opimm: bi('Проверьте, что второй вход АЛУ получает константу формата I, что бит 30 идёт в код операции только у сдвигов и что мультиплексор результата выбирает выход АЛУ.', 'Check that the second ALU input receives the I-format immediate, that bit 30 goes into the operation code only for shifts, and that the result multiplexer chooses the ALU output.'),
  lui: bi('Проверьте генератор констант для формата U и то, что первый вход АЛУ получает ноль.', 'Check the immediate generator for the U format and that the first ALU input receives zero.'),
  auipc: bi('Проверьте, что первый вход АЛУ получает адрес команды, а второй — константу формата U.', 'Check that the first ALU input receives the instruction address and the second the U-format constant.'),
  load: bi('Проверьте адрес памяти данных (rs1 плюс смещение из АЛУ) и то, как мультиплексор результата расширяет байт: lb со знаком, lbu нулями, lw всё слово.', 'Check the data memory address (rs1 plus the offset from the ALU) and how the result multiplexer extends a byte: lb with the sign, lbu with zeros, lw the whole word.'),
  jal: bi('Проверьте, что в регистр rd записывается PC + 4: мультиплексор результата должен выбрать этот вход.', 'Check that PC + 4 is written to rd: the result multiplexer must choose that input.'),
  jalr: bi('Проверьте, что в регистр rd записывается PC + 4: мультиплексор результата должен выбрать этот вход.', 'Check that PC + 4 is written to rd: the result multiplexer must choose that input.'),
  branch: bi('Команда перехода не пишет в регистры: сигнал записи регистрового файла для неё должен быть 0.', 'A branch does not write registers: the register file write signal must be 0 for it.'),
  store: bi('Команда записи в память не пишет в регистры: сигнал записи регистрового файла для неё должен быть 0.', 'A store does not write registers: the register file write signal must be 0 for it.'),
  other: bi('Проверьте, какой источник выбирает мультиплексор результата.', 'Check which source the result multiplexer chooses.'),
};

const memText = (m: TraceStep['mem'], lang: 'ru' | 'en') => (m ? `${m.size === 4 ? (lang === 'ru' ? 'слово' : 'word') : m.size === 1 ? (lang === 'ru' ? 'байт' : 'byte') : (lang === 'ru' ? 'полуслово' : 'halfword')} ${hex(m.value & (m.size === 4 ? 0xffffffff : (2 ** (8 * m.size)) - 1))} → ${hex(m.addr)}` : (lang === 'ru' ? 'ничего' : 'nothing'));

/** The sentence for the first difference of a program, in the words of plan §6, module 11. */
export function diffSentence(prog: CosimProgram, d: CosimDiff, got: TraceStep | null, want: TraceStep | null, prev: TraceRow | null): Bi {
  const head = bi(`Программа «${prog.name.ru}». `, `Program “${prog.name.en}”. `);
  const join = (b: Bi) => bi(head.ru + b.ru, head.en + b.en);
  if (d.field === 'timeout') return join(d.message);
  if (d.field === 'pc') {
    if (!prev) {
      return join(bi(`Первая команда после сброса должна стоять по адресу 0x00000000, а ваш процессор начал с адреса ${up(d.got)}. Проверьте, что сброс обнуляет счётчик команд.`,
        `The first instruction after reset must be at address 0x00000000, and your processor started at ${up(d.got)}. Check that reset clears the program counter.`));
    }
    const k = kindOf(prev.want.insn);
    const g = up(d.got);
    const w = up(d.want);
    return join(bi(`На ${prev.want.cycle}-м такте после команды \`${prev.want.text}\` ваш процессор перешёл на адрес ${g}, а эталон на ${w}. ${PC_HINT[k].ru}`,
      `At clock period ${prev.want.cycle}, after \`${prev.want.text}\`, your processor went to address ${g}, and the reference went to ${w}. ${PC_HINT[k].en}`));
  }
  const at = want ?? got;
  const text = at?.text ?? d.text;
  const cyc = at?.cycle ?? d.cycle;
  const k = kindOf(d.insn);
  if (d.field === 'rd' || d.field === 'value') {
    const gRd = got?.rd ?? 0;
    const wRd = want?.rd ?? 0;
    const gs = gRd ? bi(`записал в x${gRd} значение ${hex(got!.value)}`, `wrote ${hex(got!.value)} to x${gRd}`) : bi('ничего не записал в регистры', 'wrote nothing to the registers');
    const ws = wRd ? bi(`записал в x${wRd} значение ${hex(want!.value)}`, `wrote ${hex(want!.value)} to x${wRd}`) : bi('ничего не записал', 'wrote nothing');
    const hint = d.field === 'rd' && wRd && gRd === 0 ? bi('Проверьте сигнал записи регистрового файла: для этой команды он должен быть 1, а адрес записи — поле rd (биты 11–7).', 'Check the register file write signal: for this instruction it must be 1, and the write address is field rd (bits 11–7).') : VALUE_HINT[k];
    return join(bi(`На ${cyc}-м такте команда \`${text}\` по адресу ${hex(d.pc)}: ваш процессор ${gs.ru}, а эталон ${ws.ru}. ${hint.ru}`,
      `At clock period ${cyc}, instruction \`${text}\` at ${hex(d.pc)}: your processor ${gs.en}, and the reference ${ws.en}. ${hint.en}`));
  }
  const hint = k === 'store'
    ? bi('Проверьте, что адрес памяти данных идёт из АЛУ (rs1 плюс смещение формата S), данные — из второго порта чтения регистрового файла, а размер — из funct3.', 'Check that the data memory address comes from the ALU (rs1 plus the S-format offset), the data from the second read port of the register file, and the size from funct3.')
    : bi('Эта команда не пишет в память: сигнал записи памяти данных для неё должен быть 0.', 'This instruction does not write memory: the data memory write signal must be 0 for it.');
  return join(bi(`На ${cyc}-м такте команда \`${text}\` по адресу ${hex(d.pc)} записала в память у вашего процессора ${memText(got?.mem ?? null, 'ru')}, а у эталона ${memText(want?.mem ?? null, 'ru')}. ${hint.ru}`,
    `At clock period ${cyc}, instruction \`${text}\` at ${hex(d.pc)} wrote to memory: your processor ${memText(got?.mem ?? null, 'en')}, the reference ${memText(want?.mem ?? null, 'en')}. ${hint.en}`));
}

export interface ProgramRun {
  program: string;
  result: CosimResult;
  rows: TraceRow[];
  message?: Bi;
}

export interface RunOptions {
  library?: Library;
  behavioural?: (id: string) => ChipModel | undefined;
  /** Rows of the side-by-side trace to keep (default 0). */
  keep?: number;
}

/** Runs one program on chip `chip` of `file` and on the reference. */
export function runProgram(file: CircuitFile, chip: string, spec: ChipSpec, prog: CosimProgram, opts: RunOptions = {}): ProgramRun {
  const task = spec.cosim!;
  const { image, errors } = assembleProgram(prog.source, task.dataBase);
  if (errors.length) throw new Error(`program ${prog.id} does not assemble: ${errors.join('; ')}`);
  const n = Math.min(task.maxInstructions ?? 2000, referenceTrace(image, task.maxInstructions ?? 2000).length);
  const sim = new CycleSim(flatten(file, { library: opts.library, behavioural: opts.behavioural }, chip), { clocks: ['clk'] });
  const ref = rv32Reference();
  const rows: TraceRow[] = [];
  let prev: TraceRow | null = null;
  let last: TraceRow | null = null;
  const keep = opts.keep ?? 0;
  const result = cosim(sim, ref, image, {
    maxInstructions: n,
    maxCycles: n * 4 + 8,
    memSize: 65536,
    ...(task.regfile ? { regfile: task.regfile } : {}),
    onRetire(g, w, cycle) {
      const row: TraceRow = { got: stepOf(g, cycle, textOf(g.insn, g.pc, ref)), want: stepOf(w, cycle, textOf(w.insn, w.pc, ref)) };
      prev = last;
      last = row;
      if (rows.length < keep) rows.push(row);
    },
  });
  if (result.pass || !result.diff) return { program: prog.id, result, rows };
  const lastRow = last as TraceRow | null;
  // The difference is in the last row the harness reported; the row before it is the instruction that chose the PC.
  const message = diffSentence(prog, result.diff, lastRow?.got ?? null, lastRow?.want ?? null, result.diff.field === 'pc' ? (prev as TraceRow | null) : null);
  return { program: prog.id, result: { ...result, diff: { ...result.diff, message } }, rows, message };
}

export interface CosimCheck extends CheckResult {
  cosim: CosimResult & { program: string; programs: number; instructions: number };
}

/** The check of a processor spec: every program must pass. */
export function checkCosim(file: CircuitFile, chip: string, spec: ChipSpec, opts: RunOptions = {}): CosimCheck {
  const task = spec.cosim!;
  const base = { spec: spec.id, pass: false, passed: 0, total: task.programs.length, violations: [], conflicts: [] } as CheckResult;
  const empty = { pass: false, retired: 0, cycles: 0, cpi: 0, program: '', programs: task.programs.length, instructions: 0 };
  const pp = portProblems(file, chip, spec, opts.library);
  if (pp) return { ...base, error: pp, cosim: empty };
  try {
    base.stats = statsOf(file, chip, { library: opts.library, behavioural: opts.behavioural });
  } catch (e) {
    if (e instanceof LogicError) return { ...base, error: e.info, cosim: empty };
    throw e;
  }
  base.violations = constraintProblems(file, chip, spec.constraints ?? {}, base.stats, { library: opts.library });
  let retired = 0;
  let cycles = 0;
  for (const prog of task.programs) {
    let run: ProgramRun;
    try {
      run = runProgram(file, chip, spec, prog, opts);
    } catch (e) {
      if (e instanceof LogicError) return { ...base, error: e.info, cosim: { ...empty, program: prog.id } };
      throw e;
    }
    retired += run.result.retired;
    cycles += run.result.cycles;
    if (!run.result.pass) {
      const d = run.result.diff!;
      return { ...base, violations: [...base.violations, { code: 'cosim', message: d.message }], cosim: { ...run.result, program: prog.id, programs: task.programs.length, instructions: retired } };
    }
    base.passed++;
  }
  const pass = base.violations.length === 0;
  return { ...base, pass, cosim: { pass, retired, cycles, cpi: retired ? cycles / retired : 0, program: '', programs: task.programs.length, instructions: retired } };
}

/** The side-by-side trace of one program for the processor tab (at most `n` rows, up to and including the first difference). */
export function cosimTrace(file: CircuitFile, chip: string, spec: ChipSpec, program: string, n: number, opts: RunOptions = {}): { rows: TraceRow[]; result: CosimResult; message?: Bi } {
  const prog = spec.cosim!.programs.find((p) => p.id === program) ?? spec.cosim!.programs[0];
  const r = runProgram(file, chip, spec, prog, { ...opts, keep: n });
  return { rows: r.rows, result: r.result, ...(r.message ? { message: r.message } : {}) };
}
