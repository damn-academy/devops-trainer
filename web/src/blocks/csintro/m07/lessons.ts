// Lessons 7.1–7.4, the catalogue lab and the final lesson of module 7
// «Рекурсия» (plan: foundations/intro/COURSE-PLAN.ru.md, module 7).

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { both } from '../sources';
import { code, editorProps, more, quiz, text, type CsTask } from '../shared';
import { BASE_MCQ, CALLS_PREDICT, DEPTH_MCQ, FINAL_BUG, FINAL_FRAMES, FINAL_MOVES, FINAL_TREE, ITER_MCQ, MEMO_MCQ, NEST_PREDICT, ORDER_PREDICT, SKIP_BUG } from './quiz';
import { R } from './refs';
import { COUNT_BOOKS, DEPTH, FACT_RUN, FIB_COUNT, FIX_BASE, HANOI_PRINT, KOCH, LAB, LIMIT_PLAY, MEMO_RUN, MOVES_COUNT, POWER, PYTHAGORAS, REVERSE, SKIP_BASE, STACK_RUN, SUM_DIGITS } from './tasks';

const inQuiz = (id: string, items: string[], step: Section['step'] = 'look'): Section => ({ id, kind: 'quiz', step, items });

/** An editor with the turtle's canvas under it and a depth slider that rewrites the line `depth = …`. */
const canvasEditor = (id: string, t: CsTask, min: number, max: number): Section => ({
  id,
  kind: 'widget',
  step: 'practice',
  widget: 'code',
  props: { ...editorProps(t), panels: ['csintro.canvas'], panelProps: { knob: 'depth', min, max } },
});

// ── 7.1 ──

