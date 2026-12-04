// A subset of the Common Expression Language (CEL) as kube-apiserver uses it
// in ValidatingAdmissionPolicy and MutatingAdmissionPolicy: literals, field
// selection and indexing, has(), in, logic with CEL's error absorption
// (`false && error` is false), comparison, arithmetic, `+` on strings and
// lists, the ternary, size(), string methods, the macros all, exists,
// exists_one, map and filter, optional selection `.?x` with orValue() and
// hasValue(), and object construction (`Object{…}`, `JSONPatch{…}`) for
// mutations. Errors read as cel-go prints them: a missing map key is
// `no such key: team`, a syntax error points at its column.
//
// Values are plain JSON values. Integers and doubles share JS numbers, so
// `/` truncates when both operands are whole numbers; there is no static type
// checking beyond undeclared variables.

export class CelError extends Error {}

/** A compile error, in the format kube-apiserver reports it. */
export class CelSyntaxError extends Error {
  constructor(
    public detail: string,
    public expr: string,
    public pos: number,
  ) {
    super(detail);
  }
  /** `ERROR: <input>:1:66: Syntax error: …` with the source line and a caret under the column. */
  report(): string {
    const before = this.expr.slice(0, this.pos);
    const line = before.split('\n').length;
    const lineStart = before.lastIndexOf('\n') + 1;
    const col = this.pos - lineStart;
    const text = this.expr.split('\n')[line - 1] ?? '';
    return `ERROR: <input>:${line}:${col + 1}: ${this.detail}\n | ${text}\n | ${'.'.repeat(col)}^`;
  }
}

/** An optional value (`.?field`, optional.of, optional.none). */
export class Optional {
  constructor(
    public present: boolean,
    public value?: unknown,
  ) {}
}

/** A constructed message (`Object{…}`, `Object.metadata{…}`, `JSONPatch{…}`): its fields and its type name. */
export class Message {
  constructor(
    public type: string,
    public fields: Record<string, unknown>,
  ) {}
}

// ── lexer ──

type Tok = { t: 'num' | 'str' | 'id' | 'op' | 'eof'; v: string; pos: number; num?: number; uint?: boolean; dbl?: boolean };

const OPS = ['.?', '[?', '==', '!=', '<=', '>=', '&&', '||', '<', '>', '+', '-', '*', '/', '%', '!', '?', ':', '.', ',', '(', ')', '[', ']', '{', '}'];

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    const start = i;
    const num = /^(0x[0-9a-fA-F]+u?|\d+\.\d*(?:[eE][+-]?\d+)?|\d*\.\d+(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+|\d+u?)/.exec(src.slice(i));
    if (num && !(num[0].startsWith('.') && !/\d/.test(src[i + 1] ?? ''))) {
      const text = num[0];
      const uint = text.endsWith('u');
      const body = uint ? text.slice(0, -1) : text;
      const dbl = /[.eE]/.test(body) && !body.startsWith('0x');
      out.push({ t: 'num', v: text, pos: start, num: Number(body), uint, dbl });
      i += text.length;
      continue;
    }
    const raw = (c === 'r' || c === 'R') && (src[i + 1] === '"' || src[i + 1] === "'");
    if (c === '"' || c === "'" || raw) {
      if (raw) i++;
      const q = src[i];
      const triple = src.slice(i, i + 3) === q.repeat(3);
      const end = triple ? q.repeat(3) : q;
      i += end.length;
      let s = '';
      for (;;) {
        if (i >= src.length || (!triple && src[i] === '\n')) throw new CelSyntaxError(`Syntax error: token recognition error at: '${src.slice(start, i)}'`, src, start);
        if (src.startsWith(end, i)) { i += end.length; break; }
        if (src[i] === '\\' && !raw) {
          const e = src[i + 1];
          const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '`': '`', '?': '?', a: '\x07', b: '\b', f: '\f', v: '\v' };
          if (e in map) { s += map[e]; i += 2; continue; }
          if (e === 'u' || e === 'x') {
            const n = e === 'u' ? 4 : 2;
            s += String.fromCodePoint(parseInt(src.slice(i + 2, i + 2 + n), 16));
            i += 2 + n;
            continue;
          }
          throw new CelSyntaxError(`Syntax error: token recognition error at: '${src.slice(start, i + 2)}'`, src, start);
        }
        s += src[i++];
      }
      out.push({ t: 'str', v: s, pos: start });
      continue;
    }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (id) { out.push({ t: 'id', v: id[0], pos: start }); i += id[0].length; continue; }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) {
      // `[?` only opens an optional index; `x[?` never appears otherwise, but `.?` must not eat `.?` of a ternary.
      out.push({ t: 'op', v: op, pos: start });
      i += op.length;
      continue;
    }
    throw new CelSyntaxError(`Syntax error: token recognition error at: '${c}'`, src, start);
  }
  out.push({ t: 'eof', v: '<EOF>', pos: src.length });
  return out;
}

