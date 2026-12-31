// Learner text of the linear algebra modules (13-15) carries no raw LaTeX where the page does not
// typeset it: choice questions are never typeset, and text sections only in lessons with math: true.
// Rule 6 of the beginner check of 31.12.2026.
import { describe, expect, it } from 'vitest';
import { M13_LESSONS } from '../src/blocks/csmath/m13';
import { M14_LESSONS } from '../src/blocks/csmath/m14';
import { M15_LESSONS } from '../src/blocks/csmath/m15';
import { M16_LESSONS } from '../src/blocks/csmath/m16';

const TEX = /\$[^$\n]+\$|\\(frac|dfrac|cdot|setminus|hat|mathbf|operatorname|begin|times|top|sqrt|imath|jmath|ldots|dots)\b/;
const strings = (x: unknown, out: string[] = []): string[] => {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const v of x) strings(v, out);
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k !== 'id' && k !== 'concepts') strings(v, out);
  return out;
};

describe('no raw LaTeX in untypeset learner text of modules 13-15', () => {
  for (const lesson of [...M13_LESSONS, ...M14_LESSONS, ...M15_LESSONS, ...M16_LESSONS]) {
    it(lesson.id, () => {
      const bad: string[] = [];
      for (const s of lesson.sections as { kind: string; items?: unknown[] }[]) {
        if (s.kind === 'quiz') {
          for (const it of s.items ?? []) {
            if (typeof it === 'object' && it && (it as { kind?: string }).kind === 'math') continue;
            for (const str of strings(it)) if (TEX.test(str)) bad.push(`quiz: ${str.slice(0, 120)}`);
          }
        } else if ((s.kind === 'text' || s.kind === 'callout') && !lesson.math) {
          for (const str of strings(s)) if (TEX.test(str)) bad.push(`${s.kind}: ${str.slice(0, 120)}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});