const recursion: Lesson = {
  id: 'csintro.recursion',
  block: 'csintro',
  title: bi('Функция, вызывающая себя', 'A function that calls itself'),
  summary: bi(
    'Функция может вызвать саму себя для такой же задачи меньшего размера. Урок показывает, как это устроено, на матрёшках и на стопке кадров, и учит писать такие функции: сначала ответ для самого маленького случая, затем шаг, который сводит задачу к меньшей.',
    'A function can call itself for the same task of a smaller size. The lesson shows how this works with nesting dolls and the pile of frames, and teaches writing such functions: first the answer for the smallest case, then the step that reduces the task to a smaller one.',
  ),
  introduces: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case'],
  uses: ['csintro.function', 'csintro.return-value', 'csintro.call-stack', 'csintro.stack-frame', 'csintro.condition', 'csintro.trace'],
  tier: 'core',
  minutes: 35,
  sources: both(R.composingRecursion, R.sicpRecursion, R.csForAllRecursion),
  sections: [
    text(
      'situation',
      'Городская библиотека Брегенца-на-Лете переводит каталог в компьютер. Разделы в нём вложены друг в друга: раздел «Наука» содержит раздел «Физика», «Физика» содержит «Оптику», «Оптика» содержит «Лазеры», и никто не знает, на сколько уровней уходит самая глубокая ветка. Директор просит посчитать все книги в каталоге.\n\nЦикл из модуля 5 с этой задачей не справится. Чтобы зайти на один уровень вглубь, нужен вложенный цикл, чтобы зайти на два уровня, нужен ещё один вложенный цикл, а сколько уровней в каталоге, заранее неизвестно. В этом модуле вы напишете функцию, которой знать глубину не нужно. Она посчитает книги в разделе, а каждый вложенный раздел передаст для подсчёта самой себе.',
      'The city library of Bregenz-on-Lethe is moving its catalogue into a computer. The sections in it are nested inside each other: Science holds Physics, Physics holds Optics, Optics holds Lasers, and nobody knows how many levels the deepest branch goes down. The director asks for a count of all the books in the catalogue.\n\nA loop from module 5 cannot handle this: to go one level deeper you need a nested loop, for two levels another one, and how many levels the catalogue has is not known in advance. In this module you will write a function that does not need to know the depth. It counts the books in a section, and it hands every nested section to itself for counting.',
      'hook',
    ),
    text(
      'dolls-intro',
      'Начнём с задачи попроще. Перед вами набор матрёшек, и нужно узнать, сколько их, не раскладывая все сразу на столе. Можно поступить так: спросить самую большую матрёшку, сколько в ней матрёшек, считая её саму. Она не знает, но может открыться и задать тот же вопрос той, что внутри, а к полученному ответу прибавить единицу за себя. Самая маленькая матрёшка не открывается, поэтому ответ она знает сразу: в ней одна матрёшка, она сама.\n\nНа схеме ниже каждое открытие матрёшки похоже на вызов функции, а стопка справа похожа на стек вызовов из модуля 6. Пройдите схему по шагам и следите, когда стопка растёт и когда начинает уменьшаться.',
      'Let us start with a simpler task. You have a set of nesting dolls, and you need to find out how many there are without laying them all out on the table. You can do this: ask the biggest doll how many dolls are in it, counting itself. It does not know, but it can open and ask the one inside the same question, then add one for itself to the answer it gets. The smallest doll does not open, and it knows the answer at once: one.\n\nIn the diagram below, each opening of a doll is like a function call, and the pile on the right is like the call stack of module 6. Step through the diagram and watch when the pile grows and when it starts to shrink.',
      'look',
    ),
    { id: 'matryoshka', kind: 'explainer', step: 'look', explainer: 'csintro.matryoshka',
      howto: bi('Кнопка «Шаг вперёд» над схемой открывает следующую матрёшку или передаёт ответ наружу. Ручка «Сколько матрёшек в наборе» меняет набор. Перед первым ответом наружу схема спросит, что ответит самая большая матрёшка. Режим «Сломать» убирает базовый случай, и тогда схема показывает, что будет без него. Щелчок по матрёшке или по стопке открывает карточку с объяснением.', 'The Step forward button above the diagram opens the next doll or passes an answer outwards. The control “How many dolls are in the set” changes the set. Before the first answer travels outwards, the diagram asks what the biggest doll will answer. The Break mode takes the base case away, and then the diagram shows what happens without it. A click on a doll or on the pile opens a card that explains it.') },
    text(
      'terms',
      'Каждая матрёшка делает одно и то же: если она самая маленькая, она сразу отвечает «одна», а если нет, она спрашивает ту, что внутри, и прибавляет единицу. Функция, которая решает задачу, вызывая саму себя для такой же задачи меньшего размера, называется **рекурсивной**, а сам приём — **рекурсией**.\n\nУ каждой рекурсивной функции две части. **Базовый случай** — это случай, в котором ответ известен сразу и функция возвращает его, никого не вызывая, как самая маленькая матрёшка. **Рекурсивный шаг** — это случай, в котором функция сводит задачу к меньшей такой же, вызывает себя для неё и из полученного ответа собирает свой. Каждый рекурсивный вызов должен приближать задачу к базовому случаю, иначе вызовы никогда не закончатся.\n\nНичего нового в самом вызове нет. Как вы видели в модуле 6, каждый вызов получает свой кадр со своими переменными, поэтому у вызова `factorial(4)` есть своё `n`, равное 4, у вызова `factorial(3)` есть своё `n`, равное 3, и эти переменные друг другу не мешают.',
      'Every doll does the same thing: if it is the smallest, it answers “one” at once, and if not, it asks the one inside and adds one. A function that solves a task by calling itself for the same task of a smaller size is called **recursive**, and the technique itself is called **recursion**.\n\nEvery recursive function has two parts. The **base case** is the case in which the answer is known at once and the function returns it without calling anyone, like the smallest doll. The **recursive case** is the case in which the function reduces the task to a smaller one of the same kind, calls itself for it and builds its own answer from the answer it gets. Each recursive call must bring the task closer to the base case, or the calls will never end.\n\nThere is nothing new in the call itself. As you saw in module 6, each call gets its own frame with its own variables, so the call `factorial(4)` has its own `n` equal to 4, the call `factorial(3)` has its own equal to 3, and they do not get in each other’s way.',
    ),
    text(
      'factorial-intro',
      'Факториал числа n — это произведение всех чисел от 1 до n: 4! = 1 · 2 · 3 · 4 = 24. Его удобно определить через самого себя: 1! = 1, а n! = n · (n − 1)!. Первая часть определения служит базовым случаем, а вторая — рекурсивным шагом. Функция в редакторе ниже записывает это определение на Python строка в строку. Пройдите её по шагам: кадры `factorial` будут складываться в стопку, пока не дойдут до `n == 1`, а затем сниматься по одному, и каждый вернёт своё произведение тому, кто его вызвал.',
      'The factorial of a number n is the product of all numbers from 1 to n: 4! = 1 · 2 · 3 · 4 = 24. It is handy to define it through itself: 1! = 1, and n! = n · (n − 1)!. The first part of the definition is the base case, the second is the recursive case. The function in the editor below writes this definition in Python line for line. Step through it: the frames of `factorial` pile up until they reach `n == 1`, then come off one by one, and each returns its product to whoever called it.',
      'try',
    ),
    code('factorial', FACT_RUN, { step: 'try' }),
    inQuiz('order-check', [ORDER_PREDICT.id, BASE_MCQ.id], 'try'),
    text(
      'recipe',
      'Рекурсивную функцию удобно писать, отвечая по порядку на три вопроса. Первый вопрос: для какого входа ответ известен сразу? Ответ на него даёт базовый случай, и его пишут первым. Второй вопрос: как свести задачу к меньшей такой же? Ответ на него даёт рекурсивный шаг. Третий вопрос: как из ответа для меньшей задачи получить ответ для этой? Отвечая на третий вопрос, не пытайтесь проследить в уме все вызовы до самого дна: считайте, что вызов для меньшей задачи уже вернул верный ответ, и думайте только о том, что с ним сделать.\n\nВ задачах ниже проверка требует, чтобы функция вызывала саму себя: те же ответы можно получить циклом, но эти задачи нужны, чтобы научиться рекурсии.',
      'Three questions, answered in order, help you write a recursive function. First: for which input is the answer known at once? The answer gives the base case, and it is written first. Second: how can the task be reduced to a smaller one of the same kind? The answer gives the recursive case. Third: how do you get the answer for this task from the answer for the smaller one? When answering the third question, do not try to follow all the calls down to the bottom in your head: assume that the call for the smaller task has already returned the right answer, and think only about what to do with it.\n\nIn the tasks below, the check requires the function to call itself: the same answers can be had with a loop, but these tasks are here to teach recursion.',
      'practice',
    ),
    code('sum-digits', SUM_DIGITS, { step: 'practice' }),
    code('power', POWER, { step: 'practice' }),
    code('reverse', REVERSE, { step: 'practice' }),
  ],
};

