// @vitest-environment jsdom
// Engine fixes of the English school from the review rounds of modules 8 and 9
// (25.12.2026), for every module at once. The numbers of the blocks follow the
// list of the brief: the dictation and the writing task count only real work,
// a model counts after any full run, the prediction sits under the step bar,
// gap notes keep their languages apart, role-plays keep what was typed and have
// a scripted partner without an AI, the A–B repeat shows its state, gap fields
// have one width, the detector names every slip of a sentence, the check
// intros state the real retake rule, and the details of the dictation and of
// the result page.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bi, setLang } from '../src/core/i18n';
import { store } from '../src/core/store';
import type { Exam } from '../src/core/types';
import { MODULE1_EXAM } from '../src/blocks/en-b1/lessons-m1';
import { MODULE2_EXAM } from '../src/blocks/en-b1/lessons';
import { MODULE3_EXAM } from '../src/blocks/en-b1/lessons-m3';
import { MODULE4_EXAM } from '../src/blocks/en-b1/lessons-m4';
import { MODULE5_EXAM } from '../src/blocks/en-b1/lessons-m5';
import { MODULE6_EXAM } from '../src/blocks/en-b1/lessons-m6';
import { MODULE7_EXAM } from '../src/blocks/en-b1/lessons-m7';
import { MODULE8_EXAM } from '../src/blocks/en-b1/lessons-m8';
import { MODULE9_EXAM } from '../src/blocks/en-b1/lessons-m9';
import { WRITE_CHECK_M1 } from '../src/blocks/en-b1/data-m1';
import { MISSING_SCENARIO } from '../src/blocks/en-b1/data-m7';
import { examGate } from '../src/engine/quiz/exam';
import { gradeDictation } from '../src/engine/lang/grade';
import { heardShare, unheardSentences, renderReview } from '../src/engine/lang/dictation';
import { gapNoteParts, gapWidth } from '../src/engine/lang/gaps';
import { checkWrite, sentenceSlips, slipNotes } from '../src/engine/lang/write';
import { scriptedAnswer, SCRIPT_AGAIN, type Scenario } from '../src/engine/trainers/scenario';
import { mountScene, type Frame, type Scene } from '../src/blocks/deep/explainers/kit';
import { saveDraft } from '../src/engine/trainers/storage';
import * as data1 from '../src/blocks/en-b1/data-m1';
import * as data2 from '../src/blocks/en-b1/data';
import * as data3 from '../src/blocks/en-b1/data-m3';
import * as data4 from '../src/blocks/en-b1/data-m4';
import * as data5 from '../src/blocks/en-b1/data-m5';
import * as data6 from '../src/blocks/en-b1/data-m6';
import * as data7 from '../src/blocks/en-b1/data-m7';
import * as data8 from '../src/blocks/en-b1/data-m8';
import * as data9 from '../src/blocks/en-b1/data-m9';

const CHECKS: Exam[] = [MODULE1_EXAM, MODULE2_EXAM, MODULE3_EXAM, MODULE4_EXAM, MODULE5_EXAM, MODULE6_EXAM, MODULE7_EXAM, MODULE8_EXAM, MODULE9_EXAM];
const SCENARIOS = [data1, data2, data3, data4, data5, data6, data7, data8, data9].flatMap((m) => Object.values(m)).filter((v): v is Scenario => !!v && typeof v === 'object' && 'character' in v && 'opening' in v);
const ctx = (over: object = {}) => ({ level: 'intermediate', lessonId: 't', sectionId: 's', complete: () => undefined, record: () => undefined, openDoc: () => undefined, ...over }) as never;
const button = (root: Element, re: RegExp) => [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => !b.hidden && re.test(b.textContent ?? ''));

