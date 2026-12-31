// Fixed tasks of the mathcheck showcase with answers that must pass (the
// reference and its other correct forms) and answers that must fail (wrong
// answers and near misses). The lesson uses the specs; the tests
// (tests/mathcheck-demo.test.ts) check every listed answer.

import type { MathSpec } from '../../engine/mathcheck/spec';

export interface DemoTask {
  id: string;
  spec: MathSpec;
  right: string[];
  wrong: string[];
}

/** log(x²) on the whole line without zero: 2·ln x is undefined for x < 0. */
export const LOG_TASK: DemoTask = {
  id: 'log-square',
  spec: {
    type: 'expr',
    value: 'ln(x^2)',
    vars: { x: { min: -5, max: 5, exclude: [0], near: [0] } },
    mistakes: [{ id: 'two-ln', answer: '2 ln(x)', why: { ru: 'Равенство $\\ln x^2 = 2\\ln x$ верно только при $x > 0$: при отрицательном $x$ левая часть определена, а правая нет. На всей области годится $2\\ln|x|$.', en: 'The identity $\\ln x^2 = 2\\ln x$ holds only for $x > 0$: for a negative $x$ the left side is defined and the right one is not. On the whole domain, $2\\ln|x|$ works.' } }],
  },
  right: ['2 ln|x|', '2ln(abs(x))', 'ln(x^2)', 'ln(x*x)', 'log(x²)', 'ln|x| + ln|x|'],
  wrong: ['2 ln(x)', '2 log x', 'ln(x)^2', '2 ln|x| + 0.000001', 'ln|x|'],
};

/** The double angle: sin 2x = 2 sin x cos x, which Algebrite does not prove. */
export const SIN_TASK: DemoTask = {
  id: 'sin-double',
  spec: { type: 'expr', value: 'sin(2x)', vars: { x: { min: -4, max: 4 } }, hints: [{ ru: 'Вспомните формулу синуса суммы: $\\sin(a + b) = \\sin a\\cos b + \\cos a\\sin b$, и положите $a = b = x$.', en: 'Recall the sine of a sum: $\\sin(a + b) = \\sin a\\cos b + \\cos a\\sin b$, and set $a = b = x$.' }] },
  right: ['2 sin x cos x', '2*sin(x)*cos(x)', 'sin(x)cos(x)+cos(x)sin(x)', '2sin(x)cos(x)'],
  wrong: ['2 sin x', 'sin(x)cos(x)', '2 sin x cos x + 0.001', 'sin(2)x'],
};

/** A number with tolerance and a decimal comma. */
export const NUMBER_TASK: DemoTask = {
  id: 'garden',
  spec: { type: 'number', value: '1 - 0.95^20', tol: { abs: 0.005 } },
  right: ['0,64', '0.64', '0.6415', '0,642', '1 - 0.95^20'],
  wrong: ['0,36', '0.65', '0.6', '64'],
};

/** An exact fraction: 0.333 is a near miss. */
export const EXACT_TASK: DemoTask = {
  id: 'exact-third',
  spec: { type: 'number', value: '1/3', exact: true },
  right: ['1/3', '2/6', '0.3333333333333333', '(1/2)/(3/2)'],
  wrong: ['0.333', '0,33', '1/4', '3'],
};

/** A matrix product. */
export const MATRIX_TASK: DemoTask = {
  id: 'matrix-product',
  spec: { type: 'matrix', value: [['2', '1'], ['4', '3']] },
  right: ['[[2, 1], [4, 3]]', '[2 1; 4 3]', '[[2,1],[4,3]]', '[[4/2, 1], [4, 3.0]]'],
  wrong: ['[[1, 2], [3, 4]]', '[[2, 1], [4, 3.01]]', '[[2, 1, 0], [4, 3, 0]]', '[[2, 4], [1, 3]]'],
};

/** A union of intervals. */
export const INTERVAL_TASK: DemoTask = {
  id: 'interval',
  spec: { type: 'interval', value: '(-inf, -1] ∪ (2, inf)' },
  right: ['(-inf; -1] ∪ (2; +inf)', '(-∞, -1] U (2, ∞)', '(2, inf) ∪ (-inf, -1]', '(-inf, -2] ∪ [-2, -1] ∪ (2, inf)'],
  wrong: ['(-inf, -1) ∪ (2, inf)', '(-inf, -1] ∪ [2, inf)', '(-inf, -1]', '[-1, 2)'],
};

