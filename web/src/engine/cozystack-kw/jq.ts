// jq for the lab terminal: the filters a platform operator types after
// `kubectl … -o json |` or on a saved file, such as `.data["super-admin.conf"]`,
// `.items[] | select(.status.phase != "Running") | .metadata.name`, `keys`,
// `length`, `-r`, `@base64d`, `to_entries`, `map(…)`, `del(.metadata.managedFields)`.
//
// The language follows the jq 1.7 manual (https://jqlang.github.io/jq/manual/v1.7/):
// paths and iteration, pipes and commas, literals, array and object
// construction, string interpolation and formats, arithmetic and comparison
// with jq's ordering of types, `and`/`or`/`not`, `//`, `if`, `try`/`catch`
// and `?`, `reduce`, `foreach`, `as` bindings with destructuring, path
// expressions with `=`, `|=` and the arithmetic updates, and the builtins
// listed in BUILTINS. Messages, exit codes and output formatting are jq's:
// «jq: error (at <stdin>:N): Cannot index string with "foo"» and exit 5 for a
// runtime error, «… is not defined at <top-level>, line 1:» and exit 3 for a
// compile error, «jq: parse error: Invalid numeric literal at line 1, column 5»
// and exit 2 for input that is not JSON (a table piped into jq). What this jq
// leaves out — function definitions, `label`/`break`, `input`/`inputs`, `limit`
// on infinite generators, `$__loc__`, SQL-style and date-format builtins — is
// refused in jq's style with a message that says this terminal's jq lacks it,
// never with a wrong answer.

import { bi, t } from '../../core/i18n';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Path = (string | number | { start: number | null; end: number | null })[];

/** A runtime error: catchable by `try` and `?`; `value` is what error/1 raised. */
class JqError extends Error {
  constructor(message: string, readonly value: Json = message) { super(message); }
}
/** A compile error (syntax, unknown function or variable, unsupported feature): exit 3. */
class JqCompileError extends Error {}

// ── Lexer ────────────────────────────────────────────────────────────────────

type Tok =
  | { k: 'field'; v: string; at: number }
  | { k: 'ident'; v: string; at: number }
  | { k: 'var'; v: string; at: number }
  | { k: 'num'; v: number; at: number }
  | { k: 'str'; parts: (string | Ast)[]; at: number }
  | { k: 'format'; v: string; at: number }
  | { k: 'op'; v: string; at: number }
  | { k: 'eof'; at: number };

const OPS = ['?//', '|=', '+=', '-=', '*=', '/=', '%=', '//=', '==', '!=', '<=', '>=', '//', '..', '|', ',', '+', '-', '*', '/', '%', '=', '<', '>', '(', ')', '[', ']', '{', '}', ':', ';', '?', '.'];
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*(?:::[A-Za-z_][A-Za-z0-9_]*)*/;

function lex(src: string, from = 0, stopAtClose = false): { toks: Tok[]; end: number } {
  const toks: Tok[] = [];
  let i = from;
  let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '"') { const s = lexString(src, i); toks.push({ k: 'str', parts: s.parts, at: i }); i = s.end; continue; }
    if (c === '.' && /[A-Za-z_]/.test(src[i + 1] ?? '')) { const m = IDENT.exec(src.slice(i + 1))!; toks.push({ k: 'field', v: m[0], at: i }); i += 1 + m[0].length; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i))!;
      toks.push({ k: 'num', v: Number(m[0]), at: i }); i += m[0].length; continue;
    }
    if (c === '$') {
      const m = IDENT.exec(src.slice(i + 1));
      if (!m) throw new JqCompileError(`syntax error, unexpected '$'`);
      toks.push({ k: 'var', v: m[0], at: i }); i += 1 + m[0].length; continue;
    }
    if (c === '@') {
      const m = /^[A-Za-z0-9_]+/.exec(src.slice(i + 1));
      if (!m) throw new JqCompileError(`syntax error, unexpected '@'`);
      toks.push({ k: 'format', v: m[0], at: i }); i += 1 + m[0].length; continue;
    }
    const id = IDENT.exec(src.slice(i));
    if (id) { toks.push({ k: 'ident', v: id[0], at: i }); i += id[0].length; continue; }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new JqCompileError(`syntax error, unexpected INVALID_CHARACTER (Unix shell quoting issues?)`);
    if (stopAtClose) {
      if (op === '(') depth++;
      if (op === ')') { if (depth === 0) return { toks, end: i }; depth--; }
    }
    toks.push({ k: 'op', v: op, at: i });
    i += op.length;
  }
  if (stopAtClose) throw new JqCompileError('syntax error, unexpected end of file');
  toks.push({ k: 'eof', at: i });
  return { toks, end: i };
}

function lexString(src: string, start: number): { parts: (string | Ast)[]; end: number } {
  const parts: (string | Ast)[] = [];
  let buf = '';
  let i = start + 1;
  while (i < src.length) {
    const c = src[i];
    if (c === '"') { parts.push(buf); return { parts, end: i + 1 }; }
    if (c !== '\\') { buf += c; i++; continue; }
    const e = src[i + 1];
    if (e === '(') {
      const inner = lex(src, i + 2, true);
      parts.push(buf);
      buf = '';
      parts.push(new Parser([...inner.toks, { k: 'eof', at: inner.end }]).program());
      i = inner.end + 1;
      continue;
    }
    const simple: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
    if (e in simple) { buf += simple[e]; i += 2; continue; }
    if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) { buf += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; continue; }
    throw new JqCompileError(`syntax error, invalid escape at line 1`);
  }
  throw new JqCompileError('syntax error, unexpected end of file, expecting QQSTRING_TEXT or QQSTRING_INTERP_START or QQSTRING_END');
}

// ── Parser ───────────────────────────────────────────────────────────────────

type Pattern = { k: 'var'; name: string } | { k: 'array'; items: Pattern[] } | { k: 'object'; entries: { key: Ast | string; varName?: string; pat?: Pattern }[] };

type Ast =
  | { t: 'identity' }
  | { t: 'recurse' }
  | { t: 'lit'; v: Json }
  | { t: 'str'; parts: (string | Ast)[]; format?: string }
  | { t: 'format'; name: string }
  | { t: 'index'; target: Ast; key: Ast }
  | { t: 'slice'; target: Ast; from: Ast | null; to: Ast | null }
  | { t: 'iterate'; target: Ast }
  | { t: 'try'; body: Ast; handler: Ast | null }
  | { t: 'pipe'; l: Ast; r: Ast }
  | { t: 'comma'; l: Ast; r: Ast }
  | { t: 'neg'; e: Ast }
  | { t: 'bin'; op: string; l: Ast; r: Ast }
  | { t: 'and' | 'or' | 'alt'; l: Ast; r: Ast }
  | { t: 'assign'; op: string; l: Ast; r: Ast }
  | { t: 'array'; e: Ast | null }
  | { t: 'object'; entries: { key: Ast; value: Ast }[] }
  | { t: 'if'; cond: Ast; then: Ast; elifs: { cond: Ast; then: Ast }[]; else: Ast | null }
  | { t: 'as'; source: Ast; pat: Pattern; body: Ast }
  | { t: 'reduce'; source: Ast; pat: Pattern; init: Ast; update: Ast }
  | { t: 'foreach'; source: Ast; pat: Pattern; init: Ast; update: Ast; extract: Ast | null }
  | { t: 'var'; name: string }
  | { t: 'call'; name: string; args: Ast[] };

const KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'end', 'as', 'reduce', 'foreach', 'try', 'catch', 'and', 'or', 'not', 'def', 'label', 'import', 'include', '__loc__']);
const ASSIGN = new Set(['=', '|=', '+=', '-=', '*=', '/=', '%=', '//=']);

class Parser {
  private i = 0;
  constructor(private toks: Tok[]) {}
  private peek(): Tok { return this.toks[this.i]; }
  private next(): Tok { return this.toks[this.i++]; }
  private isOp(v: string): boolean { const p = this.peek(); return p.k === 'op' && p.v === v; }
  private isWord(v: string): boolean { const p = this.peek(); return p.k === 'ident' && p.v === v; }
  private unexpected(): never {
    const p = this.peek();
    const what = p.k === 'eof' ? 'end of file' : p.k === 'op' ? `'${p.v}'` : p.k === 'ident' ? (KEYWORDS.has(p.v) ? p.v : 'IDENT') : p.k === 'num' ? 'LITERAL' : p.k === 'str' ? 'QQSTRING_START' : p.k === 'field' ? 'FIELD' : p.k === 'var' ? '$IDENT' : 'FORMAT';
    throw new JqCompileError(`syntax error, unexpected ${what}`);
  }
  private expectOp(v: string): void { if (!this.isOp(v)) this.unexpected(); this.i++; }
  private expectWord(v: string): void { if (!this.isWord(v)) this.unexpected(); this.i++; }

  program(): Ast {
    if (this.isWord('def')) throw new JqCompileError(`function definitions (def) are not supported by this terminal's jq`);
    const e = this.pipe();
    if (this.peek().k !== 'eof') this.unexpected();
    return e;
  }

  pipe(noComma = false): Ast {
    if (this.isWord('def')) throw new JqCompileError(`function definitions (def) are not supported by this terminal's jq`);
    if (this.isWord('label')) throw new JqCompileError(`label and break are not supported by this terminal's jq`);
    const l = noComma ? this.alt() : this.comma();
    if (this.isOp('|')) { this.i++; return { t: 'pipe', l, r: this.pipe(noComma) }; }
    return l;
  }
  private comma(): Ast {
    let l = this.alt();
    while (this.isOp(',')) { this.i++; l = { t: 'comma', l, r: this.alt() }; }
    return l;
  }
  private alt(): Ast {
    const l = this.assign();
    if (this.isOp('//')) { this.i++; return { t: 'alt', l, r: this.alt() }; }
    if (this.isOp('?//')) throw new JqCompileError(`destructuring alternatives (?//) are not supported by this terminal's jq`);
    return l;
  }
  private assign(): Ast {
    const l = this.or();
    const p = this.peek();
    if (p.k === 'op' && ASSIGN.has(p.v)) { this.i++; return { t: 'assign', op: p.v, l, r: this.alt() }; }
    return l;
  }
  private or(): Ast {
    let l = this.and();
    while (this.isWord('or')) { this.i++; l = { t: 'or', l, r: this.and() }; }
    return l;
  }
  private and(): Ast {
    let l = this.cmp();
    while (this.isWord('and')) { this.i++; l = { t: 'and', l, r: this.cmp() }; }
    return l;
  }
  private cmp(): Ast {
    const l = this.add();
    const p = this.peek();
    if (p.k === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(p.v)) {
      this.i++;
      const r = this.add();
      const q = this.peek();
      if (q.k === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(q.v)) this.unexpected();
      return { t: 'bin', op: p.v, l, r };
    }
    return l;
  }
  private add(): Ast {
    let l = this.mul();
    for (;;) {
      const p = this.peek();
      if (p.k === 'op' && (p.v === '+' || p.v === '-')) { this.i++; l = { t: 'bin', op: p.v, l, r: this.mul() }; } else return l;
    }
  }
  private mul(): Ast {
    let l = this.unary();
    for (;;) {
      const p = this.peek();
      if (p.k === 'op' && (p.v === '*' || p.v === '/' || p.v === '%')) { this.i++; l = { t: 'bin', op: p.v, l, r: this.unary() }; } else return l;
    }
  }
  private unary(): Ast {
    if (this.isOp('-')) { this.i++; return { t: 'neg', e: this.unary() }; }
    return this.postfix();
  }

