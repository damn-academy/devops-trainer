// The exam of module 4 (csintro.exam.m04): a circuit by its truth table
// (critical, 25), a rule written as a formula (20), a simplification (15),
// a 4-bit addition with overflow (20), the operator ^ or any() from the
// documentation (beyond, 10) and Shannon's thesis (10), plus an "explain"
// question. Every task has alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options } from '../shared';
import { BY_TABLE, byTableItem } from './final';
import { EXAM_BEYOND, EXAM_FORMULA } from './tasks';

/** Simplification items: the right option must be equivalent to the formula, the wrong ones must not (tests/csintro-m04-gates.test.ts). */
export const SIMPLIFY: { id: string; formula: string; right: string; wrong: string[] }[] = [
  { id: 'csintro.exam.m04.e-simplify-a', formula: 'not (a and not b)', right: 'not a or b', wrong: ['not a and b', 'not a or not b'] },
  { id: 'csintro.exam.m04.e-simplify-b', formula: '(a or b) and (a or c)', right: 'a or (b and c)', wrong: ['a and (b or c)', 'a or b or c'] },
];

/** The 4-bit additions: the right outputs are computed, not typed (and checked again in the unit test). */
export const ADDITIONS: { id: string; a: number; b: number }[] = [
  { id: 'csintro.exam.m04.e-add-a', a: 0b1011, b: 0b0110 },
  { id: 'csintro.exam.m04.e-add-b', a: 0b0111, b: 0b0101 },
];
const bits4 = (n: number) => (n & 15).toString(2).padStart(4, '0');
export const addOut = (a: number, b: number) => ({ s: bits4(a + b), c: (a + b) >> 4 });

function additionItem(x: (typeof ADDITIONS)[number]): QuizItem {
  const { s, c } = addOut(x.a, x.b);
  const xor = bits4(x.a ^ x.b);
  const opt = (s1: string, c1: number) => bi(`S3S2S1S0 = ${s1}, C4 = ${c1}`, `S3S2S1S0 = ${s1}, C4 = ${c1}`);
  return mcq(x.id, bi(`Четырёхразрядный сумматор складывает A = ${bits4(x.a)} и B = ${bits4(x.b)}. Что будет на выходах?`, `A 4-bit adder adds A = ${bits4(x.a)} and B = ${bits4(x.b)}. What is on its outputs?`),
    options(
      [opt(s, c), bi(`${x.a} + ${x.b} = ${x.a + x.b}, ${c ? `а это больше 15, поэтому в четыре бита помещается ${s}, а пятая единица выходит переносом C4` : `а это не больше 15, поэтому сумма ${s} помещается в четыре бита, и переноса C4 нет`}.`, `${x.a} + ${x.b} = ${x.a + x.b}: ${c ? `this is more than 15, so four bits hold ${s}, and the fifth one comes out as the carry C4` : `this is at most 15, so the sum ${s} fits into four bits, and there is no carry C4`}.`)],
      [opt(xor, 0), bi('Такой ответ получится, если сложить каждый разряд одним исключающим ИЛИ и забыть о переносах, а переносы из младших разрядов меняют старшие разряды.', 'This is what you get by adding the places without carries, with XOR alone. The carries from the lower places change the higher ones.')],
      [opt(s, 1 - c), bi(c ? 'Сумма больше 15 не помещается в четыре бита, поэтому C4 не может быть нулём.' : 'Сумма не больше 15 помещается в четыре бита, поэтому C4 не может быть единицей.', c ? 'A sum over 15 does not fit into four bits, so C4 cannot be zero.' : 'A sum of at most 15 fits into four bits, so C4 cannot be one.')],
    ),
    { concepts: ['csintro.full-adder', 'csintro.overflow'] });
}

