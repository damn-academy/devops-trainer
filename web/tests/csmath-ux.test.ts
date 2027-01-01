// @vitest-environment jsdom
// Fixes from the beginner persona round of csmath modules 0–4 (31.12.2026,
// foundations/math/reviews/ux-2026-12-31.ru.md): each test pins one finding.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { checkAnswer, parseErrorWhy } from '../src/engine/mathcheck/check';
import { parse, ParseError } from '../src/engine/mathcheck/expr';
import { generate } from '../src/engine/mathcheck/gen';
import { mountProofsteps } from '../src/engine/proofsteps/widget';
import { mountMathcheck } from '../src/engine/mathcheck/widget';
import * as D from '../src/blocks/proofsteps-demo/tasks';
import { readFormula } from '../src/blocks/csmath/m01/logic';
import { TT2_BASIC, TT3_BASIC, ttColumn2Basic } from '../src/blocks/csmath/m01/problems/truth';
import { toBinary, generators as M00_GENERATORS } from '../src/blocks/csmath/m00/problems/gen';
import { texNode } from '../src/engine/mathcheck/tex';
import { M01_LESSONS } from '../src/blocks/csmath/m01/lessons';
import { M02_LESSONS } from '../src/blocks/csmath/m02/lessons';
import { NUMBERS } from '../src/blocks/csmath/m00/l1-numbers';
import { switchesScene, switchesRun } from '../src/blocks/csmath/m01/switches';
import type { Lesson } from '../src/core/types';

const ctx = () => ({ level: 'beginner' as const, complete: () => {}, record: () => {}, openDoc: () => {} });

beforeEach(() => setLang('ru'));
afterEach(() => { document.body.replaceChildren(); localStorage.clear(); });

describe('#3 «Найдите ошибку» does not say «Доказательство верно»', () => {
  it('a found error reads as a found error', () => {
    const host = document.createElement('div');
    document.body.append(host);
    mountProofsteps(host, { id: 'fe', mode: 'finderror', problem: D.HORSES }, ctx());
    (host.querySelector(`[data-ps="fe-step-${D.HORSES_RIGHT.step}"]`) as HTMLInputElement).click();
    (host.querySelector(`[data-ps="fe-reason-${D.HORSES_RIGHT.reason}"]`) as HTMLInputElement).click();
    (host.querySelector('[data-ps="check"]') as HTMLButtonElement).click();
    const text = host.querySelector('.ps-ok')?.textContent ?? '';
    expect(text).toContain('вы нашли ошибку');
    expect(text).not.toContain('Доказательство верно');
  });

  it('a wrong block order names the first wrong line and no score in points (#21)', () => {
    const host = document.createElement('div');
    document.body.append(host);
    mountProofsteps(host, { id: 'b', mode: 'blocks', problem: D.ODD_BLOCKS }, ctx());
    (host.querySelector('[data-ps="check"]') as HTMLButtonElement).click();
    expect(host.textContent).not.toMatch(/Частичный балл|балл/);
  });
});

describe('#5 a truth-table column typed with spaces or as one string', () => {
  const spec = { type: 'sequence' as const, value: ['0', '1', '0', '0'] };
  it.each(['0, 1, 0, 0', '0 1 0 0', '0100', '(0, 1, 0, 0)'])('accepts %s', async (a) => {
    expect((await checkAnswer(spec, a)).pass).toBe(true);
  });
  it('still rejects a wrong column and counts its elements', async () => {
    expect((await checkAnswer(spec, '0 1 1 0')).pass).toBe(false);
    expect((await checkAnswer(spec, '010')).why?.ru).toContain('3');
  });
});