  /** A term with its suffixes, and `as $x | body` after it. */
  private postfix(allowAs = true): Ast {
    let e = this.term();
    for (;;) {
      const p = this.peek();
      if (p.k === 'field') { this.i++; e = { t: 'index', target: e, key: { t: 'lit', v: p.v } }; continue; }
      if (p.k === 'op' && p.v === '.' && this.toks[this.i + 1]?.k === 'str') { this.i++; const s = this.next() as Extract<Tok, { k: 'str' }>; e = { t: 'index', target: e, key: { t: 'str', parts: s.parts } }; continue; }
      if (p.k === 'op' && p.v === '.' && this.toks[this.i + 1]?.k === 'op' && (this.toks[this.i + 1] as { v: string }).v === '[') { this.i++; continue; }
      if (p.k === 'op' && p.v === '[') { e = this.bracket(e); continue; }
      if (p.k === 'op' && p.v === '?') { this.i++; e = { t: 'try', body: e, handler: null }; continue; }
      break;
    }
    if (allowAs && this.isWord('as')) {
      this.i++;
      const pat = this.pattern();
      this.expectOp('|');
      return { t: 'as', source: e, pat, body: this.pipe() };
    }
    return e;
  }

  private bracket(target: Ast): Ast {
    this.expectOp('[');
    if (this.isOp(']')) { this.i++; return { t: 'iterate', target }; }
    if (this.isOp(':')) { this.i++; const to = this.pipe(); this.expectOp(']'); return { t: 'slice', target, from: null, to }; }
    const key = this.pipe();
    if (this.isOp(':')) {
      this.i++;
      if (this.isOp(']')) { this.i++; return { t: 'slice', target, from: key, to: null }; }
      const to = this.pipe();
      this.expectOp(']');
      return { t: 'slice', target, from: key, to };
    }
    this.expectOp(']');
    return { t: 'index', target, key };
  }

  private pattern(): Pattern {
    const p = this.peek();
    if (p.k === 'var') { this.i++; return { k: 'var', name: p.v }; }
    if (this.isOp('[')) {
      this.i++;
      const items: Pattern[] = [];
      if (!this.isOp(']')) for (;;) { items.push(this.pattern()); if (this.isOp(',')) { this.i++; continue; } break; }
      this.expectOp(']');
      return { k: 'array', items };
    }
    if (this.isOp('{')) {
      this.i++;
      const entries: { key: Ast | string; varName?: string; pat?: Pattern }[] = [];
      for (;;) {
        const q = this.peek();
        if (q.k === 'var') { this.i++; entries.push({ key: q.v, varName: q.v, ...(this.isOp(':') ? (this.i++, { pat: this.pattern() }) : {}) }); }
        else {
          let key: Ast | string;
          if (q.k === 'ident') { this.i++; key = q.v; }
          else if (q.k === 'str') { this.i++; key = { t: 'str', parts: q.parts }; }
          else if (this.isOp('(')) { this.i++; key = this.pipe(); this.expectOp(')'); }
          else this.unexpected();
          this.expectOp(':');
          entries.push({ key, pat: this.pattern() });
        }
        if (this.isOp(',')) { this.i++; continue; }
        break;
      }
      this.expectOp('}');
      return { k: 'object', entries };
    }
    this.unexpected();
  }

  private term(): Ast {
    const p = this.next();
    switch (p.k) {
      case 'num': return { t: 'lit', v: p.v };
      case 'str': return { t: 'str', parts: p.parts };
      case 'field': return { t: 'index', target: { t: 'identity' }, key: { t: 'lit', v: p.v } };
      case 'var':
        if (p.v === '__loc__') throw new JqCompileError(`$__loc__ is not supported by this terminal's jq`);
        return { t: 'var', name: p.v };
      case 'format': {
        const s = this.peek();
        if (s.k === 'str') { this.i++; return { t: 'str', parts: s.parts, format: p.v }; }
        return { t: 'format', name: p.v };
      }
      case 'op':
        if (p.v === '.') {
          const s = this.peek();
          if (s.k === 'str') { this.i++; return { t: 'index', target: { t: 'identity' }, key: { t: 'str', parts: s.parts } }; }
          return { t: 'identity' };
        }
        if (p.v === '..') return { t: 'recurse' };
        if (p.v === '(') { const e = this.pipe(); this.expectOp(')'); return e; }
        if (p.v === '[') {
          if (this.isOp(']')) { this.i++; return { t: 'array', e: null }; }
          const e = this.pipe();
          this.expectOp(']');
          return { t: 'array', e };
        }
        if (p.v === '{') return this.object();
        if (p.v === '-') return { t: 'neg', e: this.postfix() };
        this.i--;
        this.unexpected();
      // eslint-disable-next-line no-fallthrough
      case 'ident': {
        switch (p.v) {
          case 'if': return this.ifExpr();
          case 'try': {
            const body = this.postfix(false);
            if (this.isWord('catch')) { this.i++; return { t: 'try', body, handler: this.postfix(false) }; }
            return { t: 'try', body, handler: null };
          }
          case 'reduce': {
            const source = this.postfix(false);
            this.expectWord('as');
            const pat = this.pattern();
            this.expectOp('(');
            const init = this.pipe();
            this.expectOp(';');
            const update = this.pipe();
            this.expectOp(')');
            return { t: 'reduce', source, pat, init, update };
          }
          case 'foreach': {
            const source = this.postfix(false);
            this.expectWord('as');
            const pat = this.pattern();
            this.expectOp('(');
            const init = this.pipe();
            this.expectOp(';');
            const update = this.pipe();
            let extract: Ast | null = null;
            if (this.isOp(';')) { this.i++; extract = this.pipe(); }
            this.expectOp(')');
            return { t: 'foreach', source, pat, init, update, extract };
          }
          case 'def': throw new JqCompileError(`function definitions (def) are not supported by this terminal's jq`);
          case 'label': throw new JqCompileError(`label and break are not supported by this terminal's jq`);
          case 'import': case 'include': throw new JqCompileError(`modules (${p.v}) are not supported by this terminal's jq`);
          case 'then': case 'elif': case 'else': case 'end': case 'as': case 'catch': case 'and': case 'or':
            this.i--;
            this.unexpected();
        }
        if (p.v === 'true' || p.v === 'false') return { t: 'lit', v: p.v === 'true' };
        if (p.v === 'null') return { t: 'lit', v: null };
        const args: Ast[] = [];
        if (this.isOp('(')) {
          this.i++;
          for (;;) { args.push(this.pipe()); if (this.isOp(';')) { this.i++; continue; } break; }
          this.expectOp(')');
        }
        return { t: 'call', name: p.v, args };
      }
    }
    this.i--;
    this.unexpected();
  }

  private ifExpr(): Ast {
    const cond = this.pipe();
    this.expectWord('then');
    const then = this.pipe();
    const elifs: { cond: Ast; then: Ast }[] = [];
    let other: Ast | null = null;
    for (;;) {
      if (this.isWord('elif')) { this.i++; const c = this.pipe(); this.expectWord('then'); elifs.push({ cond: c, then: this.pipe() }); continue; }
      if (this.isWord('else')) { this.i++; other = this.pipe(); }
      break;
    }
    this.expectWord('end');
    return { t: 'if', cond, then, elifs, else: other };
  }

  private object(): Ast {
    const entries: { key: Ast; value: Ast }[] = [];
    if (this.isOp('}')) { this.i++; return { t: 'object', entries }; }
    for (;;) {
      const p = this.next();
      let key: Ast;
      let value: Ast | null = null;
      if (p.k === 'ident') { key = { t: 'lit', v: p.v }; if (!this.isOp(':')) value = { t: 'index', target: { t: 'identity' }, key }; }
      else if (p.k === 'var') { key = { t: 'lit', v: p.v }; if (!this.isOp(':')) value = { t: 'var', name: p.v }; }
      else if (p.k === 'str') { key = { t: 'str', parts: p.parts }; if (!this.isOp(':')) value = { t: 'index', target: { t: 'identity' }, key }; }
      else if (p.k === 'num') { key = { t: 'lit', v: p.v }; }
      else if (p.k === 'format') { key = { t: 'format', name: p.v }; if (!this.isOp(':')) value = { t: 'pipe', l: { t: 'identity' }, r: key }; }
      else if (p.k === 'op' && p.v === '(') { key = this.pipe(); this.expectOp(')'); }
      else { this.i--; this.unexpected(); }
      if (!value) { this.expectOp(':'); value = this.pipe(true); }
      entries.push({ key, value });
      if (this.isOp(',')) { this.i++; continue; }
      break;
    }
    this.expectOp('}');
    return { t: 'object', entries };
  }
}

// ── Values ───────────────────────────────────────────────────────────────────

const typeOf = (v: Json): string => v === null ? 'null' : typeof v === 'boolean' ? 'boolean' : typeof v === 'number' ? 'number' : typeof v === 'string' ? 'string' : Array.isArray(v) ? 'array' : 'object';
/** jq's «type (value)» with the value cut to 11 characters, as in its error messages. */
function desc(v: Json): string {
  const s = JSON.stringify(v) ?? 'null';
  return `${typeOf(v)} (${s.length > 11 ? `${s.slice(0, 10)}...` : s})`;
}
const truthy = (v: Json) => v !== null && v !== false;
const ORDER = ['null', 'boolean', 'number', 'string', 'array', 'object'];

/** jq's total order: null < false < true < numbers < strings < arrays < objects (manual, «sort»). */
function compare(a: Json, b: Json): number {
  const ta = typeOf(a), tb = typeOf(b);
  if (ta !== tb) return ORDER.indexOf(ta) - ORDER.indexOf(tb);
  if (a === null) return 0;
  if (typeof a === 'boolean') return Number(a) - Number(b as boolean);
  if (typeof a === 'number') return a < (b as number) ? -1 : a > (b as number) ? 1 : 0;
  if (typeof a === 'string') return a < (b as string) ? -1 : a > (b as string) ? 1 : 0;
  if (Array.isArray(a)) {
    const bb = b as Json[];
    for (let i = 0; i < Math.min(a.length, bb.length); i++) { const c = compare(a[i], bb[i]); if (c) return c; }
    return a.length - bb.length;
  }
  const oa = a as Record<string, Json>, ob = b as Record<string, Json>;
  const ka = Object.keys(oa).sort(), kb = Object.keys(ob).sort();
  const c = compare(ka, kb);
  if (c) return c;
  for (const k of ka) { const d = compare(oa[k], ob[k]); if (d) return d; }
  return 0;
}

