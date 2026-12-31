// Turing machine and automaton tasks of module 14 (lessons, lab, exam and
// placement), with reference machines that pass and typical wrong machines
// that fail. tests/csintro-m14-machines.test.ts runs every one of them
// through the check of the tm engine (engine/tm/check.ts).

import type { TmCase, TmTask } from '../../../engine/tm/check';
import type { Rng } from '../../../engine/machine/seed';

export interface TmTaskSet {
  task: TmTask;
  starter: string;
  pass: string[];
  fail: string[];
}

const bin = (n: number) => n.toString(2);
const word = (rng: Rng, n: number, alphabet: string) => Array.from({ length: n }, () => rng.choice(alphabet.split(''))).join('');

// ── lesson 14.1: automata ──

export const DFA_EVEN: TmTaskSet = {
  task: {
    id: 'csintro.m14.dfa-even',
    mode: 'dfa',
    limit: 1000,
    cases: [
      { input: '', accept: true },
      { input: '1', accept: false },
      { input: '11', accept: true },
      { input: '0110', accept: true },
      { input: '0111', accept: false },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(0, 10), '01');
      return { input: w, accept: w.split('1').length % 2 === 1 };
    },
    genCount: 10,
  },
  starter: `mode: dfa
input: '0110'
blank: ' '
start state: even
accept states: [even]
table:
  even:
    0: even
    1: even
  odd:
`,
  pass: [`mode: dfa
input: '0110'
blank: ' '
start state: even
accept states: [even]
table:
  even:
    0: even
    1: odd
  odd:
    0: odd
    1: even
`],
  fail: [`mode: dfa
input: '0110'
blank: ' '
start state: even
accept states: [odd]
table:
  even:
    0: even
    1: odd
  odd:
    0: odd
    1: even
`],
};

export const DFA_01: TmTaskSet = {
  task: {
    id: 'csintro.m14.dfa-01',
    mode: 'dfa',
    limit: 1000,
    cases: [
      { input: '01', accept: true },
      { input: '1101', accept: true },
      { input: '10', accept: false },
      { input: '011', accept: false },
      { input: '0101', accept: true },
      { input: '', accept: false },
      { input: '001', accept: true },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(0, 9), '01');
      return { input: w, accept: w.endsWith('01') };
    },
    genCount: 10,
  },
  starter: `mode: dfa
input: '1101'
blank: ' '
start state: s
accept states: [got01]
table:
  s:
    0: got0
    1: s
  got0:
  got01:
`,
  pass: [`mode: dfa
input: '1101'
blank: ' '
start state: s
accept states: [got01]
table:
  s:
    0: got0
    1: s
  got0:
    0: got0
    1: got01
  got01:
    0: got0
    1: s
`],
  // Forgets that after 01 a new 0 may start the ending again.
  fail: [`mode: dfa
input: '1101'
blank: ' '
start state: s
accept states: [got01]
table:
  s:
    0: got0
    1: s
  got0:
    0: got0
    1: got01
  got01:
    0: s
    1: s
`],
};

// ── lesson 14.2: the Turing machine ──

export const ERASE: TmTaskSet = {
  task: {
    id: 'csintro.m14.erase',
    mode: 'tm',
    limit: 1000,
    cases: [
      { input: '1011', tape: '', halt: true },
      { input: '0', tape: '', halt: true },
      { input: '', tape: '', halt: true },
    ],
    gen: (rng) => ({ input: word(rng, rng.int(1, 12), '01'), tape: '', halt: true }),
    genCount: 6,
  },
  starter: `input: '1011'
blank: ' '
start state: erase
table:
  erase:
    [0, 1]: R
    ' ': {N: done}
  done:
`,
  pass: [`input: '1011'
blank: ' '
start state: erase
table:
  erase:
    [0, 1]: {write: ' ', R}
    ' ': {N: done}
  done:
`],
  // Erases only the ones.
  fail: [`input: '1011'
blank: ' '
start state: erase
table:
  erase:
    1: {write: ' ', R}
    0: R
    ' ': {N: done}
  done:
`],
};

