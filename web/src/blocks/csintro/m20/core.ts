// The logic of module 20 «Языки и трансляция», shared by the models, the
// toy-computer layer and the tests: the tokenizer as a finite automaton with
// a trace of its states, the recursive-descent parser of arithmetic with a
// trace of the nodes it builds (and a broken grammar that gives every
// operator the same priority), the interpreter that evaluates a tree, and
// the compiler that turns a tree of + and − into a program for the toy
// computer of module 17 (engine/machine, profile toycpu).

export type Tok = { kind: 'num'; text: string; value: number; from: number; to: number } | { kind: 'op' | 'lp' | 'rp'; text: string; from: number; to: number };

export type AutoState = 'start' | 'num';

/** One step of the tokenizer automaton: the character it read, the states before and after, and the token it gave out, if any. */
export interface TokStep {
  pos: number;
  ch: string;
  from: AutoState;
  to: AutoState;
  emitted: Tok[];
}

export interface TokRun {
  tokens: Tok[];
  steps: TokStep[];
  error?: { pos: number; ch: string };
}

const isDigit = (c: string) => c >= '0' && c <= '9';

/**
 * The tokenizer of module 14's automaton kind: two states, «between tokens»
 * and «inside a number». A digit in «start» begins a number, a digit in
 * «num» continues it, anything else in «num» ends the number and is then read
 * again from «start».
 */
export function tokenize(src: string): TokRun {
  const tokens: Tok[] = [];
  const steps: TokStep[] = [];
  let state: AutoState = 'start';
  let numFrom = 0;
  const endNum = (at: number): Tok => {
    const text = src.slice(numFrom, at);
    const t: Tok = { kind: 'num', text, value: Number(text), from: numFrom, to: at };
    tokens.push(t);
    return t;
  };
  for (let i = 0; i <= src.length; i++) {
    const ch = i < src.length ? src[i] : '';
    const from = state;
    const emitted: Tok[] = [];
    if (state === 'num' && !isDigit(ch)) {
      emitted.push(endNum(i));
      state = 'start';
    }
    if (ch === '') {
      if (emitted.length) steps.push({ pos: i, ch, from, to: state, emitted });
      break;
    }
    if (isDigit(ch)) {
      if (state === 'start') {
        numFrom = i;
        state = 'num';
      }
    } else if ('+-*/'.includes(ch)) {
      const t: Tok = { kind: 'op', text: ch, from: i, to: i + 1 };
      tokens.push(t);
      emitted.push(t);
    } else if (ch === '(' || ch === ')') {
      const t: Tok = { kind: ch === '(' ? 'lp' : 'rp', text: ch, from: i, to: i + 1 };
      tokens.push(t);
      emitted.push(t);
    } else if (ch !== ' ') {
      steps.push({ pos: i, ch, from, to: state, emitted });
      return { tokens, steps, error: { pos: i, ch } };
    }
    steps.push({ pos: i, ch, from, to: state, emitted });
  }
  return { tokens, steps };
}

export type Node = { id: number; kind: 'num'; value: number } | { id: number; kind: 'op'; op: string; left: Node; right: Node };

/** A node the parser built, in the order it built them, with the grammar rule that built it. */
export interface Built {
  node: Node;
  rule: 'factor' | 'paren' | 'term' | 'expr' | 'flat';
}

export interface ParseRun {
  tree?: Node;
  built: Built[];
  error?: string;
}

/**
 * Recursive descent:
 *   expr   := term (('+' | '-') term)*
 *   term   := factor (('*' | '/') factor)*
 *   factor := NUMBER | '(' expr ')'
 * With `flat` (the broken grammar of the model), every operator sits on one
 * level and the expression is folded left to right: expr := factor (op factor)*.
 */
export function parse(tokens: Tok[], flat = false): ParseRun {
  let i = 0;
  let nextId = 0;
  const built: Built[] = [];
  const peek = () => tokens[i];
  const make = (n: { kind: 'num'; value: number } | { kind: 'op'; op: string; left: Node; right: Node }, rule: Built['rule']): Node => {
    const node = { ...n, id: nextId++ } as Node;
    built.push({ node, rule });
    return node;
  };
  const fail = (msg: string): never => {
    throw new Error(msg);
  };
  function factor(): Node {
    const t = peek();
    if (!t) return fail('end');
    if (t.kind === 'num') {
      i++;
      return make({ kind: 'num', value: t.value }, 'factor');
    }
    if (t.kind === 'lp') {
      i++;
      const e = expr();
      if (peek()?.kind !== 'rp') return fail('rp');
      i++;
      return e;
    }
    return fail(`unexpected ${t.text}`);
  }
  function term(): Node {
    let left = factor();
    while (peek()?.kind === 'op' && '*/'.includes(peek()!.text)) {
      const op = tokens[i++].text;
      const right = factor();
      left = make({ kind: 'op', op, left, right }, 'term');
    }
    return left;
  }
  function expr(): Node {
    if (flat) {
      let left = factor();
      while (peek()?.kind === 'op') {
        const op = tokens[i++].text;
        const right = factor();
        left = make({ kind: 'op', op, left, right }, 'flat');
      }
      return left;
    }
    let left = term();
    while (peek()?.kind === 'op' && '+-'.includes(peek()!.text)) {
      const op = tokens[i++].text;
      const right = term();
      left = make({ kind: 'op', op, left, right }, 'expr');
    }
    return left;
  }
  try {
    const tree = expr();
    if (i < tokens.length) fail(`extra ${tokens[i].text}`);
    return { tree, built };
  } catch (e) {
    return { built, error: (e as Error).message };
  }
}

