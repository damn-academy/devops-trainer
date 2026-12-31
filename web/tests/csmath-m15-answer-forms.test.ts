// Answer forms of module 15 (rule 5 of the beginner check of 31.12.2026): a vector, a pair and a
// matrix are accepted with commas, semicolons, spaces and brackets. Forms the shared engine rejects
// today are listed in the log of the package for the engine agent, not here.
import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../src/engine/mathcheck/check';
import type { MathSpec } from '../src/engine/mathcheck/spec';

const ok = async (spec: MathSpec, text: string) => (await checkAnswer(spec, text)).pass;

describe('module 15 answer forms', () => {
  const vec = { type: 'vector', value: ['2', '2', '2'] } as unknown as MathSpec;
  const pair = { type: 'tuple', value: ['2/3', '1'] } as unknown as MathSpec;
  for (const form of ['(2, 2, 2)', '(2; 2; 2)', '2, 2, 2', '[2, 2, 2]', '(2,2,2)'])
    it(`a vector as ${form}`, async () => expect(await ok(vec, form)).toBe(true));
  for (const form of ['(2/3, 1)', '(2/3; 1)', '2/3, 1'])
    it(`a pair as ${form}`, async () => expect(await ok(pair, form)).toBe(true));
  const mat = { type: 'matrix', value: [['4/5', '2/5'], ['2/5', '1/5']] } as unknown as MathSpec;
  for (const form of ['4/5, 2/5; 2/5, 1/5', '4/5 2/5; 2/5 1/5', '[[4/5, 2/5], [2/5, 1/5]]', '(4/5, 2/5), (2/5, 1/5)'])
    it(`a projection matrix as ${form}`, async () => expect(await ok(mat, form)).toBe(true));
});
