// Lesson 4.2 «Алгебра Буля» (csintro.boolean-algebra): Boole's x² = x and
// x(1 − x) = 0 on a page of «The Laws of Thought», the laws of Boolean
// algebra, De Morgan's laws, exclusive OR and the simplifier model.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { T42_BOOLE, T42_FIX } from './tasks';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m04.q2-demorgan', bi('Какая формула равносильна `not (a or b)`?', 'Which formula is equivalent to `not (a or b)`?'),
    options(
      [bi('`not a and not b`', '`not a and not b`'), bi('По закону де Моргана НЕ входит в скобку, а ИЛИ сменяется на И: «не (дождь или снег)» означает то же, что «не дождь и не снег».', 'By De Morgan’s law the NOT goes into the bracket and OR changes to AND: “not (rain or snow)” is “not rain and not snow”.')],
      [bi('`not a or not b`', '`not a or not b`'), bi('Так ошибаются чаще всего, но при a = True и b = False формула `not (a or b)` ложна, а `not a or not b` истинна.', 'This is a common mistake: with a = True and b = False, `not (a or b)` is false, but `not a or not b` is true.')],
      [bi('`a and b`', '`a and b`'), bi('При a = b = False формула `not (a or b)` истинна, а `a and b` ложна.', 'With a = b = False, `not (a or b)` is true, but `a and b` is false.')],
    ),
    { concepts: ['csintro.de-morgan'] }),
  predict('csintro.m04.q2-xor', ask, 'print(True != True)\nprint(True or True)\n', {
    options: options('False\nTrue', ['True\nTrue', bi('Сравнение `!=` двух логических значений истинно, только когда они разные, то есть работает как исключающее ИЛИ. При двух True оно ложно, поэтому первая строка напечатает False.', 'With Boolean values `!=` is true only when they differ, so it works as exclusive OR. With two Trues it is false, so the first line prints False.')], ['False\nFalse', bi('Обычное ИЛИ истинно и тогда, когда истинны обе его части, поэтому вторая строка напечатает True.', 'Ordinary OR is true also when both of its parts are true, so the second line prints True.')]),
    concepts: ['csintro.xor'],
  }),
  mcq('csintro.m04.q2-why-table', bi('Как проверить, что закон булевой алгебры верен, а не только похож на правду?', 'How do you check that a law of Boolean algebra is true and does not just look right?'),
    options(
      [bi('Сравнить таблицы истинности обеих частей на всех сочетаниях букв', 'Compare the truth tables of both sides on every combination of the letters'), bi('Верно: букв в законе конечное число и у каждой два значения, поэтому все сочетания можно перебрать, а совпадение во всех строках доказывает закон.', 'Correct: there are finitely many letters with two values each, so every combination can be tried, and agreement in every row proves the law.')],
      [bi('Проверить на одном удачном примере', 'Check it on one good example'), bi('Неверный «закон» not (a and b) = not a and not b совпадает с верным в двух строках из четырёх, так что один пример ничего не доказывает.', 'The wrong “law” not (a and b) = not a and not b agrees with the right one in two rows of four, so one example proves nothing.')],
      [bi('Поверить, если формула стала короче', 'Believe it if the formula got shorter'), bi('Более короткая формула не обязательно равносильна исходной: `a` короче, чем `a or b`, но вычисляет другое.', 'Shorter does not mean equivalent: `a` is shorter than `a or b` but computes something else.')],
    ),
    { concepts: ['csintro.boolean-algebra-laws', 'csintro.truth-table'] }),
];