export const DOUBLE: TmTaskSet = {
  task: {
    id: 'csintro.m14.double',
    mode: 'tm',
    limit: 5000,
    cases: [
      { input: '1', tape: '11', halt: true },
      { input: '111', tape: '111111', halt: true },
      { input: '', tape: '', halt: true },
    ],
    gen: (rng) => {
      const n = rng.int(1, 9);
      return { input: '1'.repeat(n), tape: '1'.repeat(2 * n), halt: true };
    },
    genCount: 5,
  },
  starter: `input: '111'
blank: ' '
start state: mark
table:
  mark:
    1: {write: a, R: right}
    ' ': {N: done}
  right:
  done:
`,
  pass: [`input: '111'
blank: ' '
start state: mark
table:
  mark:
    1: {write: a, R: right}
    b: {L: fixa}
    ' ': {N: done}
  right:
    [1, b]: R
    ' ': {write: b, L: back}
  back:
    [1, b]: L
    a: {R: mark}
  fixa:
    a: {write: 1, L}
    ' ': {R: fixb}
  fixb:
    1: R
    b: {write: 1, R}
    ' ': {N: done}
  done:
`],
  // Appends one 1 for the whole string instead of one per 1.
  fail: [`input: '111'
blank: ' '
start state: go
table:
  go:
    1: R
    ' ': {write: 1, N: done}
  done:
`],
};

// ── lesson 14.3: programming the machine ──

/** The worked example of lesson 14.3: palindromes over a and b. */
export const PALINDROME = `name: palindrome of a and b
input: 'abba'
blank: ' '
start state: start
accept states: [yes]
table:
  start:
    a: {write: ' ', R: have_a}
    b: {write: ' ', R: have_b}
    ' ': {N: yes}
  have_a:
    [a, b]: R
    ' ': {L: check_a}
  have_b:
    [a, b]: R
    ' ': {L: check_b}
  check_a:
    a: {write: ' ', L: back}
    b: {N: no}
    ' ': {N: yes}
  check_b:
    b: {write: ' ', L: back}
    a: {N: no}
    ' ': {N: yes}
  back:
    [a, b]: L
    ' ': {R: start}
  yes:
  no:
`;

export const PALINDROME_TASK: TmTask = {
  id: 'csintro.m14.palindrome',
  mode: 'tm',
  limit: 5000,
  cases: [
    { input: 'abba', accept: true },
    { input: 'aba', accept: true },
    { input: 'ab', accept: false },
    { input: '', accept: true },
    { input: 'abab', accept: false },
  ],
  gen: (rng) => {
    const half = word(rng, rng.int(0, 4), 'ab');
    const pal = rng.int(0, 1) ? half + rng.choice(['', 'a', 'b']) + [...half].reverse().join('') : word(rng, rng.int(1, 8), 'ab');
    return { input: pal, accept: pal === [...pal].reverse().join('') };
  },
  genCount: 8,
};

