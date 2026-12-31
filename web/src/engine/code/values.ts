// Language-neutral values (types.ts `Val`): conversion from the author's
// plain JSON and from JavaScript values, equality and comparators, printing
// in the language of the task, the size of an input and the candidates the
// shrinker tries. Pure functions, shared by the worker and the Node twin.

import type { Compare, LangId, Plain, Val } from './types';

export const NONE: Val = { t: 'none' };

/** The author's plain value → Val. Integral numbers are ints, the rest floats. */
export function fromPlain(p: Plain): Val {
  if (p === null) return NONE;
  if (typeof p === 'boolean') return { t: 'bool', v: p };
  if (typeof p === 'number') return Number.isInteger(p) && !Object.is(p, -0) ? { t: 'int', v: BigInt(p).toString() } : { t: 'float', v: floatOf(p) };
  if (typeof p === 'string') return { t: 'str', v: p };
  if (Array.isArray(p)) return { t: 'list', v: p.map(fromPlain) };
  const o = p as Record<string, unknown>;
  if ('$tuple' in o) return { t: 'tuple', v: (o.$tuple as Plain[]).map(fromPlain) };
  if ('$set' in o) return { t: 'set', v: (o.$set as Plain[]).map(fromPlain) };
  if ('$int' in o) return { t: 'int', v: String(o.$int) };
  if ('$float' in o) return { t: 'float', v: o.$float as 'nan' | 'inf' | '-inf' };
  if ('$dict' in o) return { t: 'dict', v: (o.$dict as [Plain, Plain][]).map(([k, v]) => [fromPlain(k), fromPlain(v)]) };
  if ('$val' in o) return o.$val as Val;
  return { t: 'dict', v: Object.entries(o).map(([k, v]) => [{ t: 'str', v: k }, fromPlain(v as Plain)]) };
}

function floatOf(n: number): number | 'nan' | 'inf' | '-inf' {
  if (Number.isNaN(n)) return 'nan';
  if (n === Infinity) return 'inf';
  if (n === -Infinity) return '-inf';
  return n;
}

/** A JavaScript value → Val (the JavaScript adapter and the orchestrator's own generators). */
export function fromJS(x: unknown, depth = 0, seen: WeakSet<object> = new WeakSet()): Val {
  if (x === null || x === undefined) return NONE;
  if (typeof x === 'boolean') return { t: 'bool', v: x };
  if (typeof x === 'bigint') return { t: 'int', v: x.toString() };
  if (typeof x === 'number') return Number.isInteger(x) && !Object.is(x, -0) && Math.abs(x) <= Number.MAX_SAFE_INTEGER ? { t: 'int', v: String(x) } : { t: 'float', v: floatOf(x) };
  if (typeof x === 'string') return { t: 'str', v: x };
  if (typeof x === 'function') return { t: 'obj', type: 'function', repr: `[Function: ${x.name || 'anonymous'}]` };
  if (typeof x === 'symbol') return { t: 'obj', type: 'symbol', repr: x.toString() };
  const o = x as object;
  if (seen.has(o) || depth > 50) return { t: 'obj', type: 'cycle', repr: '[Circular]' };
  seen.add(o);
  try {
    if (o instanceof Tuple) return { t: 'tuple', v: o.items.map((i) => fromJS(i, depth + 1, seen)) };
    if (Array.isArray(o)) return { t: 'list', v: o.map((i) => fromJS(i, depth + 1, seen)) };
    if (ArrayBuffer.isView(o) && !(o instanceof DataView)) {
      const arr = Array.from(o as unknown as ArrayLike<number | bigint>);
      return o instanceof Uint8Array ? { t: 'bytes', v: arr.map((b) => Number(b).toString(16).padStart(2, '0')).join('') } : { t: 'list', v: arr.map((i) => fromJS(i, depth + 1, seen)) };
    }
    if (o instanceof Set) return { t: 'set', v: [...o].map((i) => fromJS(i, depth + 1, seen)) };
    if (o instanceof Map) return { t: 'dict', v: [...o].map(([k, v]) => [fromJS(k, depth + 1, seen), fromJS(v, depth + 1, seen)]) };
    const proto = Object.getPrototypeOf(o);
    if (proto === Object.prototype || proto === null) return { t: 'dict', v: Object.entries(o).map(([k, v]) => [{ t: 'str', v: k }, fromJS(v, depth + 1, seen)]) };
    const type = (o.constructor && o.constructor.name) || 'Object';
    const fields = Object.entries(o).map(([k, v]) => [k, fromJS(v, depth + 1, seen)] as [string, Val]);
    return { t: 'obj', type, repr: `${type} ${reprJS({ t: 'dict', v: fields.map(([k, v]) => [{ t: 'str', v: k }, v]) })}`, fields };
  } finally {
    seen.delete(o);
  }
}

