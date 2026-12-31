// @vitest-environment jsdom
// Learner reports of 30.11.2026: the board explains its points and leaves
// money out of a run without money, the step caption of a diagram sits under
// the drawing, a prediction no longer freezes the diagram, and a lesson says
// which sections are left and counts a long section as read.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { seenEnough } from '../src/core/dom';
import { setLang } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { leftItems, lessonPage, sectionName } from '../src/app/lesson';
import { mountModel } from '../src/engine/explainer/render';
import { POINTS } from '../src/engine/flowlab/board';
import { counterfactuals } from '../src/engine/flowlab/bots';
import { mountDebrief } from '../src/engine/flowlab/debrief';
import { S0 } from '../src/engine/flowlab/scenarios';
import { act, createState, endDay } from '../src/engine/flowlab/sim';
import { runModel } from '../src/blocks/orientation/explainers/run';
import '../src/blocks/orientation';
import '../src/blocks/methodology';

beforeAll(async () => {
  await store.init(new MemoryBackend());
});
afterEach(() => {
  document.body.replaceChildren();
  setLang('ru');
});

/** S0 played as the reference: the six new tasks go to the queue, one task at a time. */
function playS0() {
  const s = createState(S0);
  for (let d = 0; d < S0.days; d++) {
    if (s.day === 2) act(s, S0, { k: 'decide', dilemma: 's0-all', option: 'one' });
    const ready = s.cards.find((c) => c.stage === 'backlog');
    if (ready && !s.cards.some((c) => c.stage === 'dev')) act(s, S0, { k: 'move', card: ready.id, to: 'dev' });
    endDay(s, S0);
  }
  return s;
}

describe('methodology.board: the points of the board', () => {
  it('says under the brief what a point is and how a day of work is counted', () => {
    expect(POINTS.ru).toContain('единица объёма работы, а не оценка');
    expect(POINTS.ru).toContain('на мощность, умноженную на полезную долю и делённую на число начатых карточек');
    expect(POINTS.en).toContain('a unit of work, not a score');
    expect(POINTS.en).toContain('by the capacity times the useful share divided by the number of started cards');
  });
  it('shows no money in the debrief of a run without money', () => {
    const s = playS0();
    const root = document.createElement('div');
    document.body.append(root);
    mountDebrief(root, S0, s, { back() {}, again() {}, record() {} });
    const text = root.textContent ?? '';
    expect(text).toContain('Закончено задач');
    expect(text).not.toContain('Итог по деньгам');
    expect(text).not.toContain('₽');
  });
  it('judges a decision of that run by finished tasks and cycle time, not money', () => {
    for (const c of counterfactuals(S0, playS0())) expect(c.effect.ru).not.toMatch(/₽|деньгам/);
  });
});

