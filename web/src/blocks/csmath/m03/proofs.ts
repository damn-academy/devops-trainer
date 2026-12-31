// Proof problems of module 3 with right and wrong answers (ProofCase), so the
// course test runs each through proofsteps: the lesson proofs (3.3а, 3.3б,
// 3.5), the proof workshop (plan §5, module 3: composition of injections,
// «same remainder» is an equivalence, uncountability by the diagonal, the
// halting problem, plus a composition of surjections and a false proof), the
// «find the error» tasks of the problems book and the exam proofs.

import { bi, type Bi } from '../../../core/i18n';
import type { StepAnswer, StepsProblem } from '../../../engine/proofsteps/steps';
import type { ProofCase } from '../shared';

// ── a bijection proof for f(x) = a·x + b, used in lesson 3.3а and the exam ──

const signed = (b: number) => (b < 0 ? `− ${-b}` : `+ ${b}`);
const minus = (b: number) => (b < 0 ? `+ ${-b}` : `− ${b}`);
const coef = (a: number) => (a === -1 ? '−' : a < 0 ? `−${-a}` : String(a));

/** The steps problem «f(x) = a·x + b is a bijection of D onto D» with its palette, reference and wrong answers. */
export function bijectionCase(id: string, a: number, b: number, D: 'ℝ' | 'ℚ'): ProofCase {
  const f = `${coef(a)}x ${signed(b)}`;
  const inv = a < 0 ? `(${b} − y)/${-a}` : `(y ${minus(b)})/${a}`;
  const wrongInv = a < 0 ? `(y ${minus(b)})/${-a}` : `(y ${signed(b)})/${a}`;
  const problem: StepsProblem = {
    id,
    theorem: bi(`Функция f: ${D} → ${D}, f(x) = ${f}, — биекция.`, `The function f: ${D} → ${D}, f(x) = ${f}, is a bijection.`),
    goal: 's8',
    assumptions: ['s1', 's5'],
    defs: [
      { id: 'f', text: bi(`f(x) = ${f}`, `f(x) = ${f}`) },
      { id: 'inj', text: bi('f инъективна, если из f(x₁) = f(x₂) следует x₁ = x₂', 'f is injective if f(x₁) = f(x₂) implies x₁ = x₂') },
      { id: 'surj', text: bi(`f сюръективна, если для каждого y ∈ ${D} есть x ∈ ${D}, для которого f(x) = y`, `f is surjective if for every y ∈ ${D} there is x ∈ ${D} with f(x) = y`) },
      { id: 'bij', text: bi('биекция — функция, которая одновременно инъективна и сюръективна', 'a bijection is a function that is both injective and surjective') },
    ],
    lemmas: [{ id: 'closed', text: bi(`сумма, разность, произведение и частное (на ненулевое число) чисел из ${D} лежат в ${D}`, `sums, differences, products and quotients (by a nonzero number) of numbers in ${D} lie in ${D}`) }],
    statements: [
      { id: 's1', text: bi(`f(x₁) = f(x₂) для некоторых x₁, x₂ ∈ ${D}`, `f(x₁) = f(x₂) for some x₁, x₂ ∈ ${D}`) },
      { id: 's2', text: `${coef(a)}x₁ ${signed(b)} = ${coef(a)}x₂ ${signed(b)}`, accept: [{ by: 'def', ref: 'f', steps: ['s1'] }] },
      { id: 's3', text: 'x₁ = x₂', accept: [{ by: 'algebra', steps: ['s2'] }] },
      { id: 's4', text: bi('f инъективна', 'f is injective'), accept: [{ by: 'def', ref: 'inj', steps: ['s3'] }] },
      { id: 's5', text: bi(`y — любой элемент ${D}`, `y is any element of ${D}`) },
      { id: 's6', text: bi(`x = ${inv} лежит в ${D}`, `x = ${inv} lies in ${D}`), accept: [{ by: 'lemma', ref: 'closed', steps: ['s5'] }] },
      { id: 's7', text: bi(`f(x) = y для x = ${inv}`, `f(x) = y for x = ${inv}`), accept: [{ by: 'def', ref: 'f', steps: ['s6'] }, { by: 'algebra', steps: ['s6'] }] },
      { id: 's9', text: bi('f сюръективна', 'f is surjective'), accept: [{ by: 'def', ref: 'surj', steps: ['s7'] }] },
      { id: 's8', text: bi('f — биекция', 'f is a bijection'), accept: [{ by: 'def', ref: 'bij', steps: ['s4', 's9'] }] },
      { id: 'w1', text: bi('x₁ = x₂, поэтому f(x₁) = f(x₂)', 'x₁ = x₂, so f(x₁) = f(x₂)'), wrong: bi('этот переход верен для любой функции и идёт в обратную сторону: инъективность выводит равенство входов из равенства выходов.', 'this holds for any function and goes the wrong way: injectivity derives equal inputs from equal outputs.') },
      { id: 'w2', text: bi(`f(x) = y для x = ${wrongInv}`, `f(x) = y for x = ${wrongInv}`), wrong: bi(`подставьте: f(${wrongInv}) не равно y. Чтобы найти x, решите уравнение ${f} = y.`, `substitute: f(${wrongInv}) is not y. To find x, solve the equation ${f} = y.`) },
    ],
  };
  const right: StepAnswer[] = [
    { stmt: 's1', by: 'assume' },
    { stmt: 's2', by: 'def', ref: 'f', cites: [1] },
    { stmt: 's3', by: 'algebra', cites: [2] },
    { stmt: 's4', by: 'def', ref: 'inj', cites: [3] },
    { stmt: 's5', by: 'assume' },
    { stmt: 's6', by: 'lemma', ref: 'closed', cites: [5] },
    { stmt: 's7', by: 'def', ref: 'f', cites: [6] },
    { stmt: 's9', by: 'def', ref: 'surj', cites: [7] },
    { stmt: 's8', by: 'def', ref: 'bij', cites: [4, 8] },
  ];
  // The surjective half first is just as good.
  const other: StepAnswer[] = [
    { stmt: 's5', by: 'assume' },
    { stmt: 's6', by: 'lemma', ref: 'closed', cites: [1] },
    { stmt: 's7', by: 'algebra', cites: [2] },
    { stmt: 's9', by: 'def', ref: 'surj', cites: [3] },
    { stmt: 's1', by: 'assume' },
    { stmt: 's2', by: 'def', ref: 'f', cites: [5] },
    { stmt: 's3', by: 'algebra', cites: [6] },
    { stmt: 's4', by: 'def', ref: 'inj', cites: [7] },
    { stmt: 's8', by: 'def', ref: 'bij', cites: [8, 4] },
  ];
  return {
    mode: 'steps',
    problem,
    right: [right, other],
    wrong: [
      right.map((s, i) => (i === 8 ? { ...s, cites: [4] } : s)),
      right.map((s, i) => (i === 6 ? { stmt: 'w2', by: 'def' as const, ref: 'f', cites: [6] } : s)),
      [{ stmt: 's3', by: 'assume' }, { stmt: 'w1', by: 'step', cites: [1] }, ...right.slice(3)],
    ],
  };
}

