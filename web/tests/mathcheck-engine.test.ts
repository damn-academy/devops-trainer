// The mathcheck engine: the parser of plain text and of MathLive LaTeX, the
// evaluation with real domains, equivalence by points (including the case
// where Algebrite is wrong), form rules, and every answer type with correct
// alternative forms, wrong answers and near misses.

import { describe, expect, it } from 'vitest';
import { checkAnswer, readNumber } from '../src/engine/mathcheck/check';
import { parse, toTex, toText } from '../src/engine/mathcheck/expr';
import { derivative, evaluate } from '../src/engine/mathcheck/evaluate';
import { equivalent } from '../src/engine/mathcheck/equiv';
import { loadAlgebrite } from '../src/engine/mathcheck/form';
import { latexToText } from '../src/engine/mathcheck/latex';
import { splitMath } from '../src/engine/mathcheck/tex';
import type { MathSpec } from '../src/engine/mathcheck/spec';

const ev = (s: string, env: Record<string, number> = {}, vars?: string[]) => evaluate(parse(s, { vars }), env);

describe('parser', () => {
  it('reads implicit multiplication and functions without brackets', () => {
    expect(ev('2x sin(x) + x^2 cos x', { x: 1.3 })).toBeCloseTo(2 * 1.3 * Math.sin(1.3) + 1.69 * Math.cos(1.3), 12);
    expect(ev('2xy', { x: 2, y: 3 }, ['x', 'y'])).toBe(12);
    expect(ev('sin^2 x + cos^2 x', { x: 0.7 })).toBeCloseTo(1, 12);
    expect(ev('xsinx', { x: 2 }, ['x'])).toBeCloseTo(2 * Math.sin(2), 12);
  });
  it('reads the decimal comma, Unicode signs and superscripts', () => {
    expect(ev('2,5 · 2')).toBe(5);
    expect(ev('x² − 1', { x: 3 })).toBe(8);
    expect(ev('√4 + π')).toBeCloseTo(2 + Math.PI, 12);
    expect(ev('binom(5, 2)')).toBe(10);
    expect(ev('gcd(12,18)')).toBe(6);
  });
  it('reads powers right-associatively and unary minus below power', () => {
    expect(ev('2^3^2')).toBe(512);
    expect(ev('-2^2')).toBe(-4);
    expect(ev('x^-1', { x: 4 })).toBe(0.25);
  });
  it('reads logarithms with bases and absolute value bars', () => {
    expect(ev('log_2(8)')).toBeCloseTo(3, 12);
    expect(ev('log_{10} 1000')).toBeCloseTo(3, 12);
    expect(ev('lg 100')).toBeCloseTo(2, 12);
    expect(ev('|x - 3|', { x: 1 })).toBe(2);
    expect(ev('5!')).toBe(120);
  });
  it('rejects names the task does not declare and broken notation', () => {
    expect(() => parse('x + q', { vars: ['x'] })).toThrow(/unknown name/);
    expect(() => parse('(x + 1', { vars: ['x'] })).toThrow();
    expect(() => parse('2 3')).toThrow();
    expect(() => parse('')).toThrow();
  });
  it('prints LaTeX and SymPy text', () => {
    expect(toTex(parse('x^2/(x+1)'))).toBe('\\frac{x^{2}}{x + 1}');
    expect(toText(parse('ln(x) + lg(x)'), 'sympy')).toBe('log(x) + log(x, 10)');
    expect(toText(parse('2x'), 'algebrite')).toBe('2*x');
  });
});