// ── parser ──

export type Node =
  | { k: 'lit'; v: unknown; pos: number }
  | { k: 'id'; name: string; pos: number }
  | { k: 'sel'; x: Node; f: string; opt?: boolean; pos: number }
  | { k: 'idx'; x: Node; i: Node; opt?: boolean; pos: number }
  | { k: 'call'; f: string; target?: Node; args: Node[]; pos: number }
  | { k: 'un'; op: string; x: Node; pos: number }
  | { k: 'bin'; op: string; l: Node; r: Node; pos: number }
  | { k: 'cond'; c: Node; a: Node; b: Node; pos: number }
  | { k: 'list'; items: Node[]; pos: number }
  | { k: 'map'; entries: [Node, Node][]; pos: number }
  | { k: 'msg'; type: string; fields: [string, Node][]; pos: number }
  | { k: 'macro'; m: string; target: Node; v: string; v2?: string; args: Node[]; pos: number }
  | { k: 'has'; x: Node; pos: number };

const MACROS = new Set(['all', 'exists', 'exists_one', 'map', 'filter']);
const RESERVED = new Set(['as', 'break', 'const', 'continue', 'else', 'for', 'function', 'if', 'import', 'let', 'loop', 'package', 'namespace', 'return', 'var', 'void', 'while']);

