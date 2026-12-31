// Lesson origami.beloch «Складка Белох и кубические уравнения» (plan §7,
// module 13, lesson 6). The case: Abe and Messer solved two particular
// cubics; Beloch (1936) showed that one O6 fold solves any cubic, through
// Lill's path (1867). The living model origami.lill-live lets the learner set
// coefficients and see the path, the root's path and Beloch's fold; four
// tasks read roots of x³ − 2, x³ − 3x + 1 (two of its roots) and x³ − x − 1.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, explainer, howto, mcq, more, opts, quiz, txt } from './shared';
import { BELOCH_TASKS } from './tasks';

export const BELOCH_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.lill-path',
    bi('Как начертить путь Лилля для уравнения x³ − 3x + 1 = 0?', 'How do you draw Lill’s path for x³ − 3x + 1 = 0?'),
    opts(
      bi('1 вправо, 0 вверх, затем −3 влево, то есть 3 вправо, затем 1 вниз', '1 to the right, 0 up, then −3 to the left, that is 3 to the right, then 1 down'),
      [bi('1 вправо, 3 вверх, 1 влево', '1 to the right, 3 up, 1 to the left'), bi('Нулевой коэффициент при x² пропускать нельзя: он даёт звено нулевой длины, и поворот всё равно происходит. Отрицательный коэффициент откладывают назад.', 'The zero coefficient of x² cannot be skipped: it gives a segment of zero length, and the turn still happens. A negative coefficient is laid off backwards.')],
      [bi('1 вправо, −3 вверх, 1 вправо', '1 to the right, −3 up, 1 to the right'), bi('После каждого звена путь поворачивает налево на 90°, поэтому направления идут по кругу: вправо, вверх, влево, вниз.', 'After every segment the path turns left by 90°, so the directions go round: right, up, left, down.')],
    ),
    ['origami.lill-method'],
  ),
  mcq(
    'origami.q.beloch-count',
    bi(
      'Вы чертите путь Лилля для уравнения x³ + x + 1 = 0 и выполняете складку Белох. Сколько складок, которые кладут O на L1 и T на L2, найдётся для этого уравнения?',
      'You draw Lill’s path for x³ + x + 1 = 0 and make Beloch’s fold. How many folds that lay O on L1 and T on L2 exist for this equation?',
    ),
    opts(
      bi('Одна: каждая такая складка даёт вещественный корень, а у этого уравнения он один', 'One: every such fold gives a real root, and this equation has only one'),
      [bi('Три, как у любого кубического уравнения', 'Three, as for any cubic equation'), bi('Три складки было у x³ − 3x + 1 = 0, потому что у него три вещественных корня. Левая часть x³ + x + 1 только растёт с ростом x и пересекает ноль один раз.', 'There were three folds for x³ − 3x + 1 = 0 because it has three real roots. The left side x³ + x + 1 only grows as x grows and crosses zero once.')],
      [bi('Ни одной: у уравнения нет вещественных корней', 'None: the equation has no real roots'), bi('У кубического уравнения всегда есть хотя бы один вещественный корень: при больших отрицательных x левая часть отрицательна, при больших положительных положительна.', 'A cubic equation always has at least one real root: for large negative x the left side is negative, for large positive x it is positive.')],
    ),
    ['origami.beloch-fold', 'origami.lill-method'],
    bi('Складки Белох и вещественные корни уравнения соответствуют друг другу один к одному. Поэтому число складок, которое показывает движок, говорит, сколько у уравнения вещественных корней.', 'Beloch folds and the real roots of the equation correspond one to one. So the number of folds the engine shows tells you how many real roots the equation has.'),
  ),
];

