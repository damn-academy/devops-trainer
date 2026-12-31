// Module 16, lesson 1 «Теорема об одном разрезе». The learner already cut a
// star with one snip in module 4 by folding along symmetry lines. Here the
// question becomes general: which shapes can be cut out with one straight
// cut? The answer is the fold-and-cut theorem (Demaine, Demaine, Lubiw 1998),
// shown through its straight-skeleton proof on the living model fold.design
// in mode cut; the disk-packing proof goes into «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { design, mcq, more, note, options, quiz, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const FOLD_CUT_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m16-skeleton-triangle',
    bi(
      'Вы хотите вырезать одним разрезом треугольник из середины квадратного листа. Где сходятся линии прямого скелета этого треугольника?',
      'You want to cut a triangle out of the middle of a square sheet with one cut. Where do the lines of this triangle’s straight skeleton meet?',
    ),
    options(
      [bi('В центре вписанной окружности, где пересекаются биссектрисы углов.', 'At the centre of the inscribed circle, where the angle bisectors cross.'), bi('Стороны треугольника сдвигаются внутрь с одной скоростью, его вершины идут по биссектрисам и встречаются в точке, равноудалённой от всех трёх сторон, то есть в центре вписанной окружности.', 'The sides of the triangle move inwards at one speed, its vertices travel along the bisectors and meet at the point equally far from all three sides, that is, at the centre of the inscribed circle.')],
      [bi('В точке пересечения медиан.', 'At the point where the medians cross.'), bi('Медианы соединяют вершины с серединами сторон и не связаны со сдвигом сторон. Точка, к которой стягивается треугольник, одинаково удалена от всех сторон, а это свойство центра вписанной окружности.', 'Medians join vertices to the midpoints of sides and have nothing to do with moving the sides. The point the triangle shrinks to is equally far from all sides, and that is a property of the centre of the inscribed circle.')],
      [bi('В центре описанной окружности, где пересекаются серединные перпендикуляры.', 'At the centre of the circumscribed circle, where the perpendicular bisectors cross.'), bi('Центр описанной окружности одинаково удалён от вершин, а скелет строят из сдвига сторон, поэтому важна равная удалённость от сторон.', 'The centre of the circumscribed circle is equally far from the vertices, while the skeleton is built by moving the sides, so what matters is being equally far from the sides.')],
    ),
    ['origami.straight-skeleton'],
  ),
  mcq(
    'origami.q.m16-theorem-scope',
    bi(
      'Подруга просит вырезать одним разрезом надпись из прямых линий: букву «Н» и рядом квадрат с квадратным окном внутри. Что говорит об этом теорема об одном разрезе?',
      'A friend asks you to cut out a lettering made of straight lines with one cut: the letter H and beside it a square with a square window inside. What does the fold-and-cut theorem say about this?',
    ),
    options(
      [bi('Это возможно: теорема разрешает любой набор прямых отрезков, в том числе несколько фигур и фигуры с дырами.', 'It is possible: the theorem allows any set of straight segments, including several shapes and shapes with holes.'), bi('Теорема говорит о любом конечном наборе отрезков на плоскости, поэтому подходят и невыпуклая буква, и вложенные квадраты.', 'The theorem speaks of any finite set of segments in the plane, so both the nonconvex letter and the nested squares qualify.')],
      [bi('Только квадрат: одним разрезом получаются лишь выпуклые фигуры.', 'Only the square: one cut gives convex shapes only.'), bi('Выпуклость не нужна: прямой скелет строится и для невыпуклых многоугольников, а складки в его доказательстве укладывают на одну прямую стороны любой формы.', 'Convexity is not needed: the straight skeleton is built for nonconvex polygons too, and the creases of the proof bring the sides of any shape onto one line.')],
      [bi('Ни то, ни другое: теорема работает только для одной фигуры без дыр.', 'Neither: the theorem works only for one shape without holes.'), bi('Демейны и Любив доказали теорему для любого рисунка из отрезков, включая несколько многоугольников и многоугольники внутри других.', 'The Demaines and Lubiw proved the theorem for any drawing of segments, including several polygons and polygons inside others.')],
    ),
    ['origami.fold-and-cut-theorem'],
  ),
];

