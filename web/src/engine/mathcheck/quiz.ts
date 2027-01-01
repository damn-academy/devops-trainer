// The quiz item kind `math`: the answer field of the engine inside a quiz
// card (engine/quiz/render.ts loads this module on first use) and grading
// with the same checker as the lesson widget. Exams use it as an ExamTask of
// kind 'quiz' with an item of kind 'math'; the exam page hides the
// explanation until the attempt is over, as for every quiz item.

import './mathcheck.css';
import { bi, t, type Bi } from '../../core/i18n';
import type { MathItem, QuizGrade } from '../../core/types';
import { answerVars, checkAnswer } from './check';
import { fill, generate } from './gen';
import { createMathInput, formatFor } from './input';
import type { MathSpec } from './spec';
import { typesetIn } from './tex';

/** What a math item stores as its answer: the text and the seed of the variant it answers. */
export interface MathAnswer {
  text: string;
  seed: number;
}

export function isMathAnswer(a: unknown): a is MathAnswer {
  return !!a && typeof a === 'object' && typeof (a as MathAnswer).text === 'string';
}

/** The spec and prompt values of an item for a seed. */
export function instanceOf(item: MathItem, seed: number): { spec: MathSpec; vars: Record<string, string> } {
  if (item.gen) {
    const p = generate(item.gen, seed);
    return { spec: p.spec, vars: p.vars };
  }
  if (!item.spec) throw new Error(`math item ${item.id} has neither spec nor gen`);
  return { spec: item.spec, vars: {} };
}

export interface MountedMathItem {
  value(): MathAnswer;
  has(): boolean;
  restore(a: unknown): void;
}

/**
 * Mount the answer field into a quiz card. `promptEl` is re-rendered with the
 * values of the variant and its formulas typeset.
 */
export function mountMathItem(body: HTMLElement, promptEl: HTMLElement | null, item: MathItem, seed: number, md: (b: Bi) => Node, onChange: () => void, submit: () => void): MountedMathItem {
  let current = seed;
  let inst = instanceOf(item, current);
  const drawPrompt = () => {
    if (!promptEl) return;
    promptEl.replaceChildren(md(bi(fill(item.prompt.ru, inst.vars), fill(item.prompt.en, inst.vars))));
    typesetIn(promptEl);
  };
  drawPrompt();
  const input = createMathInput({ id: item.id, type: inst.spec.type, vars: answerVars(inst.spec), keyboard: item.keyboard, format: formatFor(inst.spec), binary: inst.spec.type === 'number' && !!inst.spec.binary });
  input.onChange(onChange);
  input.onSubmit(submit);
  body.append(input.el);
  return {
    value: () => ({ text: input.value(), seed: current }),
    has: () => input.value().trim().length > 0,
    restore(a) {
      if (!isMathAnswer(a)) return;
      if (item.gen && a.seed !== current) {
        current = a.seed;
        inst = instanceOf(item, current);
        drawPrompt();
      }
      input.set(a.text);
    },
  };
}

/** Grade an answer of a math item. */
export async function gradeMathItem(item: MathItem, answer: unknown): Promise<QuizGrade> {
  const a = isMathAnswer(answer) ? answer : { text: typeof answer === 'string' ? answer : '', seed: 0 };
  const { spec } = instanceOf(item, a.seed);
  const r = await checkAnswer(spec, a.text, { seed: `${item.id}:${a.seed}` });
  const feedback: Bi[] = [];
  if (!r.pass && r.why) feedback.push(r.why);
  if (item.explain) feedback.push(item.explain);
  return {
    correct: r.pass,
    score: r.pass ? 1 : 0,
    feedback,
    ...(r.taskError ? { reason: bi('Задача собрана с ошибкой, и ваш ответ здесь ни при чём.', 'The task itself is broken, and your answer is not to blame.') } : {}),
  };
}

/** A reference answer for completed reports: the spec's reference value as text. */
export function referenceText(item: MathItem, seed = 0): string {
  const { spec } = instanceOf(item, seed);
  switch (spec.type) {
    case 'number': case 'expr': case 'equation': case 'interval': return spec.value;
    case 'set': return `{${spec.value.join(', ')}}`;
    case 'tuple': case 'vector': return `(${spec.value.join(', ')})`;
    case 'sequence': return spec.value.join(', ');
    case 'matrix': return `[${spec.value.map((r) => `[${r.join(', ')}]`).join(', ')}]`;
    case 'system': return spec.value.join('; ');
    case 'antiderivative': return t(bi(`первообразная функции ${spec.integrand}`, `an antiderivative of ${spec.integrand}`));
    case 'predicate': return spec.example ?? '';
    default: return '';
  }
}
