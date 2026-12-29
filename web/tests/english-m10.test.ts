// @vitest-environment jsdom
// Module 10 of English B1, "Discussion": the slips of discussion language, the
// dialogue and its meaning units, the writing tasks, the tone model, the
// check with its B1 review and the audio and glossary it needs.

import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO, WORDS } from '../src/blocks/en-b1/data';
import { AGREE, DIALOGUE_M10, DISAGREE, DOG_SCENARIO, WORDS_M10, EXAMPLE, INTERRUPT, MEETING_SCENARIO, OPINION, PARTICLES_M10, PHRASAL_SENTENCES_M10, PHRASAL_WORDS_M10, REASON, SOFT_OPEN, SUGGEST, SUMUP, WRITE_CHECK_M10, WRITE_OPINION, WRITE_RELAY } from '../src/blocks/en-b1/data-m10';
import { LESSONS_M10, MODULE10_EXAM } from '../src/blocks/en-b1/lessons-m10';
import { SCALE, SOFTEN, TURNS, runTone, toneScene } from '../src/blocks/en-b1/tone';
import { QUIZ_RU_M10 } from '../src/blocks/en-b1/quiz-ru';
import { STORY_RU } from '../src/blocks/en-b1/stories-ru';
import { onTopic, unitsLine } from '../src/engine/lang/dialogue';
import { buildLexCards, dueLexCards, dueLexCardsOf, LEX_ADD, synonyms } from '../src/engine/lang/lexicon';
import type { StoreEvent } from '../src/core/types';
import { onScenarioTopic, minReplies, scriptedAnswer } from '../src/engine/trainers/scenario';
import { checkGap, checkReply, fullForms, gapMiss, gradeDictation, repeatedBefore, replyText } from '../src/engine/lang/grade';
import { parseGaps, type Gap } from '../src/engine/lang/gaps';
import { opinionSlip, opinionSlips } from '../src/engine/lang/opinion';
import { checkWrite } from '../src/engine/lang/write';
import { glossKey, lookup, type Glossary } from '../src/engine/lang/gloss';
import { registry } from '../src/core/registry';
import type { QuizItem } from '../src/core/types';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

const has = (re: RegExp, s: string) => re.test(` ${replyText(s)} `);

describe('slips of discussion language', () => {
  it('catches be + agree, how do you think, an opinion said twice, according to me, depend of, discuss about, agree to a person and explain me', () => {
    const cases: [string, string][] = [
      ['I am agree with you.', 'beAgree'],
      ['I’m not agree.', 'beAgree'],
      ['Are you agree?', 'beAgree'],
      ['We are absolutely agree with Tom.', 'beAgree'],
      ['I am disagree with this plan.', 'beAgree'],
      ['How do you think?', 'howThink'],
      ['How do you think about the new timetable?', 'howThink'],
      ['How do you think, Omar?', 'howThink'],
      ['In my opinion, I think it is a good idea.', 'opinionTwice'],
      ['In my view I believe we should wait.', 'opinionTwice'],
      ['According to me, it’s too expensive.', 'accordingToMe'],
      ['To my opinion, the plan is fine.', 'accordingToMe'],
      ['For my opinion, we need more time.', 'accordingToMe'],
      ['It depends of the weather.', 'dependOf'],
      ['It depends from the price.', 'dependOf'],
      ['Let’s discuss about it tomorrow.', 'discussAbout'],
      ['We discussed about the budget.', 'discussAbout'],
      ['I agree to you.', 'agreeToPerson'],
      ['I completely agree to Tom.', 'agreeToPerson'],
      ['Can you explain me why?', 'explainMe'],
      ['Please explain us the plan.', 'explainMe'],
      ['Sorry for interrupt, can I add something?', 'sorryFor'],
      ['Sorry for interrupt.', 'sorryFor'],
      ['It might be a bit of expensive.', 'bitOf'],
      ['The report is a little of long, but we can do it.', 'bitOf'],
      ['I agree to her, but not to Tom.', 'agreeToPerson'],
      ['How do you think of the new timetable?', 'howThink'],
      ['It depends, of course, of the price.', 'dependOf'],
      ['We discussed about the new rules.', 'discussAbout'],
      ['On my mind, it is too expensive.', 'accordingToMe'],
    ];
    for (const [s, kind] of cases) expect(opinionSlip(s)?.kind, s).toBe(kind);
  });

  it('lets right forms and the same words in other frames pass', () => {
    for (const s of [
      'I agree with you.', 'I don’t agree.', 'Do you agree?', 'I’m afraid I don’t agree.', 'I couldn’t agree more.',
      'What do you think?', 'How do you think we should start?', 'How do you feel about it?', 'How did you know?',
      'In my opinion, it’s a good idea.', 'I think it’s a good idea.', 'Personally, I think it will work.',
      'She listened to my opinion.', 'It’s been on my mind all week.', 'The owners agreed to the trial.', 'We agreed to meet on Monday.',
      'I agreed to help him.', 'They agreed to my plan.', 'It depends on the weather.', 'We are independent of the head office.',
      'Let’s discuss the plan.', 'We had a discussion about money.', 'Could you explain it to me?', 'Explain to us how it works.',
      'He explained the menu to me.', 'I am agreeable to that.', 'According to Tom, the office will close.',
      'I agree that the website needs to be better.', 'So do I.', 'Neither do I.',
    ]) expect(opinionSlip(s), s).toBeNull();
  });

  it('passes the right English the review round of 29.12.2026 found flagged', () => {
    for (const s of [
      // To my mind is a normal British opener (Cambridge: in my opinion).
      'To my mind, a trial is fair.', 'But to my mind, it’s too early.', 'To my mind, it’s a fair compromise.',
      // Agree to + a plan or a request, also after a name with ’s or her, and agree to + someone + -ing.
      'I agree to Tom’s plan.', 'We agreed to Hannah’s plan.', 'The owners agreed to Emma’s idea of a trial.', 'I agree to Priya’s suggestion.',
      'Mrs Okafor agreed to Priya’s request.', 'I agreed to her request.', 'The boss agreed to her suggestion.',
      'We sent them our ideas and they agreed to them.', 'The boss agreed to us leaving early.', 'Marta agreed to me working from home on Fridays.',
      'We need the manager to agree to us working from home.',
      // How … think of that asks how someone came up with an idea.
      'How did you think of that?', 'How do you think of such good ideas?',
      // Of course between depends and on; about meaning "roughly" before a number; explain + someone + -ing.
      'The price depends, of course, on the size.', 'We discussed about ten different options.', 'We need to discuss about twenty changes before Friday.',
      'That would explain us being late.',
      // A bit of before a noun, sorry for + -ing.
      'It was a bit of a problem.', 'We need a bit of time.', 'It takes a bit of careful planning.', 'Sorry for interrupting.',
    ]) expect(opinionSlip(s), s).toBeNull();
  });

  it('quotes the phrase as the learner wrote it and skips quoted words', () => {
    const r = checkReply('I am agree with you.', [], 'opinion');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.opinion?.phrase).toBe('I am agree');
    expect(opinionSlip('Tom wrote “I am agree”, but that is wrong.')).toBeNull();
  });

  it('names the slip in a gap, not a typo', () => {
    const m = gapMiss('am agree', 'agree', [], 'I', 'with you.');
    expect(m.kind).toBe('slip');
    if (m.kind === 'slip') expect(m.slip.family).toBe('opinion');
  });
});

