// Problem generators of module 0 (the problems book csmath.m00.problems and
// the exam). Each computes its reference in TypeScript and carries a SymPy
// check in Python: tests/mathcheck-gen.test.ts runs every generator on 1000
// seeds (the reference passes, the mistakes fail, the variants are equally
// hard) and tests/mathcheck-sympy.shared.ts recomputes the references.

import { bi, pluralRu } from '../../../../core/i18n';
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
        hints: [bi('Отрицательный показатель означает дробь: a⁻ⁿ = 1/aⁿ. Знак минус уходит в знаменатель, а не в ответ.', 'A negative exponent means a fraction: a⁻ⁿ = 1/aⁿ. The minus sign moves into the denominator, not into the answer.'), bi('Посчитайте aⁿ и запишите ответ дробью 1/aⁿ. Например, 10⁻² = 1/10² = 1/100.', 'Work out aⁿ and write the answer as the fraction 1/aⁿ. For example, 10⁻² = 1/10² = 1/100.')],
        value: `1/${v}`,
        exact: true,
        mistakes: [
          { id: 'negative', answer: `-${v}`, why: bi('Отрицательный показатель даёт дробь, а не отрицательное число.', 'A negative exponent gives a fraction, not a negative number.') },
          ...(a * n !== v ? [{ id: 'times', answer: `1/${a * n}`, why: bi(`В знаменателе должно стоять ${a}^${n}, то есть ${n} ${pluralRu(n, ['множитель', 'множителя', 'множителей'])} ${a}, а не произведение ${a}·${n}: ${a}^${n} = ${v}.`, `The denominator must be ${a}^${n}, that is ${n} factors of ${a}, not the product ${a}·${n}: ${a}^${n} = ${v}.`) }] : []),
          ...(n > 1 ? [{ id: 'one-less', answer: `1/${a ** (n - 1)}`, why: bi(`Похоже, одного множителя не хватило: ${a}^${n} — это ${n} ${pluralRu(n, ['множитель', 'множителя', 'множителей'])} ${a}, и произведение равно ${v}.`, `It looks like one factor is missing: ${a}^${n} is ${n} factors of ${a}, and the product is ${v}.`) }] : []),
        ],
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
        hints: [bi('Показатель m/q читается так: извлеките корень степени q, а результат возведите в степень m.', 'The exponent m/q reads like this: take the root of degree q, then raise the result to the power m.'), bi('Например, 8^(2/3): корень третьей степени из 8 равен 2, а 2² = 4.', 'For example, 8^(2/3): the cube root of 8 is 2, and 2² = 4.')],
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
        hints: [bi('log_b x отвечает на вопрос: в какую степень нужно возвести b, чтобы получить x. Об этом урок «Экспонента и логарифм».', 'log_b x answers the question: to what power must b be raised to give x. The lesson “Exponential and logarithm” is about this.'), bi('Запишите x как степень b. Например, 1/25 = 5⁻², поэтому log₅ (1/25) = −2.', 'Write x as a power of b. For example, 1/25 = 5⁻², so log₅ (1/25) = −2.')],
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
          hints: [bi('Неизвестное стоит в показателе, поэтому возьмите логарифм обеих частей: x · log a = log c.', 'The unknown is in the exponent, so take the logarithm of both sides: x · log a = log c.'), bi('Значит, x = log c / log a; посчитайте это на калькуляторе или в Python (math.log) и округлите до сотых.', 'So x = log c / log a; compute it on a calculator or in Python (math.log) and round to hundredths.')],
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
        hints: [bi('Натуральный логарифм ln отменяет eˣ: ln(e^(kx)) = kx.', 'The natural logarithm ln undoes eˣ: ln(e^(kx)) = kx.'), bi('Из kx = ln c получается x = ln c / k. Ответ можно записать формулой, например log(5)/2.', 'From kx = ln c you get x = ln c / k. The answer may be written as a formula, for example log(5)/2.')],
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
        hints: [bi('Квадратный корень определён только для неотрицательных чисел, поэтому нужно a·x + b ≥ 0.', 'The square root is defined only for non-negative numbers, so a·x + b ≥ 0 is needed.'), bi('Решите неравенство и запишите ответ промежутком, например [3; inf). При делении на отрицательное число знак неравенства меняется.', 'Solve the inequality and write the answer as an interval, for example [3; inf). Dividing by a negative number flips the inequality.')],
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
        hints: [bi('На ноль делить нельзя, поэтому из области определения выпадает одно число: то, при котором x − c = 0.', 'Division by zero is impossible, so one number drops out of the domain: the one at which x − c = 0.'), bi('Ответ записывают объединением двух промежутков, например (-inf; 2) U (2; inf).', 'The answer is written as a union of two intervals, for example (-inf; 2) U (2; inf).')],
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
        hints: [bi('Знак Σ означает сумму: подставьте i по очереди от нижней границы до верхней и сложите результаты, как цикл for в Python.', 'The Σ sign means a sum: substitute i in turn from the lower bound to the upper one and add the results, like a for loop in Python.'), bi('Слагаемые растут на одно и то же число, поэтому сумма равна (первое + последнее) · количество / 2.', 'The terms grow by the same amount, so the sum equals (first + last) · count / 2.')],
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
        hints: m === 1
          ? [bi(`Выпишите слагаемые: ${c}⁰ = 1, ${c}¹, ${c}², … до ${c}^${n}, и сложите их. Помните, что ${c}⁰ = 1.`, `Write out the terms: ${c}⁰ = 1, ${c}¹, ${c}², … up to ${c}^${n}, and add them. Remember that ${c}⁰ = 1.`), bi('Для такой суммы есть формула (cⁿ⁺¹ − 1)/(c − 1); при c = 2 это 2ⁿ⁺¹ − 1.', 'Such a sum has the formula (cⁿ⁺¹ − 1)/(c − 1); for c = 2 it is 2ⁿ⁺¹ − 1.')]
          : [bi(`Выпишите слагаемые: ${m}·${c}⁰ = ${m}, ${m}·${c}¹ = ${m * c}, ${m}·${c}², … до ${m}·${c}^${n}, и сложите их. Первое слагаемое равно ${m}, потому что ${c}⁰ = 1.`, `Write out the terms: ${m}·${c}⁰ = ${m}, ${m}·${c}¹ = ${m * c}, ${m}·${c}², … up to ${m}·${c}^${n}, and add them. The first term is ${m}, because ${c}⁰ = 1.`), bi(`Множитель ${m} можно вынести за знак суммы: получится ${m} · (1 + ${c} + ${c}² + … + ${c}^${n}).`, `The factor ${m} can be taken out of the sum: ${m} · (1 + ${c} + ${c}² + … + ${c}^${n}).`)],
        value: String(s),
        exact: true,
        mistakes: [{ id: 'no-zero', answer: String(s - m), why: m === 1
          ? bi(`Слагаемое при k = 0 тоже входит в сумму, и оно равно ${c}⁰ = 1.`, `The term at k = 0 is included too: ${c}⁰ = 1.`)
          : bi(`Слагаемое при k = 0 тоже входит в сумму, и оно равно ${m}·${c}⁰ = ${m}.`, `The term at k = 0 is included too: ${m}·${c}⁰ = ${m}.`) },
          ...(m > 1 ? [{ id: 'no-factor', answer: String(s / m), why: bi(`Это сумма без множителя ${m}: каждое слагаемое нужно ещё умножить на ${m}, то есть весь ответ умножить на ${m}.`, `That is the sum without the factor ${m}: every term must also be multiplied by ${m}, so the whole answer is multiplied by ${m}.`) }] : [])],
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
        hints: [bi('Знак ∏ означает произведение. Выпишите первые множители: в каждом знаменатель совпадает с числителем следующего.', 'The ∏ sign means a product. Write out the first factors: in each, the denominator equals the numerator of the next one.'), bi('Почти всё сокращается, и остаётся первый числитель, делённый на последний знаменатель.', 'Almost everything cancels, leaving the first numerator divided by the last denominator.')],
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
        hints: [bi('Делите число на 2 и записывайте остатки; читайте остатки снизу вверх.', 'Divide the number by 2 and write down the remainders; read the remainders from the bottom up.'), bi('Проверка: сложите степени двойки на местах единиц, например 1101 = 8 + 4 + 1 = 13.', 'Check: add the powers of two in the places of the ones, for example 1101 = 8 + 4 + 1 = 13.')],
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
        hints: [bi('Каждая позиция справа налево весит 1, 2, 4, 8, 16 и так далее.', 'Each position from right to left weighs 1, 2, 4, 8, 16 and so on.'), bi('Сложите веса позиций, где стоит единица: 1011 = 8 + 2 + 1 = 11.', 'Add the weights of the positions holding a one: 1011 = 8 + 2 + 1 = 11.')],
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

