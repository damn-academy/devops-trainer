// Krokha-8, the course's own 8-bit machine with one bus and an accumulator
// (plan §6, module 12): its instruction set, its microinstruction format,
// the control store with the microprogram of every instruction, a small
// assembler and the reference interpreter that the checks compare the
// machine with. Plain data and functions, without the logic engine, so the
// lessons, the quiz and the tests can read it; the circuit itself is in
// machine.ts and loads with the engine. README.md of this folder describes
// the machine in words.
//
// An instruction is one byte: the high four bits are the operation code,
// the low four bits are an address in the 16-byte memory or a number from
// 0 to 15. A microinstruction is a row of 21 control signals (one bit each,
// horizontal microcode). The control store holds 64 rows, four for every
// operation code: the microprogram of code k starts at row 4k. Rows 0–2 are
// the fetch, the microprogram that every instruction starts with; code 0 is
// NOP, so its dispatch returns straight to the fetch.

import { bi, type Bi } from '../../../core/i18n';

/** The control signals, in the order of the columns of the matrix (bit i of a row is signal i). */
export const SIGNALS = ['pco', 'ramo', 'iro', 'ao', 'bo', 'alo', 'mari', 'rami', 'iri', 'ai', 'bi', 'pci', 'outi', 'pcinc', 'sub', 'cu', 'fi', 'hlt', 'disp', 'end', 'endz'] as const;
export type Signal = (typeof SIGNALS)[number];
export const SIG = Object.fromEntries(SIGNALS.map((s, i) => [s, i])) as Record<Signal, number>;
export const NSIG = SIGNALS.length;

export type SigGroup = 'out' | 'in' | 'alu' | 'seq';

export interface SignalInfo {
  id: Signal;
  group: SigGroup;
  /** The column head, a few characters. */
  head: Bi;
  /** What the signal does, as a phrase for captions and cards. */
  does: Bi;
}

const S = (id: Signal, group: SigGroup, head: [string, string], does: [string, string]): SignalInfo => ({ id, group, head: bi(...head), does: bi(...does) });

export const SIGNAL_INFO: SignalInfo[] = [
  S('pco', 'out', ['PC→', 'PC→'], ['счётчик команд выдаёт свой адрес на шину', 'the program counter puts its address on the bus']),
  S('ramo', 'out', ['ОЗУ→', 'RAM→'], ['память выдаёт на шину байт по адресу из MAR', 'memory puts the byte at the address in MAR on the bus']),
  S('iro', 'out', ['IR→', 'IR→'], ['регистр команды выдаёт на шину младшие четыре бита команды', 'the instruction register puts the low four bits of the instruction on the bus']),
  S('ao', 'out', ['A→', 'A→'], ['аккумулятор A выдаёт своё значение на шину', 'accumulator A puts its value on the bus']),
  S('bo', 'out', ['B→', 'B→'], ['регистр B выдаёт своё значение на шину', 'register B puts its value on the bus']),
  S('alo', 'out', ['Σ→', 'Σ→'], ['АЛУ выдаёт на шину результат A + B или A − B', 'the ALU puts the result of A + B or A − B on the bus']),
  S('mari', 'in', ['→MAR', '→MAR'], ['регистр адреса MAR записывает младшие четыре бита шины', 'the address register MAR stores the low four bits of the bus']),
  S('rami', 'in', ['→ОЗУ', '→RAM'], ['память записывает байт с шины по адресу из MAR', 'memory stores the byte from the bus at the address in MAR']),
  S('iri', 'in', ['→IR', '→IR'], ['регистр команды IR записывает байт с шины', 'the instruction register IR stores the byte from the bus']),
  S('ai', 'in', ['→A', '→A'], ['аккумулятор A записывает байт с шины', 'accumulator A stores the byte from the bus']),
  S('bi', 'in', ['→B', '→B'], ['регистр B записывает байт с шины', 'register B stores the byte from the bus']),
  S('pci', 'in', ['→PC', '→PC'], ['счётчик команд записывает младшие четыре бита шины, и это переход', 'the program counter stores the low four bits of the bus, which is a jump']),
  S('outi', 'in', ['→OUT', '→OUT'], ['регистр вывода OUT записывает байт с шины и показывает его', 'the output register OUT stores the byte from the bus and shows it']),
  S('pcinc', 'alu', ['PC+1', 'PC+1'], ['счётчик команд прибавляет единицу', 'the program counter adds one']),
  S('sub', 'alu', ['−', '−'], ['АЛУ вычитает B из A вместо сложения', 'the ALU subtracts B from A instead of adding']),
  S('cu', 'alu', ['+C', '+C'], ['АЛУ берёт входной перенос из флага C', 'the ALU takes its carry in from flag C']),
  S('fi', 'alu', ['→C', '→C'], ['флаг C записывает перенос из АЛУ', 'flag C stores the carry out of the ALU']),
  S('hlt', 'alu', ['СТОП', 'HALT'], ['машина останавливается', 'the machine stops']),
  S('disp', 'seq', ['ДШ', 'DISP'], ['следующей будет первая строка микропрограммы команды из IR', 'the next row is the first row of the microprogram of the instruction in IR']),
  S('end', 'seq', ['КОН', 'END'], ['следующей будет строка 0, выборка новой команды', 'the next row is row 0, the fetch of the next instruction']),
  S('endz', 'seq', ['Z?', 'Z?'], ['если A не равен нулю, следующей будет строка 0, а если равен, следующая строка по порядку', 'if A is not zero, the next row is row 0; if it is zero, the next row in order']),
];

