// The library of machines the engine ships with. Sources:
// - Turing's first machine: A. M. Turing, "On Computable Numbers, with an
//   Application to the Entscheidungsproblem", Proc. London Math. Soc. (2) 42
//   (1936), pp. 230–265, §3, example I (p. 233), read from the scan at
//   https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf. Turing names
//   the m-configurations with gothic letters b, c, e, f; we write them in
//   Latin letters. Every row reads "None" (a blank square), so each state
//   has one rule for the blank. The table itself is a historical text in the
//   public domain as a fact; the rendering in our format is ours.
// - Busy beaver champions: the bbchallenge wiki,
//   https://wiki.bbchallenge.org/wiki/Champions, in the standard text format
//   (states A, B, C…, entries for reading 0 and 1, Z is the halt). The
//   halting transition counts as a step, as on the wiki; this engine counts
//   it the same way because the move into Z is a step and Z has no rules.

import { spec } from './format';
import type { TMRule, TMSpec } from './core';

/** Turing 1936, §3, example I: prints 0 and 1 on every other square forever. */
export const TURING_1936 = `name: Turing 1936, example I
input: ''
blank: ' '
start state: b
table:
  b:
    ' ': {write: 0, R: c}
  c:
    ' ': {R: e}
  e:
    ' ': {write: 1, R: f}
  f:
    ' ': {R: b}
`;

/** Adds one to a binary number: the machine of module 1 in full notation. */
export const BINARY_INCREMENT = `name: binary increment
input: '1011'
blank: ' '
start state: scan
table:
  scan:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    [0, ' ']: {write: 1, L: done}
  done:
`;

export const DFA_EVEN_ONES = `name: even number of ones
mode: dfa
input: '1001'
blank: ' '
start state: even
accept states: [even]
table:
  even:
    0: even
    1: odd
  odd:
    0: odd
    1: even
`;

export const DFA_ENDS_01 = `name: ends with 01
mode: dfa
input: '1101'
blank: ' '
start state: s
accept states: [got01]
table:
  s:
    0: got0
    1: s
  got0:
    0: got0
    1: got01
  got01:
    0: got0
    1: s
`;

/** The turnstile of module 5: a coin unlocks it, a push locks it again. */
export const DFA_TURNSTILE = `name: turnstile
mode: dfa
input: 'cpcpp'
blank: ' '
start state: locked
accept states: [locked, unlocked]
table:
  locked:
    c: unlocked
    p: locked
  unlocked:
    c: unlocked
    p: locked
`;

/** A two-tape machine for the beyond task: copies the input to the second tape. */
export const TWO_TAPE_COPY = `name: copy to the second tape
tapes: 2
input: '1101'
blank: ' '
start state: copy
table:
  copy:
    '0| ': {write: '0|0', move: 'R|R', next: copy}
    '1| ': {write: '1|1', move: 'R|R', next: copy}
    ' | ': {move: 'N|N', next: done}
  done:
`;

/** Parses a machine in the standard busy beaver notation, such as 1RB1LB_1LA1RZ. */
export function fromStandard(code: string, name?: string): TMSpec {
  const groups = code.split('_');
  const names = groups.map((_, i) => String.fromCharCode(65 + i));
  const table: Record<string, Record<string, TMRule>> = {};
  const states = [...names];
  groups.forEach((g, i) => {
    table[names[i]] = {};
    for (let s = 0; s < g.length / 3; s++) {
      const t = g.slice(s * 3, s * 3 + 3);
      if (t === '---') continue;
      const next = t[2];
      table[names[i]][String(s)] = { write: [t[0]], move: [t[1] === 'L' ? -1 : 1], next };
      if (!states.includes(next)) states.push(next);
    }
  });
  for (const q of states) table[q] ??= {};
  return { name: name ?? code, mode: 'tm', tapes: 1, blank: '0', start: 'A', input: '', accept: [], states, table };
}

export interface Champion {
  n: number;
  code: string;
  steps: number;
  ones: number;
}

/** Champions of S(n), the most steps before halting (bbchallenge wiki, Champions). */
export const BB_CHAMPIONS: Champion[] = [
  { n: 2, code: '1RB1LB_1LA1RZ', steps: 6, ones: 4 },
  { n: 3, code: '1RB1RZ_1LB0RC_1LC1LA', steps: 21, ones: 5 },
  { n: 4, code: '1RB1LB_1LA0LC_1RZ1LD_1RD0RA', steps: 107, ones: 13 },
  { n: 5, code: '1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA', steps: 47_176_870, ones: 4098 },
];

export const LIBRARY: Record<string, string> = {
  'turing-1936': TURING_1936,
  increment: BINARY_INCREMENT,
  'dfa-even-ones': DFA_EVEN_ONES,
  'dfa-ends-01': DFA_ENDS_01,
  'dfa-turnstile': DFA_TURNSTILE,
  'two-tape-copy': TWO_TAPE_COPY,
};

export function libraryMachine(id: string): TMSpec {
  const bb = /^bb(\d)$/.exec(id);
  if (bb) {
    const c = BB_CHAMPIONS.find((x) => x.n === +bb[1]);
    if (c) return fromStandard(c.code, `BB(${c.n})`);
  }
  const src = LIBRARY[id];
  if (!src) throw new Error(`tm: no machine ${id} in the library`);
  return spec(src);
}
