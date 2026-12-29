// @vitest-environment jsdom
// The school-wide mechanisms built with module 4 of English B1 (dictation
// typos in short words, the second-conditional slips, free writing with a
// rubric, the free answer of a module check, the tap-a-word glossary) and the
// module itself: its dialogue, its explainer and its check.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { isQuizCheck } from '../src/app/status';
import { AUDIO } from '../src/blocks/en-b1/data';
import { DIALOGUE_M4, WRITE_ANYWHERE, WRITE_CHECK_M4 } from '../src/blocks/en-b1/data-m4';
import { WRITE_PROCESS } from '../src/blocks/en-b1/data-m3';
import { LESSONS_M4, MODULE4_EXAM } from '../src/blocks/en-b1/lessons-m4';
import { runWorlds, worldsScene, worldSentence, wouldIf, SITUATIONS, type WorldSituation } from '../src/blocks/en-b1/worlds';
import { checkReply, conditionalSlip, gradeDictation, isTypo } from '../src/engine/lang/grade';
import { checkWrite, parseFixes, writePrompt } from '../src/engine/lang/write';
import { glossKey, lookup, type Glossary } from '../src/engine/lang/gloss';
import { clipHash, type AudioManifest, type Sidecar } from '../src/engine/audio/clip';
import sprites from '../src/blocks/en-b1/gloss-audio.json';

afterEach(() => setLang('ru'));

describe('dictation: typos in short words', () => {
  it('treats wil and bi as typos of will and be when nothing else fits', () => {
    expect(isTypo('wil', 'will')).toBe(true);
    expect(isTypo('bi', 'be')).toBe(true);
    expect(gradeDictation('It will be ready.', 'It wil bi ready.').ops.filter((o) => o.kind === 'spelling')).toHaveLength(2);
  });

  it('does not call another real word a typo', () => {
    expect(isTypo('in', 'on')).toBe(false);
    expect(isTypo('he', 'be')).toBe(false);
  });
});

describe('the second conditional', () => {
  const line = (clip: string) => DIALOGUE_M4.find((l) => l.clip === clip)!.units!;

  it('catches would after if and will after if, and lets would-like and if-I-had pass', () => {
    expect(conditionalSlip('If I would live in London, I’d see my mum.')?.kind).toBe('wouldIf');
    expect(conditionalSlip('If I will have time, I would travel.')?.kind).toBe('willIf');
    expect(conditionalSlip('If I have more time, I would travel.')?.kind).toBe('presentWould');
    for (const right of ['If I had more time, I’d travel.', 'If you would like to come, call me.', 'I’d go if I could.', 'If I were you, I’d say yes.', 'If she comes in May, we’ll show her the workshop.']) {
      expect(conditionalSlip(right), right).toBeNull();
    }
  });

  it('accepts natural replies in the coffee dialogue and refuses the slips', () => {
    expect(checkReply('If I didn’t have to work, I’d travel round the world.', line('dlg-m4-02'), 'conditional').ok).toBe(true);
    expect(checkReply('If I didnt have to work I would go to Japan.', line('dlg-m4-02'), 'conditional').ok).toBe(true);
    expect(checkReply('If I would not work, I would travel.', line('dlg-m4-02'), 'conditional').ok).toBe(false);
    expect(checkReply('Of course. If I lived somewhere else, I’d miss the food.', line('dlg-m4-04'), 'conditional').ok).toBe(true);
    expect(checkReply('I wish I knew more Portuguese. If I spoke it better, I’d talk to people more.', line('dlg-m4-06'), 'conditional').ok).toBe(true);
    expect(checkReply('If I were you, I’d ask her to come in spring.', line('dlg-m4-08'), 'conditional').ok).toBe(true);
    expect(checkReply('If she comes in May, we will show her the castle.', line('dlg-m4-10'), 'conditional').ok).toBe(true);
    expect(checkReply('I’d take her to the castle.', line('dlg-m4-12'), 'conditional').ok).toBe(true);
  });
});