export const BIJ_LESSON = bijectionCase('csmath.m03.bij-2x3', 2, 3, 'ℝ');
export const BIJ_EXAM_A = bijectionCase('csmath.m03.exam-bij-a', 5, -3, 'ℝ');
export const BIJ_EXAM_B = bijectionCase('csmath.m03.exam-bij-b', -2, 7, 'ℚ');

// ── lesson 3.3б: a function with an inverse is a bijection ──

export const INVERSE_BIJ: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.inverse-bij',
    statement: bi('Если для f: A → B есть функция g: B → A, для которой g(f(x)) = x при всех x ∈ A и f(g(y)) = y при всех y ∈ B, то f — биекция.', 'If for f: A → B there is a function g: B → A with g(f(x)) = x for all x ∈ A and f(g(y)) = y for all y ∈ B, then f is a bijection.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть g: B → A — функция, для которой g(f(x)) = x при всех x ∈ A и f(g(y)) = y при всех y ∈ B.', 'Let g: B → A be a function with g(f(x)) = x for all x ∈ A and f(g(y)) = y for all y ∈ B.') },
      { id: 'b', text: bi('Инъективность: пусть f(x₁) = f(x₂) для некоторых x₁, x₂ ∈ A.', 'Injectivity: let f(x₁) = f(x₂) for some x₁, x₂ ∈ A.'), need: 'a', group: 'inj' },
      { id: 'c', text: bi('Применим g к обеим частям: g(f(x₁)) = g(f(x₂)), то есть x₁ = x₂.', 'Apply g to both sides: g(f(x₁)) = g(f(x₂)), that is, x₁ = x₂.'), need: 'b', group: 'inj' },
      { id: 'd', text: bi('Сюръективность: возьмём любой y ∈ B и положим x = g(y); это элемент A.', 'Surjectivity: take any y ∈ B and let x = g(y); this is an element of A.'), need: 'a', group: 'surj' },
      { id: 'e', text: bi('Тогда f(x) = f(g(y)) = y, так что y — выход f.', 'Then f(x) = f(g(y)) = y, so y is an output of f.'), need: 'd', group: 'surj' },
      { id: 'g', text: bi('f инъективна и сюръективна, значит, f — биекция.', 'f is injective and surjective, so f is a bijection.'), need: { all: ['c', 'e'] } },
      { id: 'x1', text: bi('Применим f к обеим частям: f(f(x₁)) = f(f(x₂)).', 'Apply f to both sides: f(f(x₁)) = f(f(x₂)).'), distractor: bi('f(x₁) лежит в B, а f определена на A, поэтому такая запись не имеет смысла.', 'f(x₁) lies in B, while f is defined on A, so this line makes no sense.') },
      { id: 'x2', text: bi('Сюръективность: возьмём любой y ∈ B и положим x = f(y).', 'Surjectivity: take any y ∈ B and let x = f(y).'), distractor: bi('f определена на A, а y лежит в B. Вход для f даёт функция g.', 'f is defined on A, and y lies in B. The function g provides an input for f.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g'], ['a', 'd', 'e', 'b', 'c', 'g']],
  wrong: [['a', 'b', 'x1', 'd', 'e', 'g'], ['a', 'b', 'd', 'c', 'e', 'g'], ['a', 'x2', 'e', 'b', 'c', 'g']],
};

// ── lesson 3.5: Russell's paradox ──

