// Lesson 20.4 «Парадигмы» (csintro.paradigms): one shelf of goods computed
// in the imperative, functional and object-oriented styles in Python, the
// same calculation in Lisp, why languages are built around a style, the task
// of rewriting an accumulating loop without changing variables, and static
// and dynamic typing as plus-tier material.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, quiz, text } from '../shared';
import { R } from './refs';
import { FUNCTIONAL, PARADIGMS_PLAY } from './tasks';
import { uses } from './uses';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m20.q4-style', bi('Функция `total = 0; for x in prices: total = total + x` и выражение `sum(prices)` дают одно число. Чем они различаются по стилю?', 'The code `total = 0; for x in prices: total = total + x` and the expression `sum(prices)` give the same number. How do they differ in style?'),
    options(
      [bi('Первая запись императивная: команды по очереди меняют переменную. Вторая функциональная: значение собирается из функции, и ничего не меняется', 'The first is imperative: commands change a variable in turn. The second is functional: the value is built from a function, and nothing changes'), bi('В этом и разница двух парадигм: в первой важны шаги и состояние, во второй только зависимость результата от входа.', 'That is the difference between the two paradigms: in the first the steps and the state matter, in the second only how the result depends on the input.')],
      [bi('Вторая запись объектная', 'The second is object-oriented'), bi('Здесь нет класса и методов: `sum` — обычная функция от списка.', 'There is no class and no method here: `sum` is an ordinary function of a list.')],
      [bi('Различий нет, это одна парадигма', 'There is no difference, it is one paradigm'), bi('Результат одинаковый, а способ разный: в первой записи переменная `total` меняется несколько раз, во второй ничего не меняется.', 'The result is the same, but the way differs: in the first the variable `total` changes several times, in the second nothing changes.')],
    ), { concepts: ['csintro.paradigm'] }),
  mcq('csintro.m20.q4-bug', bi('В программе две функции читают и меняют общую переменную `total`, и после второго вызова первой функции итог оказывается вдвое больше ожидаемого. Какой стиль помог бы избежать такой ошибки?', 'In a program two functions read and change a shared variable `total`, and after the second call of the first function the result is twice as large as expected. Which style would help avoid such a bug?'),
    options(
      [bi('Функциональный: функции возвращают значения и не меняют общих переменных', 'The functional one: functions return values and do not change shared variables'), bi('Если функция не меняет состояния, её повторный вызов с теми же входами даёт тот же результат.', 'If a function does not change any state, calling it again with the same inputs gives the same result.')],
      [bi('Императивный с ещё одной общей переменной', 'The imperative one with one more shared variable'), bi('Ещё одна общая переменная только добавит места, где состояние меняется незаметно.', 'One more shared variable only adds places where the state changes unnoticed.')],
      [bi('Никакой, это ошибка синтаксиса', 'None, it is an error of syntax'), bi('Программа записана правильно и запускается; ошибка в смысле, то есть в семантике.', 'The program is written correctly and runs; the error is in the meaning, that is, in the semantics.')],
    ), { concepts: ['csintro.paradigm'] }),
];