describe('free writing', () => {
  const good = 'If I could live anywhere for a year, I would choose a small town in New Zealand. I would walk in the mountains every weekend and I would learn to surf, because the sea there is wild and beautiful. Of course, I would miss my friends and my family, and I would probably miss the food from home too. I wish I had more time for travel now, but my job keeps me busy. If I have time next month, I’ll visit my grandmother in the country.';

  it('checks the length, the grammar the task needs and the known slip', () => {
    const c = checkWrite(WRITE_ANYWHERE, good);
    expect(c.lengthOk).toBe(true);
    expect(c.missing).toEqual([]);
    expect(c.passed).toBe(true);
    const slip = checkWrite(WRITE_ANYWHERE, good.replace('If I could live', 'If I would live'));
    expect(slip.passed).toBe(false);
    expect(slip.slip).toBeTruthy();
    expect(checkWrite(WRITE_ANYWHERE, 'If I lived in Rome, I’d eat pasta.').lengthOk).toBe(false);
    expect(checkWrite(WRITE_ANYWHERE, good.replace('I wish I had more time for travel now', 'I want more time for travel now')).missing).toHaveLength(1);
  });

  it('asks the AI in the interface language and keeps only fixes that quote the text', () => {
    expect(writePrompt(WRITE_ANYWHERE, good, 'ru')).toContain('по-русски');
    expect(writePrompt(WRITE_ANYWHERE, good, 'en')).not.toMatch(/[а-яё]/i);
    expect(writePrompt(WRITE_ANYWHERE, good, 'en')).toContain(good);
    const answer = JSON.stringify({ answers: [], fixes: [{ quote: 'I would learn to surf', better: 'I’d learn to surf', why: 'shorter' }, { quote: 'I went to Paris', better: 'x', why: 'not in the text' }] });
    expect(parseFixes(answer, good).map((f) => f.quote)).toEqual(['I would learn to surf']);
  });

  it('checks the describe-your-process task of module 3 for the passive and the order words', () => {
    const text = 'I work in a small family bakery in the old town. First, the flour, water and salt are mixed in a big machine. Then the dough is left to rest for an hour, and after that it is cut into pieces by hand. Once the pieces have risen, they are baked for forty minutes. Finally, the bread is taken out of the oven and left to cool before it is sold in the morning.';
    expect(checkWrite(WRITE_PROCESS, text).passed).toBe(true);
    expect(checkWrite(WRITE_PROCESS, text.replace(/are mixed|is left|is cut|are baked|is taken|is sold|it is cut/g, 'mix')).missing.length).toBeGreaterThan(0);
  });
});