export const RUSSELL: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.russell',
    statement: bi('Не существует множества R, элементы которого — все множества, не содержащие себя, и только они.', 'There is no set R whose elements are all the sets that do not contain themselves, and only those.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Предположим, что такое множество R есть: X ∈ R тогда и только тогда, когда X ∉ X.', 'Suppose such a set R exists: X ∈ R if and only if X ∉ X.') },
      { id: 'b', text: bi('Спросим, лежит ли само R в R. Возможны два случая.', 'Ask whether R itself lies in R. There are two cases.'), need: 'a' },
      { id: 'c', text: bi('Если R ∈ R, то по определению R выполнено R ∉ R.', 'If R ∈ R, then by the definition of R we have R ∉ R.'), need: 'b', group: 'cases' },
      { id: 'd', text: bi('Если R ∉ R, то R удовлетворяет условию, и по определению R ∈ R.', 'If R ∉ R, then R satisfies the condition, and by definition R ∈ R.'), need: 'b', group: 'cases' },
      { id: 'e', text: bi('Оба случая приводят к противоречию, а третьего случая не бывает.', 'Both cases lead to a contradiction, and there is no third case.'), need: { all: ['c', 'd'] } },
      { id: 'g', text: bi('Значит, предположение ложно, и такого множества R нет.', 'So the assumption is false, and no such set R exists.'), need: 'e' },
      { id: 'x1', text: bi('Если R ∈ R, противоречия нет: R всего лишь ещё одно множество в R.', 'If R ∈ R, there is no contradiction: R is just one more set in R.'), distractor: bi('в R лежат только множества, которые не содержат себя, а запись R ∈ R означает, что R содержит себя.', 'R holds only sets that do not contain themselves, and R ∈ R means R does contain itself.') },
      { id: 'x2', text: bi('Значит, R — пустое множество.', 'So R is the empty set.'), distractor: bi('пустое множество не содержит себя, поэтому оно само лежало бы в R, и R не было бы пустым.', 'the empty set does not contain itself, so it would lie in R, and R would not be empty.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g'], ['a', 'b', 'd', 'c', 'e', 'g']],
  wrong: [['a', 'b', 'x1', 'd', 'e', 'g'], ['a', 'b', 'c', 'e', 'g'], ['a', 'b', 'c', 'd', 'e', 'x2']],
};

// ── workshop 1: a composition of injections is injective ──

export const INJ_COMP: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.inj-comp',
    statement: bi('Если f: A → B и g: B → C — инъекции, то g ∘ f — инъекция.', 'If f: A → B and g: B → C are injections, then g ∘ f is an injection.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть f: A → B и g: B → C — инъекции.', 'Let f: A → B and g: B → C be injections.') },
      { id: 'b', text: bi('Возьмём x₁, x₂ ∈ A, для которых (g ∘ f)(x₁) = (g ∘ f)(x₂).', 'Take x₁, x₂ ∈ A with (g ∘ f)(x₁) = (g ∘ f)(x₂).'), need: 'a' },
      { id: 'c', text: bi('По определению композиции g(f(x₁)) = g(f(x₂)).', 'By the definition of composition, g(f(x₁)) = g(f(x₂)).'), need: 'b' },
      { id: 'd', text: bi('Функция g инъективна, поэтому f(x₁) = f(x₂).', 'The function g is injective, so f(x₁) = f(x₂).'), need: 'c' },
      { id: 'e', text: bi('Функция f инъективна, поэтому x₁ = x₂.', 'The function f is injective, so x₁ = x₂.'), need: 'd' },
      { id: 'g', text: bi('Из равенства выходов g ∘ f следует равенство входов, значит, g ∘ f — инъекция.', 'Equal outputs of g ∘ f imply equal inputs, so g ∘ f is an injection.'), need: 'e' },
      { id: 'x1', text: bi('Функция f инъективна, поэтому из f(x₁) = f(x₂) следует g(f(x₁)) = g(f(x₂)).', 'The function f is injective, so f(x₁) = f(x₂) implies g(f(x₁)) = g(f(x₂)).'), distractor: bi('этот переход верен для любых функций и идёт в обратную сторону: нам нужно из равенства выходов g получить равенство входов.', 'this step holds for any functions and goes the wrong way: we need equal inputs from equal outputs of g.') },
      { id: 'x2', text: bi('Возьмём любой z ∈ C и найдём x ∈ A, для которого (g ∘ f)(x) = z.', 'Take any z ∈ C and find x ∈ A with (g ∘ f)(x) = z.'), distractor: bi('так начинается доказательство сюръективности, а здесь доказывается инъективность.', 'this is how a proof of surjectivity starts, and here we prove injectivity.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g']],
  wrong: [['a', 'b', 'c', 'e', 'd', 'g'], ['a', 'b', 'x1', 'e', 'g'], ['a', 'x2', 'c', 'd', 'e', 'g']],
};

// ── workshop 2: «same remainder» is an equivalence ──

