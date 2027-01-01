// The living models of csintro module 3 «Кодирование всего»: their pure
// run functions, checked against what Python and the standards say.

import { describe, expect, it } from 'vitest';
import { decodeBytes, encodeCp } from '../src/blocks/csintro/m03/models/codec';
import { encoderRun, mojibake } from '../src/blocks/csintro/m03/models/encoder';
import { picture, posterize, rawBytes, runs, SIZE } from '../src/blocks/csintro/m03/models/pixels';
import { aliasOf, outcome, quantize, sampleTone, samplingRun } from '../src/blocks/csintro/m03/models/sampling';
import { analyse, cut, gapAt } from '../src/blocks/csintro/m03/models/float32';
import { codedBits, codesOf, huffmanSteps, lengths } from '../src/blocks/csintro/m03/models/huffman';
import { channelRun, hammingEncode, syndrome, transmit } from '../src/blocks/csintro/m03/models/channel';
import { averages, guessRun, letterGame, numberGame } from '../src/blocks/csintro/m03/models/guess';

describe('the encoding machine', () => {
  it('encodes like Python', () => {
    expect(encodeCp(0x41f, 'utf8')).toEqual([0xd0, 0x9f]);
    expect(encodeCp(0x65e5, 'utf8')).toEqual([0xe6, 0x97, 0xa5]);
    expect(encodeCp(0x1f68b, 'utf8')).toEqual([0xf0, 0x9f, 0x9a, 0x8b]);
    expect(encodeCp(0x1f68b, 'utf16')).toEqual([0x3d, 0xd8, 0x8b, 0xde]);
    expect(encodeCp(0x451, 'cp1251')).toEqual([0xb8]);
    expect(encodeCp(0xfc, 'cp1252')).toEqual([0xfc]);
    expect(encodeCp(0x41f, 'ascii')).toBeNull();
  });
  it('turns UTF-8 bytes read as Windows-1251 or -1252 into the classic mojibake', () => {
    const b = [...'Привет'].flatMap((c) => encodeCp(c.codePointAt(0)!, 'utf8')!);
    expect(decodeBytes(b, 'cp1251')).toBe('РџСЂРёРІРµС‚');
    expect(decodeBytes(b, 'cp1252')).toBe('ÐŸÑ€Ð¸Ð²ÐµÑ‚');
    expect(decodeBytes(b, 'utf8')).toBe('Привет');
  });
  it('steps one character per frame and ends with the reader', () => {
    const f = encoderRun({ text: 'Привет', enc: 'utf8', readAs: 'cp1251' });
    expect(f).toHaveLength(7);
    expect(f[0].caption.ru).toContain('«П»');
    expect(mojibake(f)).toBe('garbled');
    expect(mojibake(encoderRun({ text: 'Привет', enc: 'utf8', readAs: 'same' }))).toBe('same');
    expect(mojibake(encoderRun({ text: 'Привет', enc: 'ascii', readAs: 'same' }))).toBe('lost');
  });
  it('in the 8-bit set of lesson 3.1 writes a byte as a decimal number and garbles Windows-1251 read as Windows-1252', () => {
    const f = encoderRun({ text: 'Привет', set: 'eight', enc8: 'cp1251', read8: 'cp1252' });
    expect(f[0].caption.ru).toContain('207');
    expect(f[0].caption.ru).not.toContain('U+');
    expect(f[f.length - 1].state.read).toBe('Ïðèâåò');
    expect(mojibake(encoderRun({ text: 'Hello!', set: 'eight', enc8: 'ascii', read8: 'same' }))).toBe('same');
    expect(mojibake(encoderRun({ text: 'Привет', set: 'eight', enc8: 'ascii', read8: 'same' }))).toBe('lost');
  });
});