// ── 7.2 ──

const depth: Lesson = {
  id: 'csintro.recursion-depth',
  block: 'csintro',
  title: bi('Глубина и ошибки рекурсии', 'Recursion depth and its errors'),
  summary: bi(
    'Каждый незаконченный рекурсивный вызов держит в стеке свой кадр, а стек вызовов Python вмещает около тысячи кадров. Урок показывает, что происходит, когда базового случая нет или до него слишком далеко, и как читать ошибку `RecursionError`.',
    'Every unfinished recursive call keeps its frame on the stack, and Python’s call stack holds about a thousand frames. The lesson shows what happens when there is no base case or it is too far away, and how to read the error `RecursionError`.',
  ),
  introduces: ['csintro.recursion-depth'],
  uses: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case', 'csintro.call-stack', 'csintro.stack-frame', 'csintro.error-message', 'csintro.infinite-loop'],
  tier: 'core',
  minutes: 25,
  sources: both(R.pySys, R.pyRecursionError, R.composingRecursion),
  sections: [
    text(
      'situation',
      'Помощник библиотекаря написал функцию, которая складывает номера полок от 1 до n, и запустил её. Вместо ответа программа выдала длинную ошибку с последней строкой `RecursionError: maximum recursion depth exceeded`, то есть «превышена наибольшая глубина рекурсии». В модуле 5 цикл без выхода крутился бы, пока его не остановят, а здесь Python остановил программу сам. Посмотрим, что он при этом считал.',
      'The librarian’s assistant wrote a function that adds up shelf numbers from 1 to n and ran it. Instead of an answer, the program gave a long error whose last line was `RecursionError: maximum recursion depth exceeded`. In module 5 a loop with no way out would spin until someone stopped it, but here Python stopped the program by itself. Let us see what it was counting.',
      'hook',
    ),
    text(
      'depth-intro',
      'На схеме функция `countdown(n)` вызывает `countdown(n − 1)`, пока n не станет нулём. Каждый вызов, который начался и ещё не закончился, держит свой кадр в стеке. Выберите, с какого числа начать, и посмотрите, как высока становится стопка и где на шкале справа проходит предел. Потом включите режим «Сломать» и уберите базовый случай.',
      'In the diagram, the function `countdown(n)` calls `countdown(n − 1)` until n becomes zero. Every call that has started and not yet finished keeps its frame on the stack. Choose which number to start from and see how tall the pile gets and where the limit lies on the gauge on the right. Then turn on the Break mode and take the base case away.',
      'look',
    ),
    { id: 'depth', kind: 'explainer', step: 'look', explainer: 'csintro.depth',
      howto: bi('Кнопка «Шаг вперёд» показывает, как стопка кадров растёт и уменьшается. Переключатель «С какого числа начинается отсчёт» меняет первый вызов. Когда вы выберете 2000, схема спросит, чем закончится программа. Режим «Сломать» убирает строку с базовым случаем. Щелчок по стопке или по шкале открывает карточку с объяснением.', 'The Step forward button shows how the pile of frames grows and shrinks. The control “Which number the countdown starts from” changes the first call. When you choose 2000, the diagram asks how the program will end. The Break mode removes the line with the base case. A click on the pile or the gauge opens a card that explains it.') },
    text(
      'limit',
      'Число кадров одной рекурсивной функции, которые лежат в стеке одновременно, называется **глубиной рекурсии**. Для `countdown(5)` она равна шести: вызовы с n от 5 до 0. Python ограничивает глубину: функция `sys.getrecursionlimit()` возвращает предел, и по умолчанию он равен 1000. Когда стек доходит до предела, Python останавливает программу с ошибкой `RecursionError`. В эту тысячу входят и кадры самого Python, поэтому вашей функции достаётся немного меньше: в редакторе курса она успевает уйти на 997 уровней.\n\nУ этой ошибки обычно одна из трёх причин. Во-первых, базового случая в функции может не быть совсем. Во-вторых, базовый случай есть, но рекурсивный шаг до него не доходит, например перескакивает через ноль. В-третьих, базовый случай достижим, но до него больше тысячи шагов. Первые две причины означают ошибку в самой функции, и её нужно исправить. Третья причина означает, что рекурсия слишком глубока для Python; в уроке 7.4 вы увидите, как переписать такую функцию циклом.',
      'The number of frames of one recursive function that lie on the stack at the same time is called the **recursion depth**. For `countdown(5)` it is six: the calls with n from 5 down to 0. Python limits the depth: the function `sys.getrecursionlimit()` returns the limit, and by default it is 1000. When the stack reaches the limit, Python stops the program with a `RecursionError`. This thousand includes Python’s own frames, so your function gets a little less: in the course editor it manages to go 997 levels down.\n\nThis error usually has one of three causes. The function may have no base case at all. It may have a base case that the recursive case never reaches, for example because it jumps over zero. Or the base case is reachable but more than a thousand steps away. The first two causes are mistakes in the function itself, and they have to be fixed. The third means the recursion is too deep for Python; in lesson 7.4 you will see how to rewrite such a function as a loop.',
    ),
    code('limit-run', LIMIT_PLAY, { step: 'try' }),
    code('fix-base', FIX_BASE, { step: 'practice' }),
    code('skip-base', SKIP_BASE, { step: 'practice' }),
    inQuiz('depth-check', [DEPTH_MCQ.id, SKIP_BUG.id], 'practice'),
  ],
};

