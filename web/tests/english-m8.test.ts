// @vitest-environment jsdom
// Module 8 of English B1, "Verb patterns": the slips of -ing, to and the bare
// verb, the dialogue and its meaning units, the writing tasks, the aim model,
// the check and the audio and glossary it needs.

import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { DIALOGUE_M8, PHRASAL_SENTENCES_M8, LET_BARE, LIKE_ING, PREP_ING, REMEMBER_ING, REVIEW_SCENARIO, STOP_ING, TO_PLAN, WEEKEND_SCENARIO, WRITE_CHECK_M8, WRITE_LIKES } from '../src/blocks/en-b1/data-m8';
import { LESSONS_M8, MODULE8_EXAM } from '../src/blocks/en-b1/lessons-m8';
import { AIM, aimScene, aimSentence, runAim, type AimPattern } from '../src/blocks/en-b1/aim';
import { QUIZ_RU_M8 } from '../src/blocks/en-b1/quiz-ru';
import { STORY_RU } from '../src/blocks/en-b1/stories-ru';
import { onTopic } from '../src/engine/lang/dialogue';
import { onScenarioTopic } from '../src/engine/trainers/scenario';
import { checkGap, checkReply, gapMiss, gradeDictation, replyText, sameLemma } from '../src/engine/lang/grade';
import { patternSlip } from '../src/engine/lang/patterns';
import { checkWrite } from '../src/engine/lang/write';
import { glossKey, lookup, type Glossary } from '../src/engine/lang/gloss';
import { minReplies } from '../src/engine/trainers/scenario';
import { registry } from '../src/core/registry';
import type { QuizItem } from '../src/core/types';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

describe('slips of verb patterns', () => {
  it('catches to after -ing verbs, -ing after to verbs, want that, make and let with to, a bare verb after a preposition', () => {
    const cases: [string, string][] = [
      ['I enjoy to cook for my friends.', 'ingVerbTo'],
      ['He suggested to go by train.', 'ingVerbTo'],
      ['Have you finished to write the report?', 'ingVerbTo'],
      ['I don’t mind to wait.', 'ingVerbTo'],
      ['It’s worth to visit the old town.', 'ingVerbTo'],
      ['I want going to the cinema.', 'toVerbIng'],
      ['We decided moving to a smaller flat.', 'toVerbIng'],
      ['I hope seeing you soon.', 'toVerbIng'],
      ['I’d like trying the new café.', 'toVerbIng'],
      ['I want that you come to the party.', 'wantThat'],
      ['My boss wants that I work on Saturdays.', 'wantThat'],
      ['She asked me help her.', 'objectBare'],
      ['I want you come tomorrow.', 'objectBare'],
      ['Tom asked Priya hide the tin.', 'objectBare'],
      ['I told my team leave early.', 'objectBare'],
      ['My boss made me to rewrite the report.', 'makeLetTo'],
      ['They let us to leave early.', 'makeLetTo'],
      ['Let me to help you.', 'makeLetTo'],
      ['Before go home, I wrote my plans.', 'prepBase'],
      ['Priya is interested in learn Spanish.', 'prepBase'],
      ['Thank you for help me.', 'prepBase'],
      ['They walked instead of take the bus.', 'prepBase'],
      ['I look forward to hear from you.', 'forwardTo'],
      ['I’m looking forward to see you.', 'forwardTo'],
      ['I look forward to work with you.', 'forwardTo'],
      ['I look forward to practise English with you.', 'forwardTo'],
      ['He suggested me to go by train.', 'suggestTo'],
      ['How about go hiking?', 'prepBase'],
      ['How about to go to the museum?', 'prepBase'],
      ['I’m used to get up early.', 'prepBase'],
      ['It is worth to visit the old town.', 'ingVerbTo'],
    ];
    for (const [s, kind] of cases) expect(patternSlip(s)?.kind, s).toBe(kind);
  });

  it('lets right patterns and the same words in other frames pass', () => {
    for (const s of [
      'I enjoy cooking for my friends.', 'I want to learn Spanish.', 'I’d like cooking lessons for my birthday.', 'She made it to the final.',
      'He was made to wait for an hour.', 'She suggested to me that we should leave.', 'I want something to eat.', 'I want you to come.',
      'They let us leave early.', 'She made me practise three times.', 'I’m looking forward to seeing you.', 'I look forward to the weekend.',
      'Before lunch, I called Tom.', 'After work, we went home.', 'Thank you for your help.', 'I’m interested in music.',
      'I hope to see you soon.', 'We decided not to go.', 'I can tell you have been busy.', 'I expect you know the answer.',
      'Would you mind closing the window?', 'I stopped to buy a coffee.', 'Remember to lock the door.', 'I remember locking the door.',
      'I practise every day to get better.', 'He kept on buying biscuits.', 'I want a new job.', 'She is planning a wedding.',
      'I’d like a morning off.', 'I asked my boss for a day off.', 'I told the team you were ill.', 'I asked Tom if he knew.', 'She told us she was busy.', 'Let’s go.', 'Let me know.', 'Help me carry it.', 'I want to stop eating sugar.',
      'He was interested in it.', 'I’m good at cooking.', 'I got round to fixing my bike.', 'We are saving up for a trip.',
      'I’ve made up my mind to learn Spanish.', 'I made up my mind to stop eating sugar.', 'I want interesting projects next year.', 'I’d like sparkling water, please.',
      'I want exciting work and a good team.', 'I hope learning Spanish will help me at work.', 'I agree cooking at home is cheaper.', 'We’ve decided camping is too cold in February.',
      'The hotel offers hiking and cycling.', 'She manages engineering at our company.', 'I can tell you know a lot about it.', 'I can tell you think it’s a good idea.',
      'We talked about share prices.', 'How about a walk?', 'I’m used to it.',
    ]) expect(patternSlip(s), s).toBeNull();
  });

  it('quotes the phrase as the learner wrote it', () => {
    const r = checkReply('I enjoy to cook.', [], 'pattern');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.pattern?.phrase).toBe('enjoy to cook');
  });

  it('names the slip in a gap, not a typo', () => {
    const m = gapMiss('to organise', 'organising', [], 'Tom enjoys', 'the football.');
    expect(m.kind).toBe('slip');
    if (m.kind === 'slip') expect(m.slip.family).toBe('pattern');
  });
});

