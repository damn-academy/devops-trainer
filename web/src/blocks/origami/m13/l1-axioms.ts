// Lesson origami.axioms «Семь операций» (plan §7, module 13, lesson 1).
// The case: every landmark fold of the course so far was one of seven
// alignments. The lesson names them as operations O1–O7, lets the learner
// try each on a free sheet, tells who found them and why the list is
// complete, then gives one construction task per operation.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, mcq, more, opts, playground, quiz, txt } from './shared';
import { AXIOM_TASKS } from './tasks';

export const AXIOMS_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.axioms-match',
    kind: 'match',
    prompt: bi('Сопоставьте движение рук с операцией, которую оно выполняет', 'Match each movement of the hands with the operation it performs'),
    pairs: [
      { id: 'o1', left: bi('сложить лист по линии через два угла', 'fold the sheet along the line through two corners'), right: bi('О1', 'O1') },
      { id: 'o2', left: bi('положить один угол на другой и прогладить', 'lay one corner on another and crease'), right: bi('О2', 'O2') },
      { id: 'o3', left: bi('положить край на диагональ', 'lay an edge on the diagonal'), right: bi('О3', 'O3') },
      { id: 'o4', left: bi('сложить край сам на себя так, чтобы сгиб прошёл через отметку', 'fold an edge onto itself so that the crease passes through a mark'), right: bi('О4', 'O4') },
      { id: 'o6', left: bi('одновременно положить две точки на две линии', 'lay two points on two lines at the same time'), right: bi('О6', 'O6') },
    ],
    concepts: ['origami.o1', 'origami.o2', 'origami.o3', 'origami.o4', 'origami.o6'],
  },
  mcq(
    'origami.q.axioms-o5-none',
    bi(
      'На чистом листе вы выбрали операцию О5: складка должна пройти через левый нижний угол и положить точку левого края на высоте 1/4 стороны на правый край. Сколько складок предложит движок?',
      'On a blank sheet you chose operation O5: the fold must pass through the bottom left corner and lay the point of the left edge at a height of 1/4 of the side onto the right edge. How many folds will the engine offer?',
    ),
    opts(
      bi('Ни одной: точка может лечь только на окружность радиусом 1/4 с центром в углу, а эта окружность до правого края не достаёт', 'None: the point can only land on the circle of radius 1/4 centred at the corner, and that circle does not reach the right edge'),
      [bi('Одну: складка через угол всегда единственна', 'One: a fold through a corner is always unique'), bi('Через угол проходит сколько угодно складок. Условие «положить точку на край» оставляет из них только те, при которых образ точки лежит и на окружности, и на крае, а здесь таких точек нет.', 'Any number of folds pass through a corner. The condition «lay the point on the edge» keeps only those for which the image of the point lies both on the circle and on the edge, and here there are no such points.')],
      [bi('Две, по одной на каждую точку пересечения окружности с краем', 'Two, one for each point where the circle meets the edge'), bi('Две точки пересечения бывают, когда радиус больше расстояния от центра до прямой. Здесь радиус равен 1/4 стороны, а до правого края целая сторона.', 'There are two crossing points when the radius is larger than the distance from the centre to the line. Here the radius is 1/4 of the side, while the right edge is a whole side away.')],
      [bi('До трёх, как у О6', 'Up to three, as with O6'), bi('Три решения бывают только у О6, где точек и линий по две. У О5 решений не больше двух, потому что окружность пересекает прямую не больше чем в двух точках.', 'Three solutions occur only with O6, which has two points and two lines. O5 has at most two solutions, because a circle meets a line in at most two points.')],
    ),
    ['origami.o5'],
    bi('Складка через угол не меняет расстояний до него, поэтому точка, которая была в 1/4 стороны от угла, после складки окажется на том же расстоянии. Правый край отстоит от угла на целую сторону, и движок сообщит, что решения внутри листа нет.', 'A fold through the corner keeps distances to it, so the point that was 1/4 of the side away from the corner stays that far after the fold. The right edge is a whole side away from the corner, and the engine reports that there is no solution inside the sheet.'),
  ),
];