class Parser {
  private i = 0;
  constructor(
    private toks: Tok[],
    private src: string,
  ) {}
  private get cur(): Tok {
    return this.toks[this.i];
  }
  private quote(t: Tok): string {
    return t.t === 'eof' ? '<EOF>' : t.t === 'str' ? `'${this.src.slice(t.pos).match(/^r?(['"]).*?\1/s)?.[0] ?? t.v}'` : `'${t.v}'`;
  }
  private err(msg: string, t = this.cur): never {
    throw new CelSyntaxError(`Syntax error: ${msg}`, this.src, t.pos);
  }
  private is(v: string): boolean {
    return this.cur.t === 'op' && this.cur.v === v;
  }
  private eat(v: string): boolean {
    if (this.is(v)) { this.i++; return true; }
    return false;
  }
  private expect(v: string): void {
    if (!this.eat(v)) {
      if (this.cur.t === 'eof') this.err(`missing '${v}' at '<EOF>'`);
      this.err(`mismatched input ${this.quote(this.cur)} expecting '${v}'`);
    }
  }
  parse(): Node {
    if (this.cur.t === 'eof') this.err("mismatched input '<EOF>' expecting {'[', '{', '(', '.', '-', '!', 'true', 'false', 'null', NUM_FLOAT, NUM_INT, NUM_UINT, STRING, BYTES, IDENTIFIER}");
    const n = this.expr();
    if ((this.cur.t as string) !== 'eof') this.err(`extraneous input ${this.quote(this.cur)} expecting <EOF>`);
    return n;
  }
  private expr(): Node {
    const c = this.or();
    if (this.is('?')) {
      const pos = this.cur.pos;
      this.i++;
      const a = this.or();
      this.expect(':');
      const b = this.expr();
      return { k: 'cond', c, a, b, pos };
    }
    return c;
  }
  private or(): Node {
    let l = this.and();
    while (this.is('||')) { const pos = this.cur.pos; this.i++; l = { k: 'bin', op: '||', l, r: this.and(), pos }; }
    return l;
  }
  private and(): Node {
    let l = this.rel();
    while (this.is('&&')) { const pos = this.cur.pos; this.i++; l = { k: 'bin', op: '&&', l, r: this.rel(), pos }; }
    return l;
  }
  private rel(): Node {
    let l = this.add();
    for (;;) {
      const t = this.cur;
      const op = t.t === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(t.v) ? t.v : t.t === 'id' && t.v === 'in' ? 'in' : '';
      if (!op) return l;
      this.i++;
      l = { k: 'bin', op, l, r: this.add(), pos: t.pos };
    }
  }
  private add(): Node {
    let l = this.mul();
    while (this.is('+') || this.is('-')) { const t = this.cur; this.i++; l = { k: 'bin', op: t.v, l, r: this.mul(), pos: t.pos }; }
    return l;
  }
  private mul(): Node {
    let l = this.unary();
    while (this.is('*') || this.is('/') || this.is('%')) { const t = this.cur; this.i++; l = { k: 'bin', op: t.v, l, r: this.unary(), pos: t.pos }; }
    return l;
  }
  private unary(): Node {
    if (this.is('!') || this.is('-')) {
      const t = this.cur;
      this.i++;
      const x = this.unary();
      if (t.v === '-' && x.k === 'lit' && typeof x.v === 'number') return { k: 'lit', v: -x.v, pos: t.pos };
      return { k: 'un', op: t.v, x, pos: t.pos };
    }
    return this.member();
  }
  /** The rest of a comma-separated list up to `close`, the way ANTLR reports a missing closer. */
  private more(close: string): boolean {
    if (this.eat(close)) return false;
    if (this.eat(',')) return true;
    if (this.cur.t === 'eof') this.err(`missing '${close}' at '<EOF>'`);
    this.err(`mismatched input ${this.quote(this.cur)} expecting {'${close}', ','}`);
  }
  private args(): Node[] {
    const out: Node[] = [];
    if (this.eat(')')) return out;
    do out.push(this.expr());
    while (this.more(')'));
    return out;
  }
  /** A qualified name (`Object.metadata`) if the node is one. */
  private qualified(n: Node): string | null {
    if (n.k === 'id') return n.name;
    if (n.k === 'sel' && !n.opt) { const q = this.qualified(n.x); return q === null ? null : `${q}.${n.f}`; }
    return null;
  }
  private member(): Node {
    let x = this.primary();
    for (;;) {
      const t = this.cur;
      if (this.is('.') || this.is('.?')) {
        const opt = t.v === '.?';
        this.i++;
        const f = this.cur;
        if (f.t !== 'id') this.err(`mismatched input ${this.quote(f)} expecting IDENTIFIER`);
        this.i++;
        if (!opt && this.is('(')) {
          this.i++;
          if (MACROS.has(f.v)) {
            const vt = this.cur;
            if (vt.t !== 'id') this.err(`mismatched input ${this.quote(vt)} expecting IDENTIFIER`);
            const args = this.args();
            const vars = f.v === 'map' && args.length === 3 ? args.slice(0, 1) : args.slice(0, -1);
            if (vars.some((a) => a.k !== 'id') || !vars.length) throw new CelSyntaxError(`${f.v}() variable name must be a simple identifier`, this.src, vt.pos);
            const names = vars.map((a) => (a as { name: string }).name);
            const body = args[args.length - 1];
            if (f.v === 'map' ? args.length < 2 || args.length > 3 : args.length !== 2 && !(args.length === 3 && ['all', 'exists'].includes(f.v)))
              throw new CelSyntaxError(`undeclared reference to '${f.v}' (in container '')`, this.src, f.pos);
            if (f.v === 'map' && args.length === 3) x = { k: 'macro', m: 'map', target: x, v: names[0], args: [args[1], args[2]], pos: f.pos };
            else if (names.length === 2) x = { k: 'macro', m: f.v, target: x, v: names[0], v2: names[1], args: [body], pos: f.pos };
            else x = { k: 'macro', m: f.v, target: x, v: names[0], args: [body], pos: f.pos };
          } else x = { k: 'call', f: f.v, target: x, args: this.args(), pos: f.pos };
        } else x = { k: 'sel', x, f: f.v, opt, pos: f.pos };
        continue;
      }
      if (this.is('[') || this.is('[?')) {
        const opt = t.v === '[?';
        this.i++;
        const i = this.expr();
        this.expect(']');
        x = { k: 'idx', x, i, opt, pos: t.pos };
        continue;
      }
      if (this.is('{')) {
        const type = this.qualified(x);
        if (type === null) return x;
        this.i++;
        const fields: [string, Node][] = [];
        if (!this.eat('}')) {
          do {
            const f = this.cur;
            if (f.t !== 'id') this.err(`mismatched input ${this.quote(f)} expecting IDENTIFIER`);
            this.i++;
            this.expect(':');
            fields.push([f.v, this.expr()]);
          } while (this.more('}'));
        }
        x = { k: 'msg', type, fields, pos: t.pos };
        continue;
      }
      return x;
    }
  }
  private primary(): Node {
    const t = this.cur;
    if (t.t === 'num') { this.i++; return { k: 'lit', v: t.num, pos: t.pos }; }
    if (t.t === 'str') { this.i++; return { k: 'lit', v: t.v, pos: t.pos }; }
    if (t.t === 'id') {
      this.i++;
      if (t.v === 'true' || t.v === 'false') return { k: 'lit', v: t.v === 'true', pos: t.pos };
      if (t.v === 'null') return { k: 'lit', v: null, pos: t.pos };
      if (RESERVED.has(t.v)) this.err(`reserved identifier: ${t.v}`, t);
      if (this.is('(')) {
        this.i++;
        const args = this.args();
        if (t.v === 'has') {
          if (args.length !== 1 || args[0].k !== 'sel') throw new CelSyntaxError('invalid argument to has() macro', this.src, t.pos);
          return { k: 'has', x: args[0], pos: t.pos };
        }
        return { k: 'call', f: t.v, args, pos: t.pos };
      }
      return { k: 'id', name: t.v, pos: t.pos };
    }
    if (this.eat('(')) {
      const e = this.expr();
      this.expect(')');
      return e;
    }
    if (this.eat('[')) {
      const items: Node[] = [];
      if (!this.eat(']')) {
        do items.push(this.expr());
        while (this.more(']'));
      }
      return { k: 'list', items, pos: t.pos };
    }
    if (this.eat('{')) {
      const entries: [Node, Node][] = [];
      if (!this.eat('}')) {
        do {
          const key = this.expr();
          this.expect(':');
          entries.push([key, this.expr()]);
        } while (this.more('}'));
      }
      return { k: 'map', entries, pos: t.pos };
    }
    if (this.is('.')) {
      // A leading dot names the root scope: `.object`.
      this.i++;
      return this.primary();
    }
    if (t.t === 'eof') this.err("mismatched input '<EOF>' expecting {'[', '{', '(', '.', '-', '!', 'true', 'false', 'null', NUM_FLOAT, NUM_INT, NUM_UINT, STRING, BYTES, IDENTIFIER}");
    this.err(`mismatched input ${this.quote(t)} expecting {'[', '{', '(', '.', '-', '!', 'true', 'false', 'null', NUM_FLOAT, NUM_INT, NUM_UINT, STRING, BYTES, IDENTIFIER}`);
  }
}

