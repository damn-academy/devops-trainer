// Lessons 4.3 «Рекурсивные определения и структурная индукция», 4.4
// «Конечные автоматы и инварианты» (with the history portion of the module:
// the 15 puzzle) and 4.5 «Корректность программы: инвариант цикла и
// завершение».

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { code, history, math, mcq, model, more, only, options, proof, quiz, text } from '../shared';
import { check, M4 } from './kit';
import { BRACKETS, SEARCH } from './proofs';
import { PY_SUM_ASSERT } from './tasks';

export const STRUCTURAL: Lesson = {
  id: 'csmath.structural',
  block: 'csmath',
  title: bi('Рекурсивные определения и структурная индукция', 'Recursive definitions and structural induction'),
  summary: bi(
    'Вы определяете правильные скобочные последовательности и деревья правилами построения, вычисляете последовательности, заданные через предыдущие члены, и доказываете свойства построенных предметов индукцией по построению.',
    'You define balanced bracket strings and trees by construction rules, compute sequences given through their earlier terms, and prove properties of built objects by induction on their construction.',
  ),
  introduces: ['csmath.recursive-definition', 'csmath.structural-induction'],
  uses: ['csmath.induction', 'csmath.strong-induction', 'csmath.python-calc'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Редактор кода подсвечивает скобку без пары. Как ему решить, что строка `(()())` правильная, а `())(` нет? Подсчёт скобок не помогает: во второй строке их тоже поровну. Нужно сказать, какие строки правильные, а сказать это проще всего правилами, по которым такие строки строятся.\n\nЕсть три правила. Пустая строка ε правильная. Если s правильная, то (s) правильная. Если s и t правильные, то st правильная. Строка правильная, если её можно получить этими правилами за конечное число шагов. Например, `()` получается как (ε), `()()` складывается из двух строк `()`, поставленных подряд, а `(()())` получается как (`()()`). Строку `())(` никакими правилами получить нельзя.',
      'A code editor highlights a bracket without a pair. How can it decide that the string `(()())` is balanced and `())(` is not? Counting brackets does not help: the second string has equally many of each too. We need to say which strings are balanced, and the easiest way to say it is by the rules that build such strings.\n\nThere are three rules. The empty string ε is balanced. If s is balanced, then (s) is balanced. If s and t are balanced, then st is balanced. A string is balanced if these rules can produce it in finitely many steps. For example, `()` is (ε), `()()` is two strings `()` in a row, and `(()())` is (`()()`). No rules can produce the string `())(`.',
      'hook',
    ),
    check('build', [
      mcq(
        'csmath.structural.build',
        bi('Какую из строк можно получить правилами?', 'Which string can the rules produce?'),
        options(
          '(()(()))',
          [')(()', bi('Строка начинается закрывающей скобкой, а каждое правило ставит первой открывающую или ничего.', 'The string starts with a closing bracket, while every rule puts an opening bracket first or nothing.')],
          ['(()', bi('В строке три скобки, а каждое правило добавляет скобки парами.', 'The string has three brackets, and every rule adds brackets in pairs.')],
        ),
        { concepts: ['csmath.recursive-definition'] },
      ),
    ]),
    text(
      'definition',
      'Такое определение называется [[csmath.recursive-definition|рекурсивным]]: оно называет базовые элементы и правила, которые строят новые элементы из уже построенных, и объявляет, что других элементов нет. Так же определяют числовые последовательности: a₀ = 1 и aₙ = 2aₙ₋₁ + 1 задают 1, 3, 7, 15, 31, … Каждый член вычисляется из предыдущего, как правило (s) строится из s. На Python такое определение записывается функцией, которая вызывает саму себя: `def a(n): return 1 if n == 0 else 2 * a(n - 1) + 1`.\n\nДвоичные деревья определяются так же. Отдельный лист считается деревом. Если L и R — деревья, то узел с левым поддеревом L и правым поддеревом R тоже считается деревом. По этому определению устроены выражения в компиляторе: в 2 + 3·4 узел «+» держит лист 2 и поддерево «3·4».',
      'Such a definition is called [[csmath.recursive-definition|recursive]]: it names the base elements and the rules that build new elements from ones already built, and declares that there are no other elements. Number sequences are defined the same way: a₀ = 1 and aₙ = 2aₙ₋₁ + 1 give 1, 3, 7, 15, 31, … Each term is computed from the previous one, as the rule (s) is built from s. In Python it is a function that calls itself: `def a(n): return 1 if n == 0 else 2 * a(n - 1) + 1`.\n\nBinary trees are defined the same way. A leaf is a tree. If L and R are trees, a node with left subtree L and right subtree R is a tree too. Expressions in a compiler are built by this definition: in 2 + 3·4 the node “+” holds the leaf 2 and the subtree “3·4”.',
    ),
    check('terms', [
      math('csmath.structural.term', bi('Последовательность задана так: b₀ = 2, bₙ = 3bₙ₋₁ − 1. Найдите b₄.', 'A sequence is given by b₀ = 2, bₙ = 3bₙ₋₁ − 1. Find b₄.'), { type: 'number', value: '122', exact: true, mistakes: [{ id: 'b3', answer: '41', why: bi('Число 41 равно b₃: b₁ = 5, b₂ = 14, b₃ = 41, и ещё один шаг даёт b₄ = 122.', '41 is b₃: b₁ = 5, b₂ = 14, b₃ = 41, and one more step gives b₄ = 122.') }] }, { concepts: ['csmath.recursive-definition'] }),
      math('csmath.structural.fib', bi('c₀ = 0, c₁ = 1, cₙ = cₙ₋₁ + 2cₙ₋₂. Найдите c₆.', 'c₀ = 0, c₁ = 1, cₙ = cₙ₋₁ + 2cₙ₋₂. Find c₆.'), { type: 'number', value: '21', exact: true, mistakes: [{ id: 'fib', answer: '8', why: bi('Число 8 — шестой член последовательности Фибоначчи, в которой cₙ₋₂ берут один раз, а здесь это слагаемое удваивают: 0, 1, 1, 3, 5, 11, 21.', '8 is the sixth Fibonacci number, where cₙ₋₂ is taken once; here it is doubled: 0, 1, 1, 3, 5, 11, 21.') }] }, { concepts: ['csmath.recursive-definition'] }),
    ]),
    text(
      'structural',
      'Чтобы доказать свойство всех построенных элементов, достаточно доказать две вещи: свойство верно для базовых элементов, и каждое правило его сохраняет, то есть если свойство верно для частей, то оно верно и для собранного из них элемента. Такой способ доказательства называется [[csmath.structural-induction|структурной индукцией]]. Она работает потому, что каждый элемент получен конечным числом применений правил: это обычная индукция по числу шагов построения, только записанная удобнее.\n\nРазберём пример. Утверждение: в каждом двоичном дереве листьев на один больше, чем внутренних узлов. База: дерево из одного листа содержит один лист и ноль внутренних узлов, и 1 = 0 + 1. Шаг: пусть в L листьев ℓ₁ и внутренних узлов u₁, причём ℓ₁ = u₁ + 1, а в R листьев ℓ₂ и внутренних узлов u₂, причём ℓ₂ = u₂ + 1. Новый узел над L и R добавляет один внутренний узел и ни одного листа, поэтому в новом дереве листьев ℓ₁ + ℓ₂ = u₁ + u₂ + 2, а внутренних узлов u₁ + u₂ + 1. Листьев снова на один больше.',
      'To prove a property of every built element, it is enough to prove two things: the property holds for the base elements, and every rule keeps it: if it holds for the parts, it holds for the element built from them. This is [[csmath.structural-induction|structural induction]]. It works because every element is obtained by finitely many applications of the rules: it is ordinary induction on the number of construction steps, only written more conveniently.\n\nLet us study an example. The statement: every binary tree has one more leaf than internal nodes. Base: a tree of one leaf has one leaf and zero internal nodes, and 1 = 0 + 1. Step: suppose L has ℓ₁ leaves and u₁ internal nodes with ℓ₁ = u₁ + 1, and R has ℓ₂ leaves and u₂ internal nodes with ℓ₂ = u₂ + 1. A new node over L and R adds one internal node and no leaves: there are ℓ₁ + ℓ₂ = u₁ + u₂ + 2 leaves and u₁ + u₂ + 1 nodes. Again there is one more leaf.',
    ),
    check('why-step', [
      mcq(
        'csmath.structural.why-step',
        bi('Почему в шаге про деревья достаточно рассмотреть одно правило «узел над L и R»?', 'Why is it enough to consider the one rule “a node over L and R” in the tree step?'),
        options(
          [bi('Других правил нет', 'There are no other rules'), bi('Других правил построения нет, а каждое дерево собрано из листьев этим правилом.', 'There are no other construction rules, and every tree is built from leaves by this one.')],
          [bi('Остальные деревья проверены в базе', 'The other trees were checked in the base'), bi('База говорит только о дереве из одного листа, а остальные деревья в ней не проверялись.', 'The base speaks only about a leaf.')],
          [bi('Потому что деревья маленькие', 'Because trees are small'), bi('Деревья бывают любого размера, поэтому и нужна индукция.', 'Trees can be of any size; that is why induction is needed.')],
        ),
        { concepts: ['csmath.structural-induction'] },
      ),
      math('csmath.structural.leaves', bi('В двоичном дереве 40 внутренних узлов. Сколько в нём листьев?', 'A binary tree has 40 internal nodes. How many leaves does it have?'), { type: 'number', value: '41', exact: true, mistakes: [{ id: 'same', answer: '40', why: bi('Листьев на один больше, чем внутренних узлов.', 'There is one more leaf than internal nodes.') }] }, { concepts: ['csmath.structural-induction'] }),
    ]),
    proof(
      'prove-brackets',
      BRACKETS.blocks,
      bi('Скобок поровну', 'Equally many brackets'),
      bi('Соберите доказательство структурной индукцией: в каждой правильной скобочной последовательности открывающих скобок столько же, сколько закрывающих. Один блок лишний.', 'Assemble the proof by structural induction: every balanced bracket string has as many opening brackets as closing ones. One block is extra.'),
    ),
    ...only(
      ['experienced'],
      text(
        'prefix',
        'Обратное неверно: в `)(` скобок поровну, а строка неправильная. Точный критерий: строка правильная тогда и только тогда, когда скобок поровну и в каждом её начале открывающих не меньше, чем закрывающих. Необходимость доказывается структурной индукцией, а достаточность — сильной индукцией по длине: правильную строку разрезают в первом месте, где в её начале открывающих и закрывающих скобок становится поровну.',
        'The converse is false: `)(` has equally many brackets, but it is not balanced. The exact criterion: a string is balanced if and only if it has equally many brackets and every prefix has at least as many opening brackets as closing ones. Necessity is proved by structural induction, and sufficiency by strong induction on length: a balanced string is cut at the first place where the prefix is balanced.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.structural.exit',
        bi('Что нужно доказать в структурной индукции?', 'What must be proved in structural induction?'),
        options(
          [bi('Базу и сохранение свойства каждым правилом', 'The base and that each rule keeps it'), bi('Свойство базовых элементов и то, что каждое правило построения его сохраняет.', 'The property of the base elements and that every construction rule keeps it.')],
          [bi('Свойство для элементов длины 1, 2 и 3', 'The property for elements of length 1, 2 and 3'), bi('Проверка нескольких длин даёт примеры, а не доказательство обо всех элементах.', 'These are examples, not a proof about all elements.')],
          [bi('Что из свойства собранного элемента следует свойство частей', 'That the property of a built element implies the property of its parts'), bi('Структурная индукция идёт в обратном направлении: от частей к собранному из них элементу.', 'The direction is the other way: from the parts to the built element.')],
        ),
        { concepts: ['csmath.structural-induction'], explain: bi('В следующем уроке индукция идёт по шагам процесса: свойство, которое сохраняет каждый шаг, верно всегда.', 'In the next lesson induction runs over the steps of a process: a property every step keeps holds forever.') },
      ),
    ]),
  ],
};