describe('gap and dictation checks for verb patterns', () => {
  it('treats a lost to or a wrong form as wrong, not as a typo', () => {
    expect(checkGap('stop', 'to stop')).toBe('wrong');
    expect(checkGap('to organise', 'organising')).toBe('wrong');
    expect(checkGap('organising', 'organising')).toBe('ok');
  });

  it('grades the dictation sentences with contractions', () => {
    expect(gradeDictation('She\'s looking forward to seeing her family.', 'She is looking forward to seeing her family.').passed).toBe(true);
    expect(gradeDictation('She\'s looking forward to seeing her family.', 'She is looking forward to see her family.').passed).toBe(false);
    expect(gradeDictation('I want to stop eating so much sugar.', 'I want stop eating so much sugar.').passed).toBe(false);
  });
});

describe('the end-of-year dialogue', () => {
  const line = (clip: string) => DIALOGUE_M8.find((l) => l.clip === clip)!.units!;

  it('accepts the model line of every reply with its own units', () => {
    for (const l of DIALOGUE_M8) if (l.units) expect(checkReply(l.text, l.units, 'pattern').ok, l.text).toBe(true);
  });

  it('accepts natural replies and refuses the slips', () => {
    expect(checkReply('I loved working on the catalogue with the designers.', line('dlg-m8-02'), 'pattern').ok).toBe(true);
    expect(checkReply('I enjoyed to work on the catalogue.', line('dlg-m8-02'), 'pattern').ok).toBe(false);
    expect(checkReply('I want to stop doing the invoices by hand.', line('dlg-m8-04'), 'pattern').ok).toBe(true);
    expect(checkReply('I would like to learn about design, and I’m interested in taking a course.', line('dlg-m8-06'), 'pattern').ok).toBe(true);
    expect(checkReply('I want learning about design, I think about take a course.', line('dlg-m8-06'), 'pattern').ok).toBe(false);
    expect(checkReply('No problem, I look forward to working on it.', line('dlg-m8-08'), 'pattern').ok).toBe(true);
    expect(checkReply('No problem, I look forward to work on it.', line('dlg-m8-08'), 'pattern').ok).toBe(false);
    expect(checkReply('I remember sending them on Monday.', line('dlg-m8-10'), 'pattern').ok).toBe(true);
    expect(checkReply('Can you let me go home early on the 23rd?', line('dlg-m8-12'), 'pattern').ok).toBe(true);
    expect(checkReply('Can you let me to leave early on Friday?', line('dlg-m8-12'), 'pattern').ok).toBe(false);
  });

  it('keeps the units apart', () => {
    expect(` ${replyText('I’d like to stop checking')} `).toMatch(STOP_ING);
    expect(' i enjoy the morning ').not.toMatch(LIKE_ING);
    expect(' i want to work ').not.toMatch(TO_PLAN);
    expect(' i want to learn ').toMatch(TO_PLAN);
    expect(` ${replyText('I’d really like to learn more about design')} `).toMatch(TO_PLAN);
    expect(' i would also like to take a course ').toMatch(TO_PLAN);
    expect(` ${replyText('What I’ve enjoyed most is working with the designers')} `).toMatch(LIKE_ING);
    expect(' i work in marketing ').not.toMatch(PREP_ING);
    expect(' i am really into hiking ').toMatch(PREP_ING);
    expect(' thinking about taking ').toMatch(PREP_ING);
    expect(' i remember sending ').toMatch(REMEMBER_ING);
    expect(' let me leave ').toMatch(LET_BARE);
    expect(' let me to leave ').not.toMatch(LET_BARE);
  });
});