/** Identifiers an expression reads at the top level (not macro variables). */
function freeIds(n: Node, bound: Set<string>, out: { name: string; pos: number }[]): void {
  switch (n.k) {
    case 'id': if (!bound.has(n.name)) out.push({ name: n.name, pos: n.pos }); return;
    case 'lit': return;
    case 'sel': freeIds(n.x, bound, out); return;
    case 'has': freeIds(n.x, bound, out); return;
    case 'idx': freeIds(n.x, bound, out); freeIds(n.i, bound, out); return;
    case 'call': if (n.target) freeIds(n.target, bound, out); n.args.forEach((a) => freeIds(a, bound, out)); return;
    case 'un': freeIds(n.x, bound, out); return;
    case 'bin': freeIds(n.l, bound, out); freeIds(n.r, bound, out); return;
    case 'cond': freeIds(n.c, bound, out); freeIds(n.a, bound, out); freeIds(n.b, bound, out); return;
    case 'list': n.items.forEach((a) => freeIds(a, bound, out)); return;
    case 'map': n.entries.forEach(([a, b]) => { freeIds(a, bound, out); freeIds(b, bound, out); }); return;
    case 'msg': n.fields.forEach(([, v]) => freeIds(v, bound, out)); return;
    case 'macro': {
      freeIds(n.target, bound, out);
      const inner = new Set([...bound, n.v, ...(n.v2 ? [n.v2] : [])]);
      n.args.forEach((a) => freeIds(a, inner, out));
      return;
    }
  }
}

/** Names every expression of an admission policy may use. */
export const POLICY_VARIABLES = ['object', 'oldObject', 'request', 'params', 'namespaceObject', 'authorizer', 'variables'];
/** Type names `optional.of` and friends live under, and message types. */
const GLOBAL_NAMES = new Set(['optional', 'Object', 'JSONPatch', 'int', 'uint', 'double', 'string', 'bool', 'list', 'map', 'null_type', 'type', 'dyn']);

/** Parses an expression; throws CelSyntaxError with the real report on a syntax error or an undeclared variable. */
export function compile(expr: string, declared: string[] = POLICY_VARIABLES): Node {
  const ast = new Parser(lex(expr), expr).parse();
  const free: { name: string; pos: number }[] = [];
  freeIds(ast, new Set(), free);
  const bad = free.find((f) => !declared.includes(f.name) && !GLOBAL_NAMES.has(f.name));
  if (bad) throw new CelSyntaxError(`undeclared reference to '${bad.name}' (in container '')`, expr, bad.pos);
  return ast;
}

// ── evaluation ──

const typeName = (v: unknown): string =>
  v === null || v === undefined ? 'null_type' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'double') : typeof v === 'string' ? 'string' : Array.isArray(v) ? 'list' : v instanceof Optional ? 'optional_type' : 'map';

