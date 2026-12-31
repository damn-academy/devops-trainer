// The exam of module 8 (plan §5, module 8). Critical: an «at least one»
// count by inclusion–exclusion in a new situation (licence plates; pool of
// two with a committee that must include a designer, 25) and stars and bars
// with lower bounds (20). Then paths through a point (15), a proof in steps
// (pool of two, 20) and the beyond task, the onto maps to a three-element set
// (20). Every task is tagged with its course goal (plan §9) in
// M08_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import * as X from './problems/exam-gen';
import { PASCAL, ROW_SUM } from './proofs';

const E = (x: string) => `csmath.exam.m08.${x}`;

const AT_LEAST: ExamTask[] = [
  mathTask(E('plates'), math(E('plates-q'), bi('Номер состоит из {L} символов, и каждый символ — одна из {a} букв или одна из {d} цифр. В номере должна быть хотя бы одна буква и хотя бы одна цифра. Сколько таких номеров? Ответ можно записать выражением со степенями.', 'A plate has {L} characters, and each character is one of {a} letters or one of {d} digits. The plate must contain at least one letter and at least one digit. How many such plates are there? The answer may be written as an expression with powers.'), X.platesMixed, { concepts: ['csmath.inclusion-exclusion'] }), { weight: 25, critical: true, pool: 'at-least' }),
  mathTask(E('committee'), math(E('committee-q'), bi('В отделе работают инженеры и дизайнеры: инженеров {m}, дизайнеров {w}. Сколькими способами можно выбрать комиссию из {k} человек, в которой есть хотя бы один дизайнер?', 'A department has {m} engineers and {w} designers. In how many ways can a panel of {k} people with at least one designer be chosen?'), X.committeeWithOne, { concepts: ['csmath.inclusion-exclusion', 'csmath.binomial-coefficient'] }), { weight: 25, critical: true, pool: 'at-least' }),
];

const STARS = mathTask(E('stars'), math(E('stars-q'), bi('Сколько решений в целых числах у уравнения {eq} = {n}, если {bounds}?', 'How many integer solutions does {eq} = {n} have if {bounds}?'), X.starsBounds, { concepts: ['csmath.stars-and-bars'] }), { weight: 20, critical: true });

const PATHS = mathTask(E('paths'), math(E('paths-q'), bi('По сетке идут из угла (0, 0) в угол ({A}, {B}), делая шаги только вправо и вверх. Сколько таких путей проходят через точку ({a}, {b})?', 'A walk on a grid goes from the corner (0, 0) to the corner ({A}, {B}) with steps only right and up. How many such walks pass through the point ({a}, {b})?'), X.pathsThrough, { concepts: ['csmath.binomial-coefficient', 'csmath.product-rule'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-pascal'), PASCAL.steps, bi('Правило треугольника Паскаля', 'The rule of Pascal’s triangle'), bi('В редакторе «Правило треугольника Паскаля» докажите шагами, что C(n, k) = C(n − 1, k − 1) + C(n − 1, k), посчитав комитеты двумя способами.', 'In the editor The rule of Pascal’s triangle, prove in steps that C(n, k) = C(n − 1, k − 1) + C(n − 1, k) by counting committees in two ways.'), { weight: 20, pool: 'proof', concepts: ['csmath.combinatorial-proof'] }),
  proofTask(E('proof-row'), ROW_SUM.steps, bi('Сумма ряда треугольника', 'The sum of a row of the triangle'), bi('В редакторе «Сумма ряда треугольника» докажите шагами, что C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ, посчитав подмножества двумя способами.', 'In the editor The sum of a row of the triangle, prove in steps that C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ by counting subsets in two ways.'), { weight: 20, pool: 'proof', concepts: ['csmath.combinatorial-proof'] }),
];

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. Сколько существует отображений множества из {n} элементов на множество {a, b, c}, то есть таких, при которых каждый из элементов a, b и c — образ хотя бы одного элемента? Подсказка: пусть Aₓ — отображения, которые не попадают в x, и примените формулу включений и исключений.', 'The lessons did not cover this. How many maps are there from a set of {n} elements onto the set {a, b, c}, that is, maps under which each of a, b and c is the image of at least one element? A hint: let Aₓ be the maps that miss x, and apply inclusion–exclusion.'), X.surjThree, { concepts: ['csmath.inclusion-exclusion', 'csmath.surjection'] }), { weight: 20, beyond: true });

export const M08_EXAM: Exam = {
  id: 'csmath.exam.m08',
  block: 'csmath',
  title: bi('Экзамен модуля 8', 'Module 8 exam'),
  intro: bi(
    'В экзамене пять заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: подсчёт «хотя бы одного» формулой включений и исключений и шары и перегородки с нижними границами. Остальные задания — пути через точку, доказательство шагами и задание, которого не было в уроках. Ответ можно записывать числом или выражением, например 3^6 − 3·2^6 + 3 или C(8, 2); знак ^ означает степень.',
    'The exam has five tasks. Two of them are critical, and without them the exam does not count even with a high score: an “at least one” count by inclusion–exclusion and stars and bars with lower bounds. The other tasks are paths through a point, a proof in steps and a task the lessons did not cover. An answer may be written as a number or as an expression, such as 3^6 − 3·2^6 + 3 or C(8, 2); the sign ^ means a power.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [...AT_LEAST, STARS, PATHS, ...PROOF.map((w) => w.task), BEYOND],
  explain: [
    {
      id: E('explain-pin'),
      prompt: bi('Почему число паролей хотя бы с одной цифрой нельзя посчитать как «выбрать место для цифры, выбрать цифру, остальное как угодно»?', 'Why can the number of passwords with at least one digit not be counted as “choose a place for the digit, choose the digit, fill the rest freely”?'),
      keyPoints: [
        bi('Пароль с двумя и более цифрами получается несколькими выборами места, поэтому посчитан несколько раз.', 'A password with two or more digits arises from several choices of the place, so it is counted several times.'),
        bi('Верно считать через дополнение: из всех паролей вычесть пароли без цифр.', 'The right way is the complement: subtract the passwords without digits from all passwords.'),
      ],
    },
    {
      id: E('explain-inclex'),
      prompt: bi('Объясните, почему в формуле для двух условий «хотя бы одна цифра и хотя бы один знак» последнее слагаемое прибавляют.', 'Explain why the last term is added in the formula for the two conditions “at least one digit and at least one sign”.'),
      keyPoints: [
        bi('Из всех паролей вычитают пароли без цифр и пароли без знаков.', 'The passwords without digits and those without signs are subtracted from all passwords.'),
        bi('Пароли без цифр и без знаков, то есть из одних букв, лежат в обоих вычтенных множествах и вычтены дважды.', 'The passwords without digits and without signs, that is letters only, lie in both subtracted sets and were subtracted twice.'),
        bi('Поэтому их прибавляют один раз обратно, и каждый пароль учтён ровно один раз.', 'So they are added back once, and every password is counted exactly once.'),
      ],
    },
  ],
};

export const M08_EXAMS: Exam[] = [M08_EXAM];

/** The course goal (plan §9) of every exam task: 6 — counting, 2 — proofs. */
export const M08_EXAM_GOALS: Record<string, number> = {
  [E('plates')]: 6,
  [E('committee')]: 6,
  [E('stars')]: 6,
  [E('paths')]: 6,
  [E('proof-pascal')]: 2,
  [E('proof-row')]: 2,
  [E('beyond')]: 6,
};
