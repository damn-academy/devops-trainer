// The pure logic of the living models of module 3, kept apart from the
// drawings so tests/csmath-m03-models.test.ts can check it: the expression
// language of the Venn model, the properties of a relation with the pair or
// triple that breaks each, the kind of a function with its reason, the room
// plans of Hilbert's hotel and the diagonal of a list of bit strings.

// ── sets: the Venn model ──────────────────────────────────────────────────

/** Which circles an element lies in: bit 0 is A, bit 1 is B, bit 2 is C. */
export type Mask = number;

export type SetExpr =
  | { k: 'set'; name: 'A' | 'B' | 'C' }
  | { k: 'not'; a: SetExpr }
  | { k: 'bin'; op: 'union' | 'inter' | 'diff'; a: SetExpr; b: SetExpr };

export const OP_SIGN = { union: '∪', inter: '∩', diff: '\\' } as const;

/**
 * Reads an expression over A, B and C: ∪ (also `|`, `+`, `u` between
 * letters), ∩ (also `&`, `*`, `n`), \ (also `-`), the complement A′ (also
 * `A'`, or a prefix `!`, `~`, `¬` as in the logic lessons), brackets. Union and intersection bind equally and group from the
 * left, as in most textbooks the learner may meet, so the model asks for
 * brackets in mixed expressions instead of guessing.
 */
export function parseSetExpr(src: string, sets: 2 | 3): { ok: true; e: SetExpr } | { ok: false; at: number; why: 'char' | 'letter' | 'bracket' | 'end' | 'mixed' } {
  const s = src.replace(/\s+/g, '');
  let i = 0;
  const allowed = sets === 3 ? 'ABC' : 'AB';
  type R = { ok: true; e: SetExpr } | { ok: false; at: number; why: 'char' | 'letter' | 'bracket' | 'end' | 'mixed' };
  const opAt = (): 'union' | 'inter' | 'diff' | null => {
    const c = s[i];
    if (c === '∪' || c === '|' || c === '+' || c === 'u' || c === 'U') return 'union';
    if (c === '∩' || c === '&' || c === '*' || c === 'n') return 'inter';
    if (c === '\\' || c === '-' || c === '∖') return 'diff';
    return null;
  };
  const atom = (): R => {
    const c = s[i];
    if (c === undefined) return { ok: false, at: i, why: 'end' };
    let r: R;
    // A prefix «не» from the logic lessons: !A, ~A and ¬A mean the complement A′ (persona rerun, 01.01.2027).
    if (c === '!' || c === '~' || c === '¬') {
      i++;
      const inner = atom();
      return inner.ok ? { ok: true, e: { k: 'not', a: inner.e } } : inner;
    }
    if (c === '(') {
      i++;
      r = expr();
      if (!r.ok) return r;
      if (s[i] !== ')') return { ok: false, at: i, why: 'bracket' };
      i++;
    } else if (/[ABC]/.test(c)) {
      if (!allowed.includes(c)) return { ok: false, at: i, why: 'letter' };
      i++;
      r = { ok: true, e: { k: 'set', name: c as 'A' | 'B' | 'C' } };
    } else return { ok: false, at: i, why: 'char' };
    while (s[i] === '′' || s[i] === "'") {
      i++;
      r = { ok: true, e: { k: 'not', a: r.e } };
    }
    return r;
  };
  const expr = (): R => {
    let left = atom();
    if (!left.ok) return left;
    let first: 'union' | 'inter' | 'diff' | null = null;
    for (let op = opAt(); op; op = opAt()) {
      // A chain that mixes ∪ with ∩ needs brackets; so does any chain with \.
      if (first && (op !== first || op === 'diff')) return { ok: false, at: i, why: 'mixed' };
      first = op;
      i++;
      const right = atom();
      if (!right.ok) return right;
      left = { ok: true, e: { k: 'bin', op, a: left.e, b: right.e } };
    }
    return left;
  };
  const r = expr();
  if (!r.ok) return r;
  if (i < s.length) return { ok: false, at: i, why: s[i] === ')' ? 'bracket' : 'char' };
  return r;
}

