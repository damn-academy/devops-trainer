// Programs and tasks of the toy computer (profile toycpu of engine/machine)
// for module 17: the program of lesson 17.1 whose one cell the learner
// changes, the guided walks, the tasks of lessons 17.2 and 17.3, the pool of
// the module exam and its beyond task on the indirect load LOADP. Every task
// is judged by the facts after the run (engine/machine/check.ts), on fixed
// and generated cases, so a program fitted to an example fails. The
// reference programs are run in tests/csintro-m17-machine.test.ts.

import { bi, type Bi } from '../../../core/i18n';
import type { ExamTask, Section } from '../../../core/types';
import type { MachineTask } from '../../../engine/machine/check';
import type { MachineWidgetProps } from '../../../engine/machine/widget';
import type { MachineTourProps, TourStep } from './models/tour';

type Step = Section['step'];

/** A program and its task: the starter the learner opens, reference solutions that pass, wrong ones that fail. */
export interface MachineSet {
  task: MachineTask;
  starter: string;
  pass: string[];
  fail: string[];
  /** The task is solved by editing cells, not the program text. */
  cells?: boolean;
}

// ── 17.1: one cell changes what the program does ──

/** Adds two numbers stored in cells 4 and 5 and prints the sum: 7 + 5 = 12. */
export const PRICE_PROGRAM = `; Adds the numbers in cells 4 and 5
        LOAD a      ; cell 0
        ADD b       ; cell 1
        OUT         ; cell 2
        HALT        ; cell 3
a:      DATA 7      ; cell 4
b:      DATA 5      ; cell 5
`;

export const DIFF: MachineSet = {
  cells: true,
  task: {
    id: 'csintro-m17-diff',
    profile: 'toycpu',
    limit: 50,
    cases: [{ mem: { 4: 7, 5: 5 }, expect: 'machine.sout[0] = 2', label: bi('В ячейках 4 и 5 лежат числа 7 и 5, и программа должна вывести 2.', 'Cells 4 and 5 hold 7 and 5, and the program must output 2.') }],
    gen: (rng) => {
      const a = rng.int(20, 60), b = rng.int(1, 19);
      return { mem: { 4: a, 5: b }, expect: `machine.sout[0] = ${a - b}`, label: bi(`В ячейках 4 и 5 лежат числа ${a} и ${b}, и программа должна вывести ${a - b}.`, `Cells 4 and 5 hold ${a} and ${b}, and the program must output ${a - b}.`) };
    },
    genCount: 4,
  },
  starter: PRICE_PROGRAM,
  pass: [PRICE_PROGRAM.replace('ADD b', 'SUB b')],
  fail: [PRICE_PROGRAM, PRICE_PROGRAM.replace('DATA 7', 'DATA -3')],
};

// ── 17.2: a loop on the machine ──

const SUM_STARTER = `; Read n with IN and output 1 + 2 + ... + n
        IN
        STORE n        ; n = the input number
        ; write the loop here: add n to sum, take one away from n,
        ; and repeat until n becomes 0; then output sum
        HALT
n:      DATA 0
sum:    DATA 0
one:    DATA 1
`;

const SUM_REF = `        IN
        STORE n
loop:   LOAD sum
        ADD n
        STORE sum
        LOAD n
        SUB one
        STORE n
        JZ done
        JMP loop
done:   LOAD sum
        OUT
        HALT
n:      DATA 0
sum:    DATA 0
one:    DATA 1
`;

/** Counts up instead of down: i goes from 1 to n. */
const SUM_UP = `        IN
        STORE n
loop:   LOAD i
        ADD one
        STORE i
        LOAD sum
        ADD i
        STORE sum
        LOAD i
        SUB n
        JN loop
        LOAD sum
        OUT
        HALT
n:      DATA 0
sum:    DATA 0
i:      DATA 0
one:    DATA 1
`;

