// Lesson origami.cube-root «Удвоение куба» (plan §7, module 13, lesson 5).
// The case: the Delian problem. Messer's fold (1986) on a sheet divided into
// thirds puts the bottom right corner on the left edge and the right end of
// the lower third line on the upper one; the corner then divides the left
// edge in the ratio ∛2 : 1. The proof by coordinates in the detail section,
// two tasks: with the thirds given and from a blank sheet.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, mcq, more, opts, quiz, txt } from './shared';
import { CUBE_TASKS } from './tasks';

export const CUBE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.cube-ratio',
    bi('После складки Мессера угол делит левый край квадрата на две части. Во сколько раз верхняя часть длиннее нижней?', 'After Messer’s fold the corner divides the left edge of the square into two parts. How many times longer is the upper part than the lower one?'),
    opts(
      bi('В ∛2 ≈ 1,26 раза', '∛2 ≈ 1.26 times'),
      [bi('В √2 ≈ 1,41 раза', '√2 ≈ 1.41 times'), bi('√2 строится и циркулем с линейкой; для него не нужна кубическая складка.', 'Compass and straightedge construct √2 too; it needs no cubic fold.')],
      [bi('Вдвое', 'Twice'), bi('Вдвое больше объём куба, а ребро растёт в ∛2 раз, и это отношение даёт складка.', 'The cube’s volume doubles, while its edge grows ∛2 times, and that is the ratio the fold gives.')],
    ),
    ['origami.doubling-cube'],
    bi('Если ребро куба умножить на ∛2, объём умножится на (∛2)³ = 2. Поэтому удвоение куба и построение ∛2 — одна и та же задача.', 'If the edge of a cube is multiplied by ∛2, the volume is multiplied by (∛2)³ = 2. So doubling the cube and constructing ∛2 are the same problem.'),
  ),
  mcq(
    'origami.q.cube-which-op',
    bi('Какая операция в способе Мессера делает то, что недоступно циркулю?', 'Which operation in Messer’s method does what the compass cannot?'),
    opts(
      bi('Складка, которая кладёт угол на левый край и точку на складку t2 одновременно', 'The fold that lays the corner on the left edge and a point on the fold t2 at the same time'),
      [bi('Деление листа на трети горизонтальными складками t1 и t2, после которого отношение отрезков равно ∛2', 'Dividing the sheet into thirds with the horizontal folds t1 and t2, after which the ratio of the segments is ∛2'), bi('Трети — рациональные доли, их строят и циркуль с линейкой, и операции О1–О4.', 'Thirds are rational fractions; compass and straightedge construct them, and so do O1–O4.')],
      [bi('Перпендикуляр из угла к складке, который отмечает на левом крае точку, делящую его в отношении ∛2', 'The perpendicular from the corner to the fold, which marks on the left edge the point dividing it in the ratio ∛2'), bi('Перпендикуляр — операция О4, она слабее циркуля. Он только отмечает, куда пришёл угол.', 'The perpendicular is operation O4, weaker than the compass. It only marks where the corner went.')],
    ),
    ['origami.doubling-cube', 'origami.o6'],
  ),
];