function add(a: Json, b: Json): Json {
  if (a === null) return b;
  if (b === null) return a;
  if (typeof a === 'number' && typeof b === 'number') return a + b;
  if (typeof a === 'string' && typeof b === 'string') return a + b;
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  if (typeOf(a) === 'object' && typeOf(b) === 'object') return { ...(a as object), ...(b as object) } as Json;
  throw new JqError(`${desc(a)} and ${desc(b)} cannot be added`);
}
function deepMerge(a: Record<string, Json>, b: Record<string, Json>): Record<string, Json> {
  const out: Record<string, Json> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = typeOf(out[k]) === 'object' && typeOf(v) === 'object' ? deepMerge(out[k] as Record<string, Json>, v as Record<string, Json>) : v;
  return out;
}
function arith(op: string, a: Json, b: Json): Json {
  switch (op) {
    case '+': return add(a, b);
    case '-':
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      if (Array.isArray(a) && Array.isArray(b)) return a.filter((x) => !b.some((y) => compare(x, y) === 0));
      throw new JqError(`${desc(a)} and ${desc(b)} cannot be subtracted`);
    case '*':
      if (typeof a === 'number' && typeof b === 'number') return a * b;
      if (typeof a === 'string' && typeof b === 'number') return b <= 0 ? null : a.repeat(Math.ceil(b));
      if (typeof a === 'number' && typeof b === 'string') return a <= 0 ? null : b.repeat(Math.ceil(a));
      if (typeOf(a) === 'object' && typeOf(b) === 'object') return deepMerge(a as Record<string, Json>, b as Record<string, Json>);
      throw new JqError(`${desc(a)} and ${desc(b)} cannot be multiplied`);
    case '/':
      if (typeof a === 'number' && typeof b === 'number') {
        if (b === 0) throw new JqError(`${desc(a)} and ${desc(b)} cannot be divided because the divisor is zero`);
        return a / b;
      }
      if (typeof a === 'string' && typeof b === 'string') return splitStr(a, b);
      throw new JqError(`${desc(a)} and ${desc(b)} cannot be divided`);
    case '%':
      if (typeof a === 'number' && typeof b === 'number') {
        if (Math.trunc(b) === 0) throw new JqError(`${desc(a)} and ${desc(b)} cannot be divided because the divisor is zero`);
        return Math.trunc(a) % Math.trunc(b);
      }
      throw new JqError(`${desc(a)} and ${desc(b)} cannot be divided`);
  }
  const c = compare(a, b);
  switch (op) {
    case '==': return c === 0;
    case '!=': return c !== 0;
    case '<': return c < 0;
    case '<=': return c <= 0;
    case '>': return c > 0;
    case '>=': return c >= 0;
  }
  throw new JqError(`unknown operator ${op}`);
}
function splitStr(a: string, sep: string): Json {
  if (a === '') return [];
  return a.split(sep);
}

function index(v: Json, k: Json): Json {
  if (typeof k === 'string') {
    if (v === null) return null;
    if (typeOf(v) === 'object') return (v as Record<string, Json>)[k] ?? null;
    throw new JqError(`Cannot index ${typeOf(v)} with "${k}"`);
  }
  if (typeof k === 'number') {
    if (v === null) return null;
    if (Array.isArray(v)) { const i = Math.floor(k); return (i < 0 ? v[v.length + i] : v[i]) ?? null; }
    throw new JqError(`Cannot index ${typeOf(v)} with number`);
  }
  if (typeOf(k) === 'object' && v !== null && (Array.isArray(v) || typeof v === 'string')) {
    const o = k as Record<string, Json>;
    return slice(v, (o.start ?? null) as number | null, (o.end ?? null) as number | null);
  }
  if (Array.isArray(k) && Array.isArray(v)) return indices(v, k);
  if (v === null && (k === null || typeOf(k) === 'object')) return null;
  throw new JqError(`Cannot index ${typeOf(v)} with ${typeOf(k)}`);
}
function sliceBounds(len: number, from: number | null, to: number | null): [number, number] {
  const norm = (x: number) => { const n = Math.floor(x); return n < 0 ? Math.max(0, len + n) : Math.min(len, n); };
  const s = from === null ? 0 : norm(from);
  const e = to === null ? len : (to < 0 ? Math.max(0, len + Math.ceil(to)) : Math.min(len, Math.ceil(to)));
  return [s, Math.max(s, e)];
}
function slice(v: Json, from: Json, to: Json): Json {
  if (v === null) return null;
  if ((from !== null && typeof from !== 'number') || (to !== null && typeof to !== 'number')) throw new JqError('Start and end indices of an array slice must be numbers');
  if (typeof v === 'string') { const cps = [...v]; const [s, e] = sliceBounds(cps.length, from, to); return cps.slice(s, e).join(''); }
  if (Array.isArray(v)) { const [s, e] = sliceBounds(v.length, from, to); return v.slice(s, e); }
  throw new JqError(`Cannot index ${typeOf(v)} with object`);
}
function iterate(v: Json): Json[] {
  if (Array.isArray(v)) return v;
  if (typeOf(v) === 'object') return Object.values(v as Record<string, Json>);
  throw new JqError(v === null ? 'Cannot iterate over null' : `Cannot iterate over ${desc(v)}`);
}
function indices(v: Json, x: Json): Json {
  if (v === null) return null;
  if (typeof v === 'string' && typeof x === 'string') {
    if (x === '') return null;
    const out: number[] = [];
    for (let i = v.indexOf(x); i >= 0; i = v.indexOf(x, i + 1)) out.push(i);
    return out;
  }
  if (Array.isArray(v)) {
    const needle = Array.isArray(x) ? x : [x];
    if (!needle.length) return null;
    const out: number[] = [];
    for (let i = 0; i + needle.length <= v.length; i++) if (needle.every((n, j) => compare(v[i + j], n) === 0)) out.push(i);
    return out;
  }
  throw new JqError(`Cannot determine indices of ${desc(x)} in ${desc(v)}`);
}
function contains(a: Json, b: Json): boolean {
  const ta = typeOf(a), tb = typeOf(b);
  if (ta !== tb) throw new JqError(`${desc(a)} and ${desc(b)} cannot have their containment checked`);
  if (ta === 'object') return Object.entries(b as Record<string, Json>).every(([k, v]) => k in (a as object) && contains((a as Record<string, Json>)[k], v));
  if (ta === 'array') return (b as Json[]).every((y) => (a as Json[]).some((x) => typeOf(x) === typeOf(y) && contains(x, y)));
  if (ta === 'string') return (a as string).includes(b as string);
  return compare(a, b) === 0;
}
function length(v: Json): Json {
  if (v === null) return 0;
  if (typeof v === 'boolean') throw new JqError(`${desc(v)} has no length`);
  if (typeof v === 'number') return Math.abs(v);
  if (typeof v === 'string') return [...v].length;
  if (Array.isArray(v)) return v.length;
  return Object.keys(v).length;
}
function keys(v: Json, sorted: boolean): Json {
  if (Array.isArray(v)) return v.map((_, i) => i);
  if (typeOf(v) === 'object') { const k = Object.keys(v as object); return sorted ? k.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)) : k; }
  throw new JqError(`${desc(v)} has no keys`);
}
function tostring(v: Json): string { return typeof v === 'string' ? v : JSON.stringify(v); }
function sortKeys(v: Json): Json {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (typeOf(v) === 'object') return Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sortKeys((v as Record<string, Json>)[k])]));
  return v;
}

function base64Encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function base64Decode(s: string): string {
  const clean = s.replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]*$/.test(clean) || clean.length % 4 === 1) throw new JqError(`${desc(s)} is not valid base64 data`);
  const bin = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function format(name: string, v: Json): string {
  switch (name) {
    case 'text': return tostring(v);
    case 'json': return JSON.stringify(v);
    case 'base64': return base64Encode(tostring(v));
    case 'base64d': return base64Decode(tostring(v));
    case 'uri': return [...new TextEncoder().encode(tostring(v))].map((b) => /[A-Za-z0-9\-_.~]/.test(String.fromCharCode(b)) ? String.fromCharCode(b) : `%${b.toString(16).toUpperCase().padStart(2, '0')}`).join('');
    case 'html': return tostring(v).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;' })[c]!);
    case 'sh': {
      const one = (x: Json) => { if (typeof x === 'string') return `'${x.replace(/'/g, "'\\''")}'`; if (x !== null && typeof x === 'object') throw new JqError(`${desc(x)} can not be escaped for shell`); return JSON.stringify(x); };
      return Array.isArray(v) ? v.map(one).join(' ') : one(v);
    }
    case 'csv': case 'tsv': {
      if (!Array.isArray(v)) throw new JqError(`${desc(v)} cannot be ${name}-formatted, only an array can be`);
      return v.map((x) => {
        if (x !== null && typeof x === 'object') throw new JqError(`${desc(x)} is not valid in a csv row`);
        if (typeof x === 'string') return name === 'csv' ? `"${x.replace(/"/g, '""')}"` : x.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
        return x === null ? '' : String(x);
      }).join(name === 'csv' ? ',' : '\t');
    }
  }
  throw new JqCompileError(`${name} is not a valid format`);
}

// ── Evaluation ───────────────────────────────────────────────────────────────

interface Env { vars: Map<string, Json>; debug: string[] }
const withVars = (env: Env, add: [string, Json][]): Env => ({ ...env, vars: new Map([...env.vars, ...add]) });

function bind(pat: Pattern, v: Json, env: Env, input: Json): [string, Json][][] {
  if (pat.k === 'var') return [[[pat.name, v]]];
  if (pat.k === 'array') {
    if (v !== null && !Array.isArray(v)) throw new JqError(`Cannot index ${typeOf(v)} with number`);
    let out: [string, Json][][] = [[]];
    pat.items.forEach((p, i) => { const el = index(v, i); out = out.flatMap((acc) => bind(p, el, env, input).map((b) => [...acc, ...b])); });
    return out;
  }
  let out: [string, Json][][] = [[]];
  for (const e of pat.entries) {
    const keyVals: Json[] = typeof e.key === 'string' ? [e.key] : evaluate(e.key, input, env);
    const next: [string, Json][][] = [];
    for (const acc of out) for (const k of keyVals) {
      if (typeof k !== 'string') throw new JqError(`Cannot index ${typeOf(v)} with ${typeOf(k)}`);
      const el = index(v, k);
      const own: [string, Json][] = e.varName ? [[e.varName, el]] : [];
      if (e.pat) for (const b of bind(e.pat, el, env, input)) next.push([...acc, ...own, ...b]);
      else next.push([...acc, ...own]);
    }
    out = next;
  }
  return out;
}

