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
    expect(worldSentence('mum', 'real', 'if')).toBe('If she comes in May, we’ll show her the tile workshop.');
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
    expect(wish[wish.length - 1].caption.en).toContain('free weekend');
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