export const SAME_REM: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.same-rem',
    statement: bi('Пусть n — натуральное число. Отношение «a и b дают одинаковый остаток при делении на n» на целых числах — отношение эквивалентности.', 'Let n be a natural number. The relation “a and b leave the same remainder on division by n” on the integers is an equivalence relation.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Обозначим через r(a) остаток от деления a на n; запись a ~ b означает r(a) = r(b).', 'Write r(a) for the remainder of a on division by n; a ~ b means r(a) = r(b).') },
      { id: 'refl', text: bi('Рефлексивность: r(a) = r(a) для любого a, поэтому a ~ a.', 'Reflexivity: r(a) = r(a) for every a, so a ~ a.'), need: 'a' },
      { id: 's1', text: bi('Симметричность: пусть a ~ b, то есть r(a) = r(b).', 'Symmetry: let a ~ b, that is, r(a) = r(b).'), need: 'a', group: 'sym' },
      { id: 's2', text: bi('Тогда r(b) = r(a), то есть b ~ a.', 'Then r(b) = r(a), that is, b ~ a.'), need: 's1', group: 'sym' },
      { id: 't1', text: bi('Транзитивность: пусть a ~ b и b ~ c, то есть r(a) = r(b) и r(b) = r(c).', 'Transitivity: let a ~ b and b ~ c, that is, r(a) = r(b) and r(b) = r(c).'), need: 'a', group: 'tr' },
      { id: 't2', text: bi('Два равенства с общей частью r(b) дают r(a) = r(c), то есть a ~ c.', 'Two equalities sharing r(b) give r(a) = r(c), that is, a ~ c.'), need: 't1', group: 'tr' },
      { id: 'g', text: bi('Отношение рефлексивно, симметрично и транзитивно, значит, это отношение эквивалентности.', 'The relation is reflexive, symmetric and transitive, so it is an equivalence relation.'), need: { all: ['refl', 's2', 't2'] } },
      { id: 'x1', text: bi('Антисимметричность: если a ~ b и b ~ a, то a = b.', 'Antisymmetry: if a ~ b and b ~ a, then a = b.'), distractor: bi('это свойство порядка, и здесь оно неверно: 1 ~ n + 1, n + 1 ~ 1, но 1 ≠ n + 1.', 'this is a property of orders, and it is false here: 1 ~ n + 1 and n + 1 ~ 1, but 1 ≠ n + 1.') },
      { id: 'x2', text: bi('Симметричность: если a ~ b, то a = b, а значит, и b ~ a.', 'Symmetry: if a ~ b, then a = b, and so b ~ a.'), distractor: bi('из равенства остатков не следует равенство чисел: 2 и 2 + n дают один остаток.', 'equal remainders do not mean equal numbers: 2 and 2 + n leave the same remainder.') },
    ],
  },
  right: [['a', 'refl', 's1', 's2', 't1', 't2', 'g'], ['a', 't1', 't2', 's1', 's2', 'refl', 'g']],
  wrong: [['a', 's2', 's1', 'refl', 't1', 't2', 'g'], ['a', 'refl', 'x2', 't1', 't2', 'g'], ['a', 'refl', 's1', 't1', 's2', 't2', 'g']],
};

// ── workshop 3: a composition of surjections is surjective (steps) ──

export const SURJ_COMP: ProofCase = {
  mode: 'steps',
  problem: {
    id: 'csmath.m03.surj-comp',
    theorem: bi('Если f: A → B и g: B → C — сюръекции, то g ∘ f — сюръекция.', 'If f: A → B and g: B → C are surjections, then g ∘ f is a surjection.'),
    goal: 's6',
    assumptions: ['s1', 's2'],
    defs: [
      { id: 'surj', text: bi('h: X → Y сюръективна, если для каждого y ∈ Y есть x ∈ X, для которого h(x) = y', 'h: X → Y is surjective if for every y ∈ Y there is x ∈ X with h(x) = y') },
      { id: 'comp', text: bi('(g ∘ f)(x) = g(f(x))', '(g ∘ f)(x) = g(f(x))') },
    ],
    statements: [
      { id: 's1', text: bi('f и g сюръективны', 'f and g are surjective') },
      { id: 's2', text: bi('z — любой элемент C', 'z is any element of C') },
      { id: 's3', text: bi('есть y ∈ B, для которого g(y) = z', 'there is y ∈ B with g(y) = z'), accept: [{ by: 'def', ref: 'surj', steps: ['s1', 's2'] }] },
      { id: 's4', text: bi('есть x ∈ A, для которого f(x) = y', 'there is x ∈ A with f(x) = y'), accept: [{ by: 'def', ref: 'surj', steps: ['s1', 's3'] }] },
      { id: 's5', text: '(g ∘ f)(x) = g(f(x)) = g(y) = z', accept: [{ by: 'def', ref: 'comp', steps: ['s3', 's4'] }] },
      { id: 's6', text: bi('g ∘ f сюръективна', 'g ∘ f is surjective'), accept: [{ by: 'def', ref: 'surj', steps: ['s5'] }] },
      { id: 'w1', text: bi('есть x ∈ A, для которого g(x) = z', 'there is x ∈ A with g(x) = z'), wrong: bi('g определена на B, а не на A; сначала нужно найти прообраз z в B.', 'g is defined on B, not on A; first find a preimage of z in B.') },
      { id: 'w2', text: bi('есть y ∈ B, для которого f(y) = z', 'there is y ∈ B with f(y) = z'), wrong: bi('f ведёт из A в B, и z ∈ C она не достигает; z — выход функции g.', 'f goes from A to B and does not reach z ∈ C; z is an output of g.') },
    ],
  },
  right: [
    [
      { stmt: 's1', by: 'assume' },
      { stmt: 's2', by: 'assume' },
      { stmt: 's3', by: 'def', ref: 'surj', cites: [1, 2] },
      { stmt: 's4', by: 'def', ref: 'surj', cites: [1, 3] },
      { stmt: 's5', by: 'def', ref: 'comp', cites: [3, 4] },
      { stmt: 's6', by: 'def', ref: 'surj', cites: [5] },
    ],
  ],
  wrong: [
    [
      { stmt: 's1', by: 'assume' },
      { stmt: 's2', by: 'assume' },
      { stmt: 's4', by: 'def', ref: 'surj', cites: [1, 2] },
      { stmt: 's3', by: 'def', ref: 'surj', cites: [1, 2] },
      { stmt: 's5', by: 'def', ref: 'comp', cites: [3, 4] },
      { stmt: 's6', by: 'def', ref: 'surj', cites: [5] },
    ],
    [
      { stmt: 's1', by: 'assume' },
      { stmt: 's2', by: 'assume' },
      { stmt: 'w1', by: 'def', ref: 'surj', cites: [1, 2] },
      { stmt: 's6', by: 'def', ref: 'surj', cites: [3] },
    ],
  ],
};

