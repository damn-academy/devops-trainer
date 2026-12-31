// Proofs of module 4. Equalities over n go into the induction template of
// the engine (the five parts of the CS103 guide, the chain of the step
// checked mechanically and obliged to use the hypothesis). Everything else
// (divisibility, inequalities, strong and structural induction, a loop
// invariant) is written once as lines with the lines each rests on and a
// justification; `both()` turns it into blocks with distractors and into
// numbered steps in which the line of the step that rests on the induction
// hypothesis accepts only the justification «по предположению индукции».

import { bi, type Bi } from '../../../core/i18n';
import type { BlocksProblem } from '../../../engine/proofsteps/blocks';
import type { FnDef } from '../../../engine/proofsteps/equation';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { InductionAnswer, InductionProblem } from '../../../engine/proofsteps/induction';
import type { JustKind, StepAnswer, StepsProblem } from '../../../engine/proofsteps/steps';
import type { ProofCase } from '../shared';

const P = (x: string) => `csmath-m04-${x}`;

// ── the induction template ────────────────────────────────────────────────

const CONCL = (start: number) => [
  { id: 'all', text: bi(`Следовательно, P(n) верно для каждого целого n ≥ ${start}.`, `Therefore P(n) holds for every integer n ≥ ${start}.`), correct: true },
  { id: 'k', text: bi('Следовательно, P(k) верно.', 'Therefore P(k) holds.'), why: bi('k было произвольным числом внутри шага; заключение говорит обо всех n.', 'k was an arbitrary number inside the step; the conclusion speaks about every n.') },
  { id: 'every', text: bi('Следовательно, P(n) верно для всех целых n.', 'Therefore P(n) holds for all integers n.'), why: bi(`база проверена при n = ${start}, поэтому про меньшие n доказательство ничего не говорит.`, `the base was checked at n = ${start}, so the proof says nothing about smaller n.`) },
];

interface Template {
  problem: InductionProblem;
  reference: InductionAnswer;
  alternative?: InductionAnswer;
}

function template(t: Template): ProofCase {
  const r = t.reference;
  const noIh: InductionAnswer = { ...r, chain: r.chain.filter((l) => l.by !== 'ih').map((l) => l) };
  const backwards: InductionAnswer = { ...r, assume: r.goal };
  const wrongBase: InductionAnswer = { ...r, base: r.base.map((b) => ({ ...b, rhs: b.rhs + 1 })) };
  return { mode: 'induction', problem: t.problem, right: [r, ...(t.alternative ? [t.alternative] : [])], wrong: [noIh, backwards, wrongBase] };
}

const fn = (name: string, real: (n: number) => number, body: string): FnDef => ({ name, real, def: { param: 'n', body } });
const sumTo = (n: number, term: (i: number) => number) => {
  let s = 0;
  for (let i = 1; i <= n; i++) s += term(i);
  return s;
};

/** 1 + 2 + … + n = n(n + 1)/2 (lesson 4.1). */
export const T_SUM = template({
  problem: {
    id: P('t-sum'),
    theorem: bi('Для каждого целого n ≥ 1 сумма S(n) = 1 + 2 + … + n равна n(n + 1)/2. По определению S(1) = 1 и S(n) = S(n − 1) + n.', 'For every integer n ≥ 1 the sum S(n) = 1 + 2 + … + n equals n(n + 1)/2. By definition S(1) = 1 and S(n) = S(n − 1) + n.'),
    v: 'n',
    start: 1,
    P: 'S(n) = n(n+1)/2',
    fns: [fn('S', (n) => sumTo(n, (i) => i), 'S(n-1) + n')],
    conclusions: CONCL(1),
  },
  reference: {
    P: 'S(n) = n(n+1)/2', v: 'n', start: 1, base: [{ n: 1, lhs: 1, rhs: 1 }],
    assume: 'S(k) = k(k+1)/2', goal: 'S(k+1) = (k+1)(k+2)/2',
    chain: [{ expr: 'S(k+1)', by: 'algebra' }, { expr: 'S(k) + (k+1)', by: 'def' }, { expr: 'k(k+1)/2 + (k+1)', by: 'ih' }, { expr: '(k+1)(k+2)/2', by: 'algebra' }],
    conclusion: 'all',
  },
});

/** 1 + 3 + … + (2n − 1) = n², the fact lesson 0.5 promised to prove. */
export const T_ODD = template({
  problem: {
    id: P('t-odd'),
    theorem: bi('Для каждого целого n ≥ 1 сумма первых n нечётных чисел O(n) = 1 + 3 + … + (2n − 1) равна n². По определению O(1) = 1 и O(n) = O(n − 1) + 2n − 1.', 'For every integer n ≥ 1 the sum of the first n odd numbers O(n) = 1 + 3 + … + (2n − 1) equals n². By definition O(1) = 1 and O(n) = O(n − 1) + 2n − 1.'),
    v: 'n',
    start: 1,
    P: 'O(n) = n^2',
    fns: [fn('O', (n) => n * n, 'O(n-1) + 2n - 1')],
    conclusions: CONCL(1),
  },
  reference: {
    P: 'O(n) = n^2', v: 'n', start: 1, base: [{ n: 1, lhs: 1, rhs: 1 }],
    assume: 'O(k) = k^2', goal: 'O(k+1) = (k+1)^2',
    chain: [{ expr: 'O(k+1)', by: 'algebra' }, { expr: 'O(k) + 2k + 1', by: 'def' }, { expr: 'k^2 + 2k + 1', by: 'ih' }, { expr: '(k+1)^2', by: 'algebra' }],
    conclusion: 'all',
  },
  alternative: {
    P: 'n^2 = O(n)', v: 'n', start: 1, base: [{ n: 1, lhs: 1, rhs: 1 }],
    assume: 'O(k) = k^2', goal: 'O(k+1) = (k+1)^2',
    chain: [{ expr: 'O(k+1)', by: 'algebra' }, { expr: 'O(k) + 2(k+1) - 1', by: 'def' }, { expr: 'k^2 + 2(k+1) - 1', by: 'ih' }, { expr: '(k+1)^2', by: 'algebra' }],
    conclusion: 'all',
  },
});