describe('dictation of discussion phrases', () => {
  it('grades the sentences with contractions and refuses a lost word', () => {
    expect(gradeDictation('I don\'t think it\'s a good idea.', 'I do not think it is a good idea.').passed).toBe(true);
    expect(gradeDictation('Sorry to interrupt, but can I just add something?', 'Sorry interrupt, but can I just add something?').passed).toBe(false);
  });
});

describe('the catalogue dialogue', () => {
  const line = (clip: string) => DIALOGUE_M10.find((l) => l.clip === clip)!.units!;

  it('accepts the model line of every reply with its own units and as on topic', () => {
    for (const l of DIALOGUE_M10) if (l.units) expect(checkReply(l.text, l.units, 'opinion').ok, l.text).toBe(true);
    for (const l of DIALOGUE_M10) if (l.keys?.length) expect(onTopic(l.text, l.keys), l.clip).toBe(true);
  });

  it('accepts natural replies and refuses the slips', () => {
    expect(checkReply('That’s a good point, but I’m not sure it’s a good idea.', line('dlg-m10-02'), 'opinion').ok).toBe(true);
    expect(checkReply('I am not agree, it is a bad idea.', line('dlg-m10-02'), 'opinion').ok).toBe(false);
    expect(checkReply('Since many shops order on paper. For instance, the lamp shop in town.', line('dlg-m10-04'), 'opinion').ok).toBe(true);
    expect(checkReply('Many shops order on paper.', line('dlg-m10-04'), 'opinion').ok).toBe(false);
    expect(checkReply('Excuse me, can I just say something?', line('dlg-m10-06'), 'opinion').ok).toBe(true);
    expect(checkReply('Couldn’t we print fewer copies?', line('dlg-m10-08'), 'opinion').ok).toBe(true);
    expect(checkReply('You’re right, the website needs to be better.', line('dlg-m10-10'), 'opinion').ok).toBe(true);
    expect(checkReply('I am agree that the website is bad.', line('dlg-m10-10'), 'opinion').ok).toBe(false);
    expect(checkReply('In short, we print fewer copies and improve the website.', line('dlg-m10-12'), 'opinion').ok).toBe(true);
  });

  it('wants a real disagreement in line 2, a real suggestion in line 8 and real agreement in line 10', () => {
    // A soft opener alone prepares a disagreement but does not say it.
    for (const s of ['I see what you mean.', 'I’m afraid.', 'Up to a point.', 'I understand that.']) expect(checkReply(s, line('dlg-m10-02'), 'opinion').ok, s).toBe(false);
    for (const s of ['I see what you mean, but I don’t think it’s a good idea.', 'I see your point, but I’m afraid I don’t agree.', 'That’s a good point, but I think it’s a bad idea.']) expect(checkReply(s, line('dlg-m10-02'), 'opinion').ok, s).toBe(true);
    expect(checkReply('It might be expensive.', line('dlg-m10-08'), 'opinion').ok).toBe(false);
    for (const s of ['Shouldn’t we print fewer copies?', 'Isn’t it better to print fewer copies?']) expect(checkReply(s, line('dlg-m10-08'), 'opinion').ok, s).toBe(true);
    expect(checkReply('Absolutely not.', line('dlg-m10-10'), 'opinion').ok).toBe(false);
    expect(checkReply('Sorry for interrupt, can I add something?', line('dlg-m10-06'), 'opinion').ok).toBe(false);
  });

  it('keeps the units apart', () => {
    expect(has(OPINION, 'In my opinion, it works')).toBe(true);
    expect(has(OPINION, 'It works')).toBe(false);
    expect(has(REASON, 'because it is cheap')).toBe(true);
    expect(has(EXAMPLE, 'for instance, the shop')).toBe(true);
    expect(has(EXAMPLE, 'I like the shop')).toBe(false);
    expect(has(AGREE, 'I agree with you')).toBe(true);
    expect(has(AGREE, 'I don’t agree')).toBe(false);
    expect(has(DISAGREE, 'I don’t agree')).toBe(true);
    expect(has(SOFT_OPEN, 'I see what you mean, but no')).toBe(true);
    expect(has(SUGGEST, 'Wouldn’t it be better to wait?')).toBe(true);
    expect(has(INTERRUPT, 'Sorry to interrupt, but')).toBe(true);
    expect(has(INTERRUPT, 'Sorry, I am late')).toBe(false);
    expect(has(SUMUP, 'So, to sum up, we wait')).toBe(true);
    expect(has(SUMUP, 'So we wait')).toBe(false);
  });
});

