// @vitest-environment jsdom
// Re-check round of 24.12.2026 on the Cozystack courses (cozystack/reviews/round-2026-12-24-recheck):
// fixes in the quiz grader, one check per finding.

import { describe, expect, it } from 'vitest';
import { setLang, t } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import type { FillCommandItem } from '../src/core/types';
import { gradeFill, sameCommand, shellWords } from '../src/engine/quiz/grade';

describe('ЗАД-11/2: a patch is graded by its parsed JSON', () => {
  const patch = () => registry.quiz.get('cozy.q.c1-doors-patch') as FillCommandItem;

  it('refuses a patch that is not JSON and says why', async () => {
    setLang('ru');
    for (const wrong of [`'{spec:{resourcesPreset:t1.small}}'`, `{"spec":{"resourcesPreset":"t1.small"}}`, `'{"spec":{"resourcesPreset":"t1.small"}'`]) {
      const g = await gradeFill(patch(), wrong);
      expect(g.correct, wrong).toBe(false);
    }
    const g = await gradeFill(patch(), `'{spec:{resourcesPreset:t1.small}}'`);
    expect(t(g.reason!)).toContain('не разбирается как JSON');
  });

  it('accepts valid JSON with any spacing, key order or shell quoting', async () => {
    for (const right of [
      `'{"spec":{"resourcesPreset":"t1.small"}}'`,
      `'{"spec" : {"resourcesPreset" : "t1.small"}}'`,
      `'{\n  "spec": {\n    "resourcesPreset": "t1.small"\n  }\n}'`,
      `"{\\"spec\\": {\\"resourcesPreset\\": \\"t1.small\\"}}"`,
    ]) expect((await gradeFill(patch(), right)).correct, right).toBe(true);
    expect((await gradeFill(patch(), `'{"spec":{"resourcesPreset":"t1.medium"}}'`)).correct).toBe(false);
  });

  it('compares JSON by value, other words literally', () => {
    expect(sameCommand(`kubectl patch x -p '{"a":1,"b":{"c":[1,2]}}'`, `kubectl patch x -p '{ "b": {"c": [1, 2]}, "a": 1 }'`)).toBe(true);
    expect(sameCommand(`kubectl patch x -p '{"a":1}'`, `kubectl patch x -p '{"a":"1"}'`)).toBe(false);
    expect(sameCommand(`kubectl get pods -o jsonpath='{.items[0]}'`, `kubectl get pods -o jsonpath="{.items[0]}"`)).toBe(true);
    expect(shellWords(`a 'b c' "d\\"e" f\\ g`)).toEqual(['a', 'b c', 'd"e', 'f g']);
    expect(shellWords(`a 'b`)).toBeUndefined();
  });
});

describe('every fill-command answer still grades as correct', () => {
  it('accepts each listed answer of each item without a check', async () => {
    setLang('en');
    let n = 0;
    for (const item of registry.quiz.values()) {
      if (item.kind !== 'fill-command' || item.check) continue;
      for (const a of item.answers ?? []) {
        expect((await gradeFill(item, a)).correct, `${item.id}: ${a}`).toBe(true);
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
});
