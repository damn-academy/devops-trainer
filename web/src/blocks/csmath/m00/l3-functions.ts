// Lessons 0.3а «Функция как машина и её график» (csmath.function-machine)
// and 0.3б «Прямые и параболы» (csmath.lines-parabolas). Both use the
// function machine: the first with its three basic rules and the funnel in
// which a ball gets stuck (the domain), the second with the knobs of
// kx + b and ax² + bx + c and the whole trace on.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { math, mcq, model, only, options, quiz, task, text } from '../shared';
import { check } from './kit';

const MACHINE_HOW = bi(
  'Ручка «Правило на ящике» выбирает, что ящик делает с числом, а ручка «Число на шарике» выбирает, какой шарик бросить. Кнопка «Бросить шарик» отправляет его в воронку, кнопка «Бросить все шарики по очереди» бросает все шарики набора один за другим, а кнопка «Очистить график» стирает точки, чтобы начать заново. Подпись над схемой после каждого шага говорит, что произошло и почему. Щёлкните воронку, ящик, лоток или график, чтобы прочитать карточку о нём.',
  'The knob The rule on the box chooses what the box does to a number, and the knob The number on the ball chooses which ball to drop. The button Drop the ball sends it into the funnel, Drop all the balls one by one runs the whole set, and Clear the graph starts over. After every step the caption above the drawing says what happened and why. Click the funnel, the box, the tray or the graph to read its card.',
);