// ── 7.3 ──

const tree: Lesson = {
  id: 'csintro.tree-recursion',
  block: 'csintro',
  title: bi('Древовидная рекурсия', 'Tree recursion'),
  summary: bi(
    'Когда функция вызывает себя несколько раз за один вызов, вызовы ветвятся в дерево. Урок показывает дерево вызовов чисел Фибоначчи, считает в нём повторы и убирает их запоминанием ответов, а затем решает ханойские башни.',
    'When a function calls itself several times in one call, the calls branch into a tree. The lesson shows the call tree of the Fibonacci numbers, counts the repetitions in it and removes them by remembering answers, then solves the towers of Hanoi.',
  ),
  introduces: ['csintro.tree-recursion', 'csintro.memoization'],
  uses: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case', 'csintro.recursion-depth', 'csintro.global-scope', 'csintro.function'],
  tier: 'core',
  minutes: 35,
  sources: both(R.sicpRecursion, R.composingRecursion, R.sedgewickRecursion),
  sections: [
    text(
      'situation',
      'В числах Фибоначчи каждое следующее число равно сумме двух предыдущих: 0, 1, 1, 2, 3, 5, 8, 13 и так далее. Рекурсивная функция для них выглядит так же коротко, как определение: `fib(0)` равно 0, `fib(1)` равно 1, а `fib(n)` равно `fib(n - 1) + fib(n - 2)`. Но запустите её для 35, и ответа придётся ждать заметно дольше, чем для 25, хотя число выросло всего на десять. В этом уроке вы увидите, откуда берётся эта медлительность.',
      'In the Fibonacci numbers each next number is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8, 13 and so on. A recursive function for them looks as short as the definition: `fib(0)` is 0, `fib(1)` is 1, and `fib(n)` is `fib(n - 1) + fib(n - 2)`. But run it for 35, and the answer takes noticeably longer than for 25, although the number has grown by only ten. In this lesson you will see where this slowness comes from.',
      'hook',
    ),
    text(
      'tree-intro',
      'У матрёшек каждая спрашивала одну вложенную, и вызовы шли цепочкой. Функция `fib` за один вызов вызывает себя дважды, и вызовы ветвятся. На схеме каждый кружок обозначает один вызов, а линии ведут от вызова к тем, кого он вызвал. Пройдите `fib(6)` по шагам и посмотрите на цвета: одинаковые вызовы покрашены одинаково.',
      'With the dolls, each asked one doll inside, and the calls went in a chain. The function `fib` calls itself twice in one call, and the calls branch. In the diagram, each circle is one call, and the lines lead from a call to the calls it made. Step through `fib(6)` and look at the colours: equal calls have the same colour.',
      'look',
    ),
    { id: 'calltree', kind: 'explainer', step: 'look', explainer: 'csintro.calltree',
      howto: bi('Кнопка «Шаг вперёд» добавляет следующий вызов в том порядке, в каком его делает Python. Ручка «Какое число Фибоначчи считаем» меняет n от 3 до 7. Переключатель «Запоминать найденные ответы» включает память: когда вы включите его для fib(6), схема спросит, сколько станет вызовов. Щелчок по дереву или по счётчику открывает карточку с объяснением.', 'The Step forward button adds the next call in the order Python makes it. The control “Which Fibonacci number we compute” changes n from 3 to 7. The toggle “Remember the answers found” turns the memory on: when you turn it on for fib(6), the diagram asks how many calls there will be. A click on the tree or on the counter opens a card that explains it.') },
    text(
      'tree-terms',
      'Рекурсия, в которой функция за один вызов вызывает себя несколько раз, так что вызовы ветвятся, называется **древовидной рекурсией**, а картинка на схеме — деревом вызовов. Для `fib(6)` в нём 25 узлов, то есть 25 вызовов, хотя разных аргументов всего семь, от 6 до 0. Вызов `fib(2)` встречается в дереве пять раз, а вызов `fib(1)` — восемь раз, и каждый раз функция заново вычисляет то, что уже вычисляла. С каждым следующим n дерево становится примерно в 1,6 раза больше: для `fib(20)` в нём уже 21 891 вызов, а для `fib(30)` больше двух с половиной миллионов.\n\nСчётчик на схеме можно проверить в программе. В редакторе ниже первая строка `fib` прибавляет единицу к глобальной переменной `calls`, поэтому после работы она хранит число вызовов.',
      'Recursion in which a function calls itself several times in one call, so that the calls branch, is called **tree recursion**, and the picture in the diagram is a call tree. For `fib(6)` it has 25 nodes, that is, 25 calls, although there are only seven different arguments, from 6 down to 0. The call `fib(2)` appears five times and `fib(1)` eight times, and each time the function computes again what it has already computed. With each next n the tree becomes about 1.6 times bigger: for `fib(20)` it already has 21,891 calls, and for `fib(30)` over two and a half million.\n\nThe counter in the diagram can be checked in a program. In the editor below, the first line of `fib` adds one to the global variable `calls`, so after the run it holds the number of calls.',
    ),
    code('fib-count', FIB_COUNT, { step: 'try' }),
    inQuiz('calls-check', [CALLS_PREDICT.id], 'try'),
    ...more(
      text(
        'memo',
        'Повторы можно убрать, если запоминать каждый найденный ответ, а в начале каждого вызова проверять, не известен ли он уже. Такой приём называется **мемоизацией**. С ней дерево `fib(6)` сжимается до 11 вызовов: семь из них вычисляют ответ, по одному на каждое число от 6 до 0, а четыре повторных вызова находят ответ в памяти и сразу возвращают его. Вызов `fib(90)`, который без памяти не закончился бы и за много лет, с памятью отвечает мгновенно.\n\nВ редакторе ниже памятью служит таблица `known`: в ней каждому аргументу сопоставлен найденный ответ. Такие таблицы курс подробно разбирает в модуле 8, а пока вам достаточно знать три записи: `known = {}` создаёт пустую таблицу, `n in known` проверяет, есть ли в ней ответ для `n`, а `known[n] = value` его записывает.',
        'Repetitions can be removed by remembering every answer found and checking at the start of each call whether it is already known. This technique is called **memoization**. With it, the tree of `fib(6)` shrinks to 11 calls: seven of them compute an answer, one for each number from 6 down to 0, and four repeated calls find the answer in memory and return it at once. The call `fib(90)`, which without memory would not finish in many years, answers instantly with it.\n\nIn the editor below the memory is the table `known`: it pairs each argument with the answer found for it. Module 8 explains such tables in detail; for now you need to know three expressions: `known = {}` makes an empty table, `n in known` checks whether it has an answer for `n`, and `known[n] = value` writes it down.',
      ),
      code('memo-run', MEMO_RUN, { step: 'try' }),
      inQuiz('memo-check', [MEMO_MCQ.id], 'try'),
    ),
    text(
      'hanoi-intro',
      'Древовидная рекурсия бывает не только медленной: иногда она оказывается самым ясным способом решить задачу. Классический пример такой задачи — головоломка «Ханойские башни». На стержне A лежат диски, от большого внизу к маленькому наверху, и их нужно перенести на стержень C. За ход переносят один верхний диск, а класть больший диск на меньший нельзя. Попробуйте сначала решить головоломку руками для трёх дисков, а затем нажмите «Решить рекурсивно».',
      'Tree recursion is not only slow; it can also be the clearest way to solve a task. The classic example is the towers of Hanoi. Peg A holds discs, from a big one at the bottom to a small one on top, and they have to be moved to peg C. A move takes one top disc, and a bigger disc must never go onto a smaller one. First try to solve the puzzle by hand for three discs, then press “Solve recursively”.',
      'look',
    ),
    { id: 'hanoi', kind: 'explainer', step: 'look', explainer: 'csintro.hanoi',
      howto: bi('Кнопки «A → B», «A → C» и остальные переносят верхний диск с одного стержня на другой; запрещённый ход схема не делает и объясняет почему. Ручка «Сколько дисков» начинает заново с другим числом дисков. Кнопка «Решить рекурсивно» показывает ходы функции hanoi по одному и подсвечивает в дереве вызов, который делает ход; для трёх дисков схема сначала спросит, сколько будет ходов. Кнопка «Начать заново руками» возвращает диски на стержень A.', 'The buttons “A → B”, “A → C” and the others move the top disc from one peg to another; the diagram does not make a forbidden move and explains why. The control “How many discs” starts again with another number of discs. The button “Solve recursively” shows the moves of the function hanoi one by one and highlights in the tree the call making each move; for three discs the diagram first asks how many moves there will be. The button “Start again by hand” puts the discs back on peg A.') },
    text(
      'hanoi-idea',
      'Рекурсивное решение опирается на одно наблюдение. Самый большой диск можно перенести с A на C, только когда все остальные диски лежат на B. Поэтому, чтобы перенести n дисков с A на C, нужно перенести n − 1 дисков с A на B, затем перенести большой диск с A на C и снова перенести n − 1 дисков, теперь с B на C. Перенос n − 1 дисков — та же задача меньшего размера, а базовым случаем служат ноль дисков: с ними делать ничего не нужно.\n\nИз этого рассуждения следует и число ходов. Если перенос n − 1 дисков требует m ходов, то перенос n дисков требует m + 1 + m ходов. Для одного диска нужен 1 ход, для двух нужно 3 хода, для трёх 7, для десяти 1023, то есть каждый раз 2ⁿ − 1 ходов. Меньшим числом ходов головоломку решить нельзя, так что каждый новый диск увеличивает работу вдвое с лишним.',
      'The recursive solution rests on one observation. The biggest disc can move from A to C only when all the other discs lie on B. So to move n discs from A to C, you move n − 1 discs from A to B, then move the big disc from A to C, and move the n − 1 discs again, now from B to C. Moving n − 1 discs is the same task of a smaller size, and the base case is zero discs, for which nothing needs doing.\n\nThe number of moves follows from this. If moving n − 1 discs costs m moves, then moving n discs costs m + 1 + m. One disc takes 1 move, two take 3, three take 7 and ten take 1023: each time 2ⁿ − 1. The puzzle cannot be solved in fewer moves, so each new disc slightly more than doubles the work.',
      'practice',
    ),
    code('moves', MOVES_COUNT, { step: 'practice' }),
    code('hanoi-print', HANOI_PRINT, { step: 'practice' }),
  ],
};

