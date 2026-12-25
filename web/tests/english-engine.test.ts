// @vitest-environment jsdom
// Engine fixes of the English school from the review rounds of modules 6 and 7
// (24.12.2026), for every module at once: the required free answer of a module
// check and a fair retake lock, the dictation summary after a return, the note
// under a wrong gap, the topic of a role-play without an AI, shadowing in one
// language and only after listening, the names in «Осталось пройти», the result
// of a check after a reload, «Проиграть» after a prediction, word cards after a
// reload and the free answer in "Exam" mode.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bi, setLang, t } from '../src/core/i18n';
import { store } from '../src/core/store';
import { registry } from '../src/core/registry';
import type { Exam, Lesson } from '../src/core/types';
import { MODULE1_EXAM } from '../src/blocks/en-b1/lessons-m1';
import { MODULE2_EXAM } from '../src/blocks/en-b1/lessons';
import { MODULE3_EXAM } from '../src/blocks/en-b1/lessons-m3';
import { MODULE4_EXAM } from '../src/blocks/en-b1/lessons-m4';
import { MODULE5_EXAM } from '../src/blocks/en-b1/lessons-m5';
import { MODULE6_EXAM } from '../src/blocks/en-b1/lessons-m6';
import { MODULE7_EXAM } from '../src/blocks/en-b1/lessons-m7';
import { MODULE8_EXAM } from '../src/blocks/en-b1/lessons-m8';
import { WRITE_CHECK_M1 } from '../src/blocks/en-b1/data-m1';
import { WRITE_CHECK_M2 } from '../src/blocks/en-b1/data';
import { WRITE_CHECK_M3 } from '../src/blocks/en-b1/data-m3';
import { WRITE_CHECK_M6 } from '../src/blocks/en-b1/data-m6';
import { MISSING_SCENARIO } from '../src/blocks/en-b1/data-m7';
import { SHOWROUND_SCENARIO } from '../src/blocks/en-b1/data-m6';
import { examGate } from '../src/engine/quiz/exam';
import { checkWrite } from '../src/engine/lang/write';
import { dictationTally } from '../src/engine/lang/dictation';
import { gapMiss } from '../src/engine/lang/grade';
import { onScenarioTopic, type Scenario } from '../src/engine/trainers/scenario';
import { buildLexCards, dueLexCards, gradedToday, LEX_ADD, LEX_GRADE } from '../src/engine/lang/lexicon';
import { sectionName, WIDGET_NAMES } from '../src/app/lesson';
import { mountScene, type Frame, type Scene } from '../src/blocks/deep/explainers/kit';
import * as data1 from '../src/blocks/en-b1/data-m1';
import * as data2 from '../src/blocks/en-b1/data';
import * as data3 from '../src/blocks/en-b1/data-m3';
import * as data4 from '../src/blocks/en-b1/data-m4';
import * as data5 from '../src/blocks/en-b1/data-m5';
import * as data6 from '../src/blocks/en-b1/data-m6';
import * as data7 from '../src/blocks/en-b1/data-m7';

const CHECKS: Exam[] = [MODULE1_EXAM, MODULE2_EXAM, MODULE3_EXAM, MODULE4_EXAM, MODULE5_EXAM, MODULE6_EXAM, MODULE7_EXAM, MODULE8_EXAM];
const ctx = { lessonId: 't', sectionId: 's', complete: () => undefined, record: () => undefined } as never;

beforeEach(async () => { await store.reset(); localStorage.clear(); });
afterEach(() => { setLang('ru'); document.body.replaceChildren(); vi.useRealTimers(); });

