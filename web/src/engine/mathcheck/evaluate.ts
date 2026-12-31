// Numeric evaluation of expression trees with the rules of real analysis: a
// value outside the domain of a function (the logarithm of a negative
// number, an even root of a negative number, division by zero) is NaN, so
// the caller can tell "outside the domain" from "a different value". Odd
// roots of negative numbers are real: (-8)^(1/3) = -2. Also the symbolic
// derivative, used to check an antiderivative by differentiating it.

import { CONSTANTS, num, type Node } from './expr';

export type Env = Record<string, number>;

export class EvalError extends Error {}

function isPrime(n: number): number {
  if (!Number.isInteger(n) || n < 2) return 0;
  if (n < 4) return 1;
  if (n % 2 === 0) return 0;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return 0;
  return 1;
}

function gcd(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return NaN;
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) return NaN;
  if (n > 170) return Infinity;
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

function binom(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k)) return NaN;
  if (k < 0 || n < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let j = 1; j <= k; j++) r = (r * (n - k + j)) / j;
  return Math.round(r);
}

function totient(n: number): number {
  if (!Number.isInteger(n) || n < 1) return NaN;
  let r = n;
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      while (m % p === 0) m /= p;
      r -= r / p;
    }
  }
  if (m > 1) r -= r / m;
  return r;
}

/** A small rational p/q close to x (q ≤ 12), or null. Used to take odd roots of negative bases. */
function smallFraction(x: number): [number, number] | null {
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-12) return [p, q];
  }
  return null;
}

function power(a: number, b: number): number {
  if (a === 0 && b < 0) return NaN;
  if (a === 0 && b === 0) return NaN;
  const r = Math.pow(a, b);
  if (!Number.isNaN(r) || a >= 0) return r;
  const f = smallFraction(b);
  if (f && f[1] % 2 === 1) {
    const mag = Math.pow(-a, f[0] / f[1]);
    return f[0] % 2 === 0 ? mag : -mag;
  }
  return NaN;
}

const F1: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: (x) => (Math.abs(Math.cos(x)) < 1e-12 ? NaN : Math.tan(x)),
  cot: (x) => (Math.abs(Math.sin(x)) < 1e-12 ? NaN : Math.cos(x) / Math.sin(x)),
  sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x),
  asin: Math.asin, acos: Math.acos, atan: Math.atan, acot: (x) => Math.PI / 2 - Math.atan(x),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  exp: Math.exp,
  ln: (x) => (x > 0 ? Math.log(x) : NaN), log: (x) => (x > 0 ? Math.log(x) : NaN),
  lg: (x) => (x > 0 ? Math.log10(x) : NaN), lb: (x) => (x > 0 ? Math.log2(x) : NaN),
  sqrt: (x) => (x >= 0 ? Math.sqrt(x) : NaN), cbrt: Math.cbrt, abs: Math.abs, sign: Math.sign,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, isprime: isPrime, phi: totient,
};

const F2: Record<string, (a: number, b: number) => number> = {
  root: (a, n) => (Number.isInteger(n) && n > 0 ? (n % 2 === 1 ? Math.sign(a) * Math.pow(Math.abs(a), 1 / n) : a >= 0 ? Math.pow(a, 1 / n) : NaN) : NaN),
  logb: (b, x) => (b > 0 && b !== 1 && x > 0 ? Math.log(x) / Math.log(b) : NaN),
  binom, gcd, lcm: (a, b) => (a === 0 || b === 0 ? 0 : Math.abs(a * b) / gcd(a, b)),
  mod: (a, m) => (Number.isInteger(a) && Number.isInteger(m) && m !== 0 ? ((a % m) + Math.abs(m)) % Math.abs(m) : NaN),
  max: Math.max, min: Math.min,
};

/** Evaluate a tree. Unknown names throw; values outside a domain give NaN. */
export function evaluate(n: Node, env: Env = {}): number {
  switch (n.t) {
    case 'num': return n.v;
    case 'sym': {
      if (n.name in env) return env[n.name];
      if (n.name in CONSTANTS) return CONSTANTS[n.name];
      throw new EvalError(`unknown name ${n.name}`);
    }
    case 'neg': return -evaluate(n.a, env);
    case 'fact': return factorial(evaluate(n.a, env));
    case 'bin': {
      const a = evaluate(n.a, env);
      const b = evaluate(n.b, env);
      switch (n.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b;
        case '^': return power(a, b);
      }
      break;
    }
    case 'call': {
      if (n.fn === 'diff' || n.fn === 'integral') throw new EvalError(`unevaluated ${n.fn}`);
      const args = n.args.map((x) => evaluate(x, env));
      const f1 = F1[n.fn];
      if (f1) return f1(args[0]);
      const f2 = F2[n.fn];
      if (f2) return f2(args[0], args[1]);
      throw new EvalError(`unknown function ${n.fn}`);
    }
    case 'rel': {
      const a = evaluate(n.a, env);
      const b = evaluate(n.b, env);
      const eps = 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
      switch (n.op) {
        case '=': return Math.abs(a - b) <= eps ? 1 : 0;
        case '!=': return Math.abs(a - b) > eps ? 1 : 0;
        case '<': return a < b - eps ? 1 : 0;
        case '>': return a > b + eps ? 1 : 0;
        case '<=': return a <= b + eps ? 1 : 0;
        case '>=': return a >= b - eps ? 1 : 0;
      }
    }
  }
  throw new EvalError('cannot evaluate');
}