export const EXAM_QUIZ: QuizItem[] = [
  ...BY_TABLE.map((v) => byTableItem(v, `csintro.exam.m04.e-table-${v.id}`)),
  mcq(SIMPLIFY[0].id, bi('Какая формула равносильна `not (a and not b)`?', 'Which formula is equivalent to `not (a and not b)`?'),
    options(
      [`\`${SIMPLIFY[0].right}\``, bi('По закону де Моргана `not (a and not b)` превращается в `not a or not not b`, а двойное отрицание даёт `b`.', 'By De Morgan’s law `not (a and not b)` is `not a or not not b`, and double negation gives `b`.')],
      [`\`${SIMPLIFY[0].wrong[0]}\``, bi('При входе НЕ в скобку И должно смениться на ИЛИ: при a = False и b = False исходная формула истинна, а эта ложна.', 'When the NOT enters the bracket, AND must change to OR: with a = False and b = False the original formula is true, and this one is false.')],
      [`\`${SIMPLIFY[0].wrong[1]}\``, bi('Двойное отрицание `not not b` даёт `b`, а не `not b`: при a = True и b = True исходная формула истинна, а эта ложна.', 'The double negation `not not b` gives `b`, not `not b`: with a = True and b = True the original formula is true, and this one is false.')],
    ), { concepts: ['csintro.de-morgan', 'csintro.boolean-algebra-laws'] }),
  mcq(SIMPLIFY[1].id, bi('Какая формула равносильна `(a or b) and (a or c)`?', 'Which formula is equivalent to `(a or b) and (a or c)`?'),
    options(
      [`\`${SIMPLIFY[1].right}\``, bi('Здесь работает распределительный закон для ИЛИ: общую часть `a` выносят за скобки, и И остаётся между `b` и `c`.', 'This is the distributive law for OR: the common part `a` is taken out of the brackets, and AND stays between `b` and `c`.')],
      [`\`${SIMPLIFY[1].wrong[0]}\``, bi('При a = True и b = c = False исходная формула истинна, а эта ложна: операции поменялись местами.', 'With a = True and b = c = False the original formula is true, but this one is false: the operations have swapped places.')],
      [`\`${SIMPLIFY[1].wrong[1]}\``, bi('При a = False, b = True и c = False исходная формула ложна, а эта истинна: между `b` и `c` должно остаться И.', 'With a = False, b = True and c = False the original formula is false, but this one is true: AND must stay between `b` and `c`.')],
    ), { concepts: ['csintro.boolean-algebra-laws'] }),
  ...ADDITIONS.map(additionItem),
  mcq('csintro.exam.m04.e-shannon-a', bi('Как Клод Шеннон в диссертации 1937 года записывал замкнутую и разомкнутую цепь?', 'How did Claude Shannon write a closed and an open circuit in his thesis of 1937?'),
    options(
      [bi('Замкнутую цепь нулём, а разомкнутую единицей, потому что он считал «помеху» цепи', 'A closed circuit as zero and an open one as one, because he counted the “hindrance” of a circuit'), bi('Верно: Шеннон записывал последовательное соединение сложением, а параллельное умножением, а сегодня принята обратная запись.', 'Correct: Shannon wrote a series connection as addition and a parallel one as multiplication, and today the opposite notation is used.')],
      [bi('Замкнутую цепь единицей, а разомкнутую нулём, как в этом курсе', 'A closed one as one and an open one as zero, as in this course'), bi('Так цепи записывают сегодня, а Шеннон записывал их наоборот.', 'That is today’s custom, but Shannon wrote it the other way round.')],
      [bi('Словами «истина» и «ложь», без чисел', 'With the words “true” and “false”, without numbers'), bi('Шеннон записывал цепи числами и формулами, иначе их нельзя было бы упрощать по законам алгебры.', 'Shannon wrote circuits with numbers and formulas; otherwise they could not be simplified by the laws of algebra.')],
    ), { concepts: ['csintro.relay-switching'] }),
  mcq('csintro.exam.m04.e-shannon-b', bi('Что дал инженерам метод Шеннона из диссертации «Символический анализ релейных и переключательных схем»?', 'What did Shannon’s method from the thesis A Symbolic Analysis of Relay and Switching Circuits give engineers?'),
    options(
      [bi('Возможность записать нужное поведение схемы формулами, упростить их по алгебре Буля и нарисовать по ним простую схему', 'A way to write the required behaviour of a circuit as formulas, simplify them by Boole’s algebra and draw a simple circuit from them'), bi('Верно: до Шеннона схему подбирали методом проб, а с его методом схему стало можно рассчитать на бумаге и сразу получить простую.', 'Correct: before this a circuit was found by cut and try, and now it could be worked out on paper and come out simple at once.')],
      [bi('Первый электронный компьютер', 'The first electronic computer'), bi('Диссертация была о релейных схемах и их алгебре, а не о постройке компьютера.', 'The thesis was about relay circuits and their algebra, not about building a computer.')],
      [bi('Способ делать реле быстрее', 'A way to make relays faster'), bi('Метод Шеннона не меняет сами реле, он меняет способ проектировать схемы из них.', 'Shannon’s method does not change the relays themselves; it changes the way circuits of them are designed.')],
    ), { concepts: ['csintro.relay-switching'] }),
];