export const SUM_N: MachineSet = {
  task: {
    id: 'csintro-m17-sum-n',
    profile: 'toycpu',
    limit: 3000,
    cases: [
      { input: [10], expect: 'machine.sout[0] = 55', label: bi('На входе 10, и программа должна вывести 55.', 'The input is 10, and the program must output 55.') },
      { input: [1], expect: 'machine.sout[0] = 1', label: bi('На входе 1, и программа должна вывести 1.', 'The input is 1, and the program must output 1.') },
    ],
    gen: (rng) => {
      const n = rng.int(2, 15);
      return { input: [n], expect: `machine.sout[0] = ${(n * (n + 1)) / 2}`, label: bi(`На входе ${n}, и программа должна вывести ${(n * (n + 1)) / 2}.`, `The input is ${n}, and the program must output ${(n * (n + 1)) / 2}.`) };
    },
    genCount: 5,
  },
  starter: SUM_STARTER,
  pass: [SUM_REF, SUM_UP],
  fail: [
    SUM_STARTER,
    // Prints 55 whatever the input: fitted to the example.
    `        LOADI 15\n        ADD x\n        OUT\n        HALT\nx:      DATA 40\n`,
    // Stops one step early: forgets to add 1.
    SUM_REF.replace('        JZ done\n        JMP loop', '        SUB one\n        JZ done\n        ADD one\n        JMP loop'),
  ],
};

// ── 17.3: a Python program translated by hand ──

const TRIPLE_STARTER = `; x = int(input())
; print(x * 3)
; The machine has no multiplication: add x three times.
        IN
        STORE x
        ; your code
        HALT
x:      DATA 0
`;

const TRIPLE_REF = `        IN
        STORE x
        ADD x
        ADD x
        OUT
        HALT
x:      DATA 0
`;

export const TRIPLE: MachineSet = {
  task: {
    id: 'csintro-m17-triple',
    profile: 'toycpu',
    limit: 100,
    cases: [
      { input: [4], expect: 'machine.sout[0] = 12', label: bi('На входе 4, и программа должна вывести 12.', 'The input is 4, and the program must output 12.') },
      { input: [-5], expect: 'machine.sout[0] = -15', label: bi('На входе −5, и программа должна вывести −15.', 'The input is −5, and the program must output −15.') },
    ],
    gen: (rng) => {
      const x = rng.int(-30, 40);
      return { input: [x], expect: `machine.sout[0] = ${3 * x}`, label: bi(`На входе ${x}, и программа должна вывести ${3 * x}.`, `The input is ${x}, and the program must output ${3 * x}.`) };
    },
    genCount: 5,
  },
  starter: TRIPLE_STARTER,
  pass: [TRIPLE_REF, `        IN\n        STORE x\n        LOAD x\n        ADD x\n        ADD x\n        OUT\n        HALT\nx:      DATA 0\n`],
  fail: [TRIPLE_STARTER, TRIPLE_REF.replace('        ADD x\n        ADD x\n', '        ADD x\n'), `        LOADI 12\n        OUT\n        HALT\n`],
};

// ── the module exam ──

const MAX_REF = `        IN
        STORE a
        IN
        STORE b
        SUB a          ; b - a
        JN first       ; negative: a is larger
        LOAD b
        OUT
        HALT
first:  LOAD a
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;

export const EX_MAX: MachineSet = {
  task: {
    id: 'csintro-m17-ex-max',
    profile: 'toycpu',
    limit: 200,
    cases: [
      { input: [7, 30], expect: 'machine.sout[0] = 30', label: bi('На входе 7 и 30, и программа должна вывести 30.', 'The input is 7 and 30, and the program must output 30.') },
      { input: [42, 8], expect: 'machine.sout[0] = 42', label: bi('На входе 42 и 8, и программа должна вывести 42.', 'The input is 42 and 8, and the program must output 42.') },
      { input: [9, 9], expect: 'machine.sout[0] = 9', label: bi('На входе два одинаковых числа 9, и программа должна вывести 9.', 'The input is two equal numbers 9, and the program must output 9.') },
    ],
    gen: (rng) => {
      const a = rng.int(0, 60), b = rng.int(0, 60);
      return { input: [a, b], expect: `machine.sout[0] = ${Math.max(a, b)}`, label: bi(`На входе ${a} и ${b}, и программа должна вывести ${Math.max(a, b)}.`, `The input is ${a} and ${b}, and the program must output ${Math.max(a, b)}.`) };
    },
    genCount: 5,
  },
  starter: `; Read two numbers with IN and output the larger one\n        HALT\n`,
  pass: [MAX_REF],
  fail: [`        IN\n        STORE a\n        IN\n        OUT\n        HALT\na:      DATA 0\n`, MAX_REF.replace('JN first', 'JZ first')],
};

const MUL_REF = `        IN
        STORE a
        IN
        STORE b
        LOAD b
        JZ done        ; b = 0: the product is 0
loop:   LOAD p
        ADD a
        STORE p
        LOAD b
        SUB one
        STORE b
        JZ done
        JMP loop