describe('the gaps of the build tasks', () => {
  /** Every gap of the module with the words before and after it, as the gaps widget reads them. */
  const gaps: { gap: Gap; before: string; after: string }[] = [];
  for (const l of LESSONS_M10) for (const s of l.sections) if (s.kind === 'widget' && s.widget === 'lang.gaps') {
    const text = (s.props as { text: string | { en: string } }).text;
    for (const block of (typeof text === 'string' ? text : text.en).split(/\n\s*\n/)) {
      const parts = parseGaps(block);
      parts.forEach((x, i) => {
        if (typeof x === 'string') return;
        const prev = parts[i - 1], next = parts[i + 1];
        gaps.push({ gap: x, before: typeof prev === 'string' ? prev.split(/[.!?»”]\s+/).pop()!.split(/\s+/).slice(-4).join(' ') : '', after: typeof next === 'string' ? next.split(/(?<=[.!?])\s/)[0].trim().split(/\s+/).slice(0, 4).join(' ') : '' });
      });
    }
  }
  const find = (answer: string) => gaps.find((g) => g.gap.answer === answer)!;

  it('accepts the natural answers a learner writes', () => {
    const cases: [string, string][] = [
      ['sure it will work', 'sure it’s going to work'], ['sure it will work', 'sure the plan will work'],
      ['think it will work', 'think it’s going to work'], ['think it’s a good idea', 'think it would be a good idea'],
      ['because of the traffic', 'because of the traffic jam'], ['agree with you', 'agree'], ['agree with you', 'totally agree'],
      ['I don’t agree', 'I can’t agree with you'], ['be a bit expensive', 'be a bit too high'],
      ['an agreement', 'a compromise'], ['impolite to interrupt like this', 'impolite to interrupt'],
    ];
    for (const [answer, typed] of cases) {
      const g = find(answer);
      expect(g, answer).toBeTruthy();
      expect(checkGap(typed, g.gap.answer, g.gap.variants), `${answer}: ${typed}`).toBe('ok');
    }
  });

  it('names a bit of before an adjective as the slip, not a typo', () => {
    for (const [answer, typed] of [['be a bit expensive', 'be a bit of expensive'], ['be a bit expensive', 'be a little of expensive'], ['bit', 'bit of']] as const) {
      const g = find(answer);
      expect(checkGap(typed, g.gap.answer, g.gap.variants), typed).toBe('wrong');
      const m = gapMiss(typed, g.gap.answer, g.gap.variants, g.before, g.after);
      expect(m.kind, typed).toBe('slip');
      if (m.kind === 'slip') expect(m.slip.kind).toBe('bitOf');
    }
  });
});