/** 1² + 2² + … + n² = n(n + 1)(2n + 1)/6. */
export const T_SQUARES = template({
  problem: {
    id: P('t-squares'),
    theorem: bi('Для каждого целого n ≥ 1 сумма квадратов Q(n) = 1² + 2² + … + n² равна n(n + 1)(2n + 1)/6. По определению Q(1) = 1 и Q(n) = Q(n − 1) + n².', 'For every integer n ≥ 1 the sum of squares Q(n) = 1² + 2² + … + n² equals n(n + 1)(2n + 1)/6. By definition Q(1) = 1 and Q(n) = Q(n − 1) + n².'),
    v: 'n',
    start: 1,
    P: 'Q(n) = n(n+1)(2n+1)/6',
    fns: [fn('Q', (n) => sumTo(n, (i) => i * i), 'Q(n-1) + n^2')],
    conclusions: CONCL(1),
  },
  reference: {
    P: 'Q(n) = n(n+1)(2n+1)/6', v: 'n', start: 1, base: [{ n: 1, lhs: 1, rhs: 1 }],
    assume: 'Q(k) = k(k+1)(2k+1)/6', goal: 'Q(k+1) = (k+1)(k+2)(2k+3)/6',
    chain: [{ expr: 'Q(k+1)', by: 'algebra' }, { expr: 'Q(k) + (k+1)^2', by: 'def' }, { expr: 'k(k+1)(2k+1)/6 + (k+1)^2', by: 'ih' }, { expr: '(k+1)(2k^2 + 7k + 6)/6', by: 'algebra' }, { expr: '(k+1)(k+2)(2k+3)/6', by: 'algebra' }],
    conclusion: 'all',
  },
});

/** 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1: n bits all set to one. */
export const T_POWERS = template({
  problem: {
    id: P('t-powers'),
    theorem: bi('Для каждого целого n ≥ 1 сумма W(n) = 1 + 2 + 4 + … + 2ⁿ⁻¹ равна 2ⁿ − 1. По определению W(1) = 1 и W(n) = W(n − 1) + 2ⁿ⁻¹.', 'For every integer n ≥ 1 the sum W(n) = 1 + 2 + 4 + … + 2ⁿ⁻¹ equals 2ⁿ − 1. By definition W(1) = 1 and W(n) = W(n − 1) + 2ⁿ⁻¹.'),
    v: 'n',
    start: 1,
    P: 'W(n) = 2^n - 1',
    fns: [fn('W', (n) => 2 ** n - 1, 'W(n-1) + 2^(n-1)')],
    conclusions: CONCL(1),
  },
  reference: {
    P: 'W(n) = 2^n - 1', v: 'n', start: 1, base: [{ n: 1, lhs: 1, rhs: 1 }],
    assume: 'W(k) = 2^k - 1', goal: 'W(k+1) = 2^(k+1) - 1',
    chain: [{ expr: 'W(k+1)', by: 'algebra' }, { expr: 'W(k) + 2^k', by: 'def' }, { expr: '2^k - 1 + 2^k', by: 'ih' }, { expr: '2^(k+1) - 1', by: 'algebra' }],
    conclusion: 'all',
  },
});

/** 1/(1·2) + 1/(2·3) + … + 1/(n(n + 1)) = n/(n + 1): the exam pool partner of the squares. */
export const T_FRACTIONS = template({
  problem: {
    id: P('t-fractions'),
    theorem: bi('Для каждого целого n ≥ 1 сумма F(n) = 1/(1·2) + 1/(2·3) + … + 1/(n(n + 1)) равна n/(n + 1). По определению F(1) = 1/2 и F(n) = F(n − 1) + 1/(n(n + 1)).', 'For every integer n ≥ 1 the sum F(n) = 1/(1·2) + 1/(2·3) + … + 1/(n(n + 1)) equals n/(n + 1). By definition F(1) = 1/2 and F(n) = F(n − 1) + 1/(n(n + 1)).'),
    v: 'n',
    start: 1,
    P: 'F(n) = n/(n+1)',
    fns: [fn('F', (n) => n / (n + 1), 'F(n-1) + 1/(n(n+1))')],
    conclusions: CONCL(1),
  },
  reference: {
    P: 'F(n) = n/(n+1)', v: 'n', start: 1, base: [{ n: 1, lhs: 0.5, rhs: 0.5 }],
    assume: 'F(k) = k/(k+1)', goal: 'F(k+1) = (k+1)/(k+2)',
    chain: [{ expr: 'F(k+1)', by: 'algebra' }, { expr: 'F(k) + 1/((k+1)(k+2))', by: 'def' }, { expr: 'k/(k+1) + 1/((k+1)(k+2))', by: 'ih' }, { expr: '(k^2 + 2k + 1)/((k+1)(k+2))', by: 'algebra' }, { expr: '(k+1)/(k+2)', by: 'algebra' }],
    conclusion: 'all',
  },
});

// ── proofs from lines ─────────────────────────────────────────────────────

interface Line {
  id: string;
  text: Bi;
  need?: string[];
  by?: JustKind;
  ref?: string;
  group?: string;
}
interface Distractor { id: string; text: Bi; why: Bi }
interface Kit {
  defs?: { id: string; text: Bi }[];
  lemmas?: { id: string; text: Bi }[];
  rules?: { id: string; text: Bi }[];
  /** The line that is the induction hypothesis. */
  ih?: string;
}

