// Additions to the shared code runner made for the csintro course: the game
// against an honest player (layer:csintro.dialog), the reference output of
// "what will this program print?" items, the greyed and counted lines of
// the tracer and the drawn editors of the exam widget.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/blocks/csintro/layer';
import { dialogSecrets, type DialogTest } from '../src/blocks/csintro/layer';
import { drawnEditors } from '../src/engine/code/exam-widget';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import { predictOutput, runForPredict, setPredictRunner } from '../src/engine/code/predict';
import { lineRuns, unreachedLines } from '../src/engine/code/tracer-view';
import type { CodeTask } from '../src/engine/code/types';
import { gradePredict } from '../src/engine/quiz/grade';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
  setPredictRunner((p) => R.run({ lang: p.lang, src: p.src, stdin: p.stdin ?? [] }));
}, 60_000);
afterAll(async () => {
  setPredictRunner(null);
  await R.close();
});

const game: DialogTest = { kind: 'layer:csintro.dialog', id: 'game', lo: 1, hi: 100, limit: 7, secrets: [1, 100, 50], count: 10 };
const task: CodeTask = { id: 'guess', lang: 'python', tests: [game] };

describe('layer:csintro.dialog', () => {
  it('passes a halving strategy', async () => {
    const src = 'lo, hi = 1, 100\nwhile True:\n    g = (lo + hi) // 2\n    print("Is it", g)\n    a = input()\n    if a == "=":\n        break\n    if a == ">":\n        lo = g + 1\n    else:\n        hi = g - 1\n';
    const r = await R.check(task, src, 'seed');
    expect(r.tests[0].cases.filter((c) => !c.pass)).toEqual([]);
    expect(r.pass).toBe(true);
    expect(r.tests[0].total).toBe(13);
    expect(r.tests[0].title?.en).toBe('A game with an honest player');
  });
  it('fails counting up one by one: too many questions', async () => {
    const src = 'g = 1\nwhile True:\n    print(g)\n    if input() == "=":\n        break\n    g += 1\n';
    const r = await R.check(task, src, 'seed');
    expect(r.pass).toBe(false);
    expect(r.tests[0].cases.find((c) => !c.pass)?.say?.ru).toMatch(/больше 7 вопросов/);
  });
  it('fails a program that never asks and one that crashes', async () => {
    expect((await R.check(task, 'print(50)\n', 'seed')).pass).toBe(false);
    const crash = await R.check(task, 'print(x)\n', 'seed');
    expect(crash.pass).toBe(false);
    expect(crash.tests[0].cases[0].error?.type).toBe('NameError');
  });
  it('draws the same extra secrets for one seed and others for another', () => {
    expect(dialogSecrets(game, 'a')).toEqual(dialogSecrets(game, 'a'));
    expect(dialogSecrets(game, 'a')).not.toEqual(dialogSecrets(game, 'b'));
    expect(dialogSecrets(game, 'a').every((n) => n >= 1 && n <= 100)).toBe(true);
  });
});

describe('predict-output with a program', () => {
  it('takes the reference from the runner, with the error line after an error', async () => {
    expect(await runForPredict({ lang: 'python', src: 'print(7 // 2)\nprint("a" * 3)\n' })).toBe('3\naaa\n');
    expect(await runForPredict({ lang: 'python', src: 'print(1)\nprint("7" + 2)\n' })).toBe('1\nTypeError: can only concatenate str (not "int") to str\n');
    expect(predictOutput({ ok: true, stdout: 'x', stderr: '', ms: 1 })).toBe('x');
  });
  it('grades a free answer by the real output', async () => {
    const item = { id: 'p', kind: 'predict-output' as const, prompt: { ru: '?', en: '?' }, command: '', program: { lang: 'python', src: 'x = 2 + 3 * 4\nprint(x)\n' } };
    expect((await gradePredict(item, '14')).correct).toBe(true);
    expect((await gradePredict(item, '20')).correct).toBe(false);
  });
});

describe('tracer lines', () => {
  it('greys the branch that did not run, never else:, and nothing when the recording was cut', async () => {
    const src = 'age = 70\nif age < 7:\n    fare = 0\nelse:\n    fare = 30\nprint(fare)\n';
    const tr = await R.trace('python', src);
    expect(unreachedLines(src, tr.steps)).toEqual([3]);
    expect(unreachedLines(src, tr.steps, true)).toEqual([]);
  });
  it('counts how many times each line ran', async () => {
    const src = 'n = 0\nwhile n < 3:\n    n += 1\nprint(n)\n';
    const tr = await R.trace('python', src);
    const runs = lineRuns(tr.steps);
    expect(runs.get(3)).toBe(3);
    expect(runs.get(2)).toBe(4);
    expect(runs.get(4)).toBe(1);
  });
});

describe('code.exam', () => {
  const props = { editors: { a: { id: 'a', lang: 'python', starter: '' }, b: { id: 'b', lang: 'python', starter: '' }, c: { id: 'c', lang: 'python', starter: '' } } };
  it('shows the drawn editors in their order, or all of them', () => {
    expect(drawnEditors(props, ['c', 'a']).map(([id]) => id)).toEqual(['a', 'c']);
    expect(drawnEditors(props).map(([id]) => id)).toEqual(['a', 'b', 'c']);
  });
});
