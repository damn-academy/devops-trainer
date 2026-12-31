// Lesson origami.haga «Теоремы Хаги» (plan §7, module 13, lesson 2). The case:
// a box or a tessellation needs a side in thirds or fifths, and there is no
// ruler. The lesson proves the practical method of module 5 (Haga's first
// theorem) on the living model origami.haga-live, then gives the crease
// method 1/n → 1/(n + 1) and the tasks that divide a side into 2, 3, 4, 5,
// 6, 8 parts and 3/7.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, explainer, howto, mcq, more, opts, quiz, txt } from './shared';
import { HAGA_TASKS } from './tasks';

export const HAGA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.haga-third',
    bi('Правый нижний угол кладут на точку верхнего края, которая отстоит от правого верхнего угла на треть стороны. На каком расстоянии от левого верхнего угла сложенный нижний край пересечёт левый край?', 'The bottom right corner is laid on the point of the top edge a third of the side from the top right corner. How far below the top left corner will the folded bottom edge cross the left edge?'),
    opts(
      bi('На половине стороны', 'Half the side'),
      [bi('На трети стороны', 'A third of the side'), bi('Расстояние на левом крае не равно x: по формуле 2x/(1 + x) при x = 1/3 получается 1/2.', 'The distance on the left edge is not x: the formula 2x/(1 + x) gives 1/2 for x = 1/3.')],
      [bi('На двух третях стороны', 'Two thirds of the side'), bi('Две трети получаются, когда угол кладут на середину верхнего края, то есть при x = 1/2.', 'Two thirds come out when the corner is laid on the middle of the top edge, that is for x = 1/2.')],
    ),
    ['origami.haga-theorems'],
    bi('2 · (1/3) / (1 + 1/3) = 1/2. Так одна складка Хаги превращает треть стороны в середину другой стороны, а середину — в две трети.', '2 · (1/3) / (1 + 1/3) = 1/2. So one Haga fold turns a third of one side into the middle of another, and the middle into two thirds.'),
  ),
  mcq(
    'origami.q.haga-rule',
    bi('Сложены диагональ из левого верхнего угла в правый нижний и складка из левого нижнего угла в точку на правом крае на высоте 1/6. На какой высоте они пересекаются?', 'The diagonal from the top left corner to the bottom right one and the fold from the bottom left corner to the point on the right edge at height 1/6 are made. At what height do they cross?'),
    opts(
      bi('1/7', '1/7'),
      [bi('1/12', '1/12'), bi('Половину от 1/6 даёт деление пополам, а пересечение с диагональю работает по правилу 1/n → 1/(n + 1).', 'Halving gives half of 1/6, while the crossing with the diagonal follows the rule 1/n → 1/(n + 1).')],
      [bi('1/5', '1/5'), bi('Правило увеличивает знаменатель на единицу, а не уменьшает: из 1/6 получается 1/7.', 'The rule raises the denominator by one, it does not lower it: 1/6 gives 1/7.')],
    ),
    ['origami.haga-theorems'],
    bi('Складка y = x/6 встречает диагональ y = 1 − x при x = 6/7, на высоте 1/7. Так седьмые доли получаются из шестых, а шестые — из третей делением пополам.', 'The fold y = x/6 meets the diagonal y = 1 − x at x = 6/7, at height 1/7. So sevenths come from sixths, and sixths from thirds by halving.'),
  ),
];