beforeEach(async () => { await store.reset(); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { setLang('ru'); document.body.replaceChildren(); vi.useRealTimers(); });

describe('1. the dictation counts only sentences that were heard', () => {
  const items = [{ clip: 'dict-m7-1', text: 'He must have left his keys at home.' }, { clip: 'dict-m7-2', text: 'It can’t be the new manager.' }];

  it('measures how much of a sentence a try caught', () => {
    expect(heardShare(items[0].text, 'x')).toBeLessThan(0.5);
    expect(heardShare(items[0].text, 'he must have left his keys at home')).toBe(1);
    expect(heardShare(items[0].text, 'He must left his keys at home.')).toBeGreaterThan(0.5);
    expect(unheardSentences(items, { 0: ['x', 'x'], 1: ['It can’t be the new manager.'] })).toEqual([0]);
    expect(unheardSentences(items, { 0: ['x', 'He must have left his keys at home.'], 1: ['It cant be the new manager'] })).toEqual([]);
  });

  it('does not complete after two tries of any text and asks for the sentence again', async () => {
    const { mountDictation } = await import('../src/engine/lang/dictation');
    let done = 0;
    const el = document.createElement('div');
    document.body.append(el);
    mountDictation(el, { course: 'en-b1', plays: 3, items }, ctx({ complete: () => { done++; } }));
    const write = (text: string) => { el.querySelector<HTMLTextAreaElement>('textarea')!.value = text; el.querySelector<HTMLButtonElement>('.btn.primary')!.click(); };
    write('x'); button(el, /ещё раз/i)!.click(); write('x');
    button(el, /Следующая|Дальше|следующ/i)!.click();
    write('It can’t be the new manager.');
    expect(done).toBe(0);
    expect(el.textContent).toContain('Диктант пока не засчитан');
    button(el, /Записать фразу 1 ещё раз/)!.click();
    write('He must have left his keys at home.');
    expect(done).toBe(1);
  });
});

describe('2. the writing task counts at the pass level of the rubric', () => {
  const text = 'I have lived in Porto for six years. I moved here in 2019 because of my job. I have just started a Spanish course, and I really like it. I haven’t made many friends at work yet.';
  const grade = (el: Element, score: number) => {
    for (const fs of el.querySelectorAll('fieldset.lw-self')) fs.querySelectorAll<HTMLInputElement>('input[type=radio]')[score].dispatchEvent(new Event('change'));
    for (const fs of el.querySelectorAll('fieldset.lw-self')) fs.querySelectorAll<HTMLInputElement>('input[type=radio]')[score].checked = true;
    button(el, /Сохранить оценку|оценк/i)!.click();
  };

  it('does not count a self-grade of 1 of 3 and counts one of 2 of 3; the grade stays picked after an edit', async () => {
    expect(checkWrite(WRITE_CHECK_M1, text).passed).toBe(true);
    const { mountWrite } = await import('../src/engine/lang/write');
    let done = 0;
    const el = document.createElement('div');
    document.body.append(el);
    mountWrite(el, { task: WRITE_CHECK_M1 } as never, ctx({ complete: () => { done++; } }));
    const area = el.querySelector<HTMLTextAreaElement>('textarea')!;
    area.value = text;
    button(el, /Проверить текст/)!.click();
    grade(el, 1);
    expect(done).toBe(0);
    expect(el.textContent).toContain('пока не засчитан');
    // A fix of two words keeps the marks: they are picked in the form again.
    area.value = text.replace('really like', 'like');
    area.dispatchEvent(new Event('input'));
    expect(el.querySelector('.lw-stale')).not.toBeNull();
    button(el, /Проверить текст/)!.click();
    expect([...el.querySelectorAll<HTMLInputElement>('fieldset.lw-self input:checked')].every((x) => x.value === '1')).toBe(true);
    grade(el, 2);
    expect(done).toBe(1);
  });
});

describe('3, 4 and 12. a model: any full run counts, the prediction is under the bar, the end line and the step after a reload', () => {
  interface S { n: number }
  const ask = { id: 'q', prompt: bi('Что будет?', 'What?'), options: [{ id: 'y', text: bi('да', 'yes') }, { id: 'n', text: bi('нет', 'no') }], trigger: (c: { kind: string; id: string }) => c.kind === 'frame' && c.id === 's2', resolve: () => 'y', why: bi('Потому что.', 'Because.') };
  const scene = (asks = false): Scene<S> => ({
    id: `test.runs${asks ? '-ask' : ''}`, title: bi('Проба', 'Probe'), summary: bi('Проба.', 'Probe.'), cards: {}, asks: asks ? [ask] : [], breaks: [],
    knobs: [{ id: 'k', label: bi('Ручка', 'Knob'), kind: 'toggle', default: false }],
    size: () => ({ w: 100, h: 50 }), draw() {},
    run: (p): Frame<S>[] => [0, 1, 2, 3].map((n) => ({ id: `s${n}`, caption: bi(`Шаг ${n}${p.k ? ' с ручкой' : ''}.`, `Step ${n}.`), state: { n } })),
  });
  const fwd = (host: Element) => host.querySelector<HTMLButtonElement>('[data-dx-key="fwd"]')!.click();

  it('counts a run with changed parameters, not only the first default one', () => {
    let done = 0;
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountScene(scene(), host, { level: 'intermediate', onComplete: () => { done++; }, record: () => {}, openDoc: () => {} } as never);
    // The knob is tried first, then the new run is gone through: its steps count, though the default run was never seen.
    host.querySelector<HTMLInputElement>('.dx-knob input[type=checkbox]')!.click();
    for (let i = 0; i < 4; i++) fwd(host);
    expect(done).toBe(1);
    m.dispose();
  });

  it('puts the prediction right under the step bar and the end line only on the last step', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountScene(scene(true), host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never);
    fwd(host); fwd(host);
    const askEl = host.querySelector('.dx-ask')!;
    expect(askEl).not.toBeNull();
    expect(askEl.previousElementSibling?.classList.contains('dx-bar')).toBe(true);
    host.querySelector<HTMLButtonElement>('[data-dx-key="ask-y"]')!.click();
    fwd(host);
    expect(host.querySelector('.task-completion')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('[data-dx-key="back"]')!.click();
    expect(host.querySelector('.task-completion')).toBeNull();
    m.dispose();
  });

  it('goes on from the kept step after a reload, and not on a second mount in the same page', () => {
    const sc = scene();
    const host = document.createElement('div');
    document.body.append(host);
    let m = mountScene(sc, host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never);
    fwd(host); fwd(host);
    m.dispose(); host.replaceChildren();
    m = mountScene(sc, host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never);
    expect(host.querySelector('.dx-count')!.textContent).toContain('1 из 4');
    m.dispose(); host.replaceChildren();
    // As after a reload: the kept step comes from another page load.
    const k = Object.keys(sessionStorage).find((x) => x.startsWith(`dx.step.${sc.id}`))!;
    sessionStorage.setItem(k, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(k)!), load: 'earlier' }));
    m = mountScene(sc, host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never);
    expect(host.querySelector('.dx-count')!.textContent).toContain('3 из 4');
    m.dispose();
  });
});