function recurseAll(v: Json): Json[] {
  const out: Json[] = [v];
  if (Array.isArray(v)) for (const x of v) out.push(...recurseAll(x));
  else if (typeOf(v) === 'object') for (const x of Object.values(v as object)) out.push(...recurseAll(x as Json));
  return out;
}

const LIMIT = 100_000;

function evaluate(ast: Ast, input: Json, env: Env): Json[] {
  switch (ast.t) {
    case 'identity': return [input];
    case 'recurse': return recurseAll(input);
    case 'lit': return [ast.v];
    case 'var': {
      if (ast.name === 'ENV') return [env.vars.get('ENV') ?? {}];
      if (!env.vars.has(ast.name)) throw new JqCompileError(`$${ast.name} is not defined`);
      return [env.vars.get(ast.name)!];
    }
    case 'str': {
      let outs: string[] = [''];
      for (const part of ast.parts) {
        if (typeof part === 'string') { outs = outs.map((o) => o + part); continue; }
        const vals = evaluate(part, input, env).map((v) => (ast.format ? format(ast.format, v) : tostring(v)));
        outs = outs.flatMap((o) => vals.map((v) => o + v));
      }
      return outs;
    }
    case 'format': return [format(ast.name, input)];
    case 'index': {
      const out: Json[] = [];
      for (const k of evaluate(ast.key, input, env)) for (const v of evaluate(ast.target, input, env)) out.push(index(v, k));
      return out;
    }
    case 'slice': {
      const out: Json[] = [];
      const froms = ast.from ? evaluate(ast.from, input, env) : [null];
      const tos = ast.to ? evaluate(ast.to, input, env) : [null];
      for (const to of tos) for (const from of froms) for (const v of evaluate(ast.target, input, env)) out.push(slice(v, from, to));
      return out;
    }
    case 'iterate': return evaluate(ast.target, input, env).flatMap(iterate);
    case 'try': {
      const out: Json[] = [];
      try {
        // Outputs produced before the error are kept, as jq does.
        for (const v of evaluateLazy(ast.body, input, env)) out.push(v);
      } catch (e) {
        if (!(e instanceof JqError)) throw e;
        if (ast.handler) out.push(...evaluate(ast.handler, e.value, env));
      }
      return out;
    }
    case 'pipe': return evaluate(ast.l, input, env).flatMap((v) => evaluate(ast.r, v, env));
    case 'comma': return [...evaluate(ast.l, input, env), ...evaluate(ast.r, input, env)];
    case 'neg': return evaluate(ast.e, input, env).map((v) => { if (typeof v !== 'number') throw new JqError(`${desc(v)} cannot be negated`); return -v; });
    case 'bin': {
      const out: Json[] = [];
      for (const r of evaluate(ast.r, input, env)) for (const l of evaluate(ast.l, input, env)) out.push(arith(ast.op, l, r));
      return out;
    }
    case 'and': case 'or': {
      const out: Json[] = [];
      for (const l of evaluate(ast.l, input, env)) {
        if (ast.t === 'and' && !truthy(l)) { out.push(false); continue; }
        if (ast.t === 'or' && truthy(l)) { out.push(true); continue; }
        for (const r of evaluate(ast.r, input, env)) out.push(truthy(r));
      }
      return out;
    }
    case 'alt': {
      let good: Json[] = [];
      try { good = evaluate(ast.l, input, env).filter(truthy); } catch (e) { if (!(e instanceof JqError)) throw e; }
      return good.length ? good : evaluate(ast.r, input, env);
    }
    case 'assign': return assign(ast, input, env);
    case 'array': return [ast.e ? evaluate(ast.e, input, env) : []];
    case 'object': {
      let outs: Record<string, Json>[] = [{}];
      for (const { key, value } of ast.entries) {
        const ks = evaluate(key, input, env);
        const vs = evaluate(value, input, env);
        const next: Record<string, Json>[] = [];
        for (const o of outs) for (const k of ks) {
          if (typeof k !== 'string') throw new JqError(`Object keys must be strings`);
          for (const v of vs) next.push({ ...o, [k]: v });
        }
        outs = next;
      }
      return outs;
    }
    case 'if': {
      const out: Json[] = [];
      for (const c of evaluate(ast.cond, input, env)) {
        if (truthy(c)) { out.push(...evaluate(ast.then, input, env)); continue; }
        if (ast.elifs.length) out.push(...evaluate({ t: 'if', cond: ast.elifs[0].cond, then: ast.elifs[0].then, elifs: ast.elifs.slice(1), else: ast.else }, input, env));
        else out.push(...(ast.else ? evaluate(ast.else, input, env) : [input]));
      }
      return out;
    }
    case 'as': {
      const out: Json[] = [];
      for (const v of evaluate(ast.source, input, env)) for (const b of bind(ast.pat, v, env, input)) out.push(...evaluate(ast.body, input, withVars(env, b)));
      return out;
    }
    case 'reduce': {
      let accs = evaluate(ast.init, input, env);
      for (const v of evaluate(ast.source, input, env)) for (const b of bind(ast.pat, v, env, input)) {
        const e2 = withVars(env, b);
        accs = accs.flatMap((a) => evaluate(ast.update, a, e2)).slice(-1);
      }
      return accs;
    }
    case 'foreach': {
      const out: Json[] = [];
      for (const init of evaluate(ast.init, input, env)) {
        let acc = init;
        for (const v of evaluate(ast.source, input, env)) for (const b of bind(ast.pat, v, env, input)) {
          const e2 = withVars(env, b);
          for (const a of evaluate(ast.update, acc, e2)) {
            acc = a;
            out.push(...(ast.extract ? evaluate(ast.extract, a, e2) : [a]));
          }
        }
      }
      return out;
    }
    case 'call': return call(ast, input, env);
  }
}

/** The outputs one by one, so that `try` keeps those produced before an error. */
function* evaluateLazy(ast: Ast, input: Json, env: Env): Generator<Json> {
  if (ast.t === 'pipe') { for (const v of evaluateLazy(ast.l, input, env)) yield* evaluateLazy(ast.r, v, env); return; }
  if (ast.t === 'comma') { yield* evaluateLazy(ast.l, input, env); yield* evaluateLazy(ast.r, input, env); return; }
  if (ast.t === 'iterate') { for (const v of evaluateLazy(ast.target, input, env)) yield* iterate(v); return; }
  yield* evaluate(ast, input, env);
}

// Paths (manual «Paths», «Assignment»): what `path(f)`, `del`, `=` and `|=` act on.
function paths(ast: Ast, input: Json, env: Env, base: Path = [], cur: Json = input): [Path, Json][] {
  switch (ast.t) {
    case 'identity': return [[base, cur]];
    case 'recurse': {
      const out: [Path, Json][] = [];
      const walk = (p: Path, v: Json) => {
        out.push([p, v]);
        if (Array.isArray(v)) v.forEach((x, i) => walk([...p, i], x));
        else if (typeOf(v) === 'object') for (const [k, x] of Object.entries(v as Record<string, Json>)) walk([...p, k], x);
      };
      walk(base, cur);
      return out;
    }
    case 'index': {
      const out: [Path, Json][] = [];
      for (const k of evaluate(ast.key, input, env)) for (const [p, v] of paths(ast.target, input, env, base, cur)) out.push([[...p, typeof k === 'number' ? k : k as string], v === null ? null : index(v, k)]);
      return out;
    }
    case 'slice': {
      const out: [Path, Json][] = [];
      const froms = ast.from ? evaluate(ast.from, input, env) : [null];
      const tos = ast.to ? evaluate(ast.to, input, env) : [null];
      for (const to of tos) for (const from of froms) for (const [p, v] of paths(ast.target, input, env, base, cur)) out.push([[...p, { start: from as number | null, end: to as number | null }], slice(v, from, to)]);
      return out;
    }
    case 'iterate': {
      const out: [Path, Json][] = [];
      for (const [p, v] of paths(ast.target, input, env, base, cur)) {
        if (v === null) continue;
        if (Array.isArray(v)) v.forEach((x, i) => out.push([[...p, i], x]));
        else if (typeOf(v) === 'object') for (const [k, x] of Object.entries(v as Record<string, Json>)) out.push([[...p, k], x]);
        else throw new JqError(`Cannot iterate over ${desc(v)}`);
      }
      return out;
    }
    case 'pipe': return paths(ast.l, input, env, base, cur).flatMap(([p, v]) => paths(ast.r, v, env, p, v));
    case 'comma': return [...paths(ast.l, input, env, base, cur), ...paths(ast.r, input, env, base, cur)];
    case 'try': {
      try { return paths(ast.body, input, env, base, cur); } catch (e) { if (!(e instanceof JqError)) throw e; return []; }
    }
    case 'alt': {
      let good: [Path, Json][] = [];
      try { good = paths(ast.l, input, env, base, cur).filter(([, v]) => truthy(v)); } catch (e) { if (!(e instanceof JqError)) throw e; }
      return good.length ? good : paths(ast.r, input, env, base, cur);
    }
    case 'if': {
      const out: [Path, Json][] = [];
      for (const c of evaluate(ast.cond, input, env)) {
        if (truthy(c)) out.push(...paths(ast.then, input, env, base, cur));
        else if (ast.elifs.length) out.push(...paths({ t: 'if', cond: ast.elifs[0].cond, then: ast.elifs[0].then, elifs: ast.elifs.slice(1), else: ast.else }, input, env, base, cur));
        else if (ast.else) out.push(...paths(ast.else, input, env, base, cur));
        else out.push([base, cur]);
      }
      return out;
    }
    case 'as': {
      const out: [Path, Json][] = [];
      for (const v of evaluate(ast.source, input, env)) for (const b of bind(ast.pat, v, env, input)) out.push(...paths(ast.body, input, withVars(env, b), base, cur));
      return out;
    }
    case 'call': {
      const a = ast.args;
      switch (`${ast.name}/${a.length}`) {
        case 'empty/0': return [];
        case 'select/1': return evaluate(a[0], cur, env).filter(truthy).map(() => [base, cur] as [Path, Json]);
        case 'recurse/0': return paths({ t: 'recurse' }, input, env, base, cur);
        case 'first/1': return paths(a[0], input, env, base, cur).slice(0, 1);
        case 'last/1': return paths(a[0], input, env, base, cur).slice(-1);
        case 'getpath/1': return evaluate(a[0], cur, env).map((p) => { if (!Array.isArray(p)) throw new JqError('Path must be specified as an array'); return [[...base, ...(p as Path)], getpath(cur, p as Path)] as [Path, Json]; });
        case 'paths/0': return paths({ t: 'recurse' }, input, env, base, cur).slice(1);
        case 'map/1': return paths({ t: 'pipe', l: { t: 'iterate', target: { t: 'identity' } }, r: a[0] }, input, env, base, cur);
        case 'to_entries/0': case 'values/0': case 'objects/0': case 'arrays/0': case 'strings/0': case 'numbers/0': case 'nulls/0': case 'booleans/0': case 'scalars/0': case 'iterables/0':
          return evaluate(ast, cur, env).length ? [[base, cur]] : [];
      }
      break;
    }
  }
  throw new JqError(`Invalid path expression with result ${desc(evaluate(ast, cur, env)[0] ?? null)}`);
}