export const cubeRoot: Lesson = {
  id: 'origami.cube-root',
  block: 'origami',
  title: bi('Удвоение куба: складка Мессера', 'Doubling the cube: Messer’s fold'),
  summary: bi(
    'Петер Мессер нашёл складку, которая на листе, разделённом на трети, строит отрезок в ∛2 раз длиннее другого. Урок показывает её, доказывает через координаты и даёт повторить построение с чистого листа.',
    'Peter Messer found a fold that, on a sheet divided into thirds, constructs a segment ∛2 times as long as another. The lesson shows it, proves it with coordinates and has you repeat the construction from a blank sheet.',
  ),
  introduces: ['origami.doubling-cube'],
  uses: ['origami.o6', 'origami.haga-theorems', 'origami.ruler-compass-limits'],
  tier: 'core',
  minutes: 30,
  sources: src13([S13.mathFolding, S13.doublingCube, S13.hull], [S13.ruMathFolding, S13.ruDoublingCube, S13.mathFolding]),
  sections: [
    txt(
      'hook',
      'По преданию, жители острова Делос спросили оракула, как избавиться от напасти, и получили ответ: удвоить кубический алтарь Аполлона. Удвоить ребро мало, ведь объём вырастет в восемь раз. Нужно ребро, которое длиннее прежнего в ∛2 раз, а такой отрезок, как доказал Ванцель, циркулем и линейкой не построить. Эту задачу называют делосской, или [[origami.doubling-cube|удвоением куба]]. На бумаге её решает одна складка.',
      'Legend has it that the people of the island of Delos asked an oracle how to get rid of a calamity and were told to double the cube-shaped altar of Apollo. Doubling the edge is not enough, since the volume would grow eightfold. You need an edge ∛2 times as long as the old one, and such a segment, as Wantzel proved, cannot be constructed with compass and straightedge. This is called the Delian problem, or [[origami.doubling-cube|doubling the cube]]. On paper one fold solves it.',
      'hook',
    ),
    txt(
      'method',
      'Способ опубликовал Петер Мессер в 1986 году. Сначала лист делят по высоте на три равные полосы горизонтальными складками t1 на высоте 1/3 и t2 на высоте 2/3; как это сделать без линейки, вы знаете из урока о теоремах Хаги. Затем лист складывают так, чтобы правый нижний угол C лёг на левый край, а точка, где t1 встречает правый край, одновременно легла на t2. Это операция О6, и здесь у неё одно решение внутри листа.\n\nПосле складки угол C лежит на левом крае и делит его на две части. Верхняя часть оказывается в ∛2 раз длиннее нижней. Чтобы отметить эту точку складкой, а не щипком, проведите через C перпендикуляр к складке Мессера: он пройдёт через образ угла и пересечёт левый край в нужном месте.',
      'Peter Messer published the method in 1986. First the sheet is divided by height into three equal strips by horizontal folds t1 at height 1/3 and t2 at height 2/3; you know from the lesson on Haga’s theorems how to do this without a ruler. Then the sheet is folded so that the bottom right corner C lands on the left edge while the point where t1 meets the right edge lands on t2. This is operation O6, and here it has one solution inside the sheet.\n\nAfter the fold, corner C lies on the left edge and divides it into two parts. The upper part is exactly ∛2 times as long as the lower one. To mark this point with a fold rather than a pinch, make the fold through C perpendicular to Messer’s fold: it passes through the corner’s image and crosses the left edge at the point.',
      'explain',
      bi('Складка Мессера', 'Messer’s fold'),
    ),
    more(
      'proof',
      'Проверим отношение в координатах, взяв сторону квадрата равной 3, чтобы трети были целыми: t1 — прямая y = 1, t2 — прямая y = 2, угол C = (3; 0), а точка t1 у правого края — A = (3; 1). Пусть угол попадает в точку C′ = (0; c) левого края; тогда нижняя часть края равна c, а верхняя d = 3 − c.\n\nСкладка — серединный перпендикуляр к отрезку CC′. Вектор этого отрезка v = (−3; c), его середина M = (3/2; c/2). Отражение точки A относительно складки равно A − 2((A − M)·v)/|v|² · v. Здесь (A − M)·v = −9/2 + c − c²/2 и |v|² = 9 + c², а вторая координата образа равна 1 − 2c(−9/2 + c − c²/2)/(9 + c²). Условие «образ лежит на t2» требует, чтобы она равнялась 2, и после умножения на 9 + c² получается c³ − 3c² + 9c − 9 = 0.\n\nТеперь раскройте (3 − c)³ = 27 − 27c + 9c² − c³ и вычтите из 2c³: выйдет 3c³ − 9c² + 27c − 27, то есть утроенная левая часть уравнения. Значит, 2c³ = (3 − c)³, или d³ = 2c³, и d/c = ∛2. В задаче ниже движок проверяет это отношение с точностью до 10⁻⁹.',
      'Let us check the ratio in coordinates, taking the side of the square equal to 3 so that the thirds are whole: t1 is the line y = 1, t2 is y = 2, the corner C = (3, 0), and the point of t1 at the right edge is A = (3, 1). Let the corner land at the point C′ = (0, c) of the left edge; then the lower part of the edge is c and the upper part d = 3 − c.\n\nThe fold is the perpendicular bisector of CC′. The vector of that segment is v = (−3, c), its midpoint M = (3/2, c/2). The reflection of A in the fold is A − 2((A − M)·v)/|v|² · v. Here (A − M)·v = −9/2 + c − c²/2 and |v|² = 9 + c², and the second coordinate of the image is 1 − 2c(−9/2 + c − c²/2)/(9 + c²). The condition «the image lies on t2» requires it to equal 2, and multiplying by 9 + c² gives c³ − 3c² + 9c − 9 = 0.\n\nNow expand (3 − c)³ = 27 − 27c + 9c² − c³ and subtract it from 2c³: you get 3c³ − 9c² + 27c − 27, three times the left side of the equation. So 2c³ = (3 − c)³, or d³ = 2c³, and d/c = ∛2. In the task below the engine checks this ratio to within 10⁻⁹.',
      bi('Почему получается ∛2', 'Why it gives ∛2'),
    ),
    howto(
      'howto-tasks',
      'В первой задаче трети уже отмечены, и остаётся складка Мессера с перпендикуляром. Во второй вы начинаете с чистого листа: сначала постройте складки на высотах 2/3 и 1/3, затем выполните складку Мессера. Цель — точка на левом крае, отмеченная бледным кольцом.',
      'In the first task the thirds are already marked, and Messer’s fold with the perpendicular remain. In the second you start from a blank sheet: first construct the folds at heights 2/3 and 1/3, then make Messer’s fold. The goal is a point on the left edge marked with a pale ring.',
    ),
    construct('tasks', CUBE_TASKS),
    quiz('quiz', CUBE_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'И способ Абэ, и способ Мессера — частные случаи одной идеи: операция О6 решает кубические уравнения. В следующем уроке вы увидите, как Маргерита Белох превратила эту идею в способ решать любое кубическое уравнение.',
      'Both Abe’s and Messer’s methods are special cases of one idea: operation O6 solves cubic equations. In the next lesson you will see how Margherita Beloch turned this idea into a way of solving any cubic equation.',
      'exit',
    ),
  ],
};