export const FUNCTION_MACHINE: Lesson = {
  id: 'csmath.function-machine',
  block: 'csmath',
  title: bi('Функция как машина и её график', 'The function as a machine and its graph'),
  summary: bi(
    'Функция — правило, которое каждому допустимому входу даёт один выход. На модели вы бросаете числа в ящик с правилом, видите, как пары «вход и выход» складываются в график, и находите входы, на которых правило не имеет смысла.',
    'A function is a rule that gives one output for every allowed input. On the model you drop numbers into a box with a rule, watch the input and output pairs build up a graph, and find the inputs on which the rule makes no sense.',
  ),
  introduces: ['csmath.function', 'csmath.graph-of-function', 'csmath.domain'],
  uses: ['csmath.number-sets', 'csmath.power', 'csmath.root'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Такси в городе Лете берёт 50 монет за посадку и 12 монет за каждый километр. Сколько стоит поездка на 7\u00a0км? 50 + 12·7 = 134 монеты. Поездка на 10\u00a0км стоит 170 монет. Каждый раз вы делаете с расстоянием одно и то же: умножаете на 12 и прибавляете 50. Правило, которое по входу (здесь расстоянию) однозначно даёт выход (цену), и есть главное понятие урока.\n\nНиже показана модель: ящик с воронкой сверху и лотком снизу, а рядом с ним маленький график. На ящике сейчас правило «умножить на 2 и прибавить 1». Бросьте несколько шариков с разными числами и посмотрите, где на графике появляются точки. Потом переключите правило на квадратный корень и бросьте шарик −4.',
      'A taxi in the city of Lethe charges 50 coins for getting in and 12 coins per kilometre. How much is a 7\u00a0km ride? 50 + 12·7 = 134 coins. A 10\u00a0km ride costs 170. Each time you do the same thing to the distance: multiply by 12 and add 50. A rule that takes an input (here the distance) and gives exactly one output (the price) is the main idea of this lesson.\n\nBelow is a model: a box with a funnel on top and a tray below, with a small graph beside it. The box now has the rule “multiply by 2 and add 1”. Drop a few balls with different numbers and see where the points appear on the graph. Then switch the rule to the square root and drop the ball −4.',
      'hook',
    ),
    model('machine', 'csmath.m00.machine', MACHINE_HOW),
    text(
      'function',
      'Ящик в модели — это [[csmath.function|функция]]: правило, которое каждому допустимому входу сопоставляет ровно один выход. Вход обычно называют x, а выход функции f на входе x записывают f(x) и читают «эф от икс». Для такси f(x) = 12x + 50, и f(7) = 134. Важно слово «один»: бросьте тот же шарик дважды, и ящик выдаст то же число. Правило «выдать число, квадрат которого равен x» функцию не задаёт, потому что для x = 9 подходят и 3, и −3; функцию задаёт правило «выдать такое число, причём неотрицательное», то есть квадратный корень.\n\nКаждый шарик оставил на графике точку (x; f(x)): первая координата — вход, вторая — выход. Все такие точки вместе называются [[csmath.graph-of-function|графиком функции]]. Переключатель «Показать весь след» рисует их все сразу: для правила 2x + 1 это прямая линия.',
      'The box in the model is a [[csmath.function|function]]: a rule that assigns exactly one output to every allowed input. The input is usually called x, and the output of a function f at the input x is written f(x) and read “f of x”. For the taxi f(x) = 12x + 50, and f(7) = 134. The word “one” matters: drop the same ball twice and the box gives the same number. The rule “give a number whose square is x” is not a function, because for x = 9 both 3 and −3 fit; it becomes a function as “give the non-negative such number”, that is, the square root.\n\nEach ball left a point (x; f(x)) on the graph: the first coordinate is the input, the second the output. All such points together are called the [[csmath.graph-of-function|graph of the function]]. The switch Show the whole trace draws all of them at once: for the rule 2x + 1 it is a straight line.',
    ),
    task({
      id: 'taxi',
      title: bi('Значение функции', 'A value of the function'),
      prompt: bi('Функция задана правилом $f(x) = 3x^2 - 2x$. Найдите $f(-2)$.', 'The function is given by $f(x) = 3x^2 - 2x$. Find $f(-2)$.'),
      spec: {
        type: 'number',
        value: '16',
        exact: true,
        mistakes: [
          { id: 'sign', answer: '8', why: bi('−2x при x = −2 равно +4, а не −4: 3·4 + 4 = 16.', '−2x at x = −2 is +4, not −4: 3·4 + 4 = 16.') },
          { id: 'square-neg', answer: '-8', why: bi('(−2)² = 4, а не −4: квадрат отрицательного числа положителен.', '(−2)² = 4, not −4: the square of a negative number is positive.') },
        ],
        hints: [bi('Подставьте −2 вместо каждого x и следите за знаками.', 'Put −2 in place of every x and watch the signs.')],
      },
    }),
    text(
      'domain',
      'Шарик −4 застрял в воронке: квадратный корень из −4 среди вещественных чисел не существует, и над числом −4 на графике пусто. Множество входов, на которых правило функции имеет смысл, называется её [[csmath.domain|областью определения]]. У квадратного корня область определения состоит из всех x ≥ 0, у правила 1/x в неё входят все числа, кроме нуля, потому что на ноль делить нельзя, а у правила 12x + 50 она включает все вещественные числа.\n\nРазберём пример: найдём область определения $g(x) = \\sqrt{x - 3}$. Корень требует, чтобы под ним стояло неотрицательное число: x − 3 ≥ 0. Прибавим 3 к обеим частям и получим x ≥ 3. Такое множество записывают промежутком [3, +∞): квадратная скобка означает, что число 3 входит в множество, а круглая скобка означает, что бесконечность не число и в множество не входит.',
      'The ball −4 got stuck in the funnel: the square root of −4 does not exist among the real numbers, and above −4 the graph is empty. The set of inputs on which a function’s rule makes sense is called its [[csmath.domain|domain]]. For the square root it is all x ≥ 0, for the rule 1/x all numbers except zero, because you cannot divide by zero, and for 12x + 50 all real numbers.\n\nHere is a worked example: find the domain of $g(x) = \\sqrt{x - 3}$. The root needs a non-negative number under it: x − 3 ≥ 0. Add 3 to both sides to get x ≥ 3. Such a set is written as the interval [3, +∞): the square bracket means 3 is included, the round one that infinity is not a number and is not included.',
    ),
    check('why-domain', [
      mcq(
        'csmath.function-machine.why-bracket',
        bi('В разобранном примере ответ записан как [3, +∞) с квадратной скобкой у тройки. Почему тройка входит в область определения?', 'In the worked example the answer is written as [3, +∞) with a square bracket at 3. Why is 3 in the domain?'),
        options(
          [bi('√0 = 0 существует', '√0 = 0 exists'), bi('При x = 3 под корнем стоит 0, а $\\sqrt{0} = 0$ существует.', 'At x = 3 the number under the root is 0, and $\\sqrt{0} = 0$ exists.')],
          [bi('Потому что 3 — целое число', 'Because 3 is an integer'), bi('Целое оно или нет, неважно: решает только, можно ли извлечь корень из x − 3.', 'Whether it is an integer does not matter: all that decides is whether the root of x − 3 can be taken.')],
          [bi('Границы промежутка всегда входят', 'The ends of an interval are always included'), bi('Границы входят не всегда: у функции 1/(x − 3) число 3 в область определения не входит, потому что при нём пришлось бы делить на ноль.', 'Not always: for 1/(x − 3) the 3 is exactly what is left out, because there one would divide by zero.')],
        ),
        { concepts: ['csmath.domain'] },
      ),
    ]),
    task({
      id: 'domain-root',
      title: bi('Область определения корня', 'The domain of a root'),
      prompt: bi('Найдите область определения функции $h(x) = \\sqrt{10 - 2x}$. Запишите её промежутком, например (-inf, 4].', 'Find the domain of $h(x) = \\sqrt{10 - 2x}$. Write it as an interval, for example (-inf, 4].'),
      spec: {
        type: 'interval',
        value: '(-inf, 5]',
        mistakes: [
          { id: 'flip', answer: '[5, inf)', why: bi('Из 10 − 2x ≥ 0 следует 2x ≤ 10, то есть x ≤ 5: подходят числа левее пятёрки.', 'From 10 − 2x ≥ 0 it follows that 2x ≤ 10, that is x ≤ 5: the numbers to the left of five fit.') },
          { id: 'open', answer: '(-inf, 5)', why: bi('При x = 5 под корнем стоит 0, а корень из нуля существует, поэтому скобка у пятёрки квадратная.', 'At x = 5 the number under the root is 0, and the root of zero exists, so the bracket at 5 is square.') },
        ],
        hints: [bi('Запишите условие «под корнем не меньше нуля» и решите неравенство.', 'Write the condition “under the root is at least zero” and solve the inequality.')],
      },
    }),
    task({
      id: 'domain-fraction',
      title: bi('Область определения дроби', 'The domain of a fraction'),
      prompt: bi('Найдите область определения функции $q(x) = \\dfrac{1}{x - 2}$. Запишите её как объединение промежутков, например (-inf, 1) U (1, inf).', 'Find the domain of $q(x) = \\dfrac{1}{x - 2}$. Write it as two intervals joined by U, for example (-inf, 1) U (1, inf).'),
      spec: {
        type: 'interval',
        value: '(-inf, 2) U (2, inf)',
        mistakes: [{ id: 'all', answer: '(-inf, inf)', why: bi('При x = 2 знаменатель равен нулю, а на ноль делить нельзя, поэтому 2 надо исключить.', 'At x = 2 the denominator is zero, and you cannot divide by zero, so 2 must be left out.') }],
      },
    }),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Строгое определение функции как множества пар, в котором у каждого входа ровно одна пара, даст модуль 3. Здесь достаточно образа машины: вход, правило, один выход и область, где правило имеет смысл.',
        'The rigorous definition of a function as a set of pairs with exactly one pair for each input comes in module 3. Here the picture of a machine is enough: an input, a rule, one output and the region where the rule makes sense.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.function-machine.exit-point',
        bi('Функция f дала на входе 4 выход 11. Какая точка лежит на её графике?', 'The function f gave the output 11 on the input 4. Which point lies on its graph?'),
        options('(4; 11)', ['(11; 4)', bi('Первая координата — вход, вторая — выход, а здесь они переставлены.', 'The first coordinate is the input and the second the output; here they are swapped.')], ['(4; 4)', bi('Вторая координата — выход функции, то есть 11.', 'The second coordinate is the output of the function, that is 11.')]),
        { concepts: ['csmath.graph-of-function'] },
      ),
      mcq(
        'csmath.function-machine.exit-next',
        bi('В следующем уроке на ящик ставят правило «умножить на k и прибавить b». Как, по-вашему, лягут точки графика при k = 2 и b = 1?', 'In the next lesson the box gets the rule “multiply by k and add b”. How do you think the points of the graph lie for k = 2 and b = 1?'),
        options(bi('На прямую линию', 'On a straight line'), [bi('На окружность', 'On a circle'), bi('Когда x увеличивается на 1, выход каждый раз растёт на одно и то же число 2, поэтому точки идут ровной лесенкой по прямой.', 'Each step of x by 1 adds the same number 2 to the output, so the points go in an even staircase along a line.')], [bi('Вразброс, без закономерности', 'Scattered, with no pattern'), bi('Правило одно для всех шариков, поэтому точки не могут лечь вразброс.', 'The rule is the same for every ball, so the points cannot be scattered.')]),
      ),
    ]),
  ],
};

