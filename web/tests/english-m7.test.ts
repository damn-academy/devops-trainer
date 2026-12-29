// @vitest-environment jsdom
// Module 7 of English B1, "Guessing": the slips of guesses with modals of
// deduction, the dialogue and its meaning units, the writing tasks, the
// certainty scale, the check and the audio and glossary it needs.

import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { CANT_NOW, CANT_PAST, DIALOGUE_M7, MAYBE_NOW, MAYBE_PAST, MISSING_SCENARIO, MUST_NOW, MUST_PAST, PARTY_SCENARIO, WRITE_CHECK_M7, WRITE_GUESS } from '../src/blocks/en-b1/data-m7';
import { LESSONS_M7, MODULE7_EXAM } from '../src/blocks/en-b1/lessons-m7';
import { CLUES, cluesScene, cluesSentence, runClues, type ClueEvidence, type ClueSituation, type ClueTime } from '../src/blocks/en-b1/clues';
import { QUIZ_RU_M7 } from '../src/blocks/en-b1/quiz-ru';
import { STORY_RU } from '../src/blocks/en-b1/stories-ru';
import { checkGap, checkReply, gradeDictation, replyText } from '../src/engine/lang/grade';
import { deductionSlip } from '../src/engine/lang/deduction';
import { checkWrite } from '../src/engine/lang/write';
import { glossKey, lookup, type Glossary } from '../src/engine/lang/gloss';
import { minReplies } from '../src/engine/trainers/scenario';
import { registry } from '../src/core/registry';
import type { QuizItem } from '../src/core/types';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

describe('slips of guessing', () => {
  it('catches mustn’t for impossible, can for a guess, a wrong form after the modal, to and maybe', () => {
    expect(deductionSlip('He mustn’t be at home, his car is here.')?.kind).toBe('mustntGuess');
    expect(deductionSlip('She mustn’t have seen it.')?.kind).toBe('mustntGuess');
    expect(deductionSlip('He can be at the dentist.')?.kind).toBe('canGuess');
    expect(deductionSlip('It can be Omar.')?.kind).toBe('canGuess');
    expect(deductionSlip('She can have missed the bus.')?.kind).toBe('canGuess');
    expect(deductionSlip('He must forgot his keys.')?.kind).toBe('modalPast');
    expect(deductionSlip('She might was ill.')?.kind).toBe('modalPast');
    expect(deductionSlip('They must had a party.')?.kind).toBe('modalPast');
    expect(deductionSlip('He must be ill yesterday.')?.kind).toBe('nowForPast');
    expect(deductionSlip('He must to be tired.')?.kind).toBe('modalTo');
    expect(deductionSlip('He maybe at home.')?.kind).toBe('maybeVerb');
    expect(deductionSlip('She may be is at home.')?.kind).toBe('maybeVerb');
    expect(deductionSlip('He must of left.')?.kind).toBe('modalOf');
    expect(deductionSlip('He must have went home.')?.kind).toBe('haveParticiple');
    expect(deductionSlip('He might have forget.')?.kind).toBe('haveParticiple');
    expect(deductionSlip('He mustnt be at home.')?.kind).toBe('mustntGuess');
    expect(deductionSlip('She must be ill since yesterday.')?.kind).toBe('nowForPast');
    expect(deductionSlip('It mustn’t be our neighbour’s dog.')?.kind).toBe('mustntGuess');
    expect(deductionSlip('It mustn’t be the shades.')?.kind).toBe('mustntGuess');
    expect(deductionSlip('He must be go to a party.')?.kind).toBe('beBase');
    expect(deductionSlip('He must be going to a party.')).toBeNull();
    for (const s of ['Dan can be at home.', 'It can be the samples Nina asked for.', 'It can be a cold.', 'It can be Tom’s.', 'The box can be from Alex.', 'They can be on their way now.'])
      expect(deductionSlip(s)?.kind, s).toBe('canGuess');
  });

  it('lets right guesses and other uses of the same words pass', () => {
    for (const s of [
      'He must be at home.', 'She can’t be at work, she’s ill.', 'It might have been Omar.', 'They could have taken the bus.',
      'You mustn’t be late.', 'Visitors mustn’t be in the office after six.', 'It can be cold here in May.', 'He can be very funny.',
      'He may be right.', 'Maybe he is at home.', 'She might not know.', 'He couldn’t have known.', 'I must have left it at home.',
      'He must have been working late.', 'You must be tired after yesterday’s walk.', 'It must be the one I bought yesterday.',
      'Who can that be?', 'I can see it.', 'She can’t have left yet.', 'He must’ve forgotten.', 'In May was my birthday.',
      'The shop can be busy at lunchtime.', 'I bet she’s at the dentist.', 'He said: “It mustn’t be here.”',
      'I did everything I could to help.', 'He did all he could to stop it.', 'She tried as hard as she could to finish.',
      'He might succeed.', 'You may proceed.', 'It could exceed the limit.', 'It may shed some light on it.',
      'It was cold. May was warm.', 'We met in May. May is my favourite month.',
      'He must be still ill from yesterday.', 'He might be sick, like yesterday.', 'That must be the parcel from last week.',
      'It must be the same bike as last week.', 'He must be exhausted from last night.', 'She might be still upset about yesterday.',
      'It might be the flu from last week.', 'He mustn’t be in the lab without a coat.', 'He mustn’t be here when the boss arrives.',
      'She must not have seen the message.', 'He must not be home.', 'She can be there in ten minutes.', 'She can be here by noon.',
      'He can be on holiday in July, his boss agreed.', 'He can be anything he wants.', 'He can be charming.',
      'She can be at home or at work, it depends on the day.', 'Is this maybe the right box?', 'Was it maybe the cat?',
      'He might have caught a cold.', 'He must have slept badly.', 'It might have run away.',
    ]) expect(deductionSlip(s), s).toBeNull();
  });

  it('reads must’ve and can’t have as the full forms', () => {
    expect(replyText('He must’ve left.')).toContain('must have left');
    expect(' they cannot have got wet ').toMatch(CANT_PAST);
    expect(' he must have left ').toMatch(MUST_PAST);
  });
});

