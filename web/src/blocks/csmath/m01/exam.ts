// The exam of module 1 (plan §5, module 1). Critical: negate a formula with
// two quantifiers (25) and translate a new rule into a formula (20). Then a
// question about a rule (10), a truth table (15), a Fitch proof (20) and the
// beyond task, a formula with the exclusive «or» (10). Every task is a pool
// of alternatives, so a retake draws another variant; the truth tables come
// from a generator.
//
// The negation is checked semantically: the answer must be equivalent to the
// negation on every world of up to three objects and on random worlds of four
// to six (the learner is shown a world where the formulas differ), and no ¬
// may stand before a quantifier or a bracket.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, mcq, options, proofTask } from '../shared';
import { foSpec, propSpec } from './logic';
import { ttColumn2, ttColumn3 } from './problems/truth';
import { EXAM_NEG, EXAM_WEAKEN } from './proofs';

const E = (x: string) => `csmath.exam.m01.${x}`;

const NEGATE: ExamTask[] = [
  ['a', '∀x ∃y (Px → Rxy)', '∃x ∀y (Px ∧ ¬Rxy)'],
  ['b', '∃x ∀y (Px ∧ Rxy)', '∀x ∃y (¬Px ∨ ¬Rxy)'],
  ['c', '∀x (Px → ∃y (Qy ∧ Rxy))', '∃x (Px ∧ ∀y (Qy → ¬Rxy))'],
  ['d', '∃x (Px ∧ ∀y (Rxy → Qy))', '∀x (Px → ∃y (Rxy ∧ ¬Qy))'],
].map(([k, f, ref]) => mathTask(E(`negate-${k}`), math(E(`negate-${k}-q`), bi(`Запишите отрицание формулы ${f} так, чтобы знак ¬ стоял только перед предикатами.`, `Write the negation of ${f} so that the sign ¬ stands only before predicates.`), foSpec(ref, { inside: true }), { concepts: ['csmath.negation-rules'] }), { weight: 25, critical: true, pool: 'negate' }));

const TRANSLATE: ExamTask[] = [
  mathTask(E('rule-a'), math(E('rule-a-q'), bi('Правило склада: «посылку отправляют курьером, если она тяжелее 20 кг или адрес за городом, но не в выходной». Пусть H — «посылка тяжелее 20 кг», O — «адрес за городом», W — «сегодня выходной», K — «посылку отправляют курьером». Запишите правило одной формулой.', 'A warehouse rule: “a parcel goes by courier if it is heavier than 20 kg or the address is out of town, but not on a day off”. Let H be “the parcel is heavier than 20 kg”, O “the address is out of town”, W “today is a day off”, K “the parcel goes by courier”. Write the rule as one formula.'), propSpec('((H ∨ O) ∧ ¬W) → K', ['H', 'O', 'W', 'K']), { concepts: ['csmath.implication', 'csmath.connective'] }), { weight: 20, critical: true, pool: 'translate' }),
  mathTask(E('rule-b'), math(E('rule-b-q'), bi('Правило выкладки: «новую версию выкладывают, только если тесты зелёные и либо есть одобрение, либо это исправление ошибки». Пусть D — «версию выкладывают», T — «тесты зелёные», A — «есть одобрение», F — «это исправление ошибки». Запишите правило одной формулой.', 'A release rule: “a new version is deployed only if the tests are green and either there is an approval or it is a bug fix”. Let D be “the version is deployed”, T “the tests are green”, A “there is an approval”, F “it is a bug fix”. Write the rule as one formula.'), propSpec('D → (T ∧ (A ∨ F))', ['D', 'T', 'A', 'F']), { concepts: ['csmath.implication', 'csmath.connective'] }), { weight: 20, critical: true, pool: 'translate' }),
];

