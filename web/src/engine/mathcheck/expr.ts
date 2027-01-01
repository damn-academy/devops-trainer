// Expressions of the mathcheck engine: the tree, a parser of the plain-text
// notation learners type (`2x*sin(x) + x^2 cos(x)`, implicit multiplication,
// decimal comma or point, Unicode signs) and printers to plain text, to the
// dialects of Algebrite and SymPy and to LaTeX for KaTeX.
//
// The parser is our own and small on purpose: equality of answers is decided
// by evaluating the tree at random points (equiv.ts), so no computer algebra
// system is needed to read an answer.

export type Rel = '=' | '<' | '>' | '<=' | '>=' | '!=';

export type Node =
  | { t: 'num'; v: number; text: string }
  | { t: 'sym'; name: string }
  | { t: 'neg'; a: Node }
  | { t: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node; implicit?: boolean }
  | { t: 'call'; fn: string; args: Node[] }
  | { t: 'fact'; a: Node }
  | { t: 'rel'; op: Rel; a: Node; b: Node };

export class ParseError extends Error {
  constructor(
    message: string,
    /** Position in the source where the problem is. */
    public pos: number,
    /** A key for the explanation in the page language (check.ts). */
    public code: 'unexpected' | 'end' | 'unknown-name' | 'paren' | 'empty' | 'arity' = 'unexpected',
    public detail = '',
  ) {
    super(message);
  }
}

/** Functions and their number of arguments. `log` is the natural logarithm, `lg` the decimal one. */
export const FUNCTIONS: Record<string, number> = {
  sin: 1, cos: 1, tan: 1, cot: 1, sec: 1, csc: 1,
  asin: 1, acos: 1, atan: 1, acot: 1,
  sinh: 1, cosh: 1, tanh: 1,
  exp: 1, ln: 1, log: 1, lg: 1, lb: 1, sqrt: 1, cbrt: 1, abs: 1, sign: 1,
  floor: 1, ceil: 1, round: 1, isprime: 1, phi: 1,
  root: 2, logb: 2, binom: 2, gcd: 2, lcm: 2, mod: 2, max: 2, min: 2,
  // Unevaluated operations: allowed in the tree so that a form rule can reject them.
  diff: 2, integral: 2,
};

/** Names a learner may type for a function; the key is the canonical name. */
const ALIASES: Record<string, string> = {
  arcsin: 'asin', arccos: 'acos', arctan: 'atan', arcctg: 'acot', arccot: 'acot',
  tg: 'tan', ctg: 'cot', cotg: 'cot', sh: 'sinh', ch: 'cosh', th: 'tanh',
  log2: 'lb', log10: 'lg', C: 'binom', nCr: 'binom', ncr: 'binom', choose: 'binom',
  Log: 'log', Ln: 'ln', Sin: 'sin', Cos: 'cos', Tan: 'tan', Exp: 'exp', Sqrt: 'sqrt',
  d: 'diff', int: 'integral', integrate: 'integral', derivative: 'diff',
};

/** Constants. `e` and `pi` are numbers unless a task declares a variable with that name. */
export const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, inf: Infinity, infinity: Infinity, oo: Infinity };

const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', θ: 'theta', λ: 'lambda', μ: 'mu', σ: 'sigma', τ: 'tau', φ: 'varphi', ω: 'omega', ξ: 'xi', η: 'eta', ρ: 'rho', ν: 'nu', κ: 'kappa', ζ: 'zeta', ψ: 'psi', χ: 'chi',
  π: 'pi', '∞': 'inf',
};
const GREEK_NAMES = new Set(Object.values(GREEK).filter((x) => x !== 'pi' && x !== 'inf'));

const SUPERSCRIPTS: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

export interface ParseOptions {
  /**
   * Names of variables. Words are split into these names, function names and
   * constants (`xy` is x·y when x and y are variables). When absent, every
   * single Latin or Greek letter is a variable.
   */
  vars?: string[];
  /** Allow relations (=, <, ≤ …) at the top level. */
  relations?: boolean;
}