describe('module 4', () => {
  it('has nine lessons, a lesson with free writing and a check with one free answer', () => {
    expect(LESSONS_M4).toHaveLength(9);
    expect(LESSONS_M4.some((l) => l.sections.some((s) => s.kind === 'widget' && s.widget === 'lang.write'))).toBe(true);
    expect(MODULE4_EXAM.tasks.filter((x) => x.kind === 'write')).toHaveLength(1);
    expect(MODULE4_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(10);
    // A check of quiz questions and free answers is still a module check, not a machine exam.
    expect(isQuizCheck(MODULE4_EXAM)).toBe(true);
    expect(WRITE_CHECK_M4.minWords).toBeLessThan(WRITE_CHECK_M4.maxWords);
  });

  it('builds the sentence of each situation, real or imagined, and the mistake with would', () => {
    expect(worldSentence('portuguese', 'imagined', 'if')).toBe('If I spoke better Portuguese, I’d feel at home here sooner.');
    expect(worldSentence('mum', 'real', 'if')).toBe('If my mum lives closer next year, she’ll visit me every weekend.');
    expect(worldSentence('here', 'imagined', 'wish')).toBe('I wish my mum were here.');
    expect(wouldIf('time')).toBe('If I would have more free time, I’d learn to sail.');
    const broken = runWorlds({ situation: 'here', mode: 'if', likely: 'imagined' }, new Set(['would-if']));
    expect(broken.at(-1)!.stop?.tool).toBe('If my mum would be here, she’d love the light.');
    for (const sit of Object.keys(SITUATIONS) as WorldSituation[]) {
      const sentence = worldSentence(sit, 'imagined', 'if');
      expect(conditionalSlip(sentence), sentence).toBeNull();
      expect(conditionalSlip(wouldIf(sit))?.kind, sit).toBe('wouldIf');
    }
  });

  it('keeps every object of the worlds scene inside the canvas on a phone and a wide screen', () => {
    for (const narrow of [false, true]) for (const situation of Object.keys(SITUATIONS)) for (const mode of ['if', 'wish']) for (const likely of ['imagined', 'real']) for (const br of [[], ['would-if']]) {
      const p = { situation, mode, likely };
      for (const f of runWorlds(p, new Set(br))) for (const o of worldsScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${situation} ${mode} ${likely} narrow=${narrow}`).toBeLessThanOrEqual(narrow ? 390 : 800);
      }
    }
  });
});

describe('tap a word', () => {
  const file = join(process.cwd(), 'public/media/en-b1/gloss.json');

  it('keys words without punctuation and with a straight apostrophe', () => {
    expect(glossKey('“I’d')).toBe("i'd");
    expect(glossKey('Lisbon,')).toBe('lisbon');
  });

  it('has an entry for every word of the course recordings', () => {
    expect(existsSync(file)).toBe(true);
    const g = JSON.parse(readFileSync(file, 'utf8')) as Glossary;
    const missing = new Set<string>();
    for (const clip of AUDIO.clips) for (const l of clip.lines) for (const w of l.text.match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) ?? []) {
      if (!lookup(g, w)) missing.add(glossKey(w));
    }
    expect([...missing]).toEqual([]);
    for (const lemma of Object.values(g.forms)) expect(g.entries[lemma], lemma).toBeTruthy();
    expect(lookup(g, 'booked')?.lemma).toBe('book');
  });

  it('can say every word of the glossary from the rendered word sprites', async () => {
    const g = JSON.parse(readFileSync(file, 'utf8')) as Glossary;
    const manifest = sprites as AudioManifest;
    const said = new Set(manifest.clips.flatMap((c) => c.lines.map((l) => glossKey(l.text))));
    for (const k of [...Object.keys(g.entries), ...Object.keys(g.forms)]) expect(said.has(glossKey(k)), k).toBe(true);
    for (const clip of manifest.clips) {
      const media = join(process.cwd(), 'public/media/en-b1/audio', clip.id);
      expect(existsSync(`${media}.opus`), clip.id).toBe(true);
      const side = JSON.parse(readFileSync(`${media}.json`, 'utf8')) as Sidecar;
      expect(side.hash, `${clip.id}: rerun web/scripts/tts/gloss_sprites.py and render.py`).toBe(await clipHash(manifest, clip));
      expect(side.lines).toHaveLength(clip.lines.length);
    }
  });
});

describe('first review pass: findings kept as tests', () => {
  const line = (clip: string) => DIALOGUE_M4.find((l) => l.clip === clip)!.units!;
  it('catches would after if with the contraction typed together', () => {
    expect(conditionalSlip('If I’d have more time, I’d travel.')?.kind).toBe('wouldIf');
    expect(conditionalSlip('If I’d met him earlier, I’d know.')).toBeNull();
  });

  it('leaves if meaning whether alone', () => {
    for (const s of ['I don’t know if she will come.', 'I’m not sure if I’ll go next month.', 'I wonder if he would agree.', 'I asked if they would help.']) expect(conditionalSlip(s), s).toBeNull();
    expect(conditionalSlip('If I would have time, I’d go.')?.kind).toBe('wouldIf');
  });

  it('accepts polite would with if + present', () => {
    for (const s of ['If I have time next month, I’d like to start a course.', 'If you need anything, I’d be happy to help.', 'If you have a minute, would you help me?']) expect(conditionalSlip(s), s).toBeNull();
    expect(conditionalSlip('If I have time, I would go.')?.kind).toBe('presentWould');
  });

  it('catches a past form after if with will in the result', () => {
    expect(conditionalSlip('If I won the lottery, I will buy a house.')?.kind).toBe('pastWill');
    expect(conditionalSlip('If I won, I’d buy a house.')).toBeNull();
  });

  it('quotes the slip as the learner typed it', () => {
    const r = checkReply('If I’ll see her, I tell you.', line('dlg-m4-10'), 'conditional');
    expect(!r.ok && r.conditional?.phrase).toBe('If I’ll see');
  });

  it('accepts a natural free answer that starts with the result', () => {
    const text = 'I’d go to Japan for the whole month because I love the food and the old temples. I would walk a lot and take photos every day. I wish I had more holidays in my normal life, because one month is not enough for me.';
    expect(checkWrite(WRITE_CHECK_M4, text).passed).toBe(true);
  });

  it('does not count could in the if part as the result', () => {
    expect(checkWrite(WRITE_CHECK_M4, 'If I could live anywhere, I will move to Japan because I love the food and the people there. I wish I spoke Japanese better, because now I only know ten words and a few phrases from films.').passed).toBe(false);
  });

  it('accepts go back where it fits too', async () => {
    const { PHRASAL_SENTENCES_M4 } = await import('../src/blocks/en-b1/data-m4');
    expect(PHRASAL_SENTENCES_M4.find((s) => s.text.includes('lost my job'))?.answers).toContain('go back');
  });
});

describe('interactives review: the two worlds model', () => {
  it('asks about the forms of the chosen situation', () => {
    const ask = worldsScene.asks!.find((a) => a.id === 'after-if-here')!;
    expect(ask.options.map((o) => o.text.en).join(' | ')).toContain('If my mum were here');
    expect(ask.trigger({ kind: 'frame', id: 'back' } as never, { situation: 'here', mode: 'if', likely: 'imagined' })).toBe(true);
    expect(ask.trigger({ kind: 'frame', id: 'back' } as never, { situation: 'portuguese', mode: 'if', likely: 'imagined' })).toBe(false);
  });

  it('puts the result and the wish’s step back into the imagined world', () => {
    const view = { narrow: false } as never;
    const frames = runWorlds({ situation: 'portuguese', mode: 'if', likely: 'imagined' }, new Set());
    const done = worldsScene.objects!(frames[frames.length - 1], view);
    const dream = done.find((o) => o.key === 'dream')!;
    const result = done.find((o) => o.key === 'result')!;
    expect(result.x!).toBeGreaterThanOrEqual(dream.x!);
    expect(result.y! + result.h!).toBeLessThanOrEqual(dream.y! + dream.h!);
    const wish = runWorlds({ situation: 'here', mode: 'wish' }, new Set());
    const back = worldsScene.objects!(wish[wish.length - 1], view).find((o) => o.key === 'verb-back')!;
    expect(back.x!).toBeGreaterThanOrEqual(dream.x!);
  });

  it('names a hope that fits each situation', () => {
    const wish = runWorlds({ situation: 'time', mode: 'wish' }, new Set());
    expect(wish[wish.length - 1].caption.en).toContain('more free time in the summer');
  });
});

describe('persona pass: findings kept as tests', () => {
  it('refuses a reply about something else and accepts the model lines of every dialogue', async () => {
    const { onTopic } = await import('../src/engine/lang/dialogue');
    const keys = DIALOGUE_M4.find((l) => l.clip === 'dlg-m4-04')!.keys!;
    expect(onTopic('If I didn’t have to work, I’d travel for a year.', keys)).toBe(false);
    expect(onTopic('Yes, I would miss the sea and the people.', keys)).toBe(true);
    const { DIALOGUE } = await import('../src/blocks/en-b1/data');
    const { DIALOGUE_M1 } = await import('../src/blocks/en-b1/data-m1');
    const { DIALOGUE_M3 } = await import('../src/blocks/en-b1/data-m3');
    const all: unknown[] = [DIALOGUE, DIALOGUE_M1, DIALOGUE_M3, DIALOGUE_M4];
    for (const v of all) if (Array.isArray(v)) for (const l of v as { text?: string; keys?: string[] }[]) if (l && l.keys && l.text) expect(onTopic(l.text, l.keys), l.text).toBe(true);
  });

  it('keeps the apostrophe of I’d in the first-letter prompt', async () => {
    const { fadePrompt } = await import('../src/engine/lang/grade');
    expect(fadePrompt('I’d travel, I think.', [], 1)).toBe('I’… t…, I… t….');
  });

  it('catches wouldn’t after if', () => {
    expect(conditionalSlip('If I wouldn’t have to work, I’d travel for a year.')?.kind).toBe('wouldIf');
  });

  it('calls a lost ending and another form of the verb by their names', () => {
    const r = gradeDictation('We’d already eaten when they called.', 'We already ate when they call.');
    expect(r.ops.find((o) => 'word' in o && o.word === 'eaten')?.kind).toBe('form');
    expect(gradeDictation('If my sister lived nearer, she’d help me.', 'If my sister lived neer, she’d help me.').ops.find((o) => 'word' in o && o.word.startsWith('nearer'))?.kind).not.toBe('spelling');
  });

  it('flags a noun with two participles and no be in a process text', async () => {
    const { passiveWithoutBe } = await import('../src/engine/lang/grade');
    expect(passiveWithoutBe('First the code is reviewed. Then the container image built and pushed to the registry.')).toBe('the container image built and pushed');
    expect(passiveWithoutBe('Then the container image is built and pushed to the registry.')).toBeNull();
    expect(passiveWithoutBe('The lamps made here and sold abroad are expensive.')).toBeNull();
  });
});

describe('review round of 17.12.2026: findings kept as tests', () => {
  const line = (clip: string) => DIALOGUE_M4.find((l) => l.clip === clip)!.units!;

  it('leaves if meaning whether alone with an object or an adverb before it, and as if', () => {
    for (const s of ['I asked him if he would help me.', 'She asked me if I will be at home on Sunday.', 'I don’t know yet if I will have time.', 'She looked as if she would cry.', 'My mum asked me if I would come home.']) expect(conditionalSlip(s), s).toBeNull();
    expect(conditionalSlip('If I would have time, I’d go.')?.kind).toBe('wouldIf');
  });

  it('reads ’d before a past participle as had', () => {
    for (const s of ['If I’d chosen a different job, I’d be richer now.', 'If I’d driven, I would be there now.', 'If I’d forgotten her birthday, she’d be angry.']) expect(conditionalSlip(s), s).toBeNull();
  });

  it('catches the present after if with would for any verb after a pronoun', () => {
    for (const s of ['If I travel, I’d start in Brazil.', 'If I choose Italy, I’d live in Rome.', 'If I stay there for a year, I would learn Italian.', 'If I visit Japan, I would see temples.']) expect(conditionalSlip(s)?.kind, s).toBe('presentWould');
    expect(conditionalSlip('If I had a choice, I’d choose Rome.')).toBeNull();
    expect(conditionalSlip('If my best friend lived closer, we would meet every week.')).toBeNull();
  });

  it('does not read I’d as I had in the imagined condition of a dialogue reply', () => {
    expect(checkReply('If I travel, I’d start in Brazil.', line('dlg-m4-02'), 'conditional').ok).toBe(false);
    expect(checkReply('If I didn’t have to work, I’d travel for a year.', line('dlg-m4-02'), 'conditional').ok).toBe(true);
  });

  it('accepts an imagined part and a real plan in one sentence', () => {
    expect(conditionalSlip('I would live in Rome for a year, but if I have time next month, I’ll visit my aunt.')).toBeNull();
  });

  it('catches would and will after if with a noun phrase or there as the subject', () => {
    for (const s of ['If there would be more time, I would travel.', 'If my best friend would live closer, we would meet often.', 'If someone would ask me, I would say yes.']) expect(conditionalSlip(s)?.kind, s).toBe('wouldIf');
    expect(conditionalSlip('If there will be time, I will go.')?.kind).toBe('willIf');
  });

  it('reads contractions typed without an apostrophe', () => {
    expect(conditionalSlip('If I wouldnt have to work, I would travel.')?.kind).toBe('wouldIf');
    expect(checkReply('If I didnt have to work, Id travel for a year.', line('dlg-m4-02'), 'conditional').ok).toBe(true);
  });

  it('catches a past form after if with will or can for any verb', () => {
    for (const s of ['If my company offered me a job, I will take it.', 'If I bought a car, I will drive to the mountains.', 'If I lived in London, I can see my mum every weekend.']) expect(conditionalSlip(s)?.kind, s).toBe('pastWill');
    expect(conditionalSlip('If the shop is closed, we will go to the market.')).toBeNull();
  });

  it('leaves the polite if you would just… alone', () => {
    expect(conditionalSlip('If you would just wait here a moment, I’ll get the manager.')).toBeNull();
  });

  it('does not count could after wish as the result with would', () => {
    expect(checkWrite(WRITE_CHECK_M4, 'I travel to Japan because I love it and the food is very good there and the people are kind to me. I wish I could speak Japanese.').missing.some((u) => (u.label as { en: string }).en.startsWith('the result'))).toBe(true);
  });

  it('shows Emma’s story from the paragraph about London in the writing lesson', () => {
    const story = LESSONS_M4.find((l) => l.id.endsWith('writing-m4'))!.sections.find((s) => s.id === 'story') as { body?: { en: string }; text?: { en: string } };
    expect(JSON.stringify(story)).toContain('I’d see my mum every weekend');
  });

  it('cannot pass the check without the free answer', async () => {
    const { scoreExam } = await import('../src/engine/quiz/exam');
    const results = new Map(MODULE4_EXAM.tasks.map((x) => [x.id, x.kind === 'write' ? 0 : 1]));
    const s = scoreExam(MODULE4_EXAM, MODULE4_EXAM.tasks, results);
    expect(s.score).toBeGreaterThan(0.7);
    expect(s.passed).toBe(false);
    results.set('free', 0.25);
    expect(scoreExam(MODULE4_EXAM, MODULE4_EXAM.tasks, results).passed).toBe(true);
  });

  it('asks a prediction question in the real and the wish modes too', () => {
    const ids = (worldsScene.asks ?? []).map((a) => a.id);
    expect(ids).toContain('after-if-real-mum');
    expect(ids).toContain('after-wish-here');
  });

  it('counts the eleven questions of the check in its introduction', () => {
    expect(MODULE4_EXAM.tasks.filter((x) => x.kind === 'quiz')).toHaveLength(11);
    expect(MODULE4_EXAM.intro.ru).toContain('одиннадцати вопросов');
    expect(MODULE4_EXAM.intro.en).toContain('eleven');
  });

  it('keeps calques of the DevOps exam out of the English check page', () => {
    const src = readFileSync(join(__dirname, '../src/app/exam-page.ts'), 'utf8');
    for (const w of ['over the norm', 'Download the protocol', 'The exam is already passed', 'a new variant', 'goes into the protocol']) expect(src, w).not.toContain(w);
  });
});

describe('review round of 17.12.2026: interactives kept as tests', () => {
  const view = { narrow: false } as never;
  it('keeps the fact in the real world when the imagined one appears', () => {
    for (const mode of ['if', 'wish']) {
      const frames = runWorlds({ situation: 'portuguese', mode, likely: 'imagined' }, new Set());
      const objs = worldsScene.objects!(frames[frames.length - 1], view);
      const real = objs.find((o) => o.key === 'real')!;
      const stays = objs.find((o) => o.key === 'fact-stays')!;
      expect(stays.label, mode).toBe('I don’t speak Portuguese well.');
      expect(stays.x! + stays.w!, mode).toBeLessThanOrEqual(real.x! + real.w!);
    }
    const wish = runWorlds({ situation: 'portuguese', mode: 'wish' }, new Set());
    expect(worldsScene.objects!(wish[wish.length - 1], view).find((o) => o.key === 'flip')?.label).toBe('I speak Portuguese well.');
  });

  it('keeps one sentence when the switch turns a real possibility into an imagined one', () => {
    for (const sit of Object.keys(SITUATIONS) as WorldSituation[]) {
      const real = worldSentence(sit, 'real', 'if').split(',').slice(1).join(',').replace(/’ll|’d/g, '').trim();
      const imagined = worldSentence(sit, 'imagined', 'if').split(',').slice(1).join(',').replace(/’ll|’d/g, '').trim();
      expect(real, sit).toBe(imagined);
    }
  });

  it('hides wish before its lesson and starts a new situation from its first step', () => {
    const mode = worldsScene.knobs!.find((k) => k.id === 'mode')!;
    expect(mode.when!({ ifOnly: true })).toBe(false);
    expect(mode.when!({})).toBe(true);
    expect(worldsScene.jump!({ kind: 'param', id: 'situation', value: 'mum' } as never, [], {})).toBe(0);
  });

  it('says “2 раза” for the plays of a listening question', async () => {
    const { count } = await import('../src/core/i18n');
    setLang('ru');
    expect(count(2, ['раз', 'раза', 'раз'], ['time', 'times'])).toBe('2\u00a0раза');
    const src = readFileSync(join(__dirname, '../src/app/exam-page.ts'), 'utf8');
    expect(src).not.toContain("['раза', 'раз', 'раз']");
  });

  it('does not strike out the feedback of a phrasal verb put in the wrong place', () => {
    const css = readFileSync(join(__dirname, '../src/engine/lang/lang.css'), 'utf8');
    expect(css).toMatch(/\.lang-feedback\.lang-bad\s*\{[^}]*text-decoration:\s*none/);
  });

  it('shows sorting examples that do not give away the gap sentences', async () => {
    const { PHRASAL_M4, PHRASAL_SENTENCES_M4 } = await import('../src/blocks/en-b1/data-m4');
    const words = (x: string) => new Set(x.toLowerCase().replace(/[^a-z’' ]/g, '').split(' ').filter((w) => w.length > 3));
    for (const v of PHRASAL_M4) for (const sn of PHRASAL_SENTENCES_M4) {
      const a = words(v.example), b = words(sn.text);
      const shared = [...a].filter((w) => b.has(w)).length;
      expect(shared / Math.max(1, Math.min(a.size, b.size)), `${v.example} / ${sn.text}`).toBeLessThan(0.6);
    }
  });
});

describe('review round of 17.12.2026: persona findings kept as tests', () => {
  it('counts the full form of a contraction as heard in a dictation', () => {
    for (const [ref, typed] of [['If I had more time, I’d learn to play the guitar.', 'If I had more time, I would learn to play the guitar.'], ['If my sister lived nearer, she’d help me with the kids.', 'If my sister lived nearer, she would help me with the kids.'], ['We’d already eaten when they called.', 'We had already eaten when they called.']]) {
      const r = gradeDictation(ref, typed);
      expect(r.counts.extra + r.counts.wrong, typed).toBe(0);
    }
  });

  it('calls a gap without its apostrophe a spelling slip', async () => {
    const { checkGap } = await import('../src/engine/lang/grade');
    expect(checkGap('Id', 'I’d', ['I\'d', 'I would'])).toBe('typo');
    expect(checkGap('wouldnt', 'wouldn’t')).toBe('typo');
  });
});

describe('review round of 17.12.2026: Natalya’s findings kept as tests', () => {
  it('leaves a real condition with a noun subject and will in the result alone', () => {
    for (const x of ['If my boss agrees, I will present it.', 'I will start a course online, and if my manager agrees, I will try to work one week from another city.']) expect(conditionalSlip(x), x).toBeNull();
    expect(conditionalSlip('If my best friend would live closer, we would meet often.')?.kind).toBe('wouldIf');
  });
});

describe('review round of 17.12.2026: Galina’s findings kept as tests', () => {
  it('accepts study as well as learn and explains won', () => {
    const src = JSON.stringify(LESSONS_M4.find((l) => l.id.endsWith('second-conditional')));
    expect(src).toContain('would study');
    expect(src).toContain('not winned');
  });
});

describe('review round of 17.12.2026: Denis’s findings kept as tests', () => {
  it('reads an adverb between the subject and the verb after if', () => {
    for (const x of ['If I suddenly had a whole free month, I would go to Japan.', 'If you suddenly had a free month, what would you do?', 'If I really wanted it, I’d do it.']) expect(conditionalSlip(x), x).toBeNull();
    expect(conditionalSlip('If I suddenly have a free month, I would go to Japan.')?.kind).toBe('presentWould');
  });
});

describe('review round of 17.12.2026: Igor’s findings kept as tests', () => {
  it('tells wish + past form from wish + would and explains the past form as distance', () => {
    const wish = JSON.stringify(LESSONS_M4.find((l) => l.id.endsWith('.wish') || l.id === 'wish'));
    expect(wish).toContain('I wish you would call more often');
    const sc = JSON.stringify(LESSONS_M4.find((l) => l.id.endsWith('second-conditional')));
    expect(sc).toContain('moves an event away from the speaker');
  });
});

describe('review round of 17.12.2026: Kamila’s findings kept as tests', () => {
  it('asks for the form the example needs on a production card', async () => {
    const { gapForm } = await import('../src/engine/lang/lexicon');
    const { PHRASAL_WORDS_M4 } = await import('../src/blocks/en-b1/data-m4');
    expect(gapForm(PHRASAL_WORDS_M4.find((w) => w.word === 'come up with')!)).toBe('came up with');
  });

  it('refuses a reply about something else that only shares a common word', async () => {
    const { onTopic } = await import('../src/engine/lang/dialogue');
    const keys = DIALOGUE_M4.find((l) => l.clip === 'dlg-m4-12')!.keys!;
    expect(onTopic('I’d buy a new laptop first.', keys)).toBe(false);
    expect(onTopic('I’d take her up to the castle.', keys)).toBe(true);
  });

  it('does not count a role-play without the trained forms', async () => {
    const { pastedReplies } = await import('../src/engine/trainers/scenario');
    const { WHATIF_SCENARIO } = await import('../src/blocks/en-b1/data-m4');
    const test = (text: string) => { const plain = pastedReplies(text, 'Sophie').join('\n').toLowerCase().replace(/[’‘]/g, "'"); return WHATIF_SCENARIO.selfNeeds!.every((n) => n.re.test(plain)); };
    expect(test('Maybe travel.\nMaybe Lisbon, I like it.\nI dont know, maybe more free time.')).toBe(false);
    expect(test('Sophie: What would you do if you didn’t have to work?\nIf I didn’t have to work, I’d travel.\nI’d live in Lisbon because I love the light.\nI wish I had more free time.')).toBe(true);
    expect(test('Sophie: If you could, would you move?\nYes, maybe.\nMaybe Lisbon.\nI like the sea.')).toBe(false);
  });
});

describe('owner’s decision of 17.12.2026: B1 quiz explanations in the interface language', () => {
  it('gives every B1 question a Russian explanation for the Russian interface and keeps the English one', async () => {
    const { LESSONS } = await import('../src/blocks/en-b1/lessons');
    const { LESSONS_M1, MODULE1_EXAM } = await import('../src/blocks/en-b1/lessons-m1');
    const { LESSONS_M3, MODULE3_EXAM } = await import('../src/blocks/en-b1/lessons-m3');
    const { LESSONS_M5, MODULE5_EXAM } = await import('../src/blocks/en-b1/lessons-m5');
    const { LESSONS_M6, MODULE6_EXAM } = await import('../src/blocks/en-b1/lessons-m6');
    const m2 = await import('../src/blocks/en-b1/lessons');
    const items: { id: string; explain?: { ru: string; en: string }; options?: { why?: { ru: string; en: string } }[] }[] = [];
    const fromLessons = (ls: { sections: { kind: string; items?: unknown[] }[] }[]) => ls.forEach((l) => l.sections.forEach((s) => { if (s.kind === 'quiz') items.push(...(s.items as never[])); }));
    [LESSONS, LESSONS_M1, LESSONS_M3, LESSONS_M4, LESSONS_M5, LESSONS_M6].forEach((ls) => fromLessons(ls as never));
    const exams = [MODULE1_EXAM, MODULE3_EXAM, MODULE4_EXAM, MODULE5_EXAM, MODULE6_EXAM, ...Object.values(m2).filter((v) => (v as { tasks?: unknown }).tasks)];
    for (const e of exams as { tasks: { kind: string; item?: unknown }[] }[]) for (const x of e.tasks) if (x.kind === 'quiz') items.push(x.item as never);
    expect(items.length).toBeGreaterThan(140);
    const ids = new Set<string>();
    for (const q of items) {
      expect(ids.has(q.id), `duplicate id ${q.id}`).toBe(false);
      ids.add(q.id);
      const texts = [q.explain, ...(q.options ?? []).map((o) => o.why)].filter(Boolean) as { ru: string; en: string }[];
      for (const x of texts) {
        expect(x.ru, `${q.id}: ${x.en}`).toMatch(/[а-яё]/i);
        expect(x.en, q.id).not.toMatch(/[а-яё]/i);
      }
    }
  });
});