// ── 7.4 ──

const structural: Lesson = {
  id: 'csintro.structural-recursion',
  block: 'csintro',
  title: bi('Рекурсия по структуре данных и фракталы', 'Recursion over data and fractals'),
  summary: bi(
    'Каталог из разделов в разделах сам устроен рекурсивно, и функция, которая его обходит, повторяет это устройство. Урок считает книги во вложенных списках, рисует черепахой снежинку Коха и дерево Пифагора и показывает, как заменить рекурсию циклом с явным стеком.',
    'A catalogue of sections within sections is itself built recursively, and the function that walks it follows that shape. The lesson counts books in nested lists, draws the Koch snowflake and the Pythagoras tree with a turtle, and shows how to replace recursion with a loop and an explicit stack.',
  ),
  introduces: ['csintro.structural-recursion', 'csintro.recursion-vs-iteration', 'csintro.fractal'],
  uses: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case', 'csintro.recursion-depth', 'csintro.tree-recursion', 'csintro.for-loop', 'csintro.while-loop', 'csintro.type'],
  tier: 'core',
  minutes: 35,
  sources: both(R.composingRecursion, R.sedgewickRecursion, R.pyTurtle, R.pyType),
  sections: [
    text(
      'situation',
      'Вернёмся к каталогу библиотеки. Раздел можно записать списком в квадратных скобках: в нём числа книг на полках и вложенные разделы, записанные такими же списками. Например, запись `[12, [4, [7, 3], 1], [9]]` описывает раздел с полкой на 12 книг и двумя вложенными разделами, у первого из которых есть свой вложенный раздел. Подробно списки разбирает модуль 8, а здесь понадобятся только две вещи: цикл `for item in section:` проходит по элементам раздела, а проверка `type(item) == list` отвечает, раздел ли перед вами или число.',
      'Let us go back to the library catalogue. A section can be written as a list in square brackets: it holds the numbers of books on shelves and nested sections written as lists of the same kind. For example, `[12, [4, [7, 3], 1], [9]]` is a section with a shelf of 12 books and two nested sections, the first of which has a nested section of its own. Module 8 covers lists in detail, and here you need only two things: the loop `for item in section:` goes through the elements of a section, and the test `type(item) == list` tells whether an element is a section or a number.',
      'hook',
    ),
    text(
      'structural',
      'Определение раздела рекурсивно: раздел состоит из чисел и разделов. Функция, которая его обходит, повторяет это определение: число она прибавляет к сумме, а для вложенного раздела вызывает себя и прибавляет то, что вернул вызов. Базовый случай здесь не записан отдельным `if`: им служит раздел без вложенных разделов, в котором цикл пройдёт по числам и рекурсивных вызовов не сделает. Рекурсия, которая повторяет устройство данных, называется **рекурсией по структуре**. Глубину вложенности такой функции знать не нужно: сколько уровней в каталоге, столько уровней будет в стеке вызовов.',
      'The definition of a section is recursive: a section consists of numbers and sections. The function that walks it follows this definition: it adds a number to the sum, and for a nested section it calls itself and adds what the call returned. The base case here is not written as a separate `if`: it is a section with no nested sections, in which the loop goes through the numbers and makes no recursive calls. Recursion that follows the shape of the data is called **structural recursion**. Such a function does not need to know the depth of nesting: the call stack gets as many levels as the catalogue has.',
      'practice',
    ),
    code('count-books', COUNT_BOOKS, { step: 'practice' }),
    code('depth', DEPTH, { step: 'practice' }),
    inQuiz('nest-check', [NEST_PREDICT.id], 'practice'),
    ...more(
      text(
        'fractals',
        'Рекурсивным бывает не только устройство данных, но и форма. Возьмите отрезок, разделите его на три части и над средней частью поставьте два отрезка той же длины, как крышу домика. Получится ломаная из четырёх отрезков. С каждым из них сделайте то же самое, затем ещё раз, и так далее. Если начать с треугольника, выйдет снежинка Коха. Фигура, части которой повторяют целое в уменьшенном виде, называется **фракталом**, и рисовать её удобнее всего рекурсией: функция рисует фигуру, вызывая себя для её уменьшенных частей, а базовым случаем служит глубина ноль, при которой рисуется прямой отрезок.\n\nРисовать будет черепаха из модуля `canvas`. В начале черепаха стоит в центре холста лицом вправо, `forward(d)` ведёт её вперёд на `d` шагов и оставляет линию, `back(d)` ведёт назад, а `left(a)` и `right(a)` поворачивают её на месте на `a` градусов. Под редактором появится холст с рисунком и ручка глубины: она меняет строку `depth = …` и перезапускает программу.',
        'Shapes can be recursive too, not only data. Take a segment, split it into three parts and put two segments of the same length over the middle part, like the roof of a little house. You get a broken line of four segments. Do the same with each of them, then once more, and so on. If you start with a triangle, you get the Koch snowflake. A figure whose parts repeat the whole in smaller form is called a **fractal**, and it is handiest to draw it by recursion: the function draws the figure by calling itself for its smaller parts, and the base case is depth zero, at which a straight segment is drawn.\n\nThe turtle from the module `canvas` does the drawing. At the start it stands in the middle of the canvas facing right, `forward(d)` moves it forward by `d` steps and leaves a line, `back(d)` moves it back, and `left(a)` and `right(a)` turn it on the spot by `a` degrees. Under the editor a canvas with the drawing appears, with a depth slider: it changes the line `depth = …` and runs the program again.',
        'practice',
      ),
      canvasEditor('koch', KOCH, 0, 5),
      canvasEditor('pythagoras', PYTHAGORAS, 1, 9),
    ),
    text(
      'iteration',
      'Каталог, вложенный на пять тысяч уровней, рекурсивная функция не обойдёт: как вы видели в уроке 7.2, стек вызовов Python вмещает около тысячи кадров. Но любую рекурсию можно переписать циклом. Стек вызовов хранит, какие разделы начаты и ещё не закончены; ту же работу может делать обычный список, который программа ведёт сама. Его называют явным стеком: в начале в нём лежит весь каталог, цикл снимает с него раздел, прибавляет числа, а вложенные разделы кладёт обратно, и работа кончается, когда список опустеет. Такой список растёт в памяти программы, а не в стеке вызовов, поэтому предел в тысячу кадров ему не мешает.\n\nСвязь работает и в обратную сторону: любой цикл можно записать рекурсией. Из двух способов выбирают тот, который понятнее для задачи и лучше подходит языку. Для вложенных разделов и фракталов рекурсия обычно короче и яснее, а для вложенности глубже тысячи уровней в Python надёжнее цикл с явным стеком.',
      'A recursive function cannot walk a catalogue nested five thousand levels deep: as you saw in lesson 7.2, Python’s call stack holds about a thousand frames. But any recursion can be rewritten as a loop. The call stack keeps track of which sections have been started and not yet finished; an ordinary list that the program keeps by itself can do the same job. It is called an explicit stack: at the start it holds the whole catalogue, the loop takes a section off it, adds up the numbers and puts the nested sections back on it, and the work ends when the list is empty. Such a list grows in the program’s memory, not on the call stack, so the limit of a thousand frames does not bother it.\n\nThe link works the other way too: any loop can be written as recursion. You choose the way that is clearer for the task and suits the language better. For nested sections and fractals recursion is usually shorter and clearer, and for nesting deeper than a thousand levels a loop with an explicit stack is more reliable in Python.',
      'explain',
    ),
    code('stack', STACK_RUN, { step: 'try' }),
    inQuiz('iter-check', [ITER_MCQ.id], 'try'),
  ],
};