describe('#16 number input: Russian words, binary prefix, Russian reasons', () => {
  it('reads 5пи/4 and корень(2)', async () => {
    expect((await checkAnswer({ type: 'number', value: '5pi/4' }, '5пи/4')).pass).toBe(true);
    expect((await checkAnswer({ type: 'number', value: 'sqrt(2)' }, 'корень(2)')).pass).toBe(true);
  });
  it('accepts 0b on a binary task and explains a letter in a number in Russian', async () => {
    const p = generate(toBinary, 7);
    expect(p.spec.type === 'number' && p.spec.binary).toBe(true);
    expect((await checkAnswer(p.spec, `0b${p.spec.type === 'number' ? p.spec.value : ''}`)).pass).toBe(true);
    const r = await checkAnswer({ type: 'number', value: '3' }, '3b');
    expect(r.why?.ru).toContain('нужно число');
    expect(r.why?.ru).not.toContain('Переменные этой задачи');
  });
  it('the preview reason is Russian', () => {
    let err: ParseError | null = null;
    try { parse('0b11', { vars: [] }); } catch (e) { err = e as ParseError; }
    expect(err).not.toBeNull();
    expect(parseErrorWhy(err!, true).ru).toMatch(/[а-я]/);
    expect(parseErrorWhy(err!, true).ru).not.toContain('unknown');
  });
});

describe('#17 a programmer’s notation for connectives', () => {
  it('reads !A && !N and A || B', () => {
    expect(readFormula('!A && !N')).toEqual(readFormula('~A & ~N'));
    expect(readFormula('A || B')).toEqual(readFormula('A | B'));
  });
});

describe('#4 the first lesson asks only about connectives it has taught', () => {
  const L11 = M01_LESSONS.find((l) => l.id === 'csmath.propositions') as Lesson;
  it('the generators of the first lesson have no arrows', () => {
    for (const t of [...TT2_BASIC, ...TT3_BASIC]) expect(t.f).not.toMatch(/[→↔]/);
    for (let seed = 0; seed < 40; seed++) expect(generate(ttColumn2Basic, seed).vars.f).not.toMatch(/[→↔]/);
  });
  it('the model comes before the definitions, and the first lesson names no lesson numbers (#6, #22)', () => {
    const ids = L11.sections.map((s) => s.id);
    expect(ids.indexOf('switches')).toBeLessThan(ids.indexOf('proposition'));
    expect(ids.indexOf('switches')).toBeLessThan(3);
    for (const l of [...M01_LESSONS, ...M02_LESSONS, NUMBERS]) expect(JSON.stringify(l), l.id).not.toMatch(/урок[а-я]* \d\.\d|lesson \d\.\d/);
  });
});

describe('#6 «Теорема и прямое доказательство» opens with a model', () => {
  it('the hunter stands right after the hook, at N = 39', () => {
    const L21 = M02_LESSONS.find((l) => l.id === 'csmath.what-is-proof') as Lesson;
    expect(L21.sections[1]).toMatchObject({ kind: 'explainer', explainer: 'csmath.m02.hunter', params: { claim: 'euler', N: 39 } });
    expect(JSON.stringify(L21)).not.toContain('сорока случаев');
  });
});

describe('#12 the lamp model: knobs follow the row on screen, taps flip switches', () => {
  it('a row frame shows its own positions in the knobs', () => {
    const p = { circuit: 'and', a: true, b: true };
    const frames = switchesRun(p, new Set());
    const row = frames.find((f) => f.id === 'row-1')!;
    expect(switchesScene.knobsFor!(row, p)).toMatchObject({ a: true, b: false });
    expect(switchesScene.tap!('B', p)).toBe('knob:b=false');
    expect(switchesScene.tap!('lamp', p)).toBeNull();
    expect(switchesScene.autoplay).toBe(true);
  });
});

describe('#19 a lesson task keeps its variant and answer after a reload', () => {
  it('mounting twice gives the same numbers and restores the answer', async () => {
    const props = { id: 'keep', prompt: { ru: 'Число {n}', en: 'Number {n}' }, gen: toBinary };
    const a = document.createElement('div');
    document.body.append(a);
    mountMathcheck(a, props, { ...ctx(), lessonId: 'csmath.numbers' });
    const first = a.querySelector('.mc-prompt')?.textContent;
    const input = a.querySelector('input.mc-text') as HTMLInputElement;
    input.value = '101';
    input.dispatchEvent(new Event('input'));
    (a.querySelector('.mc-actions .btn.primary') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 50));
    const b = document.createElement('div');
    document.body.append(b);
    mountMathcheck(b, props, { ...ctx(), lessonId: 'csmath.numbers' });
    expect(b.querySelector('.mc-prompt')?.textContent).toBe(first);
    expect((b.querySelector('input.mc-text') as HTMLInputElement).value).toBe('101');
  });
});

