// A universal Turing machine: one fixed machine with one tape that executes
// any one-tape machine with at most three symbols, reading the machine's
// table from its own tape. It is an ordinary machine of this engine, built
// here as a table, and the encoding is described in the engine's reference
// (README.md, "The universal machine").
//
// The tape of the universal machine:
//
//   >  *rule,rule,rule  +rule,rule,rule  …  |  data
//
// - `>` marks the left end.
// - Each group `*…` holds the rules of one state of the simulated machine,
//   in the order of its states; the group of the current state starts with
//   `+` instead of `*`.
// - A group has three rules, for the blank, the second and the third symbol
//   of the simulated machine. A rule is the symbol to write (a, b or c), the
//   move (L, R or N) and the number of the next state in unary (1 for the
//   first state, 11 for the second…). A missing rule is `aH`: the simulated
//   machine halts there.
// - After `|` comes the simulated tape: a stands for the blank, b and c for
//   the other symbols, and the cell under the simulated head is written in
//   capitals (A, B, C).
//
// One cycle of the universal machine is one step of the simulated machine:
// find the capital letter in the data and remember it; go back to the `+`
// group and walk to the rule for that letter; remember what the rule writes
// and where it moves, and mark the rule; write and move in the data, growing
// the data to the right or shifting it right when the head leaves its left
// end; then find the next state by counting: a pointer starts before the
// first group, and for every 1 of the rule's state number it moves one group
// right; the group it stops at becomes the new `+` group.

import type { Move, TMRule, TMSpec } from './core';

export const UTM_SYMBOLS = '>)*+^,LRNHlrn1xabcABC|_';
const LETTERS = ['a', 'b', 'c'] as const;
const CAP: Record<string, string> = { a: 'A', b: 'B', c: 'C' };
const MOVE_LETTER: Record<string, Move> = { L: -1, R: 1, N: 0 };
const MARK: Record<string, string> = { L: 'l', R: 'r', N: 'n' };

/** The universal machine itself, as a table of this engine. */
export function universalMachine(): TMSpec {
  const table: Record<string, Record<string, TMRule>> = {};
  const states: string[] = [];
  const S = (q: string) => {
    if (!table[q]) {
      table[q] = {};
      states.push(q);
    }
    return table[q];
  };
  const rule = (q: string, sym: string, next: string, move: Move, write: string | null = null) => {
    S(q)[sym] = { write: [write], move: [move], next };
    S(next);
  };
  /** Every symbol not listed: move and keep the state. */
  const pass = (q: string, move: Move, except: string) => {
    for (const ch of UTM_SYMBOLS) if (!except.includes(ch) && !S(q)[ch]) rule(q, ch, q, move);
  };

  // 1. Find the head in the data and remember its symbol.
  for (const k of LETTERS) rule('find', CAP[k], `back_${k}`, -1);
  pass('find', 1, 'ABC');
  // 2. Back to the current group, then to the rule for that symbol.
  rule('back_a', '+', 'get_w', 1);
  rule('back_b', '+', 'skip1', 1);
  rule('back_c', '+', 'skip2', 1);
  for (const k of LETTERS) pass(`back_${k}`, -1, '+');
  rule('skip2', ',', 'skip1', 1);
  pass('skip2', 1, ',');
  rule('skip1', ',', 'get_w', 1);
  pass('skip1', 1, ',');
  // 3. Read what to write and where to move; mark the rule; or halt.
  S('halt');
  for (const w of LETTERS) {
    rule('get_w', w, `get_d_${w}`, 1);
    rule(`get_d_${w}`, 'H', 'halt', 0);
    for (const d of ['L', 'R', 'N']) {
      rule(`get_d_${w}`, d, `go_${w}_${d}`, 1, MARK[d]);
      // 4. Go to the head in the data, write and move.
      for (const k of LETTERS) rule(`go_${w}_${d}`, CAP[k], 'land', MOVE_LETTER[d], w);
      pass(`go_${w}_${d}`, 1, 'ABC');
    }
  }
  // 5. Mark the new head cell, growing or shifting the data when needed.
  for (const k of LETTERS) rule('land', k, 'ret', -1, CAP[k]);
  rule('land', '_', 'ret', -1, 'A');
  rule('land', '|', 'ins_A', 1);
  for (const x of ['A', 'a', 'b', 'c']) {
    for (const y of LETTERS) rule(`ins_${x}`, y, `ins_${y}`, 1, x);
    rule(`ins_${x}`, '_', 'ret', -1, x);
  }
  // 6. Back to the left end, clearing the current group; put the pointer before the first group.
  rule('ret', '+', 'ret', -1, '*');
  rule('ret', '>', 'seek', 1, ')');
  pass('ret', -1, '+>');
  // 7. Count the next state: for every unmarked 1 of the marked rule move the pointer one group right.
  for (const d of ['l', 'r', 'n']) rule('seek', d, 'count', 1);
  pass('seek', 1, 'lrn');
  rule('count', 'x', 'count', 1);
  rule('count', '1', 'to_ptr', -1, 'x');
  for (const end of [',', '*', '^', '|']) rule('count', end, 'restore', -1);
  rule('to_ptr', ')', 'next_group', 1, '>');
  rule('to_ptr', '>', 'find_ptr', 1);
  pass('to_ptr', -1, ')>');
  rule('find_ptr', '^', 'next_group', 1, '*');
  pass('find_ptr', 1, '^');
  rule('next_group', '*', 'to_start', -1, '^');
  pass('next_group', 1, '*');
  rule('to_start', '>', 'seek', 1);
  pass('to_start', -1, '>');
  // 8. Restore the rule and make the pointer's group current.
  rule('restore', 'x', 'restore', -1, '1');
  for (const d of ['L', 'R', 'N']) rule('restore', MARK[d], 'to_start2', -1, d);
  rule('to_start2', '>', 'set_current', 1);
  pass('to_start2', -1, '>');
  rule('set_current', '^', 'find', 1, '+');
  pass('set_current', 1, '^');
  return { name: 'universal', mode: 'tm', tapes: 1, blank: '_', start: 'find', input: '', accept: [], states, table };
}