/** A system of linear equations with the same solutions. */
export const SYSTEM_TASK: DemoTask = {
  id: 'system',
  spec: { type: 'system', value: ['x + y = 3', 'x - y = 1'], vars: ['x', 'y'] },
  right: ['x = 2; y = 1', '2x + 2y = 6; x - y = 1', 'x = y + 1; 2y + 1 = 3', 'x + y = 3, x - y = 1'],
  wrong: ['x + y = 3', 'x = 2; y = 2', 'x + y = 3; 2x + 2y = 6', 'x^2 = 4; y = 1'],
};

/** A set: order and repeats do not matter. */
export const SET_TASK: DemoTask = {
  id: 'roots',
  spec: { type: 'set', value: ['-2', '3'] },
  right: ['{-2, 3}', '{3, -2}', '{3; -2; 3}', '{-4/2, sqrt(9)}'],
  wrong: ['{2, 3}', '{-2}', '{-2, 3, 0}', '{-2, 3.001}'],
};

/** An eigenvector up to a factor. */
export const EIGEN_TASK: DemoTask = {
  id: 'eigenvector',
  spec: { type: 'eigenvector', matrix: [['2', '1'], ['1', '2']], eigenvalue: '3' },
  right: ['(1, 1)', '(2, 2)', '(-1, -1)', '(0.5; 0.5)'],
  wrong: ['(1, -1)', '(0, 0)', '(1, 0)', '(1, 1.001)'],
};

/** A topological order. */
export const TOPO_TASK: DemoTask = {
  id: 'build-order',
  spec: { type: 'topo-order', nodes: ['parse', 'check', 'lower', 'emit', 'docs'], edges: [['parse', 'check'], ['check', 'lower'], ['lower', 'emit'], ['parse', 'docs']] },
  right: ['parse, check, lower, emit, docs', 'parse, docs, check, lower, emit', 'parse → check → docs → lower → emit'],
  wrong: ['check, parse, lower, emit, docs', 'parse, check, lower, emit', 'parse, check, emit, lower, docs', 'parse, check, lower, emit, docs, docs'],
};

/** A counterexample to Euler's prime-producing polynomial. */
export const COUNTER_TASK: DemoTask = {
  id: 'euler-primes',
  spec: { type: 'counterexample', claim: 'isprime(n^2 + n + 41)', vars: ['n'], where: ['n >= 0'], int: true },
  right: ['40', 'n = 40', '41', 'n = 44'],
  wrong: ['39', 'n = 1', '-1', '40.5'],
};

/** A hand-made antiderivative task with the constant. */
export const ANTI_TASK: DemoTask = {
  id: 'antiderivative-xex',
  spec: {
    type: 'antiderivative',
    integrand: 'x*exp(x)',
    variable: 'x',
    vars: { x: { min: -3, max: 3 } },
    mistakes: [{ id: 'no-parts', answer: 'x^2/2 * exp(x)', why: { ru: 'Первообразная произведения — не произведение первообразных. Здесь нужно интегрирование по частям: $\\int x e^x\\,dx = x e^x - \\int e^x\\,dx$.', en: 'An antiderivative of a product is not the product of antiderivatives. Integration by parts is needed here: $\\int x e^x\\,dx = x e^x - \\int e^x\\,dx$.' } }],
  },
  right: ['x e^x - e^x', '(x - 1) exp(x) + C', 'x*exp(x) - exp(x) + 5', 'e^x (x-1) + c'],
  wrong: ['x e^x', 'x^2/2 * exp(x)', '(x + 1) e^x', 'x e^x - e^x + x/1000'],
};

/** An equation of a line in any form. */
export const LINE_TASK: DemoTask = {
  id: 'line',
  spec: { type: 'equation', value: 'y = 2x + 1', vars: { x: {}, y: {} } },
  right: ['y = 2x + 1', '2x - y + 1 = 0', 'y - 1 = 2x', '4x - 2y = -2'],
  wrong: ['y = 2x - 1', 'y = x + 1', 'y < 2x + 1', '2x + 1'],
};

export const DEMO_TASKS: DemoTask[] = [LOG_TASK, SIN_TASK, NUMBER_TASK, EXACT_TASK, MATRIX_TASK, INTERVAL_TASK, SYSTEM_TASK, SET_TASK, EIGEN_TASK, TOPO_TASK, COUNTER_TASK, ANTI_TASK, LINE_TASK];