export function inSet(e: SetExpr, m: Mask): boolean {
  switch (e.k) {
    case 'set': return !!(m & (e.name === 'A' ? 1 : e.name === 'B' ? 2 : 4));
    case 'not': return !inSet(e.a, m);
    case 'bin': {
      const a = inSet(e.a, m), b = inSet(e.b, m);
      return e.op === 'union' ? a || b : e.op === 'inter' ? a && b : a && !b;
    }
  }
}

/** The expression written back with ∪, ∩, \ and ′, brackets where needed. */
export function showSetExpr(e: SetExpr, top = true): string {
  if (e.k === 'set') return e.name;
  if (e.k === 'not') return e.a.k === 'set' ? `${e.a.name}′` : `(${showSetExpr(e.a)})′`;
  const s = `${showSetExpr(e.a, false)} ${OP_SIGN[e.op]} ${showSetExpr(e.b, false)}`;
  return top ? s : `(${s})`;
}

/** The sub-expressions in the order they are computed (inner first), ending with the whole expression. */
export function setSteps(e: SetExpr): SetExpr[] {
  if (e.k === 'set') return [];
  if (e.k === 'not') return [...setSteps(e.a), e];
  return [...setSteps(e.a), ...setSteps(e.b), e];
}

/** The regions (masks) an expression covers among the masks of `sets` circles. */
export function regionsOf(e: SetExpr, sets: 2 | 3): Mask[] {
  return Array.from({ length: sets === 3 ? 8 : 4 }, (_, m) => m).filter((m) => inSet(e, m));
}

// ── relations ─────────────────────────────────────────────────────────────

/** A relation on {0, …, n − 1} as a list of pairs. */
export type Pair = [number, number];

export interface RelProps {
  reflexive: boolean;
  symmetric: boolean;
  antisymmetric: boolean;
  transitive: boolean;
  /** The pair or triple that breaks each property, when it fails. */
  why: { reflexive?: number; symmetric?: Pair; antisymmetric?: Pair; transitive?: [number, number, number] };
}

export function relProps(n: number, pairs: Pair[]): RelProps {
  const has = (a: number, b: number) => pairs.some(([x, y]) => x === a && y === b);
  const why: RelProps['why'] = {};
  for (let a = 0; a < n && why.reflexive === undefined; a++) if (!has(a, a)) why.reflexive = a;
  for (const [a, b] of pairs) if (!why.symmetric && !has(b, a)) why.symmetric = [a, b];
  for (const [a, b] of pairs) if (!why.antisymmetric && a !== b && has(b, a)) why.antisymmetric = [a, b];
  outer: for (const [a, b] of pairs)
    for (const [c, d] of pairs)
      if (b === c && !has(a, d)) {
        why.transitive = [a, b, d];
        break outer;
      }
  return { reflexive: why.reflexive === undefined, symmetric: !why.symmetric, antisymmetric: !why.antisymmetric, transitive: !why.transitive, why };
}

/** The classes of an equivalence relation, each sorted, in the order of their least element. */
export function classesOf(n: number, pairs: Pair[]): number[][] {
  const out: number[][] = [];
  const done = new Set<number>();
  for (let a = 0; a < n; a++) {
    if (done.has(a)) continue;
    const cls = Array.from({ length: n }, (_, b) => b).filter((b) => pairs.some(([x, y]) => x === a && y === b));
    cls.forEach((b) => done.add(b));
    out.push(cls.length ? cls : [a]);
  }
  return out;
}

/** The pairs (x, y) with y reachable from x along the given pairs, plus every (x, x): «x comes before y or is y». */
export function reachClosure(n: number, edges: Pair[]): Pair[] {
  const reach = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
  for (const [a, b] of edges) reach[a][b] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
  const out: Pair[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reach[i][j]) out.push([i, j]);
  return out;
}