export const BIN_ADD: TmTaskSet = {
  task: {
    id: 'csintro.m14.bin-add',
    mode: 'tm',
    limit: 30000,
    cases: [
      { input: '11+1', tape: '100', halt: true },
      { input: '101+11', tape: '1000', halt: true },
      { input: '0+0', tape: '0', halt: true },
      { input: '0+110', tape: '110', halt: true },
    ],
    gen: (rng) => {
      const a = rng.int(0, 31);
      const b = rng.int(0, 31);
      return { input: `${bin(a)}+${bin(b)}`, tape: bin(a + b), halt: true };
    },
    genCount: 8,
  },
  starter: `input: '11+1'
blank: ' '
start state: right
table:
  right:
    [0, 1, +]: R
    ' ': {L: dec}
  dec:
    0: {write: 1, L}
    1: {write: 0, L: to_plus}
  to_plus:
  inc:
  done:
`,
  pass: [`input: '11+1'
blank: ' '
start state: right
table:
  right:
    [0, 1, +]: R
    ' ': {L: dec}
  dec:
    0: {write: 1, L}
    1: {write: 0, L: to_plus}
    +: {R: erase}
  to_plus:
    [0, 1]: L
    +: {L: inc}
  inc:
    1: {write: 0, L}
    [0, ' ']: {write: 1, R: right}
  erase:
    1: {write: ' ', R}
    ' ': {L: go_plus}
  go_plus:
    ' ': L
    +: {write: ' ', N: done}
  done:
`],
  // Never removes the plus and the second number when it reaches zero.
  fail: [`input: '11+1'
blank: ' '
start state: right
table:
  right:
    [0, 1, +]: R
    ' ': {L: dec}
  dec:
    0: {write: 1, L}
    1: {write: 0, L: to_plus}
    +: {N: done}
  to_plus:
    [0, 1]: L
    +: {L: inc}
  inc:
    1: {write: 0, L}
    [0, ' ']: {write: 1, R: right}
  done:
`],
};

const balanced = (w: string) => {
  let d = 0;
  for (const c of w) {
    d += c === '(' ? 1 : -1;
    if (d < 0) return false;
  }
  return d === 0;
};

export const BRACKETS: TmTaskSet = {
  task: {
    id: 'csintro.m14.brackets',
    mode: 'tm',
    limit: 20000,
    cases: [
      { input: '(())', accept: true },
      { input: '()()', accept: true },
      { input: '(()', accept: false },
      { input: ')(', accept: false },
      { input: '', accept: true },
      { input: '())(', accept: false },
    ],
    gen: (rng) => {
      const w = word(rng, 2 * rng.int(1, 5), '()');
      return { input: w, accept: balanced(w) };
    },
    genCount: 10,
  },
  starter: `input: '(())'
blank: ' '
start state: find_close
accept states: [yes]
table:
  find_close:
    ['(', X]: R
  yes:
  no:
`,
  pass: [`input: '(())'
blank: ' '
start state: find_close
accept states: [yes]
table:
  find_close:
    ['(', X]: R
    ')': {write: X, L: find_open}
    ' ': {L: check}
  find_open:
    X: L
    '(': {write: X, R: find_close}
    ' ': {N: no}
  check:
    X: L
    '(': {N: no}
    ' ': {N: yes}
  yes:
  no:
`],
  // Only compares the numbers of opening and closing brackets, so )( passes as balanced.
  fail: [`input: '(())'
blank: ' '
start state: find_close
accept states: [yes]
table:
  find_close:
    ['(', X]: R
    ')': {write: X, L: find_open}
    ' ': {L: check}
  find_open:
    [X, ')']: L
    '(': {write: X, R: find_close}
    ' ': {R: find_open2}
  find_open2:
    [X, ')']: R
    '(': {write: X, L: back}
    ' ': {N: no}
  back:
    ['(', ')', X]: L
    ' ': {R: find_close}
  check:
    X: L
    '(': {N: no}
    ' ': {N: yes}
  yes:
  no:
`],
};

// ── lab 14.L ──

export const LAB_INC: TmTaskSet = {
  task: {
    id: 'csintro.m14.lab-inc',
    mode: 'tm',
    limit: 10000,
    cases: [
      { input: '1011', accept: true, tape: '1100' },
      { input: '111', accept: true, tape: '1000' },
      { input: '0', accept: true, tape: '1' },
      { input: '1', accept: true, tape: '10' },
    ],
    gen: (rng) => {
      const n = rng.int(0, 5000);
      return { input: bin(n), accept: true, tape: bin(n + 1) };
    },
    genCount: 46,
  },
  starter: `input: '1011'
blank: ' '
start state: scan
accept states: [done]
table:
  scan:
    [0, 1]: R
  done:
`,
  pass: [`input: '1011'
blank: ' '
start state: scan
accept states: [done]
table:
  scan:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    [0, ' ']: {write: 1, L: done}
  done:
`],
  // Stops the carry at a blank without writing the new leading one.
  fail: [`input: '1011'
blank: ' '
start state: scan
accept states: [done]
table:
  scan:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    0: {write: 1, L: done}
    ' ': {N: done}
  done:
`],
};

