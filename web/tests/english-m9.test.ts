// @vitest-environment jsdom
// Module 9 of English B1, "Articles in depth": the slips of articles, the
// gap check for article answers, the dialogue and its meaning units, the
// writing tasks, the two-heads explainer, the check and the audio and
// glossary it needs.

import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { BROTHER_SCENARIO, DIALOGUE_M9, FIXES, LINA_MESSAGE, NOTE_WITH_MISTAKES, OFFICE_SCENARIO, WRITE_CHECK_M9, WRITE_FIX } from '../src/blocks/en-b1/data-m9';
import { LESSONS_M9, MODULE9_EXAM } from '../src/blocks/en-b1/lessons-m9';
import { MINDS, mindsScene, mindsSentence, runMinds, type MindCase, type MindSetting } from '../src/blocks/en-b1/minds';
import { QUIZ_RU_M9 } from '../src/blocks/en-b1/quiz-ru';
import { STORY_RU } from '../src/blocks/en-b1/stories-ru';
import { checkGap, checkReply, gapMiss, gradeDictation } from '../src/engine/lang/grade';
import { articleSlip } from '../src/engine/lang/articles';
import { checkWrite } from '../src/engine/lang/write';
import { glossKey, lookup, type Glossary } from '../src/engine/lang/gloss';
import { minReplies } from '../src/engine/trainers/scenario';
import { registry } from '../src/core/registry';
import type { QuizItem } from '../src/core/types';

afterEach(() => { setLang('ru'); document.body.replaceChildren(); localStorage.clear(); });

describe('slips of articles', () => {
  it('catches a missing article, a with uncountable nouns, the with things in general and the in set phrases', () => {
    const bad: [string, string][] = [
      ['We’ve got new printer.', 'articleMissing'],
      ['Where is kitchen?', 'articleMissing'],
      ['Is there any milk in fridge?', 'articleMissing'],
      ['Our office is near station.', 'articleMissing'],
      ['There is bike rack behind building.', 'articleMissing'],
      ['Please close window.', 'articleMissing'],
      ['I left my umbrella on bus.', 'articleMissing'],
      ['I went to the cinema with friend.', 'articleMissing'],
      ['Teacher gave us a lot of homework.', 'articleMissing'],
      ['He is very friendly person.', 'articleMissing'],
      ['If you have question, ask Sam.', 'articleMissing'],
      ['Kitchen is next to the meeting room.', 'articleMissing'],
      ['I need an advice about the software.', 'articleUncount'],
      ['Can you buy a bread on your way home?', 'articleUncount'],
      ['She gave me an information about the course.', 'articleUncount'],
      ['The life is strange like that.', 'articleGeneral'],
      ['I really love the nature.', 'articleGeneral'],
      ['Leo went to the bed at eight.', 'articleFixed'],
      ['Most of us come to work by the bike.', 'articleFixed'],
      ['I usually have the lunch at one.', 'articleFixed'],
      ['He is still at the work.', 'articleFixed'],
      ['On Fridays we eat together in park.', 'articleMissing'],
    ];
    for (const [s, kind] of bad) expect(articleSlip(s)?.kind, s).toBe(kind);
  });

  it('lets right sentences and other uses of the same words pass', () => {
    for (const s of [
      'We’ve got a new printer.', 'The printer is next to the kitchen.', 'Where is the kitchen?', 'Is there any milk in the fridge?',
      'I saw a dog in the park.', 'The dog was huge.', 'Sam is the colleague who sits by the window.', 'She was the nurse who looked after Leo.',
      'Clients always like sandwiches.', 'Life is strange like that.', 'I need advice about the new software.', 'Can you buy bread on your way home?',
      'Mia goes to school by bus.', 'Leo went to bed at eight.', 'His comic was on the bed.', 'Clare went to the school to collect Leo’s books.',
      'She has been in hospital since Monday.', 'I left my umbrella on the bus.', 'We waited an hour at the airport.', 'Children usually love animals.',
      'There’s a printer next to the kitchen.', 'I work from home on Fridays.', 'He came out of hospital on Friday.', 'Is there room for one more?',
      'We had a bread knife and a fun day.', 'Our neighbour lives next door.', 'I need some information.', 'Nature is beautiful here.',
      'The nature of the problem is clear.', 'The life of a nurse is hard.', 'We went to the work party.', 'She plays the piano.',
      'My dad is at home now.', 'I go to work by train.', 'Let’s have lunch in the park.', 'Most people work from nine to five.',
      'Our office is on the third floor of an old building near the station.', 'If you have a question, ask Sam at reception.',
      'Yes, there’s room in the bike rack behind the building.', 'There’s room in my car for you.', 'Email is quicker than a phone call.', 'Choice is important for customers.',
      'He became manager in 2020.', 'We have the dinner with the clients on Friday.', 'Did you have the lunch at the hotel?', 'He went to the bed and sat on it.',
      'Leave the door open.', 'She is a close friend.', 'There was an open window.',
    ]) expect(articleSlip(s), s).toBeNull();
  });
});

