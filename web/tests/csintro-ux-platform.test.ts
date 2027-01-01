// @vitest-environment jsdom
// The platform fixes of the csintro persona round of 31.12.2026: the self-review document only
// under a written task, a one-step model that counts after the first action and has no play
// button, a prediction that accepts the same number written differently, the tracer caption that
// says what a step did, and check reports in the learner's words.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lessonPage } from '../src/app/lesson';
import '../src/blocks/csintro';
import '../src/blocks/marketing/v2';
import { setLang } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import { store } from '../src/core/store';
import { mountScene, type Scene } from '../src/blocks/deep/explainers/kit';
import { sameNumbers } from '../src/engine/quiz/grade';
import { happened } from '../src/engine/code/widget';
import { ruleText } from '../src/engine/code/report-view';
import { explain } from '../src/engine/code/errors';
import type { TraceStep } from '../src/engine/code/types';
import { whyOutput } from '../src/blocks/csintro/layer';
import { lampsScene } from '../src/blocks/csintro/m02/models/lamps';
import { switchesScene } from '../src/blocks/csintro/m04/models/switches';
import { rulerScene } from '../src/blocks/csintro/m08/models/ruler';
import { relayScene } from '../src/blocks/csintro/m04/models/relay';

vi.mock('../src/engine/terminal/widget', () => ({
  mountTerminal: async () => ({ dispose() {}, type() {}, run: async () => {}, reset() {}, focus() {} }),
}));

beforeEach(async () => { await store.reset(); localStorage.clear(); sessionStorage.clear(); setLang('ru'); });
afterEach(() => { document.body.replaceChildren(); });

it('gives no csintro lesson a self-review field: its practice texts state the task of a quiz, an editor or a machine', () => {
  const ids = [...registry.lessons.values()].filter((l) => l.block === 'csintro').map((l) => l.id);
  expect(ids.length).toBeGreaterThan(30);
  for (const id of ['csintro.bit', 'csintro.text-encoding', 'csintro.step-count', 'csintro.adt', 'csintro.finite-automaton', 'csintro.m01.lab-warehouse']) {
    const page = lessonPage(id);
    document.body.replaceChildren(page.el);
    try {
      expect(page.el.querySelectorAll('textarea[data-document-id]'), id).toHaveLength(0);
      expect(page.el.textContent, id).not.toContain('Завершить самопроверку');
    } finally { page.dispose?.(); }
  }
});

it('keeps the self-review document under a written task of a business course', () => {
  const page = lessonPage('marketing.search-llm');
  document.body.replaceChildren(page.el);
  try {
    expect(page.el.querySelectorAll('textarea[data-document-id]')).toHaveLength(1);
  } finally { page.dispose?.(); }
});

const oneStep: Scene<{ on: boolean }> = {
  id: 'test.one-step',
  title: { ru: 'Лампа', en: 'Lamp' },
  summary: { ru: 'Одна лампа.', en: 'One lamp.' },
  knobs: [{ id: 'on', kind: 'toggle', label: { ru: 'Свет', en: 'Light' }, default: false }],
  cards: {},
  size: () => ({ w: 200, h: 100 }),
  run: (p: Record<string, unknown>) => [{ id: 'f', caption: { ru: p.on ? 'Лампа горит.' : 'Лампа погашена.', en: p.on ? 'The lamp is lit.' : 'The lamp is dark.' }, state: { on: !!p.on } }],
  draw: () => [],
} as unknown as Scene<{ on: boolean }>;

it('counts a one-step model after the first action and shows no step buttons on it', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const done = vi.fn();
  const m = mountScene(oneStep, host, { record: () => {}, onComplete: done, level: 'beginner' } as never);
  try {
    expect(host.querySelector('[data-dx-key="play"]')).toBeNull();
    expect(host.querySelector('.dx-bar-single')).not.toBeNull();
    expect(done).not.toHaveBeenCalled();
    const toggle = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(toggle).not.toBeNull();
    toggle!.click();
    expect(done).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Лампа горит.');
  } finally { m.dispose?.(); }
});

it('accepts the same number written differently in a prediction, and nothing else', () => {
  expect(sameNumbers('24', '24.0\n')).toBe(true);
  expect(sameNumbers('Итого 24', 'Итого 24.0')).toBe(true);
  expect(sameNumbers('24.0', '24')).toBe(true);
  expect(sameNumbers('25', '24.0')).toBe(false);
  expect(sameNumbers('24 1', '24.0')).toBe(false);
  expect(sameNumbers('3', '3.5')).toBe(false);
});

const step = (line: number, vars: [string, string][], stdout = ''): TraceStep => ({
  event: 'line', line, func: 'global', stdout, heap: {},
  frames: [{ id: 1, func: 'global', line, vars: vars.map(([k, v]) => [k, { p: v, type: 'int' }]) }],
});

it('tells in the tracer caption what the previous step did', () => {
  expect(happened(step(1, []), step(2, [['price', '25']]))).toBe('Выполнена строка 1. Появилось имя price, его значение 25.');
  expect(happened(step(2, [['price', '25']]), step(3, [['price', '30']], '30\n'))).toBe('Выполнена строка 2. Имя price теперь означает 30 (было 25). Программа напечатала: 30.');
});

it('names syntax-tree rules and typographic quotes in the learner’s words', () => {
  expect(ruleText('node:BinOp')).toBe('арифметическое действие (например, `+` или `/`)');
  expect(ruleText('node:BinOp')).not.toContain('BinOp');
  const e = explain({ type: 'SyntaxError', message: "invalid character '«' (U+00AB)", line: 1 }, 'python');
  expect(e.ru).toContain('типографская кавычка «');
  expect(e.ru).toContain('строке 1');
});