const anbn = (w: string) => /^(a*)(b*)$/.test(w) && w.split('a').length - 1 === w.split('b').length - 1;

export const LAB_ANBN: TmTaskSet = {
  task: {
    id: 'csintro.m14.lab-anbn',
    mode: 'tm',
    limit: 10000,
    cases: [
      { input: '', accept: true },
      { input: 'ab', accept: true },
      { input: 'aaabbb', accept: true },
      { input: 'aab', accept: false },
      { input: 'abb', accept: false },
      { input: 'ba', accept: false },
      { input: 'abab', accept: false },
    ],
    gen: (rng, k) => {
      const n = rng.int(1, 6);
      const w = k % 2 ? 'a'.repeat(n) + 'b'.repeat(n) : rng.int(0, 1) ? 'a'.repeat(n) + 'b'.repeat(rng.int(0, 7)) : word(rng, rng.int(1, 8), 'ab');
      return { input: w, accept: anbn(w) };
    },
    genCount: 12,
  },
  starter: `input: 'aabb'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
  yes:
  no:
`,
  pass: [`input: 'aabb'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
    a: {write: X, R: find_b}
    Y: {R: check}
    b: {N: no}
    ' ': {N: yes}
  find_b:
    [a, Y]: R
    b: {write: Y, L: back}
    ' ': {N: no}
  back:
    [a, Y]: L
    X: {R: s}
  check:
    Y: R
    ' ': {N: yes}
    [a, b]: {N: no}
  yes:
  no:
`],
  // Checks only that every a stands before every b.
  fail: [`input: 'aabb'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
    a: R
    b: {R: bs}
    ' ': {N: yes}
  bs:
    b: R
    a: {N: no}
    ' ': {N: yes}
  yes:
  no:
`],
};