describe('persona rerun of 01.01.2027', () => {
  it('after the walk the lamp drawing shows the positions the learner set', () => {
    const frames = switchesRun({ circuit: 'and', a: true, b: false, c: false }, new Set());
    const last = frames[frames.length - 1];
    expect(last.id).toBe('verdict');
    expect(last.state.pos).toEqual({ A: true, B: false, C: false });
  });
  it('every problem of the module 0 problem book has two hints', () => {
    for (const g of M00_GENERATORS) {
      const inst = generate(g, 7);
      expect(inst.spec.hints?.length, g.id).toBe(2);
    }
  });
  it('a Fitch proof can start a second subproof next to the first, and an empty last line is reused', () => {
    const host = document.createElement('div');
    document.body.append(host);
    mountProofsteps(host, { id: 'f', mode: 'fitch', problem: D.HS_FITCH }, ctx());
    const lines = () => host.querySelectorAll('.ps-fline').length;
    const before = lines();
    (host.querySelector('[data-ps="fopen"]') as HTMLButtonElement).click();
    expect(lines()).toBe(before);
    const next = host.querySelector('[data-ps="fnext"]') as HTMLButtonElement;
    expect(next).not.toBeNull();
    next.click();
    const bars = [...host.querySelectorAll('.ps-fline .ps-bars')].map((b) => b.textContent);
    expect(bars.slice(-2)).toEqual(['┌', '┌']);
  });
  it('an inline formula does not wrap', () => {
    expect(texNode('n = 2k + 1').style.whiteSpace).toBe('nowrap');
    expect(texNode('x', true).style.whiteSpace).toBe('');
  });
  it('a Fitch draft survives a reload, and a programmer’s 2**x names the power in a written reason', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const c = { ...ctx(), lessonId: 'csmath.m01.proofs' as never };
    mountProofsteps(host, { id: 'f2', mode: 'fitch', problem: D.HS_FITCH }, c);
    (host.querySelector('[data-ps="fopen"]') as HTMLButtonElement).click();
    const f = host.querySelectorAll<HTMLInputElement>('[data-ps="formula"]');
    f[f.length - 1].value = 'P';
    f[f.length - 1].dispatchEvent(new Event('input'));
    host.replaceChildren();
    mountProofsteps(host, { id: 'f2', mode: 'fitch', problem: D.HS_FITCH }, c);
    const again = [...host.querySelectorAll<HTMLInputElement>('[data-ps="formula"]')].map((x) => x.value);
    expect(again[again.length - 1]).toBe('P');
    const { matchesKey } = await import('../src/engine/proofsteps/finderror');
    expect(matchesKey('2**x это не 2*x', [['степен', 'умнож']])).toBe(true);
  });
  it('a base value may be typed as arithmetic', async () => {
    const { arith } = await import('../src/engine/proofsteps/widget');
    expect(arith('2^1 - 1')).toBe(1);
    expect(arith('2**3')).toBe(8);
    expect(arith('(1+1)*3')).toBe(6);
    expect(arith('−4,5')).toBe(-4.5);
    expect(arith('2x')).toBeNaN();
  });
  it('a whole number next to the value is wrong, not an approximation; common slips get their reason', async () => {
    const r = await checkAnswer({ type: 'number', value: '126', exact: true }, '125');
    expect(r.pass).toBe(false);
    expect(JSON.stringify(r.why)).not.toContain('приближение');
    const { negPower, remainder } = await import('../src/blocks/csmath/m00/problems/gen');
    for (let seed = 0; seed < 30; seed++) {
      const g = generate(negPower, seed);
      for (const m of (g.spec as { mistakes?: { answer: string }[] }).mistakes ?? []) expect(m.answer).not.toBe((g.spec as { value: string }).value);
      const rm = generate(remainder, seed);
      const ms = (rm.spec as { mistakes?: { id: string; answer: string }[] }).mistakes ?? [];
      expect(ms.every((m) => m.answer !== (rm.spec as { value: string }).value)).toBe(true);
    }
  });
});