// ── workshop 4: the diagonal ──

export const DIAG_UNCOUNT: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.diag-uncount',
    statement: bi('Множество S всех бесконечных последовательностей из нулей и единиц несчётно.', 'The set S of all infinite sequences of zeros and ones is uncountable.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Предположим противное: S счётно, и все его элементы занумерованы: s₁, s₂, s₃, …', 'Suppose the opposite: S is countable, and all its elements are numbered s₁, s₂, s₃, …') },
      { id: 'b', text: bi('Построим последовательность d: её k-я цифра противоположна k-й цифре последовательности s_k.', 'Build the sequence d: its k-th digit is the opposite of the k-th digit of s_k.'), need: 'a' },
      { id: 'c', text: bi('Последовательность d бесконечна и состоит из нулей и единиц, поэтому d ∈ S.', 'The sequence d is infinite and made of zeros and ones, so d ∈ S.'), need: 'b' },
      { id: 'e', text: bi('Для каждого k последовательность d отличается от s_k в k-м разряде, поэтому d ≠ s_k.', 'For every k the sequence d differs from s_k in place k, so d ≠ s_k.'), need: 'b' },
      { id: 'f', text: bi('Значит, d не получила номера, хотя нумерация обещала охватить все элементы S.', 'So d has no number, although the numbering promised to cover all elements of S.'), need: { all: ['c', 'e'] } },
      { id: 'g', text: bi('Противоречие показывает, что S несчётно.', 'The contradiction shows that S is uncountable.'), need: 'f' },
      { id: 'x1', text: bi('Построим последовательность d, взяв k-ю цифру последовательности s_k без изменений.', 'Build the sequence d by taking the k-th digit of s_k unchanged.'), distractor: bi('такая последовательность может совпасть с одной из s_k, и рассуждение ничего не докажет.', 'such a sequence may equal one of the s_k, and the argument proves nothing.') },
      { id: 'x2', text: bi('Поставим d в начало нумерации, и нумерация станет полной.', 'Put d at the head of the numbering, and the numbering becomes complete.'), distractor: bi('по новой нумерации диагональ построит новую последовательность вне её; доказательство опровергает любую нумерацию, в том числе исправленную.', 'from the new numbering the diagonal builds a new sequence outside it; the proof refutes every numbering, the corrected one included.') },
    ],
  },
  right: [['a', 'b', 'c', 'e', 'f', 'g'], ['a', 'b', 'e', 'c', 'f', 'g']],
  wrong: [['a', 'b', 'e', 'f', 'g'], ['a', 'x1', 'c', 'e', 'f', 'g'], ['a', 'b', 'c', 'e', 'x2', 'g']],
};

// ── workshop 5: the halting problem ──