const RULE_Q: ExamTask[] = [
  { id: E('ask-a'), weight: 10, pool: 'ask', kind: 'quiz', item: mcq(E('ask-a-q'), bi('Правило: ((H ∨ O) ∧ ¬W) → K. Посылка лёгкая, адрес в городе, день будний. Что правило говорит о курьере?', 'The rule: ((H ∨ O) ∧ ¬W) → K. The parcel is light, the address is in town, the day is a weekday. What does the rule say about the courier?'), options(
    [bi('Ничего: посылка правила ложна, и правило не требует ни курьера, ни его отсутствия', 'Nothing: the premise of the rule is false, and the rule requires neither a courier nor its absence'), bi('Да: H и O ложны, поэтому ложно H ∨ O и вся посылка.', 'Yes: H and O are false, so H ∨ O and the whole premise are false.')],
    [bi('Что курьером её не отправляют', 'That it does not go by courier'), bi('Правило не говорит, когда курьера нет: из ложной посылки не следует ¬K.', 'The rule does not say when there is no courier: ¬K does not follow from a false premise.')],
    [bi('Что её отправляют курьером', 'That it goes by courier'), bi('K следует только из истинной посылки, а здесь посылка ложна.', 'K follows only from a true premise, and here the premise is false.')],
  ), { concepts: ['csmath.implication'] }) },
  { id: E('ask-b'), weight: 10, pool: 'ask', kind: 'quiz', item: mcq(E('ask-b-q'), bi('Правило: D → (T ∧ (A ∨ F)). Версию выложили, тесты зелёные, одобрения нет, и это не исправление ошибки. Нарушено ли правило?', 'The rule: D → (T ∧ (A ∨ F)). The version was deployed, the tests are green, there is no approval, and it is not a bug fix. Is the rule broken?'), options(
    [bi('Да: посылка D истинна, а заключение ложно, потому что A ∨ F ложно', 'Yes: the premise D is true and the conclusion is false, because A ∨ F is false'), bi('Верно: это строка «1 → 0».', 'Right: this is the row “1 → 0”.')],
    [bi('Нет, раз тесты зелёные', 'No, since the tests are green'), bi('Зелёных тестов мало: заключение требует ещё одобрения или исправления ошибки.', 'Green tests are not enough: the conclusion also requires an approval or a bug fix.')],
    [bi('Правило ничего не говорит об этом случае', 'The rule says nothing about this case'), bi('Посылка D истинна, поэтому правило говорит: заключение обязано быть истинным.', 'The premise D is true, so the rule does speak: the conclusion must be true.')],
  ), { concepts: ['csmath.implication'] }) },
];

const TABLE: ExamTask[] = [
  mathTask(E('table-a'), math(E('table-a-q'), bi('Выпишите последний столбец таблицы истинности формулы {f} для строк 11, 10, 01, 00.', 'Write the last column of the truth table of {f} for the rows 11, 10, 01, 00.'), ttColumn2, { concepts: ['csmath.truth-table'] }), { weight: 15, pool: 'table' }),
  mathTask(E('table-b'), math(E('table-b-q'), bi('Выпишите последний столбец таблицы истинности формулы {f}: в ней {n} строк, от 111 до 000.', 'Write the last column of the truth table of {f}: it has {n} rows, from 111 to 000.'), ttColumn3, { concepts: ['csmath.truth-table'] }), { weight: 15, pool: 'table' }),
];

const FITCH = [
  proofTask(E('fitch-a'), EXAM_NEG, bi('Отрицание через подвывод', 'A negation through a subproof'), bi('В редакторе «Отрицание через подвывод» выведите ¬A из посылок A → B и ¬B, пользуясь только основными правилами (правило MT недоступно).', 'In the editor “A negation through a subproof”, derive ¬A from the premises A → B and ¬B using the basic rules only (the rule MT is not available).'), { weight: 20, pool: 'fitch', concepts: ['csmath.natural-deduction'] }),
  proofTask(E('fitch-b'), EXAM_WEAKEN, bi('Ослабить посылку', 'Weaken the premise'), bi('В редакторе «Ослабить посылку» выведите A → C из посылки (A ∨ B) → C.', 'In the editor “Weaken the premise”, derive A → C from the premise (A ∨ B) → C.'), { weight: 20, pool: 'fitch', concepts: ['csmath.natural-deduction'] }),
];