export const LINES_PARABOLAS: Lesson = {
  id: 'csmath.lines-parabolas',
  block: 'csmath',
  title: bi('Прямые и параболы', 'Lines and parabolas'),
  summary: bi(
    'Урок разбирает две функции, которые чаще всего встречаются в информатике: линейную kx + b, у которой график — прямая, и квадратичную ax² + bx + c, у которой график — парабола. На модели вы меняете коэффициенты и смотрите, как двигается график.',
    'The lesson covers the two functions met most often in computer science: the linear kx + b, whose graph is a line, and the quadratic ax² + bx + c, whose graph is a parabola. On the model you change the coefficients and watch the graph move.',
  ),
  introduces: ['csmath.linear-function', 'csmath.quadratic'],
  uses: ['csmath.function', 'csmath.graph-of-function', 'csmath.domain', 'csmath.power', 'csmath.root'],
  tier: 'core',
  minutes: 25,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Тариф такси из прошлого урока, f(x) = 12x + 50, оставил на графике прямую. Это не случайность: каждый следующий километр добавляет к цене одни и те же 12 монет, поэтому точки идут ровной лесенкой. Ниже та же машина, но с двумя наборами ручек. Для правила «умножить на k и прибавить b» подвигайте k и посмотрите, как меняется наклон следа, затем подвигайте b. Потом выберите правило a·x² + b·x + c и поменяйте знак a.',
      'The taxi fare from the previous lesson, f(x) = 12x + 50, left a straight line on the graph. This is no accident: each next kilometre adds the same 12 coins to the price, so the points go in an even staircase. Below is the same machine, but with two sets of knobs. For the rule “multiply by k and add b” move k and watch how the tilt of the trace changes, then move b. Then choose the rule a·x² + b·x + c and change the sign of a.',
      'hook',
    ),
    model('machine', 'csmath.m00.machine', MACHINE_HOW, undefined, { params: { trace: true, dropped: '-3,-2,-1,0,1,2,3' } }),
    text(
      'line',
      'Функция f(x) = kx + b называется [[csmath.linear-function|линейной]], и её график — прямая. Число k называется угловым коэффициентом: оно показывает, на сколько вырастает выход, когда вход растёт на 1. При k > 0 прямая идёт вверх, при k < 0 вниз, при k = 0 она горизонтальна. Число b равно значению функции при x = 0, то есть показывает точку, где прямая пересекает вертикальную ось.\n\nРазберём пример: найдём угловой коэффициент прямой через точки (1; 3) и (4; 12). Вход вырос на 4 − 1 = 3, выход на 12 − 3 = 9, значит, на каждую единицу входа выход растёт на 9/3 = 3, и k = 3. Подставив точку (1; 3) в 3 = 3·1 + b, получаем b = 0.',
      'The function f(x) = kx + b is called [[csmath.linear-function|linear]], and its graph is a line. The number k is the slope: how much the output grows when the input grows by 1. For k > 0 the line goes up, for k < 0 down, for k = 0 it is horizontal. The number b is the value at x = 0, the point where the line crosses the vertical axis.\n\nHere is a worked example: find the slope of the line through (1; 3) and (4; 12). The input grew by 4 − 1 = 3 and the output by 12 − 3 = 9, so for each unit of input the output grows by 9/3 = 3, and k = 3. Putting the point (1; 3) into 3 = 3·1 + b gives b = 0.',
    ),
    task({
      id: 'slope',
      title: bi('Угловой коэффициент', 'The slope'),
      prompt: bi('Прямая проходит через точки (2; 7) и (6; −1). Найдите её угловой коэффициент k.', 'A line passes through (2; 7) and (6; −1). Find its slope k.'),
      spec: {
        type: 'number',
        value: '-2',
        exact: true,
        mistakes: [
          { id: 'flip', answer: '-1/2', why: bi('Угловой коэффициент — изменение выхода, делённое на изменение входа: −8/4, а не 4/(−8).', 'The slope is the change of the output divided by the change of the input: −8/4, not 4/(−8).') },
          { id: 'sign', answer: '2', why: bi('Выход уменьшился с 7 до −1, поэтому коэффициент отрицательный.', 'The output fell from 7 to −1, so the slope is negative.') },
        ],
      },
    }),
    text(
      'parabola',
      'Функция f(x) = ax² + bx + c при a ≠ 0 называется [[csmath.quadratic|квадратичной]], а её график — парабола. При a > 0 ветви параболы направлены вверх, при a < 0 вниз. У параболы есть вершина: при a > 0 это самая низкая точка, и она находится при x = −b/(2a). Через вершину проходит вертикальная ось симметрии: точки на одинаковом расстоянии слева и справа от неё лежат на одной высоте.\n\nТочки, где парабола пересекает горизонтальную ось, — решения квадратного уравнения ax² + bx + c = 0. Их находят через дискриминант D = b² − 4ac: при D > 0 решений два, $x = \\dfrac{-b \\pm \\sqrt{D}}{2a}$, при D = 0 решение одно, а при D < 0 их среди вещественных чисел нет, и парабола до оси не дотягивается. Например, для x² − 5x + 6 получаем D = 25 − 24 = 1 и x = (5 ± 1)/2, то есть 2 и 3.',
      'The function f(x) = ax² + bx + c with a ≠ 0 is called [[csmath.quadratic|quadratic]], and its graph is a parabola. For a > 0 the branches point up, for a < 0 down. A parabola has a vertex: for a > 0 it is the lowest point, and it stands at x = −b/(2a). A vertical axis of symmetry passes through the vertex: points at the same distance to its left and right lie at the same height.\n\nThe points where the parabola crosses the horizontal axis are the solutions of the quadratic equation ax² + bx + c = 0. They are found through the discriminant D = b² − 4ac: for D > 0 there are two solutions, $x = \\dfrac{-b \\pm \\sqrt{D}}{2a}$, for D = 0 one, and for D < 0 there are none among the real numbers, and the parabola does not reach the axis. For example, for x² − 5x + 6 we get D = 25 − 24 = 1 and x = (5 ± 1)/2, that is 2 and 3.',
    ),
    check('why-vertex', [
      mcq(
        'csmath.lines-parabolas.why-vertex',
        bi('У параболы y = x² − 6x + 5 решения уравнения y = 0 равны 1 и 5. Почему вершина стоит при x = 3?', 'For the parabola y = x² − 6x + 5 the solutions of y = 0 are 1 and 5. Why is the vertex at x = 3?'),
        options(
          [bi('3 — середина между 1 и 5', '3 is halfway between 1 and 5'), bi('Ось симметрии проходит посередине между точками одной высоты, а 3 — середина между 1 и 5.', 'The axis of symmetry passes halfway between points of equal height, and 3 is halfway between 1 and 5.')],
          [bi('Потому что 3 — это b', 'Because 3 is b'), bi('Здесь b = −6, а вершина стоит при x = −b/(2a) = 6/2 = 3.', 'Here b = −6, and the vertex is at x = −b/(2a) = 6/2 = 3.')],
          [bi('Потому что при x = 3 значение y положительно', 'Because y is positive at x = 3'), bi('При x = 3 значение y = 9 − 18 + 5 = −4, оно отрицательно: это самая низкая точка.', 'At x = 3 the value is y = 9 − 18 + 5 = −4, which is negative: it is the lowest point.')],
        ),
        { concepts: ['csmath.quadratic'] },
      ),
    ]),
    task({
      id: 'vertex',
      title: bi('Вершина параболы', 'The vertex of a parabola'),
      prompt: bi('Найдите вершину параболы $y = x^2 - 8x + 12$. Ответ запишите как пару (x, y).', 'Find the vertex of the parabola $y = x^2 - 8x + 12$. Write the answer as a pair (x, y).'),
      spec: {
        type: 'tuple',
        value: ['4', '-4'],
        mistakes: [
          { id: 'sign-x', answer: '(-4, 60)', why: bi('Вершина стоит при x = −b/(2a) = −(−8)/2 = 4, а не −4.', 'The vertex is at x = −b/(2a) = −(−8)/2 = 4, not −4.') },
          { id: 'c', answer: '(4, 12)', why: bi('Число 12 — значение функции при x = 0, а в вершине x = 4, и y = 16 − 32 + 12 = −4.', '12 is the value at x = 0; at the vertex x = 4 and y = 16 − 32 + 12 = −4.') },
        ],
      },
    }),
    task({
      id: 'roots',
      title: bi('Решения квадратного уравнения', 'Solutions of a quadratic equation'),
      prompt: bi('Решите уравнение $x^2 - x - 12 = 0$. Ответ запишите множеством, например {1, 2}.', 'Solve $x^2 - x - 12 = 0$. Write the answer as a set, for example {1, 2}.'),
      spec: {
        type: 'set',
        value: ['4', '-3'],
        mistakes: [{ id: 'signs', answer: '{-4, 3}', why: bi('Проверьте подстановкой: (−4)² − (−4) − 12 = 8, а не 0. Решения 4 и −3.', 'Check by substituting: (−4)² − (−4) − 12 = 8, not 0. The solutions are 4 and −3.') }],
        hints: [bi('D = b² − 4ac = 1 + 48.', 'D = b² − 4ac = 1 + 48.')],
      },
    }),
    quiz('exit', [
      math(
        'csmath.lines-parabolas.exit-line',
        bi('Такси берёт 30 монет за посадку и 15 монет за каждый километр. Запишите стоимость поездки как функцию расстояния x.', 'A taxi charges 30 coins for getting in and 15 coins per kilometre. Write the price of a ride as a function of the distance x.'),
        { type: 'expr', value: '15*x + 30', vars: { x: { min: 0, max: 50 } }, mistakes: [{ id: 'swap', answer: '30*x + 15', why: bi('За каждый километр добавляется 15, поэтому множитель при x равен 15.', 'Each kilometre adds 15, so the factor of x is 15.') }] },
        { concepts: ['csmath.linear-function'] },
      ),
      mcq(
        'csmath.lines-parabolas.exit-next',
        bi('Следующий урок сравнит прямую с полосой, которую каждый день удваивают. В начале у обеих по 1 клетке, а прямая прибавляет по одной клетке в день. Кто впереди на десятый день?', 'The next lesson compares a line with a strip that is doubled every day. On day zero both have 1 cell, and the line adds one cell a day. Who is ahead on day ten?'),
        options(bi('Удвоение: у него 1024 клетки, а у прямой 11', 'Doubling: it has 1024 cells and the line 11'), [bi('Прямая: она стартует быстрее', 'The line: it starts faster'), bi('В первые дни они почти равны, но к десятому дню удвоение даёт 2¹⁰ = 1024 клетки, а прямая только 11.', 'In the first days they are almost equal, but by day ten doubling gives 2¹⁰ = 1024 cells and the line only 11.')], [bi('Они наравне', 'They are level'), bi('Наравне они только в начале: 1 и 1, потом 2 и 2.', 'They are level only at the start: 1 and 1, then 2 and 2.')]),
      ),
    ]),
  ],
};
