// Lesson origami.limits «Что не умеют циркуль и линейка» (plan §7, module 13,
// lesson 3). The case: three problems the Greeks could not solve for two
// thousand years. The idea, without heavy algebra: lines and circles only
// ever solve linear and quadratic equations, so compass and straightedge
// build exactly the numbers made of square roots; Wantzel (1837) showed that
// ∛2 and cos 20° are not among them. O1–O5 build the same numbers (O5 is the
// compass), the tasks build √2 − 1, 1/√3 and the golden ratio, and O6 is
// shown as the step beyond.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, mcq, more, opts, quiz, txt } from './shared';
import { LIMITS_TASKS } from './tasks';

export const LIMITS_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.limits-which',
    kind: 'multi',
    prompt: bi('Какие из этих чисел можно построить циркулем и линейкой, если дан отрезок длины 1?', 'Which of these numbers can be constructed with compass and straightedge from a segment of length 1?'),
    options: [
      { id: 'a', text: bi('√2 − 1', '√2 − 1'), correct: true },
      { id: 'b', text: bi('(√5 − 1)/2', '(√5 − 1)/2'), correct: true },
      { id: 'c', text: bi('1/√3', '1/√3'), correct: true },
      { id: 'd', text: bi('∛2', '∛2'), why: bi('Кубический корень из двух — корень неприводимого уравнения x³ − 2 = 0, а циркуль и линейка дают только числа, составленные из квадратных корней.', 'The cube root of two is a root of the irreducible equation x³ − 2 = 0, while compass and straightedge give only numbers made of square roots.') },
      { id: 'e', text: bi('cos 20°', 'cos 20°'), why: bi('cos 20° — корень неприводимого уравнения 8x³ − 6x − 1 = 0, поэтому угол в 20° циркулем и линейкой не построить.', 'cos 20° is a root of the irreducible equation 8x³ − 6x − 1 = 0, so a 20° angle cannot be constructed with compass and straightedge.') },
    ],
    concepts: ['origami.ruler-compass-limits'],
    explain: bi('Первые три числа записываются через квадратные корни, последние два требуют кубического уравнения.', 'The first three numbers are written with square roots; the last two need a cubic equation.'),
  },
  mcq(
    'origami.q.limits-apex',
    bi(
      'Нужна вершина равностороннего треугольника, построенного на нижнем крае квадрата: точка на вертикальной средней линии, которая отстоит от обоих нижних углов на длину стороны. Средняя линия уже сложена. Какая складка положит правый нижний угол точно в эту вершину?',
      'You need the apex of the equilateral triangle built on the bottom edge of the square: the point on the vertical middle line that lies a side’s length from both bottom corners. The middle line is already folded. Which fold lays the bottom right corner exactly on that apex?',
    ),
    opts(
      bi('О5: складка через левый нижний угол, которая кладёт правый нижний угол на среднюю линию', 'O5: the fold through the bottom left corner that lays the bottom right corner on the middle line'),
      [bi('О2: складка, которая кладёт правый нижний угол на левый', 'O2: the fold that lays the bottom right corner on the left one'), bi('Эта складка и есть средняя линия: правый угол ложится на левый угол, а не на вершину треугольника.', 'That fold is the middle line itself: the right corner lands on the left corner, not on the apex of the triangle.')],
      [bi('О4: складка через середину нижнего края перпендикулярно ему', 'O4: the fold through the middle of the bottom edge perpendicular to it'), bi('Так снова получается средняя линия. Вершина на ней лежит, но высоту вершины эта складка не задаёт.', 'That gives the middle line again. The apex lies on it, but this fold does not fix the apex’s height.')],
      [bi('О6: складка, которая кладёт оба нижних угла на среднюю линию', 'O6: the fold that lays both bottom corners on the middle line'), bi('Здесь одна точка ложится на одну линию, а складка проходит через известный угол, то есть работает как циркуль. Это условие О5, и кубическое уравнение для него не нужно.', 'Here one point is laid on one line while the fold passes through a known corner, so it works like a compass. That is the condition of O5, and it needs no cubic equation.')],
    ),
    ['origami.o5', 'origami.ruler-compass-limits'],
    bi('Складка через левый нижний угол не меняет расстояний до него, поэтому правый угол может лечь только на окружность радиусом в сторону квадрата с центром в левом угле. Средняя линия пересекает эту окружность в вершине треугольника, и О5 находит это пересечение так же, как циркуль.', 'A fold through the bottom left corner keeps distances to it, so the right corner can only land on the circle with a radius of one side centred at the left corner. The middle line meets that circle at the apex of the triangle, and O5 finds that crossing just as a compass would.'),
  ),
];

