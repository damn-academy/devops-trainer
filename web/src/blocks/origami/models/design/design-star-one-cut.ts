// The star of module 16: the square is folded into an eighth along its
// lines of symmetry, so that one straight cut across the wedge opens into an
// eight-pointed star.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { valley } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';

export const designStarOneCut: ModelDef = {
  id: 'origami.model.design-star-one-cut',
  title: bi('Звезда одним разрезом', 'One-cut star'),
  blurb: bi(
    'Квадрат складывают в узкий клин по линиям симметрии, режут его один раз по прямой и разворачивают восьмилучевую звезду.',
    'The square is folded into a narrow wedge along its lines of symmetry, cut once along a straight line and opened into an eight-pointed star.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy по теореме об одном разрезе.', 'Designed in the damn.academy course from the one-cut theorem.'),
    sources: ['demaine-orourke-2007', 'demaine-demaine-lubiw-1998'],
  },
  designNote: bi(
    'У восьмилучевой звезды восемь осей симметрии, и четыре из них — средние линии и диагонали квадрата. Если сложить лист по этим линиям, каждый луч ляжет на один и тот же клин с углом 45° при центре, и контур звезды превратится в один отрезок поперёк клина. Отрезок от точки на одной стороне клина к точке на другой, на разных расстояниях от вершины, даёт звезду; чем больше разница расстояний, тем острее лучи.',
    'An eight-pointed star has eight axes of symmetry, and four of them are the midlines and the diagonals of the square. Folding the sheet along these lines lays every ray onto one wedge with a 45° angle at the centre, and the outline of the star becomes one segment across the wedge. A segment from a point on one side of the wedge to a point on the other, at different distances from the apex, gives the star; the larger the difference, the sharper the rays.',
  ),
  catalog: {
    category: 'design',
    tags: ['star', 'fold-and-cut', 'new-year', 'scissors'],
    occasions: ['new-year', 'children', 'party'],
    sheets: 1,
    techniques: ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl') })],
      say: bi('Положите квадрат белой стороной вверх и сложите его пополам снизу вверх.', 'Lay the square white side up and fold it in half bottom to top.'),
      check: bi('Нижние углы легли точно на верхние.', 'The bottom corners lie exactly on the top ones.'),
    },
    {
      do: [valley({ line: L.through(P.mid('top'), P.center()), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Сложите прямоугольник пополам справа налево.', 'Fold the rectangle in half right to left.'),
      check: bi('Получился квадрат в четверть листа; центр листа — в его правом нижнем углу.', 'You have a square a quarter of the sheet; the centre of the sheet is at its bottom-right corner.'),
    },
    {
      do: [valley({ line: L.through(P.center(), P.corner('tl')), moving: P.mid('left'), layers: 'all' })],
      say: bi(
        'Сложите квадрат по диагонали, которая выходит из центра листа, так чтобы получился треугольник. Проведите карандашом прямую от точки на одной короткой стороне к точке на длинной, разрежьте по ней ножницами и разверните часть, где был центр листа.',
        'Fold the square along the diagonal that starts at the centre of the sheet, so that you get a triangle. Draw a straight pencil line from a point on one short side to a point on the long side, cut along it with scissors and unfold the part that held the centre of the sheet.',
      ),
      check: bi('В клине восемь слоёв, вершина клина — центр листа; после разреза разворачивается звезда с восемью лучами.', 'The wedge has eight layers and its apex is the centre of the sheet; after the cut a star with eight rays opens.'),
    },
  ],
  expect: { flat: { silhouette: [[0.5, 0.5], [0, 1], [0.5, 1]], tol: 0.01 } },
};
