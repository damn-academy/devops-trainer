import { describe, expect, it } from 'vitest';
import { summarise, wer } from '../src/engine/lang/bench-model';
import { parseGaps } from '../src/engine/lang/gaps';
import { bareStoryVerb, checkGap, checkReply, checkTyped, editDistance, fadePrompt, gradeDictation, isTypo, sameLemma } from '../src/engine/lang/grade';
import { DIALOGUE } from '../src/blocks/en-b1/data';

describe('dictation grader', () => {
  const ref = 'The train had already left, so I had to wait for the next one.';

  it('passes an exact copy and ignores case away from the start and proper nouns', () => {
    const r = gradeDictation(ref, 'The train had already left, so I had to wait for the next one.');
    expect(r.passed).toBe(true);
    expect(r.accuracy).toBe(1);
    expect(r.ops.every((o) => o.kind === 'ok')).toBe(true);
  });

  it('classifies a typo as spelling, another form of the verb as a wrong form', () => {
    const r = gradeDictation(ref, 'The train has alredy left, so I had to wait for the next one.');
    expect(r.ops.find((o) => o.kind === 'form')).toMatchObject({ word: 'had', typed: 'has' });
    expect(r.ops.find((o) => o.kind === 'spelling')).toMatchObject({ word: 'already', typed: 'alredy' });
    expect(r.passed).toBe(false);
    expect(r.counts).toMatchObject({ form: 1, spelling: 1, missing: 0, extra: 0 });
  });

  it('finds a missing weak form and an extra word', () => {
    const r = gradeDictation('I was waiting on the platform when I heard the announcement.', 'I waiting on the platform when I heard the the announcement.');
    expect(r.ops.filter((o) => o.kind === 'missing').map((o) => o.kind === 'missing' && o.word)).toEqual(['was']);
    expect(r.counts.extra).toBe(1);
  });

  it('counts a missing comma as punctuation but still passes the words', () => {
    const r = gradeDictation(ref, 'The train had already left so I had to wait for the next one.');
    expect(r.counts.punctuation).toBe(1);
    expect(r.passed).toBe(true);
  });

  it('marks an unrelated word as another word', () => {
    const r = gradeDictation('my phone battery died', 'my phone battery broke');
    expect(r.ops.at(-1)).toMatchObject({ kind: 'wrong', word: 'died', typed: 'broke' });
  });

  it('knows irregular forms and regular endings, and tells typos from other words', () => {
    expect(sameLemma('went', 'go')).toBe(true);
    expect(sameLemma('waited', 'waiting')).toBe(true);
    expect(sameLemma('train', 'rain')).toBe(false);
    expect(isTypo('platfrom', 'platform')).toBe(true);
    expect(isTypo('cat', 'car')).toBe(false);
    expect(editDistance('ab', 'ba')).toBe(1);
  });
});

describe('listening gaps', () => {
  it('parses gaps with variants', () => {
    expect(parseGaps('the train [had|’d] just left')).toEqual(['the train ', { answer: 'had', variants: ['’d'] }, ' just left']);
  });
  it('accepts the answer, variants and case, flags typos', () => {
    expect(checkGap(' Had ', 'had')).toBe('ok');
    expect(checkGap("'d", 'had', ['’d'])).toBe('ok');
    expect(checkGap('were', 'was')).toBe('wrong');
    expect(checkGap('anouncement', 'announcement')).toBe('typo');
  });
});