const RULES = {
  induction: { id: 'induction', text: bi('если верны база и шаг, утверждение верно для всех n от базы и дальше', 'if the base and the step hold, the statement holds for every n from the base on') },
  strong: { id: 'strong', text: bi('если утверждение верно для базовых значений и из P(n₀), …, P(k) следует P(k + 1), оно верно для всех n ≥ n₀', 'if the statement holds for the base values and P(n₀), …, P(k) imply P(k + 1), it holds for all n ≥ n₀') },
  structural: { id: 'structural', text: bi('если свойство верно для базовых элементов и сохраняется каждым правилом построения, оно верно для всех построенных элементов', 'if a property holds for the base elements and is kept by every construction rule, it holds for every element built') },
  loop: { id: 'loop', text: bi('утверждение, верное перед циклом и сохраняемое каждой итерацией, верно и после выхода из цикла', 'a statement that holds before a loop and is kept by every iteration holds after the loop exits too') },
};
const DEFS = {
  div: { id: 'div', text: bi('a делится на m, если a = m·q для некоторого целого q', 'a is divisible by m if a = m·q for some integer q') },
};
const LEMMAS = {
  closed: { id: 'closed', text: bi('сумма, разность и произведение целых чисел — целые числа', 'the sum, difference and product of integers are integers') },
};

function both(id: string, statement: Bi, lines: Line[], distractors: Distractor[], kit: Kit = {}): { blocks: ProofCase; steps: ProofCase } {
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
  // The step that rests on the hypothesis justified «by algebra» instead.
  if (ihUse >= 0) wrong.push(ref.map((s, i) => (i === ihUse ? { ...s, by: 'algebra' as const } : s)));
  // The goal without its citations.
  wrong.push(ref.map((s, i) => (i === ref.length - 1 ? { ...s, cites: [] } : s)));
  if (distractors.length) wrong.push([...ref.slice(0, -1), { stmt: distractors[0].id, by: 'step' as const, cites: [1] }, ref[ref.length - 1]]);
  const stepsCase: ProofCase = { mode: 'steps', problem: steps, right: [ref], wrong };
  return { blocks: blocksCase, steps: stepsCase };
}

const BACKWARDS = (goal: Bi): Distractor => ({
  id: 'x-back',
  text: goal,
  why: bi('здесь предполагается то, что нужно доказать: в шаге предполагают P(k) и выводят P(k + 1).', 'this assumes what must be proved: the step assumes P(k) and derives P(k + 1).'),
});
const EXAMPLES: Distractor = {
  id: 'x-examples',
  text: bi('Проверим ещё n = 2, 3 и 4: везде верно, значит, верно для всех n.', 'Check n = 2, 3 and 4 as well: it holds everywhere, so it holds for all n.'),
  why: bi('конечное число проверок не доказывает утверждение для всех n; это делает шаг индукции.', 'finitely many checks do not prove a statement for all n; the inductive step does.'),
};

// ── n³ − n is divisible by 3 ──

