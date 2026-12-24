// Spaced review (engine/quiz/fsrs.ts) asks a concept through a quiz item that
// lists it in `concepts`, and skips a concept with nothing to ask. Every
// concept of C1 modules 7–12 needs at least two differently worded items, so
// a review does not show the same question again and again (review round
// 23.12, МЕТ-14/1).

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { M7_CONCEPTS } from '../src/blocks/cozystack/c1/m7';
import { M8_CONCEPTS } from '../src/blocks/cozystack/c1/m8';
import { M9_CONCEPTS } from '../src/blocks/cozystack/c1/m9';
import { M10_CONCEPTS } from '../src/blocks/cozystack/c1/m10';
import { M11_CONCEPTS } from '../src/blocks/cozystack/c1/m11';
import { M12_CONCEPTS } from '../src/blocks/cozystack/c1/m12';

describe('C1 modules 7–12: review questions per concept', () => {
  it('gives every concept at least two quiz items', () => {
    const count = new Map<string, number>();
    for (const q of registry.quiz.values()) for (const c of q.concepts ?? []) count.set(c, (count.get(c) ?? 0) + 1);
    const thin = [...M7_CONCEPTS, ...M8_CONCEPTS, ...M9_CONCEPTS, ...M10_CONCEPTS, ...M11_CONCEPTS, ...M12_CONCEPTS]
      .map((c) => `${c.id}: ${count.get(c.id) ?? 0}`)
      .filter((line) => Number(line.split(': ')[1]) < 2);
    expect(thin).toEqual([]);
  });
});