export const foldAndCutLesson: Lesson = {
  id: 'origami.fold-and-cut',
  block: 'origami',
  title: bi('Теорема об одном разрезе', 'The fold-and-cut theorem'),
  summary: bi(
    'Любую фигуру из прямых отрезков можно вырезать одним прямым разрезом, если сначала правильно сложить лист. Урок показывает, откуда берутся нужные складки: из прямого скелета фигуры, который получается, когда все стороны одновременно сдвигаются внутрь, и из перпендикуляров к сторонам.',
    'Any shape made of straight segments can be cut out with one straight cut if the sheet is folded the right way first. The lesson shows where the necessary creases come from: from the shape’s straight skeleton, which appears when all sides move inwards at once, and from perpendiculars to the sides.',
  ),
  introduces: ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
  uses: ['origami.fold-and-cut-practice', 'origami.crease-pattern', 'origami.mv-assignment', 'origami.maekawa', 'origami.kawasaki', 'origami.valley', 'origami.mountain', 'origami.circle-packing', 'origami.molecule'],
  tier: 'core',
  minutes: 35,
  sources: src([S.foldcut, S.ddl98, S.diskPacking, S.skeleton, S.gfa], [S.foldcut, S.ddl98, S.gfa]),
  sections: [
    text(
      'hook',
      'В новогодней мастерской вы складывали квадрат вдоль линий симметрии и одним движением ножниц получали пятиконечную звезду. Звезда симметрична, поэтому её стороны легко совместить: достаточно сложить лист так, чтобы одинаковые лучи легли друг на друга. А если нужна несимметричная фигура, например буква «Г», стрелка или домик с трубой, можно ли и её вырезать одним прямым разрезом? Ответ на этот вопрос дала математика в 1998 году, и он неожиданно прост: можно всегда, для любой фигуры из прямых отрезков.',
      'In the New Year workshop you folded a square along its lines of symmetry and got a five-pointed star with one stroke of the scissors. The star is symmetric, so its sides are easy to bring together: it is enough to fold the sheet so that identical points lie on top of each other. But if the shape you need is not symmetric, say the letter L, an arrow or a house with a chimney, can it also be cut out with one straight cut? Mathematics answered this question in 1998, and the answer is surprisingly simple: it always can, for any shape made of straight segments.',
      'hook',
    ),
    text(
      'history',
      'Задача старше математического ответа почти на три века. Самое раннее известное упоминание нашлось в японской книге головоломок «Вакоку тиэкурабэ» 1721 года: читателю предлагают вырезать одним прямым разрезом фамильный герб из трёх ромбов. В 1873 году американский журнал Harper’s рассказал легенду о том, как Бетси Росс в 1777 году одним разрезом вырезала пятиконечную звезду для первого флага США; правдива ли эта история, неизвестно. Фокусник Гарри Гудини описал такую звезду в книге «Бумажная магия» 1922 года, а иллюзионист Джеральд Лоу в 1955 году показал, как вырезать целые цепочки фигур. Мартин Гарднер, рассказывая об этих фокусах в своей колонке в Scientific American, первым поставил вопрос всерьёз: любой ли многоугольник можно так вырезать?',
      'The problem is almost three centuries older than the mathematical answer. The earliest known mention is in the Japanese puzzle book Wakoku Chiyekurabe of 1721: the reader is asked to cut out a family crest of three rhombi with one straight cut. In 1873 the American magazine Harper’s told the legend of how Betsy Ross cut out a five-pointed star for the first flag of the United States with one snip in 1777; whether the story is true is unknown. The escape artist Harry Houdini described such a star in his book Paper Magic of 1922, and the magician Gerald Loe showed in 1955 how to cut whole chains of shapes. Martin Gardner, writing about these tricks in his Scientific American column, was the first to ask the question seriously: can every polygon be cut out this way?',
      'hook',
    ),
    text(
      'theorem',
      'Ответ дали в 1998 году Эрик Демейн, Мартин Демейн и Анна Любив. [[origami.fold-and-cut-theorem|Теорема об одном разрезе]] утверждает: любой конечный набор прямых отрезков на листе можно получить, если сложить лист плоско и сделать один полный прямой разрез. Под это определение подходит невыпуклый многоугольник, несколько многоугольников сразу, многоугольник с дырой внутри и даже отдельные отрезки, не образующие фигуры.\n\nЧтобы понять, чего требует складывание, представьте результат. После складывания все стороны будущей фигуры должны лечь на одну прямую, по которой пройдут ножницы, и ни один другой участок бумаги не должен попасть на эту прямую, иначе разрез заденет лишнее. Кроме того, внутренность фигуры должна оказаться по одну сторону от линии разреза, а всё остальное по другую, чтобы фигура выпала одним куском. Значит, задача сводится к узору складок: нужно найти такой [[origami.crease-pattern|узор]], сложенный по которому лист выполняет оба условия.',
      'The answer came in 1998 from Erik Demaine, Martin Demaine and Anna Lubiw. The [[origami.fold-and-cut-theorem|fold-and-cut theorem]] states that any finite set of straight segments on a sheet can be produced by folding the sheet flat and making one complete straight cut. A nonconvex polygon fits this definition, as do several polygons at once, a polygon with a hole inside and even separate segments that do not form a shape.\n\nTo see what the folding has to achieve, picture the result. After folding, all sides of the future shape must lie on one line, along which the scissors will go, and no other part of the paper may land on that line, or the cut would catch something extra. Besides, the inside of the shape must end up on one side of the cut line and everything else on the other, so that the shape falls out in one piece. So the problem comes down to a crease pattern: we need a [[origami.crease-pattern|pattern]] such that the sheet folded along it meets both conditions.',
    ),
    text(
      'skeleton',
      'Демейны и Любив строили этот узор из [[origami.straight-skeleton|прямого скелета]] фигуры. Представьте, что все стороны многоугольника одновременно начинают двигаться внутрь с одной скоростью и остаются параллельными себе, как берег пруда, который равномерно заливает вода. Вершины многоугольника при этом идут по биссектрисам своих углов. Стороны укорачиваются, и когда какая-то из них стягивается в точку, две соседние вершины встречаются и дальше идут вместе. У невыпуклой фигуры бывает и другое событие: вершина угла больше 180° упирается в противоположную сторону, и фигура распадается на две части, которые сжимаются дальше по отдельности. Следы, которые оставили вершины, и есть прямой скелет.\n\nУ треугольника скелет состоит из трёх биссектрис, которые сходятся в центре вписанной окружности. У прямоугольника вершины сначала идут по биссектрисам под углом 45°, а затем короткие стороны исчезают, и вершины соединяются отрезком вдоль середины прямоугольника. Почему скелет подходит для складок? Каждая его линия делит пополам угол между двумя сторонами фигуры, поэтому, если сложить лист по такой линии, одна сторона ляжет на продолжение другой. Складывая по всем линиям скелета, мы укладываем все стороны на одну прямую.',
      'The Demaines and Lubiw built this pattern from the shape’s [[origami.straight-skeleton|straight skeleton]]. Imagine that all sides of the polygon start moving inwards at the same time and at the same speed and stay parallel to themselves, like the shore of a pond being flooded evenly. The vertices of the polygon travel along the bisectors of their angles. The sides shorten, and when one of them shrinks to a point, its two neighbouring vertices meet and go on together. A nonconvex shape has another kind of event: the vertex of a reflex angle runs into the opposite side, and the shape splits into two parts that go on shrinking separately. The traces the vertices left are the straight skeleton.\n\nThe skeleton of a triangle consists of the three bisectors, which meet at the centre of the inscribed circle. In a rectangle the vertices first travel along the bisectors at 45°, then the short sides vanish and the vertices are joined by a segment along the middle of the rectangle. Why does the skeleton make good creases? Each of its lines halves the angle between two sides of the shape, so if the sheet is folded along such a line, one side lies along the continuation of the other. Folding along all lines of the skeleton, we bring all sides onto one line.',
    ),
    text(
      'perpendiculars',
      'Одного скелета мало: сложить лист только по нему плоско не получится, потому что в вершинах скелета не выполняются условия плоской складываемости, знакомые вам по теоремам Маэкавы и Кавасаки. Поэтому к скелету добавляют перпендикуляры: из каждой вершины скелета опускают перпендикуляры на прямые сторон фигуры, а там, где перпендикуляр пересекает линию скелета, он продолжается дальше, как отражённый луч. Перпендикуляры похожи на петли, по которым грани поворачиваются друг относительно друга, и они позволяют каждой грани лечь на одну и ту же прямую. Затем складкам расставляют горы и долины, и в доказательстве показано, что такая [[origami.mv-assignment|расстановка]] всегда существует.\n\nНа практике узор часто проще: у симметричной фигуры большая часть перпендикуляров совпадает с линиями симметрии, поэтому звезду из новогодней мастерской можно сложить несколькими складками. У произвольной фигуры складок больше, но лист всё равно складывается плоско, и разрез вдоль одной прямой отделяет фигуру целиком.',
      'The skeleton alone is not enough: the sheet will not fold flat along it alone, because the conditions of flat foldability you know from the Maekawa and Kawasaki theorems do not hold at the vertices of the skeleton. So perpendiculars are added to the skeleton: from every vertex of the skeleton, perpendiculars are dropped onto the lines of the shape’s sides, and where a perpendicular crosses a line of the skeleton, it goes on further, like a reflected ray. The perpendiculars work like hinges about which faces turn relative to each other, and they are what lets every face come to lie on the same line. Then the creases get mountains and valleys, and the proof shows that such an [[origami.mv-assignment|assignment]] always exists.\n\nIn practice the pattern is often simpler: in a symmetric shape most perpendiculars coincide with lines of symmetry, so the star of the New Year workshop folds with a few creases. An arbitrary shape needs more creases, but the sheet still folds flat, and a cut along one line separates the shape whole.',
    ),
    ...design(
      'try-cut',
      { mode: 'cut', shape: 'triangle', task: { kind: 'cut', id: 'origami.m16.t-cut-nonconvex', prompt: bi('Нарисуйте невыпуклую фигуру не меньше чем с шестью сторонами, например букву «Г» или стрелку, и постройте для неё складки.', 'Draw a nonconvex shape with at least six sides, for example the letter L or an arrow, and build its creases.'), minSides: 6, convex: false } },
      bi(
        'На модели лежит квадратный лист, а на нём фигура, которую нужно вырезать. Начните с треугольника и посмотрите, как его стороны сдвигаются внутрь и оставляют скелет из трёх биссектрис. Затем выберите звезду и сравните её узор с тем, что вы складывали в новогодней мастерской, а потом нарисуйте свою невыпуклую фигуру. Следите за моментом, когда фигура распадается на части: в этот момент у скелета появляется новая ветка.',
        'The model shows a square sheet with the shape to cut out on it. Start with the triangle and watch its sides move inwards and leave a skeleton of three bisectors. Then pick the star and compare its pattern with what you folded in the New Year workshop, and after that draw a nonconvex shape of your own. Watch for the moment the shape splits into parts: at that moment the skeleton gets a new branch.',
      ),
      bi(
        'Список «Фигура» выбирает готовую фигуру, вариант «Свою» позволяет ставить вершины щелчками по листу, а щелчок по первой вершине замыкает фигуру. Ползунок «Сдвиг сторон» показывает, как стороны движутся внутрь и где встречаются вершины. Переключатели показывают скелет, перпендикуляры и горы с долинами; щелчок по любой линии открывает карточку о том, откуда она взялась.',
        'The “Shape” list picks a ready shape; the option “My own” lets you place vertices by clicking on the sheet, and a click on the first vertex closes the shape. The “Move the sides” slider shows the sides moving inwards and where the vertices meet. The switches show the skeleton, the perpendiculars and the mountains and valleys; a click on any line opens a card about where it came from.',
      ),
    ),
    text(
      'after-model',
      'На модели видно, что узор зависит только от формы фигуры, а не от того, где она стоит на листе: сдвиньте фигуру, и скелет переедет вместе с ней, а перпендикуляры дойдут до краёв листа. Для настоящей бумаги это значит, что фигуру удобно рисовать посередине, оставив поля, иначе перпендикуляры упрутся в край слишком близко и складки станут мелкими. В практическом уроке модуля вы перенесёте такой узор на бумагу и вырежете фигуры одним разрезом.',
      'The model shows that the pattern depends only on the shape, not on where it stands on the sheet: move the shape and the skeleton moves with it, while the perpendiculars run to the edges of the sheet. For real paper this means the shape is best drawn in the middle with margins, or the perpendiculars hit the edge too close and the creases become tiny. In the practice lesson of the module you will transfer such a pattern to paper and cut shapes out with one cut.',
    ),
    quiz('quiz-1', 'origami.q.m16-skeleton-triangle', 'origami.q.m16-theorem-scope'),
    ...more(
      text(
        'disk-packing',
        'У теоремы есть второе доказательство, и оно напомнит вам модуль о проектировании по дереву. Маршалл Берн, Эрик Демейн, Дэвид Эппстайн и Барри Хейз в том же 1998 году предложили [[origami.circle-packing|упаковать круги]] на листе так, чтобы их центры стояли на вершинах фигуры и вдоль её сторон, а промежутки между кругами были треугольниками и четырёхугольниками. Каждый такой многоугольник складывается своей [[origami.molecule|молекулой]], похожей на заячье ухо, и молекулы подогнаны так, что все стороны фигуры ложатся на одну прямую. Этот способ даёт узоры, которые удобнее для вычислений, а способ со скелетом нагляднее, поэтому модель показывает его.',
        'The theorem has a second proof, and it will remind you of the module on tree design. In the same year, 1998, Marshall Bern, Erik Demaine, David Eppstein and Barry Hayes proposed to [[origami.circle-packing|pack disks]] on the sheet so that their centres stand on the vertices of the shape and along its sides, while the gaps between the disks are triangles and quadrilaterals. Each such polygon is folded with its own [[origami.molecule|molecule]], similar to the rabbit ear, and the molecules are fitted so that all sides of the shape lie on one line. This method gives patterns that are easier to compute, while the skeleton method is easier to see, which is why the model shows the latter.',
      ),
      text(
        'simple',
        'Демейны с соавторами позже изучили и более строгую задачу: что можно вырезать, если разрешено только простое складывание, то есть каждая складка проходит через все слои сразу, как при складывании салфетки пополам. Такой способ слабее общего, и в статье 2010 года «Простое складывание и разрезание» разобрано, какие фигуры он даёт.',
        'The Demaines and co-authors later studied a stricter problem as well: what can be cut out when only simple folds are allowed, that is, each fold goes through all layers at once, as when a napkin is folded in half. This method is weaker than the general one, and the 2010 paper Simple Folding and Cutting works out which shapes it gives.',
      ),
    ),
    note(
      'summary',
      'Теорема об одном разрезе утверждает, что любую фигуру из прямых отрезков можно вырезать одним прямым разрезом после плоского складывания. Складки берут из прямого скелета, который оставляют вершины при равномерном сдвиге сторон внутрь, и из перпендикуляров к сторонам; сложенный так лист укладывает все стороны фигуры на одну прямую. Второе доказательство строит узор из упаковки кругов и молекул.',
      'The fold-and-cut theorem states that any shape made of straight segments can be cut out with one straight cut after flat folding. The creases come from the straight skeleton, which the vertices leave as the sides move evenly inwards, and from perpendiculars to the sides; a sheet folded this way brings all sides of the shape onto one line. The second proof builds the pattern from a packing of disks and molecules.',
    ),
  ],
};