describe('free writing: my opinion', () => {
  const good = 'In my opinion, working from home two days a week is a really good idea for our team. The main reason is that I spend almost two hours on the bus every day. For example, last month I was late four times because of the traffic. Of course, some people think new colleagues need the office, and I can see why: they learn a lot from others. However, the company could try it for three months and then decide. So, to sum up, I think a trial would be fair for everyone.';

  it('checks the length and the five parts, and flags the slips', () => {
    const c = checkWrite(WRITE_OPINION, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    const slip = checkWrite(WRITE_OPINION, good.replace('In my opinion, working', 'According to me, working'));
    expect(slip.passed).toBe(false);
    expect(slip.slip).toBeTruthy();
    expect(checkWrite(WRITE_OPINION, good.replace('For example, last month', 'Last month')).missing.length).toBeGreaterThan(0);
  });

  it('accepts a short answer in the module check and refuses one without a reason and an example', () => {
    const ok = 'I see what you mean, but I don’t think we need a shed. Most of us use our bikes every day, because the shops are far. For example, I ride to work at seven, and the yard is dark then. Maybe we could put a few hooks in the hallway instead?';
    expect(checkWrite(WRITE_CHECK_M10, ok).passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M10, ok.replace('For example, I ride', 'I ride')).passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M10, ok.replace('I don’t think we need', 'I am not agree, we do not need')).passed).toBe(false);
    // To my mind and agree to + a plan are right English and pass.
    expect(checkWrite(WRITE_CHECK_M10, ok.replace('I see what you mean, but I don’t think we need a shed.', 'That’s a good point, but to my mind we don’t need a shed.')).passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M10, `${ok} I could agree to your plan in spring.`.replace('Maybe we could put a few hooks in the hallway instead?', '')).passed).toBe(true);
  });

  it('does not take a text that calls the neighbour wrong as accepting their point', () => {
    const rude = 'You are wrong. I think bikes are fine in the hallway, because we use them every day. For example, I ride to work at seven. However, the shed is also okay sometimes, and of course it is your choice, though I don’t like it.';
    const c = checkWrite(WRITE_CHECK_M10, rude);
    expect(c.passed).toBe(false);
    expect(c.missing.map((u) => (typeof u.label === 'string' ? u.label : u.label.en)).join(' ')).toMatch(/accepting/);
    expect(checkWrite(WRITE_CHECK_M10, rude.replace('You are wrong.', 'I see your point.')).missing).toEqual([]);
  });
});

describe('passing on a discussion', () => {
  const good = 'Hi Dan, here is what happened at the meeting. Nina wanted a boat trip again, because everyone loved it last year. Leo was against it, because it is too expensive. Ana partly agreed with him and suggested a picnic in the park, since people can bring their children. Kofi wasn’t sure about a picnic, because it might rain, but he is happy with a shelter. In the end we decided to have a picnic on 20 June. Kofi books the shelter, and Nina sends the invitations.';

  it('takes a summary with who thought what, the reasons and the decision', () => {
    const c = checkWrite(WRITE_RELAY, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
  });

  it('refuses a summary without the decision or without anyone’s view, and flags the slips', () => {
    expect(checkWrite(WRITE_RELAY, good.replace('In the end we decided to have a picnic on 20 June.', 'There will be a picnic on 20 June.')).missing.length).toBe(1);
    expect(checkWrite(WRITE_RELAY, good.replace('Hi Dan, here is what happened at the meeting.', 'Hi Dan, we discussed about the summer party.')).passed).toBe(false);
  });

  it('gives the notes in Russian in the Russian interface and in English in the English one', () => {
    expect(WRITE_RELAY.brief.ru).toMatch(/Нина/);
    expect(WRITE_RELAY.brief.en).not.toMatch(/[А-Яа-яЁё]/);
    expect(LESSONS_M10.find((l) => l.id === 'en-b1.writing-m10')!.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write' && (s.props as { task: { id: string } }).task.id === WRITE_RELAY.id)).toBe(true);
  });
});

describe('the tone model', () => {
  const runs: Record<string, string>[] = [
    ...SCALE.map((x) => ({ set: 'scale', reply: x.id })),
    ...SOFTEN.map((x) => ({ set: 'soften', situation: x.id })),
    ...TURNS.map((x) => ({ set: 'turns', moment: x.id })),
  ];
  const breakOf = (p: Record<string, string>) => (p.set === 'scale' ? 'slip' : p.set === 'soften' ? 'overdo' : 'barge');

  it('ends every run with a right sentence free of the slips it teaches, and every break with a stop', () => {
    for (const p of runs) {
      const last = runTone(p, new Set()).at(-1)!;
      expect(last.state.stage, JSON.stringify(p)).toBe('done');
      expect(opinionSlip(last.state.text), last.state.text).toBeNull();
      const broken = runTone(p, new Set([breakOf(p)])).at(-1)!;
      expect(broken.stop, JSON.stringify(p)).toBeTruthy();
    }
    // The be + agree and agree to slips of the scale are caught by the detector.
    for (const x of SCALE.filter((s) => /am .*agree|agree to/.test(s.wrong))) expect(opinionSlip(x.wrong), x.wrong).not.toBeNull();
  });

  it('asks a prediction on every run, with the right option not always in the same place', () => {
    const places = new Set<number>();
    for (const p of runs) {
      const frames = runTone(p, new Set());
      const ask = toneScene.asks!.find((a) => frames.some((f) => a.trigger({ kind: 'frame', id: f.id }, p, new Set())));
      expect(ask, JSON.stringify(p)).toBeTruthy();
      places.add(ask!.options.findIndex((o) => o.id === ask!.resolve([], p)));
    }
    expect(places.size).toBeGreaterThan(2);
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const p of runs) for (const br of [[], [breakOf(p)]]) {
      const size = toneScene.size(narrow);
      for (const f of runTone(p, new Set(br))) for (const o of toneScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, `${o.key} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${JSON.stringify(p)} narrow=${narrow}`).toBeLessThanOrEqual(size.w);
        if (o.y !== undefined) expect(o.y + (o.h ?? 0), `${o.key} ${JSON.stringify(p)} narrow=${narrow}`).toBeLessThanOrEqual(size.h);
      }
    }
  });

  it('gives every step a caption in both languages and the English one without Cyrillic', () => {
    for (const p of runs) for (const br of [[], [breakOf(p)]]) for (const f of runTone(p, new Set(br))) {
      expect(f.caption.ru.length).toBeGreaterThan(20);
      expect(f.caption.en, `${JSON.stringify(p)} ${f.id}`).not.toMatch(/[А-Яа-яЁё]/);
    }
  });
});