export const LAB_MUL: TmTaskSet = {
  task: {
    id: 'csintro.m14.lab-mul',
    mode: 'tm',
    limit: 60000,
    cases: [
      { input: '11*111', tape: '111111', halt: true },
      { input: '1*1', tape: '1', halt: true },
      { input: '111*1', tape: '111', halt: true },
      { input: '*11', tape: '', halt: true },
      { input: '11*', tape: '', halt: true },
    ],
    gen: (rng) => {
      const a = rng.int(1, 6);
      const b = rng.int(1, 6);
      return { input: `${'1'.repeat(a)}*${'1'.repeat(b)}`, tape: '1'.repeat(a * b), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '11*111'
blank: ' '
start state: init
table:
  init:
    [1, '*']: R
    ' ': {write: '=', L: rewind}
  rewind:
    [1, '*', '=', x]: L
    ' ': {R: next_a}
  next_a:
  done:
`,
  pass: [`input: '11*111'
blank: ' '
start state: init
table:
  init:
    [1, '*']: R
    ' ': {write: '=', L: rewind}
  rewind:
    [1, '*', '=', x]: L
    ' ': {R: next_a}
  next_a:
    x: R
    1: {write: x, R: to_b}
    '*': {R: cleanup}
  to_b:
    1: R
    '*': {R: next_b}
  next_b:
    y: R
    1: {write: y, R: append}
    '=': {L: unmark}
  append:
    [1, '=']: R
    ' ': {write: 1, L: back_b}
  back_b:
    [1, '=']: L
    y: {R: next_b}
  unmark:
    y: {write: 1, L}
    '*': {L: rewind}
  cleanup:
    1: {write: ' ', R}
    '=': {write: ' ', L: erase_left}
  erase_left:
    ' ': L
    '*': {write: ' ', L: erase_x}
  erase_x:
    x: {write: ' ', L}
    ' ': {N: done}
  done:
`],
  // Adds the numbers instead of multiplying them.
  fail: [`input: '11*111'
blank: ' '
start state: s
table:
  s:
    1: R
    '*': {write: 1, R: end}
  end:
    1: R
    ' ': {L: cut}
  cut:
    1: {write: ' ', N: done}
  done:
`],
};

// ── the module exam ──

export const EX_COPY: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-copy',
    mode: 'tm',
    limit: 20000,
    cases: [
      { input: 'ab', tape: 'ab#ab', halt: true },
      { input: 'b', tape: 'b#b', halt: true },
      { input: '', tape: '#', halt: true },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(1, 6), 'ab');
      return { input: w, tape: `${w}#${w}`, halt: true };
    },
    genCount: 6,
  },
  starter: `input: 'ab'
blank: ' '
start state: init
table:
  init:
    [a, b]: R
    ' ': {write: '#', L: rewind}
  rewind:
  done:
`,
  pass: [`input: 'ab'
blank: ' '
start state: init
table:
  init:
    [a, b]: R
    ' ': {write: '#', L: rewind}
  rewind:
    [a, b, A, B, '#']: L
    ' ': {R: pick}
  pick:
    [A, B]: R
    a: {write: A, R: carry_a}
    b: {write: B, R: carry_b}
    '#': {L: restore}
  carry_a:
    [a, b, '#']: R
    ' ': {write: a, L: rewind}
  carry_b:
    [a, b, '#']: R
    ' ': {write: b, L: rewind}
  restore:
    A: {write: a, L}
    B: {write: b, L}
    ' ': {N: done}
  done:
`],
  // Writes the separator but copies nothing after it.
  fail: [`input: 'ab'
blank: ' '
start state: init
table:
  init:
    [a, b]: R
    ' ': {write: '#', N: done}
  done:
`],
};

const unary2 = (rng: Rng): TmCase => {
  const m = rng.int(0, 6);
  const n = rng.int(0, 6);
  return { input: `${'1'.repeat(m)},${'1'.repeat(n)}`, accept: m >= n };
};

export const EX_COMPARE: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-compare',
    mode: 'tm',
    limit: 20000,
    cases: [
      { input: '111,11', accept: true },
      { input: '11,11', accept: true },
      { input: '1,111', accept: false },
      { input: ',', accept: true },
      { input: ',1', accept: false },
    ],
    gen: unary2,
    genCount: 10,
  },
  starter: `input: '111,11'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
  yes:
  no:
`,
  pass: [`input: '111,11'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
    x: R
    1: {write: x, R: find_comma}
    ',': {R: rest}
  find_comma:
    1: R
    ',': {R: in_n}
  in_n:
    x: R
    1: {write: x, L: back}
    ' ': {N: yes}
  back:
    [1, x, ',']: L
    ' ': {R: s}
  rest:
    x: R
    ' ': {N: yes}
    1: {N: no}
  yes:
  no:
`],
  // Accepts only when the numbers are equal.
  fail: [`input: '111,11'
blank: ' '
start state: s
accept states: [yes]
table:
  s:
    x: R
    1: {write: x, R: find_comma}
    ',': {R: rest}
  find_comma:
    1: R
    ',': {R: in_n}
  in_n:
    x: R
    1: {write: x, L: back}
    ' ': {N: no}
  back:
    [1, x, ',']: L
    ' ': {R: s}
  rest:
    x: R
    ' ': {N: yes}
    1: {N: no}
  yes:
  no:
`],
};