export const EXAM_TASKS = [...EXAM_FORMULA, ...EXAM_BEYOND];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M04: Exam = {
  id: 'csintro.exam.m04',
  block: 'csintro',
  title: bi('Экзамен модуля 4', 'Module 4 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы записать правило формулой, упростить её по законам булевой алгебры, собрать схему из вентилей по таблице истинности и понять, что выдаёт сумматор. Формулы пишутся в редакторах над списком заданий, и проверка сравнивает их с правилом на всех сочетаниях значений, поэтому формула, подогнанная под один пример, не пройдёт. Одно задание касается того, чего в курсе не было: его нужно решить по документации Python. Задание на схему по таблице обязательно, а порог сдачи составляет 70 %.',
    'The exam checks whether you can write a rule as a formula, simplify it by the laws of Boolean algebra, build a circuit of gates from a truth table and understand what an adder gives. Formulas are written in the editors above the list of tasks, and the check compares them with the rule on every combination of values, so a formula fitted to one example will not pass. One task covers something the course has not taught: you solve it from the Python documentation. The circuit by a table is required, and the pass mark is 70%.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    ...BY_TABLE.map((v) => quizTask(`csintro.exam.m04.e-table-${v.id}`, 'table', 25, true)),
    ...EXAM_FORMULA.map((t) => examTask(t, { weight: 20, pool: 'formula', prompt: t.prompt, concepts: ['csintro.and-or-not', 'csintro.truth-table'] })),
    quizTask(SIMPLIFY[0].id, 'simplify', 15),
    quizTask(SIMPLIFY[1].id, 'simplify', 15),
    ...ADDITIONS.map((x) => quizTask(x.id, 'add', 20)),
    ...EXAM_BEYOND.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'beyond', prompt: t.prompt, solutionTokens: [t.id.endsWith('xor') ? '^' : 'any'] })),
    quizTask('csintro.exam.m04.e-shannon-a', 'shannon', 10),
    quizTask('csintro.exam.m04.e-shannon-b', 'shannon', 10),
  ],
  explain: [
    {
      id: 'csintro.m04.x-same-table',
      prompt: bi('Объясните, как убедиться, что две формулы из `and`, `or` и `not` вычисляют одно и то же, и почему для схем из вентилей это важно.', 'Explain how to make sure that two formulas of `and`, `or` and `not` compute the same thing, and why this matters for circuits of gates.'),
      keyPoints: [
        bi('Формулы равносильны, если их таблицы истинности совпадают во всех строках, то есть при всех сочетаниях значений букв.', 'Formulas are equivalent if their truth tables agree in every row, that is, for every combination of the values of the letters.'),
        bi('Букв конечное число и у каждой два значения, поэтому все сочетания можно перебрать: при n буквах их 2 в степени n.', 'There are finitely many letters with two values each, so every combination can be tried: with n letters there are 2 to the power n.'),
        bi('Законы булевой алгебры, например законы де Моргана, заменяют формулу равносильной, не меняя таблицы.', 'The laws of Boolean algebra, such as De Morgan’s laws, replace a formula with an equivalent one without changing the table.'),
        bi('Каждая операция формулы становится вентилем, поэтому равносильная, но более короткая формула даёт схему с меньшим числом вентилей и тем же поведением.', 'Each operation of a formula becomes a gate, so an equivalent but shorter formula gives a circuit with fewer gates and the same behaviour.'),
      ],
    },
  ],
};