export const DIV3 = both(P('div3'), bi('Для каждого целого n ≥ 0 число n³ − n делится на 3.', 'For every integer n ≥ 0 the number n³ − n is divisible by 3.'), [
  { id: 'p', text: bi('Пусть P(n): «n³ − n делится на 3». Докажем P(n) для всех n ≥ 0 индукцией по n.', 'Let P(n) be “n³ − n is divisible by 3”. We prove P(n) for all n ≥ 0 by induction on n.') },
  { id: 'base', text: bi('База: 0³ − 0 = 0 = 3·0, значит, P(0) верно.', 'Base: 0³ − 0 = 0 = 3·0, so P(0) holds.'), need: ['p'], by: 'def', ref: 'div', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть k ≥ 0 и P(k) верно: k³ − k = 3q для некоторого целого q.', 'Step. Let k ≥ 0 and suppose P(k): k³ − k = 3q for some integer q.') },
  { id: 'expand', text: bi('(k + 1)³ − (k + 1) = k³ + 3k² + 3k + 1 − k − 1 = (k³ − k) + 3(k² + k).', '(k + 1)³ − (k + 1) = k³ + 3k² + 3k + 1 − k − 1 = (k³ − k) + 3(k² + k).'), need: ['ih'], by: 'algebra' },
  { id: 'use', text: bi('По предположению индукции это 3q + 3(k² + k) = 3(q + k² + k).', 'By the induction hypothesis this is 3q + 3(k² + k) = 3(q + k² + k).'), need: ['expand', 'ih'], by: 'ih' },
  { id: 'next', text: bi('Число q + k² + k целое, поэтому P(k + 1) верно.', 'q + k² + k is an integer, so P(k + 1) holds.'), need: ['use'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('По индукции n³ − n делится на 3 для каждого целого n ≥ 0.', 'By induction n³ − n is divisible by 3 for every integer n ≥ 0.'), need: ['base', 'next'], by: 'rule', ref: 'induction' },
], [BACKWARDS(bi('Шаг. Пусть (k + 1)³ − (k + 1) делится на 3; тогда и k³ − k делится на 3.', 'Step. Suppose (k + 1)³ − (k + 1) is divisible by 3; then k³ − k is divisible by 3 too.')), EXAMPLES], { defs: [DEFS.div], lemmas: [LEMMAS.closed], rules: [RULES.induction], ih: 'ih' });

// ── 2ⁿ ≥ n + 1 ──

export const POW_GE = both(P('pow-ge'), bi('Для каждого целого n ≥ 0 верно 2ⁿ ≥ n + 1.', 'For every integer n ≥ 0, 2ⁿ ≥ n + 1.'), [
  { id: 'p', text: bi('Пусть P(n): «2ⁿ ≥ n + 1». Докажем P(n) индукцией по n, начиная с 0.', 'Let P(n) be “2ⁿ ≥ n + 1”. We prove P(n) by induction on n, starting at 0.') },
  { id: 'base', text: bi('База: 2⁰ = 1 ≥ 0 + 1, значит, P(0) верно.', 'Base: 2⁰ = 1 ≥ 0 + 1, so P(0) holds.'), need: ['p'], by: 'algebra', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть k ≥ 0 и 2ᵏ ≥ k + 1.', 'Step. Let k ≥ 0 and 2ᵏ ≥ k + 1.') },
  { id: 'use', text: bi('Тогда 2ᵏ⁺¹ = 2·2ᵏ ≥ 2(k + 1) по предположению индукции.', 'Then 2ᵏ⁺¹ = 2·2ᵏ ≥ 2(k + 1) by the induction hypothesis.'), need: ['ih'], by: 'ih' },
  { id: 'more', text: bi('2(k + 1) = (k + 2) + k ≥ k + 2, потому что k ≥ 0.', '2(k + 1) = (k + 2) + k ≥ k + 2, because k ≥ 0.'), need: ['ih'], by: 'algebra' },
  { id: 'next', text: bi('Значит, 2ᵏ⁺¹ ≥ (k + 1) + 1, то есть P(k + 1) верно.', 'So 2ᵏ⁺¹ ≥ (k + 1) + 1, that is, P(k + 1) holds.'), need: ['use', 'more'], by: 'step' },
  { id: 'g', text: bi('По индукции 2ⁿ ≥ n + 1 для каждого целого n ≥ 0.', 'By induction 2ⁿ ≥ n + 1 for every integer n ≥ 0.'), need: ['base', 'next'], by: 'rule', ref: 'induction' },
], [EXAMPLES, { id: 'x-sum', text: bi('Тогда 2ᵏ⁺¹ = 2ᵏ + 1 ≥ k + 2.', 'Then 2ᵏ⁺¹ = 2ᵏ + 1 ≥ k + 2.'), why: bi('2ᵏ⁺¹ = 2ᵏ + 2ᵏ, а не 2ᵏ + 1.', '2ᵏ⁺¹ = 2ᵏ + 2ᵏ, not 2ᵏ + 1.') }], { rules: [RULES.induction], ih: 'ih' });

// ── strong induction: every sum from 8 on is paid with coins of 3 and 5 ──

export const COINS = both(P('coins'), bi('Любую сумму n ≥ 8 можно набрать монетами по 3 и по 5.', 'Every amount n ≥ 8 can be paid with coins of 3 and 5.'), [
  { id: 'p', text: bi('Пусть P(n): «сумму n можно набрать монетами по 3 и 5». Докажем P(n) для n ≥ 8 сильной индукцией.', 'Let P(n) be “the amount n can be paid with coins of 3 and 5”. We prove P(n) for n ≥ 8 by strong induction.') },
  { id: 'base', text: bi('Базы: 8 = 3 + 5, 9 = 3 + 3 + 3, 10 = 5 + 5. Значит, P(8), P(9) и P(10) верны.', 'Base cases: 8 = 3 + 5, 9 = 3 + 3 + 3, 10 = 5 + 5. So P(8), P(9) and P(10) hold.'), need: ['p'], by: 'algebra', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть k ≥ 10 и P(8), P(9), …, P(k) верны.', 'Step. Let k ≥ 10 and suppose P(8), P(9), …, P(k) hold.') },
  { id: 'range', text: bi('Тогда 8 ≤ k − 2 ≤ k, потому что k ≥ 10.', 'Then 8 ≤ k − 2 ≤ k, because k ≥ 10.'), need: ['ih'], by: 'algebra' },
  { id: 'use', text: bi('По предположению индукции сумму k − 2 = (k + 1) − 3 можно набрать.', 'By the induction hypothesis the amount k − 2 = (k + 1) − 3 can be paid.'), need: ['range', 'ih'], by: 'ih' },
  { id: 'next', text: bi('Добавим к этому набору одну монету 3 и получим сумму k + 1, так что P(k + 1) верно.', 'Add one coin of 3 to that and get k + 1: P(k + 1) holds.'), need: ['use'], by: 'step' },
  { id: 'g', text: bi('По сильной индукции любую сумму n ≥ 8 можно набрать монетами по 3 и 5.', 'By strong induction every amount n ≥ 8 can be paid with coins of 3 and 5.'), need: ['base', 'next'], by: 'rule', ref: 'strong' },
], [
  { id: 'x-one-base', text: bi('Базы: 8 = 3 + 5, и одной базы достаточно.', 'Base cases: 8 = 3 + 5, and one base is enough.'), why: bi('шаг опирается на P(k − 2), поэтому при k + 1 = 9 и 10 нужны P(6) и P(7), а они ложны; базы 9 и 10 нужно проверить отдельно.', 'the step rests on P(k − 2), so for k + 1 = 9 and 10 it would need P(6) and P(7), which are false; the base cases 9 and 10 have to be checked separately.') },
  { id: 'x-prev', text: bi('По предположению индукции сумму k можно набрать; добавим монету 1.', 'By the induction hypothesis the amount k can be paid; add a coin of 1.'), why: bi('монет по 1 нет, есть только 3 и 5.', 'there are no coins of 1, only 3 and 5.') },
], { rules: [RULES.strong], ih: 'ih' });

// ── structural induction: brackets ──

export const BRACKETS = both(P('brackets'), bi('В каждой правильной скобочной последовательности открывающих скобок столько же, сколько закрывающих. Правильные последовательности строятся так: пустая строка ε правильна; если s правильна, то (s) правильна; если s и t правильны, то st правильна.', 'Every balanced bracket string has as many opening brackets as closing ones. Balanced strings are built like this: the empty string ε is balanced; if s is balanced, then (s) is balanced; if s and t are balanced, then st is balanced.'), [
  { id: 'p', text: bi('Пусть P(s): «в s поровну открывающих и закрывающих скобок». Докажем P(s) для всех правильных s структурной индукцией.', 'Let P(s) be “s has equally many opening and closing brackets”. We prove P(s) for every balanced s by structural induction.') },
  { id: 'base', text: bi('База: в ε нет ни одной скобки, открывающих и закрывающих по нулю, поэтому P(ε) верно.', 'Base: ε has no brackets, 0 = 0, so P(ε) holds.'), need: ['p'], by: 'algebra', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть P(s) и P(t) верны: в s по a скобок каждого вида, а в t по b скобок каждого вида.', 'Step. Suppose P(s) and P(t): s has a brackets of each kind, and t has b.') },
  { id: 'wrap', text: bi('В (s) по предположению индукции a + 1 открывающих и a + 1 закрывающих скобок, поэтому P((s)) верно.', 'By the induction hypothesis (s) has a + 1 opening and a + 1 closing brackets: P((s)) holds.'), need: ['ih'], by: 'ih' },
  { id: 'join', text: bi('В st по предположению индукции a + b скобок каждого вида, поэтому P(st) верно.', 'By the induction hypothesis st has a + b brackets of each kind: P(st) holds.'), need: ['ih'], by: 'ih' },
  { id: 'g', text: bi('Свойство верно для ε и сохраняется обоими правилами, значит, оно верно для каждой правильной последовательности.', 'The property holds for ε and is kept by both rules, so it holds for every balanced string.'), need: ['base', 'wrap', 'join'], by: 'rule', ref: 'structural' },
], [
  { id: 'x-len', text: bi('Индукция по длине: последовательность длины n + 1 получается из последовательности длины n приписыванием скобки.', 'Induction on length: a string of length n + 1 is a string of length n with one bracket appended.'), why: bi('приписав одну скобку к правильной последовательности, получим неправильную; правила строят элементы иначе.', 'appending one bracket to a balanced string gives an unbalanced one; the rules build elements differently.') },
], { rules: [RULES.structural], ih: 'ih' });

// ── 7ⁿ − 1 and 5ⁿ − 1: the exam pool, steps without distractors ──

function powDiv(base: number): { blocks: ProofCase; steps: ProofCase } {
  const m = base - 1;
  return both(P(`pow-div-${base}`), bi(`Для каждого целого n ≥ 0 число ${base}ⁿ − 1 делится на ${m}.`, `For every integer n ≥ 0 the number ${base}ⁿ − 1 is divisible by ${m}.`), [
    { id: 'p', text: bi(`Пусть P(n): «${base}ⁿ − 1 делится на ${m}». Докажем P(n) индукцией по n, начиная с 0.`, `Let P(n) be “${base}ⁿ − 1 is divisible by ${m}”. We prove P(n) by induction on n, starting at 0.`) },
    { id: 'base', text: bi(`База: ${base}⁰ − 1 = 0 = ${m}·0, значит, P(0) верно.`, `Base: ${base}⁰ − 1 = 0 = ${m}·0, so P(0) holds.`), need: ['p'], by: 'def', ref: 'div', group: 'base' },
    { id: 'ih', text: bi(`Шаг. Пусть k ≥ 0 и ${base}ᵏ − 1 = ${m}q для некоторого целого q.`, `Step. Let k ≥ 0 and ${base}ᵏ − 1 = ${m}q for some integer q.`) },
    { id: 'expand', text: bi(`${base}ᵏ⁺¹ − 1 = ${base}·${base}ᵏ − 1 = ${base}(${base}ᵏ − 1) + ${m}.`, `${base}ᵏ⁺¹ − 1 = ${base}·${base}ᵏ − 1 = ${base}(${base}ᵏ − 1) + ${m}.`), need: ['ih'], by: 'algebra' },
    { id: 'use', text: bi(`По предположению индукции это ${base}·${m}q + ${m} = ${m}(${base}q + 1).`, `By the induction hypothesis this is ${base}·${m}q + ${m} = ${m}(${base}q + 1).`), need: ['expand', 'ih'], by: 'ih' },
    { id: 'next', text: bi(`Число ${base}q + 1 целое, поэтому P(k + 1) верно.`, `${base}q + 1 is an integer, so P(k + 1) holds.`), need: ['use'], by: 'def', ref: 'div' },
    { id: 'g', text: bi(`По индукции ${base}ⁿ − 1 делится на ${m} для каждого n ≥ 0.`, `By induction ${base}ⁿ − 1 is divisible by ${m} for every n ≥ 0.`), need: ['base', 'next'], by: 'rule', ref: 'induction' },
  ], [], { defs: [DEFS.div], lemmas: [LEMMAS.closed], rules: [RULES.induction], ih: 'ih' });
}
export const POW_DIV7 = powDiv(7);
export const POW_DIV5 = powDiv(5);

// ── the beyond task: 2ⁿ > n² for n ≥ 5, the base is the learner's choice ──

export const POW_SQUARE: ProofCase = (() => {
  const lines: Line[] = [
    { id: 'p', text: bi('Пусть P(n): «2ⁿ > n²».', 'Let P(n) be “2ⁿ > n²”.') },
    { id: 'base5', text: bi('База при n = 5: 2⁵ = 32 > 25 = 5².', 'Base at n = 5: 2⁵ = 32 > 25 = 5².'), need: ['p'] },
    { id: 'ih', text: bi('Шаг. Пусть k ≥ 5 и 2ᵏ > k².', 'Step. Let k ≥ 5 and 2ᵏ > k².') },
    { id: 'use', text: bi('По предположению индукции 2ᵏ⁺¹ = 2·2ᵏ > 2k².', 'By the induction hypothesis 2ᵏ⁺¹ = 2·2ᵏ > 2k².'), need: ['ih'] },
    { id: 'gap', text: bi('При k ≥ 5 верно k² ≥ 5k = 2k + 3k > 2k + 1, поэтому 2k² = k² + k² > k² + 2k + 1 = (k + 1)².', 'For k ≥ 5, k² ≥ 5k = 2k + 3k > 2k + 1, so 2k² = k² + k² > k² + 2k + 1 = (k + 1)².'), need: ['ih'] },
    { id: 'next', text: bi('Значит, 2ᵏ⁺¹ > (k + 1)², то есть P(k + 1) верно.', 'So 2ᵏ⁺¹ > (k + 1)²: P(k + 1) holds.'), need: ['use', 'gap'] },
    { id: 'g', text: bi('По индукции 2ⁿ > n² для каждого целого n ≥ 5.', 'By induction 2ⁿ > n² for every integer n ≥ 5.'), need: ['base5', 'next'] },
  ];
  const problem: BlocksProblem = {
    id: P('pow-square'),
    statement: bi('Докажите, что 2ⁿ > n² для каждого целого n ≥ 5. Базу выберите сами: среди строк есть несколько вариантов базы, а годится только один.', 'Prove that 2ⁿ > n² for every integer n ≥ 5. Choose the base yourself: there are several options among the lines, and only one fits.'),
    goal: 'g',
    blocks: [
      ...lines.map((l) => ({ id: l.id, text: l.text, ...(l.need ? { need: l.need.length === 1 ? l.need[0] : { all: l.need } } : {}) })),
      { id: 'base1', text: bi('База при n = 1: 2¹ = 2 > 1 = 1².', 'Base at n = 1: 2¹ = 2 > 1 = 1².'), distractor: bi('при n = 1 неравенство верно, но шаг из n = 2 в n = 3 не работает: 2² = 4 = 2², а 2³ = 8 < 9. Цепочка от n = 1 рвётся.', 'the inequality holds at n = 1, but the step from n = 2 to n = 3 fails: 2² = 4 = 2², and 2³ = 8 < 9. The chain from n = 1 breaks.') },
      { id: 'base4', text: bi('База при n = 4: 2⁴ = 16 > 16 = 4².', 'Base at n = 4: 2⁴ = 16 > 16 = 4².'), distractor: bi('16 > 16 ложно: при n = 4 стороны равны.', '16 > 16 is false: at n = 4 the sides are equal.') },
      { id: 'x-gap', text: bi('При любом k верно 2k² > (k + 1)².', 'For every k, 2k² > (k + 1)².'), distractor: bi('при k = 2 получается 8 > 9, а это неверно. Неравенство нуждается в условии k ≥ 5 или хотя бы k ≥ 3.', 'at k = 2 this gives 8 > 9, which is false. The inequality needs the condition k ≥ 5, or at least k ≥ 3.') },
    ],
  };
  const order = lines.map((l) => l.id);
  return { mode: 'blocks', problem, right: [order], wrong: [order.map((x) => (x === 'base5' ? 'base1' : x)), order.map((x) => (x === 'base5' ? 'base4' : x)), order.map((x) => (x === 'gap' ? 'x-gap' : x))] };
})();

// ── the loop invariant of binary search (lesson 4.5) ──

export const SEARCH = both(P('search'), bi('Двоичный поиск на отсортированном массиве a возвращает −1 только тогда, когда x нет в a. Код: lo, hi = 0, len(a); пока lo < hi: mid = (lo + hi) // 2; если a[mid] = x, вернуть mid; если a[mid] < x, то lo = mid + 1, иначе hi = mid; после цикла вернуть −1.', 'Binary search on a sorted array a returns −1 only when x is not in a. Code: lo, hi = 0, len(a); while lo < hi: mid = (lo + hi) // 2; if a[mid] = x, return mid; if a[mid] < x, then lo = mid + 1, else hi = mid; after the loop return −1.'), [
  { id: 'inv', text: bi('Инвариант I: если x есть в a, то он лежит в a[lo:hi].', 'Invariant I: if x is in a, it lies in a[lo:hi].') },
  { id: 'init', text: bi('Перед циклом lo = 0 и hi = len(a), так что срез a[lo:hi] совпадает со всем массивом, поэтому I верен.', 'Before the loop lo = 0 and hi = len(a), and a[lo:hi] is the whole array, so I holds.'), need: ['inv'], by: 'step' },
  { id: 'ih', text: bi('Пусть I верен в начале итерации и a[mid] ≠ x.', 'Suppose I holds at the start of an iteration and a[mid] ≠ x.') },
  { id: 'right', text: bi('Если a[mid] < x, то по сортировке все a[0..mid] меньше x; по предположению x, если есть, лежит в a[mid + 1:hi], и после lo = mid + 1 инвариант I верен.', 'If a[mid] < x, then by the order all of a[0..mid] are less than x; by the hypothesis x, if present, lies in a[mid + 1:hi], and after lo = mid + 1 invariant I holds.'), need: ['ih'], by: 'ih' },
  { id: 'left', text: bi('Если a[mid] > x, то все a[mid..] больше x; по предположению x, если есть, лежит в a[lo:mid], и после hi = mid инвариант I верен.', 'If a[mid] > x, then all of a[mid..] are greater than x; by the hypothesis x, if present, lies in a[lo:mid], and after hi = mid invariant I holds.'), need: ['ih'], by: 'ih' },
  { id: 'exit', text: bi('После выхода из цикла lo ≥ hi, и a[lo:hi] пуст.', 'After the loop exits lo ≥ hi, and a[lo:hi] is empty.'), need: ['inv'], by: 'step' },
  { id: 'g', text: bi('I верен и после цикла, а a[lo:hi] пуст, значит, x нет в a, когда функция возвращает −1.', 'I holds after the loop too, and a[lo:hi] is empty, so x is not in a when the function returns −1.'), need: ['init', 'right', 'left', 'exit'], by: 'rule', ref: 'loop' },
], [
  { id: 'x-mid', text: bi('Если a[mid] < x, то после lo = mid инвариант I верен.', 'If a[mid] < x, then after lo = mid invariant I holds.'), why: bi('инвариант при lo = mid тоже верен, но в коде стоит lo = mid + 1, а с lo = mid цикл может не закончиться.', 'the invariant would hold with lo = mid as well, but the code says lo = mid + 1; and with lo = mid the loop may never end.') },
], { rules: [RULES.loop], ih: 'ih' });

// ── find the error ──

export const FIND_STRONG: FindErrorProblem = {
  id: P('find-all-equal'),
  claim: bi('«Теорема»: для каждого n ≥ 1 и любых чисел a₁, …, aₙ верно max(a₁, …, aₙ) = a₁. «Доказательство» индукцией по n.', '“Theorem”: for every n ≥ 1 and any numbers a₁, …, aₙ, max(a₁, …, aₙ) = a₁. “Proof” by induction on n.'),
  steps: [
    bi('P(n): для любых n чисел наибольшее из них равно первому числу.', 'P(n): for any n numbers their maximum equals the first one.'),
    bi('База: при n = 1 наибольшее из одного числа a₁ равно a₁.', 'Base: for n = 1 the maximum of the single number a₁ is a₁.'),
    bi('Шаг: пусть P(k) верно. Возьмём числа a₁, …, aₖ₊₁.', 'Step: suppose P(k). Take numbers a₁, …, aₖ₊₁.'),
    bi('По предположению max(a₂, …, aₖ₊₁) = a₂, потому что это k чисел, и первое из них a₂.', 'By the hypothesis max(a₂, …, aₖ₊₁) = a₂, because these are k numbers and the first of them is a₂.'),
    bi('Тогда max(a₁, …, aₖ₊₁) = max(a₁, a₂) = a₁ по предположению для двух чисел.', 'Then max(a₁, …, aₖ₊₁) = max(a₁, a₂) = a₁ by the hypothesis for two numbers.'),
    bi('По индукции утверждение верно для всех n.', 'By induction the statement holds for all n.'),
  ],
  wrong: 4,
  reasons: [
    { id: 'two', text: bi('Шаг применяет предположение к двум числам, а предположено только P(k); при k = 1 это P(2), которое ещё не доказано и ложно.', 'The step applies the hypothesis to two numbers, while only P(k) was assumed; for k = 1 that is P(2), which is not proved yet and is false.'), correct: true },
    { id: 'base', text: bi('База неверна.', 'The base is wrong.'), why: bi('наибольшее из одного числа и есть это число.', 'the maximum of one number is that number.') },
    { id: 'k', text: bi('В шаге 4 предположение применено к k + 1 числам.', 'In step 4 the hypothesis is applied to k + 1 numbers.'), why: bi('a₂, …, aₖ₊₁ — это k чисел, здесь предположение применено правильно.', 'a₂, …, aₖ₊₁ are k numbers; the hypothesis is applied correctly here.') },
  ],
  keys: { ru: [['двух', 'чис'], ['P(2)'], ['k', '1']], en: [['two', 'number'], ['P(2)'], ['k', '1']] },
  explain: bi('В шаге 5 используется «max(a₁, a₂) = a₁», то есть P(2), а предположено только P(k). P(2) не следует из базы и ложно: max(1, 5) = 5 ≠ 1. Цепочка рвётся на переходе от одного числа к двум.', 'Step 5 uses “max(a₁, a₂) = a₁”, that is P(2), while only P(k) was assumed. P(2) does not follow from the base: max(1, 5) = 5 ≠ 1. The chain breaks at the step from one number to two.'),
};
export const FIND_STRONG_CASE: ProofCase = { mode: 'finderror', problem: FIND_STRONG, right: [{ step: 4, reason: 'two' }, { step: 4, text: 'uses P(2) for two numbers' }], wrong: [{ step: 1, reason: 'base' }, { step: 3, reason: 'k' }] };

export const FIND_TERM: FindErrorProblem = {
  id: P('find-termination'),
  claim: bi('«Теорема»: цикл `while x != 1: x = x // 2 if x % 2 == 0 else x + 1` завершается для каждого целого x ≥ 1. «Доказательство» через убывающую величину x.', '“Theorem”: the loop `while x != 1: x = x // 2 if x % 2 == 0 else x + 1` ends for every integer x ≥ 1. “Proof” with the decreasing measure x.'),
  steps: [
    bi('Величина x — целое число, не меньше 1.', 'The measure x is a whole number, at least 1.'),
    bi('Если x чётно, итерация делает x // 2 < x: величина уменьшилась.', 'If x is even, the iteration makes x // 2 < x: the measure went down.'),
    bi('Если x нечётно, итерация делает x + 1: величина уменьшилась.', 'If x is odd, the iteration makes x + 1: the measure went down.'),
    bi('Целая величина не меньше 1 не может уменьшаться бесконечно, значит, цикл завершается.', 'A whole measure of at least 1 cannot decrease forever, so the loop ends.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'up', text: bi('При нечётном x итерация увеличивает x, поэтому x не убывающая величина.', 'For odd x the iteration increases x, so x is not a decreasing measure.'), correct: true },
    { id: 'even', text: bi('При чётном x деление пополам не уменьшает x.', 'For even x halving does not decrease x.'), why: bi('при x ≥ 2 половина меньше x.', 'for x ≥ 2 half of x is less than x.') },
    { id: 'whole', text: bi('Величина не обязана быть целой.', 'The measure need not be whole.'), why: bi('как раз должна: иначе она может убывать бесконечно, как 1, 1/2, 1/4, …', 'it must be: otherwise it could decrease forever, like 1, 1/2, 1/4, …') },
  ],
  keys: { ru: [['раст'], ['увелич'], ['не', 'убыв']], en: [['grow'], ['increas'], ['not', 'decreas']] },
  explain: bi('Шаг 3 неверен: x + 1 больше x, поэтому x не убывающая величина. Утверждение при этом верно: за две итерации нечётное x > 1 превращается в (x + 1)/2 < x, так что величина x убывает, если сравнивать её значения через каждые две итерации.', 'Step 3 is wrong: x + 1 is greater than x, so x is not a decreasing measure. The claim itself is true: over two iterations an odd x > 1 turns into (x + 1)/2 < x, so x decreases when measured over pairs of iterations.'),
};
export const FIND_TERM_CASE: ProofCase = { mode: 'finderror', problem: FIND_TERM, right: [{ step: 2, reason: 'up' }, { step: 2, text: 'x + 1 grows, it does not decrease' }], wrong: [{ step: 1, reason: 'even' }, { step: 3, reason: 'whole' }] };

export const FIND_NO_BASE: FindErrorProblem = {
  id: P('find-no-base'),
  claim: bi('«Теорема»: для каждого n ≥ 1 верно 1 + 2 + … + n = (n² + n + 2)/2. «Доказательство» индукцией по n.', '“Theorem”: for every n ≥ 1, 1 + 2 + … + n = (n² + n + 2)/2. “Proof” by induction on n.'),
  steps: [
    bi('P(n): 1 + 2 + … + n = (n² + n + 2)/2.', 'P(n): 1 + 2 + … + n = (n² + n + 2)/2.'),
    bi('Шаг: пусть P(k) верно, то есть 1 + … + k = (k² + k + 2)/2.', 'Step: suppose P(k), that is, 1 + … + k = (k² + k + 2)/2.'),
    bi('Тогда 1 + … + k + (k + 1) = (k² + k + 2)/2 + (k + 1) = ((k + 1)² + (k + 1) + 2)/2 по предположению индукции, и P(k + 1) верно.', 'Then 1 + … + k + (k + 1) = (k² + k + 2)/2 + (k + 1) = ((k + 1)² + (k + 1) + 2)/2 by the induction hypothesis, so P(k + 1) holds.'),
    bi('Шаг доказан, значит, P(n) верно для всех n ≥ 1.', 'The step is proved, so P(n) holds for all n ≥ 1.'),
  ],
  wrong: 3,
  reasons: [
    { id: 'base', text: bi('Вывод сделан без базы, а при n = 1 утверждение ложно: слева 1, справа 2.', 'The conclusion is drawn without a base, and at n = 1 the statement is false: 1 on the left, 2 on the right.'), correct: true },
    { id: 'algebra', text: bi('В шаге ошибка в алгебре.', 'The step has an algebra mistake.'), why: bi('(k² + k + 2)/2 + k + 1 = (k² + 3k + 4)/2 = ((k + 1)² + (k + 1) + 2)/2, алгебра верна.', '(k² + k + 2)/2 + k + 1 = (k² + 3k + 4)/2 = ((k + 1)² + (k + 1) + 2)/2; the algebra is right.') },
    { id: 'ih', text: bi('Предположение индукции применено к k + 1.', 'The hypothesis is applied to k + 1.'), why: bi('предположение применено к сумме до k, как и положено.', 'the hypothesis is applied to the sum up to k, as it should be.') },
  ],
  keys: { ru: [['баз'], ['n = 1']], en: [['base'], ['n = 1']] },
  explain: bi('Шаг верен: из P(k) следует P(k + 1). Но цепочке не с чего начаться: P(1) говорит 1 = 2, и это ложь. Правая часть каждый раз на 1 больше верной суммы n(n + 1)/2, и шаг переносит эту ошибку дальше. Без базы доказанный шаг ничего не доказывает.', 'The step is right: P(k) implies P(k + 1). But the chain has nowhere to start: P(1) says 1 = 2, which is false. The right side is always 1 more than the true sum n(n + 1)/2, and the step carries this error along. Without a base a proved step proves nothing.'),
};
export const FIND_NO_BASE_CASE: ProofCase = { mode: 'finderror', problem: FIND_NO_BASE, right: [{ step: 3, reason: 'base' }, { step: 3, text: 'нет базы, при n = 1 неверно' }], wrong: [{ step: 2, reason: 'algebra' }, { step: 2, reason: 'ih' }] };

/** Every proof case of the module, for the course test. */
export const M04_PROOFS: ProofCase[] = [
  T_SUM, T_ODD, T_SQUARES, T_POWERS, T_FRACTIONS,
  DIV3.blocks, DIV3.steps, POW_GE.blocks, POW_GE.steps, COINS.blocks, COINS.steps, BRACKETS.blocks, BRACKETS.steps,
  POW_DIV7.steps, POW_DIV5.steps, POW_SQUARE, SEARCH.blocks, SEARCH.steps, FIND_STRONG_CASE, FIND_TERM_CASE, FIND_NO_BASE_CASE,
];
