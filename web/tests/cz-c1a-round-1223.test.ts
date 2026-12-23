// Review round 23.12.2026, stream c1a (C1 modules 1–6): the review queue and the level check.
// r02b МЕТ-14/1: a concept of modules 1–6 comes back in review with at least two different
// questions. r02b МЕТ-12/1: the C1 block has a level check with questions from every module,
// so a passed check does not credit a module it never asked about.

import { describe, expect, it } from 'vitest';
import { M1_CONCEPTS, M1_QUIZ } from '../src/blocks/cozystack/c1/m1';
import { M2_CONCEPTS, M2_QUIZ } from '../src/blocks/cozystack/c1/m2';
import { M3_CONCEPTS, M3_QUIZ } from '../src/blocks/cozystack/c1/m3';
import { M4_CONCEPTS, M4_QUIZ } from '../src/blocks/cozystack/c1/m4';
import { M5_CONCEPTS, M5_QUIZ } from '../src/blocks/cozystack/c1/m5';
import { M6_CONCEPTS, M6_QUIZ } from '../src/blocks/cozystack/c1/m6';
import { C1_BLOCK, C1_MODULES, C1_QUIZ } from '../src/blocks/cozystack/c1';

describe('C1 modules 1–6: every concept has at least two review questions', () => {
  const bank = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...C1_QUIZ];
  for (const c of [...M1_CONCEPTS, ...M2_CONCEPTS, ...M3_CONCEPTS, ...M4_CONCEPTS, ...M5_CONCEPTS, ...M6_CONCEPTS]) {
    it(c.id, () => {
      const ids = new Set(bank.filter((q) => q.concepts?.includes(c.id)).map((q) => q.id));
      expect(ids.size, [...ids].join(', ')).toBeGreaterThanOrEqual(2);
    });
  }
});

describe('C1 level check', () => {
  const tasks = C1_BLOCK.placement;
  it('offers Intermediate and Experienced with questions from every module', () => {
    for (const level of ['intermediate', 'experienced'] as const) {
      const mine = tasks.filter((t) => t.level === level);
      expect(mine.length, level).toBeGreaterThanOrEqual(C1_MODULES.length);
      for (let m = 1; m <= C1_MODULES.length; m++) expect(mine.some((t) => t.id.includes(`.m${m}`)), `${level} m${m}`).toBe(true);
      expect(mine.some((t) => t.key), level).toBe(true);
    }
  });
  it('gives placement items ids of their own and keeps their concepts', () => {
    const ids = tasks.map((t) => (t.kind === 'quiz' ? t.item.id : t.id));
    expect(new Set(ids).size).toBe(ids.length);
    const lesson = new Set(C1_QUIZ.map((q) => q.id));
    for (const t of tasks) {
      expect(t.kind).toBe('quiz');
      if (t.kind !== 'quiz') continue;
      expect(lesson.has(t.item.id), t.item.id).toBe(false);
      expect(t.concepts.length, t.id).toBeGreaterThan(0);
    }
  });
});