export const AUTOMATA: Lesson = {
  id: 'csmath.automata-invariants',
  block: 'csmath',
  title: bi('Конечные автоматы и инварианты', 'State machines and invariants'),
  summary: bi(
    'Вы водите робота по доске и двигаете фишки головоломки «15», ищете величину, которую не меняет ни один ход, и доказываете с её помощью, что некоторые положения недостижимы. Это принцип инварианта, а за ним — история головоломки, которая в 1880 году стала в США повальным увлечением.',
    'You walk a robot across a board and slide the tiles of the 15 puzzle, look for a quantity no move changes, and use it to prove that some positions cannot be reached. This is the invariant principle, and behind it is the history of a puzzle that became a craze in the USA in 1880.',
  ),
  introduces: ['csmath.state-machine', 'csmath.invariant'],
  uses: ['csmath.induction', 'csmath.structural-induction', 'csmath.division-remainder'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, M4.johnsonStory, M4.jstorDaily),
  sections: [
    text(
      'hook',
      'Процесс, который меняется шагами, удобно описывать двумя списками: какие бывают положения и какие переходы между ними разрешены. Робот на клетчатой доске стоит в клетке (x, y) и за один ход сдвигается по диагонали, то есть меняет обе координаты на единицу. Он начинает в углу (0, 0). Попадёт ли он когда-нибудь на соседнюю клетку (1, 0)? Задача взята из главы о конечных автоматах учебника MCS.\n\nНиже показана модель. Двигайте робота кнопками направлений и следите за суммой его координат под доской. Перед первым ходом модель спросит, дойдёт ли робот до клетки (1, 0).',
      'A process that changes in steps is conveniently described by two lists: which positions there are and which transitions between them are allowed. A robot on a grid board stands on square (x, y) and in one move shifts diagonally, that is, changes both coordinates by one. It starts in the corner (0, 0). Can it ever get onto the neighbouring square (1, 0)? The problem comes from the chapter on state machines of the textbook MCS.\n\nBelow is the model. Move the robot with the direction buttons and watch the sum of its coordinates under the board. Before the first move the model asks whether the robot will reach the square (1, 0).',
      'hook',
    ),
    model(
      'robot',
      'csmath.m04.robot',
      bi(
        'Четыре кнопки двигают робота по диагонали, кнопка «Вернуть робота в угол» начинает заново. Ход за край доски модель не выполняет. Под доской выводится сумма координат после каждого хода, а закрашены те клетки, у которых эта сумма чётна. Карточка элемента открывается щелчком по нему.',
        'Four buttons move the robot diagonally, and Put the robot back in the corner starts again. A move off the board is not made. Under the board is the coordinate sum after each move; the shaded squares are those where the sum is even. Clicking an element opens its card.',
      ),
    ),
    text(
      'machine',
      'Робот — пример [[csmath.state-machine|конечного автомата]] в широком смысле, как его понимает MCS: есть множество состояний (клетки доски), начальное состояние (0, 0) и переходы (ходы по диагонали). Один шаг процесса соответствует одному переходу. Модель показала, что сумма координат меняется, но всегда остаётся чётной. Свойство состояний, которое верно в начале и сохраняется каждым переходом, называется [[csmath.invariant|инвариантом]]. **Принцип инварианта:** такое свойство верно во всех достижимых состояниях. Принцип доказывается индукцией по числу шагов: база проверяет начальное состояние, а шаг проверяет любой переход. У клетки (1, 0) сумма координат 1 нечётна, значит, робот не попадёт на эту клетку, сколько бы ходов он ни сделал.',
      'The robot is an example of a [[csmath.state-machine|state machine]] in the broad sense MCS uses: there is a set of states (the squares of the board), a start state (0, 0) and transitions (diagonal moves). One step of the process is one transition. The model showed that the coordinate sum changes but always stays even. A property of states that holds at the start and is kept by every transition is called an [[csmath.invariant|invariant]]. **The invariant principle:** such a property holds in every reachable state. This is induction on the number of steps: the base is the start state, and the step is any transition. The square (1, 0) has the odd sum 1, so it cannot be reached, however many moves the robot makes.',
    ),
    check('why-step', [
      mcq(
        'csmath.automata-invariants.why',
        bi('Почему из «ход меняет каждую координату на ±1» следует, что чётность суммы не меняется?', 'Why does “a move changes each coordinate by ±1” imply that the parity of the sum does not change?'),
        options(
          [bi('Сумма меняется на −2, 0 или +2', 'The sum changes by −2, 0 or +2'), bi('Сумма меняется на (±1) + (±1), то есть на −2, 0 или +2, а это чётные числа.', 'The sum changes by (±1) + (±1), that is by −2, 0 or +2, and these are even numbers.')],
          [bi('Потому что робот начинает в (0, 0)', 'Because the robot starts at (0, 0)'), bi('Начальное положение даёт только базу. Шаг доказывает сохранение чётности при ходе, и от начального положения этот шаг не зависит.', 'The start is the base; keeping the property on a move proves the step, which does not depend on the start.')],
          [bi('Потому что доска 8 × 8', 'Because the board is 8 × 8'), bi('Размер доски здесь ни при чём: на бесконечной доске рассуждение остаётся тем же.', 'On an infinite board the argument is the same.')],
        ),
        { concepts: ['csmath.invariant'] },
      ),
    ]),
    text(
      'fifteen-intro',
      'Второй автомат известнее. В головоломке «15» пятнадцать фишек с номерами стоят в рамке 4 × 4, одна клетка пустая, и соседняя с ней фишка может в неё сдвинуться. Состоянием здесь служит расстановка фишек, а переходом служит сдвиг фишки. Модель ниже начинает с расстановки, в которой все фишки стоят на своих местах, кроме переставленных 14 и 15. Фишки можно двигать сколько угодно, но собрать головоломку нельзя, и доказывает это счётчик справа. Беспорядком назовём пару фишек, в которой фишка с большим номером стоит раньше фишки с меньшим, если читать рамку по строкам. Счётчик складывает число беспорядков и номер строки пустой клетки. Сделайте несколько ходов по горизонтали и по вертикали и следите за чётностью суммы.',
      'The second machine is better known. In the 15 puzzle fifteen numbered tiles stand in a 4 × 4 frame, one square is blank, and a tile next to it may slide into it. A state is an arrangement of the tiles, and a transition is a slide. The model below starts with the arrangement in which everything is in place except 14 and 15, which are swapped. You can move the tiles as much as you like, but you cannot solve the puzzle, and the counter on the right proves this. Call an inversion a pair of tiles in which the larger stands before the smaller when the frame is read row by row. The counter adds the number of inversions and the row of the blank. Make a few horizontal and vertical moves and watch the parity of the sum.',
    ),
    model(
      'fifteen',
      'csmath.m04.fifteen',
      bi(
        'Кнопки сдвигают в пустую клетку соседнюю фишку снизу, сверху, справа или слева; «Начать заново» возвращает начальную расстановку, а ручка «Начальная расстановка» позволяет начать с собранной головоломки. Перед первым вертикальным ходом модель спросит, что станет с чётностью суммы.',
        'The buttons slide the neighbouring tile below, above, on the right or on the left into the blank; Start again restores the starting position, and the Starting position knob lets you start from the solved puzzle. Before the first vertical move the model asks what happens to the parity of the sum.',
      ),
    ),
    text(
      'fifteen-proof',
      'Вот почему чётность не меняется. При горизонтальном ходе порядок фишек при чтении по строкам остаётся прежним, и строка пустой клетки тоже не меняется. При вертикальном ходе фишка перепрыгивает в порядке чтения через три другие, и каждая из трёх пар меняет порядок; число беспорядков меняется на 1 или 3, то есть на нечётное число. Строка пустой клетки при этом меняется на единицу, тоже на нечётное число. Сумма двух нечётных изменений чётна. У собранной головоломки 0 беспорядков и пустая клетка в строке 4, поэтому сумма 4 чётна. У расстановки с переставленными 14 и 15 один беспорядок и та же строка 4, поэтому сумма 5 нечётна. Значит, никакая последовательность ходов не переведёт одну расстановку в другую.',
      'Here is why the parity does not change. On a horizontal move the order of the tiles read row by row stays the same, and so does the row of the blank. On a vertical move the tile jumps over three others in reading order, and each of the three pairs changes its order; the number of inversions changes by 1 or 3, that is, by an odd number. The row of the blank changes by one at the same time, also an odd number. The sum of two odd changes is even. The solved puzzle has 0 inversions and the blank in row 4, so the sum 4 is even. The position with 14 and 15 swapped has one inversion and the same row 4, so the sum 5 is odd. Hence no sequence of moves turns one position into the other.',
    ),
    ...history(
      'history',
      bi('Головоломка, которую нельзя было решить', 'The puzzle that could not be solved'),
      bi(
        'В 1879–1880 годах головоломка «15» стала в США повальным увлечением, а расстановку с переставленными 14 и 15 предлагали как задачу с призом. В декабре 1879 года У. Джонсон и У. Стори доказали в American Journal of Mathematics, что эту расстановку собрать нельзя, тем самым рассуждением о чётности, которое вы только что видели.',
        'In 1879–1880 the 15 puzzle became a craze in the USA, and the position with 14 and 15 swapped was offered as a prize problem. In December 1879 W. W. Johnson and W. E. Story proved in the American Journal of Mathematics that it cannot be solved, by the parity argument shown on the model’s counter.',
      ),
      bi(
        'Первые экземпляры головоломки продавались в Бостоне в декабре 1879 года, а к январю 1880-го её выпускали фабрики игрушек по всей стране. Расстановку с переставленными 14 и 15 предлагали как задачу с призом: в январе 1880 года дантист Чарльз Певи обещал в газете за её решение вставные зубы, а затем сто долларов наличными. Но ещё в декабре 1879 года У. Джонсон и У. Стори напечатали в American Journal of Mathematics две заметки, где доказали, что половину расстановок, и эту среди них, собрать нельзя, так что выиграть приз было невозможно. Доказательство держится на чётности, которую вы видели на счётчике модели.\n\nДолгое время автором головоломки считали знаменитого составителя задач Сэма Лойда. Историки головоломок Джерри Слокум и Дик Сонневельд проследили её происхождение до Нойеса Чепмена и показали, что Лойд начал приписывать её себе только в 1891 году, больше чем через десять лет после того, как увлечение прошло.',
        'The first copies of the puzzle were sold in Boston in December 1879, and by January 1880 toy makers across the country were producing it. The position with 14 and 15 swapped was offered as a prize problem: in January 1880 the dentist Charles Pevey promised in a newspaper a set of false teeth for solving it, and later a hundred dollars in cash. Yet already in December 1879 W. W. Johnson and W. E. Story had published two notes in the American Journal of Mathematics proving that half of the positions, this one among them, cannot be solved, so the prize could not be won. The proof rests on the parity you saw on the model’s counter.\n\nFor a long time the puzzle was credited to the famous puzzle maker Sam Loyd. The puzzle historians Jerry Slocum and Dic Sonneveld traced its origin to Noyes Chapman and showed that Loyd began to claim it only in 1891, more than ten years after the craze had passed.',
      ),
    ),
    check('table', [
      mcq(
        'csmath.automata-invariants.table',
        bi('Процесс начинается с пары (a, b) = (6, 15) и за шаг заменяет её на (a + 3, b − 3) или на (a − 6, b + 9). Наблюдались состояния (6, 15), (9, 12), (3, 21), (6, 18). Какое свойство служит инвариантом этого процесса?', 'A process starts with the pair (a, b) = (6, 15) and in one step replaces it by (a + 3, b − 3) or by (a − 6, b + 9). The states (6, 15), (9, 12), (3, 21), (6, 18) were observed. Which property is an invariant of this process?'),
        options(
          [bi('a и b делятся на 3', 'a and b are divisible by 3'), bi('Верно: в начале 6 и 15 делятся на 3, а оба перехода прибавляют к a и b числа, кратные 3, поэтому делимость сохраняется на каждом шаге.', 'Right: 6 and 15 are divisible by 3 at the start, and both transitions add multiples of 3 to a and b, so the divisibility is kept at every step.')],
          [bi('a + b = 21', 'a + b = 21'), bi('Второй переход увеличивает сумму на 3, поэтому в состоянии (3, 21) сумма уже равна 24.', 'The second transition changes the sum by +3: in (3, 21) the sum is already 24.')],
          [bi('b > a', 'b > a'), bi('Неравенство верно в состоянии (9, 12), но два перехода первого вида из (6, 15) дают (12, 9).', 'It holds in (9, 12), but two first-kind transitions from (6, 15) give (12, 9).')],
        ),
        { concepts: ['csmath.invariant'] },
      ),
      math('csmath.automata-invariants.reach', bi('Робот ходит конём по бесконечной доске: (x, y) → (x ± 1, y ± 2) или (x ± 2, y ± 1). Чему равна чётность x + y после 7 ходов из (0, 0)? Ответьте 0, если сумма чётна, и 1, если нечётна.', 'A robot moves like a chess knight on an infinite board: (x, y) → (x ± 1, y ± 2) or (x ± 2, y ± 1). What is the parity of x + y after 7 moves from (0, 0)? Answer 0 if the sum is even and 1 if it is odd.'), { type: 'number', value: '1', exact: true, mistakes: [{ id: 'even', answer: '0', why: bi('Ход конём меняет сумму на ±1 или ±3, то есть на нечётное число, поэтому чётность меняется каждым ходом; после 7 ходов сумма нечётна.', 'A knight move changes the sum by ±1 or ±3, an odd number, so the parity flips with every move; after 7 moves the sum is odd.') }] }, { concepts: ['csmath.invariant'] }),
    ]),
    quiz('exit', [
      mcq(
        'csmath.automata-invariants.exit',
        bi('Что нужно проверить, чтобы свойство было инвариантом автомата?', 'What must be checked for a property to be an invariant of a state machine?'),
        options(
          [bi('Верно в начале и сохраняется переходами', 'Holds at the start, kept by every move'), bi('Что оно верно в начальном состоянии и сохраняется каждым переходом.', 'That it holds in the start state and is kept by every transition.')],
          [bi('Что оно верно в нескольких наблюдаемых состояниях', 'That it holds in a few observed states'), bi('Среди наблюдений может не оказаться перехода, который нарушает это свойство.', 'Observations may miss a transition that breaks it.')],
          [bi('Что оно верно в конечном состоянии', 'That it holds in the final state'), bi('У автомата может не быть конечного состояния, а инвариант говорит обо всех достижимых состояниях.', 'A machine may have no final state, and an invariant speaks about every reachable one.')],
        ),
        { concepts: ['csmath.invariant'], explain: bi('Следующий урок применяет тот же принцип к циклу в программе: свойство, которое сохраняет каждая итерация, даёт правильный ответ, а величина, которая уменьшается с каждой итерацией, даёт остановку.', 'The next lesson applies the same principle to a loop in a program: a property every iteration keeps gives a correct answer, and a quantity that shrinks with every iteration makes the loop stop.') },
      ),
    ]),
  ],
};