describe('1. the free answer of every module check', () => {
  it('is required and worth four points in modules 1 to 8', () => {
    for (const exam of CHECKS) {
      const free = exam.tasks.filter((x) => x.kind === 'write');
      expect(free, exam.id).toHaveLength(1);
      expect(free[0].weight, exam.id).toBe(4);
      expect(free[0].required, exam.id).toBe(true);
      // The intro says so in both languages.
      expect(exam.intro.ru, exam.id).toMatch(/четыре балла из/);
      expect(exam.intro.en, exam.id).toMatch(/four (points out of|of the)/);
    }
  });

  it('accepts a natural answer and rejects one without the grammar in the new free answers of modules 1 to 3', () => {
    expect(checkWrite(WRITE_CHECK_M1, 'I have lived in Porto for six years. I moved here in 2019 because of my job. I have just started a Spanish course, and I really like it. I haven’t made many friends at work yet.').passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M1, 'I live in Porto for six years. I like my job and my flat very much. My colleagues are very nice and friendly, and the city is beautiful.').passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M2, 'Last Saturday we were driving to the coast when the car suddenly stopped. We called a taxi, but by the time we got to the station, the last train had already left. In the end we stayed in a small hotel and went home on Sunday.').passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M2, 'Last Saturday we drove to the coast. The car stopped. We called a taxi and went to the station. We stayed in a small hotel and went home on Sunday morning with my sister.').passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M3, 'First, the coffee beans are ground. Then hot water is poured over them slowly. After that, the milk is heated and added, and finally the cup is served with a biscuit.').passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M3, 'First, I grind the coffee beans. Then I pour hot water over them slowly. After that, I heat the milk and add it, and finally I serve the cup with a biscuit.').passed).toBe(false);
  });

  it('does not finish an "Exam" attempt without the free answer and records nothing', async () => {
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(MODULE1_EXAM.id);
    document.body.append(page.el);
    page.el.querySelector<HTMLButtonElement>('.row .btn.primary')!.click();
    const finish = () => [...page.el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Завершить проверку/.test(b.textContent ?? ''))!.click();
    finish();
    finish();
    finish();
    expect(page.el.querySelector('.ex2-required')?.textContent).toContain('Свободный ответ пока не засчитан');
    expect(page.el.querySelector('.ex2-results')).toBeNull();
    expect(store.state.exams[MODULE1_EXAM.id] ?? []).toHaveLength(0);
    page.dispose?.();
  });

  it('does not lock the retake after an attempt that was let through without the free answer', () => {
    const now = new Date('2026-12-24T20:00:00Z');
    const before = { mode: 'exam' as const, passed: false, at: '2026-12-24T19:00:00Z' };
    expect(examGate([before], now, 24, true).allowed).toBe(true);
    // A finished attempt that failed still locks it, and an exam without required tasks keeps the old gate.
    expect(examGate([{ ...before, complete: true }], now, 24, true).allowed).toBe(false);
    expect(examGate([before], now, 24, false).allowed).toBe(false);
  });
});

describe('7. the result of a check after a reload', () => {
  it('shows the last result again instead of the choice of mode, and starts anew on request', async () => {
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(MODULE2_EXAM.id);
    document.body.append(page.el);
    page.el.querySelector<HTMLButtonElement>('.row .btn.ghost')!.click();
    const finish = () => [...page.el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Завершить проверку/.test(b.textContent ?? ''))!.click();
    finish();
    finish();
    expect(page.el.querySelector('h1')?.textContent).toBe('Тренировка завершена');
    const recorded = (store.state.exams[MODULE2_EXAM.id] ?? []).length;
    page.dispose?.();
    page.el.remove();
    // The page opened again, as after a reload.
    const again = examPage(MODULE2_EXAM.id);
    document.body.append(again.el);
    expect(again.el.querySelector('h1')?.textContent).toBe('Тренировка завершена');
    expect(again.el.querySelector('.ex2-replay')).not.toBeNull();
    expect((store.state.exams[MODULE2_EXAM.id] ?? []).length).toBe(recorded);
    again.el.querySelector<HTMLButtonElement>('.ex2-again')!.click();
    expect(again.el.querySelector('.row .btn.primary')?.textContent).toBe('Экзамен');
    again.dispose?.();
  });
});