it('flips a drawn lamp and a drawn switch on a tap instead of opening their card', () => {
  for (const [scene, target, before, after] of [
    [lampsScene, '[data-tap="lamp-0"]', 'Лампа 1', 'Лампа 1'],
    [switchesScene, '[data-card="switchA"]', 'A = 0', 'A = 1'],
  ] as const) {
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountScene(scene as Scene<unknown>, host, { record: () => {}, onComplete: () => {}, level: 'beginner' } as never);
    try {
      expect(host.textContent).toContain(before);
      const pressed = () => host.querySelector('.cs-switch[aria-pressed="true"]');
      const lampBefore = pressed();
      host.querySelector(target)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(host.querySelector('.dx-card')).toBeNull();
      if (scene === lampsScene) { expect(lampBefore).toBeNull(); expect(pressed()).not.toBeNull(); }
      // The first flip of A asks for a prediction before it shows the lamp: the tap reached the model either way.
      else expect(!!host.querySelector('.dx-ask') || host.textContent!.includes(after)).toBe(true);
    } finally { m.dispose?.(); }
  }
});

it('tells why the output differs: a fraction for a whole number, a wrong number, extra lines, a different line', () => {
  expect(whyOutput('24.0\n4.0', '24.0\n4').ru).toContain('дробное число 4.0, а нужно целое 4');
  expect(whyOutput('24.0\n4', '24.0\n5').ru).toContain('получилось 4, а нужно 5');
  expect(whyOutput('65\nA\nB', 'B').ru).toContain('нужно «B», а программа напечатала «65»');
  expect(whyOutput('B\n65', 'B').ru).toContain('лишние строки: «65»');
  expect(whyOutput('B', 'B\nC').ru).toContain('Первой не хватает строки «C»');
});

it('explains a TypeError of values without functions and one of a call with them', () => {
  const plain = explain({ type: 'TypeError', message: "unsupported operand type(s) for +: 'int' and 'str'", line: 3 } as never, 'python').ru;
  expect(plain).not.toMatch(/функци|аргумент/);
  expect(explain({ type: 'TypeError', message: 'fare() takes 1 positional argument but 2 were given', line: 5 } as never, 'python').ru).toContain('`def`');
});

it('maps taps on the ruler and the relay to their controls', () => {
  expect(rulerScene.tap?.('cell-4', { mode: 'index' })).toBe('knob:a=4');
  expect(rulerScene.tap?.('cell-4', { mode: 'slice' })).toBeNull();
  expect(rulerScene.tap?.('mark-3', { mode: 'slice', sa: 4, sb: 8 })).toBe('knob:sa=3');
  expect(rulerScene.tap?.('mark-9', { mode: 'slice', sa: 4, sb: 8 })).toBe('knob:sb=9');
  expect(relayScene.tap?.('controlA', {})).toBe('act:a');
  expect(relayScene.tap?.('coilB', {})).toBe('act:b');
  expect(relayScene.tap?.('lamp', {})).toBeNull();
});

it('explains a set without append and a list without add by that pair', () => {
  expect(explain({ type: 'AttributeError', message: "'set' object has no attribute 'append'", line: 4 } as never, 'python').ru).toContain('`add`');
  expect(explain({ type: 'AttributeError', message: "'list' object has no attribute 'add'", line: 4 } as never, 'python').ru).toContain('`append`');
});

it('folds a «where it came from» story on every level, the beginner one included', async () => {
  const { history } = await import('../src/blocks/csintro/shared');
  const parts = history('h', { ru: 'История', en: 'Story' }, { ru: 'Коротко.', en: 'Short.' }, { ru: 'Длинно.', en: 'Long.' });
  const body = (s: unknown) => (s as { body?: { ru: string } } | undefined)?.body?.ru;
  expect(parts.filter((s) => !s.detail).map(body)).toEqual(['Коротко.']);
  expect(body(parts.find((s) => s.detail))).toBe('Длинно.');
  expect(parts.every((s) => !s.levels)).toBe(true);
});

it('wraps long lines of the code editor on a phone and keeps them on one line on a wide screen', async () => {
  const { createEditor } = await import('../src/engine/code/editor');
  const mm = window.matchMedia;
  for (const [narrow, wraps] of [[true, true], [false, false]] as const) {
    window.matchMedia = ((q: string) => ({ matches: narrow && q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} })) as never;
    const host = document.createElement('div');
    const ed = createEditor(host, { doc: '# a long comment', lang: 'python', label: 'code' } as never);
    expect(host.querySelector('.cm-lineWrapping') !== null).toBe(wraps);
    ed.view.destroy();
  }
  window.matchMedia = mm;
});

it('explains indentation errors and a variable read before it got a value in words of indents', () => {
  const ru = (type: string, message: string) => explain({ type, message, line: 5 } as never, 'python').ru;
  expect(ru('IndentationError', "expected an indented block after 'if' statement on line 4")).toContain('отступ');
  expect(ru('IndentationError', 'unexpected indent')).toContain('Shift+Tab');
  expect(ru('UnboundLocalError', "cannot access local variable 'x' where it is not associated with a value")).toContain('`x`');
});

it('counts a number written as in a report and says how Python writes it', async () => {
  const { sameNumbers } = await import('../src/engine/quiz/grade');
  expect(sameNumbers('86 400', '86400')).toBe(true);
  expect(sameNumbers('24,0', '24.0')).toBe(true);
  expect(sameNumbers('24 200', '24.0 200')).toBe(true);
  expect(sameNumbers('86 401', '86400')).toBe(false);
});
