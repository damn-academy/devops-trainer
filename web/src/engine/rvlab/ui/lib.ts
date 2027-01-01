// The course's ready subroutines and the program tasks of the learner's view.
//
// A program task gives the learner one function to write (`max`, `strlen`,
// `fact`…). The course appends a harness after the learner's text: `_start`
// sets the stack pointer, fills the callee-saved registers with marks, loads
// the hidden input of the case into the argument registers, calls the
// learner's function, stores what it returned at `result`, prints it with the
// course's print subroutine and stops on `ebreak`. The check then reads the
// facts of the machine (rvlab.facts/v1): the printed text, `result`, the
// stack pointer and the marks in s0–s11, and how deep the stack went. It
// never reads the program text, so any correct function passes, and the
// inputs come from the learner's seed, so a function that returns fixed
// answers fails. The first case that fails is reported as a full sentence.
//
// The subroutines (print_char, print_str, print_int, mul) keep to the calling
// convention: they change only a0–a7 and t0–t6, so the learner may call them
// from a function that keeps its own values in s-registers.

import type { Bi } from '../../../core/i18n';
import { makeRng, hash32, type Rng } from '../../code/rng';
import { assemble, loadProgram, type AsmError } from '../asm';
import { explainHalt } from '../explain';
import { rvlabScope } from '../facts';
import { Machine } from '../machine';
import { MAP } from '../map';

/** The top of the stack the harness sets: the end of 1 MiB of RAM. */
export const STACK_TOP = (MAP.RAM + 0x10_0000) >>> 0;
/** How far below the top the harness fills the stack with a mark, to measure how deep it went. */
export const STACK_PROBE = 4096;
const STACK_MARK = 0x0badf00d;
/** The marks the harness puts into s0–s11 before the call; a function must give them back. */
export const S_MARK = (k: number) => (0x5a5a0000 + k) | 0;

/**
 * The course's print subroutines on the serial port (UART; module 21 explains
 * the device behind it) and a multiplication, since RV32I has no multiply
 * instruction. Names of internal labels start with `__` so they never meet the
 * learner's labels.
 */
export const COURSE_LIB = `
# ---- the course library: print_char, print_str, print_int, mul ----
    .text
    .equ __UART, 0x10000000
print_char:                 # a0 = a character
    li   t6, __UART
    sb   a0, 0(t6)
    ret
print_str:                  # a0 = the address of a string that ends with a zero byte
    li   t6, __UART
__ps_next:
    lbu  t5, 0(a0)
    beqz t5, __ps_end
    sb   t5, 0(t6)
    addi a0, a0, 1
    j    __ps_next
__ps_end:
    ret
print_int:                  # a0 = a signed number; prints it in decimal and a newline
    li   t6, __UART
    bgez a0, __pi_pos
    li   t5, 45             # '-'
    sb   t5, 0(t6)
    sub  a0, zero, a0
__pi_pos:
    la   t4, __pow10
    li   t3, 0              # 1 once a digit has been printed
__pi_next:
    lw   t2, 0(t4)
    beqz t2, __pi_end
    li   t5, 0
__pi_sub:
    bltu a0, t2, __pi_digit
    sub  a0, a0, t2
    addi t5, t5, 1
    j    __pi_sub
__pi_digit:
    bnez t5, __pi_put
    bnez t3, __pi_put
    li   t1, 1
    bne  t2, t1, __pi_skip  # no leading zeros, but 0 itself is printed
__pi_put:
    addi t5, t5, 48
    sb   t5, 0(t6)
    li   t3, 1
__pi_skip:
    addi t4, t4, 4
    j    __pi_next
__pi_end:
    li   t5, 10
    sb   t5, 0(t6)
    ret
mul:                        # a0 = a0 * a1 (the low 32 bits), by shifts and additions
    mv   t5, a0
    li   a0, 0
__mul_next:
    beqz a1, __mul_end
    andi t6, a1, 1
    beqz t6, __mul_skip
    add  a0, a0, t5
__mul_skip:
    slli t5, t5, 1
    srli a1, a1, 1
    j    __mul_next
__mul_end:
    ret
    .data
__pow10: .word 1000000000, 100000000, 10000000, 1000000, 100000, 10000, 1000, 100, 10, 1, 0
`;

export type PrintKind = 'int' | 'str' | 'none';

export interface HarnessOpts {
  /** The learner's function. */
  fn: string;
  /** Assembly that puts the arguments into a0–a7 (it may use t0–t6 and the labels `input`, `input_len`, `input2`). */
  setup: string;
  /** What the harness prints after the call: a0 as a number, the string at `input`, or nothing. */
  print: PrintKind;
  /** Bytes of hidden input space (default 512). */
  space?: number;
}