describe('free writing: likes and plans', () => {
  const good = 'Hi, I’m Alex. I work in a small shop, and in my free time I enjoy cooking for my friends and walking in the park with my dog. I can’t stand waiting in queues, so I avoid going to the supermarket on Saturdays. I’m interested in learning Spanish, because my sister lives in Madrid. Next year I want to start a course, and I hope to visit her in the summer. I’m looking forward to meeting you!';

  it('checks the length, a like with -ing, a plan with to and a preposition with -ing, and flags the slips', () => {
    const c = checkWrite(WRITE_LIKES, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    const slip = checkWrite(WRITE_LIKES, good.replace('I enjoy cooking', 'I enjoy to cook'));
    expect(slip.passed).toBe(false);
    expect(slip.slip).toBeTruthy();
    expect(checkWrite(WRITE_LIKES, good.replace('I want to start a course, and I hope to visit her in the summer', 'I will start a course, and I will visit her in the summer')).missing.length).toBeGreaterThan(0);
  });

  it('accepts a short answer in the module check and refuses one without stop + -ing', () => {
    const ok = 'These days I really enjoy cooking for my friends at the weekend. Next year I want to stop eating sweets at work, because I feel tired after them. I would also like to try climbing, because my friends go every week and it looks fun.';
    expect(checkWrite(WRITE_CHECK_M8, ok).passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M8, ok.replace('I want to stop eating sweets', 'I will eat fewer sweets')).passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M8, ok.replace('I want to stop eating sweets', 'I want to stop to eat sweets')).passed).toBe(false);
    // One sentence with want to stop does not count as the new plan too.
    expect(checkWrite(WRITE_CHECK_M8, ok.replace('I would also like to try climbing, because my friends go every week and it looks fun.', 'My friends go climbing every week, and it looks really fun to me.')).passed).toBe(false);
  });
});

