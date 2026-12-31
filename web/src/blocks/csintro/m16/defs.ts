// Lambda tasks of module 16 (lessons, lab, exam and placement), with
// reference definitions that pass and typical wrong ones that fail.
// tests/csintro-m16-lambda.test.ts runs every one through the check of the
// lambda engine (engine/lambda/check.ts).

import type { LambdaTask } from '../../../engine/lambda/check';

export interface LambdaTaskSet {
  task: LambdaTask;
  starter: string;
  pass: string[];
  fail: string[];
}

const nums = (n: number) => Array.from({ length: n + 1 }, (_, i) => i);
const BOOL = (b: boolean) => (b ? 'TRUE' : 'FALSE');

// ── lesson 16.3 ──

export const SQUARE: LambdaTaskSet = {
  task: { id: 'csintro.m16.square', define: ['SQUARE'], cases: nums(4).map((n) => ({ expr: `SQUARE ${n}`, expect: String(n * n) })) },
  starter: 'SQUARE = λn.n',
  pass: ['SQUARE = λn.MULT n n', 'SQUARE = λn.λf.n (n f)'],
  fail: ['SQUARE = λn.PLUS n n'],
};

export const XOR: LambdaTaskSet = {
  task: {
    id: 'csintro.m16.xor',
    define: ['XOR'],
    allowed: ['TRUE', 'FALSE', 'IF', 'NOT'],
    cases: [[true, true], [true, false], [false, true], [false, false]].map(([p, q]) => ({ expr: `XOR ${BOOL(p)} ${BOOL(q)}`, expect: BOOL(p !== q) })),
  },
  starter: 'XOR = λp.λq.p',
  pass: ['XOR = λp.λq.p (NOT q) q', 'XOR = λp.λq.IF p (NOT q) q'],
  fail: ['XOR = λp.λq.p q p'],
};

// ── lesson 16.4 ──

export const FACT: LambdaTaskSet = {
  task: { id: 'csintro.m16.fact', define: ['FACT'], cases: nums(3).map((n) => ({ expr: `FACT ${n}`, expect: String([1, 1, 2, 6][n]) })) },
  starter: 'FACT = Y (λf.λn.IF (ISZERO n) 1 n)',
  pass: ['FACT = Y (λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n))))'],
  fail: ['FACT = Y (λf.λn.IF (ISZERO n) 0 (MULT n (f (PRED n))))'],
};

// ── lab 16.L ──

export const LAB_MULT: LambdaTaskSet = {
  task: {
    id: 'csintro.m16.lab-mult',
    define: ['MULT', 'ISZERO'],
    allowed: ['TRUE', 'FALSE', 'SUCC', 'PLUS'],
    cases: [
      ...nums(4).flatMap((a) => nums(4).map((b) => ({ expr: `MULT ${a} ${b}`, expect: String(a * b) }))),
      ...nums(4).map((n) => ({ expr: `ISZERO ${n}`, expect: BOOL(n === 0) })),
    ],
  },
  starter: 'MULT = λm.λn.m\nISZERO = λn.TRUE',
  pass: ['MULT = λm.λn.λf.m (n f)\nISZERO = λn.n (λx.FALSE) TRUE', 'MULT = λm.λn.m (PLUS n) 0\nISZERO = λn.n (λx.FALSE) TRUE'],
  fail: ['MULT = λm.λn.λf.λx.m f (n f x)\nISZERO = λn.n (λx.FALSE) TRUE', 'MULT = λm.λn.λf.m (n f)\nISZERO = λn.n (λx.TRUE) FALSE'],
};

export const LAB_PRED: LambdaTaskSet = {
  task: {
    id: 'csintro.m16.lab-pred',
    define: ['PRED'],
    allowed: ['TRUE', 'FALSE', 'SUCC', 'PAIR', 'FST', 'SND'],
    cases: nums(5).map((n) => ({ expr: `PRED ${n}`, expect: String(Math.max(0, n - 1)) })),
  },
  starter: 'PRED = λn.n',
  pass: [
    'STEP = λp.PAIR (SND p) (SUCC (SND p))\nPRED = λn.FST (n STEP (PAIR 0 0))',
    'PRED = λn.λf.λx.n (λg.λh.h (g f)) (λu.x) (λu.u)',
  ],
  fail: ['STEP = λp.PAIR (SND p) (SUCC (SND p))\nPRED = λn.SND (n STEP (PAIR 0 0))'],
};

// ── the module exam ──

export const EX_DOUBLE: LambdaTaskSet = {
  task: { id: 'csintro.m16.ex-double', define: ['DOUBLE'], allowed: ['SUCC', 'PLUS'], cases: nums(4).map((n) => ({ expr: `DOUBLE ${n}`, expect: String(2 * n) })) },
  starter: 'DOUBLE = λn.n',
  pass: ['DOUBLE = λn.PLUS n n', 'DOUBLE = λn.λf.λx.n f (n f x)'],
  fail: ['DOUBLE = λn.SUCC (SUCC n)'],
};

export const EX_EVEN: LambdaTaskSet = {
  task: { id: 'csintro.m16.ex-even', define: ['ISEVEN'], allowed: ['TRUE', 'FALSE', 'NOT'], cases: nums(5).map((n) => ({ expr: `ISEVEN ${n}`, expect: BOOL(n % 2 === 0) })) },
  starter: 'ISEVEN = λn.TRUE',
  pass: ['ISEVEN = λn.n NOT TRUE', 'ISEVEN = λn.n (λb.b FALSE TRUE) TRUE'],
  fail: ['ISEVEN = λn.n NOT FALSE'],
};

// ── placement ──

export const PL_IMPLIES: LambdaTaskSet = {
  task: {
    id: 'csintro.m16.pl-implies',
    define: ['IMPLIES'],
    allowed: ['TRUE', 'FALSE', 'NOT', 'IF'],
    cases: [[true, true], [true, false], [false, true], [false, false]].map(([p, q]) => ({ expr: `IMPLIES ${BOOL(p)} ${BOOL(q)}`, expect: BOOL(!p || q) })),
  },
  starter: 'IMPLIES = λp.λq.q',
  pass: ['IMPLIES = λp.λq.p q TRUE', 'IMPLIES = λp.λq.IF p q TRUE'],
  fail: ['IMPLIES = λp.λq.p TRUE q'],
};

export const M16_LAMBDA_SETS: LambdaTaskSet[] = [SQUARE, XOR, FACT, LAB_MULT, LAB_PRED, EX_DOUBLE, EX_EVEN, PL_IMPLIES];
