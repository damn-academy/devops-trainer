// @vitest-environment jsdom
// Module 10 of English B1, "Discussion": the slips of discussion language, the
// dialogue and its meaning units, the writing tasks, the tone model, the
// check with its B1 review and the audio and glossary it needs.

import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { AGREE, DIALOGUE_M10, DISAGREE, DOG_SCENARIO, EXAMPLE, INTERRUPT, MEETING_SCENARIO, OPINION, PHRASAL_SENTENCES_M10, REASON, SOFT_OPEN, SUGGEST, SUMUP, WRITE_CHECK_M10, WRITE_OPINION } from '../src/blocks/en-b1/data-m10';
import { LESSONS_M10, MODULE10_EXAM } from '../src/blocks/en-b1/lessons-m10';
import { SCALE, SOFTEN, TURNS, runTone, toneScene } from '../src/blocks/en-b1/tone';
import { QUIZ_RU_M10 } from '../src/blocks/en-b1/quiz-ru';
import { STORY_RU } from '../src/blocks/en-b1/stories-ru';
import { onTopic } from '../src/engine/lang/dialogue';
import { onScenarioTopic, minReplies } from '../src/engine/trainers/scenario';
import { checkReply, gapMiss, gradeDictation, replyText } from '../src/engine/lang/grade';
import { opinionSlip } from '../src/engine/lang/opinion';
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
    const ok = 'I see what you mean, but I don’t think we should stop the meeting. Some problems are easier to solve when we talk, because people can ask questions at once. For example, last week we fixed the price list in ten minutes. Maybe we could keep a short meeting and write updates too?';
    expect(checkWrite(WRITE_CHECK_M10, ok).passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M10, ok.replace('For example, last week', 'Last week')).passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M10, ok.replace('I don’t think we should', 'I am not agree, we should not')).passed).toBe(false);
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
  it('has ten lessons, a writing task, two role-plays and a check with twelve module questions, nine B1 review questions, two listening questions and a free answer', () => {
    expect(LESSONS_M10).toHaveLength(10);
    expect(LESSONS_M10.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(LESSONS_M10.find((l) => l.id === 'en-b1.talk-m10')!.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(MODULE10_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    const quizzes = MODULE10_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen);
    expect(quizzes.filter((x) => x.id.startsWith('x10'))).toHaveLength(12);
    expect(quizzes.filter((x) => x.id.startsWith('b1'))).toHaveLength(9);
    const listen = MODULE10_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(x.listen.plays).toBe(2);
    expect(new Set(MODULE10_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE10_EXAM.tasks.length);
    expect(isQuizCheck(MODULE10_EXAM)).toBe(true);
    expect(MODULE10_EXAM.tasks.reduce((n, x) => n + x.weight, 0)).toBe(27);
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
  });
});
