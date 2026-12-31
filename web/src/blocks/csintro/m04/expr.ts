// Logic formulas of module 4 in Python's own notation (`not`, `and`, `or`,
// `True`, `False`, brackets and one-letter or short names), so the formulas
// of the models, the quiz and the exam read exactly as the learner writes
// them in the editor. A tiny parser with Python's precedence (not > and >
// or) evaluates a formula on every combination of its names; the tests use
// it to prove that every step of the simplifier keeps the truth table and
// that every "equivalent formula" option of the quiz is right or wrong as
// marked.

export type Node =
  | { t: 'const'; v: boolean }
  | { t: 'name'; n: string }
  | { t: 'not'; a: Node }
  | { t: 'and' | 'or' | 'xor'; a: Node; b: Node };

function tokens(src: string): string[] {
  const out = src.match(/\(|\)|\^|[A-Za-z_][A-Za-z_0-9]*|\S/g) ?? [];
  for (const tk of out) if (!/^(\(|\)|\^|[A-Za-z_][A-Za-z_0-9]*)$/.test(tk)) throw new Error(`unexpected «${tk}» in ${src}`);
  return out;
}

/** Parse a formula: or-terms of and-terms of (not)* atoms; `^` binds tighter than `and`, as in Python. */
export function parse(src: string): Node {
  const tk = tokens(src);
  let i = 0;
  const peek = () => tk[i];
  const eat = (x?: string) => {
    const v = tk[i++];
    if (v === undefined || (x && v !== x)) throw new Error(`expected ${x ?? 'a token'} in ${src}`);
    return v;
  };
  const atom = (): Node => {
    const v = peek();
    if (v === 'not') { eat(); return { t: 'not', a: atom() }; }
    if (v === '(') { eat('('); const n = or(); eat(')'); return n; }
    eat();
    if (v === 'True' || v === 'False') return { t: 'const', v: v === 'True' };
    if (v === 'and' || v === 'or' || v === ')' || v === '^') throw new Error(`unexpected ${v} in ${src}`);
    return { t: 'name', n: v };
  };
  // Python: `not` binds looser than `^` (not a ^ b is not (a ^ b)); this subset only needs not before atoms
  // in formulas without `^`, and the course never mixes them without brackets.
  const xor = (): Node => { let n = atom(); while (peek() === '^') { eat(); n = { t: 'xor', a: n, b: atom() }; } return n; };
  const and = (): Node => { let n = xor(); while (peek() === 'and') { eat(); n = { t: 'and', a: n, b: xor() }; } return n; };
  const or = (): Node => { let n = and(); while (peek() === 'or') { eat(); n = { t: 'or', a: n, b: and() }; } return n; };
  const n = or();
  if (i !== tk.length) throw new Error(`trailing «${tk[i]}» in ${src}`);
  return n;
}

export function evalNode(n: Node, env: Record<string, boolean>): boolean {
  switch (n.t) {
    case 'const': return n.v;
    case 'name': {
      if (!(n.n in env)) throw new Error(`unknown name ${n.n}`);
      return env[n.n];
    }
    case 'not': return !evalNode(n.a, env);
    case 'and': return evalNode(n.a, env) && evalNode(n.b, env);
    case 'or': return evalNode(n.a, env) || evalNode(n.b, env);
    case 'xor': return evalNode(n.a, env) !== evalNode(n.b, env);
  }
}

export function namesOf(n: Node, acc = new Set<string>()): string[] {
  if (n.t === 'name') acc.add(n.n);
  else if (n.t === 'not') namesOf(n.a, acc);
  else if (n.t !== 'const') { namesOf(n.a, acc); namesOf(n.b, acc); }
  return [...acc].sort();
}

/** Every combination of the names, the first name most significant: FF…F, FF…T, …, TT…T. */
export function combos(names: string[]): Record<string, boolean>[] {
  return Array.from({ length: 2 ** names.length }, (_, k) => Object.fromEntries(names.map((nm, j) => [nm, ((k >> (names.length - 1 - j)) & 1) === 1])));
}

/** The column of a formula's truth table over the given names (true/false per combination). */
export function column(src: string, names: string[]): boolean[] {
  const n = parse(src);
  return combos(names).map((env) => evalNode(n, env));
}

/** Two formulas are equivalent when their columns agree on every combination of all their names. */
export function equivalent(a: string, b: string): boolean {
  const names = [...new Set([...namesOf(parse(a)), ...namesOf(parse(b))])].sort();
  const x = column(a, names), y = column(b, names);
  return x.every((v, i) => v === y[i]);
}