export const HALTING: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.halting',
    statement: bi('Не существует программы halts(P, x), которая для любой программы P и любого входа x за конечное время верно отвечает, остановится ли P на входе x.', 'There is no program halts(P, x) that, for any program P and any input x, answers correctly in finite time whether P halts on input x.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Предположим, что такая программа halts есть: она всегда останавливается и отвечает «да», если P на входе x останавливается, и «нет», если P работает вечно.', 'Suppose such a program halts exists: it always halts and answers “yes” if P halts on input x and “no” if P runs forever.') },
      { id: 'b', text: bi('Напишем программу trouble(P): она вызывает halts(P, P); на ответ «да» trouble уходит в вечный цикл, на ответ «нет» останавливается.', 'Write a program trouble(P): it calls halts(P, P); on “yes” trouble goes into an endless loop, on “no” it halts.'), need: 'a' },
      { id: 'c', text: bi('Запустим trouble на её собственном тексте и посмотрим, что ответит halts(trouble, trouble).', 'Run trouble on its own text and see what halts(trouble, trouble) answers.'), need: 'b' },
      { id: 'd', text: bi('Если halts ответила «да», то trouble(trouble) по своему устройству уходит в вечный цикл, то есть halts ошиблась.', 'If halts answered “yes”, then trouble(trouble) goes into an endless loop by its design, so halts was wrong.'), need: 'c', group: 'cases' },
      { id: 'e', text: bi('Если halts ответила «нет», то trouble(trouble) останавливается, то есть halts снова ошиблась.', 'If halts answered “no”, then trouble(trouble) halts, so halts was wrong again.'), need: 'c', group: 'cases' },
      { id: 'f', text: bi('Других ответов у halts нет, и в обоих случаях она ошибается на входе (trouble, trouble).', 'halts has no other answers, and in both cases it is wrong on the input (trouble, trouble).'), need: { all: ['d', 'e'] } },
      { id: 'g', text: bi('Это противоречит предположению, поэтому программы halts не существует: проблема остановки неразрешима.', 'This contradicts the assumption, so the program halts does not exist: the halting problem is undecidable.'), need: 'f' },
      { id: 'x1', text: bi('Запустим trouble на программе, которая сразу останавливается.', 'Run trouble on a program that halts at once.'), distractor: bi('на чужой программе trouble ведёт себя предсказуемо, и противоречия нет; оно возникает, только когда trouble получает свой собственный текст.', 'on another program trouble behaves predictably, and there is no contradiction; it arises only when trouble gets its own text.') },
      { id: 'x2', text: bi('Программа halts может думать сколь угодно долго, поэтому противоречия нет.', 'The program halts may think as long as it likes, so there is no contradiction.'), distractor: bi('по предположению halts всегда отвечает за конечное время; если позволить ей не отвечать, это уже другая программа.', 'by assumption halts always answers in finite time; a program allowed not to answer is a different one.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'f', 'g'], ['a', 'b', 'c', 'e', 'd', 'f', 'g']],
  wrong: [['a', 'c', 'b', 'd', 'e', 'f', 'g'], ['a', 'b', 'x1', 'd', 'e', 'f', 'g'], ['a', 'b', 'c', 'd', 'f', 'g']],
};

// ── workshop 6: a false proof that symmetric and transitive means reflexive ──

const fe = (id: string, claim: Bi, steps: Bi[], wrong: number, reasons: { id: string; text: Bi; correct?: boolean; why?: Bi }[], keys: { ru: string[][]; en: string[][] }, explain: Bi, rightReason: string, wrongReason: string): ProofCase => ({
  mode: 'finderror',
  problem: { id, claim, steps, wrong, reasons, keys, explain },
  right: [{ step: wrong, reason: rightReason }],
  wrong: [{ step: wrong, reason: wrongReason }, { step: wrong === 0 ? 1 : 0, reason: rightReason }],
});

export const SYM_TRANS: ProofCase = fe(
  'csmath.m03.sym-trans',
  bi('«Теорема»: всякое симметричное и транзитивное отношение R на множестве X рефлексивно.', '“Theorem”: every symmetric and transitive relation R on a set X is reflexive.'),
  [
    bi('Пусть R симметрично и транзитивно, и a — любой элемент X.', 'Let R be symmetric and transitive, and let a be any element of X.'),
    bi('Возьмём b ∈ X, для которого a R b.', 'Take b ∈ X with a R b.'),
    bi('По симметричности b R a.', 'By symmetry, b R a.'),
    bi('По транзитивности из a R b и b R a получаем a R a.', 'By transitivity, a R b and b R a give a R a.'),
    bi('Элемент a был любым, значит, R рефлексивно.', 'The element a was arbitrary, so R is reflexive.'),
  ],
  1,
  [
    { id: 'none', text: bi('Такого b может не быть: у элемента a может не оказаться ни одной пары', 'Such a b may not exist: the element a may have no pairs at all'), correct: true },
    { id: 'sym', text: bi('Симметричность здесь применена неверно', 'Symmetry is applied wrongly here'), why: bi('из a R b симметричность даёт b R a, этот шаг верен.', 'from a R b symmetry gives b R a; this step is right.') },
    { id: 'trans', text: bi('Транзитивность нельзя применить, когда c = a', 'Transitivity cannot be applied when c = a'), why: bi('транзитивность верна для любых a, b, c, в том числе при c = a.', 'transitivity holds for any a, b, c, including c = a.') },
  ],
  { ru: [['нет', 'пар'], ['может', 'не', 'существ'], ['нет', 'такого']], en: [['no', 'pair'], ['may', 'not', 'exist'], ['no', 'such']] },
  bi('Шаг 2 без всякого основания предполагает, что у a есть пара. Пустое отношение на X = {1} симметрично и транзитивно, но не рефлексивно: пары (1, 1) в нём нет.', 'Step 2 assumes without any ground that a has a pair. The empty relation on X = {1} is symmetric and transitive but not reflexive: it lacks the pair (1, 1).'),
  'none',
  'sym',
);

// ── problems book: find the error ──

export const SQUARE_BIJ: ProofCase = fe(
  'csmath.m03.square-bij',
  bi('«Теорема»: функция f: ℝ → ℝ, f(x) = x², — биекция.', '“Theorem”: the function f: ℝ → ℝ, f(x) = x², is a bijection.'),
  [
    bi('Проверим инъективность. Пусть f(x₁) = f(x₂), то есть x₁² = x₂².', 'Check injectivity. Let f(x₁) = f(x₂), that is, x₁² = x₂².'),
    bi('Извлечём корень из обеих частей: x₁ = x₂.', 'Take the square root of both sides: x₁ = x₂.'),
    bi('Проверим сюръективность. Возьмём y ∈ ℝ и положим x = √y.', 'Check surjectivity. Take y ∈ ℝ and let x = √y.'),
    bi('Тогда f(x) = (√y)² = y.', 'Then f(x) = (√y)² = y.'),
    bi('Значит, f инъективна и сюръективна, то есть биекция.', 'So f is injective and surjective, that is, a bijection.'),
  ],
  1,
  [
    { id: 'sign', text: bi('Из x₁² = x₂² следует только x₁ = x₂ или x₁ = −x₂', 'x₁² = x₂² gives only x₁ = x₂ or x₁ = −x₂'), correct: true },
    { id: 'root', text: bi('Корень из отрицательного числа не определён', 'The square root of a negative number is not defined'), why: bi('это ошибка шага 3, но первая ошибка стоит раньше.', 'this is the error of step 3, but the first error comes earlier.') },
    { id: 'def', text: bi('Неверно записано определение инъективности', 'The definition of injectivity is written wrongly'), why: bi('шаг 1 начинает проверку инъективности правильно.', 'step 1 starts the check of injectivity correctly.') },
  ],
  { ru: [['минус'], ['знак'], ['-x'], ['−x']], en: [['minus'], ['sign'], ['negative', 'x'], ['-x']] },
  bi('f(2) = f(−2) = 4, поэтому f не инъекция; кроме того, у y = −1 нет прообраза, поэтому f не сюръекция. Первая ошибка допущена в шаге 2: при извлечении корня потерян знак.', 'f(2) = f(−2) = 4, so f is not an injection; besides, y = −1 has no preimage, so f is not a surjection. The first error is step 2: the sign was lost when taking the root.'),
  'sign',
  'root',
);

export const ROWS_UNCOUNT: ProofCase = fe(
  'csmath.m03.rows-uncount',
  bi('«Теорема»: множество пар натуральных чисел ℕ × ℕ несчётно.', '“Theorem”: the set ℕ × ℕ of pairs of natural numbers is uncountable.'),
  [
    bi('Запишем пары в таблицу: в строке a стоят пары (a, 1), (a, 2), (a, 3), …', 'Write the pairs in a table: row a holds the pairs (a, 1), (a, 2), (a, 3), …'),
    bi('Будем нумеровать пары по строкам: (1, 1), (1, 2), (1, 3), …', 'Number the pairs row by row: (1, 1), (1, 2), (1, 3), …'),
    bi('Первая строка бесконечна, поэтому до пары (2, 1) такой обход не дойдёт никогда.', 'The first row is infinite, so this walk never reaches the pair (2, 1).'),
    bi('Значит, нумерации множества ℕ × ℕ не существует, и оно несчётно.', 'So no numbering of ℕ × ℕ exists, and the set is uncountable.'),
  ],
  3,
  [
    { id: 'one', text: bi('Неудачная нумерация не доказывает, что удачной нет', 'A failed numbering does not prove that no good one exists'), correct: true },
    { id: 'row', text: bi('Первая строка таблицы конечна', 'The first row of the table is finite'), why: bi('в первой строке стоит пара (1, s) для каждого s, поэтому строка бесконечна.', 'the first row holds the pair (1, s) for every s; it is infinite.') },
    { id: 'table', text: bi('Пары нельзя записать в таблицу', 'Pairs cannot be written into a table'), why: bi('таблица с бесконечными строками и столбцами вмещает все пары.', 'a table with infinite rows and columns holds all the pairs.') },
  ],
  { ru: [['другой', 'нумерац'], ['диагонал'], ['одна', 'нумерац']], en: [['another', 'number'], ['diagonal'], ['one', 'number']] },
  bi('Шаги 1–3 верны, и обход по строкам не нумерует все пары. Но из провала одного способа нельзя заключить, что все способы провалятся: обход по диагоналям нумерует все пары, так что ℕ × ℕ счётно.', 'Steps 1–3 are right: the row-by-row walk does fail. But the failure of one way does not mean every way fails: the walk along the diagonals numbers all the pairs, so ℕ × ℕ is countable.'),
  'one',
  'row',
);

// ── exam: two compositions and the countability of finite strings ──

export const COMP_INJ_F: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.exam-comp-inj',
    statement: bi('Пусть f: A → B и g: B → C. Если g ∘ f инъективна, то f инъективна.', 'Let f: A → B and g: B → C. If g ∘ f is injective, then f is injective.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть g ∘ f инъективна.', 'Let g ∘ f be injective.') },
      { id: 'b', text: bi('Пусть f(x₁) = f(x₂) для некоторых x₁, x₂ ∈ A.', 'Let f(x₁) = f(x₂) for some x₁, x₂ ∈ A.'), need: 'a' },
      { id: 'c', text: bi('Применим g к обеим частям: g(f(x₁)) = g(f(x₂)), то есть (g ∘ f)(x₁) = (g ∘ f)(x₂).', 'Apply g to both sides: g(f(x₁)) = g(f(x₂)), that is, (g ∘ f)(x₁) = (g ∘ f)(x₂).'), need: 'b' },
      { id: 'd', text: bi('Функция g ∘ f инъективна, поэтому x₁ = x₂.', 'The function g ∘ f is injective, so x₁ = x₂.'), need: 'c' },
      { id: 'g', text: bi('Из f(x₁) = f(x₂) следует x₁ = x₂, значит, f инъективна.', 'f(x₁) = f(x₂) implies x₁ = x₂, so f is injective.'), need: 'd' },
      { id: 'x1', text: bi('Функция g инъективна, поэтому x₁ = x₂.', 'The function g is injective, so x₁ = x₂.'), distractor: bi('про g ничего не известно: инъективна только композиция.', 'nothing is known about g: only the composition is injective.') },
      { id: 'x2', text: bi('Пусть g(y₁) = g(y₂) для некоторых y₁, y₂ ∈ B.', 'Let g(y₁) = g(y₂) for some y₁, y₂ ∈ B.'), distractor: bi('так начинается доказательство инъективности g, а g может и не быть инъекцией.', 'this is how a proof that g is injective starts, and g need not be an injection.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g']],
  wrong: [['a', 'b', 'x1', 'g'], ['a', 'x2', 'c', 'd', 'g'], ['a', 'c', 'b', 'd', 'g']],
};