const isMap = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Optional) && !(v instanceof Message);

function overload(fn: string, ...args: unknown[]): never {
  throw new CelError(`no such overload: ${fn}(${args.map(typeName).join(', ')})`);
}

export function celEquals(a: unknown, b: unknown): boolean {
  if (a instanceof Message) a = a.fields;
  if (b instanceof Message) b = b.fields;
  if (a === b) return true;
  if (a === undefined || b === undefined) return a === b || (a ?? null) === (b ?? null);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => celEquals(x, b[i]));
  if (isMap(a) && isMap(b)) {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => k in b && celEquals(a[k], b[k]));
  }
  return false;
}

function compare(op: string, a: unknown, b: unknown): boolean {
  const ok = (typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string') || (typeof a === 'boolean' && typeof b === 'boolean');
  if (!ok) overload(op === '<' ? '_<_' : op === '<=' ? '_<=_' : op === '>' ? '_>_' : '_>=_', a, b);
  const x = a as number, y = b as number;
  return op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y;
}

function select(v: unknown, f: string): unknown {
  if (v instanceof Message) v = v.fields;
  if (isMap(v)) {
    if (!(f in v) || v[f] === undefined) throw new CelError(`no such key: ${f}`);
    return v[f];
  }
  throw new CelError(`no such key: ${f}`);
}

function index(v: unknown, i: unknown): unknown {
  if (Array.isArray(v)) {
    if (typeof i !== 'number' || !Number.isInteger(i)) overload('_[_]', v, i);
    const n = i as number;
    if (n < 0 || n >= v.length) throw new CelError(`index out of bounds: ${n}`);
    return v[n];
  }
  if (isMap(v)) {
    const k = String(i);
    if (!(k in v) || v[k] === undefined) throw new CelError(`no such key: ${k}`);
    return v[k];
  }
  overload('_[_]', v, i);
}

function size(v: unknown): number {
  if (typeof v === 'string') return [...v].length;
  if (Array.isArray(v)) return v.length;
  if (isMap(v)) return Object.keys(v).length;
  overload('size', v);
}

/** RE2 patterns through JS RegExp: the common syntax is the same; (?i) becomes the i flag. */
function regex(p: string): RegExp {
  let flags = 'u';
  let src = p;
  const m = /^\(\?([a-z]+)\)/.exec(src);
  if (m) {
    if (m[1].includes('i')) flags += 'i';
    if (m[1].includes('s')) flags += 's';
    if (m[1].includes('m')) flags += 'm';
    src = src.slice(m[0].length);
  }
  try {
    return new RegExp(src, flags);
  } catch (e) {
    throw new CelError(`invalid regular expression: ${(e as Error).message}`);
  }
}

function method(name: string, target: unknown, args: unknown[]): unknown {
  if (target instanceof Optional) {
    if (name === 'hasValue') return target.present;
    if (name === 'orValue') return target.present ? target.value : args[0];
    if (name === 'value') { if (!target.present) throw new CelError('optional.none() dereference'); return target.value; }
    if (name === 'or') return target.present ? target : args[0];
    overload(name, target, ...args);
  }
  if (name === 'size' && !args.length) return size(target);
  if (typeof target === 'string') {
    const s = target;
    const a0 = args[0];
    const str = (x: unknown) => (typeof x === 'string' ? x : overload(name, target, ...args));
    switch (name) {
      case 'startsWith': return s.startsWith(str(a0));
      case 'endsWith': return s.endsWith(str(a0));
      case 'contains': return s.includes(str(a0));
      case 'matches': return regex(str(a0)).test(s);
      case 'lowerAscii': return s.replace(/[A-Z]/g, (c) => c.toLowerCase());
      case 'upperAscii': return s.replace(/[a-z]/g, (c) => c.toUpperCase());
      case 'trim': return s.trim();
      case 'indexOf': return s.indexOf(str(a0));
      case 'lastIndexOf': return s.lastIndexOf(str(a0));
      case 'replace': return args.length > 2 ? s.split(str(a0)).slice(0, (args[2] as number) + 1).join(str(args[1])) + s.split(str(a0)).slice((args[2] as number) + 1).map((p) => str(a0) + p).join('') : s.split(str(a0)).join(str(args[1]));
      case 'split': return s.split(str(a0));
      case 'substring': return [...s].slice(a0 as number, args.length > 1 ? (args[1] as number) : undefined).join('');
      case 'charAt': return [...s][a0 as number] ?? '';
    }
  }
  if (Array.isArray(target)) {
    switch (name) {
      case 'join': return target.map((x) => (typeof x === 'string' ? x : overload('join', target))).join(args.length ? String(args[0]) : '');
      case 'isSorted': return target.every((x, i) => i === 0 || compare('<=', target[i - 1], x));
      case 'sum': return target.reduce((s: number, x) => s + (x as number), 0);
      case 'min': return target.length ? target.reduce((m, x) => (compare('<', x, m) ? x : m)) : overload('min', target);
      case 'max': return target.length ? target.reduce((m, x) => (compare('>', x, m) ? x : m)) : overload('max', target);
      case 'indexOf': return target.findIndex((x) => celEquals(x, args[0]));
    }
  }
  overload(name, target, ...args);
}

function func(name: string, args: unknown[]): unknown {
  const [a] = args;
  switch (name) {
    case 'size': return size(a);
    case 'int': {
      if (typeof a === 'number') return Math.trunc(a);
      if (typeof a === 'string' && /^[+-]?\d+$/.test(a)) return Number(a);
      if (typeof a === 'string') throw new CelError(`cannot convert string '${a}' to int`);
      return overload('int', a);
    }
    case 'uint': return typeof a === 'number' && a >= 0 ? Math.trunc(a) : overload('uint', a);
    case 'double': return typeof a === 'number' ? a : typeof a === 'string' && !Number.isNaN(Number(a)) ? Number(a) : overload('double', a);
    case 'string': return typeof a === 'string' ? a : typeof a === 'number' || typeof a === 'boolean' ? String(a) : overload('string', a);
    case 'bool': return typeof a === 'boolean' ? a : a === 'true' ? true : a === 'false' ? false : overload('bool', a);
    case 'dyn': return a;
    case 'type': return typeName(a);
    case 'matches': return regex(String(args[1])).test(String(a));
  }
  throw new CelError(`no such overload: ${name}`);
}

type Scope = Record<string, unknown>;

/** Evaluates a compiled expression; throws CelError with cel-go's text when it fails. */
export function evaluate(n: Node, scope: Scope): unknown {
  const ev = (x: Node, s: Scope = scope) => evaluate(x, s);
  switch (n.k) {
    case 'lit': return n.v;
    case 'id': {
      if (n.name in scope) return scope[n.name];
      throw new CelError(`no such attribute: ${n.name}`);
    }
    case 'sel': {
      // Qualified names such as optional.none() are calls, handled below.
      const x = ev(n.x);
      if (x instanceof Optional) {
        if (!x.present) return x;
        const inner = x.value instanceof Message ? x.value.fields : x.value;
        if (isMap(inner) && !(n.f in inner)) return new Optional(false);
        return new Optional(true, select(inner, n.f));
      }
      if (n.opt) {
        const inner = x instanceof Message ? x.fields : x;
        if (isMap(inner)) return n.f in inner && inner[n.f] !== undefined ? new Optional(true, inner[n.f]) : new Optional(false);
        if (inner === null || inner === undefined) return new Optional(false);
      }
      if (typeof x === 'function') return (x as (f: string) => unknown)(n.f);
      return select(x, n.f);
    }
    case 'has': {
      const sel = n.x as Extract<Node, { k: 'sel' }>;
      const x = ev(sel.x);
      const inner = x instanceof Message ? x.fields : x;
      if (isMap(inner)) return sel.f in inner && inner[sel.f] !== undefined && inner[sel.f] !== null;
      if (inner === null || inner === undefined) throw new CelError(`no such key: ${sel.f}`);
      return overload('has', inner);
    }
    case 'idx': {
      const x = ev(n.x);
      const i = ev(n.i);
      if (n.opt || x instanceof Optional) {
        const base = x instanceof Optional ? (x.present ? x.value : undefined) : x;
        if (base === undefined) return new Optional(false);
        try { return new Optional(true, index(base, i)); } catch { return new Optional(false); }
      }
      return index(x, i);
    }
    case 'un': {
      const x = ev(n.x);
      if (n.op === '!') return typeof x === 'boolean' ? !x : overload('!_', x);
      return typeof x === 'number' ? -x : overload('-_', x);
    }
    case 'bin': {
      if (n.op === '&&' || n.op === '||') {
        // CEL's logic absorbs errors: false && error is false, true || error is true, in any order.
        const decisive = n.op === '||';
        let lv: unknown, le: unknown, rv: unknown, re: unknown;
        try { lv = ev(n.l); } catch (e) { le = e; }
        if (lv === decisive) return decisive;
        try { rv = ev(n.r); } catch (e) { re = e; }
        if (rv === decisive) return decisive;
        if (le) throw le;
        if (re) throw re;
        if (typeof lv !== 'boolean' || typeof rv !== 'boolean') overload(n.op === '&&' ? '_&&_' : '_||_', lv, rv);
        return !decisive;
      }
      const l = ev(n.l);
      const r = ev(n.r);
      switch (n.op) {
        case '==': return celEquals(l, r);
        case '!=': return !celEquals(l, r);
        case '<': case '<=': case '>': case '>=': return compare(n.op, l, r);
        case 'in': {
          if (Array.isArray(r)) return r.some((x) => celEquals(x, l));
          if (isMap(r)) return typeof l === 'string' && l in r;
          return overload('@in', l, r);
        }
        case '+': {
          if (typeof l === 'number' && typeof r === 'number') return l + r;
          if (typeof l === 'string' && typeof r === 'string') return l + r;
          if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
          return overload('_+_', l, r);
        }
        case '-': return typeof l === 'number' && typeof r === 'number' ? l - r : overload('_-_', l, r);
        case '*': return typeof l === 'number' && typeof r === 'number' ? l * r : overload('_*_', l, r);
        case '/': {
          if (typeof l !== 'number' || typeof r !== 'number') return overload('_/_', l, r);
          const whole = Number.isInteger(l) && Number.isInteger(r);
          if (whole && r === 0) throw new CelError('division by zero');
          return whole ? Math.trunc(l / r) : l / r;
        }
        case '%': {
          if (typeof l !== 'number' || typeof r !== 'number') return overload('_%_', l, r);
          if (r === 0) throw new CelError('modulus by zero');
          return l % r;
        }
      }
      throw new CelError(`unknown operator ${n.op}`);
    }
    case 'cond': {
      const c = ev(n.c);
      if (typeof c !== 'boolean') overload('_?_:_', c);
      return c ? ev(n.a) : ev(n.b);
    }
    case 'list': return n.items.map((x) => ev(x));
    case 'map': {
      const out: Record<string, unknown> = {};
      for (const [k, v] of n.entries) {
        const key = ev(k);
        if (typeof key !== 'string' && typeof key !== 'number' && typeof key !== 'boolean') overload('map', key);
        if (String(key) in out) throw new CelError(`Failed with repeated key: ${String(key)}`);
        out[String(key)] = ev(v);
      }
      return out;
    }
    case 'msg': {
      const fields: Record<string, unknown> = {};
      for (const [f, v] of n.fields) {
        const val = ev(v);
        // An optional field initialiser that is none leaves the field unset.
        if (val instanceof Optional) { if (val.present) fields[f] = val.value; continue; }
        fields[f] = val;
      }
      return new Message(n.type, fields);
    }
    case 'call': {
      if (n.target) {
        // optional.of(x), optional.none(), optional.ofNonZeroValue(x)
        if (n.target.k === 'id' && n.target.name === 'optional' && !('optional' in scope)) {
          const args = n.args.map((a) => ev(a));
          if (n.f === 'none') return new Optional(false);
          if (n.f === 'of') return new Optional(true, args[0]);
          if (n.f === 'ofNonZeroValue') return new Optional(!(args[0] === '' || args[0] === 0 || args[0] === false || args[0] === null || (Array.isArray(args[0]) && !args[0].length) || (isMap(args[0]) && !Object.keys(args[0]).length)), args[0]);
        }
        const target = ev(n.target);
        // An optional's `or` and `orValue` take an argument that may fail only when used.
        if (target instanceof Optional && (n.f === 'orValue' || n.f === 'or')) return target.present ? (n.f === 'or' ? target : target.value) : ev(n.args[0]);
        return method(n.f, target, n.args.map((a) => ev(a)));
      }
      return func(n.f, n.args.map((a) => ev(a)));
    }
    case 'macro': {
      const range = ev(n.target);
      const items: [unknown, unknown][] = Array.isArray(range) ? range.map((v, i) => [i, v]) : isMap(range) ? Object.keys(range).map((k) => [k, range[k]]) : overload(n.m, range);
      // One variable: the element of a list, the key of a map; two: index or key, then the value.
      const bind = ([k, v]: [unknown, unknown]): Scope => (n.v2 ? { ...scope, [n.v]: k, [n.v2]: v } : { ...scope, [n.v]: Array.isArray(range) ? v : k });
      const body = n.args[n.args.length - 1];
      switch (n.m) {
        case 'all':
        case 'exists': {
          const decisive = n.m === 'exists';
          let err: unknown;
          for (const it of items) {
            let r: unknown;
            try { r = ev(body, bind(it)); } catch (e) { err ??= e; continue; }
            if (typeof r !== 'boolean') overload(n.m, r);
            if (r === decisive) return decisive;
          }
          if (err) throw err;
          return !decisive;
        }
        case 'exists_one': {
          let count = 0;
          for (const it of items) {
            const r = ev(body, bind(it));
            if (typeof r !== 'boolean') overload(n.m, r);
            if (r) count++;
          }
          return count === 1;
        }
        case 'map': {
          if (n.args.length === 2) return items.filter((it) => ev(n.args[0], bind(it)) === true).map((it) => ev(n.args[1], bind(it)));
          return items.map((it) => ev(body, bind(it)));
        }
        case 'filter': return items.filter((it) => ev(body, bind(it)) === true).map(([k, v]) => (Array.isArray(range) ? v : k));
      }
      throw new CelError(`unknown macro ${n.m}`);
    }
  }
}

/** A Message or Optional as a plain JSON value (for the object a mutation produces). */
export function plain(v: unknown): unknown {
  if (v instanceof Message) return Object.fromEntries(Object.entries(v.fields).map(([k, x]) => [k, plain(x)]));
  if (v instanceof Optional) return v.present ? plain(v.value) : undefined;
  if (Array.isArray(v)) return v.map(plain);
  if (isMap(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
}

/** Compiles and evaluates in one step (tests, the `variables` of a policy). */
export function celEval(expr: string, scope: Scope = {}, declared?: string[]): unknown {
  return evaluate(compile(expr, declared ?? Object.keys(scope)), scope);
}

// ── CRD validation rules (x-kubernetes-validations) ──

/** CEL keywords a property name may not be used as; a rule names such a property `__name__`. */
const ESCAPED_WORDS = new Set(['true', 'false', 'null', 'in', 'as', 'break', 'const', 'continue', 'else', 'for', 'function', 'if', 'import', 'let', 'loop', 'package', 'namespace', 'return', 'var', 'void', 'while']);

/** A property name as a CRD rule writes it (Kubernetes' CEL escaping: `__namespace__`, `__dash__`, `__dot__`, `__slash__`, `__underscores__`). */
export function escapeProperty(k: string): string {
  if (ESCAPED_WORDS.has(k)) return `__${k}__`;
  return k.replace(/__/g, '__underscores__').replace(/\./g, '__dot__').replace(/-/g, '__dash__').replace(/\//g, '__slash__');
}

/** A JSON value with its object keys escaped, as a rule sees `self`. */
export function escapeKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(escapeKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [escapeProperty(k), escapeKeys(x)]));
  return v;
}

/** Does a rule compare with the old object (a transition rule, checked on updates only)? */
export const isTransitionRule = (rule: string) => /\boldSelf\b/.test(rule);

/** Evaluates a CRD rule with `self` (and `oldSelf`); true when it holds. Throws CelError or CelSyntaxError. */
export function evalRule(rule: string, self: unknown, oldSelf?: unknown): boolean {
  const scope: Scope = isTransitionRule(rule) ? { self: escapeKeys(self), oldSelf: escapeKeys(oldSelf) } : { self: escapeKeys(self) };
  return evaluate(compile(rule, ['self', 'oldSelf']), scope) === true;
}

/** The value as the API server quotes it in a field error: scalars as JSON, objects and lists left out. */
const quoted = (v: unknown) => (v !== null && typeof v === 'object' ? '' : `${JSON.stringify(v)}: `);

/**
 * The CEL validation errors of a value against its schema node and the
 * nodes below it, in the API server's wording (Kubernetes 1.37):
 * `<path>: Invalid value: "<scalar>": <message>`, without the value for an
 * object or a list. A rule that cannot be evaluated lets the value pass.
 */
export function celErrors(schema: Record<string, any> | undefined, v: unknown, old: unknown, hasOld: boolean, path: string, errs: string[]): void {
  if (!schema || v === undefined) return;
  for (const r of (schema['x-kubernetes-validations'] ?? []) as { rule: string; message?: string }[]) {
    if (isTransitionRule(r.rule) && (!hasOld || old === undefined)) continue;
    let ok = true;
    try {
      ok = evalRule(r.rule, v, old);
    } catch (e) {
      if (!(e instanceof CelError || e instanceof CelSyntaxError)) throw e;
    }
    if (!ok) errs.push(`${path}: Invalid value: ${quoted(v)}${r.message ?? `failed rule: ${r.rule}`}`);
  }
  if (v && typeof v === 'object' && !Array.isArray(v) && schema.properties) {
    for (const [k, sub] of Object.entries(schema.properties as Record<string, any>)) {
      const o = old && typeof old === 'object' ? (old as Record<string, unknown>)[k] : undefined;
      celErrors(sub, (v as Record<string, unknown>)[k], o, hasOld && o !== undefined, `${path}.${k}`, errs);
    }
  }
}