describe('LaTeX from MathLive', () => {
  const cases: [string, string, Record<string, number>][] = [
    ['\\frac{2x}{x+1}', '2x/(x+1)', { x: 1.7 }],
    ['\\sqrt{x}+\\sqrt[3]{x}', 'sqrt(x) + cbrt(x)', { x: 2.2 }],
    ['x^{2}\\cdot\\sin\\left(x\\right)', 'x^2 sin(x)', { x: 0.9 }],
    ['\\ln\\left|x\\right|', 'ln(abs(x))', { x: -2 }],
    ['\\log_{2}\\left(x\\right)', 'log_2(x)', { x: 5 }],
    ['e^{-x}', 'exp(-x)', { x: 0.3 }],
    ['3{,}5x', '3.5x', { x: 2 }],
    ['\\binom{n}{2}', 'n(n-1)/2', { n: 7 }],
    ['\\arcsin(x)', 'asin(x)', { x: 0.4 }],
  ];
  it.each(cases)('%s', (tex, plain, env) => {
    const vars = Object.keys(env);
    expect(evaluate(parse(latexToText(tex), { vars }), env)).toBeCloseTo(evaluate(parse(plain, { vars }), env), 12);
  });
  it('turns a matrix into rows and a set into braces', () => {
    expect(latexToText('\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}')).toBe('[[1, 2], [3, 4]]');
    expect(latexToText('\\lbrace1,2\\rbrace')).toBe('{1,2}');
    expect(latexToText('\\left(-\\infty,2\\right]\\cup\\left(3,\\infty\\right)').replace(/\s/g, '')).toBe('(-inf,2]∪(3,inf)');
  });
});

describe('evaluation with real domains', () => {
  it('gives NaN outside the domain and real odd roots', () => {
    expect(ev('ln(-1)')).toBeNaN();
    expect(ev('sqrt(-4)')).toBeNaN();
    expect(ev('1/0')).toBeNaN();
    expect(ev('(-8)^(1/3)')).toBeCloseTo(-2, 12);
    expect(ev('(-8)^(2/3)')).toBeCloseTo(4, 12);
  });
  it('differentiates symbolically', () => {
    const d = derivative(parse('x^2 sin(3x)'), 'x');
    const x = 0.8;
    expect(evaluate(d, { x })).toBeCloseTo(2 * x * Math.sin(3 * x) + 3 * x * x * Math.cos(3 * x), 12);
    expect(evaluate(derivative(parse('ln|x|'), 'x'), { x: -2 })).toBeCloseTo(-0.5, 12);
  });
});

describe('equivalence by points', () => {
  it('Algebrite takes log(x^2) = 2 log(x) for an identity, which is false for x < 0', async () => {
    const A = await loadAlgebrite();
    expect(A.run('simplify(log(x^2) - 2*log(x))')).toBe('0');
    // …and does not prove the double angle formula.
    expect(A.run('simplify(sin(2*x) - 2*sin(x)*cos(x))')).not.toBe('0');
  });
  it('the check by points rejects 2·ln x for ln(x²) on a domain with negative x', () => {
    const r = equivalent(parse('2 ln(x)'), parse('ln(x^2)'), ['x'], { x: { min: -5, max: 5, exclude: [0] } });
    expect('equal' in r && r.equal).toBe(false);
    if ('point' in r) expect(r.point.at.x).toBeLessThan(0);
  });
  it('accepts 2·ln x for ln(x²) when the domain is x > 0', () => {
    const r = equivalent(parse('2 ln(x)'), parse('ln(x^2)'), ['x'], { x: { min: 0.01, max: 5 } });
    expect(r).toMatchObject({ equal: true });
  });
  it('proves sin 2x = 2 sin x cos x, which Algebrite does not', () => {
    expect(equivalent(parse('2 sin x cos x'), parse('sin(2x)'), ['x'], { x: {} })).toMatchObject({ equal: true });
  });
  it('catches a difference only near a special point', () => {
    // x/x equals 1 except at 0, where both are excluded; 1 + 1e-4/x differs everywhere but most near 0.
    const r = equivalent(parse('1 + 0.0000001/x'), parse('x/x'), ['x'], { x: { exclude: [0], near: [0] } });
    expect('equal' in r && r.equal).toBe(false);
  });
  it('is fast: one expression check under 50 ms', async () => {
    const spec: MathSpec = { type: 'expr', value: 'x^2 cos(x) + 2x sin(x) - ln(x^2 + 1)/(x - 3)', vars: { x: { exclude: [3], near: [3] } } };
    await checkAnswer(spec, 'x^2 cos x + 2 x sin x - ln(x^2+1)/(x-3)');
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) await checkAnswer(spec, 'x^2 cos x + 2 x sin x - ln(x^2+1)/(x-3)');
    expect((performance.now() - t0) / 20).toBeLessThan(50);
  });
});