export interface Encoding {
  /** Simulated symbol → letter (the blank is always a). */
  letters: Record<string, string>;
  symbols: string[];
  states: string[];
}

export class EncodingError extends Error {}

export function encodingOf(spec: TMSpec): Encoding {
  if (spec.tapes !== 1 || spec.mode !== 'tm') throw new EncodingError('one-tape Turing machines only');
  if (spec.accept.length) throw new EncodingError('machines without accepting states only');
  const symbols = [spec.blank];
  const add = (s: string) => {
    if (!symbols.includes(s)) symbols.push(s);
  };
  [...spec.input].forEach(add);
  for (const q of spec.states) for (const [k, r] of Object.entries(spec.table[q] ?? {})) {
    add(k);
    if (r.write[0] !== null) add(r.write[0]);
  }
  if (symbols.length > 3) throw new EncodingError('at most three symbols, the blank included');
  const letters: Record<string, string> = {};
  symbols.forEach((s, i) => (letters[s] = LETTERS[i]));
  return { letters, symbols, states: spec.states };
}

/** The input tape of the universal machine for `spec` started on `input`. */
export function encode(spec: TMSpec, input = spec.input): string {
  const e = encodingOf(spec);
  let out = '>';
  spec.states.forEach((q) => {
    out += q === spec.start ? '+' : '*';
    out += e.symbols
      .map((sym) => {
        const r = spec.table[q]?.[sym];
        if (!r) return 'aH';
        const w = e.letters[r.write[0] ?? sym];
        const d = r.move[0] < 0 ? 'L' : r.move[0] > 0 ? 'R' : 'N';
        return w + d + '1'.repeat(spec.states.indexOf(r.next) + 1);
      })
      .concat(['aH', 'aH', 'aH'])
      .slice(0, 3)
      .join(',');
  });
  out += '|';
  const data = [...input].map((ch) => e.letters[ch] ?? 'a');
  if (!data.length) data.push('a');
  data[0] = CAP[data[0]];
  return out + data.join('');
}

export interface Decoded {
  state: string;
  /** The simulated tape from the start of the data region; position 0 is the first data cell. */
  tape: Map<number, string>;
  head: number;
  /** The simulated machine halted: the universal machine stopped in `halt`. */
  halted: boolean;
}

/** Reads the simulated configuration from the universal machine's tape (as text from its left end). */
export function decode(spec: TMSpec, utmTape: string, utmState?: string): Decoded {
  const e = encodingOf(spec);
  const bar = utmTape.indexOf('|');
  const groups = utmTape.slice(0, bar);
  let g = -1;
  let cur = -1;
  for (const ch of groups) {
    if (ch === '*' || ch === '+' || ch === '^') g++;
    if (ch === '+') cur = g;
  }
  const back: Record<string, string> = {};
  for (const [s, l] of Object.entries(e.letters)) back[l] = s;
  const tape = new Map<number, string>();
  let head = 0;
  [...utmTape.slice(bar + 1)].forEach((ch, i) => {
    if (ch === '_') return;
    const lower = ch.toLowerCase();
    if (ch !== lower) head = i;
    const sym = back[lower];
    if (sym !== undefined && sym !== spec.blank) tape.set(i, sym);
  });
  return { state: cur >= 0 ? spec.states[cur] : '', tape, head, halted: utmState === 'halt' };
}
