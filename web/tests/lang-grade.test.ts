import { describe, expect, it } from 'vitest';
import { summarise, wer } from '../src/engine/lang/bench-model';
import { parseGaps } from '../src/engine/lang/gaps';
import { checkGap, checkReply, checkTyped, editDistance, fadePrompt, gradeDictation, isTypo, sameLemma } from '../src/engine/lang/grade';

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
