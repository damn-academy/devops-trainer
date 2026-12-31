// A small expression language for the algebraic steps of proofs: numbers,
// variables, + − * / ^, implicit multiplication (2k, k(k+1)), the functions
// sqrt, abs, exp, ln, log, sin, cos, a finite sum sum(i, from, to, body) and
// functions a problem defines itself (S(k), F(n)). Two expressions are equal
// when they agree at random points (the method `mathcheck` uses: equivalence by
// evaluation, COURSE-PLAN §11.1). Functions a problem defines can be opaque:
// S(k) is then a random number unrelated to k, so a step can only replace it
// by the rule the step cites (the induction hypothesis, the definition).

export type Expr =
  | { k: 'num'; v: number }
  | { k: 'var'; name: string }
  | { k: 'neg'; a: Expr }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Expr; b: Expr }
  | { k: 'call'; name: string; args: Expr[] };

export class AlgebraError extends Error {
  constructor(msg: string, public pos: number) {
    super(msg);
  }
}

const BUILTIN = new Set(['sqrt', 'abs', 'exp', 'ln', 'log', 'sin', 'cos', 'sum']);

/** Parses an expression; `fns` are the names that are called as functions (besides the built-in ones). */
export function parseExpr(src: string, fns: string[] = []): Expr {
  const s = src.replace(/·|×/g, '*').replace(/−/g, '-').replace(/\*\*/g, '^').replace(/,/g, ' , ').trim();
  const funcs = new Set([...BUILTIN, ...fns]);
  let i = 0;
  const peek = (): string => {
    while (s[i] === ' ') i++;
    return s[i] ?? '';
  };
  const eat = (c: string) => {
    if (peek() !== c) throw new AlgebraError(`expected «${c}»`, i);
    i++;
  };
  const atomStart = (c: string) => /[\d.a-zA-Zα-ωΑ-Ω(]/.test(c);
  function sum(): Expr {
    let a = product();
    for (;;) {
      const c = peek();
      if (c === '+' || c === '-') {
        i++;
        a = { k: 'bin', op: c, a, b: product() };
      } else return a;
    }
  }
  function product(): Expr {
    let a = unary();
    for (;;) {
      const c = peek();
      if (c === '*' || c === '/') {
        i++;
        a = { k: 'bin', op: c, a, b: unary() };
      } else if (atomStart(c)) a = { k: 'bin', op: '*', a, b: power() };
      else return a;
    }
  }
  function unary(): Expr {
    if (peek() === '-') {
      i++;
      return { k: 'neg', a: unary() };
    }
    if (peek() === '+') {
      i++;
      return unary();
    }
    return power();
  }
  function power(): Expr {
    const a = atom();
    if (peek() === '^') {
      i++;
      return { k: 'bin', op: '^', a, b: unary() };
    }
    return a;
  }
  function atom(): Expr {
    const c = peek();
    if (c === '(') {
      i++;
      const e = sum();
      eat(')');
      return e;
    }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      return { k: 'num', v: Number(num[0]) };
    }
    const id = /^[a-zA-Zα-ωΑ-Ω][a-zA-Z0-9_α-ωΑ-Ω']*/.exec(s.slice(i));
    if (id) {
      // A known function name followed by '(' is a call; otherwise single letters multiply (ab = a·b).
      const name = id[0];
      const fname = [...funcs].filter((f) => name.startsWith(f)).sort((x, y) => y.length - x.length)[0];
      if (fname && s.slice(i + fname.length).trimStart().startsWith('(')) {
        i += fname.length;
        eat('(');
        const args = [sum()];
        while (peek() === ',') {
          i++;
          args.push(sum());
        }
        eat(')');
        return { k: 'call', name: fname, args };
      }
      if (name.length > 1 && !/^[a-zA-Z]\d+$/.test(name) && !name.includes('_')) {
        // A run of letters is a product of single-letter variables: kn = k·n.
        i += 1;
        return { k: 'var', name: name[0] };
      }
      i += name.length;
      return { k: 'var', name };
    }
    throw new AlgebraError(c ? `unexpected «${c}»` : 'unexpected end', i);
  }
  const e = sum();
  if (peek()) throw new AlgebraError(`unexpected «${peek()}»`, i);
  return e;
}

export type Fn = (args: number[]) => number;
export interface Env {
  vars: Record<string, number>;
  fns?: Record<string, Fn>;
}

export function evalExpr(e: Expr, env: Env): number {
  switch (e.k) {
    case 'num':
      return e.v;
    case 'var': {
      const v = env.vars[e.name];
      if (v === undefined) throw new AlgebraError(`unknown variable ${e.name}`, 0);
      return v;
    }
    case 'neg':
      return -evalExpr(e.a, env);
    case 'bin': {
      const a = evalExpr(e.a, env), b = evalExpr(e.b, env);
      return e.op === '+' ? a + b : e.op === '-' ? a - b : e.op === '*' ? a * b : e.op === '/' ? a / b : a ** b;
    }
    case 'call': {
      if (e.name === 'sum') {
        if (e.args.length !== 4 || e.args[0].k !== 'var') throw new AlgebraError('sum(i, from, to, body)', 0);
        const v = e.args[0].name;
        const lo = Math.round(evalExpr(e.args[1], env)), hi = Math.round(evalExpr(e.args[2], env));
        if (hi - lo > 10_000) throw new AlgebraError('sum too long', 0);
        let acc = 0;
        for (let j = lo; j <= hi; j++) acc += evalExpr(e.args[3], { ...env, vars: { ...env.vars, [v]: j } });
        return acc;
      }
      const args = e.args.map((a) => evalExpr(a, env));
      const own = env.fns?.[e.name];
      if (own) return own(args);
      const x = args[0];
      switch (e.name) {
        case 'sqrt': return Math.sqrt(x);
        case 'abs': return Math.abs(x);
        case 'exp': return Math.exp(x);
        case 'ln': return Math.log(x);
        case 'log': return args.length === 2 ? Math.log(args[1]) / Math.log(x) : Math.log10(x);
        case 'sin': return Math.sin(x);
        case 'cos': return Math.cos(x);
      }
      throw new AlgebraError(`unknown function ${e.name}`, 0);
    }
  }
}

/** Variables an expression uses (bound variables of sums excluded). */
export function varsOf(e: Expr, bound: Set<string> = new Set()): Set<string> {
  const out = new Set<string>();
  const walk = (x: Expr, b: Set<string>) => {
    if (x.k === 'var') { if (!b.has(x.name)) out.add(x.name); }
    else if (x.k === 'neg') walk(x.a, b);
    else if (x.k === 'bin') { walk(x.a, b); walk(x.b, b); }
    else if (x.k === 'num') return;
    else if (x.name === 'sum' && x.args[0]?.k === 'var') {
      const nb = new Set(b).add(x.args[0].name);
      walk(x.args[1], b); walk(x.args[2], b); walk(x.args[3], nb);
    } else x.args.forEach((a) => walk(a, b));
  };
  walk(e, bound);
  return out;
}

/** A deterministic random generator (mulberry32), so a check gives the same answer every time. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function close(a: number, b: number, tol = 1e-9): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
}

/**
 * Whether two expressions agree at `trials` sample points. `sample(r)` makes an
 * environment from a random generator; points where either side is not finite
 * are skipped, and at least half of the points must count.
 */
export function equivalent(a: Expr, b: Expr, sample: (r: () => number) => Env, trials = 32, seed = 7): boolean {
  const r = rng(seed);
  let counted = 0;
  for (let n = 0; n < trials; n++) {
    const env = sample(r);
    let x: number, y: number;
    try {
      x = evalExpr(a, env);
      y = evalExpr(b, env);
    } catch {
      return false;
    }
    // Both undefined: outside the domain, skipped. One side defined and the other not: they differ
    // (ln(x²) and 2·ln(x) disagree at negative x, the case a CAS accepts as an identity).
    if (!Number.isFinite(x) && !Number.isFinite(y)) continue;
    if (Number.isFinite(x) !== Number.isFinite(y)) return false;
    counted++;
    if (!close(x, y)) return false;
  }
  return counted >= trials / 2;
}

/** Real variables uniformly in [−5, 5], integer variables in [lo, lo + 40]. */
export function sampler(vars: Record<string, 'real' | { int: number }>): (r: () => number) => Env {
  return (r) => ({ vars: Object.fromEntries(Object.entries(vars).map(([k, d]) => [k, d === 'real' ? r() * 10 - 5 : d.int + Math.floor(r() * 40)])) });
}

/** Prints an expression back (for feedback). */
export function showExpr(e: Expr): string {
  const prec = (x: Expr): number => (x.k === 'bin' ? ({ '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 } as const)[x.op] : x.k === 'neg' ? 2 : 4);
  const wrap = (x: Expr, p: number) => (prec(x) < p ? `(${showExpr(x)})` : showExpr(x));
  switch (e.k) {
    case 'num': return String(e.v);
    case 'var': return e.name;
    case 'neg': return `−${wrap(e.a, 3)}`;
    case 'bin': {
      const p = prec(e);
      const op = e.op === '*' ? '·' : e.op === '-' ? ' − ' : e.op === '+' ? ' + ' : e.op;
      return `${wrap(e.a, p)}${op}${wrap(e.b, e.op === '-' || e.op === '/' ? p + 1 : e.op === '^' ? p : p)}`;
    }
    case 'call': return `${e.name}(${e.args.map(showExpr).join(', ')})`;
  }
}
