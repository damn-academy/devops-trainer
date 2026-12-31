// Lesson origami.trisection «Трисекция угла» (plan §7, module 13, lesson 4).
// The case: a nine-pointed star needs 40°, a third of 120°, which the
// compass cannot give. Abe's method (reported 1980): two parallel folds, one
// O6 fold, and the perpendicular from the corner to it; the proof by two
// congruent right triangles and one equidistant point; three tasks.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, mcq, opts, quiz, txt } from './shared';
import { TRISECTION_TASKS } from './tasks';

export const TRISECTION_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.abe-order',
    kind: 'order',
    prompt: bi('Расставьте шаги трисекции по Абэ в правильном порядке', 'Put the steps of Abe’s trisection in the right order'),
    steps: [
      { id: 'l1', text: bi('Сложить горизонтальную складку l1', 'Make the horizontal fold l1') },
      { id: 'l2', text: bi('Положить нижний край на l1, чтобы получить l2 посередине', 'Lay the bottom edge on l1 to get l2 halfway') },
      { id: 'o6', text: bi('Складкой О6 положить угол на l2, а точку l1 на левом крае на линию g', 'With an O6 fold lay the corner on l2 and the point of l1 on the left edge on line g') },
      { id: 'perp', text: bi('Провести через угол перпендикуляр к складке Абэ', 'Make the fold through the corner perpendicular to Abe’s fold') },
    ],
    concepts: ['origami.angle-trisection'],
  },
  mcq(
    'origami.q.abe-why-half',
    bi('Почему складка l2 должна лежать посередине между нижним краем и l1?', 'Why must the fold l2 lie exactly halfway between the bottom edge and l1?'),
    opts(
      bi('Тогда образ точки на l2 — середина отрезка между образами угла и точки на l1, и треугольники в доказательстве получаются равными', 'Then the image of the point on l2 is the midpoint between the images of the corner and of the point on l1, and the triangles of the proof come out congruent'),
      [bi('Иначе у операции О6 не будет решений', 'Otherwise operation O6 has no solutions'), bi('Решения у О6 есть и при другой высоте l2, но линия через образ угла уже не делит угол на равные части.', 'O6 has solutions for other heights of l2 too, but the line through the corner’s image no longer divides the angle equally.')],
      [bi('Так проще складывать руками: полосу между l1 и нижним краем делят пополам одной складкой, а на сам результат трисекции это никак не влияет', 'It is easier to fold by hand: the strip between l1 and the bottom edge is halved with one fold, and it has no effect at all on the final result of the trisection'), bi('Влияет: доказательство опирается на то, что расстояния от угла до l2 и от l2 до l1 равны.', 'It does: the proof rests on the distances from the corner to l2 and from l2 to l1 being equal.')],
    ),
    ['origami.angle-trisection'],
  ),
];