export const L2: Lesson = {
  id: 'csintro.boolean-algebra',
  block: 'csintro',
  title: bi('Алгебра Буля', 'Boole’s algebra'),
  summary: bi(
    'Джордж Буль записал логику как алгебру с двумя числами, 0 и 1. Урок показывает законы этой алгебры, законы де Моргана и исключающее ИЛИ, а модель «Упроститель» доказывает каждый шаг таблицей истинности.',
    'George Boole wrote logic as an algebra with two numbers, 0 and 1. The lesson shows the laws of this algebra, De Morgan’s laws and exclusive OR, and the simplifier model proves every step with a truth table.',
  ),
  introduces: ['csintro.boolean-algebra-laws', 'csintro.de-morgan', 'csintro.xor'],
  uses: ['csintro.boolean-value', 'csintro.and-or-not', 'csintro.truth-table', 'csintro.print'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.boole1854, R.boole1854scan, R.boole1847, R.booleBio, R.pyBool], en: [R.boole1854, R.boole1854scan, R.boole1847, R.booleBio, R.pyBool] },
  sections: [
    text('situation',
      'Электрик библиотеки записал правило света формулой, но она получилась такой: `not (g or not (p and d)) or not (g or not m)`. Буква `p` в ней значит «в зале есть люди», `d` значит «темно», `m` значит «нажат выключатель», а `g` значит «идёт охрана». Формула верна, но прочитать её невозможно, а значит, невозможно и проверить глазами. В школьной алгебре длинную запись упрощают по законам: раскрывают скобки, выносят общий множитель. Можно ли так же упрощать формулы из И, ИЛИ и НЕ? Первым это показал человек, который учил математике детей, а саму математику изучал в основном по книгам.',
      'The library electrician wrote the light rule as a formula, and it came out like this: `not (g or not (p and d)) or not (g or not m)`, where `p` means “people are in the room”, `d` “it is dark”, `m` “the switch is pressed” and `g` “the guard is on”. The formula is right, but it cannot be read, so it cannot be checked by eye either. In school algebra a long formula is simplified by laws: you open brackets and take out a common factor. Can formulas of AND, OR and NOT be simplified the same way? The first to show it was a man who taught mathematics to children and learned mathematics itself mostly from books.',
      'hook'),
    ...history('boole',
      bi('Откуда это взялось: Джордж Буль', 'Where it came from: George Boole'),
      bi('Джордж Буль в книгах 1847 и 1854 годов записал логику как алгебру, в которой буквы принимают только значения 0 и 1, а главным законом служит равенство x² = x.', 'In books of 1847 and 1854 George Boole wrote logic as an algebra in which letters take only the values 0 and 1 and the main law is x² = x.'),
      bi(
        'Джордж Буль начал преподавать в шестнадцать лет помощником учителя, а в девятнадцать открыл собственную школу в Линкольне. Высшую математику он изучал в основном сам, по книгам, и позже жалел, что без хорошего учителя потратил на это лишние годы. В 1847 году он выпустил небольшую книгу «Математический анализ логики» (The Mathematical Analysis of Logic), а в 1854 году, уже профессором математики в ирландском Корке, — большую книгу «Исследование законов мышления» (An Investigation of the Laws of Thought).\n\nИдея Буля была в том, чтобы обозначать понятия буквами и действовать с ними по правилам, похожим на правила алгебры. Если x и y означают одно и то же, их сочетание xx говорит не больше, чем само x, поэтому xx = x, или x² = x. В обычной алгебре это равенство верно не для всех чисел: ему подчиняются только 0 и 1, ведь 0² = 0 и 1² = 1. Отсюда Буль сделал вывод, на котором построена вся книга: алгебра логики — это алгебра, в которой буквы принимают только два значения, 0 и 1.\n\nВ третьей главе «Законов мышления» Буль переписывает x² = x в виде x − x² = 0, а затем x(1 − x) = 0. Если x обозначает «людей», то 1 − x обозначает «не людей», а произведение означает тех, кто принадлежит обоим классам сразу. Равенство говорит, что существ, которые одновременно люди и не люди, нет, и Буль замечает, что это тот самый закон противоречия, который Аристотель считал основой всей философии. Проверьте закон Буля сами в редакторе ниже: подставьте 0, 1 и число, которого в алгебре Буля нет.',
        'George Boole began teaching at sixteen as an assistant teacher, and at nineteen he opened his own school in Lincoln. He learned higher mathematics mostly by himself, from books, and later regretted the years he had lost without a good teacher. In 1847 he published a small book, The Mathematical Analysis of Logic, and in 1854, by then a professor of mathematics in Cork, Ireland, a large one, An Investigation of the Laws of Thought.\n\nBoole’s idea was to write ideas as letters and to work with them by rules like the rules of algebra. If x and y mean the same thing, their combination xx says no more than x itself, so xx = x, or x² = x. In ordinary algebra this equation does not hold for every number: only 0 and 1 obey it, since 0² = 0 and 1² = 1. From this Boole drew the conclusion the whole book is built on: the algebra of logic is an algebra in which the letters take only two values, 0 and 1.\n\nIn the third chapter of The Laws of Thought Boole rewrites x² = x as x − x² = 0 and then as x(1 − x) = 0. If x stands for “men”, then 1 − x stands for “not men”, and the product means those who belong to both classes at once. The equation says that beings who are at the same time men and not men do not exist, and Boole notes that this is the very principle of contradiction which Aristotle held to be the basis of all philosophy. Check Boole’s law yourself in the editor below: put in 0, 1 and a number that Boole’s algebra does not have.',
      )),
    code('boole-check', T42_BOOLE, { step: 'try' }),
    text('laws',
      'Обозначим, как Буль, истину единицей, а ложь нулём. Тогда И ведёт себя как умножение: 1 · 1 = 1, а любой ноль даёт ноль. Из этого сходства растут **законы булевой алгебры**, то есть тождества, обе части которых дают одинаковый ответ при любых значениях букв. Часть из них такая же, как в школьной алгебре. По переместительному закону `a and b` значит то же, что `b and a`, и так же с `or`. Распределительный закон позволяет выносить общую часть за скобки: `(x and y) or (x and z)` равносильно `x and (y or z)`. По закону единицы `x and True` равносильно самому `x`.\n\nЕсть и законы, которых в школьной алгебре нет. Формула `x or True` всегда истинна, что бы ни было `x`, потому что ИЛИ с истиной не может быть ложным. Двойное отрицание гасит само себя: `not not x` равносильно `x`. Особенно важны два закона, которые носят имя британского математика Огастеса де Моргана, современника Буля. **Законы де Моргана** говорят, как НЕ проходит через скобку: `not (a and b)` равносильно `not a or not b`, а `not (a or b)` равносильно `not a and not b`. Словами это звучит так: «не (дождь или снег)» значит «не дождь и не снег». Главное здесь то, что при входе в скобку И меняется на ИЛИ, а ИЛИ на И, и забыть эту замену — самая частая ошибка.\n\nНам понадобится ещё одна операция. Обычное ИЛИ истинно и тогда, когда истинны обе части. Иногда же нужно «одно из двух, но не оба»: лампа на лестнице с двумя выключателями горит, когда они стоят в разных положениях. Эта операция называется **исключающим ИЛИ**: `a` исключающее ИЛИ `b` истинно, когда `a` и `b` различаются. В Python его проще всего записать как `a != b`, то есть «a не равно b».\n\nКак убедиться, что закон верен? Букв в нём немного, у каждой два значения, поэтому можно перебрать все сочетания и сравнить таблицы истинности обеих частей. Если они совпали во всех строках, закон доказан. Модель ниже проверяет каждый шаг упрощения тем же способом.',
      'Let us write true as one and false as zero, as Boole did. Then AND behaves like multiplication: 1 · 1 = 1, and any zero gives zero. This likeness is where the **laws of Boolean algebra** come from: identities whose two sides give the same answer for any values of the letters. Some of them are the same as in school algebra. By the commutative law, `a and b` means the same as `b and a`, and likewise with `or`. The distributive law lets you take a common part out of brackets: `(x and y) or (x and z)` is equivalent to `x and (y or z)`. By the identity law, `x and True` is just `x`.\n\nThere are also laws that school algebra does not have. The formula `x or True` is always true, whatever `x` is, because an OR with truth cannot be false. Double negation cancels itself: `not not x` is `x`. Two laws named after the British mathematician Augustus De Morgan, Boole’s contemporary, matter especially. **De Morgan’s laws** say how a NOT passes through a bracket: `not (a and b)` is equivalent to `not a or not b`, and `not (a or b)` is equivalent to `not a and not b`. In words: “not (rain or snow)” means “not rain and not snow”. The key point is that on entering the bracket AND turns into OR and OR into AND, and forgetting this swap is the most common mistake.\n\nWe need one more operation. Ordinary OR is true also when both parts are true. Sometimes, though, what is needed is “one of the two, but not both”: a staircase lamp with two switches is lit when they are in different positions. This operation is called **exclusive OR**: `a` exclusive OR `b` is true when `a` and `b` differ. In Python the simplest way to write it is `a != b`, that is, “a is not equal to b”.\n\nHow can you be sure a law is true? It has few letters with two values each, so you can try every combination and compare the truth tables of both sides. If they agree in every row, the law is proved. The model below checks every simplification step the same way.',
      'explain'),
    { id: 'simplifier', kind: 'explainer', step: 'try', explainer: 'csintro.simplifier',
      howto: bi('Нажимайте кнопку закона, который подходит для следующего шага формулы. Закон, который не подходит, модель не применит и объяснит почему.', 'Press the button of the law that fits the next step of the formula. A law that does not fit is not applied, and the model explains why.') },
    text('fix-intro',
      'Упроститель довёл формулу электрика до вида `((p and d) or m) and not g`, который читается почти как само правило. Теперь посмотрите, что бывает, когда при упрощении ошиблись в законе де Моргана. Проверка этого задания подставит в программу все сочетания значений и сравнит таблицу истинности вашей формулы с правилом.',
      'The simplifier took the electrician’s formula down to `((p and d) or m) and not g`, which reads almost like the rule itself. Now see what happens when a simplification gets De Morgan’s law wrong. The check of this task puts every combination of values into the program and compares the truth table of your formula with the rule.',
      'practice'),
    code('fix', T42_FIX, { step: 'practice' }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