export const WRITERS = SIGNALS.filter((_, i) => SIGNAL_INFO[i].group === 'out');
export const READERS = SIGNALS.filter((_, i) => SIGNAL_INFO[i].group === 'in');

export const word = (...sigs: Signal[]): number => sigs.reduce((w, s) => w | (1 << SIG[s]), 0);
export const has = (w: number, s: Signal): boolean => ((w >>> SIG[s]) & 1) === 1;
export const sigsOf = (w: number): Signal[] => SIGNALS.filter((s) => has(w, s));
export const writersOf = (w: number): Signal[] => WRITERS.filter((s) => has(w, s));
export const readersOf = (w: number): Signal[] => READERS.filter((s) => has(w, s));

// ── the instruction set ──

export type Mnemonic = 'NOP' | 'LDA' | 'ADD' | 'SUB' | 'STA' | 'LDI' | 'JMP' | 'JZ' | 'SWP' | 'SBC' | 'LDN' | 'SUBI' | 'OUT' | 'HLT';

export interface Insn {
  code: number;
  m: Mnemonic;
  /** The operand is an address (`a`), a number (`n`) or absent. */
  arg: 'a' | 'n' | '';
  does: Bi;
}

export const ISA: Insn[] = [
  { code: 0x0, m: 'NOP', arg: '', does: bi('ничего не делает', 'does nothing') },
  { code: 0x1, m: 'LDA', arg: 'a', does: bi('A ← M[a]', 'A ← M[a]') },
  { code: 0x2, m: 'ADD', arg: 'a', does: bi('A ← A + M[a], перенос в C', 'A ← A + M[a], carry into C') },
  { code: 0x3, m: 'SUB', arg: 'a', does: bi('A ← A − M[a], C = 1, если заёма не было', 'A ← A − M[a], C = 1 if there was no borrow') },
  { code: 0x4, m: 'STA', arg: 'a', does: bi('M[a] ← A', 'M[a] ← A') },
  { code: 0x5, m: 'LDI', arg: 'n', does: bi('A ← n', 'A ← n') },
  { code: 0x6, m: 'JMP', arg: 'a', does: bi('PC ← a', 'PC ← a') },
  { code: 0x7, m: 'JZ', arg: 'a', does: bi('если A = 0, то PC ← a', 'if A = 0, then PC ← a') },
  { code: 0x9, m: 'SWP', arg: '', does: bi('A и B меняются значениями', 'A and B swap their values') },
  { code: 0xa, m: 'SBC', arg: 'a', does: bi('A ← A − M[a] − (1 − C), C = 1, если заёма не было', 'A ← A − M[a] − (1 − C), C = 1 if there was no borrow') },
  { code: 0xb, m: 'LDN', arg: 'a', does: bi('A ← M[M[a]], косвенная загрузка', 'A ← M[M[a]], an indirect load') },
  { code: 0xc, m: 'SUBI', arg: 'n', does: bi('A ← A − n, C = 1, если заёма не было', 'A ← A − n, C = 1 if there was no borrow') },
  { code: 0xe, m: 'OUT', arg: '', does: bi('OUT ← A', 'OUT ← A') },
  { code: 0xf, m: 'HLT', arg: '', does: bi('останов', 'halt') },
];