describe('11. the free answer in "Exam" mode', () => {
  it('names the slip by the learner’s words without the right form', () => {
    const text = 'Ines is the colleague which works in IT support. Her office is on the second floor, next to the kitchen. The thing that you need for the printer is in the cupboard.';
    const practice = checkWrite(WRITE_CHECK_M6, text);
    const exam = checkWrite(WRITE_CHECK_M6, text, true);
    expect(practice.slips.join(' ')).toMatch(/who/);
    expect(exam.slips.join(' ')).toContain('the colleague which works');
    expect(exam.slips.join(' ')).not.toMatch(/\bwho\b/);
    expect(exam.passed).toBe(false);
  });
});

describe('2. the dictation summary', () => {
  it('counts every saved try and names the words', () => {
    const items = [{ text: 'He must have left his keys at home.' }, { text: 'They might have missed the last bus.' }];
    const rows = dictationTally(items, { 0: ['He must left his keys at home.', 'He must have left his keys at home.'], 1: ['They might of missed the last bus.', 'They might have missed a last bus.'] });
    const missing = rows.find((r) => r.kind === 'missing');
    expect(missing?.words).toContain('have');
    expect(rows.find((r) => r.kind === 'wrong')?.words.join(' ')).toMatch(/of → have|a → the/);
    expect(rows.reduce((n, r) => n + r.tries, 0)).toBeGreaterThanOrEqual(3);
  });

  it('keeps a first try checked before leaving the lesson', async () => {
    const { mountDictation } = await import('../src/engine/lang/dictation');
    const props = { course: 'en-b1', plays: 3, items: [{ clip: 'dict-m7-1', text: 'He must have left his keys at home.' }, { clip: 'dict-m7-2', text: 'It can’t be the new manager.' }] };
    const a = document.createElement('div');
    document.body.append(a);
    const m = mountDictation(a, props, ctx);
    a.querySelector<HTMLTextAreaElement>('textarea')!.value = 'He must left his keys at home.';
    a.querySelector<HTMLButtonElement>('.btn.primary')!.click();
    m.dispose();
    // Back in the lesson: the first try is shown checked, and the second try is open.
    const b = document.createElement('div');
    document.body.append(b);
    mountDictation(b, props, ctx);
    expect(b.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('He must left his keys at home.');
    expect([...b.querySelectorAll<HTMLButtonElement>('button')].some((x) => !x.hidden && /ещё раз/i.test(x.textContent ?? ''))).toBe(true);
  });
});

describe('3. the note under a wrong gap', () => {
  it('names the learner’s own mistake', () => {
    expect(gapMiss('can be', 'can’t be', ['cannot be']).kind).toBe('negationNeeded');
    expect(gapMiss('can’t', 'can', []).kind).toBe('negationExtra');
    expect(gapMiss('must', 'must have', []).kind).toBe('missingWord');
    expect(gapMiss('has been gone', 'has gone', []).kind).toBe('extraWord');
    expect(gapMiss('went', 'gone', []).kind).toBe('form');
    expect(gapMiss('who’s', 'whose', []).kind).toBe('soundsLike');
    expect(gapMiss('table', 'chair', []).kind).toBe('other');
    // A lost negation comes before the slip of can in a guess: "it can be Priya's" says the opposite of "it can't be".
    expect(gapMiss('can be', 'can’t be', [], 'It', 'Priya’s: she only has small red ones.').kind).toBe('negationNeeded');
    const slip = gapMiss('who he speaks', 'who speaks', [], 'We need someone', 'Portuguese.');
    expect(slip.kind).toBe('slip');
  });

  it('puts that mistake before the gap’s own hint in the widget', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const el = document.createElement('div');
    document.body.append(el);
    mountGaps(el, { text: 'Priya only has small red umbrellas, so it [can’t be|cannot be|?It is impossible: can’t be.] hers.' }, ctx);
    el.querySelector<HTMLInputElement>('input')!.value = 'can be';
    el.querySelector<HTMLButtonElement>('button')!.click();
    const note = el.querySelector('.lang-gap-note')!.textContent!;
    expect(note.startsWith('Здесь нужен противоположный смысл')).toBe(true);
    expect(note).not.toContain('нужна другая форма');
  });

  it('names a lost negation first and the slip of can where the gap wants might (module 7, the umbrellas)', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const el = document.createElement('div');
    document.body.append(el);
    mountGaps(el, { text: 'That umbrella by the door is huge and black. It [can’t be|cannot be|?Priya only has small red umbrellas, so it is impossible: can’t be.] Priya’s: she only has small red ones. It [might be|may be|could be|?Nothing points to Tom yet: it is only a possibility, so might, may or could.] Tom’s, but I’m not sure.' }, ctx);
    const inputs = el.querySelectorAll<HTMLInputElement>('input');
    inputs[0].value = 'can be';
    inputs[1].value = 'can be';
    el.querySelector<HTMLButtonElement>('button')!.click();
    const notes = [...el.querySelectorAll('.lang-gap-note')].map((n) => n.textContent ?? '');
    expect(notes[0]).toMatch(/^Здесь нужен противоположный смысл/);
    expect(notes[1]).toMatch(/«It can be Tom’s» догадка построена с can/);
  });
});

