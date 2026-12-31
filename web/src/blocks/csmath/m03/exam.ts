// The exam of module 3 (plan §5, module 3): prove that a function is a
// bijection (critical, 25), determine the properties of a relation (critical,
// 20), compute with sets (15), prove a statement about composition (15),
// count with the diagonal walk or the diagonal argument (10) and the beyond
// task, the countability of finite strings (15). Every slot is a pool of two
// variants, numbers come from generators, and no task repeats a lesson task.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { examTab, math, mathTask, proofTask } from '../shared';
import { EXAM_GEN } from './problems/sets';
import { BIJ_EXAM_A, BIJ_EXAM_B, COMP_INJ_F, COMP_SURJ_G, FINITE_STRINGS } from './proofs';

const E = 'csmath.exam.m03';

const BIJ = [
  proofTask(`${E}.bij-a`, BIJ_EXAM_A, bi('f(x) = 5x − 3 — биекция ℝ на ℝ', 'f(x) = 5x − 3 is a bijection of ℝ onto ℝ'), bi('Докажите, что функция f: ℝ → ℝ, f(x) = 5x − 3, — биекция: соберите доказательство инъективности и сюръективности по шагам с обоснованиями.', 'Prove that the function f: ℝ → ℝ, f(x) = 5x − 3, is a bijection: assemble the proof of injectivity and surjectivity step by step with justifications.'), { weight: 25, critical: true, pool: 'bij', concepts: ['csmath.bijection'] }),
  proofTask(`${E}.bij-b`, BIJ_EXAM_B, bi('f(x) = −2x + 7 — биекция ℚ на ℚ', 'f(x) = −2x + 7 is a bijection of ℚ onto ℚ'), bi('Докажите, что функция f: ℚ → ℚ, f(x) = −2x + 7, — биекция: соберите доказательство инъективности и сюръективности по шагам с обоснованиями.', 'Prove that the function f: ℚ → ℚ, f(x) = −2x + 7, is a bijection: assemble the proof of injectivity and surjectivity step by step with justifications.'), { weight: 25, critical: true, pool: 'bij', concepts: ['csmath.bijection'] }),
];

const COMP = [
  proofTask(`${E}.comp-inj`, COMP_INJ_F, bi('Если g ∘ f инъективна, то f инъективна', 'If g ∘ f is injective, then f is injective'), bi('Докажите: если композиция g ∘ f инъективна, то инъективна функция f. Соберите доказательство из блоков, лишние оставьте в стороне.', 'Prove: if the composition g ∘ f is injective, then the function f is injective. Assemble the proof from blocks and leave the superfluous ones aside.'), { weight: 15, pool: 'comp', concepts: ['csmath.composition', 'csmath.injection'] }),
  proofTask(`${E}.comp-surj`, COMP_SURJ_G, bi('Если g ∘ f сюръективна, то g сюръективна', 'If g ∘ f is surjective, then g is surjective'), bi('Докажите: если композиция g ∘ f сюръективна, то сюръективна функция g. Соберите доказательство из блоков, лишние оставьте в стороне.', 'Prove: if the composition g ∘ f is surjective, then the function g is surjective. Assemble the proof from blocks and leave the superfluous ones aside.'), { weight: 15, pool: 'comp', concepts: ['csmath.composition', 'csmath.surjection'] }),
];

const STRINGS = proofTask(`${E}.strings`, FINITE_STRINGS, bi('Конечные строки счётны', 'Finite strings are countable'), bi('Докажите, что множество всех конечных строк из букв a и b счётно: соберите нумерацию из блоков. Такой задачи в уроках не было, но все нужные шаги вы знаете по обходу пар.', 'Prove that the set of all finite strings of the letters a and b is countable: assemble a numbering from blocks. The lessons had no such task, but you know every step from the walk over pairs.'), { weight: 15, beyond: true, pool: 'beyond', concepts: ['csmath.countable'] });