describe('gap and dictation checks for guesses', () => {
  it('treats a lost negation and maybe for may be as wrong, not as a typo', () => {
    expect(checkGap('can be', 'can’t be')).toBe('wrong');
    expect(checkGap('can have left yet', 'can’t have left yet')).toBe('wrong');
    expect(checkGap('maybe', 'may be')).toBe('wrong');
    expect(checkGap('cant be', 'can’t be')).toBe('typo');
    expect(checkGap('can not be', 'can’t be')).toBe('ok');
    expect(checkGap('cannot have left yet', 'can’t have left yet')).toBe('ok');
    expect(checkGap('must bee', 'must be')).toBe('typo');
  });

  it('accepts must’ve and might’ve for must have and might have in the dictation', () => {
    expect(gradeDictation('He must have left his keys at home.', 'He must’ve left his keys at home.').passed).toBe(true);
    expect(gradeDictation('They might have missed the last bus.', "They might've missed the last bus.").passed).toBe(true);
    expect(gradeDictation('He must have left his keys at home.', 'He must left his keys at home.').passed).toBe(false);
  });
});

describe('the box dialogue', () => {
  const line = (clip: string) => DIALOGUE_M7.find((l) => l.clip === clip)!.units!;

  it('accepts the model line of every reply with its own units', () => {
    for (const l of DIALOGUE_M7) if (l.units) expect(checkReply(l.text, l.units, 'deduction').ok, l.text).toBe(true);
  });

  it('accepts natural replies and refuses the slips', () => {
    expect(checkReply('It must be Paolo’s, it has the supplier’s tape.', line('dlg-m7-02'), 'deduction').ok).toBe(true);
    expect(checkReply('It has to be from Paolo, look at the tape.', line('dlg-m7-02'), 'deduction').ok).toBe(true);
    expect(checkReply('It must to be from Paolo.', line('dlg-m7-02'), 'deduction').ok).toBe(false);
    expect(checkReply('Maybe he sent them early. He could have sent them early.', line('dlg-m7-04'), 'deduction').ok).toBe(true);
    expect(checkReply('He can have sent them early.', line('dlg-m7-04'), 'deduction').ok).toBe(false);
    expect(checkReply('It couldn’t be the shades, they’re heavy.', line('dlg-m7-06'), 'deduction').ok).toBe(true);
    expect(checkReply('It mustn’t be the shades, they’re heavy.', line('dlg-m7-06'), 'deduction').ok).toBe(false);
    expect(checkReply('It might be the samples for Nina.', line('dlg-m7-08'), 'deduction').ok).toBe(true);
    expect(checkReply('The courier must’ve come early, before we arrived.', line('dlg-m7-10'), 'deduction').ok).toBe(true);
    expect(checkReply('The courier must came early.', line('dlg-m7-10'), 'deduction').ok).toBe(false);
    expect(checkReply('They can’t have got wet, the box was in the porch.', line('dlg-m7-12'), 'deduction').ok).toBe(true);
    expect(checkReply('It’s got to be from Paolo.', line('dlg-m7-02'), 'deduction').ok).toBe(true);
    expect(checkReply('It can be the samples Nina asked for.', line('dlg-m7-08'), 'deduction').ok).toBe(false);
  });

  it('names the slip in the language of the interface', () => {
    const r = checkReply('He mustn’t be at home.', line('dlg-m7-06'), 'deduction');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.deduction?.phrase).toBe('He mustn’t be at home');
  });

  it('keeps the units apart: now, the past, sure and unsure', () => {
    expect(' it must be paolo ').toMatch(MUST_NOW);
    expect(' it must have been paolo ').not.toMatch(MUST_NOW);
    expect(' it might be the samples ').toMatch(MAYBE_NOW);
    expect(' he might have sent them ').toMatch(MAYBE_PAST);
    expect(' it cannot be the shades ').toMatch(CANT_NOW);
  });
});