describe('gap and dictation checks for articles', () => {
  it('treats a wrong, missing or extra article as wrong, not as a typo, and accepts the dash for no article', () => {
    expect(checkGap('a hour', 'an hour')).toBe('wrong');
    expect(checkGap('close door', 'close the door')).toBe('wrong');
    expect(checkGap('go to the bed', 'go to bed')).toBe('wrong');
    expect(checkGap('is nurse', 'is a nurse')).toBe('wrong');
    expect(checkGap('the', 'a')).toBe('wrong');
    expect(checkGap('-', '–', ['-', '—', '0', 'x', 'no article'])).toBe('ok');
    expect(checkGap('the', '–', ['-', '—', '0', 'x', 'no article'])).toBe('wrong');
    expect(checkGap('is a nurce', 'is a nurse')).toBe('typo');
  });

  it('names an article mistake in the gap note', () => {
    expect(gapMiss('a hour', 'an hour').kind).toBe('articleOther');
    expect(gapMiss('close door', 'close the door').kind).toBe('articleLeftOut');
    expect(gapMiss('go to the bed', 'go to bed').kind).toBe('articleExtra');
    expect(gapMiss('the', '–', ['-', '—', '0', 'x', 'no article']).kind).toBe('articleExtra');
    expect(gapMiss('-', 'the').kind).toBe('articleLeftOut');
  });

  it('accepts the dictation with articles heard and refuses it with one left out', () => {
    expect(gradeDictation('I left my umbrella on the bus.', 'I left my umbrella on the bus.').passed).toBe(true);
    expect(gradeDictation('We waited an hour at the airport.', 'We waited a hour at airport.').passed).toBe(false);
  });
});

describe('the working-from-home dialogue', () => {
  const line = (clip: string) => DIALOGUE_M9.find((l) => l.clip === clip)!.units!;

  it('accepts the model line of every reply with its own units', () => {
    for (const l of DIALOGUE_M9) if (l.units) expect(checkReply(l.text, l.units, 'articles').ok, l.text).toBe(true);
  });

  it('accepts natural replies and refuses the slips', () => {
    expect(checkReply('My daughter’s ill, so I’m at home today.', line('dlg-m9-02'), 'articles').ok).toBe(true);
    expect(checkReply('She is in bed. She’ll go back to school on Monday.', line('dlg-m9-04'), 'articles').ok).toBe(true);
    expect(checkReply('She is in the bed. She’ll go back to school on Monday.', line('dlg-m9-04'), 'articles').ok).toBe(false);
    expect(checkReply('Yes, they want a meeting next week.', line('dlg-m9-06'), 'articles').ok).toBe(true);
    expect(checkReply('Yes, they want meeting next week.', line('dlg-m9-06'), 'articles').ok).toBe(false);
    expect(checkReply('No, he came out of hospital on Friday and he’s at home now.', line('dlg-m9-12'), 'articles').ok).toBe(true);
    expect(checkReply('No, he came out of hospital on Friday and he’s at the home now.', line('dlg-m9-12'), 'articles').ok).toBe(false);
  });

  it('names the slip in the language of the interface', () => {
    const r = checkReply('Yes, they want meeting next week.', line('dlg-m9-06'), 'articles');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.articles?.phrase).toBeTruthy();
  });
});