done:   LOAD p
        OUT
        HALT
a:      DATA 0
b:      DATA 0
p:      DATA 0
one:    DATA 1
`;

export const EX_MUL: MachineSet = {
  task: {
    id: 'csintro-m17-ex-mul',
    profile: 'toycpu',
    limit: 3000,
    cases: [
      { input: [6, 7], expect: 'machine.sout[0] = 42', label: bi('На входе 6 и 7, и программа должна вывести 42.', 'The input is 6 and 7, and the program must output 42.') },
      { input: [9, 0], expect: 'machine.sout[0] = 0', label: bi('На входе 9 и 0, и программа должна вывести 0.', 'The input is 9 and 0, and the program must output 0.') },
    ],
    gen: (rng) => {
      const a = rng.int(0, 11), b = rng.int(0, 11);
      return { input: [a, b], expect: `machine.sout[0] = ${a * b}`, label: bi(`На входе ${a} и ${b}, и программа должна вывести ${a * b}.`, `The input is ${a} and ${b}, and the program must output ${a * b}.`) };
    },
    genCount: 5,
  },
  starter: `; Read a and b with IN (both from 0 to 11) and output a * b\n        HALT\n`,
  pass: [MUL_REF],
  fail: [MUL_REF.replace('p:      DATA 0', 'p:      DATA 1'), `        IN\n        STORE a\n        IN\n        ADD a\n        OUT\n        HALT\na:      DATA 0\n`],
};

const ABS_REF = `        IN
        STORE a
        IN
        STORE b
        SUB a          ; b - a
        JN neg
        OUT
        HALT
neg:    LOAD a
        SUB b          ; a - b
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;

export const EX_ABS: MachineSet = {
  task: {
    id: 'csintro-m17-ex-abs',
    profile: 'toycpu',
    limit: 200,
    cases: [
      { input: [10, 4], expect: 'machine.sout[0] = 6', label: bi('На входе 10 и 4, и программа должна вывести 6.', 'The input is 10 and 4, and the program must output 6.') },
      { input: [4, 10], expect: 'machine.sout[0] = 6', label: bi('На входе 4 и 10, и программа должна вывести 6.', 'The input is 4 and 10, and the program must output 6.') },
    ],
    gen: (rng) => {
      const a = rng.int(0, 60), b = rng.int(0, 60);
      return { input: [a, b], expect: `machine.sout[0] = ${Math.abs(a - b)}`, label: bi(`На входе ${a} и ${b}, и программа должна вывести ${Math.abs(a - b)}.`, `The input is ${a} and ${b}, and the program must output ${Math.abs(a - b)}.`) };
    },
    genCount: 5,
  },
  starter: `; Read a and b with IN and output the distance between them, |a - b|\n        HALT\n`,
  pass: [ABS_REF],
  fail: [ABS_REF.replace('JN neg', 'JZ neg'), `        IN\n        STORE a\n        IN\n        STORE b\n        SUB a\n        OUT\n        HALT\na:      DATA 0\nb:      DATA 0\n`],
};

/** The beyond task: the sum of n numbers lying in cells 24, 25, …; LOADP reads a cell whose address is computed. */
const ARR_REF = `        IN
        STORE n
loop:   LOAD ptr
        LOADP          ; A = cell[ptr]
        ADD sum
        STORE sum
        LOAD ptr
        ADD one
        STORE ptr
        LOAD n
        SUB one
        STORE n
        JZ done
        JMP loop
done:   LOAD sum
        OUT
        HALT
n:      DATA 0
sum:    DATA 0
one:    DATA 1
ptr:    DATA 24
`;