describe('the pixel loupe', () => {
  it('has a 32 × 32 picture, posterises and counts the bytes', () => {
    const img = picture({ bits: 8 });
    expect(img).toHaveLength(SIZE);
    expect(img.every((r) => r.length === SIZE)).toBe(true);
    expect(posterize(200, 1)).toBe(255);
    expect(posterize(100, 1)).toBe(0);
    expect(rawBytes(8)).toBe(3072);
    expect(rawBytes(4)).toBe(1536);
  });
  it('finds long runs in the sky and short ones in the noise', () => {
    expect(runs(picture({})[0])).toHaveLength(1);
    expect(runs(picture({ picture: 'noise' })[0]).length).toBeGreaterThan(28);
  });
});

describe('sound digitising', () => {
  it('quantises to 2^bits levels and folds a slow wave below twice the frequency', () => {
    expect(new Set(sampleTone(440, 44100, 2).map((s) => s.q)).size).toBeLessThanOrEqual(4);
    expect(quantize(1, 3)).toBe(1);
    expect(Math.abs(aliasOf(440, 600))).toBe(160);
    expect(outcome({ freq: 440, rate: 600, bits: 8 })).toBe('alias');
    expect(outcome({ freq: 440, rate: 8000, bits: 3 })).toBe('crackle');
    expect(outcome({ freq: 1000, rate: 1500, bits: 16 })).toBe('alias');
    expect(samplingRun({}).map((f) => f.id)).toEqual(['wave', 'samples', 'levels', 'rebuilt']);
  });
});

describe('floating point', () => {
  it('stores the nearest binary32 number and its exact value', () => {
    const a = analyse('0.1')!;
    expect(a.sign).toBe(0);
    expect(a.exp).toBe(123);
    expect(a.exact).toBe('0.100000001490116119384765625');
    expect(a.error).toBe('0.000000001490116119384765625');
    expect(a.binary.ends).toBe(false);
    expect(analyse('0.5')!.error).toBe('0');
    expect(analyse('16777217')!.exact).toBe('16777216');
    expect(gapAt(24)).toBe(2);
    expect(cut('0.100000001490116119384765625', 5)).toBe('0.10000…');
  });
});

describe('the Huffman tree', () => {
  it('builds an optimal code and the break makes it longer', () => {
    const { pools } = huffmanSteps('abracadabra');
    const codes = codesOf(pools[pools.length - 1][0]);
    expect(codedBits('abracadabra', codes)).toBe(23);
    const vals = Object.values(codes);
    for (const a of vals) for (const b of vals) if (a !== b) expect(b.startsWith(a)).toBe(false);
    const l = lengths('abracadabra');
    expect(l.heavy).toBeGreaterThan(l.right);
  });
});

describe('the noisy channel', () => {
  it('fixes any single flip and miscorrects two', () => {
    for (let w = 0; w < 16; w++) {
      const c = hammingEncode([3, 2, 1, 0].map((k) => (w >> k) & 1));
      expect(syndrome(c).pos).toBe(0);
      for (let i = 0; i < 7; i++) {
        expect(transmit(w, 'hamming', 1 << i).verdict).toBe('fixed');
        expect(transmit(w, 'parity', 1 << Math.min(i, 4)).verdict).toBe('detected');
      }
      expect(transmit(w, 'hamming', 0b11).verdict).toBe('miscorrected');
    }
    expect(transmit(5, 'none', 1).verdict).toBe('undetected');
    expect(channelRun({ mode: 'hamming', word: 11, flips: 4 }).map((f) => f.id)).toEqual(['send', 'noise', 'check', 'fix']);
  });
});

describe('guess the number', () => {
  it('finds any number in six middle questions and the smart letter strategy reaches the entropy', () => {
    for (const s of [1, 37, 64]) {
      let lo = 1, hi = 64;
      const xs: number[] = [];
      while (lo < hi) { const x = Math.floor((lo + hi - 1) / 2); xs.push(x); const q = numberGame(s, xs).at(-1)!; lo = q.lo; hi = q.hi; }
      expect(xs).toHaveLength(6);
      expect(lo).toBe(s);
    }
    const a = averages();
    expect(a.equal).toBe(3);
    expect(a.smart).toBeCloseTo(a.entropy, 9);
    expect(letterGame(0, true)).toHaveLength(1);
    expect(guessRun({ mode: 'letter', letter: 2, strategy: 'smart' }).at(-1)!.id).toBe('avg');
  });
});