/** The interpreter: a number is its value, an operation applies its sign to the values of both subtrees. */
export function evaluate(n: Node): number {
  if (n.kind === 'num') return n.value;
  const a = evaluate(n.left);
  const b = evaluate(n.right);
  switch (n.op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    default: return a / b;
  }
}

/** The order in which the interpreter finishes the operation nodes: children first (post-order). */
export function postOrder(n: Node): Node[] {
  return n.kind === 'num' ? [n] : [...postOrder(n.left), ...postOrder(n.right), n];
}

/** Python's own text of a tree: what `parse` of the module's code tasks returns, `('+', 2, ('*', 3, 4))`. */
export function treeText(n: Node): string {
  return n.kind === 'num' ? String(n.value) : `('${n.op}', ${treeText(n.left)}, ${treeText(n.right)})`;
}

/** Parses a source text; throws on an error. */
export function treeOf(src: string, flat = false): Node {
  const t = tokenize(src);
  if (t.error) throw new Error(`bad character ${t.error.ch}`);
  const p = parse(t.tokens, flat);
  if (!p.tree) throw new Error(p.error);
  return p.tree;
}

// ── The compiler to the toy computer ───────────────────────────────────────

/** One emitted line of the program, with the tree node that caused it (for the model). */
export interface Emitted {
  line: string;
  node?: number;
}

/**
 * Compiles a tree of + and − into toycpu assembly. The accumulator machine
 * has one working register, so:
 *   number            LOAD c<value>                (a data cell with the constant)
 *   left op number    <left>;  ADD/SUB c<value>
 *   left op subtree   <right>; STORE t<d>; <left with temps from d + 1>; ADD/SUB t<d>
 * and at the end STORE result; HALT, then the data cells.
 */
export function compileTree(tree: Node): Emitted[] {
  const code: Emitted[] = [];
  const consts = new Set<number>();
  let temps = 0;
  const cell = (v: number) => {
    consts.add(v);
    return v < 0 ? `cm${-v}` : `c${v}`;
  };
  const opName = (op: string) => {
    if (op === '+') return 'ADD';
    if (op === '-') return 'SUB';
    throw new Error(`the toy computer has no instruction for ${op}`);
  };
  function gen(n: Node, d: number): void {
    if (n.kind === 'num') {
      code.push({ line: `LOAD ${cell(n.value)}`, node: n.id });
      return;
    }
    if (n.right.kind === 'num') {
      gen(n.left, d);
      code.push({ line: `${opName(n.op)} ${cell(n.right.value)}`, node: n.id });
      return;
    }
    gen(n.right, d);
    temps = Math.max(temps, d + 1);
    code.push({ line: `STORE t${d}`, node: n.right.id });
    gen(n.left, d + 1);
    code.push({ line: `${opName(n.op)} t${d}`, node: n.id });
  }
  gen(tree, 0);
  code.push({ line: 'STORE result' }, { line: 'HALT' });
  for (const v of [...consts].sort((a, b) => a - b)) code.push({ line: `${v < 0 ? `cm${-v}` : `c${v}`}: DATA ${v}` });
  for (let k = 0; k < temps; k++) code.push({ line: `t${k}: DATA 0` });
  code.push({ line: 'result: DATA 0' });
  return code;
}

export const compileSource = (src: string): string => compileTree(treeOf(src)).map((e) => e.line).join('\n') + '\n';

// ── Expressions for checks ─────────────────────────────────────────────────

export interface ExprGen {
  random(): number;
  int(a: number, b: number): number;
}

/**
 * A random expression of `n` numbers from `lo` to `hi` with the given signs,
 * where each operation may be wrapped in brackets. Spaces around signs are
 * random, as people type them.
 */
export function randomExpr(r: ExprGen, n: number, signs: string, lo: number, hi: number): string {
  const sp = () => (r.random() < 0.5 ? ' ' : '');
  function build(k: number): string {
    if (k === 1) return String(r.int(lo, hi));
    const left = r.int(1, k - 1);
    const a = build(left);
    const b = build(k - left);
    const op = signs[r.int(0, signs.length - 1)];
    const wrapB = k - left > 1 && r.random() < 0.6;
    const wrapA = left > 1 && r.random() < 0.3;
    return `${wrapA ? `(${a})` : a}${sp()}${op}${sp()}${wrapB ? `(${b})` : b}`;
  }
  return build(n);
}
