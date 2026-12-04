// The part of CEL that CRD validation rules (x-kubernetes-validations) of
// the add-ons in kube-lite use: `self`, `oldSelf`, field selection, has(),
// size(), !, &&, ||, comparisons, parentheses and literals. A rule outside
// this subset is not evaluated (the object passes it), so an unknown rule
// never rejects what a real API server would accept.

import { deepEqual, type Obj } from './util';

type Tok = { t: 'id' | 'num' | 'str' | 'op'; v: string };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['&&', '||', '==', '!=', '>=', '<='].includes(two)) {
      out.push({ t: 'op', v: two });
      i += 2;
      continue;
    }
    if ('!()<>.,'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))![0];
      out.push({ t: 'id', v: m });
      i += m.length;
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+/.exec(src.slice(i))![0];
      out.push({ t: 'num', v: m });
      i += m.length;
      continue;
    }
    if (c === '"' || c === "'") {
      const end = src.indexOf(c, i + 1);
      if (end < 0) throw new Error('unterminated string');
      out.push({ t: 'str', v: src.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    throw new Error(`unsupported character ${c}`);
  }
  return out;
}

/** CEL escapes property names that are reserved words: `__namespace__` is `namespace`. */
const unescape = (name: string) => name.replace(/^__(.+)__$/, '$1');

/** A missing field: has() is false, any other use is an error, as in CEL. */
const NONE = Symbol('none');
type Val = unknown;

type Node = () => Val;

/**
 * Evaluates a rule; true when it holds. Throws on syntax outside the
 * subset or on reading a missing field (a runtime error in CEL). The rule
 * is parsed into closures first and evaluated after, so that && and || can
 * absorb an error of one side.
 */
export function evalRule(rule: string, self: Val, oldSelf?: Val): boolean {
  const toks = lex(rule);
  let p = 0;
  const peek = (v: string) => toks[p]?.v === v;
  const take = (v?: string): Tok => {
    if (!toks[p] || (v !== undefined && toks[p].v !== v)) throw new Error(`expected ${v ?? 'a token'} in ${rule}`);
    return toks[p++];
  };
  const field = (base: Val, name: string): Val => (base && typeof base === 'object' && !Array.isArray(base) && name in (base as Obj) ? (base as Obj)[name] : NONE);
  const value = (v: Val): Val => {
    if (v === NONE) throw new Error(`no such key in ${rule}`);
    return v;
  };
  // A selection chain such as self.a.b, kept unresolved so that has() can test its last step.
  const chain = (): Node => {
    const root = take().v;
    if (root !== 'self' && root !== 'oldSelf') throw new Error(`unknown name ${root}`);
    const names: string[] = [];
    while (peek('.')) {
      take('.');
      names.push(unescape(take().v));
    }
    return () => names.reduce((v, n) => field(value(v), n), root === 'self' ? self : oldSelf);
  };
  const primary = (): Node => {
    const tok = toks[p];
    if (!tok) throw new Error(`unexpected end of ${rule}`);
    if (tok.v === '(') {
      take('(');
      const inner = or();
      take(')');
      return inner;
    }
    if (tok.t === 'num') {
      const n = Number(take().v);
      return () => n;
    }
    if (tok.t === 'str') {
      const str = take().v;
      return () => str;
    }
    if (tok.v === 'true' || tok.v === 'false') {
      const b = take().v === 'true';
      return () => b;
    }
    if (tok.v === 'has' && toks[p + 1]?.v === '(') {
      take('has');
      take('(');
      const sel = chain();
      take(')');
      return () => sel() !== NONE;
    }
    if (tok.v === 'size' && toks[p + 1]?.v === '(') {
      take('size');
      take('(');
      const arg = or();
      take(')');
      return () => {
        const a = value(arg());
        if (typeof a === 'string' || Array.isArray(a)) return a.length;
        if (a && typeof a === 'object') return Object.keys(a).length;
        throw new Error('size of a scalar');
      };
    }
    if (tok.t === 'id') {
      const sel = chain();
      return () => value(sel());
    }
    throw new Error(`unsupported ${tok.v} in ${rule}`);
  };
  const cmp = (): Node => {
    const a = primary();
    const op = toks[p];
    if (!op || !['==', '!=', '<', '>', '<=', '>='].includes(op.v)) return a;
    take();
    const b = primary();
    return () => {
      const x = a();
      const y = b();
      switch (op.v) {
        case '==':
          return deepEqual(x, y);
        case '!=':
          return !deepEqual(x, y);
        case '<':
          return (x as number) < (y as number);
        case '>':
          return (x as number) > (y as number);
        case '<=':
          return (x as number) <= (y as number);
        default:
          return (x as number) >= (y as number);
      }
    };
  };
  const unary = (): Node => {
    if (peek('!')) {
      take('!');
      const inner = unary();
      return () => !inner();
    }
    return cmp();
  };
  // && and || are commutative in CEL: an error on one side is absorbed when
  // the other side decides the result (false for &&, true for ||).
  const attempt = (f: Node): { v?: boolean; err?: unknown } => {
    try {
      return { v: !!f() };
    } catch (err) {
      return { err };
    }
  };
  const logic = (sub: () => Node, op: '&&' | '||'): Node => {
    const parts = [sub()];
    while (peek(op)) {
      take(op);
      parts.push(sub());
    }
    if (parts.length === 1) return parts[0];
    const decides = op === '||';
    return () => {
      const rs = parts.map(attempt);
      if (rs.some((r) => r.v === decides)) return decides;
      const failed = rs.find((r) => r.err !== undefined);
      if (failed) throw failed.err;
      return !decides;
    };
  };
  const and = (): Node => logic(unary, '&&');
  const or = (): Node => logic(and, '||');
  const tree = or();
  if (p !== toks.length) throw new Error(`trailing tokens in ${rule}`);
  return tree() === true;
}

/** Does the rule compare with the old object (a transition rule, checked on updates only)? */
export const isTransitionRule = (rule: string) => /\boldSelf\b/.test(rule);

/** The value as the API server quotes it in a field error: scalars as JSON, objects and lists left out. */
const shown = (v: unknown) => (v !== null && typeof v === 'object' ? '' : `${JSON.stringify(v)}: `);

/**
 * The CEL validation errors of a value against its schema node and the
 * nodes below it, in the API server's wording (Kubernetes 1.37):
 * `<path>: Invalid value: "<scalar>": <message>`, without the value for an
 * object or a list.
 */
export function celErrors(schema: Obj | undefined, v: unknown, old: unknown, hasOld: boolean, path: string, errs: string[]): void {
  if (!schema || v === undefined) return;
  for (const r of (schema['x-kubernetes-validations'] ?? []) as Obj[]) {
    if (isTransitionRule(r.rule) && (!hasOld || old === undefined)) continue;
    let ok = true;
    try {
      ok = evalRule(r.rule, v, old);
    } catch {
      ok = true;
    }
    if (!ok) errs.push(`${path}: Invalid value: ${shown(v)}${r.message ?? `failed rule: ${r.rule}`}`);
  }
  if (v && typeof v === 'object' && !Array.isArray(v) && schema.properties) {
    for (const [k, sub] of Object.entries(schema.properties as Obj)) {
      const o = old && typeof old === 'object' ? (old as Obj)[k] : undefined;
      celErrors(sub as Obj, (v as Obj)[k], o, hasOld && o !== undefined, `${path}.${k}`, errs);
    }
  }
}