describe('4. a role-play without an AI', () => {
  it('gives every scenario of the course its topic', () => {
    const scenarios = [data1, data2, data3, data4, data5, data6, data7].flatMap((m) => Object.values(m)).filter((v): v is Scenario => !!v && typeof v === 'object' && 'character' in v && 'opening' in v);
    expect(scenarios.length).toBeGreaterThanOrEqual(10);
    for (const s of scenarios) expect(s.topic?.length, s.id).toBeGreaterThan(5);
  });

  it('tells replies about the situation from replies about something else', () => {
    expect(onScenarioTopic('He must be at the dentist: his calendar says so.', MISSING_SCENARIO.topic!)).toBe(true);
    expect(onScenarioTopic('His coat is here, so he can’t be at home.', MISSING_SCENARIO.topic!)).toBe(true);
    for (const off of ['It must be cold in Tashkent now', 'My sister might come to visit me next month', 'The neighbours must have bought a new dog']) expect(onScenarioTopic(off, MISSING_SCENARIO.topic!), off).toBe(false);
    for (const off of ['I have a cat which sleeps all day', 'My friend who lives in Tashkent is very nice', 'See you tomorrow, bye']) expect(onScenarioTopic(off, SHOWROUND_SCENARIO.topic!), off).toBe(false);
  });

  it('does not count off-topic replies with the right grammar', async () => {
    const { mountScenario } = await import('../src/engine/trainers/scenario-widget');
    const el = document.createElement('div');
    document.body.append(el);
    let done = false;
    mountScenario(el, MISSING_SCENARIO, { ...(ctx as object), complete: () => { done = true; } } as never);
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /без разбора нейросети/.test(b.textContent ?? ''))!.click();
    const area = el.querySelector<HTMLTextAreaElement>('.sc-self textarea')!;
    area.value = 'It must be cold in Tashkent now\nMy sister might come to visit me next month\nThe neighbours must have bought a new dog';
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Засчитать по моим репликам/.test(b.textContent ?? ''))!.click();
    expect(done).toBe(false);
    expect(el.textContent).toContain('не о том, о чём этот разговор');
    area.value = 'He can’t be at home: his coat is on his chair.\nHe must have gone to the dentist, his calendar says Dentist at nine.\nHis phone goes to voicemail, so he might be in the chair right now.';
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Засчитать по моим репликам/.test(b.textContent ?? ''))!.click();
    expect(done).toBe(true);
  });
});