export const EX_ARRAY: MachineSet = {
  task: {
    id: 'csintro-m17-ex-array',
    profile: 'toycpu',
    limit: 3000,
    cases: [{ input: [3], mem: { 24: 5, 25: 10, 26: 20, 27: 40 }, expect: 'machine.sout[0] = 35', label: bi('На входе 3, в ячейках 24–27 лежат 5, 10, 20 и 40, и программа должна вывести 35.', 'The input is 3, cells 24–27 hold 5, 10, 20 and 40, and the program must output 35.') }],
    gen: (rng) => {
      const n = rng.int(1, 6);
      const mem: Record<number, number> = {};
      let sum = 0;
      for (let i = 0; i < 6; i++) {
        mem[24 + i] = rng.int(1, 20);
        if (i < n) sum += mem[24 + i];
      }
      return { input: [n], mem, expect: `machine.sout[0] = ${sum}`, label: bi(`На входе ${n}, в ячейках с 24-й лежат ${Object.values(mem).join(', ')}, и программа должна вывести ${sum}.`, `The input is ${n}, the cells from 24 on hold ${Object.values(mem).join(', ')}, and the program must output ${sum}.`) };
    },
    genCount: 5,
  },
  starter: `; Read n (from 1 to 6) with IN and output the sum of the n numbers\n; lying in cells 24, 25, 26, ... The check fills those cells itself.\n        HALT\n`,
  pass: [ARR_REF],
  fail: [`        IN\n        LOAD 24\n        ADD 25\n        ADD 26\n        OUT\n        HALT\n`, ARR_REF.replace('ptr:    DATA 24', 'ptr:    DATA 25')],
};

// ── sections ──

/** The machine widget props of a task. */
export function machineProps(set: MachineSet, o: { id?: string; title: Bi; prompt: Bi; input?: number[] }): MachineWidgetProps {
  return {
    id: o.id ?? set.task.id,
    profile: 'toycpu',
    title: o.title,
    prompt: o.prompt,
    program: set.starter,
    edit: set.cells ? 'cells' : 'both',
    task: set.task,
    machine: set.task.id,
    ...(o.input ? { input: o.input } : {}),
  };
}

/** A task on the machine in a lesson: counted done when its check passes. */
export function machineTask(id: string, set: MachineSet, o: { title: Bi; prompt: Bi; input?: number[]; step?: Step }): Section {
  return { id, kind: 'widget', step: o.step ?? 'practice', widget: 'machine', props: machineProps(set, { ...o, id }) };
}

/** The machine with a guided walk above it. */
export function machineTour(id: string, machine: Omit<MachineWidgetProps, 'id'>, steps: TourStep[], free: Bi, step: Step = 'look'): Section {
  return { id, kind: 'widget', step, widget: 'csintro.machine-tour', props: { id, machine: { id, ...machine }, steps, free } satisfies MachineTourProps };
}

/** An exam task solved on the machine in the mixed exam widget; the task id is the machine id. */
export function machineExamTask(set: MachineSet, title: Bi, o: { weight: number; critical?: boolean; beyond?: boolean; pool?: string; prompt: Bi; concepts?: string[] }): ExamTask {
  const id = set.task.id;
  return {
    id,
    weight: o.weight,
    ...(o.critical ? { critical: true } : {}),
    ...(o.beyond ? { beyond: true } : {}),
    ...(o.pool ? { pool: o.pool } : {}),
    kind: 'real',
    real: {
      prompt: o.prompt,
      ...(o.concepts ? { concepts: o.concepts } : {}),
      goals: [{ id: 'pass', on: id, label: bi(`Программа в блоке «${title.ru}» проходит проверку`, `The program in the block “${title.en}” passes the check`), check: { when: `machine.passed has '${id}'` } }],
    },
  };
}

// ── the placement check ──

const MIN_REF = `        IN
        STORE a
        IN
        STORE b
        SUB a          ; b - a
        JN second      ; negative: b is smaller
        LOAD a
        OUT
        HALT
second: LOAD b
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;

export const PL_MIN: MachineSet = {
  task: {
    id: 'csintro-m17-pl-min',
    profile: 'toycpu',
    limit: 200,
    cases: [
      { input: [7, 30], expect: 'machine.sout[0] = 7', label: bi('На входе 7 и 30, и программа должна вывести 7.', 'The input is 7 and 30, and the program must output 7.') },
      { input: [42, 8], expect: 'machine.sout[0] = 8', label: bi('На входе 42 и 8, и программа должна вывести 8.', 'The input is 42 and 8, and the program must output 8.') },
    ],
    gen: (rng) => {
      const a = rng.int(0, 60), b = rng.int(0, 60);
      return { input: [a, b], expect: `machine.sout[0] = ${Math.min(a, b)}`, label: bi(`На входе ${a} и ${b}, и программа должна вывести ${Math.min(a, b)}.`, `The input is ${a} and ${b}, and the program must output ${Math.min(a, b)}.`) };
    },
    genCount: 5,
  },
  starter: `; Read two numbers with IN and output the smaller one\n        HALT\n`,
  pass: [MIN_REF],
  fail: [MIN_REF.replace('JN second', 'JZ second'), `        IN\n        OUT\n        HALT\n`],
};
