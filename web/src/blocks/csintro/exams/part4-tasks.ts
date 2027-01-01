// The practical tasks of the part 4 exam (csintro.exam.part4): two Turing
// machines and two definitions in the reducer, each with reference solutions
// that pass and typical wrong ones that fail.
// tests/csintro-m14-machines.test.ts and tests/csintro-m16-lambda.test.ts run
// every one through the checks of their engines.

import type { TmTaskSet } from '../m14/machines';
import type { LambdaTaskSet } from '../m16/defs';

const ones = (n: number) => '1'.repeat(n);
const BOOL = (b: boolean) => (b ? 'TRUE' : 'FALSE');

// ── machines ──

/** Unary addition: `11+111` becomes `11111`. */
export const P4_ADD: TmTaskSet = {
  task: {
    id: 'csintro.exam.part4.add',
    mode: 'tm',
    limit: 2000,
    cases: [
      { input: '11+111', tape: '11111', halt: true },
      { input: '+1', tape: '1', halt: true },
      { input: '1+', tape: '1', halt: true },
      { input: '+', tape: '', halt: true },
    ],
    gen: (rng) => {
      const a = rng.int(0, 7);
      const b = rng.int(0, 7);
      return { input: `${ones(a)}+${ones(b)}`, tape: ones(a + b), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '11+111'
blank: ' '
start state: right
table:
  right:
  done:
`,
  pass: [`input: '11+111'
blank: ' '
start state: right
table:
  right:
    '1': R
    '+': {write: '1', R}
    ' ': {L: erase}
  erase:
    '1': {write: ' ', N: done}
  done:
`],
  // Turns the plus into a one but forgets to erase the extra one at the end.
  fail: [`input: '11+111'
blank: ' '
start state: right
table:
  right:
    '1': R
    '+': {write: '1', R}
    ' ': {N: done}
  done:
`],
};

/** Parity of a unary number: `111` becomes `111O`, `11` becomes `11E`. */
export const P4_PARITY: TmTaskSet = {
  task: {
    id: 'csintro.exam.part4.parity',
    mode: 'tm',
    limit: 1000,
    cases: [
      { input: '111', tape: '111O', halt: true },
      { input: '11', tape: '11E', halt: true },
      { input: '', tape: 'E', halt: true },
    ],
    gen: (rng) => {
      const n = rng.int(1, 12);
      return { input: ones(n), tape: `${ones(n)}${n % 2 ? 'O' : 'E'}`, halt: true };
    },
    genCount: 6,
  },
  starter: `input: '111'
blank: ' '
start state: even
table:
  even:
  done:
`,
  pass: [`input: '111'
blank: ' '
start state: even
table:
  even:
    '1': {R: odd}
    ' ': {write: E, N: done}
  odd:
    '1': {R: even}
    ' ': {write: O, N: done}
  done:
`],
  // Mixes up the two letters.
  fail: [`input: '111'
blank: ' '
start state: even
table:
  even:
    '1': {R: odd}
    ' ': {write: O, N: done}
  odd:
    '1': {R: even}
    ' ': {write: E, N: done}
  done:
`],
};

export const P4_TM_SETS: TmTaskSet[] = [P4_ADD, P4_PARITY];

// ── the reducer ──

const nums = (n: number) => Array.from({ length: n + 1 }, (_, i) => i);

export const P4_TRIPLE: LambdaTaskSet = {
  task: { id: 'csintro.exam.part4.triple', define: ['TRIPLE'], allowed: ['SUCC', 'PLUS'], cases: nums(4).map((n) => ({ expr: `TRIPLE ${n}`, expect: String(3 * n) })) },
  starter: 'TRIPLE = λn.n',
  pass: ['TRIPLE = λn.PLUS n (PLUS n n)', 'TRIPLE = λn.λf.λx.n f (n f (n f x))'],
  fail: ['TRIPLE = λn.PLUS n n'],
};

export const P4_NAND: LambdaTaskSet = {
  task: {
    id: 'csintro.exam.part4.nand',
    define: ['NAND'],
    allowed: ['TRUE', 'FALSE'],
    cases: [[true, true], [true, false], [false, true], [false, false]].map(([p, q]) => ({ expr: `NAND ${BOOL(p)} ${BOOL(q)}`, expect: BOOL(!(p && q)) })),
  },
  starter: 'NAND = λp.λq.TRUE',
  pass: ['NAND = λp.λq.p (q FALSE TRUE) TRUE', 'NAND = λp.λq.λt.λf.p (q f t) t'],
  fail: ['NAND = λp.λq.p q FALSE'],
};

export const P4_LAMBDA_SETS: LambdaTaskSet[] = [P4_TRIPLE, P4_NAND];
