// Shared helpers of the traditional models (package P1). Not a model file:
// it exports no ModelDef. Steps are written with paper references (corners,
// edge points, paper points), which follow the paper through every fold, so
// a step means the same thing whatever the frame of the diagram is.

import { bi } from '../../../../core/i18n';
import type { Mistake, Op, OriginDef, StepDef } from '../../../../engine/fold/types';

/** √2 − 1 = tan 22.5°: where a kite crease from a corner meets the far edge of the square. */
export const T22 = Math.SQRT2 - 1;

/** A step: the operations, the instruction in both languages, what to check, and the typical mistakes. */
export function st(d: Op | Op[], say: [string, string], check?: [string, string], mistakes?: [Op | Op[], string, string][], extra: Partial<StepDef> = {}): StepDef {
  return {
    do: Array.isArray(d) ? d : [d],
    say: bi(say[0], say[1]),
    ...(check ? { check: bi(check[0], check[1]) } : {}),
    ...(mistakes?.length ? { mistakes: mistakes.map(([m, ru, en]): Mistake => ({ do: Array.isArray(m) ? m : [m], why: bi(ru, en) })) } : {}),
    ...extra,
  };
}

/** The origin of a traditional model: the note says what the sources show. */
export const traditional = (ru: string, en: string, sources: string[]): OriginDef => ({ kind: 'traditional', note: bi(ru, en), sources: ['gilad-traditional', ...sources] });