export const CORRECTNESS: Lesson = {
  id: 'csmath.program-correctness',
  block: 'csmath',
  title: bi('Корректность программы: инвариант цикла и завершение', 'Program correctness: the loop invariant and termination'),
  summary: bi(
    'Вы выполняете двоичный поиск по шагам, проверяете на каждом шаге утверждение о переменных и следите за величиной, которая уменьшается. По этим двум вещам вы доказываете, что функция отвечает верно и останавливается, и находите строку, из-за которой она зацикливается.',
    'You run binary search step by step, check a statement about its variables at every step and watch a quantity that decreases. From these two things you prove that the function answers correctly and stops, and find the line that makes it loop forever.',
  ),
  introduces: ['csmath.loop-invariant', 'csmath.termination-variant'],
  uses: ['csmath.invariant', 'csmath.state-machine', 'csmath.induction', 'csmath.python-calc', 'csmath.well-ordering'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.pythonTutorial, M4.bloch),
  sections: [
    text(
      'hook',
      'Вернёмся к рабочей задаче модуля. Двоичный поиск ищет число x в отсортированном массиве a. Он держит отрезок [lo, hi), где lo входит, а hi нет, смотрит на средний элемент a[mid] и выбрасывает ту половину, где x быть не может. Код занимает семь строк, и в нём легко ошибиться на единицу. Программу с циклом тоже можно считать автоматом: её состояние задают значения lo и hi, а переходом служит одна итерация. Значит, к ней применим принцип инварианта.\n\nНиже показана модель, в которой слева выведен код, а справа массив. Выполняйте программу по шагам. Модель на каждом шаге проверяет выбранное вами утверждение и рисует столбиком величину hi − lo. Начните с утверждения «x, если он есть в массиве, лежит в a[lo:hi]», потом попробуйте другие, а затем включите поломку.',
      'Back to the working problem of the module. Binary search looks for a number x in a sorted array a. It keeps a range [lo, hi), where lo is included and hi is not, looks at the middle element a[mid] and throws away the half where x cannot be. The code takes seven lines, and it is easy to be off by one in it. A program with a loop is a state machine too: a state is the values of lo and hi, and a transition is one iteration. So the invariant principle applies to it.\n\nBelow is the model: the code on the left and the array on the right. Run the program step by step. At every step the model checks the statement you chose and draws the quantity hi − lo as a bar. Start with the statement “x, if it is in the array, lies in a[lo:hi]”, then try the others, and then turn on the break.',
      'hook',
    ),
    model(
      'trace',
      'csmath.m04.loop-trace',
      bi(
        'Ручка «Искомое число x» выбирает, что искать: числа 13, 2 и 37 есть в массиве, а чисел 36 и 4 в нём нет. Ручка «Утверждение, которое проверяет модель» предлагает три кандидата в инварианты. Кнопки шагов выполняют одну итерацию. Режим поломки заменяет lo = mid + 1 на lo = mid; перед этим модель спросит, что сделает цикл.',
        'The knob The number x to find chooses what to look for: 13, 2 and 37 are in the array, and 36 and 4 are not. The knob The statement the model checks offers three invariant candidates. The step buttons run one iteration. The break replaces lo = mid + 1 with lo = mid; before that the model asks what the loop will do.',
      ),
    ),
    text(
      'invariant',
      '[[csmath.loop-invariant|Инвариант цикла]] — утверждение о переменных, которое верно перед циклом и после каждой итерации. Полезный инвариант к тому же вместе с условием выхода даёт ответ. Для двоичного поиска таким инвариантом служит утверждение I: «x, если он есть в a, лежит в a[lo:hi]». Перед циклом срез a[lo:hi] совпадает со всем массивом, и I верно. Итерация выбрасывает половину, где все элементы меньше x или все больше x, поэтому I сохраняется. Когда цикл заканчивается, lo = hi и отрезок пуст, поэтому по I числа x в массиве нет, и ответ −1 верен. Утверждение «0 ≤ lo ≤ hi ≤ len(a)» тоже сохраняется, но про ответ ничего не говорит, а «a[lo] = x» нарушается сразу.\n\nИнвариант отвечает за правильный ответ, но не за остановку. Для остановки нужна [[csmath.termination-variant|убывающая величина]]: целое выражение, которое не бывает отрицательным и уменьшается на каждой итерации. Убывать бесконечно целое неотрицательное число не может — это принцип наименьшего элемента из модуля 2, — поэтому цикл заканчивается. Для двоичного поиска такой величиной служит hi − lo.',
      'A [[csmath.loop-invariant|loop invariant]] is a statement about the variables that holds before the loop and after every iteration. A useful invariant, moreover, gives the answer together with the exit condition. For binary search it is I: “x, if it is in a, lies in a[lo:hi]”. Before the loop a[lo:hi] is the whole array, and I holds. An iteration throws away a half where all elements are less than x or all are greater, so I is kept. When the loop ends, lo = hi, the range is empty, and by I x is not in the array: the answer −1 is correct. The statement “0 ≤ lo ≤ hi ≤ len(a)” is kept too, but says nothing about the answer, and “a[lo] = x” fails at once.\n\nThe invariant is responsible for a correct answer, but not for stopping. Stopping needs a [[csmath.termination-variant|termination measure]]: a whole-number expression that is never negative and decreases on every iteration. A non-negative whole number cannot decrease forever (this is the well-ordering principle of module 2), so the loop ends. For binary search such a measure is hi − lo.',
    ),
    check('why-step', [
      mcq(
        'csmath.program-correctness.why-plus-one',
        bi('Почему после сравнения a[mid] < x можно ставить lo = mid + 1, а не lo = mid?', 'Why can lo be set to mid + 1, not mid, after the comparison a[mid] < x?'),
        options(
          [bi('Ни a[mid], ни элементы левее не равны x', 'Nothing left of mid can be x'), bi('a[mid] меньше x, а массив отсортирован, поэтому ни a[mid], ни элементы левее не равны x: инвариант сохраняется, а отрезок сужается.', 'a[mid] is less than x and the array is sorted, so neither a[mid] nor anything to its left equals x: the invariant is kept and the range shrinks.')],
          [bi('Чтобы цикл работал быстрее', 'To make the loop faster'), bi('Дело не в скорости: при lo = mid отрезок из одного элемента не сужается, и цикл не заканчивается.', 'It is not about speed: with lo = mid a range of one element does not shrink, and the loop does not end.')],
          [bi('Так требует условие lo < hi', 'The condition lo < hi requires it'), bi('Условие цикла не говорит, как менять lo. Это правило выводится из сравнения и из того, что массив отсортирован.', 'The loop condition does not say how to change lo; that follows from the comparison and the order.')],
        ),
        { concepts: ['csmath.loop-invariant', 'csmath.termination-variant'] },
      ),
    ]),
    proof(
      'prove-search',
      SEARCH.blocks,
      bi('Двоичный поиск возвращает −1 только при отсутствии x', 'Binary search returns −1 only when x is absent'),
      bi('Соберите доказательство по инварианту цикла. Один блок лишний.', 'Assemble the proof by the loop invariant. One block is extra.'),
    ),
    check('tasks', [
      math(
        'csmath.program-correctness.inv-sum',
        bi('Дан цикл `i, s = 0, 0; while i < n: i += 1; s += 2*i - 1`. Запишите инвариант: чему равно s через i перед каждой проверкой условия?', 'The loop: `i, s = 0, 0; while i < n: i += 1; s += 2*i - 1`. Write the invariant: what is s in terms of i before each check of the condition?'),
        { type: 'expr', value: 'i^2', vars: { i: { min: 0, max: 20, int: true } }, mistakes: [{ id: 'linear', answer: '2*i - 1', why: bi('Выражение 2i − 1 даёт только последнее слагаемое, а s равно сумме всех слагаемых: 1 + 3 + … + (2i − 1) = i².', '2i − 1 is the last term, while s is the sum of all of them: 1 + 3 + … + (2i − 1) = i².') }] },
        { concepts: ['csmath.loop-invariant'] },
      ),
      math(
        'csmath.program-correctness.variant',
        bi('Для того же цикла запишите убывающую величину через n и i.', 'For the same loop write a termination measure in terms of n and i.'),
        { type: 'expr', value: 'n - i', vars: { n: { min: 0, max: 20, int: true }, i: { min: 0, max: 20, int: true } }, mistakes: [{ id: 'i', answer: 'i', why: bi('Переменная i растёт, а нужна величина, которая убывает: n − i уменьшается на 1 за итерацию и не бывает отрицательной, пока i ≤ n.', 'i grows, while we need a quantity that decreases: n − i goes down by 1 per iteration and is never negative while i ≤ n.') }] },
        { concepts: ['csmath.termination-variant'] },
      ),
    ]),
    text(
      'py-intro',
      'Утверждение `assert` в Python превращает инвариант в проверку, которая выполняется на каждой итерации: если условие ложно, программа останавливается с ошибкой AssertionError. Напишите в редакторе ниже функцию `sum_to(n)`, которая циклом считает 1 + 2 + … + n и в начале каждой итерации проверяет инвариант `total == i * (i + 1) // 2`.',
      'The `assert` statement in Python turns an invariant into a check that runs on every iteration: if the condition is false, the program stops with an AssertionError. In the editor below write a function `sum_to(n)` that computes 1 + 2 + … + n with a loop and at the start of every iteration checks the invariant `total == i * (i + 1) // 2`.',
    ),
    code('sum-assert', PY_SUM_ASSERT),
    ...more(
      text(
        'bloch',
        'Ошибка на единицу в двоичном поиске — не учебная выдумка. В 2006 году Джошуа Блох написал в блоге Google Research, что двоичный поиск, который он сам написал для `java.util.Arrays`, около девяти лет содержал ошибку в строке `mid = (low + high) / 2`: при массивах примерно из миллиарда элементов сумма переполняла тип int. В той же заметке он приводит слова Джона Бентли о том, что первый двоичный поиск, верный при любом n, был опубликован лишь в 1962 году. В Python целые числа не переполняются, поэтому эта ошибка здесь невозможна, а ошибки с lo и hi возможны в любом языке.',
        'An off-by-one error in binary search is not a textbook invention. In 2006 Joshua Bloch wrote on the Google Research blog that the binary search he himself had written for `java.util.Arrays` had contained a bug for about nine years in the line `mid = (low + high) / 2`: for arrays of about a billion elements the sum overflowed the int type. In the same post he quotes Jon Bentley saying that the first binary search correct for every n was not published until 1962. Python integers do not overflow, so this bug cannot happen here, while bugs with lo and hi can happen in any language.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.program-correctness.exit',
        bi('Цикл сохраняет верный инвариант, но не останавливается. Чего не хватает в доказательстве?', 'A loop keeps a valid invariant but does not stop. What is missing from the proof?'),
        options(
          [bi('Убывающей величины', 'A termination measure'), bi('Убывающей величины: целого неотрицательного выражения, которое уменьшается на каждой итерации.', 'A termination measure: a non-negative whole-number expression that decreases on every iteration.')],
          [bi('Ещё одного инварианта', 'One more loop invariant'), bi('Инварианты говорят, что верно, пока цикл работает, но не гарантируют, что цикл закончится.', 'Invariants say what holds while the loop runs, but not that it ends.')],
          [bi('Базы индукции', 'The base of the induction'), bi('База для инварианта цикла состоит в проверке перед циклом, и остановки она не гарантирует.', 'The base of an invariant is the check before the loop; it does not give termination.')],
        ),
        { concepts: ['csmath.loop-invariant', 'csmath.termination-variant'], explain: bi('Дальше вас ждёт мастерская доказательств: в ней восемь доказательств по индукции, от сборки из блоков до шагов с обоснованиями.', 'Next comes the proof workshop: eight proofs by induction, from blocks to steps with justifications.') },
      ),
    ]),
  ],
};