/** The covering pairs of a partial order (x < y with nothing between): the lines of its Hasse diagram. */
export function hasseEdges(n: number, pairs: Pair[]): Pair[] {
  const lt = (a: number, b: number) => a !== b && pairs.some(([x, y]) => x === a && y === b);
  const out: Pair[] = [];
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      if (lt(a, b) && !Array.from({ length: n }, (_, c) => c).some((c) => lt(a, c) && lt(c, b))) out.push([a, b]);
  return out;
}

/** The level of each element in a Hasse diagram: the length of the longest chain of covering pairs below it. */
export function hasseLevels(n: number, pairs: Pair[]): number[] {
  const edges = hasseEdges(n, pairs);
  const level = Array.from({ length: n }, () => 0);
  for (let round = 0; round < n; round++) for (const [a, b] of edges) level[b] = Math.max(level[b], level[a] + 1);
  return level;
}

/** Bits of an n × n matrix, row by row, as a string of 0 and 1. */
export const pairsToBits = (n: number, pairs: Pair[]) => Array.from({ length: n * n }, (_, k) => (pairs.some(([a, b]) => a * n + b === k) ? '1' : '0')).join('');
export const bitsToPairs = (n: number, bits: string): Pair[] => Array.from({ length: n * n }, (_, k) => k).filter((k) => bits[k] === '1').map((k) => [Math.floor(k / n), k % n] as Pair);

// ── functions ─────────────────────────────────────────────────────────────

export interface FnKind {
  /** Every element of A has exactly one arrow. */
  isFunction: boolean;
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
  /** An element of A with no arrow, or with two arrows. */
  noArrow?: number;
  twoArrows?: number;
  /** Two inputs with one output. */
  clash?: [number, number, number];
  /** An element of B that no arrow reaches. */
  missed?: number;
}

/** The kind of a relation from A = {0…n−1} to B = {0…m−1} given as the list of outputs of each input (an input may have none or several). */
export function fnKind(m: number, outs: number[][]): FnKind {
  const noArrow = outs.findIndex((o) => o.length === 0);
  const twoArrows = outs.findIndex((o) => o.length > 1);
  const isFunction = noArrow < 0 && twoArrows < 0;
  const r: FnKind = { isFunction, injective: false, surjective: false, bijective: false };
  if (noArrow >= 0) r.noArrow = noArrow;
  if (twoArrows >= 0) r.twoArrows = twoArrows;
  if (!isFunction) return r;
  const f = outs.map((o) => o[0]);
  for (let a = 0; a < f.length && !r.clash; a++) for (let b = a + 1; b < f.length; b++) if (f[a] === f[b]) { r.clash = [a, b, f[a]]; break; }
  for (let y = 0; y < m; y++) if (!f.includes(y)) { r.missed = y; break; }
  r.injective = !r.clash;
  r.surjective = r.missed === undefined;
  r.bijective = r.injective && r.surjective;
  return r;
}

/** The arrows turned round: for each element of B, the elements of A that pointed to it. */
export function reverseArrows(m: number, f: number[]): number[][] {
  return Array.from({ length: m }, (_, y) => f.flatMap((x, a) => (x === y ? [a] : [])));
}

// ── Hilbert's hotel ───────────────────────────────────────────────────────

export type Arrival = 'one' | 'bus' | 'buses';
export type Rule = 'shift' | 'double' | 'diag';

/** A guest: bus 0 holds the guests already living in the hotel (seat = old room), bus 1, 2, … the newcomers; a lone newcomer is bus 1 seat 1. */
export interface Guest { bus: number; seat: number }

/** The diagonal number of (bus, seat), bus ≥ 0, seat ≥ 1: the table is walked along its diagonals bus + seat = const, starting at room 1. */
export function diagRoom(bus: number, seat: number): number {
  const d = bus + seat - 1;
  return (d * (d + 1)) / 2 + bus + 1;
}

/** The pair (bus, seat) that the diagonal walk sends to a room: the inverse of diagRoom. */
export function diagGuest(room: number): Guest {
  let d = 0;
  while (((d + 1) * (d + 2)) / 2 < room) d++;
  const bus = room - (d * (d + 1)) / 2 - 1;
  return { bus, seat: d - bus + 1 };
}