/** The harness appended after the learner's text. */
export function harness(o: HarnessOpts): string {
  const marks = Array.from({ length: 12 }, (_, k) => `    li   s${k}, ${S_MARK(k)}`).join('\n');
  const space = o.space ?? 512;
  return `
# ---- the course harness: it calls ${o.fn} with the hidden input ----
    .text
_start:
    li   sp, ${STACK_TOP}
    li   t0, ${STACK_TOP - STACK_PROBE}
    li   t1, ${STACK_MARK}
__h_fill:
    sw   t1, 0(t0)
    addi t0, t0, 4
    li   t2, ${STACK_TOP}
    bltu t0, t2, __h_fill
${marks}
${o.setup.trim().split('\n').map((l) => '    ' + l.trim()).join('\n')}
    call ${o.fn}
    la   t0, result
    sw   a0, 0(t0)
${o.print === 'int' ? '    call print_int' : o.print === 'str' ? '    la   a0, input\n    call print_str' : ''}
__h_done:
    ebreak
    .data
result:    .word 0
input_len: .word 0
input2:    .space 64
input:     .space ${space}
${COURSE_LIB}`;
}

/** One hidden case: where its input goes and what the learner's function must give back. */
export interface FnCase {
  /** Words by symbol (`input`, `input_len`, `input2`) or a string at `input`. */
  mem: Record<string, number[] | string>;
  /** The input as the report names it: «[3, 9, −2]», «"hello"», «n = 5». */
  shows: Bi | string;
  /** The text the harness must print, and the value a0 must hold (when the task returns one). */
  uart: string;
  result?: number;
  /** The stack must go at least this many bytes deep (recursion). */
  minStack?: number;
}

export interface FnTask {
  id: string;
  fn: string;
  setup: string;
  print: PrintKind;
  space?: number;
  limit: number;
  /** Fixed cases shown in the check's report as examples. */
  fixed: FnCase[];
  /** Generated cases from the learner's seed (20 cases in all with the fixed ones). */
  gen(rng: Rng, k: number): FnCase;
  total?: number;
  /** What the function returns, for the report: «наибольший элемент» / "the largest element". */
  returns: Bi;
}

export interface CaseResult {
  pass: boolean;
  why?: Bi;
  shows: Bi | string;
  uart: string;
  steps: number;
}

export interface FnReport {
  pass: boolean;
  passed: number;
  total: number;
  errors: AsmError[];
  /** The first failing case, or the last case when all passed. */
  first?: CaseResult;
  cases: CaseResult[];
}

const sh = (s: Bi | string): Bi => (typeof s === 'string' ? { ru: s, en: s } : s);
const hex = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');

/** The cases of an attempt: the fixed ones, then generated ones from the seed. */
export function fnCases(task: FnTask, seed: string): FnCase[] {
  const out = [...task.fixed];
  const n = task.total ?? 20;
  for (let k = 0; out.length < n; k++) out.push(task.gen(makeRng(hash32(`${seed}/${task.id}/${k}`)), k));
  return out;
}

/** The learner's text with the harness, as the machine runs it. */
export function fullSource(task: Pick<FnTask, 'fn' | 'setup' | 'print' | 'space'>, learner: string): string {
  return `${learner}\n${harness(task)}`;
}