/** A tuple for JavaScript generators that feed Python: `tuple(1, 2)`. */
export class Tuple {
  constructor(public items: unknown[]) {}
}

/** Val → a JavaScript value (arguments for the JavaScript adapter). Big integers become BigInt. */
export function toJS(v: Val): unknown {
  switch (v.t) {
    case 'none':
      return null;
    case 'bool':
      return v.v;
    case 'int': {
      const n = Number(v.v);
      return Number.isSafeInteger(n) ? n : BigInt(v.v);
    }
    case 'float':
      return v.v === 'nan' ? NaN : v.v === 'inf' ? Infinity : v.v === '-inf' ? -Infinity : v.v;
    case 'str':
      return v.v;
    case 'bytes':
      return Uint8Array.from((v.v.match(/../g) ?? []).map((b) => parseInt(b, 16)));
    case 'list':
    case 'tuple':
      return v.v.map(toJS);
    case 'set':
      return new Set(v.v.map(toJS));
    case 'dict':
      return v.v.every(([k]) => k.t === 'str') ? Object.fromEntries(v.v.map(([k, x]) => [(k as { v: string }).v, toJS(x)])) : new Map(v.v.map(([k, x]) => [toJS(k), toJS(x)]));
    case 'obj':
      return v.fields ? Object.fromEntries(v.fields.map(([k, x]) => [k, toJS(x)])) : v.repr;
  }
}

function num(v: Val): number | null {
  if (v.t === 'int') return Number(v.v);
  if (v.t === 'bool') return v.v ? 1 : 0;
  if (v.t === 'float') return v.v === 'nan' ? NaN : v.v === 'inf' ? Infinity : v.v === '-inf' ? -Infinity : v.v;
  return null;
}