describe('5. the note under a wrong gap keeps its languages apart', () => {
  it('gives the Russian half of a hint in the Russian interface and the English hint, marked English, without one', () => {
    const miss = { kind: 'other' } as never;
    const ru = gapNoteParts(miss, 'Use the -ing form. // Нужна форма на -ing.');
    expect(ru.hint).toBe('Нужна форма на -ing.');
    expect(ru.hintLang).toBeUndefined();
    const en = gapNoteParts(miss, 'Use the -ing form.');
    expect(en.hint).toBe('Use the -ing form.');
    expect(en.hintLang).toBe('en');
    setLang('en');
    expect(gapNoteParts(miss, 'Use the -ing form. // Нужна форма на -ing.').hint).toBe('Use the -ing form.');
  });

  it('renders the head and the hint as two elements', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const el = document.createElement('div');
    document.body.append(el);
    mountGaps(el, { text: 'I enjoy [cooking|?Use the -ing form.] at home.' } as never, ctx());
    el.querySelector<HTMLInputElement>('input.lang-gap')!.value = 'cooks';
    button(el, /Проверить/)!.click();
    const note = el.querySelector('.lang-gap-note')!;
    expect(note.querySelector('.lang-gap-head')).not.toBeNull();
    expect(note.querySelector('.lang-gap-hint')?.getAttribute('lang')).toBe('en');
  });
});

describe('6. what was typed survives a return', () => {
  it('keeps an accepted dialogue reply in its field', async () => {
    const { mountDialogue } = await import('../src/engine/lang/dialogue');
    const lines = data9.DIALOGUE_M9;
    const props = { course: 'en-b1', speakers: { a: 'A', b: 'B' }, learner: lines.find((l) => l.keys?.length)!.speaker, lines, scenario: data9.OFFICE_SCENARIO } as never;
    const i = lines.findIndex((l) => l.speaker === (props as { learner: string }).learner);
    saveDraft('lang.dialogue.t.s', { step: 2, round: 0, solved: [i], rounds: 0 });
    saveDraft(`lang.dialogue.t.s.typed.0.${i}`, lines[i].text);
    const el = document.createElement('div');
    document.body.append(el);
    mountDialogue(el, props, ctx());
    expect([...el.querySelectorAll<HTMLTextAreaElement>('textarea.lang-input')].some((x) => x.value === lines[i].text)).toBe(true);
  });

  it('shows the marks of the last gap check again', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const props = { text: 'I enjoy [cooking] and I want [to learn] more.' } as never;
    const a = document.createElement('div');
    document.body.append(a);
    mountGaps(a, props, ctx());
    const [f1, f2] = a.querySelectorAll<HTMLInputElement>('input.lang-gap');
    f1.value = 'cooking'; f1.dispatchEvent(new Event('input'));
    f2.value = 'learn'; f2.dispatchEvent(new Event('input'));
    button(a, /Проверить/)!.click();
    a.remove();
    const b = document.createElement('div');
    document.body.append(b);
    mountGaps(b, props, ctx());
    const [g1, g2] = b.querySelectorAll<HTMLInputElement>('input.lang-gap');
    expect(g1.classList.contains('lang-gap-ok')).toBe(true);
    expect(g2.classList.contains('lang-gap-err')).toBe(true);
  });

  it('opens the box of pasted role-play replies on a return', async () => {
    const { mountScenario } = await import('../src/engine/trainers/scenario-widget');
    saveDraft(`scenario.${MISSING_SCENARIO.id}.replies`, 'He must be at the dentist.');
    const el = document.createElement('div');
    document.body.append(el);
    mountScenario(el, MISSING_SCENARIO, ctx());
    expect(el.querySelector<HTMLElement>('.sc-self')!.hidden).toBe(false);
  });
});