export const EX_TOBIN: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-tobin',
    mode: 'tm',
    limit: 20000,
    cases: [
      { input: '1', tape: '1', halt: true },
      { input: '11', tape: '10', halt: true },
      { input: '11111', tape: '101', halt: true },
    ],
    gen: (rng) => {
      const n = rng.int(1, 20);
      return { input: '1'.repeat(n), tape: bin(n), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '11111'
blank: ' '
start state: start
table:
  start:
    1: {L: sep}
  sep:
    ' ': {write: '#', R: eat}
  eat:
  done:
`,
  pass: [`input: '11111'
blank: ' '
start state: start
table:
  start:
    1: {L: sep}
  sep:
    ' ': {write: '#', R: eat}
  eat:
    1: R
    ' ': {L: take}
  take:
    1: {write: ' ', L: to_counter}
    '#': {write: ' ', L: done}
  to_counter:
    1: L
    '#': {L: inc}
  inc:
    1: {write: 0, L}
    [0, ' ']: {write: 1, R: to_sep}
  to_sep:
    [0, 1]: R
    '#': {R: eat}
  done:
`],
  // Counts the ones in unary again: the counter never carries.
  fail: [`input: '11111'
blank: ' '
start state: start
table:
  start:
    1: R
    ' ': {N: done}
  done:
`],
};

export const EX_DFA3: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-dfa3',
    mode: 'dfa',
    limit: 1000,
    cases: [
      { input: '', accept: true },
      { input: 'aaa', accept: true },
      { input: 'abab', accept: false },
      { input: 'babaab', accept: true },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(0, 10), 'ab');
      return { input: w, accept: (w.split('a').length - 1) % 3 === 0 };
    },
    genCount: 10,
  },
  starter: `mode: dfa
input: 'babaab'
blank: ' '
start state: r0
accept states: [r0]
table:
  r0:
    a: r1
    b: r0
  r1:
  r2:
`,
  pass: [`mode: dfa
input: 'babaab'
blank: ' '
start state: r0
accept states: [r0]
table:
  r0:
    a: r1
    b: r0
  r1:
    a: r2
    b: r1
  r2:
    a: r0
    b: r2
`],
  fail: [`mode: dfa
input: 'babaab'
blank: ' '
start state: r0
accept states: [r0]
table:
  r0:
    a: r1
    b: r0
  r1:
    a: r0
    b: r1
  r2:
`],
};

export const EX_DFA11: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-dfa11',
    mode: 'dfa',
    limit: 1000,
    cases: [
      { input: '', accept: true },
      { input: '1010', accept: true },
      { input: '0110', accept: false },
      { input: '1', accept: true },
      { input: '111', accept: false },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(0, 10), '01');
      return { input: w, accept: !w.includes('11') };
    },
    genCount: 10,
  },
  starter: `mode: dfa
input: '1010'
blank: ' '
start state: s
accept states: [s]
table:
  s:
    0: s
    1: s
`,
  pass: [`mode: dfa
input: '1010'
blank: ' '
start state: s
accept states: [s, one]
table:
  s:
    0: s
    1: one
  one:
    0: s
    1: dead
  dead:
    0: dead
    1: dead
`, `mode: dfa
input: '1010'
blank: ' '
start state: s
accept states: [s, one]
table:
  s:
    0: s
    1: one
  one:
    0: s
`],
  // Forgets the ending one: 11 at the very end passes.
  fail: [`mode: dfa
input: '1010'
blank: ' '
start state: s
accept states: [s, one]
table:
  s:
    0: s
    1: one
  one:
    0: s
    1: s
`],
};

/** Beyond the course: a two-tape machine that accepts the strings w#w (engine help, two tapes). */
export const EX_TWO_TAPE: TmTaskSet = {
  task: {
    id: 'csintro.m14.ex-two-tape',
    mode: 'tm',
    tapes: 2,
    limit: 5000,
    cases: [
      { input: 'ab#ab', accept: true },
      { input: '#', accept: true },
      { input: 'ab#ba', accept: false },
      { input: 'ab#a', accept: false },
      { input: 'a#ab', accept: false },
      { input: 'ab', accept: false },
    ],
    gen: (rng, k) => {
      const w = word(rng, rng.int(1, 5), 'ab');
      const v = k % 2 ? w : word(rng, rng.int(1, 5), 'ab');
      return { input: `${w}#${v}`, accept: w === v };
    },
    genCount: 8,
  },
  starter: `tapes: 2
input: 'ab#ab'
blank: ' '
start state: copy
accept states: [yes]
table:
  copy:
    'a| ': {write: 'a|a', move: 'R|R', next: copy}
  yes:
`,
  pass: [`tapes: 2
input: 'ab#ab'
blank: ' '
start state: copy
accept states: [yes]
table:
  copy:
    'a| ': {write: 'a|a', move: 'R|R', next: copy}
    'b| ': {write: 'b|b', move: 'R|R', next: copy}
    '#| ': {move: 'R|L', next: rewind}
  rewind:
    'a|a': {move: 'N|L', next: rewind}
    'a|b': {move: 'N|L', next: rewind}
    'b|a': {move: 'N|L', next: rewind}
    'b|b': {move: 'N|L', next: rewind}
    ' |a': {move: 'N|L', next: rewind}
    ' |b': {move: 'N|L', next: rewind}
    'a| ': {move: 'N|R', next: compare}
    'b| ': {move: 'N|R', next: compare}
    ' | ': {move: 'N|R', next: compare}
  compare:
    'a|a': {move: 'R|R', next: compare}
    'b|b': {move: 'R|R', next: compare}
    ' | ': {move: 'N|N', next: yes}
  yes:
`],
  // Compares only the lengths of the two halves.
  fail: [`tapes: 2
input: 'ab#ab'
blank: ' '
start state: copy
accept states: [yes]
table:
  copy:
    'a| ': {write: 'a|a', move: 'R|R', next: copy}
    'b| ': {write: 'b|b', move: 'R|R', next: copy}
    '#| ': {move: 'R|L', next: rewind}
  rewind:
    'a|a': {move: 'N|L', next: rewind}
    'a|b': {move: 'N|L', next: rewind}
    'b|a': {move: 'N|L', next: rewind}
    'b|b': {move: 'N|L', next: rewind}
    ' |a': {move: 'N|L', next: rewind}
    ' |b': {move: 'N|L', next: rewind}
    'a| ': {move: 'N|R', next: compare}
    'b| ': {move: 'N|R', next: compare}
    ' | ': {move: 'N|R', next: compare}
  compare:
    'a|a': {move: 'R|R', next: compare}
    'b|b': {move: 'R|R', next: compare}
    'a|b': {move: 'R|R', next: compare}
    'b|a': {move: 'R|R', next: compare}
    ' | ': {move: 'N|N', next: yes}
  yes:
`],
};