export const trisection: Lesson = {
  id: 'origami.trisection',
  block: 'origami',
  title: bi('Трисекция угла: способ Абэ', 'Angle trisection: Abe’s method'),
  summary: bi(
    'Хисаси Абэ нашёл складку, которая делит любой острый угол на три равные части. Урок разбирает способ по шагам, доказывает его и предлагает разделить на три углы в 75°, 60° и 54°.',
    'Hisashi Abe found a fold that divides any acute angle into three equal parts. The lesson goes through the method step by step, proves it and asks you to trisect angles of 75°, 60° and 54°.',
  ),
  introduces: ['origami.angle-trisection'],
  uses: ['origami.o6', 'origami.o4', 'origami.ruler-compass-limits'],
  tier: 'core',
  minutes: 30,
  sources: src13([S13.mathFolding, S13.trisection, S13.hull], [S13.ruMathFolding, S13.ruTrisection, S13.mathFolding]),
  sections: [
    txt(
      'hook',
      'Чтобы вырезать снежинку с девятью лучами или сложить звезду с девятью концами, нужен угол в 40°, то есть треть от 120°. Угол в 120° циркуль даёт сразу, а его треть циркулю и линейке недоступна: если бы циркуль строил 40°, делением пополам он построил бы и 20°, а в прошлом уроке вы узнали, что это невозможно. Бумаге хватает четырёх складок. Способ нашёл Хисаси Абэ, о нём сообщили в 1980 году, и он работает для любого острого угла.',
      'To cut a snowflake with nine rays or fold a nine-pointed star you need a 40° angle, a third of 120°. The compass gives 120° at once, but its third is beyond compass and straightedge: if the compass built 40°, halving would give it 20°, which the previous lesson showed impossible. Paper needs four folds. The method was found by Hisashi Abe and reported in 1980, and it works for any acute angle.',
      'hook',
    ),
    txt(
      'method',
      'Пусть вершина угла θ, который нужно разделить, совпадает с левым нижним углом листа, обозначим эту точку O: одна его сторона — нижний край, другая — линия g. Способ Абэ состоит из четырёх складок.\n\n1. Сложите горизонтальную складку l1 на любой высоте, например посередине листа.\n2. Положите нижний край на l1: получится складка l2 посередине между ними.\n3. Отметьте точку P, где l1 пересекает левый край. Теперь сделайте складку, которая одновременно кладёт угол O на l2 и точку P на линию g. Это операция О6, и у неё может быть до трёх решений; нужно то, при котором P ложится на g внутри листа.\n4. Проведите через O складку, перпендикулярную складке Абэ. Она проходит через образ угла O′ и отсекает от угла θ треть у нижнего края.\n\nЧетвёртая складка — та самая линия OO′, которую в бумажной версии способа проводят через сложенный угол. Перпендикуляр из O к линии сгиба всегда проходит через образ O, потому что линия сгиба — серединный перпендикуляр к отрезку OO′.',
      'Let the vertex of the angle θ to be divided be the bottom left corner of the sheet, call it O: one side is the bottom edge, the other is the line g. Abe’s method consists of four folds.\n\n1. Make a horizontal fold l1 at any height, for example in the middle of the sheet.\n2. Lay the bottom edge on l1: this gives the fold l2 exactly halfway between them.\n3. Mark the point P where l1 crosses the left edge. Now make the fold that lays the corner O on l2 and, at the same time, the point P on line g. This is operation O6, and it can have up to three solutions; you need the one where P lands on g inside the sheet.\n4. Make the fold through O perpendicular to Abe’s fold. It passes through the corner’s image O′ and cuts off exactly a third of the angle θ next to the bottom edge.\n\nThe fourth fold is the very line OO′ that the paper version of the method draws through the folded corner. The perpendicular from O to the fold line always passes through the image of O, because the fold line is the perpendicular bisector of OO′.',
      'explain',
      bi('Четыре складки способа Абэ', 'The four folds of Abe’s method'),
    ),
    txt(
      'proof',
      'Почему угол делится на три равные части? Обозначим через Q точку, где l2 пересекает левый край, и через P′, Q′, O′ образы точек P, Q, O после складки Абэ. Точки O, Q и P лежали на левом крае, причём Q посередине между O и P; складка сохраняет расстояния, поэтому P′, Q′ и O′ лежат на одной прямой и Q′ — середина отрезка O′P′.\n\nДалее, O′ лежит на l2. Складка — это отражение, а отражение, применённое дважды, возвращает всё на место, поэтому сама точка O лежит на образе линии l2. Линия l2 перпендикулярна левому краю и проходит через Q, значит её образ перпендикулярен O′P′ и проходит через Q′. Получается, что отрезок OQ′ перпендикулярен O′P′ и делит его пополам. Прямоугольные треугольники OQ′O′ и OQ′P′ равны по двум катетам, и луч OQ′ делит угол O′OP′ пополам.\n\nОсталось сравнить первую треть с остальными. Точка O′ лежит на l2, то есть на расстоянии OQ от нижнего края. До прямой OQ′ от O′ столько же: перпендикуляр из O′ на эту прямую — отрезок O′Q′, а он равен OQ. Точка, одинаково удалённая от двух сторон угла, лежит на его биссектрисе, поэтому луч OO′ делит пополам угол между нижним краем и OQ′. Три угла — между нижним краем и OO′, между OO′ и OQ′, между OQ′ и g — равны, и каждый составляет треть угла θ.',
      'Why is the angle divided into three equal parts? Let Q be the point where l2 crosses the left edge, and let P′, Q′, O′ be the images of P, Q, O after Abe’s fold. The points O, Q and P lay on the left edge, with Q halfway between O and P; a fold keeps distances, so P′, Q′ and O′ lie on one line, and Q′ is the midpoint of O′P′.\n\nNext, O′ lies on l2. A fold is a reflection, and a reflection applied twice puts everything back, so the point O itself lies on the image of the line l2. The line l2 is perpendicular to the left edge and passes through Q, so its image is perpendicular to O′P′ and passes through Q′. So the segment OQ′ is perpendicular to O′P′ and bisects it. The right triangles OQ′O′ and OQ′P′ are congruent by two legs, and the ray OQ′ bisects the angle O′OP′.\n\nIt remains to compare the first third with the others. The point O′ lies on l2, that is, at distance OQ from the bottom edge. Its distance to the line OQ′ is the same: the perpendicular from O′ to that line is the segment O′Q′, and it equals OQ. A point equally far from the two sides of an angle lies on its bisector, so the ray OO′ bisects the angle between the bottom edge and OQ′. The three angles, between the bottom edge and OO′, between OO′ and OQ′, and between OQ′ and g, are equal, and each is a third of θ.',
      'explain',
      bi('Доказательство', 'The proof'),
    ),
    howto(
      'howto-tasks',
      'В первой задаче складки l1 и l2 уже сделаны, и остаются складка Абэ и перпендикуляр. Во второй и третьей вы складываете всё сами. Когда вы выбираете операцию О6, движок рисует все решения, а их бывает до трёх; наведите указатель на каждое и посмотрите, куда попадает точка P, прежде чем выбрать.',
      'In the first task the folds l1 and l2 are already made, and Abe’s fold and the perpendicular remain. In the second and third you fold everything yourself. When you choose operation O6, the engine draws all the solutions, of which there can be up to three; hover over each and see where the point P lands before you choose.',
    ),
    construct('tasks', TRISECTION_TASKS),
    quiz('quiz', TRISECTION_QUIZ.map((q) => q.id)),
    txt(
      'next',
      'Способ Абэ решил первую из древних задач одной кубической складкой. Вторая задача, удвоение куба, тоже сводится к кубическому уравнению, и для неё есть своя складка.',
      'Abe’s method solved the first of the ancient problems with one cubic fold. The second problem, doubling the cube, also comes down to a cubic equation, and it has a fold of its own.',
      'exit',
    ),
  ],
};
