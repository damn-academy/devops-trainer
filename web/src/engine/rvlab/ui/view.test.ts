// @vitest-environment jsdom
// The learner's view of rvlab and the program task on top of it: a step
// changes and marks a register and Back undoes it, an assembler error lands
// on its line in the page language, a tapped line number becomes a
// breakpoint the run stops at, the memory panel shows a string as ASCII and
// the stack from sp, a run with the journal off still lets the learner step
// back once paused, and the task passes a working function on 20 hidden
// inputs, fails a hard-coded one with a full sentence, reports the passed
// task in rvlab.passed and offers a phone puzzle under 768 px.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../../core/i18n';
import type { Facts, WidgetCtx } from '../../../core/types';
import type { FnTask } from './lib';
import { mountRvlabTask } from './task';
import { createRvView } from './view';

const ctx = (over: Partial<WidgetCtx> = {}): WidgetCtx => ({ complete: vi.fn(), record: vi.fn(), lessonId: 'test.lesson', ...over }) as unknown as WidgetCtx;
const click = (el: Element | null) => (el as HTMLElement).click();
const reg = (root: HTMLElement, name: string) => root.querySelector(`[data-reg="${name}"]`)!;

beforeEach(() => { setLang('ru'); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

describe('the view', () => {
  it('a step changes a0 and marks it, and Back undoes the step', () => {
    const el = document.createElement('div');
    document.body.append(el);
    const v = createRvView(el, { source: '    li a0, 5\n    addi a0, a0, 2\n    ebreak', still: true });
    click(el.querySelector('[data-rv="step"]'));
    expect(reg(el, 'a0').querySelector('.rv-rd')!.textContent).toBe('5');
    expect(reg(el, 'a0').classList.contains('rv-chg')).toBe(true);
    expect(el.querySelector('.rv-now')!.textContent).toMatch(/addi a0, a0, 2/);
    click(el.querySelector('[data-rv="step"]'));
    expect(reg(el, 'a0').querySelector('.rv-rd')!.textContent).toBe('7');
    click(el.querySelector('[data-rv="back"]'));
    expect(reg(el, 'a0').querySelector('.rv-rd')!.textContent).toBe('5');
    v.dispose();
  });

  it('an assembler error is listed with its line in the page language and marks the line number', () => {
    const el = document.createElement('div');
    createRvView(el, { source: '    li a0, 5\n    addd a0, a0, a1\n    ebreak', still: true });
    expect(el.querySelector('.rv-errlist')!.textContent).toMatch(/2/);
    expect(el.querySelector('.rv-errlist')!.textContent).toMatch(/[а-яё]/i);
    expect(el.querySelector('[data-line="2"]')!.classList.contains('rv-ln-err')).toBe(true);
    setLang('en');
    const en = document.createElement('div');
    createRvView(en, { source: '    addd a0, a0, a1', still: true });
    expect(en.querySelector('.rv-errlist')!.textContent).not.toMatch(/[а-яё]/i);
  });

  it('a tapped line number is a breakpoint: Run stops before that line, and a step goes past it', () => {
    const el = document.createElement('div');
    const src = '    li t0, 0\nloop:\n    addi t0, t0, 1\n    li t1, 3\n    blt t0, t1, loop\n    ebreak';
    createRvView(el, { source: src, still: true });
    click(el.querySelector('[data-line="4"]'));
    expect(el.querySelector('[data-line="4"]')!.getAttribute('aria-pressed')).toBe('true');
    click(el.querySelector('[data-rv="run"]'));
    vi.runAllTimers();
    expect(reg(el, 't0').querySelector('.rv-rd')!.textContent).toBe('1');
    expect(el.querySelector('.rv-lead')!.textContent).toMatch(/4/);
    click(el.querySelector('[data-rv="step"]'));
    click(el.querySelector('[data-rv="run"]'));
    vi.runAllTimers();
    expect(reg(el, 't0').querySelector('.rv-rd')!.textContent).toBe('2');
    // A fast run keeps no journal; once paused, the journal is on again: a step can be undone.
    click(el.querySelector('[data-rv="step"]'));
    expect((el.querySelector('[data-rv="back"]') as HTMLButtonElement).disabled).toBe(false);
    click(el.querySelector('[data-rv="back"]'));
    expect(el.querySelector('.rv-now')!.textContent).toMatch(/li t1, 3/);
  });

  it('the memory panel shows a string as ASCII and opens the stack at sp', () => {
    const el = document.createElement('div');
    createRvView(el, { source: '    ebreak\n    .data\nmsg: .asciz "Hi!"', still: true, mem: { at: 'msg', form: 'ascii' } });
    expect(el.querySelector('.rv-memrows')!.textContent).toMatch(/H.*i.*!/);
    const st = document.createElement('div');
    createRvView(st, { source: '    addi sp, sp, -16\n    li t0, 77\n    sw t0, 0(sp)\n    ebreak', pauseAfter: 0, mem: { at: 'stack', form: 'dec' } });
    vi.runAllTimers();
    expect(st.querySelector('.rv-memrows')!.textContent).toMatch(/77/);
    expect(st.querySelector('.rv-memrows')!.textContent).toMatch(/sp/);
  });
});

const DOUBLE: FnTask = {
  id: 'test.double', fn: 'double', print: 'int', limit: 10_000,
  setup: 'la   t0, input2\nlw   a0, 0(t0)',
  returns: { ru: 'удвоенное число', en: 'the doubled number' },
  fixed: [{ mem: { input2: [21] }, shows: '21', uart: '42\n', result: 42 }],
  gen: (r) => { const x = r.int(-1000, 1000); return { mem: { input2: [x] }, shows: String(x), uart: `${2 * x}\n`, result: 2 * x }; },
};
const SOLUTION = 'double:\n    add  a0, a0, a0\n    ret';

describe('the program task', () => {
  it('passes a working function on 20 inputs and reports it in rvlab.passed; a hard-coded answer fails with a sentence', () => {
    const el = document.createElement('div');
    document.body.append(el);
    let facts: Record<string, Facts> = {};
    const c = ctx({ reportFacts: (f) => { facts = f; } });
    mountRvlabTask(el, { id: 'test.double', task: DOUBLE, text: { ru: 'Удвойте a0.', en: 'Double a0.' }, starter: 'double:\n    ret', solution: SOLUTION, noDemo: true }, c);
    const ta = el.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = 'double:\n    li a0, 42\n    ret';
    ta.dispatchEvent(new Event('input'));
    const check = [...el.querySelectorAll('button')].find((b) => /Проверить/.test(b.textContent ?? ''))!;
    click(check);
    vi.runAllTimers();
    const bad = el.querySelector('.rv-result')!;
    expect(bad.classList.contains('bad')).toBe(true);
    expect(bad.textContent).toMatch(/функция вернула в a0 число 42, а правильный ответ, удвоенное число, равен -?\d+\./);
    ta.value = SOLUTION;
    ta.dispatchEvent(new Event('input'));
    click(check);
    vi.runAllTimers();
    expect(el.querySelector('.rv-result')!.classList.contains('ok')).toBe(true);
    expect(c.complete).toHaveBeenCalled();
    expect((facts['test.double'] as unknown as { rvlab: { passed: string[] } }).rvlab.passed).toEqual(['test.double']);
  });

  it('under 768 px the task opens as a puzzle of the solution’s lines, and tapping them in order passes', () => {
    const mm = vi.fn().mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('matchMedia', mm);
    const el = document.createElement('div');
    document.body.append(el);
    const c = ctx();
    mountRvlabTask(el, { id: 'test.double2', task: DOUBLE, text: { ru: 'Удвойте a0.', en: 'Double a0.' }, starter: 'double:\n    ret', solution: SOLUTION, noDemo: true }, c);
    const pool = () => [...el.querySelectorAll('.rv-order-pool button')] as HTMLElement[];
    expect(pool()).toHaveLength(3);
    for (const line of SOLUTION.split('\n')) click(pool().find((b) => b.textContent === line)!);
    const check = [...el.querySelectorAll('button')].find((b) => /Проверить/.test(b.textContent ?? ''))!;
    click(check);
    vi.runAllTimers();
    expect(el.querySelector('.rv-result')!.classList.contains('ok')).toBe(true);
    vi.unstubAllGlobals();
  });
});
