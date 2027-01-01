// Fold-and-cut snowflake from a square, a course model of package P2 (module 4, lesson origami.snowflakes).
// The cut lines are given by P.now points of the folded wedge (no landmark exists for a free cut).
// Checked by the P2 reference simulator and the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, foldUnfold, mountain, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const snowflakeCutSquare: ModelDef = {
  id: 'origami.model.snowflake-cut-square',
  title: bi('Снежинка одним резом: квадрат', 'Snowflake by cutting: square'),
  blurb: bi('Квадрат складывается в клин с углом 30°, и один прямой рез даёт шестилучевую снежинку-звезду на окно.', 'A square is folded into a 30° wedge, and one straight cut gives a six-point snowflake star for the window.'),
  origin: { kind: 'course', note: bi('Вырезать снежинки из сложенного листа — народное ремесло, а эта последовательность с точным делением прямого угла на трети составлена для курса; теорема об одном разрезе разбирается в модуле 16.', 'Snowflakes from a folded sheet are a folk craft; this sequence, with an exact division of the right angle into thirds, was composed for the course. The fold-and-cut theorem is covered in module 16.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['snowflake', 'cut', 'window', 'children'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.fold-and-cut-practice', 'origami.precrease', 'origami.landmark', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'kami'], cuts: true },
  difficulty: 1,
  minutes: 10,
  designNote: bi('Квадрат складывается по диагонали и пополам, затем прямой угол делится на три равные части: угол сложенного треугольника ложится на перпендикуляр к середине стороны (операция O5), и сгиб проходит под 30°. Так каждый рез повторяется двенадцать раз с отражением, и снежинка получается шестилучевой, как настоящий кристалл льда. Резы намечаются на самом клине, без опорных точек, как это делают ножницами. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): ни одна из снежинок в ней не отмечена как модель с резами.', 'The square is folded along the diagonal and in half, then the right angle is divided into three equal parts: the corner of the folded triangle is placed on the perpendicular through the middle of its side (an O5 fold), so the fold runs at 30°. Every cut is thus repeated twelve times with reflection, and the snowflake has six points like a real ice crystal. The cuts are placed directly on the wedge, without reference points, as one does with scissors. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): none of the snowflakes in it is marked as using cuts.'),
  steps: [
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
      say: bi('Сложите квадрат пополам по диагонали, совместив левый верхний угол с правым нижним. Получился большой треугольник в два слоя.', 'Fold the square in half along the diagonal, bringing the upper left corner onto the lower right one. The result is a large two-layer triangle.'),
      check: bi('Края треугольника совпадают, и углы не выступают друг из-под друга.', 'The edges of the triangle match, and no corner sticks out from under another.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Сложите треугольник пополам, совместив два его острых угла. Прямой угол нового треугольника приходится на центр квадрата, и от этого центра снежинка будет расходиться лучами.', 'Fold the triangle in half, bringing its two sharp corners together. The right angle of the new triangle is at the centre of the square, and the snowflake’s points will spread out from that centre.'),
      check: bi('Получился треугольник в четыре слоя, и его прямой угол приходится на центр листа.', 'The triangle is four layers thick, and its right angle is the centre of the sheet.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), layers: 'all', as: 'valley' })],
      say: bi('Сложите нижний острый угол к прямому углу, то есть к центру листа, через все слои и разверните. Поперечная линия сгиба отмечает середину нижней стороны треугольника и понадобится, чтобы разделить прямой угол на три равные части.', 'Fold the lower sharp corner to the right angle, that is, to the centre of the sheet, through all the layers, and unfold it. The cross crease marks the middle of the triangle’s lower side and is needed to divide the right angle into three equal parts.'),
      check: bi('Поперечная линия сгиба перпендикулярна нижней стороне и делит её пополам.', 'The cross crease is perpendicular to the lower side and divides it in half.'),
    },
    {
      do: [valley({ line: O5(P.corner('br'), L.through(P.paper(0.75, 0.25), P.mid('right')), P.center(), 1), moving: P.corner('br'), layers: 'all' })],
      say: bi('Сложите нижнюю часть вверх через все слои так, чтобы сгиб прошёл через центр, а нижний острый угол лёг на поперечную линию. Сгиб отрезает от прямого угла ровно треть, то есть 30°.', 'Fold the lower part up through all the layers so that the fold runs through the centre and the lower sharp corner lands on the cross crease. The fold takes exactly one third of the right angle, that is, 30°.'),
      check: bi('Угол лежит точно на поперечной линии, а сложенная часть закрывает среднюю треть прямого угла.', 'The corner lies exactly on the cross crease, and the folded part covers the middle third of the right angle.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.center(), P.corner('br')), L.through(P.center(), P.corner('tr')), 0), moving: P.corner('br'), layers: 'all' })], why: bi('Прямой угол сложили пополам, а не на трети, и тогда у снежинки будет восемь лучей и четыре оси симметрии вместо шести лучей. Угол должен лечь на поперечную линию, а не на верхнюю сторону.', 'The right angle was folded in half instead of into thirds. The snowflake would then get eight points instead of six: the corner must land on the cross crease, not on the upper side.') }],
    },
    {
      do: [mountain({ line: O1(P.center(), P.corner('br')), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Оставшуюся верхнюю треть сложите назад по краю сложенной части. Получился узкий клин с углом 30° у центра листа.', 'Fold the remaining upper third back along the edge of the folded part. The result is a narrow wedge with a 30° angle at the centre of the sheet.'),
      check: bi('Обе стороны клина совпадают по всей длине, и у центра он заканчивается острым углом.', 'Both sides of the wedge match along their whole length, and it ends in a sharp corner at the centre.'),
    },
    {
      do: [cut({ line: O1(P.now(0.9347, 0.6165), P.now(0.7898, 0.4224)), keep: P.center() })],
      say: bi('Разрежьте все слои одним прямым резом поперёк клина: начните на верхнем сгибе примерно на двух третях пути от центра и ведите ножницы вниз к нижнему сгибу, заканчивая чуть ближе к центру. Наружный кусок с неровными краями отложите.', 'Cut through all the layers in one straight cut across the wedge: start on the upper fold about two thirds of the way from the centre and cut down to the lower fold, ending a little nearer the centre. Set the outer piece with the uneven edges aside.'),
      check: bi('Наружный край клина теперь прямой и косой, и все слои у него обрезаны одинаково.', 'The outer edge of the wedge is now straight and slanted, and every layer is cut the same along it.'),
      mistakes: [{ do: [cut({ line: O1(P.now(0.8865, 0.6035), P.now(0.8865, 0.3965)), keep: P.center() })], why: bi('Рез сделали строго поперёк клина, а не наискосок, и снежинка получится шестиугольником без лучей. Рез должен идти наискосок, чтобы его концы на сгибах лежали на разном расстоянии от центра.', 'The cut runs straight across the wedge instead of at a slant. The snowflake becomes a hexagon with no points; the cut must slant so that its ends on the folds lie at different distances from the centre.') }],
    },
    {
      do: [unfold({ all: true })],
      say: bi('Осторожно разверните все слои.', 'Carefully unfold all the layers.'),
      check: bi('Получилась шестилучевая снежинка-звезда с острыми лучами, и все шесть лучей одинаковы.', 'You have a six-point snowflake star with sharp points, and all six points are the same.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0653, 0.3835], [0.2102, 0.5776], [0.1818, 0.8182], [0.4224, 0.7898], [0.6165, 0.9347], [0.7121, 0.7121], [0.9347, 0.6165], [0.7898, 0.4224], [0.8182, 0.1818], [0.5776, 0.2102], [0.3835, 0.0653], [0.2879, 0.2879]], tol: 0.01 },
  },
};