function getpath(v: Json, p: Path): Json {
  let cur = v;
  for (const k of p) {
    if (cur === null) return null;
    cur = typeof k === 'object' ? slice(cur, k.start, k.end) : index(cur, k);
  }
  return cur;
}
function setpath(v: Json, p: Path, x: Json): Json {
  if (!p.length) return x;
  const [k, ...rest] = p;
  if (typeof k === 'string') {
    if (v !== null && typeOf(v) !== 'object') throw new JqError(`Cannot index ${typeOf(v)} with "${k}"`);
    const o = (v ?? {}) as Record<string, Json>;
    return { ...o, [k]: setpath(o[k] ?? null, rest, x) };
  }
  if (typeof k === 'number') {
    if (v !== null && !Array.isArray(v)) throw new JqError(`Cannot index ${typeOf(v)} with number`);
    const a = [...((v ?? []) as Json[])];
    const i = k < 0 ? a.length + k : k;
    if (i < 0) throw new JqError('Out of bounds negative array index');
    while (a.length < i) a.push(null);
    a[i] = setpath(a[i] ?? null, rest, x);
    return a;
  }
  if (v !== null && !Array.isArray(v)) throw new JqError(`Cannot update field at object index of ${typeOf(v)}`);
  const a = (v ?? []) as Json[];
  const [s, e] = sliceBounds(a.length, k.start, k.end);
  const repl = setpath(a.slice(s, e), rest, x);
  if (!Array.isArray(repl)) throw new JqError('A slice of an array can only be assigned another array');
  return [...a.slice(0, s), ...repl, ...a.slice(e)];
}
function delpaths(v: Json, ps: Path[]): Json {
  // Longest paths first and the higher indices first, so earlier deletions do not move later ones.
  const sorted = [...ps].sort((a, b) => compare(b as Json, a as Json));
  let out = v;
  for (const p of sorted) out = delpath(out, p);
  return out;
}
function delpath(v: Json, p: Path): Json {
  if (!p.length) return null;
  if (v === null) return null;
  const [k, ...rest] = p;
  if (rest.length) {
    const child = typeof k === 'object' ? slice(v, k.start, k.end) : index(v, k);
    if (child === null) return v;
    return setpath(v, [k], delpath(child, rest));
  }
  if (typeof k === 'string') {
    if (typeOf(v) !== 'object') throw new JqError(`Cannot delete field at object index of ${typeOf(v)}`);
    const o = { ...(v as Record<string, Json>) };
    delete o[k];
    return o;
  }
  if (!Array.isArray(v)) throw new JqError(`Cannot delete field at index of ${typeOf(v)}`);
  if (typeof k === 'number') { const i = k < 0 ? v.length + k : k; return v.filter((_, j) => j !== i); }
  const [s, e] = sliceBounds(v.length, k.start, k.end);
  return [...v.slice(0, s), ...v.slice(e)];
}

function assign(ast: Extract<Ast, { t: 'assign' }>, input: Json, env: Env): Json[] {
  if (ast.op === '|=') {
    let out = input;
    for (const [p] of paths(ast.l, input, env)) {
      const vals = evaluate(ast.r, getpath(out, p), env);
      out = vals.length ? setpath(out, p, vals[0]) : delpaths(out, [p]);
    }
    return [out];
  }
  return evaluate(ast.r, input, env).map((rv) => {
    let out = input;
    for (const [p] of paths(ast.l, input, env)) {
      const old = getpath(out, p);
      const nv = ast.op === '=' ? rv : ast.op === '//=' ? (truthy(old) ? old : rv) : arith(ast.op[0], old, rv);
      out = setpath(out, p, nv);
    }
    return out;
  });
}

function regex(re: Json, flags: Json, global = false): RegExp {
  if (typeof re !== 'string') throw new JqError(`${desc(re)} cannot be matched, as it is not a string`);
  if (flags !== null && typeof flags !== 'string') throw new JqError(`${desc(flags)} is not a string`);
  let f = 'u';
  let src = re;
  for (const c of (flags ?? '') as string) {
    if (c === 'g') global = true;
    else if (c === 'i') f += 'i';
    else if (c === 's') f += 's';
    else if (c === 'x') src = src.replace(/\\#/g, '\u0000').replace(/\s+|#.*$/gm, '').replace(/\u0000/g, '\\#');
    else if (c === 'n' || c === 'l' || c === 'p') { if (c === 'p') f += 's'; }
    else throw new JqError(`${flags} is not a valid modifier string`);
  }
  try { return new RegExp(src.replace(/\(\?<([A-Za-z_][A-Za-z0-9_]*)>/g, '(?<$1>'), global ? `${f}g` : f); }
  catch (e) { throw new JqError(`${re} (at offset 0) is not a valid regex: ${(e as Error).message}`); }
}
function matches(s: Json, re: RegExp): Json[] {
  if (typeof s !== 'string') throw new JqError(`${desc(s)} cannot be matched, as it is not a string`);
  const out: Json[] = [];
  const toMatch = (m: RegExpExecArray): Json => {
    const names = Object.keys(m.groups ?? {});
    const caps: Json[] = [];
    for (let i = 1; i < m.length; i++) {
      const str = m[i];
      const name = names.find((n) => m.groups![n] === str && !caps.some((c) => (c as Record<string, Json>).name === n)) ?? null;
      caps.push({ offset: str === undefined ? -1 : s.indexOf(str, m.index), length: str === undefined ? 0 : [...str].length, string: str ?? null, name });
    }
    return { offset: [...s.slice(0, m.index)].length, length: [...m[0]].length, string: m[0], captures: caps };
  };
  if (!re.global) { const m = re.exec(s); if (m) out.push(toMatch(m)); return out; }
  for (const m of s.matchAll(re)) out.push(toMatch(m as RegExpExecArray));
  return out;
}
const captureObj = (m: Json): Json => Object.fromEntries(((m as Record<string, Json>).captures as Record<string, Json>[]).filter((c) => c.name !== null).map((c) => [c.name as string, c.string]));

function toEntries(v: Json): Json {
  if (Array.isArray(v)) return v.map((x, i) => ({ key: i, value: x }));
  if (typeOf(v) === 'object') return Object.entries(v as Record<string, Json>).map(([k, x]) => ({ key: k, value: x }));
  throw new JqError(`${desc(v)} has no keys`);
}
function fromEntries(v: Json): Json {
  const out: Record<string, Json> = {};
  for (const e of iterate(v)) {
    if (typeOf(e) !== 'object') throw new JqError(`Cannot index ${typeOf(e)} with "key"`);
    const o = e as Record<string, Json>;
    const k = [o.key, o.k, o.name, o.Name, o.K, o.Key].find((x) => x !== undefined && x !== null && x !== false);
    const key = k === undefined ? (o.key === false || o.k === false ? 'false' : null) : k;
    if (key === null) throw new JqError(`Cannot use null (null) as object key`);
    const val = 'value' in o ? o.value : 'v' in o ? o.v : 'Value' in o ? o.Value : null;
    out[typeof key === 'string' ? key : JSON.stringify(key)] = val;
  }
  return out;
}
function flatten(v: Json, depth: number): Json {
  if (!Array.isArray(v)) throw new JqError(`Cannot iterate over ${desc(v)}`);
  if (depth < 0) throw new JqError('flatten depth must not be negative');
  return v.flatMap((x) => (Array.isArray(x) && depth > 0 ? (flatten(x, depth - 1) as Json[]) : [x]));
}
function byKeys(v: Json, f: Ast, env: Env): { v: Json; k: Json }[] {
  if (!Array.isArray(v)) throw new JqError(`Cannot index ${typeOf(v)} with number`);
  return v.map((x) => ({ v: x, k: evaluate(f, x, env) }));
}
function implode(v: Json): Json {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'number')) throw new JqError('Implode input must be an array of codepoints');
  return String.fromCodePoint(...(v as number[]));
}
const isoDate = (n: Json) => { if (typeof n !== 'number') throw new JqError('strftime/1 requires parsed datetime inputs'); return new Date(n * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z'); };
const fromIso = (s: Json) => {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)) throw new JqError(`date "${tostring(s)}" does not match format "%Y-%m-%dT%H:%M:%SZ"`);
  return Date.parse(s) / 1000;
};

/** The builtins by name/arity; each gets the call's argument ASTs. */
type Builtin = (input: Json, args: Ast[], env: Env) => Json[];
const one = (f: (v: Json) => Json): Builtin => (v) => [f(v)];
const str = (name: string, f: (s: string, v: Json) => Json): Builtin => (v) => { if (typeof v !== 'string') throw new JqError(`${desc(v)} ${name}`); return [f(v, v)]; };
const cart = (input: Json, args: Ast[], env: Env, f: (...xs: Json[]) => Json): Json[] => {
  let combos: Json[][] = [[]];
  for (const a of args) { const vals = evaluate(a, input, env); combos = combos.flatMap((c) => vals.map((x) => [...c, x])); }
  return combos.map((c) => f(...c));
};
const math = (f: (x: number) => number): Builtin => (v) => { if (typeof v !== 'number') throw new JqError(`${desc(v)} number required`); return [f(v)]; };
const pick = (sel: (v: Json) => boolean): Builtin => (v) => (sel(v) ? [v] : []);