// ── lab ──

const lab: Lesson = {
  id: 'csintro.m07.lab-catalog',
  block: 'csintro',
  title: bi('Лабораторная: каталог библиотеки', 'Lab: the library catalogue'),
  summary: bi(
    'Две функции для каталога библиотеки любой глубины: число книг во всех разделах и самый глубокий раздел. Подсчёт книг можно написать рекурсией или циклом с явным стеком.',
    'Two functions for a library catalogue of any depth: the number of books in all sections and the deepest section. The book count may be written by recursion or by a loop with an explicit stack.',
  ),
  introduces: [],
  uses: ['csintro.recursion', 'csintro.base-case', 'csintro.structural-recursion', 'csintro.recursion-vs-iteration', 'csintro.recursion-depth', 'csintro.function'],
  tier: 'core',
  minutes: 40,
  sources: both(R.composingRecursion, R.sedgewickRecursion),
  sections: [
    text(
      'brief',
      'Каталог библиотеки Брегенца-на-Лете готов к переносу. Теперь у каждого раздела есть имя: раздел записан списком, первым элементом которого стоит строка с именем, а за ней идут числа книг на полках и вложенные разделы, устроенные так же. Готовая функция `name(section)` возвращает имя раздела, поэтому брать его из списка самим не нужно.\n\nДиректору нужны две функции. Первая считает книги в разделе вместе со всеми вложенными, вторая находит самый глубокий раздел, чтобы библиотекари знали, куда дальше всего идти. Проверка запустит обе на 20 каталогах, которые она создаст случайно, глубиной до 12 уровней.\n\nПодсчёт книг можно написать любым из двух способов этого модуля: рекурсией или циклом с явным стеком. Выберите способ сами и укажите его в первой строке программы, в переменной `my_way`; третья цель проверит, что функция написана тем способом, который вы указали.',
      'The catalogue of the Bregenz-on-Lethe library is ready to move. Now every section has a name: a section is written as a list whose first element is a string with the name, followed by the numbers of books on shelves and by nested sections built the same way. The ready function `name(section)` returns the name of a section, so you do not need to take it from the list yourself.\n\nThe director needs two functions. The first counts the books in a section together with all the nested ones, the second finds the deepest section, so that the librarians know where the longest walk leads. The check runs both on 20 catalogues it generates at random, up to 12 levels deep.\n\nThe book count may be written in either of this module’s two ways: by recursion or by a loop with an explicit stack. Choose the way yourself and state it in the first line of the program, in the variable `my_way`; the third goal checks that the function is written the way you stated.',
      'hook',
    ),
    code('catalog', LAB, { step: 'practice' }),
  ],
};

