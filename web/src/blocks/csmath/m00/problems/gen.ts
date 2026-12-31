// Problem generators of module 0 (the problems book csmath.m00.problems and
// the exam). Each computes its reference in TypeScript and carries a SymPy
// check in Python: tests/mathcheck-gen.test.ts runs every generator on 1000
// seeds (the reference passes, the mistakes fail, the variants are equally
// hard) and tests/mathcheck-sympy.test.ts recomputes the references.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** A fraction p/q in lowest terms as text: "3/2", "-4", "0". */
function frac(p: number, q: number): string {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  const a = p / g, b = q / g;
  return b === 1 ? String(a) : `${a}/${b}`;
}
const sgn = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);

/** a^(−n): a negative exponent gives a fraction. */
export const negPower: MathGenerator = {
  id: 'csmath.m00.neg-power',
  generate(p) {
    const a = p.int(2, 5);
    const n = a === 2 ? p.int(2, 4) : p.int(1, 2);
    const v = a ** n;
    return {
      vars: { expr: `$${a}^{-${n}}$` },
      spec: {
        type: 'number',
        value: `1/${v}`,
        exact: true,
        mistakes: [{ id: 'negative', answer: `-${v}`, why: bi('Отрицательный показатель даёт дробь, а не отрицательное число.', 'A negative exponent gives a fraction, not a negative number.') }],
      },
      sympy: { params: { a, n }, ref: `1/${v}` },
      difficulty: { steps: 2, magnitude: v },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(p['a'])**(-p['n']) == sp.sympify(ref)
`,
};

/** (k^q)^(m/q) = k^m: a fractional exponent is a root raised to a power. */
export const fracPower: MathGenerator = {
  id: 'csmath.m00.frac-power',
  generate(p) {
    const [k, q] = p.one([[2, 3], [3, 3], [2, 2], [3, 2], [4, 2], [5, 2], [2, 4]] as const);
    const m = p.one([2, 3].filter((x) => x !== q));
    const base = k ** q;
    const v = k ** m;
    return {
      vars: { expr: `$${base}^{${m}/${q}}$` },
      spec: {
        type: 'number',
        value: String(v),
        exact: true,
        mistakes: [{ id: 'times', answer: frac(base * m, q), why: bi('Дробный показатель не умножает основание: сначала извлекают корень, потом возводят в степень.', 'A fractional exponent does not multiply the base: first take the root, then raise to the power.') }],
      },
      sympy: { params: { base, m, q }, ref: String(v) },
      difficulty: { steps: 2, magnitude: base },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(p['base'])**sp.Rational(p['m'], p['q']) == sp.sympify(ref)
`,
};

/** log_b(b^n) = n with b^n written out. */
export const logValue: MathGenerator = {
  id: 'csmath.m00.log-value',
  generate(p) {
    const b = p.one([2, 3, 5, 10]);
    const n = b === 2 ? p.intNot(-4, 7, [0, 1]) : p.intNot(-3, 4, [0, 1]);
    const x = n > 0 ? String(b ** n) : `\\frac{1}{${b ** -n}}`;
    return {
      vars: { expr: `$\\log_{${b}} ${x}$` },
      spec: {
        type: 'number',
        value: String(n),
        exact: true,
        mistakes: [{ id: 'sign', answer: String(-n), why: bi('Знак логарифма показывает, больше число единицы или меньше: у числа меньше 1 логарифм отрицателен.', 'The sign of the logarithm tells whether the number is above or below one: a number below 1 has a negative logarithm.') }],
      },
      sympy: { params: { b, n }, ref: String(n) },
      difficulty: { steps: 1, magnitude: Math.max(2, Math.abs(n)) },
    };
  },
  python: `
def verify(p, ref):
    b, n = p['b'], p['n']
    return sp.log(sp.Integer(b)**n, b) == sp.sympify(ref)
`,
};

/** a^x = c solved with a logarithm, to two decimals. */
export const solveExp: MathGenerator = {
  id: 'csmath.m00.solve-exp',
  generate(p) {
    for (;;) {
      const a = p.int(2, 9);
      const c = p.int(20, 200);
      const x = Math.log(c) / Math.log(a);
      if (Math.abs(x - Math.round(x)) < 1e-6) continue;
      return {
        vars: { eq: `$${a}^x = ${c}$` },
        spec: {
          type: 'number',
          value: `log(${c})/log(${a})`,
          tol: { abs: 0.01 },
          mistakes: [{ id: 'divide', answer: frac(c, a), why: bi('Показатель нельзя найти делением: возьмите логарифм обеих частей, и тогда x = log c / log a.', 'An exponent is not found by division: take the logarithm of both sides, x = log c / log a.') }],
        },
        sympy: { params: { a, c }, ref: `log(${c})/log(${a})` },
        difficulty: { steps: 2, magnitude: c / 20 },
      };
    }
  },
  python: `
def verify(p, ref):
    return abs(float(sp.sympify(ref)) - float(sp.log(p['c'])/sp.log(p['a']))) < 1e-9 and abs(float(sp.Integer(p['a'])**sp.sympify(ref)) - p['c']) < 1e-6
`,
};

/** e^(k x) = c solved with ln. */
export const solveLn: MathGenerator = {
  id: 'csmath.m00.solve-ln',
  generate(p) {
    const k = p.int(2, 5);
    const c = p.int(3, 30);
    return {
      vars: { eq: `$e^{${k}x} = ${c}$` },
      spec: {
        type: 'number',
        value: `log(${c})/${k}`,
        tol: { abs: 0.01 },
        mistakes: [{ id: 'no-k', answer: `log(${c})`, why: bi(`ln ${c} — это ${k}x, а не x: осталось разделить на ${k}.`, `ln ${c} is ${k}x, not x: it remains to divide by ${k}.`) }],
      },
      sympy: { params: { k, c }, ref: `log(${c})/${k}` },
      difficulty: { steps: 2, magnitude: c },
    };
  },
  python: `
def verify(p, ref):
    x = sp.sympify(ref)
    return sp.simplify(sp.exp(p['k']*x) - p['c']) == 0
`,
};

/** The domain of √(a x + b) as an interval. */
export const domainRoot: MathGenerator = {
  id: 'csmath.m00.domain-root',
  generate(p) {
    const a = p.intNot(-4, 4, [0]);
    const b = p.intNot(-12, 12, [0]);
    const end = frac(-b, a);
    const value = a > 0 ? `[${end}, inf)` : `(-inf, ${end}]`;
    const wrong = a > 0 ? `(-inf, ${end}]` : `[${end}, inf)`;
    return {
      vars: { f: `$f(x) = \\sqrt{${a === 1 ? '' : a === -1 ? '-' : a}x ${sgn(b)}}$` },
      spec: {
        type: 'interval',
        value,
        mistakes: [{ id: 'flip', answer: wrong, why: bi('При делении неравенства на отрицательное число знак неравенства меняется на противоположный; проверьте ответ, подставив под корень какую-нибудь точку из него.', 'Dividing an inequality by a negative number flips it; check by putting a point of your answer under the root.') }],
      },
      sympy: { params: { a, b }, ref: value },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(a), Math.abs(b)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x', real=True)
    sol = sp.solveset(p['a']*x + p['b'] >= 0, x, sp.S.Reals)
    s = ref.strip()
    lo, hi = [t.strip() for t in s[1:-1].split(',')]
    conv = lambda t: sp.oo if t == 'inf' else (-sp.oo if t == '-inf' else sp.sympify(t))
    mine = sp.Interval(conv(lo), conv(hi), s[0] == '(', s[-1] == ')')
    return mine == sol
`,
  spread: 12,
};

/** The domain of 1/(x − c) as a union of two intervals. */
export const domainFrac: MathGenerator = {
  id: 'csmath.m00.domain-frac',
  generate(p) {
    const c = p.intNot(-9, 9, [0]);
    const value = `(-inf, ${c}) U (${c}, inf)`;
    return {
      vars: { f: `$f(x) = \\dfrac{1}{x ${sgn(-c)}}$` },
      spec: {
        type: 'interval',
        value,
        mistakes: [
          { id: 'all', answer: '(-inf, inf)', why: bi('В точке, где знаменатель равен нулю, функция не определена.', 'At the point where the denominator is zero the function is undefined.') },
          { id: 'sign', answer: `(-inf, ${-c}) U (${-c}, inf)`, why: bi(`Знаменатель обращается в ноль при x = ${c}, а не при x = ${-c}.`, `The denominator vanishes at x = ${c}, not at x = ${-c}.`) },
        ],
      },
      sympy: { params: { c }, ref: value },
      difficulty: { steps: 1, magnitude: Math.abs(c) },
    };
  },
  python: `
def verify(p, ref):
    c = p['c']
    x = sp.Symbol('x', real=True)
    dom = sp.calculus.util.continuous_domain(1/(x - c), x, sp.S.Reals)
    return dom == sp.Union(sp.Interval.open(-sp.oo, c), sp.Interval.open(c, sp.oo)) and ref.replace(' ', '') == '(-inf,%d)U(%d,inf)' % (c, c)
`,
};

/** ∑_{i=m}^{n} (a i + b). */
export const sumLinear: MathGenerator = {
  id: 'csmath.m00.sum-linear',
  generate(p) {
    const m = p.int(1, 3);
    const n = m + p.int(3, 5);
    const a = p.intNot(-4, 5, [0]);
    const b = p.intNot(-5, 5, [0]);
    let s = 0;
    for (let i = m; i <= n; i++) s += a * i + b;
    const once = s - b * (n - m);
    return {
      vars: { sum: `$\\sum_{i=${m}}^{${n}} (${a === 1 ? '' : a === -1 ? '-' : a}i ${sgn(b)})$` },
      spec: {
        type: 'number',
        value: String(s),
        exact: true,
        mistakes: [{ id: 'b-once', answer: String(once), why: bi('Слагаемое без индекса входит в каждый член суммы, то есть повторяется столько раз, сколько значений принимает индекс.', 'The term without the index is part of every term of the sum, as many times as the index takes values.') }],
      },
      sympy: { params: { a, b, m, n }, ref: String(s) },
      difficulty: { steps: 3, magnitude: Math.max(5, Math.abs(a) * n) },
    };
  },
  python: `
def verify(p, ref):
    i = sp.Symbol('i')
    return sp.summation(p['a']*i + p['b'], (i, p['m'], p['n'])) == sp.sympify(ref)
`,
};

/** ∑_{k=0}^{n} c^k. */
export const sumPowers: MathGenerator = {
  id: 'csmath.m00.sum-powers',
  generate(p) {
    const c = p.int(2, 3);
    const m = p.int(1, 3);
    const n = c === 2 ? p.int(4, 6) : p.int(3, 4);
    let s = 0;
    for (let k = 0; k <= n; k++) s += m * c ** k;
    return {
      vars: { sum: `$\\sum_{k=0}^{${n}} ${m === 1 ? '' : `${m} \\cdot `}${c}^k$` },
      spec: {
        type: 'number',
        value: String(s),
        exact: true,
        mistakes: [{ id: 'no-zero', answer: String(s - m), why: bi(`Слагаемое при k = 0 тоже входит в сумму, и оно равно ${c}⁰ = 1.`, `The term at k = 0 is included too: ${c}⁰ = 1.`) }],
      },
      sympy: { params: { c, n, m }, ref: String(s) },
      difficulty: { steps: 2, magnitude: n + c },
    };
  },
  python: `
def verify(p, ref):
    k = sp.Symbol('k')
    return sp.summation(p['m'] * sp.Integer(p['c'])**k, (k, 0, p['n'])) == sp.sympify(ref)
`,
};

/** ∏_{i=m}^{n} i/(i + 1) telescopes to m/(n + 1). */
export const productTelescope: MathGenerator = {
  id: 'csmath.m00.product-telescope',
  generate(p) {
    const m = p.int(1, 4);
    const n = m + p.int(3, 6);
    const v = frac(m, n + 1);
    return {
      vars: { prod: `$\\prod_{i=${m}}^{${n}} \\dfrac{i}{i+1}$` },
      spec: {
        type: 'number',
        value: v,
        exact: true,
        mistakes: [{ id: 'from-one', answer: frac(1, n + 1), why: bi(`Произведение начинается с i = ${m}, поэтому в числителе остаётся ${m}, а не 1.`, `The product starts at i = ${m}, so ${m} remains in the numerator, not 1.`) }].filter(() => m !== 1),
      },
      sympy: { params: { m, n }, ref: v },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    i = sp.Symbol('i')
    return sp.simplify(sp.product(i/(i + 1), (i, p['m'], p['n'])) - sp.sympify(ref)) == 0
`,
};

/** Decimal to binary. */
export const toBinary: MathGenerator = {
  id: 'csmath.m00.to-binary',
  generate(p) {
    const n = p.int(33, 120);
    const b = n.toString(2);
    const rev = b.split('').reverse().join('').replace(/^0+/, '');
    return {
      vars: { n: String(n) },
      spec: {
        type: 'number',
        value: b,
        exact: true,
        binary: true,
        mistakes: rev !== b ? [{ id: 'reversed', answer: rev, why: bi('Остатки от деления на 2 читают от последнего к первому: первый остаток — самая правая цифра.', 'The remainders of division by 2 are read from last to first: the first remainder is the rightmost digit.') }] : [],
      },
      sympy: { params: { n }, ref: b },
      difficulty: { steps: 6, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return int(str(ref), 2) == p['n'] and set(str(ref)) <= {'0', '1'}
`,
  spread: 4,
};

/** Binary to decimal. */
export const fromBinary: MathGenerator = {
  id: 'csmath.m00.from-binary',
  generate(p) {
    const n = p.int(33, 120);
    const b = n.toString(2);
    const ones = b.split('').filter((c) => c === '1').length;
    return {
      vars: { b },
      spec: {
        type: 'number',
        value: String(n),
        exact: true,
        mistakes: [{ id: 'digit-sum', answer: String(ones), why: bi('Цифры складывать нельзя: каждая единица весит свою степень двойки.', 'The digits are not added up: each 1 weighs its own power of two.') }],
      },
      sympy: { params: { n, ones }, ref: String(n) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(ref) == p['n'] and bin(p['n']).count('1') == p['ones']
`,
  spread: 4,
};

/** The remainder of a (possibly negative) number on division by b. */
export const remainder: MathGenerator = {
  id: 'csmath.m00.remainder',
  generate(p) {
    for (;;) {
      const b = p.int(3, 9);
      const a = -p.int(11, 99);
      const r = ((a % b) + b) % b;
      if (r === 0) continue;
      return {
        vars: { a: `−${-a}`, b: String(b) },
        spec: {
          type: 'number',
          value: String(r),
          exact: true,
          mistakes: [{ id: 'negative', answer: String(a % b), why: bi('Остаток не бывает отрицательным: он лежит в пределах от 0 до делителя минус единица.', 'A remainder is never negative: it lies from 0 to the divisor minus one.') }],
        },
        sympy: { params: { a, b }, ref: String(r) },
        difficulty: { steps: 2, magnitude: -a },
      };
    }
  },
  python: `
def verify(p, ref):
    return sp.Mod(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** The vertex of x² + b x + c with even b. */
export const vertex: MathGenerator = {
  id: 'csmath.m00.vertex',
  generate(p) {
    const h = p.intNot(-5, 5, [0]);
    const b = -2 * h;
    const c = p.int(-9, 9);
    const k = c - h * h;
    return {
      vars: { f: `$y = x^2 ${sgn(b)}x ${sgn(c)}$`.replace('+ 0', '').replace('- 0', '') },
      spec: {
        type: 'tuple',
        value: [String(h), String(k)],
        mistakes: [{ id: 'sign', answer: `(${-h}, ${c - h * h})`, why: bi('Вершина находится при x = −b/(2a), поэтому знак коэффициента b нужно поменять на противоположный.', 'The vertex is at x = −b/(2a): the sign flips.') }],
      },
      sympy: { params: { b, c }, ref: [String(h), String(k)] },
      difficulty: { steps: 2, magnitude: Math.max(3, Math.abs(h) * 2, Math.abs(k) / 3) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    f = x**2 + p['b']*x + p['c']
    xv = sp.solve(sp.diff(f, x), x)[0]
    return xv == sp.sympify(ref[0]) and f.subs(x, xv) == sp.sympify(ref[1])
`,
};

/** The solutions of (x − r)(x − s) = 0 written expanded. */
export const quadRoots: MathGenerator = {
  id: 'csmath.m00.quad-roots',
  generate(p) {
    const r = p.intNot(-6, 6, [0]);
    const s = p.intNot(-6, 6, [0, r, -r]);
    const b = -(r + s);
    const c = r * s;
    return {
      vars: { eq: `$x^2 ${b === 0 ? '' : `${sgn(b)}x `}${sgn(c)} = 0$` },
      spec: {
        type: 'set',
        value: [String(r), String(s)],
        mistakes: [{ id: 'signs', answer: `{${-r}, ${-s}}`, why: bi('Подставьте найденные числа в уравнение: при неверных знаках левая часть не обращается в ноль.', 'Substitute your numbers into the equation: with the wrong signs the left side is not zero.') }],
      },
      sympy: { params: { b, c }, ref: [String(r), String(s)] },
      difficulty: { steps: 3, magnitude: Math.max(Math.abs(r), Math.abs(s)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    return set(sp.solve(x**2 + p['b']*x + p['c'], x)) == {sp.sympify(t) for t in ref}
`,
  spread: 6,
};

/** The slope of the line through two points with an integer slope. */
export const slope: MathGenerator = {
  id: 'csmath.m00.slope',
  generate(p) {
    const k = p.intNot(-5, 5, [0]);
    const x1 = p.int(-4, 3);
    const dx = p.int(2, 5);
    const y1 = p.int(-6, 6);
    const x2 = x1 + dx, y2 = y1 + k * dx;
    return {
      vars: { a: `(${x1}; ${y1})`, b: `(${x2}; ${y2})` },
      spec: {
        type: 'number',
        value: String(k),
        exact: true,
        mistakes: [{ id: 'flip', answer: frac(dx, k * dx), why: bi('Угловой коэффициент — изменение выхода, делённое на изменение входа, а не наоборот.', 'The slope is the change of the output divided by the change of the input, not the other way round.') }].filter(() => Math.abs(k) !== 1),
      },
      sympy: { params: { x1, y1, x2, y2 }, ref: String(k) },
      difficulty: { steps: 2, magnitude: Math.max(2, Math.abs(k)) },
    };
  },
  python: `
def verify(p, ref):
    return sp.Rational(p['y2'] - p['y1'], p['x2'] - p['x1']) == sp.sympify(ref)
`,
};

/** Degrees to radians, a multiple of 15°. */
export const degToRad: MathGenerator = {
  id: 'csmath.m00.deg-to-rad',
  generate(p) {
    const d = 15 * p.intNot(2, 22, [12]);
    const f = frac(d, 180);
    const [num, den] = f.includes('/') ? f.split('/') : [f, '1'];
    const value = `${num === '1' ? '' : `${num}*`}pi${den === '1' ? '' : `/${den}`}`;
    return {
      vars: { d: String(d) },
      spec: {
        type: 'number',
        value,
        tol: { abs: 1e-6 },
        mistakes: [{ id: 'inverse', answer: `${d}*180/pi`, why: bi('Градусы переводят в радианы умножением на π/180.', 'Degrees are converted into radians by multiplying by π/180.') }],
      },
      sympy: { params: { d }, ref: value },
      difficulty: { steps: 2, magnitude: d / 30 },
    };
  },
  python: `
def verify(p, ref):
    return sp.simplify(sp.sympify(ref) - sp.pi*p['d']/180) == 0
`,
  spread: 12,
};

/** Hexadecimal to decimal: the beyond task of the exam (positions weigh 16ᵏ). */
export const fromHex: MathGenerator = {
  id: 'csmath.m00.from-hex',
  generate(p) {
    const n = p.int(300, 3000);
    const h = n.toString(16).toUpperCase();
    return {
      vars: { h },
      spec: {
        type: 'number',
        value: String(n),
        exact: true,
        mistakes: [{ id: 'base10', answer: String(h.split('').reduce((s, c) => s * 10 + parseInt(c, 16), 0)), why: bi('Позиции шестнадцатеричной записи весят 1, 16, 256, а не 1, 10, 100.', 'The positions of hexadecimal notation weigh 1, 16, 256, not 1, 10, 100.') }].filter((m) => m.answer !== String(n)),
      },
      sympy: { params: { n }, ref: String(n) },
      difficulty: { steps: 3, magnitude: n / 300 },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(ref) == p['n']
`,
};

export const generators: MathGenerator[] = [negPower, fracPower, logValue, solveExp, solveLn, domainRoot, domainFrac, sumLinear, sumPowers, productTelescope, toBinary, fromBinary, remainder, vertex, quadRoots, slope, degToRad, fromHex];