export const COMP_SURJ_G: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.exam-comp-surj',
    statement: bi('Пусть f: A → B и g: B → C. Если g ∘ f сюръективна, то g сюръективна.', 'Let f: A → B and g: B → C. If g ∘ f is surjective, then g is surjective.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть g ∘ f сюръективна.', 'Let g ∘ f be surjective.') },
      { id: 'b', text: bi('Возьмём любой z ∈ C.', 'Take any z ∈ C.'), need: 'a' },
      { id: 'c', text: bi('Так как g ∘ f сюръективна, есть x ∈ A, для которого g(f(x)) = z.', 'Since g ∘ f is surjective, there is x ∈ A with g(f(x)) = z.'), need: 'b' },
      { id: 'd', text: bi('Положим y = f(x); это элемент B, и g(y) = z.', 'Let y = f(x); this is an element of B, and g(y) = z.'), need: 'c' },
      { id: 'g', text: bi('Каждый z ∈ C — выход g, значит, g сюръективна.', 'Every z ∈ C is an output of g, so g is surjective.'), need: 'd' },
      { id: 'x1', text: bi('Так как f сюръективна, есть x ∈ A, для которого f(x) = z.', 'Since f is surjective, there is x ∈ A with f(x) = z.'), distractor: bi('f ведёт в B, а z лежит в C; к тому же о сюръективности f ничего не известно.', 'f leads into B, and z lies in C; besides, nothing is known about f being surjective.') },
      { id: 'x2', text: bi('Положим y = z; тогда g(y) = z.', 'Let y = z; then g(y) = z.'), distractor: bi('z лежит в C, а вход g должен лежать в B.', 'z lies in C, while an input of g must lie in B.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g']],
  wrong: [['a', 'b', 'x1', 'd', 'g'], ['a', 'b', 'x2', 'g'], ['a', 'c', 'b', 'd', 'g']],
};