const BUILTINS: Record<string, Builtin> = {
  'empty/0': () => [],
  'not/0': one((v) => !truthy(v)),
  'length/0': one(length),
  'utf8bytelength/0': str('only strings have UTF-8 byte length', (s) => new TextEncoder().encode(s).length),
  'keys/0': one((v) => keys(v, true)),
  'keys_unsorted/0': one((v) => keys(v, false)),
  'values/0': pick((v) => v !== null),
  'nulls/0': pick((v) => v === null),
  'booleans/0': pick((v) => typeof v === 'boolean'),
  'numbers/0': pick((v) => typeof v === 'number'),
  'strings/0': pick((v) => typeof v === 'string'),
  'arrays/0': pick((v) => Array.isArray(v)),
  'objects/0': pick((v) => typeOf(v) === 'object'),
  'iterables/0': pick((v) => v !== null && typeof v === 'object'),
  'scalars/0': pick((v) => v === null || typeof v !== 'object'),
  'type/0': one(typeOf),
  'has/1': (v, a, env) => cart(v, a, env, (k) => {
    if (typeOf(v) === 'object' && typeof k === 'string') return k in (v as object);
    if (Array.isArray(v) && typeof k === 'number') return k >= 0 && k < v.length;
    throw new JqError(`Cannot check whether ${typeOf(v)} has a ${typeOf(k)} key`);
  }),
  'in/1': (v, a, env) => cart(v, a, env, (o) => {
    if (typeOf(o) === 'object' && typeof v === 'string') return v in (o as object);
    if (Array.isArray(o) && typeof v === 'number') return v >= 0 && v < o.length;
    throw new JqError(`Cannot check whether ${typeOf(o)} has a ${typeOf(v)} key`);
  }),
  'contains/1': (v, a, env) => cart(v, a, env, (b) => contains(v, b)),
  'inside/1': (v, a, env) => cart(v, a, env, (b) => contains(b, v)),
  'select/1': (v, a, env) => evaluate(a[0], v, env).filter(truthy).map(() => v),
  'map/1': (v, a, env) => [iterate(v).flatMap((x) => evaluate(a[0], x, env))],
  'map_values/1': (v, a, env) => assign({ t: 'assign', op: '|=', l: { t: 'iterate', target: { t: 'identity' } }, r: a[0] }, v, env),
  'add/0': one((v) => iterate(v).reduce<Json>((acc, x) => add(acc, x), null)),
  'add/1': (v, a, env) => [evaluate(a[0], v, env).reduce<Json>((acc, x) => add(acc, x), null)],
  'any/0': one((v) => iterate(v).some(truthy)),
  'all/0': one((v) => iterate(v).every(truthy)),
  'any/1': (v, a, env) => [iterate(v).some((x) => evaluate(a[0], x, env).some(truthy))],
  'all/1': (v, a, env) => [iterate(v).every((x) => evaluate(a[0], x, env).every(truthy))],
  'any/2': (v, a, env) => [evaluate(a[0], v, env).some((x) => evaluate(a[1], x, env).some(truthy))],
  'all/2': (v, a, env) => [evaluate(a[0], v, env).every((x) => evaluate(a[1], x, env).every(truthy))],
  'flatten/0': one((v) => flatten(v, 1e9)),
  'flatten/1': (v, a, env) => cart(v, a, env, (d) => flatten(v, d as number)),
  'range/1': (v, a, env) => evaluate(a[0], v, env).flatMap((n) => { const out: Json[] = []; for (let i = 0; i < (n as number) && out.length < LIMIT; i++) out.push(i); return out; }),
  'range/2': (v, a, env) => cart(v, a, env, (x, y) => [x, y]).flatMap((p) => { const [x, y] = p as number[]; const out: Json[] = []; for (let i = x; i < y && out.length < LIMIT; i++) out.push(i); return out; }),
  'range/3': (v, a, env) => cart(v, a, env, (x, y, s) => [x, y, s]).flatMap((p) => { const [x, y, s] = p as number[]; const out: Json[] = []; if (s > 0) for (let i = x; i < y && out.length < LIMIT; i += s) out.push(i); else if (s < 0) for (let i = x; i > y && out.length < LIMIT; i += s) out.push(i); return out; }),
  'floor/0': math(Math.floor), 'ceil/0': math(Math.ceil), 'round/0': math(Math.round), 'sqrt/0': math(Math.sqrt), 'fabs/0': math(Math.abs),
  'log/0': math(Math.log), 'log2/0': math(Math.log2), 'log10/0': math(Math.log10), 'exp/0': math(Math.exp), 'exp10/0': math((x) => 10 ** x), 'trunc/0': math(Math.trunc),
  'abs/0': (v) => { if (typeof v !== 'number') throw new JqError(`${desc(v)} has no absolute value`); return [Math.abs(v)]; },
  'pow/2': (v, a, env) => cart(v, a, env, (x, y) => (x as number) ** (y as number)),
  'infinite/0': () => [Infinity], 'nan/0': () => [NaN],
  'isinfinite/0': (v) => [typeof v === 'number' && !Number.isFinite(v) && !Number.isNaN(v)],
  'isnan/0': (v) => [typeof v === 'number' && Number.isNaN(v)],
  'tostring/0': one(tostring),
  'tonumber/0': one((v) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && /^\s*-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/.test(v)) return Number(v);
    throw new JqError(typeof v === 'string' ? `Cannot parse '${v}' as JSON` : `${desc(v)} cannot be parsed as a number`);
  }),
  'tojson/0': one((v) => JSON.stringify(v)),
  'fromjson/0': str('only strings can be parsed', (s) => { try { return JSON.parse(s) as Json; } catch { throw new JqError(`${s} (while parsing '${s}')`); } }),
  'ascii_downcase/0': str('cannot be lowercased', (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase())),
  'ascii_upcase/0': str('cannot be uppercased', (s) => s.replace(/[a-z]/g, (c) => c.toUpperCase())),
  'ltrimstr/1': (v, a, env) => cart(v, a, env, (p) => (typeof v === 'string' && typeof p === 'string' && v.startsWith(p) ? v.slice(p.length) : v)),
  'rtrimstr/1': (v, a, env) => cart(v, a, env, (p) => (typeof v === 'string' && typeof p === 'string' && p && v.endsWith(p) ? v.slice(0, -p.length) : v)),
  'trim/0': str('trim input must be a string', (s) => s.trim()),
  'ltrim/0': str('trim input must be a string', (s) => s.trimStart()),
  'rtrim/0': str('trim input must be a string', (s) => s.trimEnd()),
  'startswith/1': (v, a, env) => cart(v, a, env, (p) => { if (typeof v !== 'string' || typeof p !== 'string') throw new JqError('startswith() requires string inputs'); return v.startsWith(p); }),
  'endswith/1': (v, a, env) => cart(v, a, env, (p) => { if (typeof v !== 'string' || typeof p !== 'string') throw new JqError('endswith() requires string inputs'); return v.endsWith(p); }),
  'split/1': (v, a, env) => cart(v, a, env, (sep) => { if (typeof v !== 'string' || typeof sep !== 'string') throw new JqError('split input and separator must be strings'); return splitStr(v, sep); }),
  'split/2': (v, a, env) => cart(v, a, env, (re, flags) => { if (typeof v !== 'string') throw new JqError(`${desc(v)} cannot be matched, as it is not a string`); return v.split(regex(re, flags, true)); }),
  'splits/1': (v, a, env) => cart(v, a, env, (re) => { if (typeof v !== 'string') throw new JqError(`${desc(v)} cannot be matched, as it is not a string`); return v.split(regex(re, null, true)); }).flatMap((x) => x as Json[]),
  'splits/2': (v, a, env) => cart(v, a, env, (re, flags) => { if (typeof v !== 'string') throw new JqError(`${desc(v)} cannot be matched, as it is not a string`); return v.split(regex(re, flags, true)); }).flatMap((x) => x as Json[]),
  'join/1': (v, a, env) => cart(v, a, env, (sep) => {
    const parts = iterate(v).map((x) => { if (x === null) return ''; if (typeof x === 'object') throw new JqError(`Cannot join with ${typeOf(x)}`); return String(x); });
    if (parts.length && typeof sep !== 'string') throw new JqError(`${desc(sep)} and ${desc(parts[0])} cannot be added`);
    return parts.join(sep as string);
  }),
  'test/1': (v, a, env) => cart(v, a, env, (re) => matches(v, regex(re, null)).length > 0),
  'test/2': (v, a, env) => cart(v, a, env, (re, f) => matches(v, regex(re, f)).length > 0),
  'match/1': (v, a, env) => cart(v, a, env, (re) => matches(v, regex(re, null)) as Json).flatMap((x) => x as Json[]),
  'match/2': (v, a, env) => cart(v, a, env, (re, f) => matches(v, regex(re, f)) as Json).flatMap((x) => x as Json[]),
  'capture/1': (v, a, env) => cart(v, a, env, (re) => matches(v, regex(re, null)).map(captureObj) as Json).flatMap((x) => x as Json[]),
  'capture/2': (v, a, env) => cart(v, a, env, (re, f) => matches(v, regex(re, f)).map(captureObj) as Json).flatMap((x) => x as Json[]),
  'scan/1': (v, a, env) => cart(v, a, env, (re) => matches(v, regex(re, null, true)).map((m) => { const c = (m as Record<string, Json>).captures as Record<string, Json>[]; return c.length ? c.map((x) => x.string) : (m as Record<string, Json>).string; }) as Json).flatMap((x) => x as Json[]),
  'sub/2': (v, a, env) => substitute(v, a, env, false),
  'sub/3': (v, a, env) => substitute(v, a, env, false),
  'gsub/2': (v, a, env) => substitute(v, a, env, true),
  'gsub/3': (v, a, env) => substitute(v, a, env, true),
  'explode/0': str('cannot be exploded', (s) => [...s].map((c) => c.codePointAt(0)!)),
  'implode/0': one(implode),
  'sort/0': one((v) => { if (!Array.isArray(v)) throw new JqError(`${desc(v)} cannot be sorted, as it is not an array`); return [...v].sort(compare); }),
  'sort_by/1': (v, a, env) => [byKeys(v, a[0], env).sort((x, y) => compare(x.k, y.k)).map((x) => x.v)],
  'group_by/1': (v, a, env) => {
    const sorted = byKeys(v, a[0], env).sort((x, y) => compare(x.k, y.k));
    const groups: Json[][] = [];
    sorted.forEach((x, i) => { if (i && compare(sorted[i - 1].k, x.k) === 0) groups[groups.length - 1].push(x.v); else groups.push([x.v]); });
    return [groups];
  },
  'unique/0': one((v) => { if (!Array.isArray(v)) throw new JqError(`${desc(v)} cannot be sorted, as it is not an array`); return [...v].sort(compare).filter((x, i, s) => !i || compare(s[i - 1], x) !== 0); }),
  'unique_by/1': (v, a, env) => [byKeys(v, a[0], env).sort((x, y) => compare(x.k, y.k)).filter((x, i, s) => !i || compare(s[i - 1].k, x.k) !== 0).map((x) => x.v)],
  'min/0': one((v) => { const a = iterate(v); return a.length ? a.reduce((m, x) => (compare(x, m) < 0 ? x : m)) : null; }),
  'max/0': one((v) => { const a = iterate(v); return a.length ? a.reduce((m, x) => (compare(x, m) >= 0 ? x : m)) : null; }),
  'min_by/1': (v, a, env) => { const s = byKeys(v, a[0], env); return [s.length ? s.reduce((m, x) => (compare(x.k, m.k) < 0 ? x : m)).v : null]; },
  'max_by/1': (v, a, env) => { const s = byKeys(v, a[0], env); return [s.length ? s.reduce((m, x) => (compare(x.k, m.k) >= 0 ? x : m)).v : null]; },
  'reverse/0': one((v) => (v === null ? [] : typeof v === 'string' ? [...v].reverse().join('') : Array.isArray(v) ? [...v].reverse() : (() => { throw new JqError(`Cannot reverse ${desc(v)}`); })())),
  'to_entries/0': one(toEntries),
  'from_entries/0': one(fromEntries),
  'with_entries/1': (v, a, env) => [fromEntries((toEntries(v) as Json[]).flatMap((e) => evaluate(a[0], e, env)))],
  'first/0': one((v) => index(v, 0)),
  'last/0': one((v) => index(v, -1)),
  'first/1': (v, a, env) => { for (const x of evaluateLazy(a[0], v, env)) return [x]; return []; },
  'last/1': (v, a, env) => evaluate(a[0], v, env).slice(-1),
  'nth/1': (v, a, env) => cart(v, a, env, (n) => index(v, n)),
  'nth/2': (v, a, env) => evaluate(a[0], v, env).flatMap((n) => { if (typeof n !== 'number' || n < 0) throw new JqError("Out of bounds negative array index"); const xs = evaluate(a[1], v, env); return n < xs.length ? [xs[n]] : []; }),
  'limit/2': (v, a, env) => evaluate(a[0], v, env).flatMap((n) => {
    const out: Json[] = [];
    if ((n as number) <= 0) return out;
    for (const x of evaluateLazy(a[1], v, env)) { out.push(x); if (out.length >= (n as number)) break; }
    return out;
  }),
  'until/2': (v, a, env) => { let cur = v; for (let i = 0; i < LIMIT; i++) { if (evaluate(a[0], cur, env).some(truthy)) return [cur]; cur = evaluate(a[1], cur, env)[0] ?? null; } throw new JqError('until/2 ran 100000 steps without reaching its condition'); },
  'while/2': (v, a, env) => { const out: Json[] = []; let cur = v; while (out.length < LIMIT && evaluate(a[0], cur, env).some(truthy)) { out.push(cur); cur = evaluate(a[1], cur, env)[0] ?? null; } return out; },
  'recurse/0': (v) => recurseAll(v),
  'recurse/1': (v, a, env) => { const out: Json[] = []; const walk = (x: Json) => { if (out.length >= LIMIT) return; out.push(x); for (const y of (() => { try { return evaluate(a[0], x, env); } catch (e) { if (e instanceof JqError) return []; throw e; } })()) walk(y); }; walk(v); return out; },
  'recurse/2': (v, a, env) => { const out: Json[] = []; const walk = (x: Json) => { if (out.length >= LIMIT) return; out.push(x); for (const y of evaluate(a[0], x, env)) if (evaluate(a[1], y, env).some(truthy)) walk(y); }; walk(v); return out; },
  'env/0': (_v, _a, env) => [env.vars.get('ENV') ?? {}],
  'path/1': (v, a, env) => paths(a[0], v, env).map(([p]) => p as Json),
  'paths/0': (v, _a, env) => paths({ t: 'recurse' }, v, env).slice(1).map(([p]) => p as Json),
  'paths/1': (v, a, env) => paths({ t: 'recurse' }, v, env).slice(1).filter(([, x]) => evaluate(a[0], x, env).some(truthy)).map(([p]) => p as Json),
  'leaf_paths/0': (v, _a, env) => paths({ t: 'recurse' }, v, env).slice(1).filter(([, x]) => x === null || typeof x !== 'object').map(([p]) => p as Json),
  'getpath/1': (v, a, env) => evaluate(a[0], v, env).map((p) => { if (!Array.isArray(p)) throw new JqError('Path must be specified as an array'); try { return getpath(v, p as Path); } catch { return null; } }),
  'setpath/2': (v, a, env) => cart(v, a, env, (p, x) => { if (!Array.isArray(p)) throw new JqError('Path must be specified as an array'); return setpath(v, p as Path, x); }),
  'delpaths/1': (v, a, env) => evaluate(a[0], v, env).map((ps) => { if (!Array.isArray(ps)) throw new JqError('Paths must be specified as an array'); return delpaths(v, ps as Path[]); }),
  'del/1': (v, a, env) => [delpaths(v, paths(a[0], v, env).map(([p]) => p))],
  'to_array/0': one((v) => (Array.isArray(v) ? v : [v])),
  'toarray/0': one((v) => (Array.isArray(v) ? v : [v])),
  'pick/1': (v, a, env) => [paths(a[0], v, env).reduce<Json>((acc, [p]) => setpath(acc, p, getpath(v, p)), null)],
  'walk/1': (v, a, env) => {
    const w = (x: Json): Json[] => {
      const inner: Json = Array.isArray(x) ? x.flatMap(w) : typeOf(x) === 'object' ? Object.fromEntries(Object.entries(x as Record<string, Json>).flatMap(([k, y]) => w(y).slice(0, 1).map((r) => [k, r]))) : x;
      return evaluate(a[0], inner, env);
    };
    return w(v);
  },
  'transpose/0': one((v) => { const rows = iterate(v).map((r) => (Array.isArray(r) ? r : [])); const n = Math.max(0, ...rows.map((r) => r.length)); return Array.from({ length: n }, (_, i) => rows.map((r) => r[i] ?? null)); }),
  'indices/1': (v, a, env) => cart(v, a, env, (x) => indices(v, x)),
  'index/1': (v, a, env) => cart(v, a, env, (x) => { const r = indices(v, x); return Array.isArray(r) ? (r[0] ?? null) : null; }),
  'rindex/1': (v, a, env) => cart(v, a, env, (x) => { const r = indices(v, x); return Array.isArray(r) ? (r.at(-1) ?? null) : null; }),
  'isempty/1': (v, a, env) => { for (const _ of evaluateLazy(a[0], v, env)) return [false]; return [true]; },
  'error/0': (v) => { throw new JqError(typeof v === 'string' ? v : JSON.stringify(v), v); },
  'error/1': (v, a, env) => evaluate(a[0], v, env).flatMap((m) => { throw new JqError(typeof m === 'string' ? m : JSON.stringify(m), m); }),
  'debug/0': (v, _a, env) => { env.debug.push(`["DEBUG:",${JSON.stringify(v)}]`); return [v]; },
  'debug/1': (v, a, env) => { for (const m of evaluate(a[0], v, env)) env.debug.push(`["DEBUG:",${JSON.stringify(m)}]`); return [v]; },
  'stderr/0': (v, _a, env) => { env.debug.push(JSON.stringify(v)); return [v]; },
  'input_filename/0': () => [null],
  'now/0': () => [Date.now() / 1000],
  'todate/0': one(isoDate), 'todateiso8601/0': one(isoDate),
  'fromdate/0': one(fromIso), 'fromdateiso8601/0': one(fromIso),
  'ascii/0': one((v) => String.fromCharCode(v as number)),
};