export const M03_EXAM: Exam = {
  id: E,
  block: 'csmath',
  title: bi('Экзамен модуля 3', 'Module 3 exam'),
  intro: bi(
    'В экзамене шесть заданий. Нужно доказать, что функция — биекция, определить свойства отношения, вычислить выражение с множествами, доказать утверждение о композиции, найти номер в нумерации пар или диагональную строку и, в задании за пределами уроков, разобраться со счётностью конечных строк. Первые два задания критические: без них экзамен не засчитывается, даже если остальные решены. Справочник курса открыт на всё время экзамена.',
    'The exam has six tasks. You prove that a function is a bijection, determine the properties of a relation, compute a set expression, prove a statement about composition, find a place in the numbering of pairs or a diagonal string, and, in a task beyond the lessons, deal with the countability of finite strings. The first two tasks are critical: without them the exam does not count even if the others are solved. The course handbook is open for the whole exam.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['csmath-handbook'],
  inTab: examTab([...BIJ, ...COMP, STRINGS]),
  tasks: [
    ...BIJ.map((w) => w.task),
    mathTask(`${E}.rel-pairs`, math(`${E}.rel-pairs-q`, bi('На множестве $\\{1, 2, 3, 4, 5\\}$ задано отношение {R}. Запишите четвёрку из нулей и единиц: рефлексивно ли оно, симметрично ли, антисимметрично ли, транзитивно ли (1 — да, 0 — нет).', 'On the set $\\{1, 2, 3, 4, 5\\}$ the relation {R} is given. Write a quadruple of zeros and ones: is it reflexive, symmetric, antisymmetric, transitive (1 for yes, 0 for no).'), EXAM_GEN.examRelPairs, { concepts: ['csmath.equivalence-relation', 'csmath.partial-order'] }), { weight: 20, critical: true, pool: 'rel' }),
    mathTask(`${E}.rel-rule`, math(`${E}.rel-rule-q`, bi('На множестве $\\{1, 2, 3, 4, 5, 6\\}$ число $a$ связано с $b$, если {rule}. Запишите четвёрку из нулей и единиц: рефлексивно ли это отношение, симметрично ли, антисимметрично ли, транзитивно ли.', 'On the set $\\{1, 2, 3, 4, 5, 6\\}$ the number $a$ is related to $b$ if {ruleEn}. Write a quadruple of zeros and ones: is this relation reflexive, symmetric, antisymmetric, transitive.'), EXAM_GEN.examRelRule, { concepts: ['csmath.equivalence-relation', 'csmath.partial-order'] }), { weight: 20, critical: true, pool: 'rel' }),
    mathTask(`${E}.set-three`, math(`${E}.set-three-q`, bi('Пусть $U = \\{1, 2, \\dots, 12\\}$, {A}, {B}, {C}. Найдите {expr}; штрих означает дополнение до $U$.', 'Let $U = \\{1, 2, \\dots, 12\\}$, {A}, {B}, {C}. Find {expr}; the prime means the complement within $U$.'), EXAM_GEN.examSetThree, { concepts: ['csmath.set-operations'], keyboard: ['sets', 'numbers'] }), { weight: 15, pool: 'sets' }),
    mathTask(`${E}.card`, math(`${E}.card-q`, bi('Даны {A} и {B}. Сколько элементов в множестве $\\mathcal{P}(A) \\times B$?', 'Given {A} and {B}. How many elements does the set $\\mathcal{P}(A) \\times B$ have?'), EXAM_GEN.examCard, { concepts: ['csmath.power-set', 'csmath.cartesian-product'] }), { weight: 15, pool: 'sets' }),
    ...COMP.map((w) => w.task),
    mathTask(`${E}.pair-back`, math(`${E}.pair-back-q`, bi('Портье расселяет колонну автобусов обходом по диагоналям: сначала пары $(b, s)$ с $b + s = 1$, потом пары с $b + s = 2$ и так далее, на каждой диагонали по возрастанию $b$; автобусом 0 считаются старые жильцы, а комнаты нумеруются с 1. Кому достанется комната {n}? Запишите пару $(b, s)$.', 'The porter settles a column of buses with the walk along the diagonals: first the pairs $(b, s)$ with $b + s = 1$, then the pairs with $b + s = 2$ and so on, along each diagonal by increasing $b$; bus 0 is the old residents, and rooms are numbered from 1. Who gets room {n}? Write the pair $(b, s)$.'), EXAM_GEN.examPairBack, { concepts: ['csmath.countable'] }), { weight: 10, pool: 'count' }),
    mathTask(`${E}.diag`, math(`${E}.diag-q`, bi('Первые восемь строк списка начинаются так:  \n{rows}  \nЗапишите через запятую первые восемь цифр строки, которую строит диагональный аргумент.', 'The first eight rows of a list start like this:  \n{rowsEn}  \nWrite, separated by commas, the first eight digits of the string built by the diagonal argument.'), EXAM_GEN.examDiag, { concepts: ['csmath.diagonal-argument'] }), { weight: 10, pool: 'count' }),
    STRINGS.task,
    mathTask(`${E}.shortlex`, math(`${E}.shortlex-q`, bi('Конечные строки из букв a и b нумеруются так: сначала пустая строка (номер 1), затем строки по возрастанию длины, а строки одной длины идут по алфавиту: a, b, aa, ab, ba, bb, aaa, … Какой номер у строки {w}?', 'Finite strings of the letters a and b are numbered like this: first the empty string (number 1), then the strings by increasing length, and strings of one length alphabetically: a, b, aa, ab, ba, bb, aaa, … What is the number of the string {w}?'), EXAM_GEN.examShortlex, { concepts: ['csmath.countable'] }), { weight: 15, beyond: true, pool: 'beyond' }),
  ],
  explain: [
    {
      id: `${E}.explain-diagonal`,
      prompt: bi('Объясните, почему список бесконечных двоичных строк нельзя исправить, добавив в него диагональную строку.', 'Explain why a list of infinite binary strings cannot be fixed by adding the diagonal string to it.'),
      keyPoints: [
        bi('Диагональная строка отличается от строки k в разряде k, поэтому её нет в списке.', 'The diagonal string differs from row k in place k, so it is not on the list.'),
        bi('После добавления получается новый список, и его диагональ даёт новую строку, которой в нём нет.', 'Adding it gives a new list, and its diagonal gives a new string that is not on it.'),
        bi('Рассуждение годится для любого списка, поэтому полного списка не существует: множество несчётно.', 'The argument works for any list, so no complete list exists: the set is uncountable.'),
      ],
    },
  ],
};

export const M03_EXAMS: Exam[] = [M03_EXAM];