export const L4: Lesson = {
  id: 'csintro.paradigms',
  block: 'csintro',
  title: bi('Парадигмы программирования', 'Programming paradigms'),
  summary: bi(
    'Одну задачу можно решить командами, которые меняют переменные, функциями, которые только вычисляют значения, или объектами со своими методами. Эти способы называют парадигмами программирования. Вы сравните три стиля на одной полке товаров, посмотрите на тот же расчёт в Lisp и перепишете накапливающий цикл в функциональном стиле.',
    'One problem can be solved with commands that change variables, with functions that only compute values, or with objects that have their own methods. These ways are called programming paradigms. You will compare the three styles on one shelf of goods, look at the same calculation in Lisp and rewrite an accumulating loop in the functional style.'),
  introduces: ['csintro.paradigm', 'csintro.static-dynamic-typing'],
  uses: uses('programming-language', 'semantics', 'interpreter', 'compiler', 'function', 'for-loop', 'list', 'tuple', 'higher-order-function', 'heap-object', 'mutability'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.sicp, R.mccarthy1960], en: [R.sicp, R.mccarthy1960] },
  sections: [
    text('hook',
      'Лавка в Брегенце-на-Лете ведёт учёт полки: на ней мука, соль и масло, и для каждого товара известны количество и цена. Стоимость полки можно посчитать тремя способами, и все три способа пишут на Python каждый день. Запустите программу и посмотрите на них рядом.',
      'A shop in Bregenz-on-Lethe keeps track of a shelf: it holds flour, salt and oil, and for each item the count and the price are known. The value of the shelf can be computed in three ways, and all three are written in Python every day. Run the program and look at them side by side.',
      'hook'),
    code('paradigms', PARADIGMS_PLAY, { step: 'try' }),
    text('paradigm',
      'Общий способ строить программы называется **парадигмой программирования**. В императивной парадигме программа — это команды, которые по очереди меняют состояние: переменная `total` растёт с каждым товаром. В функциональной парадигме программа — это функции, которые получают значения и возвращают новые, ничего не меняя: `sum` и `map` собирают ответ, а переменных, которые меняются, нет. В объектной парадигме данные и действия над ними живут вместе: товар сам знает, как посчитать свою стоимость.\n\nЯзыки строят вокруг одной парадигмы или нескольких. C в основном императивный, Lisp вырос из статьи Маккарти о рекурсивных функциях и тяготеет к функциональному стилю, а Python и JavaScript поддерживают все три стиля. Тот же расчёт в Lisp выглядит так, и в нём нет ни одной изменяемой переменной:\n\n```lisp\n(apply #\'+ (mapcar (lambda (item) (* (second item) (third item)))\n                   \'(("мука" 3 120) ("соль" 5 40) ("масло" 2 310))))\n```',
      'A general way of building programs is called a **programming paradigm**. In the imperative paradigm a program is commands that change the state in turn: the variable `total` grows with each item. In the functional paradigm a program is functions that receive values and return new ones without changing anything: `sum` and `map` build the answer, and there are no variables that change. In the object-oriented paradigm data and the actions on it live together: an item itself knows how to compute its value.\n\nLanguages are built around one paradigm or several. C is mostly imperative, Lisp grew out of McCarthy’s paper on recursive functions and leans towards the functional style, and Python and JavaScript support all three styles. The same calculation in Lisp looks like this, and it has not a single changing variable:\n\n```lisp\n(apply #\'+ (mapcar (lambda (item) (* (second item) (third item)))\n                   \'(("flour" 3 120) ("salt" 5 40) ("oil" 2 310))))\n```',
      'explain'),
    text('why',
      'Стиль влияет на ошибки. Когда несколько частей программы меняют одну переменную, итог зависит от порядка вызовов, и ошибку трудно найти. Функция, которая ничего не меняет, при тех же входах всегда даёт тот же ответ, поэтому её легко проверить отдельно. Зато императивный цикл ближе к тому, что делает процессор, и в нём проще разобраться новичку. Перепишите подсчёт стоимости дорогих товаров в функциональном стиле.',
      'The style affects bugs. When several parts of a program change one variable, the result depends on the order of calls, and the bug is hard to find. A function that changes nothing always gives the same answer for the same inputs, so it is easy to check on its own. On the other hand, an imperative loop is closer to what the processor does, and a beginner finds it easier to follow. Rewrite the calculation of the value of expensive goods in the functional style.',
      'practice'),
    code('functional', FUNCTIONAL, { step: 'practice' }),
    ...more(text('typing',
      'Языки различаются и тем, когда проверяются типы значений. При **статической типизации** тип каждой переменной известен до запуска, и компилятор отказывается собирать программу, где строку складывают с числом. При **динамической типизации** тип проверяется только во время выполнения: в Python строка `"три" + 1` запускается и завершается ошибкой `TypeError` лишь тогда, когда до неё дойдёт выполнение. Статическая проверка ловит ошибки раньше, а динамическая позволяет писать короче и пробовать быстрее.',
      'Languages also differ in when the types of values are checked. With **static typing** the type of every variable is known before running, and the compiler refuses to build a program that adds a string to a number. With **dynamic typing** the type is checked only while running: in Python the line `"three" + 1` runs and ends with the error `TypeError` only when execution reaches it. A static check catches errors earlier, while a dynamic one lets you write shorter code and try things faster.',
      'explain')),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
