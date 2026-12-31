// Tasks of the Turing machine showcase with reference and wrong machines,
// kept apart from the lesson so the tests check them (tests/tm-demo.test.ts).

import type { TmTask } from '../../engine/tm/check';

const unary = (n: number) => '1'.repeat(n);

/** Unary addition: 111+11 becomes 11111; the machine halts in a final state. */
export const ADD_TASK: TmTask = {
  id: 'unary-add',
  mode: 'tm',
  limit: 2000,
  cases: [
    { input: '11+1', tape: '111', halt: true },
    { input: '1+111', tape: '1111', halt: true },
    { input: '+11', tape: '11', halt: true },
    { input: '+', tape: '', halt: true },
  ],
  gen: (rng) => {
    const a = rng.int(0, 7);
    const b = rng.int(0, 7);
    return { input: `${unary(a)}+${unary(b)}`, tape: unary(a + b), halt: true };
  },
  genCount: 6,
};

export const ADD_STARTER = `input: '11+1'
blank: ' '
start state: scan
table:
  scan:
    1: R
`;

export const ADD_REFERENCE = `input: '11+1'
blank: ' '
start state: scan
table:
  scan:
    1: R
    +: {write: 1, R: toend}
  toend:
    1: R
    ' ': {L: erase}
  erase:
    1: {write: ' ', L: done}
  done:
`;

/** Wrong: turns the plus into a one but forgets to remove the extra one. */
export const ADD_WRONG = `input: '11+1'
blank: ' '
start state: scan
table:
  scan:
    1: R
    +: {write: 1, R: toend}
  toend:
    1: R
    ' ': {L: done}
  done:
`;

/** A finite automaton over a and b that accepts the strings containing ab. */
export const AB_TASK: TmTask = {
  id: 'dfa-ab',
  mode: 'dfa',
  limit: 1000,
  cases: [
    { input: 'ab', accept: true },
    { input: 'ba', accept: false },
    { input: 'bbab', accept: true },
    { input: 'aaa', accept: false },
    { input: '', accept: false },
    { input: 'aab', accept: true },
  ],
  gen: (rng) => {
    const w = Array.from({ length: rng.int(0, 8) }, () => rng.choice(['a', 'b'])).join('');
    return { input: w, accept: w.includes('ab') };
  },
  genCount: 8,
};

export const AB_STARTER = `mode: dfa
input: 'bab'
blank: ' '
start state: s
accept states: [s]
table:
  s:
    a: s
    b: s
`;

export const AB_REFERENCE = `mode: dfa
input: 'bab'
blank: ' '
start state: s
accept states: [found]
table:
  s:
    a: sawA
    b: s
  sawA:
    a: sawA
    b: found
  found:
    a: found
    b: found
`;

/** Wrong: forgets that after "aa" the next b still completes ab. */
export const AB_WRONG = `mode: dfa
input: 'bab'
blank: ' '
start state: s
accept states: [found]
table:
  s:
    a: sawA
    b: s
  sawA:
    a: s
    b: found
  found:
    a: found
    b: found
`;