describe('5. shadowing', () => {
  it('prints the feedback in the interface language only', async () => {
    const { commentText } = await import('../src/engine/lang/shadowing');
    expect(t(commentText({ kind: 'tempo-ok' } as never))).toMatch(/темп/);
    setLang('en');
    expect(t(commentText({ kind: 'tempo-ok' } as never))).not.toMatch(/[а-я]/i);
  });

  it('counts a phrase without a recording only after its model was heard to the end', async () => {
    const { mountShadowing } = await import('../src/engine/lang/shadowing');
    const el = document.createElement('div');
    document.body.append(el);
    mountShadowing(el, { course: 'en-b1', cefr: 'B1', items: [{ clip: 'shadow-m7-1' }, { clip: 'shadow-m7-2' }] }, ctx);
    const noRec = () => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /без записи/.test(b.textContent ?? ''))!;
    expect(noRec().disabled).toBe(true);
    el.querySelector('audio')?.dispatchEvent(new Event('ended'));
    expect(noRec().disabled).toBe(false);
  });
});

describe('6. «Осталось пройти»', () => {
  it('names every exercise of the course by what it is, never «тренажёр»', () => {
    const lessons = [...registry.lessons.values()].filter((l: Lesson) => l.block === 'en-b1');
    expect(lessons.length).toBeGreaterThan(40);
    for (const l of lessons) for (const s of l.sections) {
      if (s.kind === 'widget') expect(WIDGET_NAMES[s.widget], `${l.id} ${s.widget}`).toBeDefined();
      expect(sectionName(s, 1), `${l.id} ${s.id}`).not.toMatch(/тренажёр/);
    }
  });
});

describe('8. «Проиграть» after a prediction', () => {
  interface S { n: number }
  const ask = { id: 'q', prompt: bi('Что будет?', 'What?'), options: [{ id: 'y', text: bi('да', 'yes') }, { id: 'n', text: bi('нет', 'no') }], trigger: (c: { kind: string; id: string }) => c.kind === 'frame' && c.id === 's2', resolve: () => 'y', why: bi('Потому что.', 'Because.') };
  const scene: Scene<S> = {
    id: 'test.play-after-ask', title: bi('Проба', 'Probe'), summary: bi('Проба.', 'Probe.'), knobs: [], breaks: [], cards: {}, asks: [ask],
    size: () => ({ w: 100, h: 50 }), draw() {},
    run: (): Frame<S>[] => [0, 1, 2, 3].map((n) => ({ id: `s${n}`, caption: bi(`Шаг ${n}.`, `Step ${n}.`), state: { n } })),
  };
  it('goes on by itself once the question is answered', () => {
    vi.useFakeTimers();
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountScene(scene, host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never);
    host.querySelector<HTMLButtonElement>('[data-dx-key="play"]')!.click();
    vi.advanceTimersByTime(30000);
    expect(host.querySelector('.dx-ask')).not.toBeNull();
    expect(host.querySelector('.dx-count')!.textContent).toContain('2 из 4');
    host.querySelector<HTMLButtonElement>('[data-dx-key="ask-y"]')!.click();
    vi.advanceTimersByTime(60000);
    expect(host.querySelector('.dx-count')!.textContent).toContain('4 из 4');
    m.dispose();
  });
});

describe('10. word cards after a reload', () => {
  it('do not give another direction of a word answered today', () => {
    const at = '2026-12-24T09:00:00.000Z';
    const events = [
      { kind: LEX_ADD, item: 'clue#sign', source: 't', t: at },
      { kind: LEX_GRADE, item: 'clue#sign', dir: 'recognition', rating: 3, correct: true, ms: 3000, t: '2026-12-24T09:01:00.000Z' },
    ] as never[];
    const now = new Date('2026-12-24T09:02:00.000Z');
    const cards = buildLexCards(events);
    // Without the day rule the production card is due at once.
    expect(dueLexCards(cards, now).some((c) => c.item === 'clue#sign' && c.dir === 'production')).toBe(true);
    expect(dueLexCards(cards, now, 20, gradedToday(events, now)).some((c) => c.item === 'clue#sign')).toBe(false);
    // The next day it comes.
    const tomorrow = new Date('2026-12-25T10:00:00.000Z');
    expect(gradedToday(events, tomorrow).size).toBe(0);
    expect(dueLexCards(cards, tomorrow, 20, gradedToday(events, tomorrow)).some((c) => c.item === 'clue#sign')).toBe(true);
  });
});