describe('free writing: correcting the note', () => {
  const fixed = 'Welcome to Brightside! Our office is on the third floor of an old building near the station. Most of us come to work by bike, and there is a bike rack behind the building. The kitchen is next to the meeting room. The coffee there is free, but please wash your cup. Lunch is at one, and on Fridays we eat together in the park across the road. If you have a question, ask Sam at reception. He is a very friendly person and he knows everything. The lift is slow, so take the stairs. There is a printer by the window.';

  it('passes a fully corrected note with two sentences of the learner’s own', () => {
    const c = checkWrite(WRITE_FIX, fixed);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
  });

  it('refuses the note with a mistake left in, and the note as it was', () => {
    expect(checkWrite(WRITE_FIX, fixed.replace('near the station', 'near station')).passed).toBe(false);
    expect(checkWrite(WRITE_FIX, fixed.replace('by bike', 'by the bike')).passed).toBe(false);
    expect(checkWrite(WRITE_FIX, `${NOTE_WITH_MISTAKES} The lift is slow, so take the stairs. There is a printer by the window.`).passed).toBe(false);
    // The learner's own sentences with the right forms do not count for mistakes left in the note.
    const own = ' Lunch is at one, and there is a bike rack in the park. We often sit in the park.';
    const leftIn = fixed.replace('there is a bike rack behind', 'there is bike rack behind').replace('Lunch is at one,', 'The lunch is at one,').replace('in the park across', 'in park across') + own;
    expect(checkWrite(WRITE_FIX, leftIn).missing.length).toBe(3);
    expect(WRITE_FIX.start).toBe(NOTE_WITH_MISTAKES);
  });

  it('lists nine fixes without giving the answers away', () => {
    expect(FIXES).toHaveLength(9);
  });

  it('passes Lina’s message corrected with an answer, and refuses it as it was or with a mistake left in', () => {
    const fixed = 'Hi! I start on Monday. I will come by train, and I have a question: is there a canteen in the building? I am vegetarian, so I do not eat meat. See you soon, Lina. Hi Lina! There is no canteen, but there is a good café next to the station, and we usually have lunch there at one.';
    expect(checkWrite(WRITE_CHECK_M9, fixed).passed).toBe(true);
    expect(checkWrite(WRITE_CHECK_M9, fixed.replace('by train', 'by the train')).passed).toBe(false);
    expect(checkWrite(WRITE_CHECK_M9, `${LINA_MESSAGE} Hi Lina! There is a good café next to the station, and we usually have lunch there at one.`).passed).toBe(false);
    expect(WRITE_CHECK_M9.start).toBe(LINA_MESSAGE);
  });
});