/** A number with a typographic minus. */
const neg = (x: number) => String(x).replace('-', '−');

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
          hints: [bi('Остаток r выбирают так, чтобы a = b·q + r и 0 ≤ r < b, даже когда a отрицательно.', 'The remainder r is chosen so that a = b·q + r and 0 ≤ r < b, even when a is negative.'), bi('Для отрицательного a возьмите q на единицу меньше, чем при обычном делении, например −17 = 5·(−4) + 3.', 'For a negative a take q one less than in ordinary division, for example −17 = 5·(−4) + 3.')],
          value: String(r),
          exact: true,
          mistakes: [
            { id: 'negative', answer: String(a % b), why: bi('Остаток не бывает отрицательным: он лежит в пределах от 0 до делителя минус единица.', 'A remainder is never negative: it lies from 0 to the divisor minus one.') },
            // The usual slip: the remainder of the positive number, as if the minus were not there.
            ...((-a) % b !== r ? [{ id: 'abs', answer: String((-a) % b), why: bi(`Это остаток от деления ${-a} на ${b}, а для −${-a} он не подходит: ${b}·(${neg(Math.trunc(a / b))}) + ${(-a) % b} = ${neg(b * Math.trunc(a / b) + ((-a) % b))}, а не −${-a}. Возьмите частное на единицу меньше, ${neg(Math.trunc(a / b) - 1)}, и остаток станет неотрицательным.`, `That is the remainder of ${-a} divided by ${b}, and it does not fit −${-a}: ${b}·(${neg(Math.trunc(a / b))}) + ${(-a) % b} = ${neg(b * Math.trunc(a / b) + ((-a) % b))}, not −${-a}. Take the quotient one less, ${neg(Math.trunc(a / b) - 1)}, and the remainder becomes non-negative.`) }] : []),
          ],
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
        hints: [bi('Вершина параболы x² + b·x + c стоит при x = −b/2.', 'The vertex of the parabola x² + b·x + c is at x = −b/2.'), bi('Подставьте это x в формулу, чтобы найти вторую координату, и запишите ответ парой (x, y).', 'Substitute this x into the formula to find the second coordinate, and write the answer as a pair (x, y).')],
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
        hints: [bi('Попробуйте разложить левую часть на множители (x − r)(x − s): r + s равно минус коэффициенту при x, а r·s равно свободному члену.', 'Try to factor the left side as (x − r)(x − s): r + s equals minus the coefficient of x, and r·s equals the constant term.'), bi('Произведение равно нулю, когда равен нулю один из множителей, поэтому корни — r и s.', 'A product is zero when one of its factors is zero, so the roots are r and s.')],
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
        hints: [bi('Наклон прямой — это изменение y, делённое на изменение x: (y₂ − y₁)/(x₂ − x₁).', 'The slope of a line is the change in y divided by the change in x: (y₂ − y₁)/(x₂ − x₁).'), bi('Следите за порядком: вычитайте координаты одной и той же точки и сверху, и снизу.', 'Watch the order: subtract the coordinates of the same point both on top and at the bottom.')],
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
        hints: [bi('Полный оборот — это 360° или 2π радиан, поэтому 180° = π.', 'A full turn is 360° or 2π radians, so 180° = π.'), bi('Умножьте градусы на π/180 и сократите дробь; ответ можно записать как pi/4.', 'Multiply the degrees by π/180 and reduce the fraction; the answer may be written as pi/4.')],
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
        hints: [bi('В шестнадцатеричной записи позиции справа налево весят 1, 16, 256, а цифры A–F означают 10–15.', 'In hexadecimal the positions from right to left weigh 1, 16, 256, and the digits A–F mean 10–15.'), bi('Умножьте каждую цифру на вес её позиции и сложите: 2F = 2·16 + 15 = 47.', 'Multiply each digit by the weight of its position and add: 2F = 2·16 + 15 = 47.')],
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