describe('7. the A–B repeat shows whether it is on', () => {
  it('says on the button and next to it which part repeats', async () => {
    const { mountPlayer } = await import('../src/engine/audio/player');
    setLang('en');
    const host = document.createElement('div');
    document.body.append(host);
    const p = mountPlayer(host, { course: 'en-b1', clip: 'lst-m5-1', transcript: 'hidden' });
    const audio = host.querySelector('audio')!;
    Object.defineProperty(audio, 'duration', { value: 20, configurable: true });
    const [a, b] = host.querySelectorAll<HTMLButtonElement>('.au-mark');
    audio.currentTime = 2; a.click();
    expect(host.querySelector('.au-loop-state')!.textContent).toMatch(/starts at/);
    audio.currentTime = 6; b.click();
    expect(host.querySelector('.au-loop')!.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.au-loop')!.textContent).toMatch(/Repeat is on/);
    expect(host.querySelector('.au-loop-state')!.textContent).toMatch(/plays again and again/);
    p.dispose();
  });
});

describe('8. every empty gap of a text has the same width', () => {
  it('fits the longest answer and does not follow each answer', async () => {
    expect(gapWidth([{ answer: 'a' }, { answer: 'the' }] as never)).toBe(4);
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const el = document.createElement('div');
    document.body.append(el);
    mountGaps(el, { text: 'I saw [a] cat and [the] dog in [the garden].' } as never, ctx());
    const sizes = [...el.querySelectorAll<HTMLInputElement>('input.lang-gap')].map((x) => x.size);
    expect(new Set(sizes).size).toBe(1);
  });
});

describe('9. the detector names every slip of a sentence', () => {
  it('finds slips of one kind and of different kinds in one sentence', () => {
    expect(sentenceSlips('I enjoy to cook and I want going home.', 'pattern').length).toBe(2);
    expect(slipNotes('I enjoy to cook and I want going home.', 'pattern').length).toBe(2);
    expect(sentenceSlips('I enjoy cooking and I want to go home.', 'pattern')).toEqual([]);
  });
});

describe('10. a scripted partner without an AI', () => {
  it('gives every scenario of modules 1 to 9 a script and the slips to watch', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(14);
    for (const s of SCENARIOS) {
      expect(s.script?.length, s.id).toBeGreaterThanOrEqual(minRepliesOf(s));
      expect(s.watch, s.id).toBeTruthy();
    }
  });

  it('answers with the next line, asks again once after a reply about something else, and ends', () => {
    const s = MISSING_SCENARIO;
    const r1 = scriptedAnswer(s, -1, 'My cat sleeps all day.', false)!;
    expect(r1.text).toBe(`${SCRIPT_AGAIN} ${s.opening}`);
    const r2 = scriptedAnswer(s, r1.pos, 'Still my cat.', r1.again)!;
    expect(r2.text).toBe(s.script![0]);
    let pos = r2.pos;
    let last = r2;
    while (pos < s.script!.length - 1) { last = scriptedAnswer(s, pos, 'He must be at the dentist, his calendar says so.', false)!; pos = last.pos; }
    expect(last.end).toBe(true);
    expect(scriptedAnswer(s, pos, 'Bye', false)).toBeNull();
  });

  it('talks, notes the slips under the replies and counts the role-play after the debrief', async () => {
    const { mountScenario } = await import('../src/engine/trainers/scenario-widget');
    let done = 0;
    const el = document.createElement('div');
    document.body.append(el);
    mountScenario(el, MISSING_SCENARIO, ctx({ complete: () => { done++; } }));
    expect(el.querySelector('.sc-noai')!.textContent).toMatch(/по сценарию/);
    const input = el.querySelector<HTMLTextAreaElement>('textarea.sc-input[aria-label="Ваша реплика по-английски"]')!;
    const say = async (text: string) => { input.value = text; input.dispatchEvent(new Event('input')); button(el, /^Отправить$/)!.click(); await Promise.resolve(); };
    await say('He must to be at the dentist, his calendar says so.');
    expect(el.querySelectorAll('.sc-character').length).toBe(2);
    expect(el.querySelector('.sc-character:last-child')?.textContent).toContain(MISSING_SCENARIO.script![0]);
    for (const r of ['His coat is here, so he can’t be at home.', 'He might be in the dentist chair right now.', 'He must have come in early, his coffee cup is here.']) await say(r);
    button(el, /Разбор разговора/)!.click();
    expect(done).toBe(1);
    expect(el.querySelector('.sc-debrief')!.textContent).toMatch(/без нейросети/);
  });
});