describe('the two heads explainer', () => {
  const cases = Object.keys(MINDS) as MindCase[];
  const settings: MindSetting[] = ['work', 'home'];

  it('ends every run with sentences free of the slips it teaches', () => {
    for (const c of cases) for (const s of settings) {
      const frames = runMinds({ case: c, setting: s }, new Set());
      expect(frames.at(-1)!.stop).toBeFalsy();
      expect(articleSlip(mindsSentence(c, s)), `${c} ${s}`).toBeNull();
      const ex = MINDS[c][s];
      expect(articleSlip(ex.says), ex.says).toBeNull();
      if (ex.then) expect(articleSlip(ex.then), ex.then).toBeNull();
    }
  });

  it('stops on each grammar mistake with a sentence the slip detector catches', () => {
    const kinds: [MindCase, MindSetting, string, string][] = [];
    for (const s of settings) for (const c of ['first', 'only'] as MindCase[]) kinds.push([c, s, 'drop', 'articleMissing']);
    for (const s of settings) kinds.push(['stuff', s, 'a-stuff', 'articleUncount']);
    kinds.push(['general', 'home', 'the-general', 'articleGeneral'], ['place', 'home', 'the-place', 'articleFixed']);
    for (const [c, s, br, kind] of kinds) {
      const last = runMinds({ case: c, setting: s }, new Set([br])).at(-1)!;
      expect(last.stop, `${c} ${s} ${br}`).toBeTruthy();
      expect(articleSlip(last.stop!.tool)?.kind, `${c} ${s} ${br}: ${last.stop!.tool}`).toBe(kind);
    }
  });

  it('stops on every mistake it offers', () => {
    for (const c of cases) for (const s of settings) for (const b of mindsScene.breaks ?? []) {
      if (b.when && !b.when({ case: c, setting: s })) continue;
      expect(runMinds({ case: c, setting: s }, new Set([b.id])).at(-1)!.stop, `${c} ${s} ${b.id}`).toBeTruthy();
    }
  });

  it('keeps every object inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const c of cases) for (const s of settings) for (const br of [[], ...(mindsScene.breaks ?? []).map((b) => [b.id])]) {
      const p = { case: c, setting: s };
      const size = mindsScene.size(narrow);
      for (const f of runMinds(p, new Set(br))) for (const o of mindsScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${c} ${s} ${br} narrow=${narrow}`).toBeLessThanOrEqual(size.w);
        if (o.y !== undefined) expect(o.y + (o.h ?? 0), `${o.key} ${c} ${s} ${br} narrow=${narrow}`).toBeLessThanOrEqual(size.h);
      }
    }
  });

  it('gives every step a caption in both languages and the English one without Cyrillic', () => {
    for (const c of cases) for (const s of settings) for (const br of [[], ...(mindsScene.breaks ?? []).map((b) => [b.id])]) for (const f of runMinds({ case: c, setting: s }, new Set(br))) {
      expect(f.caption.ru.length).toBeGreaterThan(20);
      expect(f.caption.en, f.id).not.toMatch(/[А-Яа-яЁё]/);
      if (f.stop) expect(f.stop.note.en).not.toMatch(/[А-Яа-яЁё]/);
    }
  });
});

describe('module 9', () => {
  it('has nine lessons, a writing task, two role-plays and a check with twelve questions, two listening questions and a free answer', () => {
    expect(LESSONS_M9).toHaveLength(9);
    expect(LESSONS_M9.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    const talk = LESSONS_M9.find((l) => l.id === 'en-b1.talk-m9')!;
    expect(talk.sections.some((x) => x.kind === 'widget' && x.widget === 'roleplay')).toBe(true);
    expect(talk.sections.some((x) => x.kind === 'widget' && x.widget === 'lang.dialogue')).toBe(true);
    expect(MODULE9_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    expect(MODULE9_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(12);
    const listen = MODULE9_EXAM.tasks.filter((x) => x.kind === 'quiz' && x.listen);
    expect(listen).toHaveLength(2);
    for (const x of listen) if (x.kind === 'quiz' && x.listen) expect(x.listen.plays).toBe(2);
    expect(new Set(MODULE9_EXAM.tasks.map((x) => x.id)).size).toBe(MODULE9_EXAM.tasks.length);
    expect(isQuizCheck(MODULE9_EXAM)).toBe(true);
    const free = MODULE9_EXAM.tasks.find((x) => x.id === 'free')!;
    expect(free.required).toBe(true);
    expect(free.weight).toBe(4);
    expect(minReplies(OFFICE_SCENARIO)).toBe(3);
    expect(minReplies(BROTHER_SCENARIO)).toBe(3);
  });

  it('is part of the course and registered with its explainer', () => {
    expect(registry.lessons.get('en-b1.a-or-the')).toBeTruthy();
    expect(registry.exams.get('en-b1.m9.check')).toBeTruthy();
    expect(registry.explainers.get('en-b1.x.minds')).toBeTruthy();
  });

  it('has a Russian explanation for every choice question, with one line per wrong option and one for the question', () => {
    const items: QuizItem[] = [
      ...LESSONS_M9.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.filter((x): x is QuizItem => typeof x !== 'string') : []))),
      ...MODULE9_EXAM.tasks.flatMap((x) => (x.kind === 'quiz' ? [x.item] : [])),
    ];
    expect(items.length).toBeGreaterThan(30);
    for (const it of items) {
      if (it.kind !== 'mcq') continue;
      const key = it.id.replace('en-b1.', '');
      expect(QUIZ_RU_M9[key], key).toBeTruthy();
      expect(QUIZ_RU_M9[key]).toHaveLength(it.options.length);
    }
    expect(Object.keys(QUIZ_RU_M9).length).toBe(items.filter((x) => x.kind === 'mcq').length);
  });

  it('refers only to clips that exist, with a translation of the story', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    const used = new Set<string>();
    const visit = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && (key === 'clip' || key === 'audio')) used.add(v);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, Array.isArray(v) ? key : k);
    };
    visit([...LESSONS_M9, MODULE9_EXAM]);
    expect(used.size).toBeGreaterThan(40);
    for (const id of used) expect(ids.has(id), id).toBe(true);
    const story = AUDIO.clips.find((c) => c.id === 'story-arm')!;
    expect(STORY_RU['story-arm'].split('\n\n')).toHaveLength(story.lines.length);
  });

  it('has a glossary entry for every word of its recordings', () => {
    const g = JSON.parse(readFileSync(join(process.cwd(), 'public/media/en-b1/gloss.json'), 'utf8')) as Glossary;
    const words = new Set(['word-playground', 'word-at-once', 'word-pale', 'word-broken', 'word-nurse', 'word-worried', 'word-collect', 'word-homework', 'word-heal', 'word-cast']);
    const missing = new Set<string>();
    for (const clip of AUDIO.clips.filter((c) => /m9|story-arm|gaps-articles/.test(c.id) || words.has(c.id))) for (const l of clip.lines) for (const w of l.text.match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) ?? []) {
      if (!lookup(g, w)) missing.add(glossKey(w));
    }
    expect([...missing]).toEqual([]);
    expect(existsSync(join(process.cwd(), 'public/media/en-b1/audio/story-arm.opus'))).toBe(true);
  });

  it('keeps the English interface free of Russian in the lesson texts and the check', () => {
    setLang('en');
    for (const l of LESSONS_M9) for (const s of l.sections) if (s.kind === 'text') expect(t(s.body), `${l.id}/${s.id}`).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(MODULE9_EXAM.intro)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(OFFICE_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(BROTHER_SCENARIO.task)).not.toMatch(/[А-Яа-яЁё]/);
    expect(t(WRITE_FIX.brief)).not.toMatch(/[А-Яа-яЁё]/);
  });
});

describe('module 9 review round fixes', () => {
  it('names every set phrase with the in one sentence', () => {
    expect(articleSlip('I come to work by the bus, but my wife gets here by the car.')).toEqual({ kind: 'articleFixed', phrase: 'by the bus … by the car' });
  });
  it('checks the noun after bring and take', () => {
    expect(articleSlip('Please bring laptop on Monday.')?.kind).toBe('articleMissing');
  });
  it('does not take a bare "no" for no article', () => {
    expect(checkGap('no', '–', ['-', '—', '0', 'x', 'no article', 'nothing', 'none'])).toBe('wrong');
  });
  it('gives every phrasal sentence of the module one blank', async () => {
    const { PHRASAL_SENTENCES_M9 } = await import('../src/blocks/en-b1/data-m9');
    for (const x of PHRASAL_SENTENCES_M9) expect(x.text.split('___').length, x.text).toBe(2);
  });
  it('puts nothing particular in the listener’s head after a request for advice', () => {
    const said = runMinds({ case: 'stuff', setting: 'work' }, new Set()).find((f) => f.id === 'said')!;
    expect(said.state.heard).toEqual([]);
  });
});

describe('module 9 persona Denis', () => {
  it('lets the words after nature make it particular', () => {
    expect(articleSlip('The nature in the park is nice.')).toBeNull();
    expect(articleSlip('I love the nature.')?.kind).toBe('articleGeneral');
  });
  it('does not quote a mistake left in the given text in Exam mode', () => {
    const c = checkWrite(WRITE_CHECK_M9, `${LINA_MESSAGE} Yes, there is a canteen on the ground floor, and the food there is good. Most of us have lunch at one.`, true);
    expect(c.slips.join(' ')).not.toMatch(/in building/);
  });
});

describe('module 9 persona Kamila', () => {
  it('flags going back to the work', () => {
    expect(articleSlip('He is going back to the work next week.')?.kind).toBe('articleFixed');
  });
  it('wants a cold, not cold, in the dialogue', () => {
    expect(articleSlip('She is in bed with cold. She will be back on Monday.')?.kind).toBe('articleMissing');
    expect(articleSlip('She is in bed with a cold.')).toBeNull();
    expect(articleSlip('I wash my face with cold water.')).toBeNull();
  });
});