function call(ast: Extract<Ast, { t: 'call' }>, input: Json, env: Env): Json[] {
  const f = BUILTINS[`${ast.name}/${ast.args.length}`];
  if (!f) throw new JqCompileError(`${ast.name}/${ast.args.length} is not defined`);
  return f(input, ast.args, env);
}

function substitute(v: Json, a: Ast[], env: Env, global: boolean): Json[] {
  if (typeof v !== 'string') throw new JqError(`${desc(v)} cannot be matched, as it is not a string`);
  const flagVals = a[2] ? evaluate(a[2], v, env) : [null];
  const out: Json[] = [];
  for (const re of evaluate(a[0], v, env)) for (const flags of flagVals) {
    const ms = matches(v, regex(re, flags, global));
    let results: string[] = [''];
    let last = 0;
    const cps = [...v];
    for (const m of ms) {
      const o = m as Record<string, Json>;
      const before = cps.slice(last, o.offset as number).join('');
      const reps = evaluate(a[1], captureObj(m), env).map((r) => { if (typeof r !== 'string') throw new JqError(`${desc(r)} cannot be added to a string`); return r; });
      results = results.flatMap((r) => reps.map((x) => r + before + x));
      last = (o.offset as number) + (o.length as number);
    }
    const tail = cps.slice(last).join('');
    out.push(...results.map((r) => r + tail));
  }
  return out;
}

/** Real jq builtins this terminal's jq does not implement: refused honestly, not as "not defined". */
const UNSUPPORTED = new Set(['input/0', 'inputs/0', 'input_line_number/0', 'halt/0', 'halt_error/0', 'halt_error/1', 'tostream/0', 'fromstream/1', 'truncate_stream/1', 'strftime/1', 'strptime/1', 'mktime/0', 'gmtime/0', 'localtime/0', 'strflocaltime/1', 'date/0', 'dateadd/2', 'datesub/2', 'date/1', 'combinations/0', 'combinations/1', 'repeat/1', 'getpath/2', 'splits/3', 'ltrimstr/0', 'significand/0', 'gamma/0', 'lgamma/0', 'tgamma/0', 'frexp/0', 'ldexp/2', 'modf/0', 'builtins/0', 'input_filename/1', 'get_search_list/0', 'get_prog_origin/0', 'get_jq_origin/0', '$__prog_args/0', 'limit/3', 'getpath/0', 'tojson/1', 'ascii/1', 'implode/1', 'env/1', 'INDEX/1', 'INDEX/2', 'IN/1', 'IN/2', 'GROUP_BY/1', 'UNIQUE_BY/1', 'ANY/0', 'ALL/0', 'abs/1', 'have_decnum/0', 'have_literal_numbers/0', 'pick/2', 'getpath/3', 'error/2', 'splits/0', '@base32/0', '@base32d/0']);
const FORMATS = new Set(['text', 'json', 'base64', 'base64d', 'uri', 'html', 'sh', 'csv', 'tsv']);