describe('dialogue replies', () => {
  const units = [{ label: 'past perfect', any: ['had given', 'had already given'] }, { label: 'by the time / when', any: ['by the time', 'when'] }];
  it('accepts any order and contractions', () => {
    expect(checkReply("When we got there, they'd given our room away.", units).ok).toBe(true);
    expect(checkReply('The hotel had already given our room to someone else by the time we arrived', units).ok).toBe(true);
  });
  it('names the missing unit', () => {
    const r = checkReply('When we arrived, the hotel gave our room to someone else.', units);
    expect(r.ok).toBe(false);
    expect(r.missing.map((u) => u.label)).toEqual(['past perfect']);
  });
  const line = (clip: string) => DIALOGUE.find((l) => l.clip === clip)!.units!;
  it('accepts natural answers in other words (review of 09.12.2026)', () => {
    expect(checkReply('It was really great, thanks, but it didn’t start very well', line('dlg-02')).ok).toBe(true);
    expect(checkReply('It was really nice, thanks, though it didn’t start very well', line('dlg-02')).ok).toBe(true);
    expect(checkReply('We had a lovely time, although the first day was awful', line('dlg-02')).ok).toBe(true);
    expect(checkReply('Our plane was two hours late, so we missed the last train', line('dlg-04')).ok).toBe(true);
    expect(checkReply("The best bit was climbing Arthur's Seat — we'd just sat down at the top when the sun broke through", line('dlg-10')).ok).toBe(true);
    expect(checkReply('We were sitting on a bench when the sun came out', line('dlg-10')).ok).toBe(true);
    expect(checkReply("We got a taxi. When we arrived, they'd given our room away", line('dlg-06')).ok).toBe(true);
    expect(checkReply("You should go! I'll show you my photos", line('dlg-12')).ok).toBe(true);
  });
  it('rejects broken grammar and a missing structure', () => {
    const r = checkReply('it was good but start bad', line('dlg-02'));
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.bareVerb).toBe('start');
    expect(checkReply('So we sat in the park', line('dlg-10')).ok).toBe(false);
    expect(checkReply('When we arrived the hotel gave our room to someone', line('dlg-06')).ok).toBe(false);
    expect(checkReply('Yes, so', line('dlg-04')).ok).toBe(false);
  });
  it('marks a reply that misses only one unit as near', () => {
    const r = checkReply('When we arrived the hotel gave our room to someone, so we took a taxi', line('dlg-06'));
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.near).toBe(true);
  });
  it('finds a bare present verb after a subject, not after did not or to', () => {
    expect(bareStoryVerb('it start bad')).toBe('start');
    expect(bareStoryVerb("it didn't start well")).toBeNull();
    expect(bareStoryVerb('we decided to walk')).toBeNull();
  });
  it('fades the prompt over three rounds', () => {
    expect(fadePrompt('We took a taxi in the end.', ['taxi', 'in the end'], 0)).toBe('taxi · in the end');
    expect(fadePrompt('We took a taxi in the end.', [], 1)).toBe('W… t… a… t… i… t… e….');
    expect(fadePrompt('We took a taxi.', ['taxi'], 2)).toBe('');
  });
});

describe('typed answers', () => {
  it('accepts forms and one typo per word, not another word', () => {
    expect(checkTyped('Set off', ['set off'])).toBe('ok');
    expect(checkTyped('sett off', ['set off'])).toBe('wrong'); // three letters: no typo allowed
    expect(checkTyped('brok down', ['broke down'])).toBe('typo');
    expect(checkTyped('broke up', ['broke down'])).toBe('wrong');
    expect(checkTyped('', ['x'])).toBe('wrong');
  });
});

describe('benchmark maths', () => {
  it('computes word error rate', () => {
    expect(wer('I was waiting on the platform.', 'i was waiting on the platform')).toBe(0);
    expect(wer('a b c d', 'a x c')).toBe(0.5);
  });
  it('summarises a run without the warm-up clip', () => {
    const s = summarise({ model: 'm', device: 'wasm', dtype: 'q8', loadMs: 1, clips: [
      { clip: 'a', audioSeconds: 4, ms: 9000, text: '', wer: 1 },
      { clip: 'b', audioSeconds: 4, ms: 2000, text: '', wer: 0 },
      { clip: 'c', audioSeconds: 6, ms: 3000, text: '', wer: 0.1 },
    ] });
    expect(s.rtf).toBeCloseTo(0.5);
    expect(s.wer).toBeCloseTo(0.05);
    expect(s.clips).toBe(2);
  });
});

describe('written gaps and review wording', () => {
  it('says how many days in Russian and English', async () => {
    const { inDays } = await import('../src/engine/lang/vocab');
    const { setLang } = await import('../src/core/i18n');
    setLang('ru');
    expect([1, 3, 5, 21, 22, 11].map(inDays)).toEqual(['через 1 день', 'через 3 дня', 'через 5 дней', 'через 21 день', 'через 22 дня', 'через 11 дней']);
    setLang('en');
    expect([1, 3].map(inDays)).toEqual(['in 1 day', 'in 3 days']);
    setLang('ru');
  });
  it('treats used and use as one word in dictation', () => {
    const r = gradeDictation('We used to travel by coach.', 'We use to travel by coach.');
    expect(r.counts.form).toBe(1);
    expect(r.counts.spelling).toBe(0);
  });
});