export const axioms: Lesson = {
  id: 'origami.axioms',
  block: 'origami',
  title: bi('Семь операций: из чего складывается любая точная складка', 'Seven operations: what every precise fold is made of'),
  summary: bi(
    'Любую складку, которую можно точно задать совмещением точек и линий листа, даёт одна из семи операций Худзиты — Жюстена. Урок называет их, даёт попробовать каждую на виртуальном листе и рассказывает, почему других нет.',
    'Every fold that can be fixed precisely by aligning points and lines of the sheet comes from one of the seven Huzita–Justin operations. The lesson names them, lets you try each on a virtual sheet and explains why there are no others.',
  ),
  introduces: ['origami.huzita-justin', 'origami.o1', 'origami.o2', 'origami.o3', 'origami.o4', 'origami.o5', 'origami.o6', 'origami.o7'],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources: src13([S13.hhAxioms, S13.lang, S13.mathFolding, S13.hull], [S13.ruMathFolding, S13.ruHuzita, S13.hhAxioms, S13.lang]),
  sections: [
    txt(
      'hook',
      'Вспомните первую складку журавля. Вы положили один угол квадрата на противоположный и прогладили: получилась диагональ. Затем вы клали края на эту диагональ, совмещали углы с серединами сторон, складывали край сам на себя. Ни разу вы не мерили линейкой, и всё же каждая линия ложилась туда, где её ждала схема. Причина в том, что каждая такая складка задана однозначно: стоит назвать, какие точки и линии листа совмещаются, и линия сгиба определена.\n\nВ этом модуле вы посмотрите на складки как на построения, вроде построений циркулем и линейкой из школьной геометрии. Способов задать одну складку совмещениями всего семь, и вы уже пользовались почти всеми. А один из них, шестой, умеет то, чего циркуль и линейка не умеют в принципе: делить любой угол на три равные части и строить кубический корень из двух. К концу модуля вы сделаете и то и другое на виртуальном листе, а затем построите правильный семиугольник.',
      'Remember the first fold of the crane. You laid one corner of the square on the opposite one and creased: that gave the diagonal. Then you laid edges on that diagonal, brought corners to the middles of sides, folded an edge onto itself. You never measured with a ruler, and still every line landed where the diagram expected it. The reason is that each such fold is fixed uniquely: name which points and lines of the sheet are brought together, and the fold line is determined.\n\nIn this module you will look at folds as constructions, like the compass-and-straightedge constructions of school geometry. It turns out there are exactly seven ways to fix one fold by alignments, and you have already used almost all of them. One of them, the sixth, does what compass and straightedge cannot do in principle: divide any angle into three equal parts and construct the cube root of two. By the end of the module you will do both on a virtual sheet, and then construct a regular heptagon.',
      'hook',
    ),
    txt(
      'seven',
      'Построение складыванием идёт по простым правилам. На листе есть точки, которые мы уже знаем: углы и точки пересечения линий. Есть линии: края листа и складки, сделанные раньше. Новая складка допускается, только если она однозначно задана совмещением этих точек и линий, а после неё лист разворачивают, так что на нём остаётся ещё одна линия и новые точки пересечения, и при этом ничего не измеряют линейкой.\n\nСовмещений, которые задают одну складку, семь. Их называют [[origami.huzita-justin|операциями Худзиты — Жюстена]] и нумеруют так:\n\n- [[origami.o1|О1]]: складка проходит через две точки;\n- [[origami.o2|О2]]: складка кладёт одну точку на другую;\n- [[origami.o3|О3]]: складка кладёт одну линию на другую;\n- [[origami.o4|О4]]: складка проходит через точку перпендикулярно линии;\n- [[origami.o5|О5]]: складка проходит через точку q и кладёт точку p на линию;\n- [[origami.o6|О6]]: складка кладёт точку p1 на линию l1 и одновременно точку p2 на линию l2;\n- [[origami.o7|О7]]: складка кладёт точку на одну линию и перпендикулярна другой линии.\n\nОперации О1, О2 и О4 дают по одной складке, а О3 одну или две, по одной на каждую биссектрису угла между линиями. У О5 решений не больше двух, у О7 не больше одного, а у О6 до трёх. Это различие окажется главным во всём модуле.',
      'A construction by folding follows simple rules. The sheet has points we already know: the corners and the crossings of lines. It has lines: the edges and the folds made earlier. A new fold is allowed only if it is fixed uniquely by aligning those points and lines, and after it the sheet is unfolded, so it gains one more line and new crossings. Nothing is measured; everything is constructed.\n\nThere are seven alignments that fix one fold. They are called the [[origami.huzita-justin|Huzita–Justin operations]] and numbered like this:\n\n- [[origami.o1|O1]]: the fold passes through two points;\n- [[origami.o2|O2]]: the fold lays one point on another;\n- [[origami.o3|O3]]: the fold lays one line on another;\n- [[origami.o4|O4]]: the fold passes through a point perpendicular to a line;\n- [[origami.o5|O5]]: the fold passes through a point q and lays a point p on a line;\n- [[origami.o6|O6]]: the fold lays a point p1 on a line l1 and, at the same time, a point p2 on a line l2;\n- [[origami.o7|O7]]: the fold lays a point on one line and is perpendicular to another line.\n\nOperations O1, O2 and O4 give one fold each, and O3 gives one or two, one for each bisector of the angle between the lines. O5 has at most two solutions, O7 at most one, and O6 up to three. This difference will turn out to be the main point of the whole module.',
      'explain',
      bi('Семь способов задать одну складку', 'Seven ways to fix one fold'),
    ),
    txt(
      'crane',
      'Посмотрите теперь на начало журавля глазами геометра. Диагональ квадрата — это О1 через два угла или, что то же самое, О2, которая кладёт угол на противоположный. Форма «воздушный змей» получается, когда два края кладут на диагональ: это две операции О3. Совместить концы стороны, чтобы найти её середину, значит выполнить О2, а сложить край сам на себя так, чтобы сгиб прошёл через отметку, значит выполнить О4. Так что первые три-четыре операции вы делаете с первого урока, только без названий.',
      'Now look at the start of the crane with a geometer’s eye. The diagonal of the square is O1 through two corners or, which is the same, O2 laying a corner on the opposite one. The kite base comes from laying two edges on the diagonal: two O3 operations. Bringing the ends of a side together to find its middle is O2, and folding an edge onto itself so that the crease passes through a mark is O4. So you have done the first three or four operations since the first lesson, only without names.',
    ),
    howto(
      'howto-free',
      'Выберите операцию на панели над листом и щёлкайте по очереди точки и линии, которые она совмещает; если решений несколько, движок покажет их все, и вы выберете нужное. Кнопка «Отменить» убирает последнюю складку, а «Начать заново» возвращает чистый лист. Попробуйте все семь операций и посмотрите, сколько решений даёт каждая, особенно О5 и О6.',
      'Choose an operation on the bar above the sheet and click, one after another, the points and lines it aligns; if there are several solutions, the engine shows them all and you pick the one you need. «Undo» removes the last fold, and «Start over» brings back a blank sheet. Try all seven operations and see how many solutions each gives, especially O5 and O6.',
    ),
    playground('free'),
    txt(
      'history',
      'Список из семи операций появился поздно. Французский математик и мастер оригами Жак Жюстен перечислил все семь сочетаний в 1986 году, но его работу почти не заметили. В 1989 году японо-итальянский математик Хумиаки Худзита независимо описал первые шесть и представил их на первой конференции по науке оригами, и в литературе за ними закрепилось его имя. Седьмую операцию в начале 2000-х снова открыл японский мастер Косиро Хатори, поэтому в английских текстах их называют то аксиомами Худзиты — Хатори, то аксиомами Худзиты — Жюстена. Роберт Ланг доказал, что список полон: любая складка, которую задают совмещением точек и линий, совпадает с одной из этих семи.',
      'The list of seven operations came late. The French mathematician and folder Jacques Justin listed all seven combinations in 1986, but his work went almost unnoticed. In 1989 the Japanese-Italian mathematician Humiaki Huzita independently described the first six and presented them at the first conference on origami science, and his name stuck to them in the literature. The seventh operation was rediscovered in the early 2000s by the Japanese folder Koshiro Hatori, so English texts call them now the Huzita–Hatori axioms, now the Huzita–Justin axioms. Robert Lang proved that the list is complete: any fold fixed by aligning points and lines coincides with one of these seven.',
      'explain',
      bi('Кто нашёл семь операций', 'Who found the seven operations'),
    ),
    more(
      'why-unique',
      'Почему складка однозначна? Сгиб — это зеркальное отражение половины листа относительно линии сгиба. Если складка кладёт точку p на точку q, линия сгиба состоит из точек, одинаково удалённых от p и q, а такая линия одна: серединный перпендикуляр. Если складка проходит через точку q, она не меняет расстояний до q, поэтому образ любой точки p лежит на окружности с центром в q. Отсюда видно, почему у О5 не больше двух решений: окружность пересекает прямую самое большее в двух точках. Множество складок, которые кладут точку на линию, устроено сложнее: все они касаются параболы, у которой эта точка — фокус, а линия — директриса. Операция О6 ищет общую касательную двух парабол, и таких касательных бывает до трёх.',
      'Why is a fold unique? A fold is a mirror reflection of half the sheet in the fold line. If the fold lays a point p on a point q, the fold line consists of the points equally far from p and q, and there is only one such line: the perpendicular bisector. If the fold passes through a point q, it keeps distances to q, so the image of any point p lies on the circle centred at q. This shows why O5 has at most two solutions: a circle meets a line in at most two points. The set of folds that lay a point on a line is more complex: all of them are tangent to the parabola whose focus is that point and whose directrix is that line. Operation O6 looks for a common tangent of two parabolas, and there can be up to three such tangents.',
      bi('Почему решений столько, сколько есть', 'Why the number of solutions is what it is'),
    ),
    howto(
      'howto-tasks',
      'Дальше семь задач, по одной на каждую операцию. Цель задачи показана на листе бледным контуром: линия или точка, которую нужно получить. Задача засчитывается, как только цель появилась на листе, каким бы путём вы к ней ни пришли; число складок сравнивается с эталонным решением. В некоторых задачах доступны не все операции, и панель показывает только разрешённые.',
      'Next come seven tasks, one per operation. The goal of each task is shown on the sheet as a pale outline: the line or point to obtain. The task counts as soon as the goal appears on the sheet, whichever way you get there; the number of folds is compared with the reference solution. In some tasks not every operation is available, and the bar shows only the allowed ones.',
    ),
    construct('tasks', AXIOM_TASKS),
    quiz('quiz', AXIOMS_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Вы видели, что О5 работает как циркуль: она находит, где окружность пересекает прямую. В следующем уроке операции понадобятся для практической задачи, с которой сталкивается каждый, кто складывает коробки и тесселяции: как без линейки разделить сторону на три, пять или семь равных частей.',
      'You have seen that O5 works like a compass: it finds where a circle meets a line. In the next lesson the operations serve a practical problem that everyone who folds boxes and tessellations meets: how to divide a side into three, five or seven equal parts without a ruler.',
      'exit',
    ),
  ],
};