describe('free writing: guessing what happened', () => {
  const good = 'Hi Kim! There’s a small box with a red ribbon on my desk and a note from “A.” It can’t be from Alex, because he only fixed my laptop and I already said thank you. It must be from Anna. She left the company on Friday, and she sat next to me all year. She might have left it on Friday evening, when everybody had gone home. I bet there are chocolates inside! See you, Sam';

  it('checks the length, a guess about now, about the past and an unsure one, and flags the slips', () => {
    const c = checkWrite(WRITE_GUESS, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    const slip = checkWrite(WRITE_GUESS, good.replace('It can’t be from Alex', 'It mustn’t be from Alex'));
    expect(slip.passed).toBe(false);
    expect(slip.slip).toBeTruthy();
    expect(checkWrite(WRITE_GUESS, good.replace('She might have left it on Friday evening', 'She left it on Friday evening')).missing.length).toBeGreaterThan(0);
  });

  it('does not count could see, couldn’t find or must close as guesses', () => {
    const c = checkWrite(WRITE_GUESS, 'When I came home, I could see muddy paw prints on the floor. The window was open and the bag of fish was empty. The neighbours’ cat must have come in through the window and eaten the fish. You must close the window next time, please! I couldn’t find the cat anywhere, and I looked in every room of the flat, so it is gone now.');
    expect(c.passed).toBe(false);
    expect(c.missing.length).toBeGreaterThan(0);
  });

  it('counts guesses about the past with common irregular verbs', () => {
    for (const t of [
      'I’m not sure, but he must be at home. He said he felt ill yesterday, so he might have caught a cold and stayed in bed.',
      'I’m not sure, but he must have caught the flu. His bag isn’t here and his computer is off, so he can’t be in the office today.',
      'His bag isn’t here and his computer is off. He must have slept badly and decided to stay at home, so he might be in bed now.',
    ]) expect(checkWrite(WRITE_CHECK_M7, t).passed, t).toBe(true);
  });

  it('accepts a short answer in the module check', () => {
    expect(checkWrite(WRITE_CHECK_M7, 'I’m not sure, but Dan must be at home. His bag isn’t here and his computer is off, so he can’t have come in today. He said he felt ill yesterday, so he might be at the doctor’s.').passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M7, 'I’m not sure, but Dan must be ill at home. His bag is not here and his computer is off, and he said he felt ill yesterday.').passed).toBe(false);
  });
});