export const haga: Lesson = {
  id: 'origami.haga',
  block: 'origami',
  title: bi('Теоремы Хаги: как разделить сторону на любое число частей', 'Haga’s theorems: how to divide a side into any number of parts'),
  summary: bi(
    'Складка Хаги делит сторону на трети без линейки, и урок доказывает, почему. Затем пересечения складок с диагональю дают правило, по которому сторону делят на пять, шесть, семь и любое другое число частей.',
    'Haga’s fold divides a side into thirds without a ruler, and the lesson proves why. Then crossings of folds with the diagonal give the rule by which a side is divided into five, six, seven or any other number of parts.',
  ),
  introduces: ['origami.haga-theorems'],
  uses: ['origami.o1', 'origami.o2', 'origami.o3', 'origami.o4'],
  tier: 'core',
  minutes: 30,
  sources: src13([S13.mathFolding, S13.hull, S13.lang], [S13.ruMathFolding, S13.mathFolding, S13.hull]),
  sections: [
    txt(
      'hook',
      'Чтобы сложить коробку с тремя отделениями или сетку для тесселяции, сторону квадрата нужно разделить на три равные части. Линейка тут плохой помощник: на листе со стороной 15 сантиметров треть равна 5 сантиметрам, а на листе со стороной 17,5 сантиметра уже 5,833 сантиметра, и ошибка в миллиметр через десять складок превращается в перекошенную модель. В модуле 5 вы делили сторону на трети приёмом: правый нижний угол кладут на середину верхнего края, и сложенный нижний край отмечает на левом крае нужную точку. Теперь пора понять, почему приём работает и как разделить сторону на пять или семь частей.',
      'To fold a box with three compartments or a grid for a tessellation, the side of the square has to be divided into three equal parts. A ruler is a poor helper here: on a sheet with a 15-centimetre side a third is 5 centimetres, on a 17.5-centimetre sheet it is already 5.833 centimetres, and a millimetre of error turns into a skewed model ten folds later. In module 5 you divided a side into thirds with a trick: the bottom right corner is laid on the middle of the top edge, and the folded bottom edge marks the point on the left edge. Now it is time to understand why the trick works and how to divide a side into five or seven parts.',
      'hook',
    ),
    txt(
      'look-intro',
      'Японский исследователь Кадзуо Хага описал несколько складок, которые делят сторону квадрата на рациональные доли; в 1999 году они вошли в литературу как [[origami.haga-theorems|теоремы Хаги]]. Схема ниже показывает первую из них. Квадратный лист лежит перед вами, на верхнем крае отмечена точка P, а правый нижний угол C складывают так, чтобы он лёг на P. Линия сгиба нарисована оранжевым пунктиром, перевёрнутый клапан закрашен бледно-оранжевым, а сложенный нижний край идёт синей линией от P к левому краю и отмечает там точку Q.',
      'The Japanese researcher Kazuo Haga described several folds that divide the side of a square into rational fractions; in 1999 they entered the literature as [[origami.haga-theorems|Haga’s theorems]]. The diagram below shows the first of them. A square sheet lies in front of you, a point P is marked on the top edge, and the bottom right corner C is folded so that it lands on P. The fold line is drawn as an orange dashed line, the turned-over flap is pale orange, and the folded bottom edge runs as a blue line from P to the left edge and marks the point Q there.',
      'look',
    ),
    explainer(
      'haga-live',
      'origami.haga-live',
      bi(
        'Нажмите «Шаг вперёд»: схема по очереди покажет точку P, линию сгиба, перевёрнутый клапан и точку Q. Ползунок «Где лежит точка P» двигает P по верхнему краю; подпись под схемой сравнивает измеренное расстояние до Q с формулой Хаги. Поставьте P на треть стороны от правого верхнего угла и ответьте на вопрос, который появится. Щелчок по любому элементу открывает его карточку.',
        'Press «Step forward»: the diagram shows in turn the point P, the fold line, the turned-over flap and the point Q. The «Where P lies» slider moves P along the top edge; the caption compares the measured distance to Q with Haga’s formula. Put P a third of the side from the top right corner and answer the question that appears. Clicking any element opens its card.',
      ),
      bi(
        'Какую бы точку P вы ни выбрали, Q оказывается на расстоянии 2x/(1 + x) от левого верхнего угла. При x = 1/2 это 2/3, при x = 1/3 это 1/2, при x = 1/4 это 2/5: одна формула даёт целое семейство долей.',
        'Whichever point P you choose, Q lands 2x/(1 + x) below the top left corner. For x = 1/2 that is 2/3, for x = 1/3 it is 1/2, for x = 1/4 it is 2/5: one formula gives a whole family of fractions.',
      ),
    ),
    txt(
      'proof',
      'Докажем формулу. Пусть сторона квадрата равна 1, а P отстоит от правого верхнего угла на x. Линия сгиба пересекает правый край в точке E на высоте e. Отрезок CE после сгиба превращается в PE, поэтому PE = e, а в прямоугольном треугольнике с вершинами в P, правом верхнем углу и E катеты равны x и 1 − e. По теореме Пифагора x² + (1 − e)² = e², откуда 1 − e = (1 − x²)/2.\n\nУгол C был прямым, и после сгиба он остался прямым в точке P: сложенный правый край PE перпендикулярен сложенному нижнему краю PQ. Поэтому треугольник с вершинами в Q, левом верхнем углу и P подобен первому треугольнику: острые углы при P у них дополняют друг друга до прямого. Катеты второго треугольника равны 1 − x и искомому q, и из подобия q/(1 − x) = x/(1 − e). Подставив 1 − e, получаем q = 2x(1 − x)/(1 − x²) = 2x/(1 + x).',
      'Let us prove the formula. Let the side of the square be 1, and let P be x away from the top right corner. The fold line crosses the right edge at a point E at height e. After folding, the segment CE becomes PE, so PE = e, and in the right triangle with vertices at P, the top right corner and E the legs are x and 1 − e. By Pythagoras x² + (1 − e)² = e², so 1 − e = (1 − x²)/2.\n\nThe angle at C was a right angle, and after folding it stays a right angle at P: the folded right edge PE is perpendicular to the folded bottom edge PQ. So the triangle with vertices at Q, the top left corner and P is similar to the first triangle: their acute angles at P add up to a right angle. The legs of the second triangle are 1 − x and the unknown q, and similarity gives q/(1 − x) = x/(1 − e). Substituting 1 − e, we get q = 2x(1 − x)/(1 − x²) = 2x/(1 + x).',
      'explain',
      bi('Почему складка Хаги даёт 2x/(1 + x)', 'Why Haga’s fold gives 2x/(1 + x)'),
    ),
    txt(
      'creases',
      'Складка Хаги отмечает точку там, где сложенный край пересекает другой край, то есть щипком на изгибе, а не складкой. В построениях этого модуля можно только складывать и разворачивать, поэтому нужен способ, который даёт те же доли пересечениями складок. Он опирается на диагональ.\n\nСложите диагональ из левого верхнего угла в правый нижний, её уравнение y = 1 − x. Пусть на правом крае уже есть отметка на высоте k/n. Складка из левого нижнего угла в эту отметку — прямая y = kx/n. Две прямые пересекаются, когда 1 − x = kx/n, то есть при x = n/(n + k), на высоте k/(n + k). Горизонтальная складка через точку пересечения переносит эту высоту на оба края. При k = 1 правило звучит проще всего: из отметки 1/n получается 1/(n + 1). Из середины выходит треть, из трети четверть, из четверти пятая, а вместе с делением пополам эти шаги дают любую рациональную долю.',
      'Haga’s fold marks a point where a folded edge crosses another edge, that is, with a pinch at the bend, not with a fold. In the constructions of this module you may only fold and unfold, so you need a way to get the same fractions as crossings of folds. It rests on the diagonal.\n\nFold the diagonal from the top left corner to the bottom right one; its equation is y = 1 − x. Let the right edge already have a mark at height k/n. The fold from the bottom left corner to that mark is the line y = kx/n. The two lines cross where 1 − x = kx/n, that is at x = n/(n + k), at height k/(n + k). A horizontal fold through the crossing carries that height to both edges. For k = 1 the rule is very simple: the mark 1/n gives 1/(n + 1). The middle gives a third, the third gives a quarter, the quarter a fifth, and together with halving these steps give any rational fraction.',
      'explain',
      bi('Доли из пересечений с диагональю', 'Fractions from crossings with the diagonal'),
    ),
    more(
      'haga-other',
      'Кроме первой теоремы, Хага описал и другие складки того же рода, которые дают новые доли стороны. Они собраны в его книге «Оригамика» и в книге Томаса Халла «Оригаметрия». В этом модуле достаточно одной формулы и одного правила с диагональю: вместе они делят сторону на любое число частей.',
      'Besides the first theorem, Haga described other folds of the same kind that give new fractions of a side. They are collected in his book «Origamics» and in Thomas Hull’s «Origametry». In this module one formula and one diagonal rule are enough: together they divide a side into any number of parts.',
      bi('Другие складки Хаги', 'Haga’s other folds'),
    ),
    howto(
      'howto-tasks',
      'Восемь задач идут от простых к сложным. Цель каждой — точка или несколько точек на краю листа, они показаны бледными кольцами. Засчитывается любая последовательность складок, которая приводит к цели. Подсказки открываются кнопкой «Подсказка» по одной.',
      'The eight tasks go from easy to hard. The goal of each is a point or several points on the edge of the sheet, shown as pale rings. Any sequence of folds that reaches the goal counts. Hints open one at a time with the «Hint» button.',
    ),
    construct('tasks', HAGA_TASKS),
    quiz('quiz', HAGA_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Все доли этого урока — рациональные числа, и строить их умеет даже набор из О1–О4. В следующем уроке речь пойдёт о числах вроде √2 и ∛2 и о том, где проходит граница между тем, что строят циркуль и линейка, и тем, что им недоступно.',
      'All fractions of this lesson are rational numbers, and even O1–O4 can construct them. The next lesson is about numbers such as √2 and ∛2 and about where the border lies between what compass and straightedge construct and what is beyond them.',
      'exit',
    ),
  ],
};