export const limits: Lesson = {
  id: 'origami.limits',
  block: 'origami',
  title: bi('Что не умеют циркуль и линейка', 'What compass and straightedge cannot do'),
  summary: bi(
    'Циркуль и линейка строят только числа, составленные из квадратных корней, поэтому трисекция угла и удвоение куба им недоступны. Операции О1–О5 строят те же числа, что и они, а граница проходит по операции О6.',
    'Compass and straightedge construct only numbers made of square roots, which puts angle trisection and doubling the cube beyond them. Operations O1–O5 construct the same numbers, and the border runs at operation O6.',
  ),
  introduces: ['origami.ruler-compass-limits'],
  uses: ['origami.o5', 'origami.o6'],
  tier: 'core',
  minutes: 25,
  sources: src13([S13.trisection, S13.doublingCube, S13.hhAxioms, S13.mathFolding], [S13.ruTrisection, S13.ruDoublingCube, S13.ruMathFolding, S13.hhAxioms]),
  sections: [
    txt(
      'hook',
      'Древнегреческие геометры строили фигуры двумя инструментами: линейкой без делений, которой проводят прямую через две точки, и циркулем, который рисует окружность с данным центром через данную точку. Этими инструментами они делили угол пополам, строили правильный пятиугольник и квадрат, равный по площади прямоугольнику. Но три задачи не поддавались: разделить произвольный угол на три равные части, построить ребро куба вдвое большего объёма и построить квадрат, равный по площади кругу. Ответ пришёл только в XIX веке, и он отрицательный: циркуль и линейка этого не умеют в принципе. Урок объясняет почему, а следующие уроки показывают, что две из трёх задач бумага решает.',
      'Ancient Greek geometers built figures with two tools: an unmarked straightedge, which draws the line through two points, and a compass, which draws the circle with a given centre through a given point. With these tools they halved angles, constructed the regular pentagon and a square equal in area to a rectangle. But three problems resisted: divide an arbitrary angle into three equal parts, construct the edge of a cube of twice the volume, and construct a square equal in area to a circle. The answer came only in the 19th century, and it is negative: compass and straightedge cannot do this in principle. The lesson explains why, and the following lessons show that paper solves two of the three problems.',
      'hook',
    ),
    txt(
      'numbers',
      'Удобно говорить не о фигурах, а о числах. Пусть дан отрезок длины 1. Число называют построимым, если отрезок такой длины можно получить циркулем и линейкой. Каждое построение — это последовательность пересечений: прямой с прямой, прямой с окружностью, окружности с окружностью. Пересечение двух прямых находится из линейного уравнения, а пересечение с окружностью — из квадратного. Поэтому каждый новый шаг добавляет к уже известным числам самое большее квадратный корень, и все построимые числа получаются из единицы сложением, вычитанием, умножением, делением и извлечением квадратных корней. √2, (√5 − 1)/2, √(2 + √3) построимы, а вот ∛2 — нет.\n\nНа этом рассуждении держится доказательство, которое в 1837 году опубликовал французский математик Пьер Ванцель. Ребро удвоенного куба — корень уравнения x³ − 2 = 0, а косинус угла в 20° — корень уравнения 8x³ − 6x − 1 = 0, которое получается из формулы косинуса тройного угла, потому что cos 60° = 1/2. Оба уравнения неприводимы, то есть не раскладываются на множители с рациональными коэффициентами, и их корни нельзя записать одними квадратными корнями. Значит, угол в 60° нельзя разделить на три равные части циркулем и линейкой, а значит, нет и общего способа трисекции. Это и есть [[origami.ruler-compass-limits|пределы циркуля и линейки]].',
      'It is convenient to talk about numbers rather than figures. Let a segment of length 1 be given. A number is called constructible if a segment of that length can be obtained with compass and straightedge. Every construction is a sequence of intersections: a line with a line, a line with a circle, a circle with a circle. The crossing of two lines comes from a linear equation, and a crossing with a circle from a quadratic one. So each new step adds at most a square root to the numbers already known, and all constructible numbers come from 1 by addition, subtraction, multiplication, division and square roots. √2, (√5 − 1)/2 and √(2 + √3) are constructible, but ∛2 is not.\n\nThis reasoning carries the proof that the French mathematician Pierre Wantzel published in 1837. The edge of the doubled cube is a root of x³ − 2 = 0, and the cosine of 20° is a root of 8x³ − 6x − 1 = 0, which comes from the triple-angle formula for cosine, because cos 60° = 1/2. Both equations are irreducible, that is, they do not factor with rational coefficients, and their roots cannot be written with square roots alone. So a 60° angle cannot be divided into three equal parts with compass and straightedge, and so there is no general method of trisection. These are the [[origami.ruler-compass-limits|limits of compass and straightedge]].',
      'explain',
      bi('Какие числа строят циркуль и линейка', 'Which numbers compass and straightedge construct'),
    ),
    txt(
      'paper',
      'Как с этим соотносится бумага? Операции О1–О4 слабее циркуля: они строят прямые и некоторые квадратные корни, например биссектриса угла даёт числа вида √(1 + x²), но найти любое пересечение прямой с окружностью они не умеют. Операция О5 добавляет недостающее, ведь образ точки при складке через неподвижную точку лежит на окружности. Поэтому О1–О5 вместе строят те же числа, что циркуль с линейкой, не больше и не меньше. В задачах ниже √2 − 1, 1/√3 и золотое сечение получаются за две-три складки, и все они записываются квадратными корнями; два из них даже не требуют О5, потому что сводятся к биссектрисе.\n\nОперация О6 устроена иначе. Она ищет складку, которая кладёт две точки на две линии одновременно, а это условие сводится к уравнению третьей степени. Значит, О6 умеет решать кубические уравнения, и граница, которую Ванцель провёл для циркуля и линейки, для бумаги не действует. Квадратуру круга бумага при этом не решает: число π не служит корнем ни одного многочлена с рациональными коэффициентами, и ни одна из семи операций до него не дотягивается.',
      'How does paper relate to this? Operations O1–O4 are weaker than the compass: they construct lines and some square roots, for example an angle bisector gives numbers of the form √(1 + x²), but they cannot find every crossing of a line with a circle. Operation O5 adds exactly that, since the image of a point under a fold through a fixed point lies on a circle. So O1–O5 together construct the same numbers as compass and straightedge, no more and no fewer. In the tasks below √2 − 1, 1/√3 and the golden ratio take two or three folds, and all of them are written with square roots; two of them do not even need O5, because they come down to a bisector.\n\nOperation O6 is different. It looks for a fold that lays two points on two lines at once, and that condition comes down to an equation of the third degree. So O6 solves cubic equations, and the border Wantzel drew for compass and straightedge does not hold for paper. Paper does not square the circle, though: π is not a root of any polynomial with rational coefficients, and none of the seven operations reaches it.',
      'explain',
      bi('Где проходит граница для бумаги', 'Where the border runs for paper'),
    ),
    more(
      'irreducible',
      'Почему неприводимость так важна? Если бы x³ − 2 раскладывался на множители с рациональными коэффициентами, один из них был бы линейным, и у уравнения был бы рациональный корень. Рациональный корень этого уравнения должен делить 2, а ни 1, ни 2, ни −1, ни −2 не дают куба, равного двум. Значит, многочлен неприводим. Дальше работает теорема о степенях расширений: каждое построение циркулем и линейкой увеличивает степень расширения поля рациональных чисел не больше чем вдвое, поэтому степень любого построимого числа равна степени двойки, а у ∛2 степень три.',
      'Why is irreducibility so important? If x³ − 2 factored with rational coefficients, one factor would be linear, and the equation would have a rational root. A rational root of this equation must divide 2, and none of 1, 2, −1, −2 has a cube equal to two. So the polynomial is irreducible. Then the theorem on degrees of field extensions does the rest: every compass-and-straightedge step at most doubles the degree of the extension of the rationals, so every constructible number has a power of two as its degree, while ∛2 has degree three.',
      bi('Подробнее о неприводимости', 'More on irreducibility'),
    ),
    howto(
      'howto-tasks',
      'В трёх задачах доступны только операции О1–О5, то есть то, что умеют циркуль и линейка. Цель — точка на правом крае, отмеченная бледным кольцом.',
      'In the three tasks only operations O1–O5 are available, that is, what compass and straightedge can do. The goal is a point on the right edge marked with a pale ring.',
    ),
    construct('tasks', LIMITS_TASKS),
    quiz('quiz', LIMITS_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Теперь граница видна: всё, что записывается квадратными корнями, бумага строит операциями О1–О5, а за кубическими корнями нужно идти к О6. Первым шагом за границу будет угол в 20°, которого нет у циркуля.',
      'Now the border is visible: everything written with square roots paper constructs with O1–O5, and for cube roots you must go to O6. The first step across the border will be the 20° angle the compass does not have.',
      'exit',
    ),
  ],
};