describe('module 10', () => {
  it('has eleven lessons, two writing tasks, two role-plays and a check with fifteen module questions, nine B1 review questions, two listening questions and a free answer', () => {
    expect(LESSONS_M10).toHaveLength(11);
    expect(LESSONS_M10.map((l) => l.id)).toContain('en-b1.words-m10');
    expect(LESSONS_M10.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(LESSONS_M10.find((l) => l.id === 'en-b1.talk-m10')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(MODULE10_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    const quizzes = MODULE10_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen);
    expect(quizzes.filter((x) => x.id.startsWith('x10'))).toHaveLength(15);
    expect(quizzes.filter((x) => x.id.startsWith('b1'))).toHaveLength(9);
    const listen = MODULE10_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(x.listen.plays).toBe(2);
    expect(new Set(MODULE10_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE10_EXAM.tasks.length);
    expect(isQuizCheck(MODULE10_EXAM)).toBe(true);
    expect(MODULE10_EXAM.tasks.reduce((n, x) => n + x.weight, 0)).toBe(30);
    // A module check with a review of B1, not the level exam.
    expect(MODULE10_EXAM.title.en).toBe('Check: Discussion, with a review of B1');
    expect(MODULE10_EXAM.intro.en).toMatch(/out of thirty/);
    expect(MODULE10_EXAM.intro.en).not.toMatch(/whole level/);
    const free = MODULE10_EXAM.tasks.find((x) => x.id === 'free')!;
    expect(free.required).toBe(true);
    expect(free.weight).toBe(4);
    expect(minReplies(MEETING_SCENARIO)).toBe(3);
    expect(minReplies(DOG_SCENARIO)).toBe(3);
  });

  it('is part of the course and registered with its explainer', () => {
    expect(registry.lessons.get('en-b1.agree')).toBeTruthy();
    expect(registry.exams.get('en-b1.m10.check')).toBeTruthy();
    expect(registry.explainers.get('en-b1.x.tone')).toBeTruthy();
  });

  it('has a Russian explanation for every choice question, with one line per wrong option and one for the question', () => {
    const items: QuizItem[] = [
      ...LESSONS_M10.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))),
      ...MODULE10_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : [])),
    ];
    expect(items.length).toBeGreaterThan(50);
    for (const it of items) {
      if (it.kind !== 'mcq') continue;
      const key = it.id.replace('en-b1.', '');
      expect(QUIZ_RU_M10[key], key).toBeTruthy();
      expect(QUIZ_RU_M10[key]).toHaveLength(it.options.length);
    }
    expect(Object.keys(QUIZ_RU_M10).length).toBe(items.length);
  });

  it('does not repeat a lesson sentence in the check', () => {
    const lessonPrompts = new Set(LESSONS_M10.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string').map((x) => x.prompt.en) : []))));
    for (const x of MODULE10_EXAM.tasks) if (x.kind === 'quiz') expect(lessonPrompts.has(x.item.prompt.en), x.item.prompt.en).toBe(false);
  });

  it('gives every phrasal sentence one gap', () => {
    for (const x of PHRASAL_SENTENCES_M10) expect(x.text.split('___').length - 1, x.text).toBe(1);
  });

  it('takes the model replies of the role-plays as on topic', () => {
    expect(onScenarioTopic('I don’t think we should stop the meeting.', MEETING_SCENARIO.topic!)).toBe(true);
    expect(onScenarioTopic('I’m not sure we have time for a dog.', DOG_SCENARIO.topic!)).toBe(true);
  });

  it('refers only to clips that exist, with a translation of the story', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    const used = new Set<string>();
    const visit = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && (key === 'clip' || key === 'audio')) used.add(v);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, Array.isArray(v) ? key : k);
    };
    visit([...LESSONS_M10, MODULE10_EXAM]);
    expect(used.size).toBeGreaterThan(40);
    for (const id of used) expect(ids.has(id), id).toBe(true);
    const story = AUDIO.clips.find((c) => c.id === 'story-fridays')!;
    expect(STORY_RU['story-fridays'].split('\n\n')).toHaveLength(story.lines.length);
  });

  it('has a glossary entry for every word of its recordings', () => {
    const g = JSON.parse(readFileSync(join(process.cwd(), 'public/media/en-b1/gloss.json'), 'utf8')) as Glossary;
    const missing = new Set<string>();
    const words = new Set(['word-opinion', 'word-agree', 'word-concentrate', 'word-advantage', 'word-drawback', 'word-interrupt', 'word-convinced', 'word-trial', 'word-heating', 'word-compromise', 'word-bring-up', 'word-put-forward', 'word-back-up', 'word-go-along-with', 'word-come-round-to', 'word-cut-in', 'word-hear-out', 'word-get-across']);
    for (const clip of AUDIO.clips.filter((c) => /m10|story-fridays|gaps-fridays/.test(c.id) || words.has(c.id))) for (const l of clip.lines) for (const w of l.text.match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) ?? []) {
      if (!lookup(g, w)) missing.add(glossKey(w));
    }
    expect([...missing]).toEqual([]);
    expect(existsSync(join(process.cwd(), 'public/media/en-b1/audio/story-fridays.opus'))).toBe(true);
  });

  it('keeps the English interface free of Russian in the lesson texts and the check', () => {
    setLang('en');
    for (const l of LESSONS_M10) for (const s of l.sections) if (s.kind === 'text') expect(t(s.body), `${l.id}/${s.id}`).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MODULE10_EXAM.intro)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MEETING_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(DOG_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(WRITE_OPINION.brief)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(WRITE_RELAY.brief)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(WRITE_CHECK_M10.brief)).not.toMatch(/[А-Яа-яЁё]/);
    // Quiz explanations in the English interface do not quote Russian or point to it.
    const items = [...LESSONS_M10.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))), ...MODULE10_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : []))];
    for (const it of items) if (it.kind === 'mcq') for (const s of [it.explain, ...it.options.flatMap((o) => (o.why ? [o.why] : []))]) expect(t(s), it.id).not.toMatch(/[А-Яа-яЁё]|Russian/);
  });

  it('teaches to before a vowel as /tu/ and keeps /tə/ for a consonant', () => {
    const all = JSON.stringify(LESSONS_M10);
    expect(all).not.toMatch(/to interrupt[^"]{0,20}\/tə\//);
    expect(all).toMatch(/Sorry to bother you\* \/tə\//);
  });

  it('keeps the right option of the politeness questions from being always the longest', () => {
    const items = [...LESSONS_M10.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))), ...MODULE10_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : []))];
    for (const id of ['ag.5', 'tr.1', 'sf.1', 'x10.4', 'x10.5']) {
      const it = items.find((x) => x.id === `en-b1.${id}`)!;
      if (it.kind !== 'mcq') continue;
      setLang('en');
      const right = t(it.options.find((o) => o.correct)!.text).length;
      const longestWrong = Math.max(...it.options.filter((o) => !o.correct).map((o) => t(o.text).length));
      expect(right / longestWrong, id).toBeLessThan(1.3);
    }
  });
});