/**
 * Where a rule sends a guest, or null when the rule gives the guest no room.
 * The rules are those of the plan: n → n + 1 (a newcomer takes room 1),
 * n → 2n (newcomers of bus 1 take the odd rooms), and the walk along the
 * diagonals of the table «bus × seat».
 */
export function roomOf(arrival: Arrival, rule: Rule, g: Guest): number | null {
  const nBuses = arrival === 'buses' ? Infinity : 1;
  if (g.bus > nBuses) return null;
  if (arrival === 'one' && g.bus === 1 && g.seat > 1) return null;
  if (rule === 'shift') {
    if (g.bus === 0) return g.seat + 1;
    return g.bus === 1 && g.seat === 1 ? 1 : null;
  }
  if (rule === 'double') {
    if (g.bus === 0) return 2 * g.seat;
    return g.bus === 1 ? 2 * g.seat - 1 : null;
  }
  return diagRoom(g.bus, g.seat);
}

/** The guests who arrive (bus ≥ 1) in a scenario, the first `k` of each bus up to `buses` buses. */
export function newcomers(arrival: Arrival, k: number, buses = 4): Guest[] {
  if (arrival === 'one') return [{ bus: 1, seat: 1 }];
  const out: Guest[] = [];
  for (let b = 1; b <= (arrival === 'bus' ? 1 : buses); b++) for (let s = 1; s <= k; s++) out.push({ bus: b, seat: s });
  return out;
}

export interface HotelCheck {
  /** The first guest left without a room, if any. */
  homeless?: Guest;
  /** Two guests sent to one room, if any. */
  shared?: [Guest, Guest, number];
  /** The rooms 1…rooms and who lives in each after the move (null: empty). */
  plan: (Guest | null)[];
}

/** Checks a rule on the first `k` old guests and the first `k` newcomers of each bus, and lays out the rooms 1…rooms. */
export function checkHotel(arrival: Arrival, rule: Rule, rooms = 30, k = 40): HotelCheck {
  const guests: Guest[] = [...Array.from({ length: k }, (_, i) => ({ bus: 0, seat: i + 1 })), ...newcomers(arrival, k)];
  const at = new Map<number, Guest>();
  const r: HotelCheck = { plan: Array.from({ length: rooms }, () => null) };
  for (const g of guests) {
    const room = roomOf(arrival, rule, g);
    if (room === null) {
      if (!r.homeless) r.homeless = g;
      continue;
    }
    const other = at.get(room);
    if (other && !r.shared) r.shared = [other, g, room];
    at.set(room, g);
    if (room <= rooms) r.plan[room - 1] = g;
  }
  return r;
}

// ── the diagonal ──────────────────────────────────────────────────────────

/** A deterministic list of bit strings (rows) for the diagonal model: the first rows look like a real attempt to list everything. */
export function bitList(kind: 'mixed' | 'counting', n: number): string[] {
  if (kind === 'counting') return Array.from({ length: n }, (_, i) => (i + 1).toString(2).split('').reverse().join('').padEnd(n, '0').slice(0, n));
  const fixed = ['000000000000', '111111111111', '010101010101', '101010101010', '001001001001', '110110110110', '000111000111', '100000000000', '011011011011', '111000111000', '010010010010', '101101101101'];
  return Array.from({ length: n }, (_, i) => fixed[i % fixed.length].padEnd(n, '0').slice(0, n));
}

/** The string that differs from row k in place k: each diagonal bit turned over. */
export function antiDiagonal(rows: string[]): string {
  return rows.map((r, k) => (r[k] === '1' ? '0' : '1')).join('');
}

/** For each row, the first place where it differs from s (−1 if equal on the shown length). */
export function firstDifference(rows: string[], s: string): number[] {
  return rows.map((r) => {
    for (let i = 0; i < Math.min(r.length, s.length); i++) if (r[i] !== s[i]) return i;
    return -1;
  });
}
