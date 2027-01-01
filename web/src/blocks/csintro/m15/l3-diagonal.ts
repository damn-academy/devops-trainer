// Lesson 15.3 «Диагональ» (csintro.diagonal): the scene «Таблица
// диагонали», the flip of the diagonal written in Python, Cantor's 1891
// argument (sequences of two symbols; the uncountability of the reals had
// been proved in 1874 by another method), Turing's numbers that no machine
// computes, Gödel's incompleteness for the curious, and the end of the
// story of the Entscheidungsproblem begun in lesson 14.2.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { DIAG } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m15.q3-build', bi('В таблице три программы и три входа. Строки: P0 = ✓ ∞ ✓, P1 = ∞ ∞ ✓, P2 = ✓ ✓ ✓. Какую строку D даёт диагональный метод?', 'The table has three programs and three inputs. The rows: P0 = ✓ ∞ ✓, P1 = ∞ ∞ ✓, P2 = ✓ ✓ ✓. Which row D does the diagonal argument give?'),
    options(
      [bi('∞ ✓ ∞', '∞ ✓ ∞'), bi('На диагонали стоят ✓, ∞, ✓ (клетки P0 на входе 0, P1 на входе 1, P2 на входе 2), а строка D получается, если обратить каждую из этих клеток.', 'The diagonal is ✓, ∞, ✓ (the cells P0 on input 0, P1 on input 1, P2 on input 2), and row D is obtained by flipping each of these cells.')],
      [bi('✓ ∞ ✓', '✓ ∞ ✓'), bi('Вы выписали саму диагональ, не обратив её клетки, и такая строка совпадает со строкой P0.', 'You wrote out the diagonal itself without flipping its cells, and that row coincides with row P0.')],
      [bi('∞ ✓ ✓', '∞ ✓ ✓'), bi('В третьей клетке диагонали стоит ✓, поэтому в третьей клетке строки D должен стоять знак ∞.', 'The third cell of the diagonal is ✓, so the third cell of row D must be ∞.')],
    ), { concepts: ['csintro.diagonal-argument'] }),
  mcq('csintro.m15.q3-cantor', bi('Что доказал Георг Кантор диагональным методом в 1891 году?', 'What did Georg Cantor prove with the diagonal argument in 1891?'),
    options(
      [bi('Что бесконечных последовательностей из двух символов нельзя перенумеровать натуральными числами', 'That the infinite sequences of two symbols cannot be numbered by the natural numbers'), bi('Верно: любая нумерация упускает последовательность, построенную по обращённой диагонали.', 'Right: any numbering misses the sequence built from the flipped diagonal.')],
      [bi('Что проблема остановки неразрешима', 'That the halting problem is undecidable'), bi('Неразрешимость проблемы остановки доказал Тьюринг в 1936 году, применив тот же приём к машинам.', 'Turing proved that in 1936, applying the same trick to machines.')],
      [bi('Что натуральных чисел бесконечно много', 'That there are infinitely many natural numbers'), bi('То, что натуральных чисел бесконечно много, знал ещё Евклид, и диагональ для этого не нужна.', 'Euclid already knew this, and it needs no diagonal.')],
    ), { concepts: ['csintro.diagonal-argument'] }),
];