// Findings of the interactives review of module 10 (report 04, 29.12.2026).
describe('the interactives review of module 10', () => {
  const allGaps = (): Gap[] => LESSONS_M10.flatMap((l) => l.sections.flatMap((s) => {
    if (s.kind !== 'widget' || s.widget !== 'lang.gaps') return [];
    const text = (s.props as { text: string | { en: string } }).text;
    return parseGaps(typeof text === 'string' ? text : text.en).filter((x): x is Gap => typeof x !== 'string');
  }));
  const gap = (answer: string) => allGaps().find((g) => g.answer === answer)!;

  it('catches how do you think with a comma, agree to you that and agree to the people of the discussion', () => {
    const cases: [string, string][] = [
      ['How do you think, is it a good idea?', 'howThink'],
      ['So how do you think, should we print it?', 'howThink'],
      ['I agree to you that they should come in more often.', 'agreeToPerson'],
      ['I agree to the owners that the website is not good.', 'agreeToPerson'],
      ['I agree to everyone here.', 'agreeToPerson'],
      ['I agree to her that the price is high.', 'agreeToPerson'],
      ['We agreed to my colleagues.', 'agreeToPerson'],
    ];
    for (const [text, kind] of cases) expect(opinionSlip(text)?.kind, text).toBe(kind);
    for (const text of ['How do you think we should start?', 'We agreed to the trial.', 'They agreed to the owners selling the shop.', 'I agreed to the plan that the boss put forward.', 'What do you think, is it a good idea?', 'How did you think of that?']) expect(opinionSlip(text), text).toBeNull();
  });

  it('names every slip of a sentence at once', () => {
    const text = 'Some people think that it depends of the job, and they want to discuss about it.';
    expect(opinionSlips(text).map((x) => x.kind)).toEqual(['dependOf', 'discussAbout']);
    const long = `${'In my opinion, working from home is good because it saves time, for example two hours a day. '.repeat(2)}${text} However, I see why some people like the office. So, to sum up, I think a mix is best.`;
    const c = checkWrite(WRITE_OPINION, long);
    expect(c.slips.length).toBeGreaterThanOrEqual(2);
  });

  it('accepts a full form for a short one in a gap, and not another word', () => {
    expect(checkGap('I do not agree', 'I don’t agree')).toBe('ok');
    expect(checkGap('it is going to work', 'it’s going to work')).toBe('ok');
    expect(checkGap('I am not sure', 'I’m not sure')).toBe('ok');
    expect(checkGap('I would', 'I’d')).not.toBe('ok');
    expect(fullForms("we won't, they can't, it's, i've")).toBe('we will not, they cannot, it is, i have');
    const g = gap('I don’t agree');
    expect(checkGap('I do not agree', g.answer, g.variants)).toBe('ok');
  });

  it('takes the natural answers the reviewer found refused', () => {
    const cases: [string, string][] = [
      ['because of the traffic', 'due to the traffic'], ['because of the traffic', 'due to the traffic jam'], ['because of the traffic', 'because the traffic was heavy'],
      ['be better to ask the client', 'be better to ask the client first'], ['to interrupt', 'for the interruption'],
    ];
    for (const [answer, typed] of cases) {
      const g = gap(answer);
      expect(g, answer).toBeTruthy();
      expect(checkGap(typed, g.answer, g.variants), `${answer}: ${typed}`).toBe('ok');
    }
    // The hint for depend is about its form, not about on, which is already in the text.
    expect(gap('depends').why).toMatch(/takes -s/);
  });

  it('keeps one right verb for each phrasal sentence and gives the two meanings of up different models', () => {
    const across = PHRASAL_SENTENCES_M10.find((x) => x.answers.includes('get it across'))!;
    expect(across.text).not.toMatch(/example/);
    expect(PHRASAL_SENTENCES_M10.find((x) => x.answers.includes('put forward'))!.answers).toContain('brought up');
    const up = PARTICLES_M10.filter((m) => m.particle === 'up');
    expect(new Set(up.map((m) => m.motion)).size).toBe(up.length);
  });

  it('shows the new words of a lesson even when older cards fill the session', () => {
    let n = 0;
    const ev = (t: string, item: string): StoreEvent => ({ id: `e${++n}`, t, kind: LEX_ADD, item, source: 'x' }) as unknown as StoreEvent;
    const events = [...WORDS.map((w) => ev('2026-12-01T10:00:00Z', w.id)), ...PHRASAL_WORDS_M10.map((w) => ev('2026-12-01T12:00:00Z', w.id))];
    const cards = buildLexCards(events);
    const ids = new Set(PHRASAL_WORDS_M10.map((w) => w.id));
    const now = new Date('2026-12-01T12:05:00Z');
    expect(dueLexCards(cards, now, 10).filter((c) => ids.has(c.item))).toHaveLength(0);
    expect(dueLexCardsOf(cards, ids, now, 10)).toHaveLength(PHRASAL_WORDS_M10.length);
  });

  it('takes digits for a number in the dictation', () => {
    expect(gradeDictation('So, to sum up, we’re going to try it for three months.', 'So, to sum up, we are going to try it for 3 months.').passed).toBe(true);
    expect(gradeDictation('We need two more chairs.', 'We need 3 more chairs.').passed).toBe(false);
  });

  it('puts no full stop after a question that ends the list of missing parts', () => {
    expect(unitsLine('В ответе пока нет: Can I just add something?.')).toBe('В ответе пока нет: Can I just add something?');
    expect(unitsLine('Not in your reply yet: a reason.')).toBe('Not in your reply yet: a reason.');
  });

  it('keeps the tone model consistent with its texts', () => {
    // The soften prediction comes before the third step, and the howto says so.
    for (const x of SOFTEN) {
      const p = { set: 'soften', situation: x.id };
      const frames = runTone(p, new Set());
      const at = frames.findIndex((f) => toneScene.asks!.some((a) => a.trigger({ kind: 'frame', id: f.id }, p, new Set())));
      expect(at, x.id).toBe(2);
    }
    const howto = LESSONS_M10.find((l) => l.id.endsWith('.softening'))!.sections.find((s) => s.id === 'tone') as unknown as { howto: { ru: string; en: string } };
    expect(howto.howto.ru).toMatch(/перед третьим шагом/);
    expect(howto.howto.en).toMatch(/before the third step/);
    // With the slip on, the first step already names the slip.
    for (const x of SCALE) expect(t(runTone({ set: 'scale', reply: x.id }, new Set(['slip']))[0].caption), x.id).toContain(x.wrong.replace(/[.!?]$/, ''));
    // The rude phrase of the caption is the phrase the model shows, the summary is about the future, and you listen.
    for (const x of TURNS) expect(x.rudeWhy.en.startsWith(x.rude.replace(/[.!?]$/, '')), x.id).toBe(true);
    expect(TURNS.find((x) => x.id === 'sumup')!.say).toMatch(/we’ll try it/);
    const p = { set: 'turns', moment: 'add' };
    const you = toneScene.objects!(runTone(p, new Set())[0], { narrow: false, p, animate: false }).find((o) => o.key === 'p-You')!;
    expect(you.sub).toBe('слушаете');
    // The line under a stopped run speaks of a common mistake, not of a break or a failure.
    const stopped = runTone({ set: 'scale', reply: SCALE[0].id }, new Set(['slip']));
    const done = toneScene.doneFor!(stopped, { set: 'scale' });
    expect(t(done!.text)).not.toMatch(/поломк|прогон/);
  });

  it('builds the check on sentences that are not in the lessons', () => {
    const prompts = MODULE10_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item.prompt.en] : []));
    expect(prompts.some((x) => /weather/.test(x))).toBe(false);
    expect(prompts.some((x) => /Sorry ___, but could I just say something/.test(x))).toBe(false);
  });
});