const BEYOND: ExamTask[] = [
  mathTask(E('xor-a'), math(E('xor-a-q'), bi('Исключающее «или» истинно, когда истинно ровно одно из двух высказываний. В уроках такой связки не было. Запишите формулу, которая выражает «ровно одно из A и B», через связки ¬, ∧ и ∨.', 'The exclusive “or” is true when exactly one of two propositions is true. The lessons had no such connective. Write a formula that expresses “exactly one of A and B” with the connectives ¬, ∧ and ∨.'), propSpec('(A ∧ ¬B) ∨ (¬A ∧ B)', ['A', 'B'], { rules: { without: ['imp', 'iff'], withoutWhy: bi('Пользуйтесь только связками ¬, ∧ и ∨.', 'Use only the connectives ¬, ∧ and ∨.') }, mistakes: [{ id: 'or', answer: 'A | B', why: bi('Обычное «или» истинно и тогда, когда истинны оба высказывания, а исключающее в этой строке ложно.', 'The ordinary “or” is also true when both propositions are true, while the exclusive one is false in that row.') }] }), { concepts: ['csmath.connective'] }), { weight: 10, beyond: true, pool: 'beyond' }),
  mathTask(E('xor-b'), math(E('xor-b-q'), bi('Исключающее «или» истинно, когда истинно ровно одно из двух высказываний. В уроках такой связки не было. Выпишите последний столбец таблицы истинности формулы «ровно одно из A и B» и формулы «A ровно одно с (B ровно одно с C)» для строк от 111 до 000: сначала четыре значения первой формулы, затем восемь значений второй, всего двенадцать чисел через запятую.', 'The exclusive “or” is true when exactly one of two propositions is true. The lessons had no such connective. Write the last column of the truth table of “exactly one of A and B” and of “A exclusive-or (B exclusive-or C)” for the rows from 111 to 000: first the four values of the first formula, then the eight values of the second, twelve numbers in all separated by commas.'), { type: 'sequence', value: ['0', '1', '1', '0', '1', '0', '0', '1', '0', '1', '1', '0'] }, { concepts: ['csmath.truth-table'] }), { weight: 10, beyond: true, pool: 'beyond' }),
];

export const M01_EXAM: Exam = {
  id: 'csmath.exam.m01',
  block: 'csmath',
  title: bi('Экзамен модуля 1', 'Module 1 exam'),
  intro: bi(
    'В экзамене шесть заданий: отрицание формулы с двумя кванторами, перевод правила в формулу, вопрос о правиле, таблица истинности, вывод в системе Фитча и задание за пределами уроков. Отрицание и перевод — критические задания: без них экзамен не засчитывается. Формулы вписываются прямо в карточки заданий, а вывод строится в редакторе над списком. Справочник курса открыт на всё время экзамена.',
    'The exam has six tasks: negating a formula with two quantifiers, translating a rule into a formula, a question about a rule, a truth table, a Fitch proof and a task beyond the lessons. The negation and the translation are critical tasks: without them the exam does not count. Formulas go straight into the task cards, and the proof is built in the editor above the list. The course handbook is open for the whole exam.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(FITCH),
  tasks: [...NEGATE, ...TRANSLATE, ...RULE_Q, ...TABLE, ...FITCH.map((w) => w.task), ...BEYOND],
  explain: [
    {
      id: E('explain-negation'),
      prompt: bi('Объясните, почему для опровержения утверждения «каждый сервис отвечает быстро» достаточно найти один медленный сервис, а для его подтверждения недостаточно проверить сто быстрых.', 'Explain why one slow service is enough to refute the statement “every service responds quickly”, while checking a hundred fast ones is not enough to confirm it.'),
      keyPoints: [
        bi('Отрицание ∀ равносильно ∃ с отрицанием: ¬∀x P(x) ≡ ∃x ¬P(x).', 'The negation of ∀ is equivalent to ∃ with a negation: ¬∀x P(x) ≡ ∃x ¬P(x).'),
        bi('Для истинности ∃ хватает одного свидетеля.', 'One witness is enough for ∃ to be true.'),
        bi('Утверждение с ∀ говорит о всех предметах, включая непроверенные.', 'A statement with ∀ speaks about all objects, including those not checked.'),
      ],
    },
  ],
};

export const M01_EXAMS: Exam[] = [M01_EXAM];
