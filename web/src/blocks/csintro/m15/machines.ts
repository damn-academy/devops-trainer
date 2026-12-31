// The busy beaver task of lesson 15.5: a machine with two working states
// that halts after exactly six steps on a blank tape, checked by the busy
// beaver mode of the tm engine's check (engine/tm/check.ts). The reference
// is the champion BB(2) from the bbchallenge wiki
// (https://wiki.bbchallenge.org/wiki/Champions: 1RB1LB_1LA1RZ).

import type { TmTaskSet } from '../m14/machines';

export const BB2: TmTaskSet = {
  task: { id: 'csintro.m15.bb2', mode: 'tm', limit: 100, cases: [], beaver: { states: 2, steps: 6 } },
  starter: `input: ''
blank: '0'
start state: A
table:
  A:
    0: {write: 1, R: B}
  B:
    0: {write: 1, L: H}
  H:
`,
  pass: [`input: ''
blank: '0'
start state: A
table:
  A:
    0: {write: 1, R: B}
    1: {write: 1, L: B}
  B:
    0: {write: 1, L: A}
    1: {write: 1, R: H}
  H:
`],
  // Three working states: more than the task allows.
  fail: [`input: ''
blank: '0'
start state: A
table:
  A:
    0: {write: 1, R: B}
  B:
    0: {write: 1, R: C}
  C:
    0: {write: 1, R: D}
    1: {write: 1, R: H}
  D:
    0: {write: 1, L: C}
  H:
`],
};

export const M15_TM_SETS: TmTaskSet[] = [BB2];
