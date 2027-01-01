// The proof kit of the number theory modules 5 and 6, copied from the m04
// helper: a proof is written once as lines with the lines each rests on and
// a justification, and `both()` turns it into blocks with distractors and
// into numbered steps. Module 6 imports it as well.

import { bi, type Bi } from '../../../core/i18n';
import type { BlocksProblem } from '../../../engine/proofsteps/blocks';
import type { JustKind, StepAnswer, StepsProblem } from '../../../engine/proofsteps/steps';
import type { ProofCase } from '../shared';

export interface Line {
  id: string;
  text: Bi;
  need?: string[];
  by?: JustKind;
  ref?: string;
  group?: string;
}
export interface Distractor { id: string; text: Bi; why: Bi }
export interface Kit {
  defs?: { id: string; text: Bi }[];
  lemmas?: { id: string; text: Bi }[];
  rules?: { id: string; text: Bi }[];
  ih?: string;
}

export function both(id: string, statement: Bi, lines: Line[], distractors: Distractor[], kit: Kit = {}): { blocks: ProofCase; steps: ProofCase } {
  const goal = lines[lines.length - 1].id;
  const blocks: BlocksProblem = {
    id: `${id}-blocks`,
    statement,
    goal,
    blocks: [
      ...lines.map((l) => ({ id: l.id, text: l.text, ...(l.need?.length ? { need: l.need.length === 1 ? l.need[0] : { all: l.need } } : {}), ...(l.group ? { group: l.group } : {}) })),
      ...distractors.map((d) => ({ id: d.id, text: d.text, distractor: d.why })),
    ],
  };
  const order = lines.map((l) => l.id);
  const withDistractor = distractors.length ? [...order.slice(0, -1), distractors[0].id, goal] : order.slice(1);
  const needed = lines.find((l) => lines.some((m) => m.need?.includes(l.id)) && l.id !== order[0]) ?? lines[1];
  const blocksCase: ProofCase = { mode: 'blocks', problem: blocks, right: [order], wrong: [order.filter((x) => x !== needed.id), withDistractor] };

  const assumptions = lines.filter((l) => !l.need?.length && l.id !== kit.ih).map((l) => l.id);
  const steps: StepsProblem = {
    id: `${id}-steps`,
    theorem: statement,
    goal,
    assumptions,
    ...(kit.ih ? { ih: kit.ih } : {}),
    ...(kit.defs ? { defs: kit.defs } : {}),
    ...(kit.lemmas ? { lemmas: kit.lemmas } : {}),
    ...(kit.rules ? { rules: kit.rules } : {}),
    statements: [
      ...lines.map((l) => {
        if (!l.need?.length) return { id: l.id, text: l.text };
        const rest = l.by === 'ih' ? l.need.filter((x) => x !== kit.ih) : l.need;
        return { id: l.id, text: l.text, accept: [{ by: l.by ?? 'step', ...(l.ref ? { ref: l.ref } : {}), steps: rest }] };
      }),
      ...distractors.map((d) => ({ id: d.id, text: d.text, wrong: d.why })),
    ],
  };
  const index = new Map(order.map((x, i) => [x, i + 1]));
  const ref: StepAnswer[] = lines.map((l) => {
    if (!l.need?.length) return { stmt: l.id, by: 'assume' };
    const cites = (l.by === 'ih' ? l.need.filter((x) => x !== kit.ih) : l.need).map((x) => index.get(x)!);
    return { stmt: l.id, by: l.by ?? 'step', ...(l.ref ? { ref: l.ref } : {}), cites };
  });
  const wrong: StepAnswer[][] = [];
  const ihUse = ref.findIndex((s) => s.by === 'ih');
  if (ihUse >= 0) wrong.push(ref.map((s, i) => (i === ihUse ? { ...s, by: 'algebra' as const } : s)));
  wrong.push(ref.map((s, i) => (i === ref.length - 1 ? { ...s, cites: [] } : s)));
  if (distractors.length) wrong.push([...ref.slice(0, -1), { stmt: distractors[0].id, by: 'step' as const, cites: [1] }, ref[ref.length - 1]]);
  const stepsCase: ProofCase = { mode: 'steps', problem: steps, right: [ref], wrong };
  return { blocks: blocksCase, steps: stepsCase };
}

/** Definitions and lemmas the number theory proofs cite. */
export const NT = {
  div: { id: 'div', text: bi('a делится на d, если a = d·k для некоторого целого k', 'a is divisible by d if a = d·k for some integer k') },
  closed: { id: 'closed', text: bi('сумма, разность и произведение целых чисел — целые числа', 'the sum, difference and product of integers are integers') },
  prime: { id: 'prime', text: bi('простое число p > 1 делится только на 1 и на p', 'a prime p > 1 is divisible only by 1 and by p') },
  contra: { id: 'contra', text: bi('если из допущения выводится противоречие, допущение ложно', 'if an assumption leads to a contradiction, the assumption is false') },
};
