// Module 14, lesson 2 «Каждому лучу — круг». Why a flap of length L needs
// all the paper within distance L of its tip: folding never makes two points
// of the paper farther apart. From that follow the circles, the packing and
// the scale of the base. Living model: fold.design in mode circles, first the
// four flaps of the bird base, then five equal flaps as a task.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, more, note, options, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';
import { STAR4_CORNERS, STAR5 } from './trees';

export const CIRCLES_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m14-flap-length',
    bi(
      'Вы упаковали дерево ящерицы и получили масштаб базы 0,25. Нога ящерицы в дереве имеет длину 1,2, а складывать вы будете из квадрата со стороной 20\u00a0см. Какой длины выйдет нога на сложенной базе?',
      'You have packed the lizard tree and got a scale of 0.25. The lizard’s leg in the tree has length 1.2, and you will fold from a square with a 20\u00a0cm side. How long will the leg be on the folded base?',
    ),
    options(
      [bi('6\u00a0см: 0,25 × 1,2 = 0,3 стороны квадрата, а 0,3 от 20\u00a0см — это 6\u00a0см.', '6\u00a0cm: 0.25 × 1.2 = 0.3 of the side, and 0.3 of 20\u00a0cm is 6\u00a0cm.'), bi('Масштаб переводит длину палочки в доли стороны листа, а сторона листа переводит доли в сантиметры.', 'The scale turns a stick length into a fraction of the side, and the side turns the fraction into centimetres.')],
      [bi('5\u00a0см: четверть стороны квадрата.', '5\u00a0cm: a quarter of the side.'), bi('Четверть стороны получила бы палочка длины 1, а нога длиннее: 1,2.', 'A stick of length 1 would get a quarter of the side, but the leg is longer: 1.2.')],
      [bi('24\u00a0см: 1,2 × 20\u00a0см.', '24\u00a0cm: 1.2 × 20\u00a0cm.'), bi('Длины дерева условные; без масштаба базы они не переводятся в сантиметры, а клапан не может быть длиннее стороны листа.', 'Tree lengths are arbitrary units; without the scale they do not turn into centimetres, and a flap cannot be longer than the side of the sheet.')],
    ),
    ['origami.scale-of-base'],
  ),
  mcq(
    'origami.q.m14-why-circle',
    bi(
      'Почему вокруг кончика клапана длины L нельзя ставить кончик другого клапана ближе, чем на сумму их длин, если оба клапана растут из одной развилки?',
      'Why can the tip of another flap not be placed closer than the sum of their lengths to the tip of a flap of length L, when both flaps grow from one branching?',
    ),
    options(
      [bi('Складывание не увеличивает расстояний между точками бумаги, а в базе кончики этих клапанов, если их развести, разойдутся на сумму длин.', 'Folding never increases distances between points of the paper, and in the base the tips of these flaps, spread apart, are the sum of the lengths apart.'), bi('Расстояние на сложенной модели не больше расстояния на листе, поэтому на листе нужно не меньше.', 'The distance on the folded model is never larger than on the sheet, so the sheet needs at least as much.')],
      [bi('Так клапаны получатся одинаковой толщины.', 'So the flaps come out equally thick.'), bi('Толщина клапана зависит от того, сколько слоёв в него ушло; правило кругов про длину, а не про толщину.', 'A flap’s thickness depends on how many layers went into it; the circle rule is about length, not thickness.')],
      [bi('Иначе бумага порвётся на складке.', 'Otherwise the paper tears at the crease.'), bi('Бумага не рвётся, но клапаны выйдут короче, чем вы задумали.', 'The paper does not tear: the flaps simply come out shorter than you planned.')],
    ),
    ['origami.circle-packing'],
  ),
];

