// The level check of part 1 «Язык математики» (modules 1–4, plan §4.1):
// negating two quantifiers, a contradiction from steps, a bijection or an
// equivalence relation, induction from steps and the invariant of a simple
// machine. A learner who passes it may skip the lessons of part 1. None of
// the tasks repeats a lesson task.

import { bi } from '../../../core/i18n';
import type { PlacementTask, QuizItem } from '../../../core/types';
import { math, mcq, options } from '../shared';
import { foSpec, propSpec } from './logic';

const P = (x: string) => `csmath.place.p1.${x}`;

const order = (id: string, prompt: ReturnType<typeof bi>, steps: [ReturnType<typeof bi>, ReturnType<typeof bi>?][], concepts: string[], key = false): QuizItem => ({
  id, kind: 'order', prompt, concepts, ...(key ? { key: true } : {}),
  steps: steps.map(([text, why], i) => ({ id: `s${i + 1}`, text, ...(why ? { why } : {}) })),
});

export const M01_PLACEMENT: PlacementTask[] = [
  {
    id: P('negate'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.negation-rules'],
    item: math(P('negate-q'), bi('Запишите отрицание формулы ∀x (Px → ∃y Rxy) так, чтобы знак ¬ стоял только перед предикатами.', 'Write the negation of ∀x (Px → ∃y Rxy) so that the sign ¬ stands only before predicates.'), foSpec('∃x (Px ∧ ∀y ¬Rxy)', { inside: true }), { key: true, concepts: ['csmath.negation-rules'] }),
  },
  {
    id: P('implication'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.implication', 'csmath.logical-equivalence'],
    item: math(P('implication-q'), bi('Запишите формулу, равносильную ¬(P → (Q ∨ R)), без стрелок и с отрицаниями только перед переменными.', 'Write a formula equivalent to ¬(P → (Q ∨ R)) without arrows and with negations only before variables.'), propSpec('P ∧ ¬Q ∧ ¬R', ['P', 'Q', 'R'], { rules: { without: ['imp', 'iff'], withoutWhy: bi('В ответе не должно быть стрелок.', 'The answer must contain no arrows.') } }), { concepts: ['csmath.implication'] }),
  },
  {
    id: P('contradiction'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.contradiction-proof'],
    item: order(P('contradiction-q'), bi('Расставьте шаги доказательства того, что простых чисел бесконечно много, в правильном порядке.', 'Put the steps of the proof that there are infinitely many primes in the right order.'), [
      [bi('Предположим, что простых чисел конечное число: p₁, p₂, …, pₖ.', 'Suppose there are finitely many primes: p₁, p₂, …, pₖ.')],
      [bi('Рассмотрим число N = p₁ · p₂ · … · pₖ + 1.', 'Consider the number N = p₁ · p₂ · … · pₖ + 1.')],
      [bi('N больше 1, поэтому у него есть простой делитель p.', 'N is greater than 1, so it has a prime divisor p.')],
      [bi('Число p совпадает с одним из чисел p₁, …, pₖ, поэтому p делит произведение p₁ · … · pₖ.', 'The prime p is one of p₁, …, pₖ, so p divides the product p₁ · … · pₖ.')],
      [bi('Тогда p делит разность N − p₁ · … · pₖ = 1, а простое число не делит 1.', 'Then p divides the difference N − p₁ · … · pₖ = 1, and a prime does not divide 1.')],
      [bi('Значит, предположение ложно, и простых чисел бесконечно много.', 'So the assumption is false, and there are infinitely many primes.')],
    ], ['csmath.contradiction-proof'], true),
  },
  {
    id: P('bijection'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.bijection'],
    item: mcq(P('bijection-q'), bi('Функция f из целых чисел в целые числа задана формулой f(n) = 2n + 1. Какое утверждение верно?', 'A function f from the integers to the integers is given by f(n) = 2n + 1. Which statement is true?'), options(
      [bi('f — инъекция, но не сюръекция', 'f is an injection but not a surjection'), bi('Да: разные n дают разные 2n + 1, но чётные числа не получаются никогда.', 'Yes: different n give different 2n + 1, but even numbers are never reached.')],
      [bi('f — биекция', 'f is a bijection'), bi('Чётных чисел, например 4, функция f не принимает ни при каком n, поэтому f не сюръекция.', 'Even numbers such as 4 are not values of f, so f is not a surjection.')],
      [bi('f — сюръекция, но не инъекция', 'f is a surjection but not an injection'), bi('Если 2a + 1 = 2b + 1, то a = b, так что f — инъекция. А сюръекцией f не будет, потому что чётных значений она не принимает.', 'If 2a + 1 = 2b + 1, then a = b, so f is an injection. It is not a surjection, though, because it never takes an even value.')],
    ), { concepts: ['csmath.bijection'] }),
  },
  {
    id: P('equivalence'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.equivalence-relation'],
    item: mcq(P('equivalence-q'), bi('На множестве людей задано отношение «x и y родились в один и тот же месяц». Какое утверждение верно?', 'On a set of people the relation “x and y were born in the same month” is defined. Which statement is true?'), options(
      [bi('Это отношение эквивалентности, и оно разбивает людей не больше чем на 12 классов', 'It is an equivalence relation, and it splits the people into at most 12 classes'), bi('Да: отношение рефлексивно, симметрично и транзитивно, а каждый класс состоит из людей, родившихся в одном месяце.', 'Yes: the relation is reflexive, symmetric and transitive, and each class consists of the people born in one month.')],
      [bi('Оно не транзитивно', 'It is not transitive'), bi('Если x и y родились в одном месяце, и y и z тоже, то x и z родились в том же месяце.', 'If x and y were born in one month, and so were y and z, then x and z were born in that same month.')],
      [bi('Это частичный порядок', 'It is a partial order'), bi('Частичный порядок антисимметричен, а здесь из xRy и yRx не следует x = y.', 'A partial order is antisymmetric, and here xRy and yRx do not imply x = y.')],
    ), { concepts: ['csmath.equivalence-relation'] }),
  },
  {
    id: P('induction'), kind: 'quiz', level: 'experienced', key: true, concepts: ['csmath.induction'],
    item: order(P('induction-q'), bi('Расставьте шаги доказательства по индукции того, что 1 + 3 + 5 + … + (2n − 1) = n² для всех n ≥ 1.', 'Put the steps of the proof by induction that 1 + 3 + 5 + … + (2n − 1) = n² for all n ≥ 1 in order.'), [
      [bi('Обозначим через P(n) утверждение «сумма первых n нечётных чисел равна n²».', 'Let P(n) be the statement “the sum of the first n odd numbers equals n²”.')],
      [bi('База индукции: при n = 1 сумма состоит из одного слагаемого и равна 1 = 1².', 'Base case: for n = 1 the sum has one term and equals 1 = 1².')],
      [bi('Предположим, что P(k) верно для некоторого k ≥ 1.', 'Assume P(k) holds for some k ≥ 1.')],
      [bi('Тогда 1 + 3 + … + (2k − 1) + (2k + 1) = k² + 2k + 1.', 'Then 1 + 3 + … + (2k − 1) + (2k + 1) = k² + 2k + 1.')],
      [bi('k² + 2k + 1 = (k + 1)², то есть P(k + 1) верно.', 'k² + 2k + 1 = (k + 1)², that is, P(k + 1) holds.')],
      [bi('По индукции P(n) верно для всех n ≥ 1.', 'By induction P(n) holds for all n ≥ 1.')],
    ], ['csmath.induction'], true),
  },
  {
    id: P('invariant'), kind: 'quiz', level: 'experienced', key: false, concepts: ['csmath.invariant'],
    item: mcq(P('invariant-q'), bi('Робот стоит в точке (0, 0) и за один ход сдвигается на одну клетку по диагонали: к (x ± 1, y ± 1). Может ли он попасть в точку (3, 4)?', 'A robot stands at (0, 0) and in one move goes one square diagonally: to (x ± 1, y ± 1). Can it reach the point (3, 4)?'), options(
      [bi('Нет: сумма x + y всегда остаётся чётной, а 3 + 4 нечётно', 'No: the sum x + y always stays even, and 3 + 4 is odd'), bi('Верно: каждый ход меняет сумму x + y на −2, 0 или 2, поэтому её чётность сохраняется.', 'Right: every move changes the sum x + y by −2, 0 or 2, so its parity is preserved.')],
      [bi('Да, за семь ходов', 'Yes, in seven moves'), bi('После нечётного числа ходов обе координаты x и y нечётны, а координата 4 чётная, поэтому за семь ходов робот в (3, 4) не попадёт.', 'After an odd number of moves both coordinates x and y are odd, and the coordinate 4 is even, so the robot cannot reach (3, 4) in seven moves.')],
      [bi('Да, если ходов достаточно много', 'Yes, given enough moves'), bi('Число ходов ничего не меняет: свойство «сумма x + y чётна» выполняется после каждого хода.', 'The number of moves changes nothing: the property “the sum x + y is even” holds after every move.')],
    ), { concepts: ['csmath.invariant'] }),
  },
  {
    id: P('counterexample'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.counterexample'],
    item: math(P('counterexample-q'), bi('Опровергните утверждение «для каждого натурального n число n² − n + 11 простое»: впишите n, при котором оно ложно, в виде n = …', 'Refute the claim “for every natural n the number n² − n + 11 is prime”: give an n for which it is false, as n = …'), { type: 'counterexample', claim: 'isprime(n^2 - n + 11)', vars: ['n'], where: ['n >= 1'], int: true }, { concepts: ['csmath.counterexample'] }),
  },
];