// Every answer type: right alternative forms pass; wrong answers and near misses fail.
const TYPES: { name: string; spec: MathSpec; right: string[]; wrong: string[] }[] = [
  { name: 'number, exact fraction', spec: { type: 'number', value: '3/4' }, right: ['3/4', '0.75', '0,75', '6/8', '1 - 1/4'], wrong: ['0.7', '4/3', '0.7500001', '3/5'] },
  { name: 'number, relative tolerance', spec: { type: 'number', value: '5.68e10', tol: { rel: 0.01 } }, right: ['5.68e10', '56800000000', '5.7*10^10', '62^6'], wrong: ['5.5e10', '5.68e9', '6e10'] },
  { name: 'number, significant digits', spec: { type: 'number', value: 'pi', tol: { sig: 3 } }, right: ['3.14', '3,14159', '3.1416'], wrong: ['3.15', '3.1', '3.13'] },
  { name: 'number, percent', spec: { type: 'number', value: '0.25', percent: true }, right: ['25%', '0.25', '1/4'], wrong: ['25', '2.5%', '0.26'] },
  { name: 'number, unit percent', spec: { type: 'number', value: '25', unit: 'percent' }, right: ['25', '25%', '0.25*100'], wrong: ['0.25', '24', '26%'] },
  { name: 'number, infinity', spec: { type: 'number', value: 'inf' }, right: ['inf', '∞', 'infinity', '+inf'], wrong: ['-inf', '1000000', '0'] },
  { name: 'expression', spec: { type: 'expr', value: '(x+1)^2', vars: { x: {} } }, right: ['x^2 + 2x + 1', '(1+x)(x+1)', 'x*x + 2*x + 1', '(x+1)**2'], wrong: ['x^2 + 1', 'x^2 + 2x', '(x+1)^2 + 0.00001', '(x-1)^2'] },
  { name: 'expression in n ∈ ℕ', spec: { type: 'expr', value: 'n(n+1)/2', vars: { n: { min: 0, max: 30, int: true } } }, right: ['binom(n+1, 2)', '(n^2+n)/2', 'n^2/2 + n/2'], wrong: ['n^2/2', 'n(n-1)/2', 'binom(n, 2)'] },
  { name: 'expression, expanded form', spec: { type: 'expr', value: '(x+1)^2', vars: { x: {} }, form: { expanded: true } }, right: ['x^2 + 2x + 1', '1 + 2x + x^2'], wrong: ['(x+1)^2', '(x+1)(x+1)', 'x(x+2) + 1'] },
  { name: 'expression, factored form', spec: { type: 'expr', value: 'x^2 - 5x + 6', vars: { x: {} }, form: { factored: true } }, right: ['(x-2)(x-3)', '(3-x)(2-x)', '(x - 3)*(x - 2)'], wrong: ['x^2 - 5x + 6', '(x-2)(x-3) + 0', 'x(x-5) + 6', '(x-2)(x+3)'] },
  { name: 'expression, no negative powers', spec: { type: 'expr', value: 'x^(-2)', vars: { x: { exclude: [0] } }, form: { noNegativePowers: true } }, right: ['1/x^2', '1/(x*x)', 'x^2/x^4'], wrong: ['x^(-2)', 'x^-2', '1/x^(-2)', 'x^(-1)/x'] },
  { name: 'equation', spec: { type: 'equation', value: 'x^2 + y^2 = 1', vars: { x: {}, y: {} } }, right: ['x^2 + y^2 = 1', 'y^2 = 1 - x^2', '2x^2 + 2y^2 - 2 = 0'], wrong: ['x^2 + y^2 = 2', 'x + y = 1', 'x^2 - y^2 = 1'] },
  { name: 'inequality', spec: { type: 'equation', value: 'y > 2x', vars: { x: {}, y: {} } }, right: ['y > 2x', '2x < y', 'y - 2x > 0'], wrong: ['y < 2x', 'y > x', 'y = 2x'] },
  { name: 'set with expressions', spec: { type: 'set', value: ['x', '-x'], vars: { x: {} } }, right: ['{-x, x}', '{x; -x}', '{sqrt(x^2) * x / abs(x), -x}'], wrong: ['{x}', '{x, 2x}', '{x, -x, 0}'] },
  { name: 'vector', spec: { type: 'vector', value: ['1', '-2', '1/2'] }, right: ['(1, -2, 1/2)', '(1; -2; 0,5)', '[1, -2, 0.5]'], wrong: ['(1, 2, 1/2)', '(-2, 1, 1/2)', '(1, -2)', '(1, -2, 0.51)'] },
  { name: 'sequence', spec: { type: 'sequence', value: ['1', '1', '2', '3', '5'] }, right: ['1, 1, 2, 3, 5', '1; 1; 2; 3; 5'], wrong: ['1, 2, 3, 5, 8', '1, 1, 2, 3', '0, 1, 1, 2, 3'] },
  { name: 'kernel basis', spec: { type: 'kernel-basis', matrix: [['1', '2', '3'], ['2', '4', '6']] }, right: ['(-2, 1, 0), (-3, 0, 1)', '{(2, -1, 0), (1, 1, -1)}', '[[-2,1,0],[-5,1,1]]'], wrong: ['(-2, 1, 0)', '(-2, 1, 0), (-4, 2, 0)', '(-2, 1, 0), (1, 1, 1)', '(0, 0, 0), (-2, 1, 0)'] },
  { name: 'kernel basis of a nonsingular matrix', spec: { type: 'kernel-basis', matrix: [['1', '0'], ['0', '1']] }, right: ['{}', '∅'], wrong: ['(0, 0)', '(1, 0)'] },
];

