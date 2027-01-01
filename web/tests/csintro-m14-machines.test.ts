// Module 14 of csintro: every Turing machine and automaton task of the
// lessons, the lab, the exam and the placement check has reference machines
// that the tm engine's check accepts on many seeds, typical wrong machines
// it rejects, and a starter it rejects; the worked palindrome passes its
// own tapes. The counts quoted in the lessons are checked here as well.

import { describe, expect, it } from 'vitest';
import { checkMachine } from '../src/engine/tm/check';
import { TM } from '../src/engine/tm/core';
import { runFast } from '../src/engine/tm/fast';
import { spec } from '../src/engine/tm/format';
import { libraryMachine } from '../src/engine/tm/machines';
import { decode, encode, universalMachine } from '../src/engine/tm/utm';
import { M14_TM_SETS, PALINDROME, PALINDROME_TASK } from '../src/blocks/csintro/m14/machines';
import { M15_TM_SETS } from '../src/blocks/csintro/m15/machines';
import { P4_TM_SETS } from '../src/blocks/csintro/exams/part4-tasks';
import { FINAL_TM_SETS } from '../src/blocks/csintro/exams/final-tasks';
import { caStep } from '../src/blocks/csintro/m14/models/cellular';

const SEEDS = ['a', 'b', 'c', 'learner-7', 'csintro'];

describe('module 14 machines', () => {
  for (const set of [...M14_TM_SETS, ...M15_TM_SETS, ...P4_TM_SETS, ...FINAL_TM_SETS])
    it(`${set.task.id}: references pass, wrong machines and the starter fail`, () => {
      for (const [i, src] of set.pass.entries())
        for (const seed of SEEDS) {
          const r = checkMachine(set.task, src, seed);
          expect(r.pass, `${set.task.id} reference ${i} seed ${seed}: ${JSON.stringify(r.errors)} ${JSON.stringify(r.cases.find((c) => !c.pass))}`).toBe(true);
        }
      for (const [i, src] of set.fail.entries()) {
        const r = checkMachine(set.task, src, 'a');
        expect(r.errors, `${set.task.id} wrong ${i} must parse`).toEqual([]);
        expect(r.pass, `${set.task.id} wrong ${i}`).toBe(false);
      }
      const st = checkMachine(set.task, set.starter, 'a');
      expect(st.pass, `${set.task.id} starter`).toBe(false);
    });

  it('the worked palindrome passes its tapes', () => {
    for (const seed of SEEDS) expect(checkMachine(PALINDROME_TASK, PALINDROME, seed).pass).toBe(true);
  });

  it('Turing’s first machine prints 0 1 0 1 on every other cell, and the increment machine adds one', () => {
    const t = new TM(libraryMachine('turing-1936'), '');
    t.run(8);
    expect(t.tapeString(0)).toBe('0 1 0 1');
    const inc = runFast(libraryMachine('increment'), 100, { input: '1011' });
    expect(inc.outcome).toBe('halt');
    expect(inc.steps).toBe(8);
  });

  it('the universal machine runs the increment machine: steps of the universal machine per simulated step', () => {
    const sim = libraryMachine('increment');
    const u = new TM(universalMachine(), encode(sim, '1011'));
    let prev = 0;
    const per: number[] = [];
    let sims = 0;
    while (!u.outcome && u.steps < 200000) {
      const before = u.state;
      u.step();
      if (u.state === 'find' && before !== 'find') {
        per.push(u.steps - prev);
        prev = u.steps;
        sims++;
      }
    }
    const d = decode(sim, u.tapeString(0), u.state);
    expect([...d.tape.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]).join('')).toBe('1100');
    expect(sims).toBeGreaterThan(5);
    console.log('utm increment 1011', { universal: u.steps, cycles: sims, per });
  });

  it('a delete of the blank rule of carry leaves the machine stuck', () => {
    const s = spec(`input: '111'
blank: ' '
start state: scan
table:
  scan:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    0: {write: 1, L: done}
  done:
`);
    const r = runFast(s, 100, { input: '111' });
    expect(r.outcome).toBe('stuck');
  });
});

describe('the cellular automaton scene', () => {
  it('computes rule 110, 30 and 90 as Wolfram numbered them', () => {
    // A single black cell: rule 90 gives the two neighbours, rule 30 the cell and both neighbours, rule 110 the cell and its left neighbour.
    const row = [0, 0, 0, 1, 0, 0, 0];
    expect(caStep(row, 90)).toEqual([0, 0, 1, 0, 1, 0, 0]);
    expect(caStep(row, 30)).toEqual([0, 0, 1, 1, 1, 0, 0]);
    expect(caStep(row, 110)).toEqual([0, 0, 1, 1, 0, 0, 0]);
  });
});