describe('the aim model', () => {
  const sets = ['basic', 'both', 'object', 'prep'] as const;
  const params = (x: AimPattern): Record<string, string> => x.set === 'both'
    ? { set: 'both', verbBoth: x.verb, meaning: x.form }
    : x.set === 'object' ? { set: 'object', verbObject: x.id } : x.set === 'prep' ? { set: 'prep', verbPrep: x.id } : { set: 'basic', verbBasic: x.id };

  it('ends every run with a sentence free of the slips it teaches', () => {
    for (const x of AIM) {
      const frames = runAim(params(x), new Set());
      expect(frames.at(-1)!.state.text, x.id).toBe(aimSentence(x));
      expect(patternSlip(aimSentence(x)), aimSentence(x)).toBeNull();
      expect(frames.at(-1)!.state.id, x.id).toBe(x.id);
    }
  });

  it('stops on the mistake with a sentence the slip detector catches, where the form is a grammar slip', () => {
    for (const x of AIM) {
      const last = runAim(params(x), new Set(['swap'])).at(-1)!;
      expect(last.stop, x.id).toBeTruthy();
      expect(last.stop!.tool).toBe(x.wrong);
      if (x.set !== 'both') expect(patternSlip(x.wrong), x.wrong).not.toBeNull();
    }
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const x of AIM) for (const br of [[], ['swap']]) {
      const p = params(x);
      const size = aimScene.size(narrow);
      for (const f of runAim(p, new Set(br))) for (const o of aimScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, `${o.key} ${x.id}`).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${x.id} narrow=${narrow}`).toBeLessThanOrEqual(size.w);
        if (o.y !== undefined) expect(o.y + (o.h ?? 0), `${o.key} ${x.id} narrow=${narrow}`).toBeLessThanOrEqual(size.h);
      }
    }
  });

  it('gives every step a caption in both languages and the English one without Cyrillic', () => {
    for (const set of sets) for (const x of AIM.filter((a) => a.set === set)) for (const br of [[], ['swap']]) for (const f of runAim(params(x), new Set(br))) {
      expect(f.caption.ru.length).toBeGreaterThan(20);
      expect(f.caption.en, `${x.id} ${f.id}`).not.toMatch(/[А-Яа-яЁё]/);
    }
  });
});

describe('module 8', () => {
  it('has ten lessons, a writing task, two role-plays and a check with twelve questions, two listening questions and a free answer', () => {
    expect(LESSONS_M8).toHaveLength(10);
    expect(LESSONS_M8.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(LESSONS_M8.find((l) => l.id === 'en-b1.talk-m8')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(MODULE8_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    expect(MODULE8_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(12);
    const listen = MODULE8_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(x.listen.plays).toBe(2);
    expect(new Set(MODULE8_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE8_EXAM.tasks.length);
    expect(isQuizCheck(MODULE8_EXAM)).toBe(true);
    const free = MODULE8_EXAM.tasks.find((x) => x.id === 'free')!;
    expect(free.required).toBe(true);
    expect(free.weight).toBe(4);
    expect(minReplies(REVIEW_SCENARIO)).toBe(3);
    expect(minReplies(WEEKEND_SCENARIO)).toBe(3);
  });

  it('is part of the course and registered with its explainer', () => {
    expect(registry.lessons.get('en-b1.stop-remember')).toBeTruthy();
    expect(registry.exams.get('en-b1.m8.check')).toBeTruthy();
    expect(registry.explainers.get('en-b1.x.aim')).toBeTruthy();
  });

  it('has a Russian explanation for every choice question, with one line per wrong option and one for the question', () => {
    const items: QuizItem[] = [
      ...LESSONS_M8.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))),
      ...MODULE8_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : [])),
    ];
    expect(items.length).toBeGreaterThan(30);
    for (const it of items) {
      if (it.kind !== 'mcq') continue;
      const key = it.id.replace('en-b1.', '');
      expect(QUIZ_RU_M8[key], key).toBeTruthy();
      expect(QUIZ_RU_M8[key]).toHaveLength(it.options.length);
    }
    expect(Object.keys(QUIZ_RU_M8).length).toBe(items.length);
  });

  it('refers only to clips that exist, with a translation of the story', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    const used = new Set<string>();
    const visit = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && (key === 'clip' || key === 'audio')) used.add(v);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, Array.isArray(v) ? key : k);
    };
    visit([...LESSONS_M8, MODULE8_EXAM]);
    expect(used.size).toBeGreaterThan(40);
    for (const id of used) expect(ids.has(id), id).toBe(true);
    const story = AUDIO.clips.find((c) => c.id === 'story-plans')!;
    expect(STORY_RU['story-plans'].split('\n\n')).toHaveLength(story.lines.length);
  });

  it('has a glossary entry for every word of its recordings', () => {
    const g = JSON.parse(readFileSync(join(process.cwd(), 'public/media/en-b1/gloss.json'), 'utf8')) as Glossary;
    const missing = new Set<string>();
    for (const clip of AUDIO.clips.filter((c) => /m8|story-plans|gaps-plans/.test(c.id))) for (const l of clip.lines) for (const w of l.text.match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) ?? []) {
      if (!lookup(g, w)) missing.add(glossKey(w));
    }
    expect([...missing]).toEqual([]);
    expect(existsSync(join(process.cwd(), 'public/media/en-b1/audio/story-plans.opus'))).toBe(true);
  });

  it('keeps the English interface free of Russian in the lesson texts and the check', () => {
    setLang('en');
    for (const l of LESSONS_M8) for (const s of l.sections) if (s.kind === 'text') expect(t(s.body), `${l.id}/${s.id}`).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MODULE8_EXAM.intro)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(REVIEW_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(WEEKEND_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
  });
});

describe('module 8 review fixes of the interactives round', () => {
  it('names a to/-ing swap of the right verb as another form, not another word', () => {
    expect(gapMiss('buying', 'to buy').kind).toBe('form');
    expect(gapMiss('to meet you', 'meeting you').kind).toBe('form');
    expect(gapMiss('keep on', 'kept on').kind).toBe('form');
    expect(gapMiss('to sell', 'to buy').kind).toBe('other');
  });
  it('reads movink and movin for moving as a misheard ending and seeing for see as another form', () => {
    const kinds = (ref: string, typed: string) => gradeDictation(ref, typed).ops.filter((o) => o.kind !== 'ok').map((o) => o.kind);
    expect(kinds('I am moving.', 'I am movink.')).toContain('form');
    expect(kinds('I am moving.', 'I am movin.')).toContain('form');
    expect(sameLemma('see', 'seeing')).toBe(true);
  });
  it('accepts each model line of the year review as on topic, and gives every phrasal sentence one gap', () => {
    for (const l of DIALOGUE_M8) if (l.keys?.length) expect(onTopic(l.text, l.keys), l.clip).toBe(true);
    for (const x of PHRASAL_SENTENCES_M8) expect(x.text.split('___').length - 1, x.text).toBe(1);
  });
  it('takes a plan with to in the weekend role play as on topic', () => {
    expect(onScenarioTopic('I want to go to Lisbon.', WEEKEND_SCENARIO.topic!)).toBe(true);
  });
});