/** Runs one case and judges it. */
export function runFnCase(task: FnTask, learner: string, cs: FnCase): CaseResult & { errors: AsmError[] } {
  const src = fullSource(task, learner);
  const r = assemble(src);
  const learnerLines = learner.split('\n').length;
  if (!r.ok) {
    // An error in the harness can only come from the learner's text (a label defined twice, a missing function).
    const errors = r.errors.map((e) => (e.line > learnerLines ? { ...e, line: 0 } : e));
    return { pass: false, errors, shows: cs.shows, uart: '', steps: 0 };
  }
  const m = new Machine();
  loadProgram(m, r);
  for (const [k, v] of Object.entries(cs.mem)) {
    const a = r.symbols[k];
    const bytes = typeof v === 'string' ? new TextEncoder().encode(v + '\0') : new Uint8Array(new Int32Array(v).buffer);
    m.loadBytes(a, bytes);
  }
  m.run(task.limit);
  const f = rvlabScope(m) as { regs: Record<string, number>; uregs: Record<string, number>; uart: string; steps: number; reason: string };
  const base = { shows: cs.shows, uart: f.uart, steps: f.steps, errors: [] as AsmError[] };
  const input = sh(cs.shows);
  const fail = (why: Bi) => ({ ...base, pass: false, why });
  if (!m.halted) return fail({ ru: `На входе ${input.ru} программа выполнила ${task.limit} команд и не остановилась: похоже, цикл в функции ${task.fn} не заканчивается.`, en: `On the input ${input.en} the program ran ${task.limit} instructions and did not stop: the loop in ${task.fn} seems never to end.` });
  if (m.halted.reason !== 'ebreak' || (m.halted.pc ?? 0) >>> 0 !== r.symbols.__h_done >>> 0) {
    const e = explainHalt(m.halted, m.peek(m.halted.pc ?? 0));
    if (m.halted.reason === 'ebreak') return fail({ ru: `На входе ${input.ru} программа остановилась на ebreak внутри вашего текста, а функция должна вернуться к вызвавшему командой ret.`, en: `On the input ${input.en} the program stopped at an ebreak inside your text, but the function must return to its caller with ret.` });
    return fail({ ru: `На входе ${input.ru} программа не дошла до конца. ${e.ru}`, en: `On the input ${input.en} the program did not reach the end. ${e.en}` });
  }
  const sp = f.uregs.sp >>> 0;
  if (sp !== STACK_TOP) return fail({ ru: `На входе ${input.ru} после возврата из ${task.fn} указатель sp равен ${hex(sp)}, а должен был вернуться к ${hex(STACK_TOP)}: функция сдвинула sp и не вернула его на место.`, en: `On the input ${input.en} sp is ${hex(sp)} after ${task.fn} returned, but it should be back at ${hex(STACK_TOP)}: the function moved sp and did not put it back.` });
  for (let k = 0; k < 12; k++) {
    if (f.regs[`s${k}`] !== S_MARK(k)) return fail({ ru: `На входе ${input.ru} функция ${task.fn} изменила регистр s${k} и не восстановила его, а по соглашению о вызовах регистры s0–s11 вызванная функция обязана вернуть такими, какими их получила.`, en: `On the input ${input.en} ${task.fn} changed register s${k} and did not restore it, while by the calling convention a called function must give s0–s11 back as it got them.` });
  }
  const got = m.peek(r.symbols.result) ?? 0;
  if (cs.result !== undefined && (got | 0) !== (cs.result | 0)) {
    return fail({ ru: `На входе ${input.ru} функция вернула в a0 число ${got}, а правильный ответ, ${task.returns.ru}, равен ${cs.result}.`, en: `On the input ${input.en} the function returned ${got} in a0, but the right answer, ${task.returns.en}, is ${cs.result}.` });
  }
  if (f.uart !== cs.uart) {
    const show = (s: string) => JSON.stringify(s.replace(/\n$/, ''));
    return fail({ ru: `На входе ${input.ru} программа напечатала ${show(f.uart)}, а должна была напечатать ${show(cs.uart)}.`, en: `On the input ${input.en} the program printed ${show(f.uart)}, but it should print ${show(cs.uart)}.` });
  }
  if (cs.minStack) {
    let low = STACK_TOP;
    for (let a = STACK_TOP - STACK_PROBE; a < STACK_TOP; a += 4) if (m.peek(a) !== STACK_MARK) { low = a; break; }
    const depth = STACK_TOP - low;
    if (depth < cs.minStack) return fail({ ru: `На входе ${input.ru} ответ верный, но стек опустился всего на ${depth} байт: функция не вызывала сама себя, а задание требует рекурсии, при которой каждый вызов кладёт в стек свой кадр.`, en: `On the input ${input.en} the answer is right, but the stack went only ${depth} bytes deep: the function did not call itself, while the task asks for recursion, where every call puts its own frame on the stack.` });
  }
  return { ...base, pass: true };
}

/** Checks the learner's function on every case of the attempt. */
export function checkFn(task: FnTask, learner: string, seed: string): FnReport {
  const cases = fnCases(task, seed);
  const results: CaseResult[] = [];
  for (const cs of cases) {
    const r = runFnCase(task, learner, cs);
    if (r.errors.length) return { pass: false, passed: 0, total: cases.length, errors: r.errors, cases: [] };
    results.push(r);
  }
  const passed = results.filter((x) => x.pass).length;
  return { pass: passed === results.length, passed, total: results.length, errors: [], first: results.find((x) => !x.pass) ?? results.at(-1), cases: results };
}

/** A readable array for reports: «[3, 9, −2]». */
export const showArray = (xs: number[]): string => `[${xs.join(', ')}]`;
export type { Rng };