describe('the certainty scale', () => {
  const sits = Object.keys(CLUES) as ClueSituation[];
  const evs: ClueEvidence[] = ['weak', 'strong', 'against'];
  const times: ClueTime[] = ['now', 'past'];

  it('ends every run with a guess free of the slips it teaches and of the right strength', () => {
    for (const sit of sits) for (const ev of evs) for (const time of times) {
      const s = cluesSentence(sit, ev, time);
      expect(deductionSlip(s), s).toBeNull();
      const frames = runClues({ situation: sit, evidence: ev, time }, new Set());
      expect(frames.at(-1)!.state.text).toBe(s);
      if (ev === 'strong') expect(s).toMatch(/\bmust\b/);
      if (ev === 'against') expect(s).toMatch(/can’t/);
      if (ev === 'weak') expect(s).toMatch(/\bmight\b/);
      if (time === 'past' && ev !== 'strong') expect(s).toMatch(/\bhave\b/);
    }
  });

  it('stops on each mistake with a sentence the slip detector catches', () => {
    const kinds: [string, Record<string, string>, string][] = [
      ['mustnt', { evidence: 'against', time: 'now' }, 'mustntGuess'],
      ['can', { evidence: 'weak', time: 'now' }, 'canGuess'],
      ['to', { evidence: 'strong', time: 'now' }, 'modalTo'],
      ['no-have', { evidence: 'strong', time: 'past' }, 'modalPast'],
    ];
    for (const sit of sits) for (const [br, p, kind] of kinds) {
      const last = runClues({ situation: sit, ...p }, new Set([br])).at(-1)!;
      expect(last.stop, `${sit} ${br}`).toBeTruthy();
      expect(deductionSlip(last.stop!.tool)?.kind, `${sit} ${br}: ${last.stop!.tool}`).toBe(kind);
    }
  });

  it('hides the time switch in the first lesson and keeps the guess about now', () => {
    const time = cluesScene.knobs.find((k) => k.id === 'time')!;
    expect(time.when!({ nowOnly: true })).toBe(false);
    expect(runClues({ situation: 'desk', evidence: 'strong', time: 'past', nowOnly: true }, new Set()).at(-1)!.state.time).toBe('now');
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const sit of sits) for (const ev of evs) for (const time of times) for (const br of [[], ['mustnt'], ['can'], ['to'], ['no-have']]) {
      const p = { situation: sit, evidence: ev, time };
      for (const f of runClues(p, new Set(br))) for (const o of cluesScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        const size = cluesScene.size(narrow);
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${sit} ${ev} ${time} narrow=${narrow}`).toBeLessThanOrEqual(size.w);
        if (o.y !== undefined) expect(o.y + (o.h ?? 0), `${o.key} ${sit} ${ev} ${time} narrow=${narrow}`).toBeLessThanOrEqual(size.h);
      }
    }
  });

  it('gives every step a caption in both languages and the English one without Cyrillic', () => {
    for (const sit of sits) for (const ev of evs) for (const time of times) for (const f of runClues({ situation: sit, evidence: ev, time }, new Set())) {
      expect(f.caption.ru.length).toBeGreaterThan(20);
      expect(f.caption.en, f.id).not.toMatch(/[А-Яа-яЁё]/);
    }
  });
});

describe('module 7', () => {
  it('has nine lessons, a writing task, two role-plays and a check with twelve questions, two listening questions and a free answer', () => {
    expect(LESSONS_M7).toHaveLength(9);
    expect(LESSONS_M7.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(LESSONS_M7.find((l) => l.id === 'en-b1.talk-m7')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(MODULE7_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    expect(MODULE7_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(12);
    const listen = MODULE7_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(x.listen.plays).toBe(2);
    expect(new Set(MODULE7_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE7_EXAM.tasks.length);
    expect(isQuizCheck(MODULE7_EXAM)).toBe(true);
    const free = MODULE7_EXAM.tasks.find((x) => x.id === 'free')!;
    expect(free.required).toBe(true);
    expect(free.weight).toBe(4);
    expect(minReplies(MISSING_SCENARIO)).toBe(3);
    expect(minReplies(PARTY_SCENARIO)).toBe(3);
  });

  it('is part of the course and registered with its explainer', () => {
    expect(registry.lessons.get('en-b1.must-have')).toBeTruthy();
    expect(registry.exams.get('en-b1.m7.check')).toBeTruthy();
    expect(registry.explainers.get('en-b1.x.clues')).toBeTruthy();
  });

  it('has a Russian explanation for every choice question, with one line per wrong option and one for the question', () => {
    const items: QuizItem[] = [
      ...LESSONS_M7.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))),
      ...MODULE7_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : [])),
    ];
    expect(items.length).toBeGreaterThan(30);
    for (const it of items) {
      if (it.kind !== 'mcq') continue;
      const key = it.id.replace('en-b1.', '');
      expect(QUIZ_RU_M7[key], key).toBeTruthy();
      expect(QUIZ_RU_M7[key]).toHaveLength(it.options.length);
    }
    expect(Object.keys(QUIZ_RU_M7).length).toBe(items.length);
  });

  it('refers only to clips that exist, with a translation of the story', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    const used = new Set<string>();
    const visit = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && (key === 'clip' || key === 'audio')) used.add(v);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, Array.isArray(v) ? key : k);
    };
    visit([...LESSONS_M7, MODULE7_EXAM]);
    expect(used.size).toBeGreaterThan(40);
    for (const id of used) expect(ids.has(id), id).toBe(true);
    const story = AUDIO.clips.find((c) => c.id === 'story-cake')!;
    expect(STORY_RU['story-cake'].split('\n\n')).toHaveLength(story.lines.length);
  });

  it('has a glossary entry for every word of its recordings', () => {
    const g = JSON.parse(readFileSync(join(process.cwd(), 'public/media/en-b1/gloss.json'), 'utf8')) as Glossary;
    const missing = new Set<string>();
    for (const clip of AUDIO.clips.filter((c) => /m7|story-cake/.test(c.id))) for (const l of clip.lines) for (const w of l.text.match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) ?? []) {
      if (!lookup(g, w)) missing.add(glossKey(w));
    }
    expect([...missing]).toEqual([]);
    expect(existsSync(join(process.cwd(), 'public/media/en-b1/audio/story-cake.opus'))).toBe(true);
  });

  it('keeps the English interface free of Russian in the lesson texts and the check', () => {
    setLang('en');
    for (const l of LESSONS_M7) for (const s of l.sections) if (s.kind === 'text') expect(t(s.body), `${l.id}/${s.id}`).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MODULE7_EXAM.intro)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MISSING_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
  });
});
