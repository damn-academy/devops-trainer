// Fold-and-cut snowflake from a square, a course model of package P2 (module 4, lesson origami.snowflakes).
// The cut lines are given by P.now points of the folded wedge (no landmark exists for a free cut). Uses the straight cut op (requests.md item 7).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, foldUnfold, mountain, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const snowflakeCutSquare: ModelDef = {
  id: 'origami.model.snowflake-cut-square',
  title: bi('Снежинка одним резом: квадрат', 'Snowflake by cutting: square'),
  blurb: bi('Квадрат складывается в клин с углом 30°, и два прямых реза дают шестилучевую снежинку на окно.', 'A square is folded into a 30° wedge, and two straight cuts give a six-point snowflake for the window.'),
  origin: { kind: 'course', note: bi('Снежинки из сложенного листа — народное ремесло, а эта последовательность с точным делением прямого угла на трети составлена для курса; теорема об одном разрезе разбирается в модуле 16.', 'Snowflakes from a folded sheet are a folk craft; this sequence, with an exact division of the right angle into thirds, was composed for the course. The fold-and-cut theorem is covered in module 16.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['snowflake', 'cut', 'window', 'children'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.fold-and-cut-practice', 'origami.precrease', 'origami.landmark', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.white', back: 'paper.white', kinds: ['copy', 'kami'] },
  difficulty: 1,
  minutes: 10,
  designNote: bi('Квадрат складывается по диагонали и пополам, затем прямой угол делится на три равные части: угол сложенного треугольника ложится на перпендикуляр к середине стороны (операция O5), и сгиб проходит под 30°. Так каждый рез повторяется двенадцать раз с отражением, и снежинка получается шестилучевой, как настоящий кристалл льда. Положение резов задано на клине прямо, без опорных точек, как это делают ножницами. Резаные модели база Гилада Аарони (giladorigami.com) не учитывает; по запросу «snowflake» совпадений с такой последовательностью не найдено; поиск 31.12.2026.', 'The square is folded along the diagonal and in half, then the right angle is divided into three equal parts: the corner of the folded triangle is placed on the perpendicular through the middle of its side (an O5 fold), so the fold runs at 30°. Every cut is thus repeated twelve times with reflection, and the snowflake has six points like a real ice crystal. The cuts are placed directly on the wedge, without reference points, as one does with scissors. Gilad Aharoni’s database (giladorigami.com) does not list cut models; a search for “snowflake” found no match with this sequence; searched 31.12.2026.'),
  steps: [
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
      say: bi('Сложите квадрат пополам по диагонали, совместив левый верхний угол с правым нижним. Получился большой треугольник в два слоя.', 'Fold the square in half along the diagonal, bringing the upper left corner onto the lower right one. The result is a large two-layer triangle.'),
      check: bi('Края треугольника совпадают, и углы не выступают друг из-под друга.', 'The edges of the triangle match, and no corner sticks out from under another.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Сложите треугольник пополам, совместив два его острых угла. Прямой угол нового треугольника приходится на центр квадрата, и от этого центра снежинка будет расходиться лучами.', 'Fold the triangle in half, bringing its two sharp corners together. The right angle of the new triangle is at the centre of the square, and the snowflake’s points will spread out from that centre.'),
      check: bi('Треугольник в четыре слоя, его прямой угол — центр листа.', 'The triangle is four layers thick, and its right angle is the centre of the sheet.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), layers: 'all', as: 'valley' })],
      say: bi('Сложите нижний острый угол к прямому углу, то есть к центру листа, через все слои и разверните. Поперечная линия отмечает середину нижней стороны треугольника и понадобится, чтобы разделить прямой угол на три равные части.', 'Fold the lower sharp corner to the right angle, that is, to the centre of the sheet, through all the layers, and unfold it. The cross crease marks the middle of the triangle’s lower side and is needed to divide the right angle into three equal parts.'),
      check: bi('Поперечная линия перпендикулярна нижней стороне и делит её пополам.', 'The cross crease is perpendicular to the lower side and divides it in half.'),
    },
    {
      do: [valley({ line: O5(P.corner('br'), L.through(P.on(L.diag('b'), 0.25), P.mid('right')), P.center(), 1), moving: P.corner('br'), layers: 'all' })],
      say: bi('Сложите нижнюю часть вверх через все слои так, чтобы сгиб прошёл через центр, а нижний острый угол лёг на поперечную линию. Сгиб отрезает от прямого угла ровно треть, то есть 30°.', 'Fold the lower part up through all the layers so that the fold runs through the centre and the lower sharp corner lands on the cross crease. The fold takes exactly one third of the right angle, that is, 30°.'),
      check: bi('Угол лежит точно на поперечной линии, а сложенная часть закрывает среднюю треть прямого угла.', 'The corner lies exactly on the cross crease, and the folded part covers the middle third of the right angle.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.center(), P.corner('br')), L.through(P.center(), P.corner('tr')), 0), moving: P.corner('br'), layers: 'all' })], why: bi('Прямой угол сложен пополам, а не на трети. Тогда у снежинки будет восемь лучей и четыре оси вместо шести лучей: угол должен лечь на поперечную линию, а не на верхнюю сторону.', 'The right angle was folded in half instead of into thirds. The snowflake would then get eight points instead of six: the corner must land on the cross crease, not on the upper side.') }],
    },
    {
      do: [mountain({ line: O1(P.center(), P.corner('br')), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Оставшуюся верхнюю треть сложите назад по краю сложенной части. Получился узкий клин с углом 30° у центра листа.', 'Fold the remaining upper third back along the edge of the folded part. The result is a narrow wedge with a 30° angle at the centre of the sheet.'),
      check: bi('Обе боковые стороны клина совпадают по всей длине, и у центра клин заканчивается острым углом.', 'Both sides of the wedge match along their whole length, and at the centre the wedge ends in a sharp corner.'),
    },
    {
      do: [cut({ line: O1(P.now(0.9347, 0.6165), P.now(0.7898, 0.4224)), keep: P.center() })],
      say: bi('Разрежьте все слои одним прямым резом поперёк клина: от точки на верхнем сгибе примерно на двух третях пути от центра к точке на нижнем сгибе ближе к центру. Наружный кусок с неровными краями отложите.', 'Cut through all the layers in one straight cut across the wedge: from a point on the upper fold about two thirds of the way from the centre to a point on the lower fold nearer the centre. Set the outer piece with the uneven edges aside.'),
      check: bi('Клин стал четырёхугольником, и верхний сгиб у него длиннее нижнего.', 'The wedge has become a quadrilateral whose upper fold is longer than its lower fold.'),
      mistakes: [{ do: [cut({ line: O1(P.now(0.8865, 0.6035), P.now(0.8865, 0.3965)), keep: P.center() })], why: bi('Рез сделан строго поперёк, одинаково далеко от центра на обоих сгибах. После развёртки получится шестиугольник, а не снежинка: точка на верхнем сгибе должна лежать дальше от центра, чем на нижнем.', 'The cut went straight across, equally far from the centre on both folds. Unfolded, this gives a hexagon, not a snowflake: the point on the upper fold must lie further from the centre than the one on the lower fold.') }],
    },
    {
      do: [cut({ line: O1(P.now(0.6159, 0.5311), P.now(0.6932, 0.4482)), keep: P.now(0.75, 0.5) })],
      say: bi('Срежьте острый угол клина у центра коротким косым резом: в середине снежинки откроется отверстие.', 'Cut off the sharp corner of the wedge at the centre with a short slanting cut: a hole opens in the middle of the snowflake.'),
      check: bi('Угол у центра срезан, а оба сгиба между двумя резами остались целыми.', 'The corner at the centre is cut off, and both folds between the two cuts are still whole.'),
    },
    {
      do: [unfold({})],
      say: bi('Осторожно разверните все слои и разгладьте снежинку.', 'Carefully unfold all the layers and smooth the snowflake flat.'),
      check: bi('У снежинки шесть одинаковых острых лучей, между ними впадины, а в середине отверстие в форме звезды.', 'The snowflake has six equal sharp points with hollows between them and a star-shaped hole in the middle.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0653, 0.3835], [0.2102, 0.5776], [0.1818, 0.8182], [0.4224, 0.7898], [0.6165, 0.9347], [0.7121, 0.7121], [0.9347, 0.6165], [0.7898, 0.4224], [0.8182, 0.1818], [0.5776, 0.2102], [0.3835, 0.0653], [0.2879, 0.2879]], tol: 0.01 },
  },
};