type Tok =
  | { k: 'num'; v: number; text: string; pos: number }
  | { k: 'word'; s: string; pos: number }
  | { k: 'op'; s: string; pos: number };

const RU_WORDS: Record<string, string> = { пи: 'pi', корень: 'sqrt', бесконечность: 'inf' };

function normalize(src: string): string {
  let s = src;
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => `^(${[...m].map((c) => SUPERSCRIPTS[c]).join('')})`);
  s = s
    .replace(/[−–—]/g, '-')
    .replace(/[·×∙⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/≤|⩽/g, '<=')
    .replace(/≥|⩾/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/√/g, 'sqrt')
    .replace(/\*\*/g, '^')
    .replace(/[\u00a0\u2009\u202f]/g, ' ');
  // Russian names of the constants and the root, as a learner types them: 5пи/4, корень(2), бесконечность.
  s = s.replace(/(^|[^а-яё])(пи|корень|бесконечность)(?![а-яё])/gi, (_m, pre: string, w: string) => pre + RU_WORDS[w.toLowerCase()]);
  return s;
}

/** Is the comma at position i (between digits) a decimal comma? Not inside the brackets of a function with two arguments. */
function tokenize(src: string): Tok[] {
  const s = normalize(src);
  const out: Tok[] = [];
  // Open brackets: true when the bracket opens the arguments of a function with more than one argument.
  const stack: boolean[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const start = i;
      let text = '';
      while (i < s.length) {
        const ch = s[i];
        if (/[0-9]/.test(ch)) { text += ch; i++; continue; }
        if ((ch === '.' || ch === ',') && /[0-9]/.test(s[i + 1] ?? '') && !text.includes('.')) {
          if (ch === ',' && stack.length && stack[stack.length - 1]) break;
          text += '.';
          i++;
          continue;
        }
        if (ch === '.' && !text.includes('.') && text.length && !/[0-9]/.test(s[i + 1] ?? '')) { text += '.'; i++; continue; }
        break;
      }
      if (text === '.' || text === '') throw new ParseError(`unexpected "${c}"`, start);
      // Scientific notation: 5.68e10, 1E-3 (only right after digits, and only when followed by a digit or a sign and a digit).
      const m = /^[eE]([+-]?\d+)/.exec(s.slice(i));
      if (m && !/[a-zA-Z]/.test(s[i + m[0].length] ?? '')) {
        text += `e${m[1]}`;
        i += m[0].length;
      }
      out.push({ k: 'num', v: Number(text), text, pos: start });
      continue;
    }
    if (/[A-Za-z\u0370-\u03ff∞]/.test(c)) {
      const start = i;
      let w = '';
      while (i < s.length && /[A-Za-z\u0370-\u03ff∞]/.test(s[i])) {
        w += GREEK[s[i]] ? ` ${GREEK[s[i]]} ` : s[i];
        i++;
      }
      // A subscript belongs to the name: x_1, a_{n}, log_2.
      let sub = '';
      if (s[i] === '_') {
        const m = /^_(\{([^}]*)\}|[0-9]+|[A-Za-z])/.exec(s.slice(i));
        if (m) {
          sub = (m[2] ?? m[1]).trim();
          i += m[0].length;
        }
      }
      const words = w.split(' ').filter(Boolean);
      words.forEach((x, j) => out.push({ k: 'word', s: j === words.length - 1 && sub ? `${x}_${sub}` : x, pos: start }));
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '!=') {
      out.push({ k: 'op', s: two, pos: i });
      i += 2;
      continue;
    }
    if ('+-*/^()[],!|=<>{};'.includes(c)) {
      if (c === '(') {
        const prev = out[out.length - 1];
        const fn = prev?.k === 'word' ? canonicalFn(prev.s.replace(/_.*/, '')) : null;
        stack.push(!!fn && (FUNCTIONS[fn] ?? 1) > 1 || (prev?.k === 'word' && /_/.test(prev.s) && /^log/.test(prev.s)));
      } else if (c === ')') stack.pop();
      out.push({ k: 'op', s: c, pos: i });
      i++;
      continue;
    }
    throw new ParseError(`unexpected "${c}"`, i, 'unexpected', c);
  }
  return out;
}