describe('explainers: the step caption', () => {
  it('sits in its own row under the drawing, not over it', () => {
    const css = readFileSync(resolve(__dirname, '../src/styles/widgets.css'), 'utf8');
    const rule = css.match(/\.ex-stage > \.ex-caption \{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toContain('position: static');
    expect(css).not.toMatch(/\.ex-stage > \.ex-caption \{[^}]*position: absolute/);
  });
});

describe('explainers: a prediction does not freeze the diagram', () => {
  it('a step after a changed knob skips the question and applies the change', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountModel(root, runModel, { level: 'beginner', record() {}, onComplete() {}, openDoc() {} });
    const counter = () => root.querySelector('.ex-counter')!.textContent;
    const fwd = root.querySelector<HTMLButtonElement>('.ex-buttons button:nth-child(4)')!;
    fwd.click();
    const before = counter();
    const size = root.querySelector<HTMLInputElement>('[data-knob="size"] input[type=range]')!;
    size.value = '2000';
    size.dispatchEvent(new Event('change'));
    expect(root.querySelector<HTMLElement>('.ex-predict')!.hidden).toBe(false);
    fwd.click();
    expect(counter()).not.toBe(before);
    expect(root.querySelector<HTMLElement>('.ex-predict')!.hidden).toBe(true);
    expect(root.querySelector('[data-knob="size"] .knob-value')!.textContent).toMatch(/2\s?000/);
    const open = root.querySelector<HTMLInputElement>('[data-knob="open"] input[type=range]')!;
    open.value = '5';
    open.dispatchEvent(new Event('change'));
    expect(open.value).toBe('5');
    m.dispose();
  });
});

describe('lessons: counting sections', () => {
  const entry = (ratio: number, seen: number, root = 1000) => ({ isIntersecting: true, intersectionRatio: ratio, intersectionRect: { height: seen } as DOMRectReadOnly, rootBounds: { height: root } as DOMRectReadOnly });
  it('counts a section as read by its share or, when it is taller than the screen, by half the screen', () => {
    expect(seenEnough(entry(0.3, 100), 0.25)).toBe(true);
    expect(seenEnough(entry(0.12, 600), 0.25)).toBe(true);
    expect(seenEnough(entry(0.12, 300), 0.25)).toBe(false);
    expect(seenEnough({ ...entry(0, 0), isIntersecting: false }, 0.25)).toBe(false);
  });
  it('names sections that share a name once, with their number (persona report 14-alexey)', () => {
    setLang('en');
    const names = ['the lesson text', 'the lesson text', 'the check questions', 'the lesson text', '“Summary”'];
    expect(leftItems(names)).toEqual([{ name: 'the lesson text (3 sections)', first: 0 }, { name: 'the check questions', first: 2 }, { name: '“Summary”', first: 4 }]);
    expect(sectionName({ id: 'w', kind: 'widget', widget: 'nope' } as never, 1)).toBe('the exercise');
    expect(sectionName({ id: 'w', kind: 'widget', widget: 'cozystack.lab' } as never, 1)).toBe('the lab');
    // Glossary links show their text, not their markup (personas C1 round 2).
    expect(sectionName({ id: 't', kind: 'text', body: { ru: 'В Cozystack [[cozy.kafka|Kafka]] разворачивает оператор', en: 'In Cozystack [[cozy.kafka|Kafka]] is deployed by' } } as never, 1)).toBe('“In Cozystack Kafka is…”');
    // A service comment never names a section, a table is named by its first card, and an
    // underscore inside a name stays (review round 23.12.2026, КОР-4/1, КОР-4/2).
    const table = '<!-- table: cards -->\n| Request | view | use |\n|---|---|---|\n| `get postgreses` in `tenant-academy` | yes | no |';
    expect(sectionName({ id: 't', kind: 'text', body: { ru: table, en: table } } as never, 1)).toBe('the table “get postgreses in tenant-academy…”');
    expect(sectionName({ id: 't', kind: 'text', body: { ru: 'x', en: 'resource "kubernetes_manifest" "orders" _note_' } } as never, 1)).toBe('“resource "kubernetes_manifest" "orders" note…”');
    // A section that is only a code block is named by what it shows (proofreading C2, 30.12.2026, КОР-4/5).
    const out = '```\n$ kubectl get ns -o wide\nNAME STATUS\n```';
    expect(sectionName({ id: 't', kind: 'text', body: { ru: out, en: out } } as never, 1)).toBe('the output of “kubectl get ns”');
    const yaml = '```yaml\nhost: ""\netcd: false\n```';
    expect(sectionName({ id: 't', kind: 'text', body: { ru: yaml, en: yaml } } as never, 1)).toBe('the code sample');
    setLang('ru');
    expect(sectionName({ id: 't', kind: 'text', body: { ru: out, en: out } } as never, 1)).toBe('вывод команды «kubectl get ns»');
    expect(leftItems(['текст урока', 'текст урока']).map((x) => x.name)).toEqual(['текст урока (2\u00a0раздела)']);
    expect(leftItems(Array(5).fill('текст урока'))[0].name).toBe('текст урока (5\u00a0разделов)');
    expect(leftItems(Array(21).fill('текст урока'))[0].name).toBe('текст урока (21\u00a0раздел)');
  });
  it('says at the end of a lesson which sections are left, and nothing once it is done', () => {
    const lesson = registry.lessons.get('orient.text')!;
    const view = lessonPage(lesson.id);
    document.body.append(view.el);
    const note = view.el.querySelector<HTMLElement>('.lesson-left')!;
    // without IntersectionObserver the prose sections count at once, the tasks are left
    expect(note.hidden).toBe(false);
    expect(note.textContent).toContain('Урок засчитывается, когда пройдены все его разделы');
    expect(note.textContent).toContain('задания в терминале');
    expect(note.textContent).toContain('«Проверьте себя»');
    expect(note.textContent).not.toContain('«Итог»');
    view.dispose?.();
    store.record({ kind: 'lesson.done', lesson: lesson.id, concepts: [] });
    const again = lessonPage(lesson.id);
    expect(again.el.querySelector<HTMLElement>('.lesson-left')!.hidden).toBe(true);
    again.dispose?.();
  });
});