export const FINITE_STRINGS: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m03.exam-finite-strings',
    statement: bi('Множество всех конечных строк из букв a и b (включая пустую строку) счётно.', 'The set of all finite strings of the letters a and b (the empty string included) is countable.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Расположим строки по длине: сначала пустая, затем строки длины 1, затем длины 2 и так далее.', 'Arrange the strings by length: first the empty one, then the strings of length 1, then of length 2 and so on.') },
      { id: 'b', text: bi('Строки одной длины n расположим по алфавиту; их 2ⁿ, то есть конечное число.', 'Arrange the strings of one length n alphabetically; there are 2ⁿ of them, a finite number.'), need: 'a' },
      { id: 'c', text: bi('Занумеруем строки подряд в этом порядке числами 1, 2, 3, …', 'Number the strings in this order by 1, 2, 3, …'), need: 'b' },
      { id: 'd', text: bi('У каждой строки конечная длина n, поэтому перед ней стоит лишь конечное число строк, и она получает конечный номер.', 'Every string has a finite length n, so only finitely many strings stand before it, and it gets a finite number.'), need: 'c' },
      { id: 'e', text: bi('Разные строки стоят на разных местах, и каждое место занято какой-то строкой.', 'Different strings stand in different places, and every place is taken by some string.'), need: 'c' },
      { id: 'g', text: bi('Нумерация задаёт биекцию между натуральными числами и множеством строк, значит, множество строк счётно.', 'The numbering is a bijection between the natural numbers and the set of strings, so the set is countable.'), need: { all: ['d', 'e'] } },
      { id: 'x1', text: bi('Расположим все строки по алфавиту: a, aa, aaa, …', 'Arrange all strings alphabetically: a, aa, aaa, …'), distractor: bi('тогда строка b не получит номера: перед ней бесконечно много строк из одних a.', 'then the string b gets no number: infinitely many strings of a alone stand before it.') },
      { id: 'x2', text: bi('По диагональному аргументу таких строк несчётно много.', 'By the diagonal argument there are uncountably many such strings.'), distractor: bi('диагональ строит бесконечную строку, а здесь все строки конечны, и построенной строки в нашем множестве нет.', 'the diagonal builds an infinite string, while all the strings here are finite, so the string built is not in our set.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g'], ['a', 'b', 'c', 'e', 'd', 'g']],
  wrong: [['x1', 'b', 'c', 'd', 'e', 'g'], ['a', 'b', 'c', 'd', 'g'], ['a', 'c', 'b', 'd', 'e', 'g']],
};

export const M03_PROOFS: ProofCase[] = [BIJ_LESSON, BIJ_EXAM_A, BIJ_EXAM_B, INVERSE_BIJ, RUSSELL, INJ_COMP, SAME_REM, SURJ_COMP, DIAG_UNCOUNT, HALTING, SYM_TRANS, SQUARE_BIJ, ROWS_UNCOUNT, COMP_INJ_F, COMP_SURJ_G, FINITE_STRINGS];
