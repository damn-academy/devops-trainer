// Problem generators of module 13: the problems book (csmath.m13.problems),
// the lesson tasks that ask for another variant, and the exam. Each picks
// parameters from a seed, computes the reference in TypeScript and carries a
// SymPy check: tests/mathcheck-gen.test.ts runs every generator on 1000 seeds
// (the reference passes, the mistakes fail, the variants are equally hard)
// and tests/mathcheck-sympy.test.ts recomputes the references.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** A fraction p/q in lowest terms as text. */
export function frac(p: number, q: number): string {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  const a = p / g, b = q / g;
  return b === 1 ? String(a) : `${a}/${b}`;
}
/** A fraction in LaTeX. */
const tfrac = (p: number, q: number) => {
  const f = frac(p, q);
  if (!f.includes('/')) return f;
  const [a, b] = f.split('/');
  return a.startsWith('-') ? `-\\frac{${a.slice(1)}}{${b}}` : `\\frac{${a}}{${b}}`;
};
const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
/** A vector in LaTeX: (2,\ -1,\ 3). */
const tv = (v: number[]) => `(${v.join(',\\ ')})`;
/** A vector as an answer: (2, -1, 3). */
const av = (v: (number | string)[]) => `(${v.join(', ')})`;
/** A random nonzero integer in −m…m. */
const nz = (p: Pick, m: number) => p.intNot(-m, m, [0]);
const vecOf = (p: Pick, n: number, m: number) => Array.from({ length: n }, () => p.int(-m, m));
/** Integer vectors with an integer length, by their length. */
const PYTH3: [number[], number][] = [[[1, 2, 2], 3], [[2, 3, 6], 7], [[1, 4, 8], 9], [[4, 4, 7], 9], [[2, 6, 9], 11], [[6, 6, 7], 11], [[2, 2, 1], 3], [[3, 4, 12], 13]];
const PYTH4: [number[], number][] = [[[1, 1, 1, 1], 2], [[1, 2, 2, 4], 5], [[1, 1, 3, 5], 6], [[2, 2, 4, 5], 7], [[1, 2, 4, 2], 5], [[2, 4, 5, 6], 9]];
/** A random reordering and sign change of a vector (keeps its length). */
function shuffleSigns(p: Pick, v: number[]): number[] {
  const a = [...v];
  for (let i = a.length - 1; i > 0; i--) {
    const j = p.int(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.map((x) => x * p.sign());
}
const PY_VEC = `
def V(s):
    return sp.Matrix([sp.sympify(x) for x in s])
`;

// ── lesson 13.1: linear combinations ──

/** a·u + b·v in R³. */
export const combo3: MathGenerator = {
  id: 'csmath.m13.combo3',
  generate(p) {
    const u = vecOf(p, 3, 4), v = vecOf(p, 3, 4);
    const a = nz(p, 3), b = nz(p, 3);
    const w = u.map((x, i) => a * x + b * v[i]);
    const plain = u.map((x, i) => x + v[i]);
    return {
      vars: { expr: `$${a}u ${b < 0 ? '-' : '+'} ${Math.abs(b)}v$`, u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$` },
      spec: {
        type: 'vector',
        value: w.map(String),
        mistakes: plain.join() === w.join() ? [] : [{ id: 'no-coef', answer: av(plain), why: bi('Это u + v: коэффициенты потерялись. Каждую координату u умножьте на a, каждую координату v — на b, и только потом сложите.', 'This is u + v: the coefficients were lost. Multiply every coordinate of u by a and every coordinate of v by b, and only then add.') }],
      },
      sympy: { params: { u, v, a, b }, ref: w.map(String) },
      difficulty: { steps: 3, magnitude: Math.max(4, ...w.map(Math.abs)) },
    };
  },
  python: `${PY_VEC}
def verify(p, ref):
    return V(ref) == p['a'] * sp.Matrix(p['u']) + p['b'] * sp.Matrix(p['v'])
`,
};

// ── lesson 13.2: span, coordinates, dependence ──

/** Coefficients a, b with a·u + b·v = w in R². */
export const coords2: MathGenerator = {
  id: 'csmath.m13.coords2',
  generate(p) {
    let u: number[], v: number[];
    do {
      u = [p.int(-3, 3), p.int(-3, 3)];
      v = [p.int(-3, 3), p.int(-3, 3)];
    } while (u[0] * v[1] - u[1] * v[0] === 0);
    const a = nz(p, 4), b = nz(p, 4);
    const w = [a * u[0] + b * v[0], a * u[1] + b * v[1]];
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$`, w: `$w = ${tv(w)}$` },
      spec: { type: 'tuple', value: [String(a), String(b)], mistakes: a === b ? [] : [{ id: 'swap', answer: av([b, a]), why: bi('Коэффициенты переставлены: первым идёт множитель при u.', 'The coefficients are swapped: the factor of u comes first.') }] },
      sympy: { params: { u, v, w }, ref: [String(a), String(b)] },
      difficulty: { steps: 2, magnitude: Math.max(4, ...w.map(Math.abs)) / 2 },
    };
  },
  python: `
def verify(p, ref):
    a, b = [sp.sympify(x) for x in ref]
    return list(a * sp.Matrix(p['u']) + b * sp.Matrix(p['v'])) == list(sp.Matrix(p['w']))
`,
};

/** k for which v = (c, k) lies on the line of u = (a, b). */
export const parallelK: MathGenerator = {
  id: 'csmath.m13.parallel-k',
  generate(p) {
    const a = nz(p, 4), b = nz(p, 5);
    const t = p.intNot(-3, 3, [0, 1]);
    const c = a * t, k = b * t;
    return {
      vars: { u: `$u = ${tv([a, b])}$`, v: `$v = (${c},\\ k)$` },
      spec: { type: 'number', value: String(k), exact: true, mistakes: c === k ? [] : [{ id: 'same', answer: String(-k), why: bi('Знак потерян: v = t·u, а t = c/a, и вторая координата v равна t·b.', 'A sign was lost: v = t·u with t = c/a, and the second coordinate of v is t·b.') }] },
      sympy: { params: { a, b, c }, ref: String(k) },
      difficulty: { steps: 2, magnitude: Math.max(3, Math.abs(k)) },
    };
  },
  python: `
def verify(p, ref):
    k = sp.sympify(ref)
    return sp.Integer(p['a']) * k - sp.Integer(p['b']) * p['c'] == 0
`,
};

/** The dimension of the span of three vectors in R³ (answer 1, 2 or 3). */
export const dimSpan: MathGenerator = {
  id: 'csmath.m13.dim-span',
  generate(p) {
    const kind = p.one([1, 2, 2, 3, 3] as const);
    let u: number[], v: number[], w: number[];
    for (;;) {
      u = vecOf(p, 3, 3);
      if (kind === 1) {
        const s = p.intNot(-2, 2, [0]), t = p.intNot(-2, 2, [0]);
        v = u.map((x) => s * x);
        w = u.map((x) => t * x);
      } else {
        v = vecOf(p, 3, 3);
        const s = nz(p, 2), t = nz(p, 2);
        w = kind === 2 ? u.map((x, i) => s * x + t * v[i]) : vecOf(p, 3, 3);
      }
      const det = u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const uz = u.every((x) => x === 0);
      if (uz) continue;
      if (kind === 3 && det !== 0) break;
      if (kind === 2 && det === 0 && cross.some((x) => x !== 0)) break;
      if (kind === 1) break;
    }
    return {
      vars: { u: `$${tv(u)}$`, v: `$${tv(v)}$`, w: `$${tv(w)}$` },
      spec: { type: 'number', value: String(kind), exact: true, mistakes: kind === 3 ? [] : [{ id: 'count', answer: '3', why: bi('Векторов три, но размерность оболочки — это число независимых среди них. Проверьте, не выражается ли один вектор через другие.', 'There are three vectors, but the dimension of the span is the number of independent ones among them. Check whether one vector is a combination of the others.') }] },
      sympy: { params: { u, v, w }, ref: String(kind) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.Matrix([p['u'], p['v'], p['w']]).rank() == int(ref)
`,
};

/** Coordinates of w in the basis (1, 0, 0), (1, 1, 0), (1, 1, 1). */
export const coords3: MathGenerator = {
  id: 'csmath.m13.coords3',
  generate(p) {
    const a = nz(p, 4), b = nz(p, 4), c = nz(p, 4);
    const w = [a + b + c, b + c, c];
    return {
      vars: { w: `$w = ${tv(w)}$` },
      spec: { type: 'tuple', value: [String(a), String(b), String(c)], mistakes: [{ id: 'same', answer: av(w), why: bi('Это координаты w в обычном базисе. В новом базисе нужны числа a, b, c с a·(1, 0, 0) + b·(1, 1, 0) + c·(1, 1, 1) = w; начните с последней координаты.', 'These are the coordinates of w in the ordinary basis. In the new basis you need numbers a, b, c with a·(1, 0, 0) + b·(1, 1, 0) + c·(1, 1, 1) = w; start with the last coordinate.') }] },
      sympy: { params: { w }, ref: [String(a), String(b), String(c)] },
      difficulty: { steps: 3, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    a, b, c = [sp.sympify(x) for x in ref]
    return list(a * sp.Matrix([1, 0, 0]) + b * sp.Matrix([1, 1, 0]) + c * sp.Matrix([1, 1, 1])) == list(sp.Matrix(p['w']))
`,
};

/** Coefficients a, b with a·u + b·v = w in R³, where w is known to be in the span. */
export const inSpan3: MathGenerator = {
  id: 'csmath.m13.in-span3',
  generate(p) {
    let u: number[], v: number[];
    do {
      u = vecOf(p, 3, 3);
      v = vecOf(p, 3, 3);
    } while ([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].every((x) => x === 0));
    const a = nz(p, 3), b = nz(p, 3);
    const w = u.map((x, i) => a * x + b * v[i]);
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$`, w: `$w = ${tv(w)}$` },
      spec: { type: 'tuple', value: [String(a), String(b)], mistakes: a === b ? [] : [{ id: 'swap', answer: av([b, a]), why: bi('Коэффициенты переставлены: первым идёт множитель при u.', 'The coefficients are swapped: the factor of u comes first.') }] },
      sympy: { params: { u, v, w }, ref: [String(a), String(b)] },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    a, b = [sp.sympify(x) for x in ref]
    return list(a * sp.Matrix(p['u']) + b * sp.Matrix(p['v'])) == list(sp.Matrix(p['w']))
`,
};

// ── lesson 13.3: dot product, length, angle ──

/** The dot product in R⁴. */
export const dot4: MathGenerator = {
  id: 'csmath.m13.dot4',
  generate(p) {
    const u = vecOf(p, 4, 5), v = vecOf(p, 4, 5);
    const d = dot(u, v);
    const abs = u.reduce((s, x, i) => s + Math.abs(x * v[i]), 0);
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$` },
      spec: { type: 'number', value: String(d), exact: true, mistakes: abs === d ? [] : [{ id: 'abs', answer: String(abs), why: bi('Знаки произведений потеряны: отрицательная координата даёт отрицательное слагаемое.', 'The signs of the products were lost: a negative coordinate gives a negative term.') }] },
      sympy: { params: { u, v }, ref: String(d) },
      difficulty: { steps: 4, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    return sp.Matrix(p['u']).dot(sp.Matrix(p['v'])) == sp.sympify(ref)
`,
};

/** The length of an integer vector in R³ with an integer length. */
export const norm3: MathGenerator = {
  id: 'csmath.m13.norm3',
  generate(p) {
    const [base, n] = p.one(PYTH3);
    const v = shuffleSigns(p, base);
    const sq = n * n;
    return {
      vars: { v: `$v = ${tv(v)}$` },
      spec: { type: 'number', value: String(n), exact: true, mistakes: [{ id: 'no-root', answer: String(sq), why: bi('Это сумма квадратов координат; длина — корень из неё.', 'This is the sum of the squares of the coordinates; the length is its square root.') }, { id: 'sum', answer: String(v.reduce((s, x) => s + Math.abs(x), 0)), why: bi('Это сумма модулей координат, другая мера длины. Обычная длина — корень из суммы квадратов.', 'This is the sum of the absolute values of the coordinates, another measure of length. The ordinary length is the root of the sum of squares.') }].filter((m) => m.answer !== String(n)) },
      sympy: { params: { v }, ref: String(n) },
      difficulty: { steps: 2, magnitude: n },
      };
  },
  spread: 5,
  python: `
def verify(p, ref):
    return sp.sqrt(sum(x * x for x in p['v'])) == sp.sympify(ref)
`,
};

/** Pairs of vectors with a nice angle, before scaling and reordering. */
const ANGLES: [number[], number[], number][] = [
  [[1, 0, 0], [1, 1, 0], 45],
  [[1, 0, 0], [-1, 1, 0], 135],
  [[1, 1, 0], [1, 0, 1], 60],
  [[1, 1, 0], [-1, 0, 1], 120],
  [[1, 1, 0], [1, -1, 0], 90],
  [[1, 2, 2], [2, 1, -2], 90],
  [[1, 1, 1], [-1, -1, -1], 180],
  [[1, -1, 0], [0, 1, -1], 120],
];

/** The angle between two vectors in degrees. */
export const angleDeg: MathGenerator = {
  id: 'csmath.m13.angle-deg',
  generate(p) {
    const [a0, b0, deg] = p.one(ANGLES);
    const perm = shuffleSigns(p, [0, 1, 2].map((i) => i + 1)).map((x) => Math.abs(x) - 1);
    const signs = [p.sign(), p.sign(), p.sign()];
    const re = (v: number[]) => perm.map((j, i) => v[j] * signs[i]);
    const s = p.int(1, 3), t = p.int(1, 3);
    const u = re(a0).map((x) => x * s), v = re(b0).map((x) => x * t);
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$` },
      spec: { type: 'number', value: String(deg), tol: { abs: 0.5 }, mistakes: deg === 90 ? [] : [{ id: 'supp', answer: String(180 - deg), why: bi('Знак косинуса перепутан: при положительном скалярном произведении угол острый, при отрицательном тупой.', 'The sign of the cosine is mixed up: with a positive dot product the angle is acute, with a negative one obtuse.') }] },
      sympy: { params: { u, v }, ref: String(deg) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    u, v = sp.Matrix(p['u']), sp.Matrix(p['v'])
    c = u.dot(v) / (u.norm() * v.norm())
    return sp.simplify(sp.acos(c) * 180 / sp.pi - sp.sympify(ref)) == 0
`,
};

/** k for which u·v = 0 (the vectors are perpendicular). */
export const perpK: MathGenerator = {
  id: 'csmath.m13.perp-k',
  generate(p) {
    const c = p.one([1, 2, -1, -2]);
    const [a, b, d, e] = [p.int(-4, 4), p.one([-3, -1, 1, 3]), p.int(-4, 4), p.int(-4, 4)];
    // Make a·d + b·e a multiple of c by moving e (b is odd, so one or two steps are enough).
    let ee = e;
    while ((a * d + b * ee) % c !== 0) ee += 1;
    const k = -(a * d + b * ee) / c;
    const u = [a, b, c], v = [d, ee, 'k'];
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v as (number | string)[] as number[])}$` },
      spec: { type: 'number', value: String(k), exact: true, mistakes: k === 0 ? [] : [{ id: 'sign', answer: String(-k), why: bi('Знак потерян: из ad + be + ck = 0 следует k = −(ad + be)/c.', 'A sign was lost: from ad + be + ck = 0 it follows that k = −(ad + be)/c.') }] },
      sympy: { params: { u: [a, b, c], v: [d, ee] }, ref: String(k) },
      difficulty: { steps: 2, magnitude: Math.max(4, Math.abs(k)) },
      };
  },
  spread: 10,
  python: `
def verify(p, ref):
    k = sp.sympify(ref)
    return sp.Matrix(p['u']).dot(sp.Matrix(p['v'] + [k])) == 0
`,
};

/** The signed length of the shadow of u on the direction of v: u·v / |v|. */
export const shadowLen: MathGenerator = {
  id: 'csmath.m13.shadow-len',
  generate(p) {
    const [base, n] = p.one(PYTH3.slice(0, 4));
    const v = shuffleSigns(p, base);
    const u = vecOf(p, 3, 4);
    if (dot(u, v) === 0) u[0] += v[0] > 0 ? 1 : -1;
    const d = dot(u, v);
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$` },
      spec: { type: 'number', value: frac(d, n), tol: { abs: 0.01 }, mistakes: [{ id: 'no-divide', answer: String(d), why: bi('Это скалярное произведение u·v. Длина тени получается после деления на длину v.', 'This is the dot product u·v. The length of the shadow comes after dividing by the length of v.') }] },
      sympy: { params: { u, v }, ref: frac(d, n) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    u, v = sp.Matrix(p['u']), sp.Matrix(p['v'])
    return sp.simplify(u.dot(v) / v.norm() - sp.sympify(ref)) == 0
`,
};

/** The unit vector along v. */
export const unitVec: MathGenerator = {
  id: 'csmath.m13.unit-vec',
  generate(p) {
    const [base, n] = p.one(PYTH3);
    const v = shuffleSigns(p, base);
    const l1 = v.reduce((s, x) => s + Math.abs(x), 0);
    return {
      vars: { v: `$v = ${tv(v)}$` },
      spec: { type: 'vector', value: v.map((x) => frac(x, n)), tol: { abs: 1e-3 }, mistakes: l1 === n ? [] : [{ id: 'l1', answer: av(v.map((x) => frac(x, l1))), why: bi('Вы разделили на сумму модулей координат. Единичный вектор получают делением на длину, корень из суммы квадратов.', 'You divided by the sum of the absolute values of the coordinates. The unit vector comes from dividing by the length, the root of the sum of squares.') }] },
      sympy: { params: { v }, ref: v.map((x) => frac(x, n)) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  spread: 5,
  python: `${PY_VEC}
def verify(p, ref):
    v = sp.Matrix(p['v'])
    return sp.simplify(V(ref) - v / v.norm()) == sp.zeros(3, 1)
`,
};

// ── lesson 13.4: cosine similarity and norms ──

/** The cosine similarity of two integer vectors in R³ with integer lengths. */
export const cosSim3: MathGenerator = {
  id: 'csmath.m13.cos-sim3',
  generate(p) {
    const [b1, n1] = p.one(PYTH3.slice(0, 6));
    const [b2, n2] = p.one(PYTH3.slice(0, 6));
    const u = shuffleSigns(p, b1), v = shuffleSigns(p, b2);
    let d = dot(u, v);
    if (d === 0) {
      v[0] = -v[0];
      d = dot(u, v);
    }
    return {
      vars: { u: `$${tv(u)}$`, v: `$${tv(v)}$` },
      spec: { type: 'number', value: frac(d, n1 * n2), tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: String(d), why: bi('Это скалярное произведение. Косинусное сходство — оно же, делённое на произведение длин, и потому лежит от −1 до 1.', 'This is the dot product. Cosine similarity is the same divided by the product of the lengths, so it lies between −1 and 1.') }] },
      sympy: { params: { u, v }, ref: frac(d, n1 * n2) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    u, v = sp.Matrix(p['u']), sp.Matrix(p['v'])
    return sp.simplify(u.dot(v) / (u.norm() * v.norm()) - sp.sympify(ref)) == 0
`,
};

/** The ℓ₁, ℓ₂ and ℓ∞ norms of a vector in R⁴. */
export const lpNorms: MathGenerator = {
  id: 'csmath.m13.lp-norms',
  generate(p) {
    const [base] = p.one(PYTH4);
    const k = p.int(1, 2);
    const v = shuffleSigns(p, base.map((x) => x * k));
    const l1 = v.reduce((s, x) => s + Math.abs(x), 0);
    const l2 = Math.round(Math.sqrt(dot(v, v)));
    const li = Math.max(...v.map(Math.abs));
    return {
      vars: { v: `$v = ${tv(v)}$` },
      spec: { type: 'tuple', value: [String(l1), String(l2), String(li)], mistakes: [{ id: 'order', answer: av([l2, l1, li]), why: bi('Порядок другой: первой идёт ℓ₁ — сумма модулей, затем ℓ₂ — корень из суммы квадратов, затем ℓ∞ — наибольший модуль.', 'The order is different: first ℓ₁, the sum of absolute values, then ℓ₂, the root of the sum of squares, then ℓ∞, the largest absolute value.') }].filter((m) => l1 !== l2) },
      sympy: { params: { v }, ref: [String(l1), String(l2), String(li)] },
      difficulty: { steps: 3, magnitude: l1 },
    };
  },

  python: `
def verify(p, ref):
    v = sp.Matrix(p['v'])
    a, b, c = [sp.sympify(x) for x in ref]
    return a == v.norm(1) and b == v.norm(2) and c == v.norm(sp.oo)
`,
};

/** The Manhattan and the ordinary distance between two points of the plane. */
export const distances: MathGenerator = {
  id: 'csmath.m13.distances',
  generate(p) {
    const [dx0, dy0] = p.one([[3, 4], [5, 12], [6, 8], [8, 6], [4, 3], [12, 5]] as const);
    const a = [p.int(-5, 5), p.int(-5, 5)];
    const b = [a[0] + dx0 * p.sign(), a[1] + dy0 * p.sign()];
    const l2 = Math.hypot(dx0, dy0);
    return {
      vars: { a: `$A${tv(a)}$`, b: `$B${tv(b)}$` },
      spec: { type: 'tuple', value: [String(dx0 + dy0), String(l2)], mistakes: [{ id: 'swap', answer: av([l2, dx0 + dy0]), why: bi('Расстояния переставлены: первым идёт расстояние по сетке улиц, сумма модулей разностей.', 'The distances are swapped: the street-grid distance, the sum of absolute differences, comes first.') }] },
      sympy: { params: { a, b }, ref: [String(dx0 + dy0), String(l2)] },
      difficulty: { steps: 3, magnitude: l2 },
    };
  },
  spread: 4,
  python: `
def verify(p, ref):
    d = sp.Matrix(p['b']) - sp.Matrix(p['a'])
    m, e = [sp.sympify(x) for x in ref]
    return m == d.norm(1) and e == d.norm(2)
`,
};

// ── lesson 13.5: polynomials as vectors ──

/** Coefficients a, b with a·p₁ + b·p₂ = q for polynomials of degree at most 2. */
export const polyCoords: MathGenerator = {
  id: 'csmath.m13.poly-coords',
  generate(p) {
    const s1 = nz(p, 3), s2 = nz(p, 4);
    const a = nz(p, 3), b = nz(p, 3);
    // p1 = x² + s1·x, p2 = x + s2; q = a·p1 + b·p2.
    const c2 = a, c1 = a * s1 + b, c0 = b * s2;
    const poly = (k2: number, k1: number, k0: number) => {
      const t: string[] = [];
      if (k2) t.push(`${k2 === 1 ? '' : k2 === -1 ? '-' : k2}x^2`);
      if (k1) t.push(`${t.length && k1 > 0 ? '+ ' : ''}${k1 < 0 && t.length ? '- ' : k1 < 0 ? '-' : ''}${Math.abs(k1) === 1 ? '' : Math.abs(k1)}x`);
      if (k0) t.push(`${t.length && k0 > 0 ? '+ ' : ''}${k0 < 0 && t.length ? '- ' : k0 < 0 ? '-' : ''}${Math.abs(k0)}`);
      return t.join(' ') || '0';
    };
    return {
      vars: { p1: `$p_1 = ${poly(1, s1, 0)}$`, p2: `$p_2 = ${poly(0, 1, s2)}$`, q: `$q = ${poly(c2, c1, c0)}$` },
      spec: { type: 'tuple', value: [String(a), String(b)], mistakes: a === b ? [] : [{ id: 'swap', answer: av([b, a]), why: bi('Коэффициенты переставлены: первым идёт множитель при p₁.', 'The coefficients are swapped: the factor of p₁ comes first.') }] },
      sympy: { params: { s1, s2, q: [c2, c1, c0] }, ref: [String(a), String(b)] },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    a, b = [sp.sympify(t) for t in ref]
    q = p['q'][0] * x**2 + p['q'][1] * x + p['q'][2]
    return sp.expand(a * (x**2 + p['s1'] * x) + b * (x + p['s2']) - q) == 0
`,
};

// ── exam ──

/** w = (w₁, w₂, c) lies in the span of u and v for one c: find c and the coefficients. */
export const examSpanParam: MathGenerator = {
  id: 'csmath.exam.m13.span-param',
  generate(p) {
    let u: number[], v: number[];
    do {
      u = vecOf(p, 3, 3);
      v = vecOf(p, 3, 3);
    } while (u[0] * v[1] - u[1] * v[0] === 0);
    const a = nz(p, 3), b = nz(p, 3);
    const w = u.map((x, i) => a * x + b * v[i]);
    return {
      vars: { u: `$u = ${tv(u)}$`, v: `$v = ${tv(v)}$`, w: `$w = (${w[0]},\\ ${w[1]},\\ c)$` },
      spec: { type: 'tuple', value: [String(w[2]), String(a), String(b)], mistakes: a === b ? [] : [{ id: 'swap', answer: av([w[2], b, a]), why: bi('Коэффициенты переставлены: после c идёт множитель при u, затем при v.', 'The coefficients are swapped: after c comes the factor of u, then that of v.') }] },
      sympy: { params: { u, v, w01: [w[0], w[1]] }, ref: [String(w[2]), String(a), String(b)] },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    c, a, b = [sp.sympify(x) for x in ref]
    return list(a * sp.Matrix(p['u']) + b * sp.Matrix(p['v'])) == [p['w01'][0], p['w01'][1], c]
`,
};

/** The cosine similarity of two vectors in R⁴. */
export const examCos4: MathGenerator = {
  id: 'csmath.exam.m13.cos4',
  generate(p) {
    const [b1, n1] = p.one(PYTH4);
    const [b2, n2] = p.one(PYTH4);
    const u = shuffleSigns(p, b1), v = shuffleSigns(p, b2);
    let d = dot(u, v);
    if (d === 0) {
      v[0] = -v[0];
      d = dot(u, v);
    }
    return {
      vars: { u: `$${tv(u)}$`, v: `$${tv(v)}$` },
      spec: { type: 'number', value: frac(d, n1 * n2), tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: String(d), why: bi('Это скалярное произведение; его нужно разделить на произведение длин.', 'This is the dot product; it must be divided by the product of the lengths.') }] },
      sympy: { params: { u, v }, ref: frac(d, n1 * n2) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    u, v = sp.Matrix(p['u']), sp.Matrix(p['v'])
    return sp.simplify(u.dot(v) / (u.norm() * v.norm()) - sp.sympify(ref)) == 0
`,
};

/** The value of k for which (a, b, k) lies in the span of u and v. */
export const examDepK: MathGenerator = {
  id: 'csmath.exam.m13.dep-k',
  generate(p) {
    let u: number[], v: number[];
    do {
      u = vecOf(p, 3, 2);
      v = vecOf(p, 3, 2);
    } while (u[0] * v[1] - u[1] * v[0] === 0);
    const s = nz(p, 2), t = nz(p, 2);
    const w = u.map((x, i) => s * x + t * v[i]);
    return {
      vars: { u: `$${tv(u)}$`, v: `$${tv(v)}$`, w: `$(${w[0]},\\ ${w[1]},\\ k)$` },
      spec: { type: 'number', value: String(w[2]), exact: true, mistakes: w[2] === 0 ? [] : [{ id: 'sign', answer: String(-w[2]), why: bi('Знак потерян: найдите s и t по первым двум координатам и подставьте в третью.', 'A sign was lost: find s and t from the first two coordinates and substitute them into the third.') }] },
      sympy: { params: { u, v, w01: [w[0], w[1]] }, ref: String(w[2]) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    k = sp.sympify(ref)
    return sp.Matrix([p['u'], p['v'], [p['w01'][0], p['w01'][1], k]]).rank() == 2
`,
};

/** A basis of the solutions of one equation x₁ + b·x₂ + c·x₃ + d·x₄ = 0 in R⁴. */
export const examPlaneBasis: MathGenerator = {
  id: 'csmath.exam.m13.plane-basis',
  generate(p) {
    const b = nz(p, 4), c = nz(p, 4), d = nz(p, 4);
    const basis = [[-b, 1, 0, 0], [-c, 0, 1, 0], [-d, 0, 0, 1]];
    const eq = `x_1 ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x_2 ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}x_3 ${d < 0 ? '-' : '+'} ${Math.abs(d) === 1 ? '' : Math.abs(d)}x_4 = 0`;
    return {
      vars: { eq: `$${eq}$` },
      spec: {
        type: 'kernel-basis',
        matrix: [['1', String(b), String(c), String(d)]],
        mistakes: [
          { id: 'sign', answer: [[b, 1, 0, 0], [c, 0, 1, 0], [d, 0, 0, 1]].map(av).join(', '), why: bi('Подставьте первый вектор в уравнение: знак первой координаты должен компенсировать остальные слагаемые.', 'Substitute the first vector into the equation: the sign of the first coordinate must cancel the other terms.') },
          { id: 'two', answer: basis.slice(0, 2).map(av).join(', '), why: bi('Решения уравнения — трёхмерное подпространство: свободны три переменные из четырёх, поэтому в базисе три вектора.', 'The solutions of the equation form a three-dimensional subspace: three of the four variables are free, so the basis has three vectors.') },
        ],
      },
      sympy: { params: { b, c, d }, ref: basis.map((v) => v.map(String)) },
      difficulty: { steps: 3, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    M = sp.Matrix([[sp.sympify(x) for x in v] for v in ref])
    row = sp.Matrix([[1, p['b'], p['c'], p['d']]])
    return M.rank() == 3 and all(x == 0 for x in row * M.T)
`,
};

export const generators: MathGenerator[] = [combo3, coords2, parallelK, dimSpan, coords3, inSpan3, dot4, norm3, angleDeg, perpK, shadowLen, unitVec, cosSim3, lpNorms, distances, polyCoords, examSpanParam, examCos4, examDepK, examPlaneBasis];