export const circlesLesson: Lesson = {
  id: 'origami.circles',
  block: 'origami',
  title: bi('Каждому лучу — круг', 'A circle for every flap'),
  summary: bi(
    'Складывание не увеличивает расстояний между точками бумаги, поэтому клапану длины L нужна вся бумага в круге радиуса L вокруг его кончика. Клапаны, которые растут из одной развилки, получают круги без перекрытий, и расстановку таких кругов на квадрате называют упаковкой. Масштаб базы показывает, сколько стороны квадрата приходится на единицу длины дерева.',
    'Folding never increases distances between points of the paper, so a flap of length L needs all the paper in a circle of radius L around its tip. Flaps growing from one branching get circles that do not overlap, and an arrangement of such circles on the square is called a packing. The scale of the base shows how much of the square’s side one unit of tree length gets.',
  ),
  introduces: ['origami.circle-packing', 'origami.scale-of-base'],
  uses: ['origami.tree', 'origami.uniaxial-base', 'origami.flap', 'origami.bird-base'],
  tier: 'core',
  minutes: 35,
  sources: src([S.ods, S.algorithm, S.mit6849]),
  sections: [
    text(
      'hook',
      'У вас есть дерево ящерицы и квадрат бумаги. Где на квадрате окажется кончик хвоста, а где кончик левой передней лапы? Если поставить их слишком близко, хвост выйдет коротким, сколько его ни вытягивай; если разбросать все кончики по краям без расчёта, середина листа уйдёт в толстый бесполезный ком. Этот урок даёт правило, которое отвечает на вопрос «где» одним рисунком циркулем.',
      'You have the lizard tree and a square of paper. Where on the square will the tip of the tail be, and where the tip of the left front leg? Put them too close and the tail comes out short however you pull it; scatter the tips over the edges without a plan and the middle of the sheet ends up as a thick, useless lump. This lesson gives a rule that answers the question “where” with one drawing made with compasses.',
      'hook',
    ),
    text(
      'distance',
      'Всё следует из одного наблюдения, которое легко проверить руками. Отметьте на листе две точки и сложите лист как угодно, хоть десять раз. Расстояние между точками на сложенном листе может уменьшиться, если складка легла между ними, но увеличиться не может никогда: бумага не растягивается.\n\nТеперь представьте [[origami.flap|клапан]] длины L. Его кончик — это определённая точка листа, а основание клапана лежит на оси базы на расстоянии L от кончика. Вся бумага, из которой сделан клапан, на сложенной базе находится не дальше L от кончика, а значит, и на развёрнутом листе каждая точка, ушедшая в клапан, лежит не дальше L от точки-кончика. Проведите вокруг кончика круг радиуса L: всё, что нужно клапану, находится в этом круге.',
      'Everything follows from one observation that is easy to check by hand. Mark two points on a sheet and fold the sheet any way you like, even ten times. The distance between the points on the folded sheet may shrink if a crease fell between them, but it can never grow: paper does not stretch.\n\nNow picture a [[origami.flap|flap]] of length L. Its tip is a particular point of the sheet, and the root of the flap lies on the axis of the base at distance L from the tip. All the paper the flap is made of lies within L of the tip on the folded base, and so on the unfolded sheet too, every point that went into the flap lies within L of the tip point. Draw a circle of radius L around the tip: everything the flap needs is inside that circle.',
    ),
    text(
      'packing',
      'Возьмите два клапана, которые растут из одной развилки, длиной L₁ и L₂. Если развести их на базе в стороны, кончики окажутся на расстоянии L₁ + L₂: путь от одного кончика к другому идёт по первому клапану до развилки и дальше по второму. На листе эти кончики должны быть не ближе, иначе складывание увеличило бы расстояние. Значит, круги двух клапанов не перекрываются, а в лучшем случае касаются.\n\nРасстановку таких кругов на квадрате, по одному на каждый лист дерева и без перекрытий, называют [[origami.circle-packing|упаковкой кругов]]. Центр каждого круга — точка бумаги, которая станет кончиком клапана, и центр обязан лежать на листе. Сам круг может выходить за край квадрата: недостающей бумаги клапан не получит, и это его не укоротит, потому что круг описывает границу, а не обязательную площадь.',
      'Take two flaps of lengths L₁ and L₂ that grow from one branching. Spread them apart on the base and their tips are L₁ + L₂ apart: the path from one tip to the other runs along the first flap to the branching and on along the second. On the sheet these tips must be no closer, or folding would have increased a distance. So the circles of the two flaps do not overlap; at best they touch.\n\nAn arrangement of such circles on the square, one for every leaf of the tree and without overlaps, is called a [[origami.circle-packing|circle packing]]. The centre of each circle is the point of the paper that becomes the tip of a flap, and the centre must lie on the sheet. The circle itself may overhang the edge of the square: the flap simply does not get the missing paper, and that does not shorten it, because the circle describes a bound, not an area the flap must have.',
    ),
    text(
      'scale',
      'Длины дерева условные: нога может быть «1,2», а хвост «2», и квадрат об этих единицах ничего не знает. Чтобы перейти к бумаге, все длины умножают на одно число m, [[origami.scale-of-base|масштаб базы]]: палочка длины 1 становится клапаном длины m в долях стороны квадрата. Условие упаковки для любых двух листей i и j записывается тогда одной строкой: расстояние между их центрами на листе не меньше m, умноженного на длину пути между ними по дереву.\n\nЧем больше масштаб, тем длиннее клапаны и тем крупнее выйдет модель из того же листа, поэтому проектировщик ищет расстановку с наибольшим m. Для заданной расстановки масштаб считается легко: для каждой пары листьев разделите расстояние на листе на длину пути и возьмите наименьшее из этих чисел. Пара, на которой достигается минимум, и есть та, что мешает увеличить базу.',
      'Tree lengths are arbitrary: a leg may be “1.2” and the tail “2”, and the square knows nothing about these units. To get to the paper, all lengths are multiplied by one number m, the [[origami.scale-of-base|scale of the base]]: a stick of length 1 becomes a flap of length m, measured in sides of the square. The packing condition for any two leaves i and j then fits in one line: the distance between their centres on the sheet is at least m times the length of the path between them along the tree.\n\nThe larger the scale, the longer the flaps and the bigger the model from the same sheet, so the designer looks for the arrangement with the largest m. For a given arrangement the scale is easy to compute: for every pair of leaves divide the distance on the sheet by the length of the path and take the smallest of these numbers. The pair that gives the minimum is the one that keeps the base from growing.',
    ),
    ...design(
      'look-bird',
      { mode: 'circles', preset: 'star4', placement: STAR4_CORNERS },
      bi(
        'Начнём с базы, которую вы уже складывали. У «птицы» четыре клапана одной длины из одной развилки, и на модели их круги стоят в углах квадрата. Посмотрите, какой получился масштаб, затем сдвиньте один круг к центру и проследите, как падает масштаб и какие круги начинают перекрываться.',
        'Start with a base you have already folded. The [[origami.bird-base|bird base]] has four flaps of equal length from one branching, and in the model their circles stand in the corners of the square. See what scale you get, then move one circle towards the centre and watch the scale fall and which circles start to overlap.',
      ),
      bi(
        'Перетаскивайте центры кругов мышью или пальцем; центр не выходит за край листа. Число «Масштаб» вверху пересчитывается при каждом движении. Перекрытые пары кругов краснеют, касающиеся соединяются тонкой линией. Кнопка «Подобрать» ищет расстановку с наибольшим масштабом, кнопка «Сбросить» возвращает исходную.',
        'Drag the circle centres with the mouse or a finger; a centre cannot leave the sheet. The “Scale” number at the top is recomputed with every move. Overlapping pairs of circles turn red, touching ones are joined by a thin line. The “Fit” button searches for the arrangement with the largest scale, the “Reset” button brings the starting one back.',
      ),
    ),
    text(
      'bird-why',
      'В углах четыре круга касаются соседей, а у противоположных углов остаётся запас. Масштаб 0,5 значит, что каждый клапан длиной в половину стороны квадрата, и это совпадает с тем, что вы знаете о журавле: кончики клапанов «птицы» — четыре угла листа, а клапан тянется от угла до центра стороны. Метод кругов здесь ничего нового не открыл, зато показал, почему журавлиная база устроена так и почему лучше её из квадрата не выжать.',
      'In the corners the four circles touch their neighbours, and opposite corners keep some room. A scale of 0.5 means each flap is half the square’s side long, and that agrees with what you know about the crane: the tips of the bird base’s flaps are the four corners of the sheet, and each flap runs from a corner to the middle of a side. The circle method has not discovered anything new here, but it has shown why the bird base is built this way and why nothing better can be squeezed out of the square.',
    ),
    ...design(
      'try-five',
      {
        mode: 'circles',
        preset: 'star5',
        lockTree: true,
        task: {
          kind: 'pack',
          id: 'origami.m14.pack-star5',
          prompt: bi('Расставьте пять кругов одинаковых клапанов так, чтобы масштаб был не меньше 0,35.', 'Place the five circles of equal flaps so that the scale is at least 0.35.'),
          tree: STAR5,
          minScale: 0.35,
        },
      },
      bi(
        'Теперь пять одинаковых клапанов из одной точки, например морская звезда. Пятый круг в углах не поместится, и придётся искать для него другое место. Попробуйте найти расстановку сами, прежде чем нажимать «Подобрать».',
        'Now five equal flaps from one point, a starfish for example. The fifth circle will not fit in a corner, and you will have to find another place for it. Try to find an arrangement yourself before pressing “Fit”.',
      ),
      bi(
        'Те же действия: перетаскивайте центры, следите за числом «Масштаб» и красными парами. Задача решена, как только масштаб достигнет 0,35 и ни одна пара кругов не перекрывается.',
        'The same actions: drag the centres and watch the “Scale” number and the red pairs. The task is solved as soon as the scale reaches 0.35 and no pair of circles overlaps.',
      ),
      'try',
    ),
    text(
      'five-why',
      'Четыре круга в углах и пятый в центре дают масштаб √2/4, около 0,354: расстояние от центра до угла равно половине диагонали, а путь между любыми двумя клапанами — две единицы. Пятый клапан вырастет не из угла и не из края, а из середины листа, и в следующих уроках вы увидите, что такие срединные клапаны встречаются в базах сложных моделей сплошь и рядом.',
      'Four circles in the corners and the fifth in the centre give a scale of √2/4, about 0.354: the distance from the centre to a corner is half the diagonal, and the path between any two flaps is two units. The fifth flap will grow not from a corner or an edge but from the middle of the sheet, and in the next lessons you will see that such middle flaps are common in the bases of complex models.',
    ),
    ...more(
      text(
        'more-hard',
        'Задача найти наибольший масштаб для заданного дерева — задача оптимизации с ограничениями, по паре на каждые два листа. Для одинаковых клапанов из одной точки она совпадает со старой математической задачей о том, как разместить n точек в квадрате так, чтобы наименьшее расстояние между ними было наибольшим. Для небольших n ответы известны точно, для больших их находят численно, и программы проектирования решают задачу так же, численно (Demaine, O’Rourke, гл. 16).',
        'Finding the largest scale for a given tree is an optimisation problem with constraints, one for every two leaves. For equal flaps from one point it coincides with an old mathematical problem: how to place n points in a square so that the smallest distance between them is as large as possible. For small n the answers are known exactly; for large n they are found numerically, and design programs solve the problem the same way, numerically (Demaine, O’Rourke, ch. 16).',
      ),
    ),
    quiz('quiz', 'origami.q.m14-why-circle', 'origami.q.m14-flap-length'),
    note(
      'summary',
      'Складывание не увеличивает расстояний на бумаге, поэтому клапану длины L нужна бумага в круге радиуса L вокруг его кончика, а кончики двух клапанов из одной развилки на листе не ближе суммы их длин. Расстановка кругов без перекрытий называется упаковкой; центры лежат на листе, круги могут выходить за край. Масштаб базы — наименьшее отношение расстояния на листе к пути по дереву, и проектировщик ищет расстановку, где он наибольший.',
      'Folding does not increase distances on paper, so a flap of length L needs the paper in a circle of radius L around its tip, and the tips of two flaps from one branching are no closer on the sheet than the sum of their lengths. An arrangement of circles without overlaps is a packing; the centres lie on the sheet, the circles may overhang the edge. The scale of the base is the smallest ratio of the distance on the sheet to the path along the tree, and the designer looks for the arrangement where it is largest.',
    ),
  ],
};