/** Checks every call and variable before running, as jq compiles before it reads input. */
function check(ast: Ast, vars: Set<string>): void {
  const sub = (a: Ast | null | undefined, v = vars) => { if (a) check(a, v); };
  const patVars = (p: Pattern, into: Set<string>, ctx: Set<string>) => {
    if (p.k === 'var') into.add(p.name);
    else if (p.k === 'array') p.items.forEach((x) => patVars(x, into, ctx));
    else for (const e of p.entries) { if (typeof e.key !== 'string') check(e.key, ctx); if (e.varName) into.add(e.varName); if (e.pat) patVars(e.pat, into, ctx); }
  };
  switch (ast.t) {
    case 'var': if (ast.name !== 'ENV' && !vars.has(ast.name)) throw new JqCompileError(`$${ast.name} is not defined`); return;
    case 'call': {
      const key = `${ast.name}/${ast.args.length}`;
      if (!BUILTINS[key]) {
        if (UNSUPPORTED.has(key)) throw new JqCompileError(`${key} is a jq builtin that this terminal's jq does not support`);
        throw new JqCompileError(`${key} is not defined`);
      }
      ast.args.forEach((a) => sub(a));
      return;
    }
    case 'format': case 'str':
      if ('format' in ast && ast.format && !FORMATS.has(ast.format)) throw new JqCompileError(UNSUPPORTED.has(`@${ast.format}/0`) ? `@${ast.format} is a jq format that this terminal's jq does not support` : `${ast.format} is not a valid format`);
      if (ast.t === 'format' && !FORMATS.has(ast.name)) throw new JqCompileError(UNSUPPORTED.has(`@${ast.name}/0`) ? `@${ast.name} is a jq format that this terminal's jq does not support` : `${ast.name} is not a valid format`);
      if (ast.t === 'str') ast.parts.forEach((p) => typeof p !== 'string' && sub(p));
      return;
    case 'index': sub(ast.target); sub(ast.key); return;
    case 'slice': sub(ast.target); sub(ast.from); sub(ast.to); return;
    case 'iterate': sub(ast.target); return;
    case 'try': sub(ast.body); sub(ast.handler); return;
    case 'pipe': case 'comma': case 'bin': case 'and': case 'or': case 'alt': case 'assign': sub(ast.l); sub(ast.r); return;
    case 'neg': sub(ast.e); return;
    case 'array': sub(ast.e); return;
    case 'object': ast.entries.forEach((e) => { sub(e.key); sub(e.value); }); return;
    case 'if': sub(ast.cond); sub(ast.then); ast.elifs.forEach((e) => { sub(e.cond); sub(e.then); }); sub(ast.else); return;
    case 'as': case 'reduce': case 'foreach': {
      sub(ast.source);
      const inner = new Set(vars);
      patVars(ast.pat, inner, vars);
      if (ast.t === 'as') sub(ast.body, inner);
      else { sub(ast.init); sub(ast.update, inner); if (ast.t === 'foreach') sub(ast.extract, inner); }
      return;
    }
  }
}

// ── Input ────────────────────────────────────────────────────────────────────

/** The JSON texts of the input one after another, as jq reads a stream; throws jq's parse error. */
function parseStream(input: string): { values: Json[]; lines: number[]; error?: string } {
  const values: Json[] = [];
  const lines: number[] = [];
  let i = 0;
  const lineAt = (pos: number) => input.slice(0, pos).split('\n').length;
  const colAt = (pos: number) => pos - input.lastIndexOf('\n', pos - 1);
  try {
  while (i < input.length) {
    while (i < input.length && /\s/.test(input[i])) i++;
    if (i >= input.length) break;
    const start = i;
    const c = input[i];
    if (c === '{' || c === '[') {
      let depth = 0;
      let inStr = false;
      for (; i < input.length; i++) {
        const ch = input[i];
        if (inStr) { if (ch === '\\') i++; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true;
        else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') { depth--; if (depth === 0) { i++; break; } }
      }
      if (depth !== 0) throw new JqParseError(`Unfinished JSON term at EOF at line ${lineAt(input.length) + 1}, column 0`);
    } else if (c === '"') {
      for (i++; i < input.length && input[i] !== '"'; i++) if (input[i] === '\\') i++;
      i++;
    } else {
      while (i < input.length && !/[\s{}[\],"]/.test(input[i])) i++;
      const word = input.slice(start, i);
      // A table piped into jq (kubectl get pods | jq) fails at its first word, as jq reports it.
      if (!/^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)$/.test(word)) throw new JqParseError(`Invalid numeric literal at line ${lineAt(i)}, column ${colAt(i)}`);
    }
    const text = input.slice(start, i);
    try { values.push(JSON.parse(text) as Json); }
    catch { throw new JqParseError(`Invalid JSON text at line ${lineAt(i)}, column ${colAt(i)}`); }
    lines.push(lineAt(i));
  }
  } catch (e) {
    if (!(e instanceof JqParseError)) throw e;
    return { values, lines, error: e.message };
  }
  return { values, lines };
}
class JqParseError extends Error {}

// ── Command line ─────────────────────────────────────────────────────────────

export interface JqResult { out: string; err: string; code: number }

/**
 * Runs jq as the command line gives it, on `input` (stdin, or the named files through `readFile`).
 * Options: -r, -j, -c, -n, -s, -e, -S, --tab, --indent n, --arg, --argjson, -a is accepted and ignored.
 */
export function jqRun(argv: string[], input: string | undefined, readFile?: (name: string) => string | undefined, envVars: Record<string, string> = {}): JqResult {
  const opts = { raw: false, join: false, compact: false, nullInput: false, slurp: false, exit: false, sort: false, indent: 2 as number | '\t' };
  const vars = new Map<string, Json>([['ENV', envVars]]);
  let filter: string | undefined;
  const files: string[] = [];
  const usage = (msg: string): JqResult => ({ out: '', err: `jq: ${msg}\nUse jq --help for help with command-line options,\nor see the jq manpage, or online docs  at https://jqlang.github.io/jq\n`, code: 2 });
  const args = argv.slice(1);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { files.push(...args.slice(i + 1)); break; }
    if (a === '--arg' || a === '--argjson') {
      const [name, value] = [args[i + 1], args[i + 2]];
      if (name === undefined || value === undefined) return usage(`${a} takes two parameters (e.g. ${a} varname value)`);
      let v: Json = value;
      if (a === '--argjson') { try { v = JSON.parse(value) as Json; } catch { return usage(`Invalid JSON text passed to --argjson`); } }
      vars.set(name, v);
      i += 2;
      continue;
    }
    if (a === '--indent') { const n = Number(args[++i]); if (!Number.isInteger(n) || n < 0 || n > 7) return usage('Cannot indent more than 7 characters'); opts.indent = n; continue; }
    if (a === '--tab') { opts.indent = '\t'; continue; }
    const long: Record<string, keyof typeof opts> = { '--raw-output': 'raw', '--join-output': 'join', '--compact-output': 'compact', '--null-input': 'nullInput', '--slurp': 'slurp', '--exit-status': 'exit', '--sort-keys': 'sort' };
    if (a in long) { (opts as Record<string, unknown>)[long[a]] = true; continue; }
    if (['--ascii-output', '--color-output', '--monochrome-output', '--unbuffered', '--seq', '--stream-errors', '--raw-output0'].includes(a)) {
      if (a === '--seq' || a === '--stream-errors') return usage(`${a} is not supported by this terminal's jq`);
      continue;
    }
    if (a === '--raw-input' || a === '-R' || a === '--stream' || a === '--from-file' || a === '-f' || a === '--args' || a === '--jsonargs' || a === '--rawfile' || a === '--slurpfile' || a === '-L') return usage(`${a} is not supported by this terminal's jq`);
    if (/^-[a-zA-Z]+$/.test(a)) {
      for (const f of a.slice(1)) {
        const short: Record<string, keyof typeof opts> = { r: 'raw', j: 'join', c: 'compact', n: 'nullInput', s: 'slurp', e: 'exit', S: 'sort' };
        if (f in short) (opts as Record<string, unknown>)[short[f]] = true;
        else if ('aCM'.includes(f)) continue;
        else if ('Rf'.includes(f)) return usage(`-${f} is not supported by this terminal's jq`);
        else return usage(`Unknown option: ${a}`);
      }
      continue;
    }
    if (a.startsWith('--')) return usage(`Unknown option: ${a}`);
    if (filter === undefined) filter = a;
    else files.push(a);
  }
  if (opts.join) opts.raw = true;
  if (filter === undefined) filter = '.';
  let ast: Ast;
  try {
    ast = new Parser(lex(filter).toks).program();
    check(ast, new Set([...vars.keys()].filter((k) => k !== 'ENV')));
  } catch (e) {
    if (e instanceof JqCompileError) return { out: '', err: `jq: error: ${e.message} at <top-level>, line 1:\n${filter}\njq: 1 compile error\n`, code: 3 };
    throw e;
  }
  // With no file and nothing piped in, jq would wait for the keyboard; the terminal says what to do instead.
  if (input === undefined && !files.length && !opts.nullInput) return { out: '', err: `${jqNoInput()}\n`, code: 2 };
  let text = input ?? '';
  let where = '<stdin>';
  if (files.length) {
    text = '';
    for (const f of files) {
      const body = readFile?.(f);
      if (body === undefined) return { out: '', err: `jq: error: Could not open ${f}: No such file or directory\n`, code: 2 };
      text += body;
      where = f;
    }
  }
  let stream: { values: Json[]; lines: number[]; error?: string };
  if (opts.nullInput) stream = { values: [null], lines: [0] };
  else {
    stream = parseStream(text);
    // jq --slurp reads the whole input first: a parse error leaves nothing to run on.
    if (opts.slurp) stream = stream.error ? { values: [], lines: [], error: stream.error } : { values: [stream.values], lines: [stream.lines.at(-1) ?? 0] };
  }
  const parseErr = stream.error ? `jq: parse error: ${stream.error}\n` : '';
  let out = '';
  let err = '';
  let code = 0;
  let last: Json | undefined;
  const env: Env = { vars, debug: [] };
  const print = (v: Json) => {
    const shown = opts.sort ? sortKeys(v) : v;
    out += opts.raw && typeof shown === 'string' ? shown : opts.compact ? JSON.stringify(shown) : JSON.stringify(shown, null, opts.indent);
    if (!opts.join) out += '\n';
    last = v;
  };
  stream.values.forEach((value, n) => {
    try {
      for (const v of evaluateLazy(ast, value, env)) print(v);
    } catch (e) {
      if (e instanceof JqCompileError) { err += `jq: error: ${e.message} at <top-level>, line 1:\n${filter}\njq: 1 compile error\n`; code = 3; return; }
      if (!(e instanceof JqError)) throw e;
      const at = opts.nullInput ? '<unknown>' : `${where}:${stream.lines[n]}`;
      err += typeof e.value === 'string' ? `jq: error (at ${at}): ${e.message}\n` : `jq: error (at ${at}) (not a string): ${JSON.stringify(e.value)}\n`;
      code = 5;
    } finally {
      for (const d of env.debug.splice(0)) err += `${d}\n`;
    }
  });
  if (parseErr) { err += parseErr; code = 2; }
  if (opts.exit && code === 0) code = last === undefined ? 4 : truthy(last) ? 0 : 1;
  return { out, err, code };
}

/** jq after a pipe: its output, or null when argv is not jq. Throws with jq's messages when jq fails without output. */
export function jqFilter(argv: string[], input: string): string | null {
  if (argv[0] !== 'jq') return null;
  const r = jqRun(argv, input);
  if (r.code !== 0 && !r.out) throw Object.assign(new Error(r.err.replace(/\n$/, '')), { code: r.code });
  return r.out;
}

/** What the terminal says when jq is run with nothing to read (not a message of jq, which would wait for input). */
export const JQ_NO_INPUT = bi('jq: нечего читать: передайте jq вывод команды через конвейер или назовите файл', 'jq: nothing to read: pipe a command into jq or name a file');
export const jqNoInput = () => t(JQ_NO_INPUT);
