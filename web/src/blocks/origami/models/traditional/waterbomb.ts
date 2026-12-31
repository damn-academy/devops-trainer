// The inflatable waterbomb: a waterbomb base, the front corners up to the
// apex, the side corners to the centre line, the small top flaps down into
// the pockets, the same behind, then blown up through the hole at the bottom.
// Anonymous; the earliest known publication is of 1863 (Public Paperfolding
// History Project).
//
// The waterbomb base is the triangle (0, 0), (1, 0), (0.5, 0.5). A front
// corner goes to the apex along x + y = 0.5 (O2 of the corner and the centre);
// the side corners (0.25, 0.25) and (0.75, 0.25) then fold to the centre line
// along x = 0.375 and x = 0.625; the top flaps fold down along y = 0.385, 1 %
// of the sheet above the tips of the side folds, so that the folded flap does
// not touch a side fold at a single point (engine request 12). The
// flat model is the hexagon (0.5, 0), (0.625, 0.125), (0.625, 0.375),
// (0.5, 0.5), (0.375, 0.375), (0.375, 0.125).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { waterbombBase } from './_bases';
import { st, traditional } from './_kit';

type C = 'bl' | 'br' | 'tl' | 'tr';
const cornersUp = (a: C, b: C) => [valley({ line: O2(P.corner(a), P.center()), moving: P.corner(a) }), valley({ line: O2(P.corner(b), P.center()), moving: P.corner(b) })];
const sidesIn = () => [
  valley({ line: L.now([0.375, 0.1], [0.375, 0.4]), moving: P.now(0.3, 0.25) }),
  valley({ line: L.now([0.625, 0.1], [0.625, 0.4]), moving: P.now(0.7, 0.25) }),
];
const topL = () => valley({ line: L.now([0.385, 0.385], [0.5, 0.385]), moving: P.now(0.47, 0.44), layers: { top: 2 } });
const topR = () => valley({ line: L.now([0.5, 0.385], [0.615, 0.385]), moving: P.now(0.53, 0.44), layers: { top: 2 } });

export const waterbomb: ModelDef = {
  id: 'origami.model.waterbomb',
  title: bi('Надувная бомбочка', 'Waterbomb'),
  blurb: bi('Бумажный шарик надувают через дырочку снизу, и это первая объёмная модель курса.', 'A paper ball blown up through the hole at the bottom: the first three-dimensional model of the course.'),
  origin: traditional(
    'Традиционная модель без известного автора. Самая ранняя известная публикация относится к 1863 году.',
    'A traditional model with no known author. The earliest known publication dates from 1863.',
    ['pphp-waterbomb'],
  ),
  catalog: { category: 'traditional', tags: ['waterbomb', 'ball', 'balloon', 'toy', '3d'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.precrease', 'origami.repeat-symbol', 'origami.inflate'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    ...waterbombBase(),
    st(
      cornersUp('tl', 'tr'),
      ['Поднимите нижние углы переднего слоя к вершине треугольника.', 'Fold the bottom corners of the front layer up to the apex of the triangle.'],
      ['Спереди получился ромб, а углы заднего слоя по-прежнему торчат по сторонам.', 'There is a diamond in front, and the corners of the back layer still stick out at the sides.'],
      [[[valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })], 'Поднят только один угол. Второй нижний угол переднего слоя тоже должен встать к вершине, иначе ромб не получится.', 'Only one corner went up. The other bottom corner of the front layer must also go to the apex, or there will be no diamond.']],
    ),
    st(
      sidesIn(),
      ['Сложите левый и правый углы ромба к вертикальной середине.', 'Fold the left and right corners of the diamond to the vertical middle.'],
      ['Боковые углы встретились на средней линии, и ромб стал узким.', 'The side corners meet on the middle line, and the diamond is now narrow.'],
    ),
    st(
      topL(),
      ['Опустите левый маленький верхний клапан вниз и заправьте его в кармашек боковой складки под ним.', 'Fold the small top left flap down and tuck it into the pocket of the side fold below it.'],
      ['Левый верхний клапан лежит на боковой складке, и его уголок спрятан в кармашке.', 'The top left flap lies on the side fold, and its corner is hidden in the pocket.'],
    ),
    st(
      topR(),
      ['Так же опустите правый верхний клапан и заправьте его в кармашек.', 'Fold the top right flap down in the same way and tuck it into the pocket.'],
      ['Спереди не торчит ни одного свободного уголка.', 'No loose corner sticks out in front.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      cornersUp('bl', 'br'),
      ['С этой стороны тоже поднимите нижние углы к вершине.', 'On this side, too, fold the bottom corners up to the apex.'],
      ['Обе стороны модели теперь выглядят как одинаковые ромбы.', 'Both sides of the model are matching diamonds.'],
    ),
    st(sidesIn(), ['Сложите боковые углы к середине.', 'Fold the side corners to the middle.'], ['Модель с обеих сторон узкая и одинаковая.', 'The model is narrow and the same on both sides.']),
    st(topL(), ['Опустите левый верхний клапан и заправьте его в кармашек.', 'Fold the top left flap down and tuck it into the pocket.'], ['Левый клапан спрятан в кармашке.', 'The left flap is tucked into its pocket.']),
    st(
      topR(),
      ['Опустите правый верхний клапан и заправьте его в кармашек.', 'Fold the top right flap down and tuck it into the pocket.'],
      ['Модель плоская и плотная. Внизу, где сходятся слои, есть маленькое отверстие, и в него вы будете дуть.', 'The model is flat and tight. At the bottom, where the layers meet, there is a small hole: this is where you will blow.'],
    ),
  ],
  final: { shaping: [{ kind: 'puff', height: 0.5, dent: 0 }], view: { yaw: 30, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.5, 0], [0.625, 0.125], [0.625, 0.375], [0.5, 0.5], [0.375, 0.375], [0.375, 0.125]], tol: 0.01 },
  },
};