export const L3: Lesson = {
  id: 'csintro.diagonal',
  block: 'csintro',
  title: bi('Диагональ', 'The diagonal'),
  summary: bi(
    'Доказательство из прошлого урока — частный случай старого приёма, диагонального метода. Вы построите в модели строку, которой нет в таблице программ, запишете то же построение на Python и узнаете, как этот приём применили Кантор, Тьюринг и Гёдель и чем закончилась история проблемы разрешения.',
    'The proof of the previous lesson is a special case of an old trick, the diagonal argument. You will build in a model a row that is not in the table of programs, write the same construction in Python and learn how Cantor, Turing and Gödel used this trick and how the story of the Entscheidungsproblem ended.'),
  introduces: ['csintro.diagonal-argument', 'csintro.godel-incompleteness'],
  uses: uses('halting-problem', 'self-reference', 'undecidable', 'decision-problem', 'turing-machine', 'church-turing-thesis', 'list', 'binary'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.cantor1891, R.turing1936, R.church1936b, R.turingScrapbook, R.godel1931, R.sepDecision], en: [R.cantor1891, R.turing1936, R.church1936b, R.turingScrapbook, R.godel1931, R.sepDecision] },
  sections: [
    text('hook',
      'Программа `trouble` из прошлого урока поступала наперекор предсказателю, когда получала на вход саму себя. Если выписать поведение всех программ на всех входах в огромную таблицу, этот ход выглядит как прогулка по диагонали таблицы. Посмотрим на него с этой стороны, потому что в таком виде этот приём придумали задолго до компьютеров.',
      'The program `trouble` of the previous lesson went against the predictor when it got itself as input. If we write out the behaviour of all programs on all inputs in a huge table, this move looks like a walk along the diagonal of the table. Let us look at it from this side, because this is how it was invented, long before computers.',
      'hook'),
    text('model-intro',
      'Строки таблицы в модели соответствуют программам, столбцы соответствуют входам, а в каждой клетке отмечено, остановится ли программа на этом входе. Пройдите диагональ по шагам: модель заменяет каждую клетку диагонали на обратную и записывает её в новую строку D. Затем сравните D со всеми строками таблицы.',
      'In the model the rows are programs, the columns are inputs, and the cells mark whether a program halts on an input. Go along the diagonal step by step: the model replaces each of its cells with the opposite and writes it into the new row D. Then compare D with all the rows of the table.',
      'look'),
    { id: 'diagonal', kind: 'explainer', step: 'look', explainer: 'csintro.diagonal',
      howto: bi('Кнопка «Шаг вперёд» сначала зажигает по одной клетке диагонали и дописывает обращённую клетку в строку D внизу, а затем сравнивает D с каждой строкой: красным отмечена клетка, где они расходятся. Ручка «Таблица» меняет таблицу, чтобы убедиться, что приём от неё не зависит.', 'The “Step forward” button first lights up one cell of the diagonal at a time and appends the flipped cell to row D at the bottom, then compares D with each row: red marks the cell where they differ. The knob “Table” changes the table so you can make sure the trick does not depend on it.') },
    text('method',
      'Строка D отличается от строки i в столбце i, поэтому совпасть ни с одной строкой не может. Это и есть **диагональный метод**: чтобы показать, что список не полон, строят объект, который отличается от n-го объекта списка в n-м месте. Если бы таблица перечисляла все программы, строка D описывала бы поведение, которого нет ни у одной программы. А с предсказателем `halts` такую программу можно было бы написать: на входе i спросить предсказателя о программе i на входе i и сделать наоборот. Такая программа и есть `trouble`, и противоречие получается то же самое.',
      'Row D differs from row i in column i, so it cannot coincide with any row. This is the **diagonal argument**: to show that a list is incomplete, one builds an object that differs from the n-th object of the list in the n-th place. If the table listed all programs, D would be a behaviour that no program has. And with the predictor `halts` such a program could be written: on input i, ask the predictor about program i on input i and do the opposite. This is exactly `trouble`, and the contradiction is the same.',
      'explain'),
    code('diag', DIAG),
    ...history('history',
      bi('От Кантора до проблемы разрешения', 'From Cantor to the Entscheidungsproblem'),
      bi(
        'Диагональный метод придумал Георг Кантор в 1891 году, доказав, что бесконечных последовательностей из двух символов нельзя перенумеровать. В 1936 году Тьюринг применил этот метод к машинам, Алонзо Чёрч независимо от него пришёл к тому же выводу своим путём, и обе работы показали, что процедуры, которую искали Гильберт и Аккерман, не существует.',
        'Georg Cantor devised the diagonal argument in 1891, proving that the infinite sequences of two symbols cannot be numbered. In 1936 Turing applied it to machines, Alonzo Church independently reached the same conclusion in his own way, and both works showed that the procedure Hilbert and Ackermann had been looking for does not exist.'),
      bi(
        'В 1891 году Георг Кантор опубликовал короткую статью, в которой рассматривал бесконечные последовательности из двух символов, m и w. Он показал, что, как бы мы ни перенумеровали такие последовательности, всегда найдётся последовательность, которой нет в списке: её n-й символ противоположен n-му символу n-й последовательности. Значит, бесконечности бывают разными, и последовательностей больше, чем натуральных чисел. О том, что действительных чисел больше, чем натуральных, Кантор знал уже с 1874 года, но доказал это тогда другим, более сложным способом, а диагональ оказалась настолько простой, что с тех пор служит математикам универсальным инструментом.\n\nВ 1936 году Тьюринг применил диагональный метод к машинам. Машин счётное число, их можно перенумеровать по записям таблиц, а бесконечных двоичных дробей, как показал Кантор, больше. Значит, есть числа, которые не вычисляет ни одна машина, и диагональ позволяет построить такие числа явно. Тем же приёмом Тьюринг доказал, что ни одна машина не может по описанию любой машины узнать, будет ли та печатать цифры бесконечно, а отсюда вывел ответ на вопрос Гильберта и Аккермана из урока 14.2: механической процедуры, которая для любой формулы логики решает, общезначима ли она, не существует. Алонзо Чёрч пришёл к тому же выводу своим путём, через лямбда-исчисление, и опубликовал его в короткой заметке в первом номере Journal of Symbolic Logic за 1936 год, немного раньше Тьюринга. Тьюринг узнал о работе Чёрча в апреле 1936 года, ещё до того, как отправил свою статью в журнал, и летом добавил к ней приложение о равносильности двух подходов.',
        'In 1891 Georg Cantor published a short paper in which he considered infinite sequences of two symbols, m and w. He showed that however we number such sequences, there is always a sequence missing from the list: its n-th symbol is opposite to the n-th symbol of the n-th sequence. So infinities differ, and there are more sequences than natural numbers. Cantor had known since 1874 that there are more real numbers than natural ones, but he had proved it then in another, more complicated way, while the diagonal proved so simple that it has served mathematicians as a universal tool ever since.\n\nIn 1936 Turing applied the diagonal argument to machines. There are countably many machines, since they can be numbered by the records of their tables, while there are more infinite binary fractions, as Cantor showed. So there are numbers that no machine computes, and the diagonal makes it possible to build such numbers explicitly. With the same trick Turing proved that no machine can tell from the description of any machine whether that machine will go on printing digits forever, and from this he derived the answer to the question of Hilbert and Ackermann from lesson 14.2: a mechanical procedure that decides for any formula of logic whether it is valid does not exist. Alonzo Church reached the same conclusion in his own way, through the lambda calculus, and published it in a short note in the first issue of the Journal of Symbolic Logic for 1936, a little before Turing. Turing learned of Church’s work in April 1936, before he sent his paper to the journal, and in the summer added to it an appendix on the equivalence of the two approaches.')),
    ...more(
      text('godel',
        'Ещё раньше, в 1931 году, похожим приёмом воспользовался Курт Гёдель. Он построил в арифметике утверждение, которое в переводе на обычный язык говорит о себе «я недоказуемо», и получил **теорему Гёделя о неполноте**: в любой непротиворечивой системе аксиом, достаточной для арифметики, есть истинные утверждения, которые в ней нельзя доказать. Связь с проблемой остановки прямая: если бы все истинные утверждения о программах можно было доказать, перебор доказательств решил бы, остановится ли программа.',
        'Even earlier, in 1931, Kurt Gödel used a similar trick. He built in arithmetic a statement that in effect says of itself “I am unprovable” and obtained **Gödel’s incompleteness theorem**: every consistent system of axioms strong enough for arithmetic contains true statements that cannot be proved in it. The link with the halting problem is direct: if all true statements about programs could be proved, a search through proofs would decide whether a program halts.'),
    ),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