describe.each(TYPES.map((x) => [x.name, x] as const))('%s', (_n, c) => {
  it.each(c.right)('accepts %s', async (a) => {
    const r = await checkAnswer(c.spec, a);
    expect(r, JSON.stringify(r)).toMatchObject({ pass: true });
  });
  it.each(c.wrong)('rejects %s', async (a) => {
    const r = await checkAnswer(c.spec, a);
    expect(r.pass, a).toBe(false);
    expect(r.taskError).toBeUndefined();
  });
});

describe('messages', () => {
  it('names the point where the values differ, in the page notation', async () => {
    const r = await checkAnswer({ type: 'expr', value: 'x^2', vars: { x: {} } }, 'x^2 + x');
    expect(r.point).toBeDefined();
    expect(r.why?.ru).toMatch(/^При x = 1 ваш ответ равен 2, а верный 1\.$/);
    expect(r.why?.en).toMatch(/^At x = 1 your answer equals 2, and the right one 1\.$/);
  });
  it('explains a typing error instead of calling the answer wrong', async () => {
    const r = await checkAnswer({ type: 'expr', value: 'x', vars: { x: {} } }, '(x + 1');
    expect(r.syntax).toBe(true);
    const u = await checkAnswer({ type: 'expr', value: 'x', vars: { x: {} } }, 'x + q');
    expect(u.why?.ru).toContain('«q»');
  });
  it('tells a form rule from a wrong answer', async () => {
    const r = await checkAnswer({ type: 'expr', value: 'x^2-1', vars: { x: {} }, form: { factored: true } }, 'x^2 - 1');
    expect(r.form).toBe('factored');
  });
  it('reports a broken task as a task error, never as the learner’s fault', async () => {
    const r = await checkAnswer({ type: 'expr', value: 'ln(x)', vars: { x: { min: -5, max: -1 } } }, 'ln(x)');
    expect(r.taskError).toBeDefined();
  });
  it('reads numbers with a decimal comma', () => {
    expect(readNumber('0,64')).toBe(0.64);
  });
});

describe('formulas in text', () => {
  it('splits inline and display formulas and keeps escaped dollars', () => {
    expect(splitMath('a $x^2$ b $$y$$ c \\$5')).toEqual([{ text: 'a ' }, { tex: 'x^2', display: false }, { text: ' b ' }, { tex: 'y', display: true }, { text: ' c $5' }]);
  });
});