// ── placement ──

export const PL_SWAP: TmTaskSet = {
  task: {
    id: 'csintro.m14.pl-swap',
    mode: 'tm',
    limit: 1000,
    cases: [
      { input: 'aab', tape: 'bba', halt: true },
      { input: 'b', tape: 'a', halt: true },
    ],
    gen: (rng) => {
      const w = word(rng, rng.int(1, 10), 'ab');
      return { input: w, tape: w.replace(/[ab]/g, (c) => (c === 'a' ? 'b' : 'a')), halt: true };
    },
    genCount: 6,
  },
  starter: `input: 'aab'
blank: ' '
start state: swap
table:
  swap:
  done:
`,
  pass: [`input: 'aab'
blank: ' '
start state: swap
table:
  swap:
    a: {write: b, R}
    b: {write: a, R}
    ' ': {N: done}
  done:
`],
  fail: [`input: 'aab'
blank: ' '
start state: swap
table:
  swap:
    a: {write: b, R}
    b: R
    ' ': {N: done}
  done:
`],
};

export const M14_TM_SETS: TmTaskSet[] = [DFA_EVEN, DFA_01, ERASE, DOUBLE, BIN_ADD, BRACKETS, LAB_INC, LAB_ANBN, LAB_MUL, EX_COPY, EX_COMPARE, EX_TOBIN, EX_DFA3, EX_DFA11, EX_TWO_TAPE, PL_SWAP];