export const beloch: Lesson = {
  id: 'origami.beloch',
  block: 'origami',
  title: bi('Складка Белох и кубические уравнения', 'Beloch’s fold and cubic equations'),
  summary: bi(
    'Маргерита Пьяццолла Белох показала, что одна складка О6 решает любое кубическое уравнение. Урок объясняет метод Лилля, на котором держится её способ, и даёт найти складкой корни четырёх уравнений.',
    'Margherita Piazzolla Beloch showed that one O6 fold solves any cubic equation. The lesson explains Lill’s method, on which her approach rests, and has you find the roots of four equations by folding.',
  ),
  introduces: ['origami.beloch-fold', 'origami.cubic-equation', 'origami.lill-method'],
  uses: ['origami.o6', 'origami.angle-trisection', 'origami.doubling-cube'],
  tier: 'core',
  minutes: 35,
  sources: src13([S13.mathFolding, S13.lillMethod, S13.hhAxioms, S13.hull], [S13.ruMathFolding, S13.lillMethod, S13.hhAxioms]),
  sections: [
    txt(
      'hook',
      'Трисекция угла свелась к уравнению 8x³ − 6x − 1 = 0, удвоение куба к уравнению x³ − 2 = 0, и для каждого нашлась своя складка. Возникает вопрос, нужна ли для каждого уравнения своя хитрость. Ответ дала итальянский математик Маргерита Пьяццолла Белох в 1936 году: одна и та же складка решает любое [[origami.cubic-equation|кубическое уравнение]], если начертить его на листе по правилу, которое придумал инженер Эдуард Лилль.',
      'Angle trisection came down to the equation 8x³ − 6x − 1 = 0, doubling the cube to x³ − 2 = 0, and each got a fold of its own. The question is whether every equation needs its own trick. The Italian mathematician Margherita Piazzolla Beloch answered in 1936: one and the same fold solves any [[origami.cubic-equation|cubic equation]], if you draw it on the sheet by the rule the engineer Eduard Lill invented.',
      'hook',
    ),
    txt(
      'lill',
      'В 1867 году австрийский инженер Эдуард Лилль предложил искать корни многочлена чертежом. Для уравнения a3·x³ + a2·x² + a1·x + a0 = 0 из точки O откладывают отрезок длины a3 вправо, затем поворачивают налево на 90° и откладывают a2, снова поворачивают налево и откладывают a1, затем a0. Отрицательный коэффициент откладывают назад, нулевой даёт звено нулевой длины, но поворот всё равно происходит. Ломаная кончается в точке T; её называют путём Лилля, а сам способ — [[origami.lill-method|методом Лилля]].\n\nТеперь из O выпускают второй путь под углом θ. Дойдя до прямой, на которой лежит второе звено, он поворачивает под прямым углом, доходит до прямой третьего звена, снова поворачивает под прямым углом и идёт дальше. Если угол θ подобран так, что этот путь приходит точно в T, то число −tg θ — корень уравнения. Каждому вещественному корню соответствует свой такой путь.',
      'In 1867 the Austrian engineer Eduard Lill proposed finding the roots of a polynomial by drawing. For the equation a3·x³ + a2·x² + a1·x + a0 = 0 you lay off from a point O a segment of length a3 to the right, then turn left by 90° and lay off a2, turn left again and lay off a1, then a0. A negative coefficient is laid off backwards; a zero one gives a segment of zero length, but the turn still happens. The path ends at a point T; it is called Lill’s path, and the method itself [[origami.lill-method|Lill’s method]].\n\nNow a second path leaves O at an angle θ. On reaching the line of the second segment it turns at a right angle, reaches the line of the third segment, turns at a right angle again and goes on. If θ is chosen so that this path arrives exactly at T, then −tan θ is a root of the equation. Each real root has its own such path.',
      'explain',
      bi('Путь Лилля', 'Lill’s path'),
    ),
    txt(
      'beloch',
      'Подбирать угол θ на глаз неудобно. Белох заметила, что для кубического уравнения второе звено пути корня, от первого поворота R1 до второго R2, можно найти одной складкой. Первое звено OR1 перпендикулярно складке по R1R2, поэтому отражение O относительно этой складки лежит на продолжении OR1 за точку R1, вдвое дальше от O. Точка R1 лежит на прямой второго звена пути Лилля, значит образ O лежит на прямой L1, параллельной ей и вдвое дальше от O. Так же образ T лежит на прямой L2, параллельной третьему звену и вдвое дальше от T. Остаётся найти складку, которая кладёт O на L1 и T на L2 одновременно, а это операция О6. Её называют [[origami.beloch-fold|складкой Белох]]. Решений у неё столько же, сколько вещественных корней у уравнения: один, два, если один из корней кратный, или три.',
      'Choosing θ by eye is awkward. Beloch noticed that for a cubic the second leg of the root’s path, from the first turn R1 to the second R2, can be found with one fold. The first leg OR1 is perpendicular to the fold along R1R2, so the reflection of O in that fold lies on the extension of OR1 beyond R1, twice as far from O. The point R1 lies on the line of the second segment of Lill’s path, so the image of O lies on a line L1 parallel to it and twice as far from O. In the same way the image of T lies on a line L2 parallel to the third segment and twice as far from T. It remains to find the fold that lays O on L1 and T on L2 at once, and that is operation O6. It is called [[origami.beloch-fold|Beloch’s fold]]. It has as many solutions as the equation has real roots: one, two if a root is repeated, or three.',
      'explain',
      bi('Складка Белох', 'Beloch’s fold'),
    ),
    txt(
      'look-intro',
      'Схема ниже показывает весь путь от уравнения до складки. Серая ломаная — путь Лилля от O до T, синяя ломаная с прямыми углами — путь корня, оранжевая штриховая линия — складка Белох через точки поворота R1 и R2, а пунктирные прямые L1 и L2 показывают, куда складка кладёт точки O и T. Начните с уравнения x³ − 2 = 0: его единственный корень, ∛2, вы уже строили складкой Мессера.',
      'The diagram below shows the whole way from the equation to the fold. The grey path is Lill’s path from O to T, the blue right-angled path is the root’s path, the orange dashed line is Beloch’s fold through the turning points R1 and R2, and the dotted lines L1 and L2 show where the fold lays O and T. Start with x³ − 2 = 0: you have already constructed its only root, ∛2, with Messer’s fold.',
      'look',
    ),
    explainer(
      'lill-live',
      'origami.lill-live',
      bi(
        'Нажимайте «Шаг вперёд», и схема покажет путь Лилля, затем путь корня и складку Белох. Переключатель «Уравнение» меняет уравнение; в пункте «своё уравнение» появляются ползунки коэффициентов. Если у уравнения три корня, ползунок «Какой корень показать» переключает их. Щелчок по любому элементу открывает карточку.',
        'Press «Step forward»: the diagram shows Lill’s path, then the root’s path and Beloch’s fold. The «Equation» switch changes the equation; under «your own equation» sliders for the coefficients appear. If the equation has three roots, the «Which root to show» slider switches between them. Clicking any element opens its card.',
      ),
      bi(
        'Для уравнения x³ − 3x + 1 = 0 у одной пары точек O и T и одной пары прямых L1 и L2 три складки Белох, по одной на каждый корень. В задачах ниже движок предложит те же три решения операции О6, и выбор складки будет выбором корня.',
        'For x³ − 3x + 1 = 0 one pair of points O and T and one pair of lines L1 and L2 have three Beloch folds, one for each root. In the tasks below the engine offers the same three solutions of operation O6, and choosing the fold will be choosing the root.',
      ),
    ),
    more(
      'parabolas',
      'Почему складок не больше трёх? Все складки, которые кладут точку O на прямую L1, касаются параболы с фокусом O и директрисой L1. Складки, которые кладут T на L2, касаются второй параболы. Складка Белох — общая касательная двух парабол, а у двух парабол общих касательных бывает не больше трёх. Это и есть геометрический смысл кубического уравнения.',
      'Why are there at most three folds? All folds that lay the point O on the line L1 are tangent to the parabola with focus O and directrix L1. The folds that lay T on L2 are tangent to a second parabola. Beloch’s fold is a common tangent of the two parabolas, and two parabolas have at most three common tangents. That is the geometric meaning of the cubic equation.',
      bi('Две параболы', 'Two parabolas'),
    ),
    howto(
      'howto-tasks',
      'В каждой задаче на листе уже начерчены точки O и T, прямые a и b, продолжающие второе и третье звенья пути Лилля, и прямые L1 и L2. Выберите операцию О6, укажите O, L1, T и L2 и среди решений выберите то, которое даёт нужный корень. Цель — точка, где складка пересекает прямую a: расстояние от неё до уровня точки O, делённое на длину первого звена пути, равно корню.',
      'In each task the points O and T, the lines a and b that extend the second and third segments of Lill’s path, and the lines L1 and L2 are already drawn. Choose operation O6, pick O, L1, T and L2, and among the solutions choose the one that gives the root you need. The goal is the point where the fold crosses line a: how far it lies below O, measured in lengths of the path’s first segment, gives the root.',
    ),
    construct('tasks', BELOCH_TASKS),
    quiz('quiz', BELOCH_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Складка Белох превращает любое кубическое уравнение в одну складку. Последний урок модуля применит её к задаче, которую циркуль и линейка решить не могут, а бумага решает: построить правильный семиугольник.',
      'Beloch’s fold turns any cubic equation into one fold. The last lesson of the module applies it to a problem compass and straightedge cannot solve and paper can: constructing a regular heptagon.',
      'exit',
    ),
  ],
};