// ── final ──

const final: Lesson = {
  id: 'csintro.m07.final',
  block: 'csintro',
  title: bi('Итоги модуля 7', 'Module 7 summary'),
  summary: bi('Четыре вопроса по рекурсии, глубине стека, дереву вызовов и ханойским башням перед экзаменом модуля.', 'Four questions on recursion, stack depth, the call tree and the towers of Hanoi before the module exam.'),
  introduces: [],
  uses: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case', 'csintro.recursion-depth', 'csintro.tree-recursion', 'csintro.structural-recursion'],
  tier: 'core',
  minutes: 15,
  sources: both(R.composingRecursion, R.pySys),
  sections: [
    text(
      'recap',
      'В этом модуле функция научилась вызывать саму себя. У рекурсивной функции есть базовый случай, где ответ известен сразу, и рекурсивный шаг, который сводит задачу к меньшей. Каждый незаконченный вызов держит в стеке свой кадр, и в Python их помещается около тысячи. Когда функция вызывает себя несколько раз, вызовы ветвятся в дерево, и повторы в нём убирает запоминание ответов. Рекурсия по структуре обходит вложенные списки любой глубины и рисует фракталы, а когда вложенность слишком глубока, её заменяет цикл с явным стеком.\n\nПеред экзаменом проверьте себя: вопросы ниже касаются всех частей модуля.',
      'In this module a function learned to call itself. A recursive function has a base case, where the answer is known at once, and a recursive case, which reduces the task to a smaller one. Every unfinished call keeps its frame on the stack, and Python fits about a thousand of them. When a function calls itself several times, the calls branch into a tree, and remembering answers removes the repetitions in it. Structural recursion walks nested lists of any depth and draws fractals, and when the nesting is too deep, a loop with an explicit stack takes its place.\n\nBefore the exam, check yourself: the questions below cover all parts of the module.',
      'review',
    ),
    quiz('final', [FINAL_TREE.id, FINAL_BUG.id, FINAL_FRAMES.id, FINAL_MOVES.id]),
  ],
};

export const M07_CORE_LESSONS: Lesson[] = [recursion, depth, tree, structural];
export const M07_LAB: Lesson = lab;
export const M07_FINAL: Lesson = final;
