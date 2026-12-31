// The showcase lessons of the machine, Turing machine and lambda engines
// (blocks/machine-demo, tm-demo, lambda-demo): every task's reference
// solution passes, its wrong solution and its starter fail, and the three
// blocks are hidden and complete in both languages.

import { describe, expect, it } from 'vitest';
import machineDemo from '../src/blocks/machine-demo';
import { MAX_REFERENCE, MAX_STARTER, MAX_TASK, MAX_WRONG } from '../src/blocks/machine-demo/tasks';
import tmDemo from '../src/blocks/tm-demo';
import { AB_REFERENCE, AB_STARTER, AB_TASK, AB_WRONG, ADD_REFERENCE, ADD_STARTER, ADD_TASK, ADD_WRONG } from '../src/blocks/tm-demo/tasks';
import lambdaDemo from '../src/blocks/lambda-demo';
import { OR_REFERENCE, OR_STARTER, OR_TASK, OR_WRONG, SQUARE_REFERENCE, SQUARE_STARTER, SQUARE_TASK, SQUARE_WRONG } from '../src/blocks/lambda-demo/tasks';
import { checkProgram } from '../src/engine/machine/check';
import { checkMachine } from '../src/engine/tm/check';
import { checkDefinitions } from '../src/engine/lambda/check';
import type { Bi } from '../src/core/i18n';

const SEEDS = ['demo-seed', 'another-seed', 'third'];

describe('machine-demo', () => {
  it.each(SEEDS)('the reference passes and wrong programs fail (seed %s)', (seed) => {
    expect(checkProgram(MAX_TASK, MAX_REFERENCE, seed).pass).toBe(true);
    expect(checkProgram(MAX_TASK, MAX_WRONG, seed).pass).toBe(false);
    expect(checkProgram(MAX_TASK, MAX_STARTER, seed).pass).toBe(false);
  });
});

describe('tm-demo', () => {
  it.each(SEEDS)('unary addition (seed %s)', (seed) => {
    const r = checkMachine(ADD_TASK, ADD_REFERENCE, seed);
    expect(r.cases.filter((c) => !c.pass)).toEqual([]);
    expect(checkMachine(ADD_TASK, ADD_WRONG, seed).pass).toBe(false);
    expect(checkMachine(ADD_TASK, ADD_STARTER, seed).pass).toBe(false);
  });
  it.each(SEEDS)('the automaton for ab (seed %s)', (seed) => {
    const r = checkMachine(AB_TASK, AB_REFERENCE, seed);
    expect(r.cases.filter((c) => !c.pass)).toEqual([]);
    expect(checkMachine(AB_TASK, AB_STARTER, seed).pass).toBe(false);
  });
  it('the wrong automaton fails on aab', () => {
    const r = checkMachine(AB_TASK, AB_WRONG, 'demo-seed');
    expect(r.pass).toBe(false);
    expect(r.cases.find((c) => c.input === 'aab')?.pass).toBe(false);
  });
});

describe('lambda-demo', () => {
  it('OR', () => {
    expect(checkDefinitions(OR_TASK, OR_REFERENCE).pass).toBe(true);
    expect(checkDefinitions(OR_TASK, OR_WRONG).pass).toBe(false);
    expect(checkDefinitions(OR_TASK, OR_STARTER).pass).toBe(false);
  });
  it('SQUARE', () => {
    expect(checkDefinitions(SQUARE_TASK, SQUARE_REFERENCE).pass).toBe(true);
    expect(checkDefinitions(SQUARE_TASK, SQUARE_WRONG).pass).toBe(false);
    expect(checkDefinitions(SQUARE_TASK, SQUARE_STARTER).pass).toBe(false);
  });
});

const both = (b: Bi | undefined) => !!b && typeof b === 'object' && !!(b as { ru?: string }).ru && !!(b as { en?: string }).en;

describe.each([
  ['machine-demo', machineDemo, 'machine'],
  ['tm-demo', tmDemo, 'tm'],
  ['lambda-demo', lambdaDemo, 'lambda'],
] as const)('%s block', (id, mod, widget) => {
  it('is hidden, has one lesson, and every text is in both languages', () => {
    const block = mod.blocks?.[0];
    expect(block?.id).toBe(id);
    expect(block?.hidden).toBe(true);
    const lesson = mod.lessons?.[0];
    expect(lesson?.block).toBe(id);
    expect(both(lesson?.title)).toBe(true);
    for (const s of lesson?.sections ?? []) {
      if (s.kind === 'text') expect(both(s.body), s.id).toBe(true);
      if (s.kind === 'widget') expect(s.widget, s.id).toBe(widget);
    }
    expect(lesson?.sections.some((s) => s.kind === 'text' && s.role === 'howto')).toBe(true);
  });
});
