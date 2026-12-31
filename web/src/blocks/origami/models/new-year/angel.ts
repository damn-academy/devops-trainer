// Angel, a course design of package P2 (new-year category; also version 1 of the gallery angel).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const angel: ModelDef = {
  id: 'origami.model.angel',
  title: bi('Ангел', 'Angel'),
  blurb: bi('Ангел в длинном платье с крыльями, которые выходят из клапанов воздушного змея.', 'An angel in a long robe, with wings that come out of the kite flaps.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе формы «воздушный змей»: платье получается из самого змея, а крылья — из его клапанов.', 'Designed for the course on the kite base: the robe is the kite itself, and the wings come from its flaps.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['angel', 'character', 'christmas'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'], start: 'colour-up' },
  difficulty: 2,
  minutes: 6,
  designNote: bi('Основа — воздушный змей, сложенный от верхнего угла, так что платье расширяется книзу. Нижний угол отгибается назад по линии боковых углов, и уголки клапанов ложатся точно на подол. Крылья получаются, когда нижнюю часть каждого клапана отгибают обратно наружу: кончик выходит за край платья и снова показывает цветную сторону.', 'The base is a kite folded from the top corner, so the robe widens toward the bottom. The bottom corner is folded behind along the line of the side corners, and the tips of the flaps land exactly on the hem. The wings appear when the lower part of each flap is folded back outward: the tip comes out past the edge of the robe and shows the coloured side again.'),
  steps: [
    {
      do: [rotate({ deg: 45 }), foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi('Положите квадрат цветной стороной вверх и поверните его на угол. Сложите левый угол к правому и разверните: вертикальная диагональ станет средней линией ангела.', 'Lay the square coloured side up and turn it to stand on a corner. Fold the left corner to the right corner and unfold: the vertical diagonal becomes the angel’s centre line.'),
      check: bi('Диагональ идёт от нижнего угла к верхнему.', 'The diagonal runs from the bottom corner to the top corner.'),
    },
    {
      do: [valley({ line: O1(P.corner('tr'), P.paper(0, 0.5858)), moving: P.corner('tl') }), valley({ line: O1(P.corner('tr'), P.paper(0.5858, 0)), moving: P.corner('br') })],
      say: bi('Сложите оба верхних края к средней линии, как для воздушного змея. Сгибы начинаются в верхнем углу, а белые клапаны ложатся рядом друг с другом.', 'Fold both upper edges to the centre line, as for a kite. The folds start at the top corner, and the white flaps lie side by side.'),
      check: bi('Края клапанов сходятся на средней линии, а их нижние уголки встречаются в одной точке.', 'The edges of the flaps meet on the centre line, and their lower tips meet at one point.'),
      mistakes: [{ do: [mountain({ line: O1(P.corner('tr'), P.paper(0, 0.5858)), moving: P.corner('tl') }), mountain({ line: O1(P.corner('tr'), P.paper(0.5858, 0)), moving: P.corner('br') })], why: bi('Края ушли назад, и спереди не видно белых клапанов, из которых потом получатся крылья. Разверните их и сложите вперёд долиной.', 'The edges went behind, so the white flaps that will become the wings are not on the front. Unfold them and fold them forward as valleys.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0, 0.5858), P.paper(0.5858, 0)), moving: P.corner('bl') })],
      say: bi('Отогните нижний угол назад по линии, которая соединяет боковые углы фигуры. Получится ровный подол платья.', 'Fold the bottom corner back along the line joining the side corners of the figure. This makes a straight hem for the robe.'),
      check: bi('Фигура стала треугольником: вверху острая вершина, внизу прямой подол, а уголки клапанов касаются подола.', 'The figure has become a triangle with a sharp top and a straight hem, and the tips of the flaps touch the hem.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0, 0.5858), P.paper(0.5858, 0)), moving: P.corner('bl') })], why: bi('Угол сложен вперёд, и на подоле появился белый треугольник. Разверните его и отогните назад, за фигуру.', 'The corner was folded forward, so a white triangle appeared on the hem. Unfold it and fold it back behind the figure.') }],
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.paper(0, 0.5858)), moving: P.now(0.45, 0.25) }), valley({ line: O1(P.mid('right'), P.paper(0.5858, 0)), moving: P.now(0.55, 0.25) })],
      say: bi('Отогните нижнюю часть каждого клапана наружу по линии от середины его внутреннего края к внешнему углу. Кончики клапанов выйдут за края фигуры цветными крыльями.', 'Fold the lower part of each flap outward along a line from the middle of its inner edge to its outer corner. The tips of the flaps come out past the sides of the figure as coloured wings.'),
      check: bi('С обеих сторон за края платья выступают цветные кончики крыльев, а внизу между ними снова видно платье.', 'Coloured wing tips stick out past the sides of the robe on both sides, and the robe shows again between them at the bottom.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0087, 0.6141], [0.2753, 0.6646], [0.5, 1.2071], [0.7247, 0.6646], [0.9913, 0.6141], [0.9142, 0.2071], [0.0858, 0.2071]], tol: 0.01 },
  },
};