describe('the persona round of module 10', () => {
  it('understands natural on-topic replies in the dog role-play', () => {
    const lines = DOG_SCENARIO.script!;
    for (const [pos, reply] of [
      [-1, 'Because nobody is at home all day. For example, yesterday I came home at nine.'],
      [0, 'Oh, puppies! I see what you mean, but I’m not sure we are ready.'],
      [1, 'Maybe he says yes, I don’t know. We can ask him tomorrow.'],
    ] as const) {
      const r = scriptedAnswer(DOG_SCENARIO, pos, reply, false)!;
      expect(r.again, reply).toBe(false);
      expect(r.text).toBe(lines[pos + 1]);
    }
    // A reply about something else is still asked again.
    expect(scriptedAnswer(DOG_SCENARIO, -1, 'The football match was great.', false)!.again).toBe(true);
    expect(lines.at(-1)).toMatch(/landlord/);
    expect(MEETING_SCENARIO.script!.some((l) => /Can you give me an example\?/.test(l))).toBe(false);
  });

  it('does not take Maybe we… for a Wouldn’t-it suggestion and flags less with a plural', () => {
    const unit = DIALOGUE_M10.find((l) => l.clip === 'dlg-m10-08')!.units!;
    expect(checkReply('Maybe we print fewer copies, only for our best customers.', unit, 'opinion').ok).toBe(false);
    expect(checkReply('Couldn’t we print fewer copies, only for our best customers?', unit, 'opinion').ok).toBe(true);
    expect(opinionSlips('Wouldn’t it be better to print less copies?').map((x) => x.kind)).toContain('lessCount');
    expect(opinionSlips('We would spend less time and less money.').map((x) => x.kind)).not.toContain('lessCount');
  });

  it('catches According to my opinion', () => {
    expect(opinionSlip('According to my opinion, it is a good idea.')?.kind).toBe('accordingToMe');
    expect(opinionSlip('According to my mind, we should wait.')?.kind).toBe('accordingToMe');
    expect(opinionSlip('According to the report, sales went up.')).toBeNull();
  });

  it('takes the main reason is as a reason and asks for the reason and the example on two lines', () => {
    const ok = 'I see what you mean, but I don’t think we need a shed. The main reason is that the shops are far, so we use our bikes every day. For example, I ride to work at seven. Maybe we could put a few hooks in the hallway instead?';
    expect(checkWrite(WRITE_CHECK_M10, ok).passed).toBe(true);
    const noExample = checkWrite(WRITE_CHECK_M10, ok.replace('For example, I ride to work at seven.', 'I ride to work at seven.'));
    expect(noExample.missing.map((u) => (typeof u.label === 'string' ? u.label : u.label.en)).join(' | ')).toMatch(/^an example/);
  });

  it('counts wasn’t and I’m as one word each', async () => {
    const { words } = await import('../src/engine/quiz/rubric');
    expect(words('I wasn’t sure, but I’m ready.').length).toBe(6);
  });

  it('says what is repeated when the printed words are typed again in a gap', () => {
    expect(repeatedBefore('I agree with you', 'agree with you', [], 'Sorry, but I')).toBe('I');
    expect(repeatedBefore('agree with you', 'agree with you', [], 'Sorry, but I')).toBeNull();
    expect(repeatedBefore('I agree to you', 'agree with you', [], 'Sorry, but I')).toBeNull();
  });

  it('keeps the meaning of a synonym out of the wrong options', () => {
    expect(synonyms('interrupt#cut-in', 'cut-in#interrupt')).toBe(true);
    expect(synonyms('cut-in#interrupt', 'agree#same-view')).toBe(false);
  });

  it('writes every gap hint in both languages and the cue sentences in one gender', () => {
    const src = readFileSync(join(__dirname, '../src/blocks/en-b1/lessons-m10.ts'), 'utf8');
    const hints = src.match(/\|\?[^\]]*\]/g) ?? [];
    expect(hints.length).toBeGreaterThan(30);
    for (const x of hints) expect(x, x).toMatch(/ \/\/ /);
    expect(src).not.toMatch(/ru: 'Я не уверен,|не согласен\.'/);
    expect(src).toMatch(/I think it won’t work\* is correct too, but it sounds firmer/);
    expect(src).toMatch(/Can I \*\*just\*\* add something/);
  });

  it('does not order the particle meanings like the verbs and keeps the dictionary word out of its own definition', () => {
    const verbs = PHRASAL_WORDS_M10.map((w) => w.id);
    const parts = PARTICLES_M10.map((p) => p.id);
    expect(parts[0]).not.toBe('up-raise');
    expect(verbs.length).toBeGreaterThan(0);
    const agree = WORDS_M10.find((w) => w.id === 'agree#same-view')!;
    expect(agree.meaning).not.toMatch(/\bagree\b/);
    const heating = WORDS_M10.find((w) => w.id === 'heating#warm')!;
    expect(heating.meaning).not.toMatch(/heating/);
  });

  it('sums up the story without repeating the word итог', () => {
    const story = JSON.stringify(STORY_RU);
    expect(story).toMatch(/подвела итог: «Итак, большинству/);
    expect(story).not.toMatch(/подведём итог: большинству/);
  });
});