/** A total order on values, used to compare sets, dict keys and unordered lists. */
export function order(a: Val, b: Val): number {
  const ka = rank(a);
  const kb = rank(b);
  if (ka !== kb) return ka - kb;
  if (a.t === 'int' && b.t === 'int') {
    const x = BigInt(a.v);
    const y = BigInt(b.v);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const na = num(a);
  const nb = num(b);
  if (na !== null && nb !== null) return na < nb ? -1 : na > nb ? 1 : Number.isNaN(na) ? (Number.isNaN(nb) ? 0 : 1) : Number.isNaN(nb) ? -1 : 0;
  const sa = canon(a);
  const sb = canon(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function rank(v: Val): number {
  return { none: 0, bool: 1, int: 1, float: 1, str: 2, bytes: 3, tuple: 4, list: 5, set: 6, dict: 7, obj: 8 }[v.t];
}

/** A canonical string: equal values give equal strings (sets and dicts sorted). */
export function canon(v: Val): string {
  switch (v.t) {
    case 'none':
      return 'N';
    case 'bool':
      return `n${v.v ? 1 : 0}`;
    case 'int':
      return Number.isSafeInteger(Number(v.v)) ? `n${Number(v.v)}` : `i${BigInt(v.v)}`;
    case 'float':
      return typeof v.v === 'number' && Number.isInteger(v.v) && !Number.isSafeInteger(v.v) ? `i${BigInt(v.v)}` : `n${v.v}`;
    case 'str':
      return `s${JSON.stringify(v.v)}`;
    case 'bytes':
      return `b${v.v}`;
    case 'list':
      return `[${v.v.map(canon).join(',')}]`;
    case 'tuple':
      return `(${v.v.map(canon).join(',')})`;
    case 'set':
      return `{${v.v.map(canon).sort().join(',')}}`;
    case 'dict':
      return `<${v.v.map(([k, x]) => `${canon(k)}:${canon(x)}`).sort().join(',')}>`;
    case 'obj':
      return `o${v.type}:${v.fields ? v.fields.map(([k, x]) => `${k}=${canon(x)}`).join(',') : v.repr}`;
  }
}

/** Equality as Python's `==` for these types: 1 == 1.0 == True, sets and dicts without order. */
export function equal(a: Val, b: Val): boolean {
  return canon(a) === canon(b);
}

/** Floats within tolerance, recursively through lists, tuples and dict values. */
export function close(a: Val, b: Val, rel = 1e-9, abs = 1e-9): boolean {
  const na = num(a);
  const nb = num(b);
  if (na !== null && nb !== null) {
    if (Number.isNaN(na) || Number.isNaN(nb)) return Number.isNaN(na) && Number.isNaN(nb);
    if (!Number.isFinite(na) || !Number.isFinite(nb)) return na === nb;
    return Math.abs(na - nb) <= Math.max(rel * Math.max(Math.abs(na), Math.abs(nb)), abs);
  }
  if ((a.t === 'list' || a.t === 'tuple') && a.t === b.t) return a.v.length === b.v.length && a.v.every((x, i) => close(x, (b.v as Val[])[i], rel, abs));
  if (a.t === 'dict' && b.t === 'dict') {
    if (a.v.length !== b.v.length) return false;
    const m = new Map(b.v.map(([k, x]) => [canon(k), x]));
    return a.v.every(([k, x]) => m.has(canon(k)) && close(x, m.get(canon(k))!, rel, abs));
  }
  return equal(a, b);
}

/** Lists compared as multisets. */
export function unordered(a: Val, b: Val): boolean {
  if ((a.t !== 'list' && a.t !== 'tuple') || (b.t !== 'list' && b.t !== 'tuple')) return equal(a, b);
  const x = a.v.map(canon).sort();
  const y = b.v.map(canon).sort();
  return x.length === y.length && x.every((s, i) => s === y[i]);
}

/** Compare by a built-in comparator; author checkers are run by the orchestrator. */
export function compareBuiltin(cmp: Compare | undefined, got: Val, expect: Val): boolean {
  if (!cmp || cmp === 'equal') return equal(got, expect);
  if (cmp === 'unordered') return unordered(got, expect);
  if (typeof cmp === 'object' && 'close' in cmp) return close(got, expect, cmp.close.rel ?? 1e-9, cmp.close.abs ?? 1e-9);
  return equal(got, expect);
}

// ── Printing ───────────────────────────────────────────────────────────────

function pyStr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = '';
  for (const ch of s) {
    if (ch === '\\') out += '\\\\';
    else if (ch === q) out += '\\' + q;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (ch.charCodeAt(0) < 32) out += '\\x' + ch.charCodeAt(0).toString(16).padStart(2, '0');
    else out += ch;
  }
  return q + out + q;
}

function pyFloat(f: number | 'nan' | 'inf' | '-inf'): string {
  if (typeof f !== 'number') return f === 'nan' ? 'nan' : f;
  if (Number.isInteger(f) && Math.abs(f) < 1e16) return f.toFixed(1);
  const s = String(f);
  return s.replace(/e\+?(-?)(\d)$/, 'e$10$2').replace('e+', 'e+');
}

/** As Python's repr(). */
export function reprPy(v: Val): string {
  switch (v.t) {
    case 'none':
      return 'None';
    case 'bool':
      return v.v ? 'True' : 'False';
    case 'int':
      return v.v;
    case 'float':
      return pyFloat(v.v);
    case 'str':
      return pyStr(v.v);
    case 'bytes':
      return "b'" + (v.v.match(/../g) ?? []).map((h) => { const c = parseInt(h, 16); return c >= 32 && c < 127 && c !== 39 && c !== 92 ? String.fromCharCode(c) : '\\x' + h; }).join('') + "'";
    case 'list':
      return `[${v.v.map(reprPy).join(', ')}]`;
    case 'tuple':
      return v.v.length === 1 ? `(${reprPy(v.v[0])},)` : `(${v.v.map(reprPy).join(', ')})`;
    case 'set':
      return v.v.length ? `{${v.v.map(reprPy).join(', ')}}` : 'set()';
    case 'dict':
      return `{${v.v.map(([k, x]) => `${reprPy(k)}: ${reprPy(x)}`).join(', ')}}`;
    case 'obj':
      return v.repr;
  }
}

/** As Node's console.log shows a value (close enough for messages). */
export function reprJS(v: Val, top = true): string {
  switch (v.t) {
    case 'none':
      return 'null';
    case 'bool':
      return String(v.v);
    case 'int':
      return Number.isSafeInteger(Number(v.v)) ? v.v : `${v.v}n`;
    case 'float':
      return v.v === 'nan' ? 'NaN' : v.v === 'inf' ? 'Infinity' : v.v === '-inf' ? '-Infinity' : String(v.v);
    case 'str':
      return top ? JSON.stringify(v.v) : `'${v.v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
    case 'bytes':
      return `Uint8Array(${v.v.length / 2}) [ ${(v.v.match(/../g) ?? []).map((h) => parseInt(h, 16)).join(', ')} ]`;
    case 'list':
    case 'tuple':
      return v.v.length ? `[ ${v.v.map((x) => reprJS(x, false)).join(', ')} ]` : '[]';
    case 'set':
      return `Set(${v.v.length}) { ${v.v.map((x) => reprJS(x, false)).join(', ')} }`;
    case 'dict':
      if (v.v.every(([k]) => k.t === 'str')) return v.v.length ? `{ ${v.v.map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test((k as { v: string }).v) ? (k as { v: string }).v : JSON.stringify((k as { v: string }).v)}: ${reprJS(x, false)}`).join(', ')} }` : '{}';
      return `Map(${v.v.length}) { ${v.v.map(([k, x]) => `${reprJS(k, false)} => ${reprJS(x, false)}`).join(', ')} }`;
    case 'obj':
      return v.repr;
  }
}

/** A value printed the way the task's language prints it. */
export function repr(v: Val, lang: LangId): string {
  return lang === 'python' ? reprPy(v) : reprJS(v);
}

/** Arguments printed as a call: `f(1, [2, 3])`. */
export function reprArgs(args: Val[], lang: LangId): string {
  return args.map((a) => repr(a, lang)).join(', ');
}

/** Cut a long text for a report. */
export function clip(s: string, max = 400): string {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// ── Size and shrinking ─────────────────────────────────────────────────────

/** Size of an input: list elements, string characters and integer digits, summed. */
export function sizeOf(v: Val): number {
  switch (v.t) {
    case 'none':
    case 'bool':
      return 0;
    case 'int':
      return v.v.replace('-', '') === '0' ? 0 : v.v.replace('-', '').length;
    case 'float':
      return 1;
    case 'str':
      return v.v.length;
    case 'bytes':
      return v.v.length / 2;
    case 'list':
    case 'tuple':
    case 'set':
      return v.v.length + v.v.reduce((s, x) => s + sizeOf(x), 0);
    case 'dict':
      return v.v.length + v.v.reduce((s, [k, x]) => s + sizeOf(k) + sizeOf(x), 0);
    case 'obj':
      return 1;
  }
}

/**
 * Smaller variants of a value, the simplest first: what a property-testing
 * shrinker tries (shorter collections, smaller numbers, shorter strings).
 */
export function shrinkVal(v: Val): Val[] {
  const out: Val[] = [];
  switch (v.t) {
    case 'int': {
      const n = BigInt(v.v);
      if (n === 0n) break;
      out.push({ t: 'int', v: '0' });
      if (n < 0n) out.push({ t: 'int', v: (-n).toString() });
      const half = n / 2n;
      if (half !== 0n && half !== n) out.push({ t: 'int', v: half.toString() });
      out.push({ t: 'int', v: (n > 0n ? n - 1n : n + 1n).toString() });
      break;
    }
    case 'float':
      if (typeof v.v === 'number' && v.v !== 0) {
        out.push({ t: 'float', v: 0 });
        if (!Number.isInteger(v.v)) out.push({ t: 'float', v: Math.trunc(v.v) });
        out.push({ t: 'float', v: v.v / 2 });
      }
      break;
    case 'bool':
      if (v.v) out.push({ t: 'bool', v: false });
      break;
    case 'str':
      if (v.v.length) {
        out.push({ t: 'str', v: '' });
        if (v.v.length > 1) out.push({ t: 'str', v: v.v.slice(0, Math.floor(v.v.length / 2)) }, { t: 'str', v: v.v.slice(Math.floor(v.v.length / 2)) });
        for (let i = 0; i < v.v.length && i < 16; i++) out.push({ t: 'str', v: v.v.slice(0, i) + v.v.slice(i + 1) });
      }
      break;
    case 'list':
    case 'tuple':
    case 'set': {
      const xs = v.v;
      if (!xs.length) break;
      const mk = (items: Val[]): Val => ({ t: v.t, v: items }) as Val;
      out.push(mk([]));
      if (xs.length > 1) out.push(mk(xs.slice(0, Math.floor(xs.length / 2))), mk(xs.slice(Math.floor(xs.length / 2))));
      for (let i = 0; i < xs.length && i < 32; i++) out.push(mk([...xs.slice(0, i), ...xs.slice(i + 1)]));
      for (let i = 0; i < xs.length && i < 32; i++) for (const s of shrinkVal(xs[i]).slice(0, 3)) out.push(mk([...xs.slice(0, i), s, ...xs.slice(i + 1)]));
      break;
    }
    case 'dict': {
      const xs = v.v;
      if (!xs.length) break;
      out.push({ t: 'dict', v: [] });
      for (let i = 0; i < xs.length && i < 32; i++) out.push({ t: 'dict', v: [...xs.slice(0, i), ...xs.slice(i + 1)] });
      for (let i = 0; i < xs.length && i < 16; i++) for (const s of shrinkVal(xs[i][1]).slice(0, 2)) out.push({ t: 'dict', v: [...xs.slice(0, i), [xs[i][0], s], ...xs.slice(i + 1)] });
      break;
    }
    default:
  }
  return out;
}

/** Smaller argument lists: each argument shrunk in turn. */
export function shrinkArgs(args: Val[]): Val[][] {
  const out: Val[][] = [];
  for (let i = 0; i < args.length; i++) for (const s of shrinkVal(args[i])) out.push([...args.slice(0, i), s, ...args.slice(i + 1)]);
  return out;
}

/**
 * Greedy shrinking: keep taking the first smaller input that still fails,
 * up to `budget` attempts. `fails` runs both implementations.
 */
export async function shrink(args: Val[], fails: (a: Val[]) => Promise<boolean>, budget = 300): Promise<Val[]> {
  let cur = args;
  let tries = 0;
  let improved = true;
  while (improved && tries < budget) {
    improved = false;
    for (const cand of shrinkArgs(cur)) {
      if (++tries > budget) break;
      if (await fails(cand)) {
        cur = cand;
        improved = true;
        break;
      }
    }
  }
  return cur;
}
