// Module 17 of csintro: the reference programs of the toy computer pass
// their checks on fixed and generated cases, the wrong ones and the
// starters fail, the Baby runs Kilburn's program to the answers recorded on
// 21 June 1948, and the numbers the lessons and quiz items state about runs
// are what the engine computes.

import { describe, expect, it } from 'vitest';
import { checkProgram } from '../src/engine/machine/check';
import { assemble } from '../src/engine/machine/asm';
import { createState, run, step } from '../src/engine/machine/core';
import { profileById } from '../src/engine/machine/profiles';
import { kilburn1948 } from '../src/engine/machine/profiles/ssem';
import { TOY_SUM_1_TO_10 } from '../src/engine/machine/profiles/toycpu';
import { LOADP_DOC } from '../src/blocks/csintro/m17/docs';
import { shelfRun } from '../src/blocks/csintro/m17/models/shelf';
import { DIFF, PL_MIN, EX_ABS, EX_ARRAY, EX_MAX, EX_MUL, PRICE_PROGRAM, SUM_N, TRIPLE, type MachineSet } from '../src/blocks/csintro/m17/machine';

const SETS: MachineSet[] = [DIFF, SUM_N, TRIPLE, EX_MAX, EX_MUL, EX_ABS, EX_ARRAY, PL_MIN];
const toy = profileById('toycpu');

function runToy(src: string, input: number[] = [], limit = 100000) {
  const s = createState(toy, assemble(toy, src).cells, input);
  run(s, limit);
  return s;
}

describe('machine tasks of module 17', () => {
  for (const set of SETS) {
    it(`${set.task.id}: references pass, wrong programs and the starter fail`, () => {
      for (const seed of ['a', 'b', 'c'])
        for (const [i, src] of set.pass.entries()) {
          const r = checkProgram(set.task, src, seed);
          expect(r.errors, `${set.task.id} pass ${i}`).toEqual([]);
          expect(r.pass, `${set.task.id} pass ${i} seed ${seed}: ${JSON.stringify(r.cases.filter((c) => !c.pass))}`).toBe(true);
        }
      for (const [i, src] of set.fail.entries()) expect(checkProgram(set.task, src, 'a').pass, `${set.task.id} fail ${i}`).toBe(false);
      expect(checkProgram(set.task, set.starter, 'a').pass, `${set.task.id} starter`).toBe(false);
    });
  }
});

describe('runs the lessons describe', () => {
  it('the program of lesson 17.1 prints 12, and SUB in cell 1 makes it print 2', () => {
    expect(runToy(PRICE_PROGRAM).out).toEqual([12]);
    expect(runToy(PRICE_PROGRAM.replace('ADD b', 'SUB b')).out).toEqual([2]);
    const cells = assemble(toy, PRICE_PROGRAM).cells;
    expect(cells.slice(0, 6)).toEqual([0x24, 0x65, 0x02, 0x00, 7, 5]);
    expect(0x85).toBe(assemble(toy, 'SUB 5').cells[0]);
  });
  it('the sum of 1..10 outputs 55 after 84 instructions', () => {
    const s = runToy(TOY_SUM_1_TO_10);
    expect(s.out).toEqual([55]);
    expect(s.halted).toBe('halt');
    expect(s.steps).toBe(84);
  });
  it('register states after k instructions of the sum program (quiz items)', () => {
    const s = createState(toy, assemble(toy, TOY_SUM_1_TO_10).cells, []);
    const seen: { pc: number; a: number }[] = [];
    for (let k = 0; k < 84; k++) {
      step(s);
      seen.push({ pc: s.regs.PC, a: s.regs.A });
    }
    // After 5 instructions: LOADI 10, STORE n, LOAD sum, ADD n, STORE sum.
    expect(seen[4]).toEqual({ pc: 5, a: 10 });
    // After 8 instructions: ... LOAD n, SUB one, STORE n: A holds 9.
    expect(seen[7]).toEqual({ pc: 8, a: 9 });
    // After 10 instructions the jump JMP loop has put 2 into PC.
    expect(seen[9]).toEqual({ pc: 2, a: 9 });
    // Exam items: after 12 instructions, and near the halt after 83.
    expect(seen[11]).toEqual({ pc: 4, a: 19 });
    expect(seen[82]).toEqual({ pc: 12, a: 55 });
  });
  it('the sum program: n and sum live in cells 13 and 14, LOADI 10 is 26, STORE n is 77, and without STORE n after SUB it never halts', () => {
    const r = assemble(toy, TOY_SUM_1_TO_10);
    expect(r.cells[0]).toBe(26);
    expect(r.cells[1]).toBe(77);
    const s = runToy(TOY_SUM_1_TO_10);
    expect(s.mem[13]).toBe(0);
    expect(s.mem[14]).toBe(55);
    const broken = TOY_SUM_1_TO_10.replace('        SUB one\n        STORE n        ; n = n - 1\n', '        SUB one\n');
    expect(broken).not.toBe(TOY_SUM_1_TO_10);
    expect(runToy(broken, [], 20000).halted).toBe('limit');
  });
  it('the Baby finds the highest proper factors recorded on 21 June 1948', () => {
    const ssem = profileById('ssem');
    for (const [a, f] of [[4537, 349], [3141, 1047]]) {
      const src = kilburn1948(a);
      const s = createState(ssem, assemble(ssem, src).cells, []);
      run(s, 10_000_000);
      expect(s.halted).toBe('halt');
      // Line 20 holds the answer minus one, as the notebook page of 21 June says.
      expect(s.mem[20]).toBe(f - 1);
    }
  });
});

describe('the help page and the shelf', () => {
  it('the LOADP example of the help page prints 99', () => {
    const ex = LOADP_DOC.sections.find((x) => x.id === 'EXAMPLE')!.body.split('\n\n')[0];
    expect(runToy(ex).out).toEqual([99]);
  });
  it('the shelf: the model numbers and the quiz items', () => {
    const loop = ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'];
    expect(shelfRun(loop, 3).hits).toBe(0);
    expect(shelfRun(loop, 4).hits).toBe(8);
    const five = [...'ABCDEABCDEABCDE'];
    expect(shelfRun(five, 4).hits).toBe(0);
    expect(shelfRun(['A', 'B', 'A', 'C', 'A'], 2).hits).toBe(2);
    expect(Math.round(8_000_000 / 86_400)).toBe(93);
  });
});