export const BY_CODE = new Map(ISA.map((i) => [i.code, i]));
export const BY_NAME = new Map(ISA.map((i) => [i.m, i]));

/** Assembles lines like `LDA 14`, `ADD 15`, `HLT`, `.7` (a data byte) into 16 bytes. */
export function assemble(src: string): number[] {
  const mem = new Array<number>(16).fill(0);
  let at = 0;
  for (const raw of src.split(/[\n;]/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(\d+):\s*(.*)$/.exec(line);
    const body = m ? m[2] : line;
    if (m) at = Number(m[1]);
    if (body.startsWith('.')) { mem[at++ & 15] = Number(body.slice(1)) & 255; continue; }
    const [name, arg] = body.split(/\s+/);
    const i = BY_NAME.get(name.toUpperCase() as Mnemonic);
    if (!i) throw new Error(`unknown instruction ${name}`);
    mem[at++ & 15] = (i.code << 4) | (Number(arg ?? 0) & 15);
  }
  return mem;
}

export const disasm = (byte: number): string => {
  const i = BY_CODE.get(byte >> 4);
  if (!i) return `.${byte}`;
  return i.arg ? `${i.m} ${byte & 15}` : i.m;
};

// ── the control store ──

export const ROWS = 64;
export const rowOf = (code: number): number => code * 4;

const FETCH = [word('pco', 'mari'), word('ramo', 'iri', 'pcinc'), word('disp')];

/** The microprogram of every instruction (four rows from row 4·code). */
export const MICRO: Record<Mnemonic, number[]> = {
  NOP: FETCH,
  LDA: [word('iro', 'mari'), word('ramo', 'ai', 'end')],
  ADD: [word('iro', 'mari'), word('ramo', 'bi'), word('alo', 'ai', 'fi', 'end')],
  SUB: [word('iro', 'mari'), word('ramo', 'bi'), word('alo', 'sub', 'ai', 'fi', 'end')],
  STA: [word('iro', 'mari'), word('ao', 'rami', 'end')],
  LDI: [word('iro', 'ai', 'end')],
  JMP: [word('iro', 'pci', 'end')],
  JZ: [word('endz'), word('iro', 'pci', 'end')],
  SWP: [word('alo', 'ai'), word('alo', 'sub', 'bi'), word('alo', 'sub', 'ai', 'end')],
  SBC: [word('iro', 'mari'), word('ramo', 'bi'), word('alo', 'sub', 'cu', 'ai', 'fi', 'end')],
  LDN: [word('iro', 'mari'), word('ramo', 'mari'), word('ramo', 'ai', 'end')],
  SUBI: [word('iro', 'bi'), word('alo', 'sub', 'ai', 'fi', 'end')],
  OUT: [word('ao', 'outi', 'end')],
  HLT: [word('hlt')],
};

/** The full control store; `without` leaves the rows of these instructions empty (the learner writes them). */
export function controlStore(without: Mnemonic[] = []): number[] {
  const rom = new Array<number>(ROWS).fill(0);
  // An unused operation code behaves as NOP: its first row ends the instruction.
  for (let k = 1; k < 16; k++) rom[rowOf(k)] = word('end');
  for (const i of ISA) {
    if (without.includes(i.m)) { for (let r = 0; r < 4; r++) rom[rowOf(i.code) + r] = 0; continue; }
    MICRO[i.m].forEach((w, r) => { rom[rowOf(i.code) + r] = w; });
  }
  return rom;
}

/** The store with four rows of one instruction replaced. */
export function withRows(base: number[], m: Mnemonic, rows: number[]): number[] {
  const rom = [...base];
  const at = rowOf(BY_NAME.get(m)!.code);
  for (let r = 0; r < 4; r++) rom[at + r] = rows[r] ?? 0;
  return rom;
}

// ── the reference interpreter ──

export interface MachineState {
  a: number;
  b: number;
  c: number;
  pc: number;
  mem: number[];
  out: number[];
  halted: boolean;
  /** Instructions executed (reference) or microsteps run (machine). */
  steps: number;
}

export function initialState(program: number[]): MachineState {
  return { a: 0, b: 0, c: 0, pc: 0, mem: [...program], out: [], halted: false, steps: 0 };
}

/** Runs a program instruction by instruction, as the manual of Кроха-8 defines it. */
export function reference(program: number[], maxSteps = 400): MachineState {
  const s = initialState(program);
  while (!s.halted && s.steps < maxSteps) {
    const byte = s.mem[s.pc];
    const op = byte >> 4, x = byte & 15;
    s.pc = (s.pc + 1) & 15;
    s.steps++;
    const sub = (m: number, cin: number) => { const r = s.a + (~m & 255) + cin; s.b = m; s.a = r & 255; s.c = r > 255 ? 1 : 0; };
    switch (BY_CODE.get(op)?.m) {
      case 'LDA': s.a = s.mem[x]; break;
      case 'ADD': { const m = s.mem[x]; const r = s.a + m; s.b = m; s.a = r & 255; s.c = r > 255 ? 1 : 0; break; }
      case 'SUB': sub(s.mem[x], 1); break;
      case 'STA': s.mem[x] = s.a; break;
      case 'LDI': s.a = x; break;
      case 'JMP': s.pc = x; break;
      case 'JZ': if (s.a === 0) s.pc = x; break;
      case 'SWP': [s.a, s.b] = [s.b, s.a]; break;
      case 'SBC': sub(s.mem[x], s.c); break;
      case 'LDN': s.a = s.mem[s.mem[x] & 15]; break;
      case 'SUBI': sub(x, 1); break;
      case 'OUT': s.out.push(s.a); break;
      case 'HLT': s.halted = true; break;
      default: break;
    }
  }
  return s;
}

// ── the tasks ──

export interface TestProgram {
  name: Bi;
  src: string;
}

export interface McTask {
  /** The spec id the facts report (`logic.passed has '…'`). */
  id: string;
  insn: Mnemonic;
  /** Register B is part of what the instruction defines (only SWP shows B to a program). */
  checkB?: boolean;
  tests: TestProgram[];
}

const T = (ru: string, en: string, src: string): TestProgram => ({ name: bi(ru, en), src });

export const TASKS: McTask[] = [
  {
    id: 'arch.m12.add', insn: 'ADD',
    tests: [
      T('7 + 5, сумма записывается в память и выводится', '7 + 5, the sum is stored and output', 'LDA 14; ADD 15; STA 13; OUT; HLT; 14: .7; .5'),
      T('200 + 100 с переносом', '200 + 100 with a carry', 'LDA 14; ADD 15; OUT; HLT; 14: .200; .100'),
      T('три слагаемых подряд', 'three terms in a row', 'LDA 13; ADD 14; ADD 15; STA 12; HLT; 13: .3; .40; .9'),
      T('сумма 3 + 253 равна нулю, и JZ уходит на метку', 'the sum 3 + 253 is zero, and JZ jumps', 'LDA 14; ADD 15; JZ 5; LDI 9; OUT; HLT; 14: .3; .253'),
    ],
  },
  {
    id: 'arch.m12.jz', insn: 'JZ',
    tests: [
      T('A = 0: переход выполняется', 'A = 0: the jump is taken', 'LDI 0; JZ 4; LDI 7; OUT; HLT'),
      T('A = 3: переход пропускается', 'A = 3: the jump is not taken', 'LDI 3; JZ 4; LDI 7; OUT; HLT'),
      T('обратный отсчёт от 3 до 1', 'a countdown from 3 to 1', 'LDA 15; OUT; SUB 14; JZ 6; JMP 1; 6: HLT; 14: .1; .3'),
      T('флаг C не меняется', 'flag C does not change', 'LDA 14; ADD 14; JZ 6; LDI 0; JZ 6; LDI 5; 6: HLT; 14: .200'),
    ],
  },
  {
    id: 'arch.m12.subi', insn: 'SUBI',
    tests: [
      T('таймер: отсчёт 5, 4, 3, 2, 1', 'the timer: a countdown 5, 4, 3, 2, 1', 'LDI 5; OUT; SUBI 1; JZ 5; JMP 1; 5: HLT'),
      T('2 − 3 с заёмом', '2 − 3 with a borrow', 'LDI 2; SUBI 3; OUT; HLT'),
      T('отсчёт шагом 3 от 12', 'a countdown by 3 from 12', 'LDI 12; OUT; SUBI 3; JZ 5; JMP 1; 5: STA 15; HLT'),
    ],
  },
  {
    id: 'arch.m12.swp', insn: 'SWP', checkB: true,
    tests: [
      T('A = 7 и B = 2 меняются местами', 'A = 7 and B = 2 swap', 'LDI 5; ADD 14; SWP; STA 13; OUT; HLT; 14: .2'),
      T('двойной обмен возвращает всё на место', 'a double swap puts everything back', 'LDI 9; ADD 14; SWP; SWP; OUT; HLT; 14: .250'),
      T('флаг C не меняется', 'flag C does not change', 'LDA 14; ADD 14; SWP; OUT; HLT; 14: .130'),
    ],
  },
  {
    id: 'arch.m12.sbc', insn: 'SBC',
    tests: [
      T('0x0203 − 0x0105 в два байта', '0x0203 − 0x0105 in two bytes', 'LDA 12; SUB 14; STA 10; LDA 13; SBC 15; STA 11; HLT; 12: .3; .2; .5; .1'),
      T('0x0510 − 0x0204 без заёма', '0x0510 − 0x0204 without a borrow', 'LDA 12; SUB 14; STA 10; LDA 13; SBC 15; STA 11; HLT; 12: .16; .5; .4; .2'),
      T('заём проходит через оба байта', 'the borrow passes through both bytes', 'LDA 12; SUB 14; STA 10; LDA 13; SBC 15; OUT; HLT; 12: .0; .0; .1; .0'),
    ],
  },
  {
    id: 'arch.m12.ldn', insn: 'LDN',
    tests: [
      T('указатель в ячейке 14 ведёт в ячейку 12', 'the pointer in cell 14 leads to cell 12', 'LDN 14; OUT; HLT; 12: .42; 14: .12'),
      T('две косвенные загрузки подряд', 'two indirect loads in a row', 'LDN 14; STA 11; LDN 15; ADD 11; OUT; HLT; 12: .30; .12; .12; .13'),
      T('указатель на самого себя', 'a pointer to itself', 'LDN 15; OUT; HLT; 15: .15'),
    ],
  },
];

export const TASK = new Map(TASKS.map((t) => [t.id, t]));