function minRepliesOf(s: Scenario): number { return s.minTurns ?? 3; }

describe('11. the intros of the module checks state the real retake rule', () => {
  it('says a failed check opens after a day and a passed one at once, as the gate does', () => {
    for (const exam of CHECKS) {
      expect(exam.intro.ru, exam.id).toMatch(/если проверка не сдана, пересдать её можно через сутки; сданную проверку можно пройти ещё раз сразу/);
      expect(exam.intro.en, exam.id).toMatch(/if you do not pass, you can retake the check after a day; once you have passed, you can take it again at any time/);
    }
    const now = new Date('2026-12-25T20:00:00Z');
    expect(examGate([{ mode: 'exam', passed: true, at: '2026-12-25T19:00:00Z', complete: true }], now, 24, true).allowed).toBe(true);
    expect(examGate([{ mode: 'exam', passed: false, at: '2026-12-25T19:00:00Z', complete: true }], now, 24, true).allowed).toBe(false);
  });
});

describe('12. dictation and result page details', () => {
  it('reads she’s and shes as the she has of the recording', () => {
    for (const typed of ['She’s been in hospital since Monday.', 'shes been in hospital since monday']) {
      const r = gradeDictation('She has been in hospital since Monday.', typed);
      expect(r.counts.missing + r.counts.wrong, typed).toBe(0);
    }
    // A contraction the recording itself has stays one word.
    expect(gradeDictation('If I had more time, I’d learn to play the guitar.', 'If I had more time, I would learn to play the guitar.').counts.wrong).toBe(0);
  });

  it('reads wanna as want to heard', () => {
    const r = gradeDictation('I want to learn Spanish.', 'I wanna learn Spanish.');
    expect(r.counts.missing + r.counts.wrong).toBe(0);
  });

  it('marks a stop or a capital in the lines but does not list it', () => {
    const el = renderReview(gradeDictation('I left my umbrella on the bus.', 'i left my umbrella on the bus').ops);
    expect(el.querySelectorAll('li').length).toBe(0);
  });

  it('keeps the plays of the limit used across a reload', async () => {
    const { mountDictation } = await import('../src/engine/lang/dictation');
    const props = { course: 'en-b1', plays: 2, items: [{ clip: 'dict-m7-1', text: 'He must have left his keys at home.' }] };
    saveDraft('lang.dictation.t.s.plays', { '0.0': 2 });
    const el = document.createElement('div');
    document.body.append(el);
    mountDictation(el, props, ctx());
    expect(el.textContent).toContain('Прослушивания закончились');
  });

  it('opens shadowing on the first phrase not done yet', async () => {
    const { mountShadowing } = await import('../src/engine/lang/shadowing');
    saveDraft('lang.shadowing.t.s', 0);
    saveDraft('lang.shadowing.t.s.done', [0]);
    const el = document.createElement('div');
    document.body.append(el);
    mountShadowing(el, { course: 'en-b1', cefr: 'B1', items: [{ clip: 'shadow-m7-1' }, { clip: 'shadow-m7-2' }] }, ctx());
    expect(el.textContent).toMatch(/2 из 2/);
  });

  it('shows what every task earned out of its worth on the result page', async () => {
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(MODULE2_EXAM.id);
    document.body.append(page.el);
    page.el.querySelector<HTMLButtonElement>('.row .btn.ghost')!.click();
    const finish = () => button(page.el, /Завершить проверку/)!.click();
    finish(); finish();
    const rows = [...page.el.querySelectorAll('.ex2-results li')];
    expect(rows.length).toBeGreaterThan(0);
    for (const li of rows) expect(li.textContent, li.textContent!).toMatch(/— 0 из \d+\sбалл/);
    page.dispose?.();
  });
});