/** Evaluate, returning NaN instead of throwing on an unevaluated operation. */
export function tryEvaluate(n: Node, env: Env = {}): number {
  try {
    return evaluate(n, env);
  } catch (e) {
    if (e instanceof EvalError && /^unevaluated/.test(e.message)) return NaN;
    throw e;
  }
}

// ── symbolic derivative ──

const add = (a: Node, b: Node): Node => ({ t: 'bin', op: '+', a, b });
const sub = (a: Node, b: Node): Node => ({ t: 'bin', op: '-', a, b });
const mul = (a: Node, b: Node): Node => ({ t: 'bin', op: '*', a, b });
const div = (a: Node, b: Node): Node => ({ t: 'bin', op: '/', a, b });
const pow = (a: Node, b: Node): Node => ({ t: 'bin', op: '^', a, b });
const call = (fn: string, ...args: Node[]): Node => ({ t: 'call', fn, args });

function dependsOn(n: Node, v: string): boolean {
  switch (n.t) {
    case 'num': return false;
    case 'sym': return n.name === v;
    case 'neg': case 'fact': return dependsOn(n.a, v);
    case 'bin': case 'rel': return dependsOn(n.a, v) || dependsOn(n.b, v);
    case 'call': return n.args.some((x) => dependsOn(x, v));
  }
}

/** The derivative of a tree by a variable (not simplified; it is only evaluated). */
export function derivative(n: Node, v: string): Node {
  if (!dependsOn(n, v)) return num(0);
  switch (n.t) {
    case 'num': return num(0);
    case 'sym': return num(1);
    case 'neg': return { t: 'neg', a: derivative(n.a, v) };
    case 'fact': throw new EvalError('factorial is not differentiable');
    case 'rel': throw new EvalError('a relation has no derivative');
    case 'bin': {
      const { a, b } = n;
      const da = () => derivative(a, v);
      const db = () => derivative(b, v);
      switch (n.op) {
        case '+': return add(da(), db());
        case '-': return sub(da(), db());
        case '*': return add(mul(da(), b), mul(a, db()));
        case '/': return div(sub(mul(da(), b), mul(a, db())), pow(b, num(2)));
        case '^': {
          if (!dependsOn(b, v)) return mul(mul(b, pow(a, sub(b, num(1)))), da());
          // d(a^b) = a^b (b' ln a + b a'/a)
          return mul(n, add(mul(db(), call('ln', a)), div(mul(b, da()), a)));
        }
      }
      break;
    }
    case 'call': {
      const [a, b] = n.args;
      const d = () => derivative(a, v);
      switch (n.fn) {
        case 'sin': return mul(call('cos', a), d());
        case 'cos': return mul({ t: 'neg', a: call('sin', a) }, d());
        case 'tan': return div(d(), pow(call('cos', a), num(2)));
        case 'cot': return { t: 'neg', a: div(d(), pow(call('sin', a), num(2))) };
        case 'sec': return mul(mul(call('sec', a), call('tan', a)), d());
        case 'csc': return { t: 'neg', a: mul(mul(call('csc', a), call('cot', a)), d()) };
        case 'asin': return div(d(), call('sqrt', sub(num(1), pow(a, num(2)))));
        case 'acos': return { t: 'neg', a: div(d(), call('sqrt', sub(num(1), pow(a, num(2))))) };
        case 'atan': return div(d(), add(num(1), pow(a, num(2))));
        case 'acot': return { t: 'neg', a: div(d(), add(num(1), pow(a, num(2)))) };
        case 'sinh': return mul(call('cosh', a), d());
        case 'cosh': return mul(call('sinh', a), d());
        case 'tanh': return div(d(), pow(call('cosh', a), num(2)));
        case 'exp': return mul(n, d());
        // ln|x| has the same derivative as ln x where both exist: 1/x.
        case 'ln': case 'log': return div(d(), a);
        case 'lg': return div(d(), mul(a, call('ln', num(10))));
        case 'lb': return div(d(), mul(a, call('ln', num(2))));
        case 'logb': return derivative(div(call('ln', b), call('ln', a)), v);
        case 'sqrt': return div(d(), mul(num(2), n));
        case 'cbrt': return div(d(), mul(num(3), pow(n, num(2))));
        case 'root': return derivative(pow(a, div(num(1), b)), v);
        case 'abs': return mul(div(a, n), d());
        default: throw new EvalError(`${n.fn} is not differentiable here`);
      }
    }
  }
  throw new EvalError('cannot differentiate');
}