function canonicalFn(w: string): string | null {
  const name = ALIASES[w] ?? w;
  return name in FUNCTIONS ? name : null;
}

const FN_WORDS = [...new Set([...Object.keys(FUNCTIONS), ...Object.keys(ALIASES)])].sort((a, b) => b.length - a.length);

/**
 * Split a word into names: functions, constants, declared variables and
 * single letters. Throws on a part that is none of them.
 */
function splitWord(word: string, pos: number, vars: string[] | undefined): string[] {
  const sub = /_(.+)$/.exec(word);
  const base = sub ? word.slice(0, sub.index) : word;
  const known = (x: string) => (vars ? vars.includes(x) : x.length === 1 || GREEK_NAMES.has(x));
  const whole = sub ? `${base}_${sub[1]}` : base;
  if (vars?.includes(whole)) return [whole];
  if (!sub && (vars?.includes(base) || canonicalFn(base) || base in CONSTANTS || (!vars && GREEK_NAMES.has(base)))) return [base];
  const parts: string[] = [];
  let rest = base;
  while (rest) {
    const v = vars?.filter((x) => !x.includes('_') && rest.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    if (v && v.length > 1) { parts.push(v); rest = rest.slice(v.length); continue; }
    const f = FN_WORDS.find((x) => x.length > 1 && rest.startsWith(x) && !(vars && vars.includes(rest.slice(0, 1)) && x === 'e'));
    if (f) { parts.push(f); rest = rest.slice(f.length); continue; }
    const g = [...GREEK_NAMES, 'pi', 'inf'].find((x) => rest.startsWith(x));
    if (g && (g === 'pi' || g === 'inf' || known(g))) { parts.push(g); rest = rest.slice(g.length); continue; }
    const ch = rest[0];
    if (known(ch) || ch === 'e') { parts.push(ch); rest = rest.slice(1); continue; }
    throw new ParseError(`unknown name "${ch}"`, pos, 'unknown-name', ch);
  }
  if (sub) parts[parts.length - 1] += `_${sub[1]}`;
  return parts;
}

class Parser {
  i = 0;
  constructor(
    private toks: Tok[],
    private opts: ParseOptions,
    private len: number,
  ) {}
  peek(o = 0): Tok | undefined { return this.toks[this.i + o]; }
  isOp(s: string, o = 0): boolean { const t = this.peek(o); return !!t && t.k === 'op' && t.s === s; }
  next(): Tok {
    const t = this.toks[this.i++];
    if (!t) throw new ParseError('unexpected end', this.len, 'end');
    return t;
  }
  expect(s: string): void {
    const t = this.peek();
    if (!t || t.k !== 'op' || t.s !== s) throw new ParseError(`expected "${s}"`, t?.pos ?? this.len, 'paren', s);
    this.i++;
  }

  top(): Node {
    const a = this.sum();
    const t = this.peek();
    if (t && t.k === 'op' && ['=', '<', '>', '<=', '>=', '!='].includes(t.s)) {
      if (!this.opts.relations) throw new ParseError('relation not allowed', t.pos, 'unexpected', t.s);
      this.i++;
      const b = this.sum();
      return { t: 'rel', op: t.s as Rel, a, b };
    }
    return a;
  }

  sum(): Node {
    let a = this.product();
    for (;;) {
      if (this.isOp('+')) { this.i++; a = { t: 'bin', op: '+', a, b: this.product() }; }
      else if (this.isOp('-')) { this.i++; a = { t: 'bin', op: '-', a, b: this.product() }; }
      else return a;
    }
  }

  /** Can the next token start a factor of an implicit product? */
  startsFactor(): boolean {
    const t = this.peek();
    if (!t) return false;
    if (t.k === 'num' || t.k === 'word') return true;
    return t.k === 'op' && (t.s === '(' || (t.s === '|' && !this.inAbs));
  }
  inAbs = 0;

  product(): Node {
    let a = this.unary();
    for (;;) {
      if (this.isOp('*')) { this.i++; a = { t: 'bin', op: '*', a, b: this.unary() }; }
      else if (this.isOp('/')) { this.i++; a = { t: 'bin', op: '/', a, b: this.unary() }; }
      else if (this.startsFactor()) {
        // A number after a factor is not glued on (x 2 is an error of typing, 2 3 is not 6).
        if (this.peek()?.k === 'num' && a.t === 'num') throw new ParseError('two numbers in a row', this.peek()!.pos, 'unexpected', (this.peek() as { text: string }).text);
        a = { t: 'bin', op: '*', a, b: this.power(), implicit: true };
      } else return a;
    }
  }

  unary(): Node {
    if (this.isOp('-')) { this.i++; return { t: 'neg', a: this.unary() }; }
    if (this.isOp('+')) { this.i++; return this.unary(); }
    return this.power();
  }

  power(): Node {
    const base = this.postfix();
    if (this.isOp('^')) {
      this.i++;
      // Right-associative; the exponent may carry its own sign: x^-1.
      const exp = this.isOp('-') ? (this.i++, { t: 'neg', a: this.power() } as Node) : this.power();
      return { t: 'bin', op: '^', a: base, b: exp };
    }
    return base;
  }

  postfix(): Node {
    let a = this.atom();
    while (this.isOp('!')) { this.i++; a = { t: 'fact', a }; }
    return a;
  }

  /** Arguments of a function written without brackets: sin x, sin 2x, ln x^2 (up to the next function or operator). */
  bareArg(): Node {
    let a = this.power();
    while (this.peek() && (this.peek()!.k === 'num' || (this.peek()!.k === 'word' && !this.wordIsFn(this.peek() as { s: string })))) {
      a = { t: 'bin', op: '*', a, b: this.power(), implicit: true };
    }
    return a;
  }
  wordIsFn(t: { s: string }): boolean { return !!canonicalFn(t.s.replace(/_.*/, '')); }

  atom(): Node {
    const t = this.next();
    if (t.k === 'num') return { t: 'num', v: t.v, text: t.text };
    if (t.k === 'op') {
      if (t.s === '(' || t.s === '[') {
        const close = t.s === '(' ? ')' : ']';
        const a = this.sum();
        this.expect(close);
        return a;
      }
      if (t.s === '|') {
        this.inAbs++;
        const a = this.sum();
        this.inAbs--;
        this.expect('|');
        return { t: 'call', fn: 'abs', args: [a] };
      }
      throw new ParseError(`unexpected "${t.s}"`, t.pos, 'unexpected', t.s);
    }
    // A word: split into names, the first is this atom, the rest go back as tokens.
    const names = splitWord(t.s, t.pos, this.opts.vars);
    if (names.length > 1) {
      this.toks.splice(this.i, 0, ...names.slice(1).map((s) => ({ k: 'word' as const, s, pos: t.pos })));
    }
    const name = names[0];
    const fnBase = name.replace(/_.*/, '');
    const fn = canonicalFn(fnBase);
    if (fn && !this.opts.vars?.includes(name)) {
      // log_2(x), log_{10} x: a logarithm with a base.
      const sub = /_(.+)$/.exec(name)?.[1];
      // sin^2 x = (sin x)^2
      let pow: Node | null = null;
      if (this.isOp('^')) { this.i++; pow = this.isOp('-') ? (this.i++, { t: 'neg', a: this.postfix() } as Node) : this.postfix(); }
      let args: Node[];
      if (this.isOp('(')) {
        this.i++;
        args = [this.sum()];
        while (this.isOp(',') || this.isOp(';')) { this.i++; args.push(this.sum()); }
        this.expect(')');
      } else if (!this.peek() || this.peek()!.k === 'op' && !['(', '|'].includes((this.peek() as { s: string }).s)) {
        throw new ParseError(`function ${fn} needs an argument`, t.pos, 'arity', fn);
      } else args = [this.bareArg()];
      let node: Node;
      if ((fn === 'log' || fn === 'ln') && sub) {
        const base = this.parseSub(sub, t.pos);
        node = { t: 'call', fn: 'logb', args: [base, args[0]] };
      } else if (fn === 'log' && args.length === 2) {
        // log(b, x) as in Algebrite? We read log(x, b) the way SymPy does.
        node = { t: 'call', fn: 'logb', args: [args[1], args[0]] };
      } else {
        const want = FUNCTIONS[fn];
        if (args.length !== want) throw new ParseError(`function ${fn} takes ${want} argument(s)`, t.pos, 'arity', fn);
        node = { t: 'call', fn, args };
      }
      return pow ? { t: 'bin', op: '^', a: node, b: pow } : node;
    }
    if (name in CONSTANTS && !this.opts.vars?.includes(name)) return { t: 'sym', name: name === 'infinity' || name === 'oo' ? 'inf' : name };
    return { t: 'sym', name };
  }

  parseSub(sub: string, pos: number): Node {
    const n = Number(sub.replace(',', '.'));
    if (Number.isFinite(n)) return { t: 'num', v: n, text: String(n) };
    return parse(sub, { vars: this.opts.vars }) ?? (() => { throw new ParseError('bad base', pos); })();
  }
}

/** Parse the plain-text notation. Throws ParseError. */
export function parse(src: string, opts: ParseOptions = {}): Node {
  const toks = tokenize(src);
  if (!toks.length) throw new ParseError('empty', 0, 'empty');
  const p = new Parser(toks, opts, src.length);
  const node = p.top();
  const rest = p.peek();
  if (rest) throw new ParseError(`unexpected "${rest.k === 'num' ? rest.text : rest.s}"`, rest.pos, rest.k === 'op' && (rest.s === ')' || rest.s === ']') ? 'paren' : 'unexpected', rest.k === 'num' ? rest.text : rest.s);
  return node;
}

// ── helpers over trees ──

export function num(v: number): Node {
  return { t: 'num', v, text: String(v) };
}

/** Names of variables in a tree (not constants or functions). */
export function symbols(n: Node, out = new Set<string>()): Set<string> {
  switch (n.t) {
    case 'sym': if (!(n.name in CONSTANTS)) out.add(n.name); break;
    case 'neg': case 'fact': symbols(n.a, out); break;
    case 'bin': case 'rel': symbols(n.a, out); symbols(n.b, out); break;
    case 'call': n.args.forEach((x) => symbols(x, out)); break;
    case 'num': break;
  }
  return out;
}

/** Every function name used in a tree. */
export function functionsOf(n: Node, out = new Set<string>()): Set<string> {
  if (n.t === 'call') out.add(n.fn);
  if (n.t === 'neg' || n.t === 'fact') functionsOf(n.a, out);
  if (n.t === 'bin' || n.t === 'rel') { functionsOf(n.a, out); functionsOf(n.b, out); }
  if (n.t === 'call') n.args.forEach((x) => functionsOf(x, out));
  return out;
}

/** Substitute variables by trees. */
export function substitute(n: Node, map: Record<string, Node>): Node {
  switch (n.t) {
    case 'sym': return map[n.name] ?? n;
    case 'num': return n;
    case 'neg': return { t: 'neg', a: substitute(n.a, map) };
    case 'fact': return { t: 'fact', a: substitute(n.a, map) };
    case 'bin': return { ...n, a: substitute(n.a, map), b: substitute(n.b, map) };
    case 'rel': return { ...n, a: substitute(n.a, map), b: substitute(n.b, map) };
    case 'call': return { ...n, args: n.args.map((x) => substitute(x, map)) };
  }
}

// ── printing ──

export type Dialect = 'plain' | 'sympy' | 'algebrite';

const PREC: Record<string, number> = { rel: 0, '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4, fact: 5, atom: 6 };
function prec(n: Node): number {
  if (n.t === 'bin') return PREC[n.op];
  if (n.t === 'neg') return PREC.neg;
  if (n.t === 'rel') return PREC.rel;
  if (n.t === 'fact') return PREC.fact;
  if (n.t === 'num' && n.v < 0) return PREC.neg;
  return PREC.atom;
}

function fnText(fn: string, args: string[], d: Dialect): string {
  if (d === 'plain') return `${fn}(${args.join(', ')})`;
  const [a, b] = args;
  switch (fn) {
    case 'ln': return `log(${a})`;
    case 'lg': return d === 'sympy' ? `log(${a}, 10)` : `(log(${a})/log(10))`;
    case 'lb': return d === 'sympy' ? `log(${a}, 2)` : `(log(${a})/log(2))`;
    case 'logb': return d === 'sympy' ? `log(${b}, ${a})` : `(log(${b})/log(${a}))`;
    case 'root': return `(${a})^(1/(${b}))`;
    case 'cbrt': return d === 'sympy' ? `cbrt(${a})` : `(${a})^(1/3)`;
    case 'asin': case 'acos': case 'atan': return d === 'algebrite' ? `arc${fn.slice(1)}(${a})` : `${fn}(${a})`;
    case 'binom': return d === 'sympy' ? `binomial(${a}, ${b})` : `choose(${a}, ${b})`;
    case 'isprime': return `isprime(${a})`;
    case 'phi': return d === 'sympy' ? `totient(${a})` : `phi(${a})`;
    case 'mod': return d === 'sympy' ? `Mod(${a}, ${b})` : `mod(${a}, ${b})`;
    case 'max': case 'min': return d === 'sympy' ? `${fn[0].toUpperCase()}${fn.slice(1)}(${a}, ${b})` : `${fn}(${a}, ${b})`;
    case 'abs': return d === 'sympy' ? `Abs(${a})` : `abs(${a})`;
    case 'diff': return d === 'algebrite' ? `d(${a}, ${b})` : `Derivative(${a}, ${b})`;
    case 'integral': return d === 'algebrite' ? `integral(${a}, ${b})` : `Integral(${a}, ${b})`;
    default: return `${fn}(${args.join(', ')})`;
  }
}

/** Plain text, or a dialect another system parses (always with explicit `*`). */
export function toText(n: Node, d: Dialect = 'plain'): string {
  const wrap = (c: Node, min: number, strict = false) => {
    const s = toText(c, d);
    const p = prec(c);
    return p < min || (strict && p === min) ? `(${s})` : s;
  };
  switch (n.t) {
    case 'num': {
      if (n.v === Infinity) return d === 'sympy' ? 'oo' : 'inf';
      return n.v < 0 && d !== 'plain' ? `(${n.text})` : n.text;
    }
    case 'sym':
      if (n.name === 'inf') return d === 'sympy' ? 'oo' : 'inf';
      if (n.name === 'e' && d === 'sympy') return 'E';
      if (n.name === 'e' && d === 'algebrite') return 'exp(1)';
      if (n.name === 'pi' && d === 'sympy') return 'pi';
      return n.name;
    case 'neg': return `-${wrap(n.a, PREC.neg + (n.a.t === 'neg' ? 1 : 0))}`;
    case 'fact': return d === 'sympy' ? `factorial(${toText(n.a, d)})` : `${wrap(n.a, PREC.atom)}!`;
    case 'call': {
      if (n.fn === 'exp' && d === 'plain') return `exp(${toText(n.args[0], d)})`;
      return fnText(n.fn, n.args.map((x) => toText(x, d)), d);
    }
    case 'rel': return `${toText(n.a, d)} ${n.op === '!=' && d === 'plain' ? '!=' : n.op} ${toText(n.b, d)}`;
    case 'bin': {
      const p = PREC[n.op];
      if (n.op === '^') return `${wrap(n.a, p + 1)}^${wrap(n.b, p)}`;
      const left = wrap(n.a, p);
      const right = wrap(n.b, p, n.op === '-' || n.op === '/');
      if (n.op === '*') return d === 'plain' && n.implicit ? `${left}${/^[0-9.]/.test(right) || /^[0-9.]/.test(right) && /[0-9.]$/.test(left) ? '*' : ' '}${right}` : `${left}*${right}`;
      return `${left} ${n.op} ${right}`;
    }
  }
}

const TEX_FN: Record<string, string> = {
  sin: '\\sin', cos: '\\cos', tan: '\\tan', cot: '\\cot', sec: '\\sec', csc: '\\csc',
  asin: '\\arcsin', acos: '\\arccos', atan: '\\arctan', acot: '\\operatorname{arccot}',
  sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', exp: '\\exp', ln: '\\ln', log: '\\log', lg: '\\lg', lb: '\\log_2',
  sign: '\\operatorname{sign}', isprime: '\\operatorname{isprime}', phi: '\\varphi', gcd: '\\gcd', lcm: '\\operatorname{lcm}', max: '\\max', min: '\\min',
  round: '\\operatorname{round}',
};

function texSym(name: string): string {
  const m = /^([^_]+)(?:_(.+))?$/.exec(name)!;
  const base = m[1] === 'inf' ? '\\infty' : m[1] === 'pi' || GREEK_NAMES.has(m[1]) ? `\\${m[1]}` : m[1].length > 1 ? `\\mathrm{${m[1]}}` : m[1];
  return m[2] ? `${base}_{${m[2]}}` : base;
}

/** LaTeX for KaTeX. */
export function toTex(n: Node): string {
  const wrap = (c: Node, min: number, strict = false) => {
    const s = toTex(c);
    const p = prec(c);
    return p < min || (strict && p === min) ? `\\left(${s}\\right)` : s;
  };
  switch (n.t) {
    case 'num': return n.v === Infinity ? '\\infty' : n.text;
    case 'sym': return texSym(n.name);
    case 'neg': return `-${wrap(n.a, PREC.neg + (n.a.t === 'neg' ? 1 : 0))}`;
    case 'fact': return `${wrap(n.a, PREC.atom)}!`;
    case 'rel': return `${toTex(n.a)} ${({ '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' } as const)[n.op]} ${toTex(n.b)}`;
    case 'call': {
      const [a, b] = n.args;
      switch (n.fn) {
        case 'sqrt': return `\\sqrt{${toTex(a)}}`;
        case 'cbrt': return `\\sqrt[3]{${toTex(a)}}`;
        case 'root': return `\\sqrt[${toTex(b)}]{${toTex(a)}}`;
        case 'abs': return `\\left|${toTex(a)}\\right|`;
        case 'floor': return `\\lfloor ${toTex(a)} \\rfloor`;
        case 'ceil': return `\\lceil ${toTex(a)} \\rceil`;
        case 'binom': return `\\binom{${toTex(a)}}{${toTex(b)}}`;
        case 'logb': return `\\log_{${toTex(a)}}\\left(${toTex(b)}\\right)`;
        case 'mod': return `${wrap(a, PREC['*'])} \\bmod ${wrap(b, PREC['*'] + 1)}`;
        case 'diff': return `\\frac{d}{d${toTex(b)}}\\left(${toTex(a)}\\right)`;
        case 'integral': return `\\int ${toTex(a)}\\,d${toTex(b)}`;
        case 'exp': return `e^{${toTex(a)}}`;
        default: return `${TEX_FN[n.fn] ?? `\\operatorname{${n.fn}}`}\\left(${n.args.map(toTex).join(', ')}\\right)`;
      }
    }
    case 'bin': {
      const p = PREC[n.op];
      if (n.op === '/') return `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`;
      if (n.op === '^') return `${n.a.t === 'call' && n.a.fn !== 'abs' && n.a.fn !== 'sqrt' ? `\\left(${toTex(n.a)}\\right)` : wrap(n.a, p + 1)}^{${toTex(n.b)}}`;
      const left = wrap(n.a, p);
      const right = wrap(n.b, p, n.op === '-');
      if (n.op === '*') {
        const needDot = !n.implicit || /^[0-9.\-]/.test(right);
        return `${left}${needDot ? ' \\cdot ' : ' '}${right}`;
      }
      return `${left} ${n.op} ${right}`;
    }
  }
}
