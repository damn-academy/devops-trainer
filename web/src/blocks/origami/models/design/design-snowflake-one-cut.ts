// The snowflake of module 16: a hexagon folded into a twelfth along its axes
// of symmetry; one straight cut across the wedge opens into a six-pointed
// snowflake.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { valley } from '../../../../engine/fold/ops';
import { hexagon } from '../../../../engine/fold/sheet';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';

const V = hexagon();
const C: Vec2 = [(V[0][0] + V[3][0]) / 2, (V[0][1] + V[3][1]) / 2];
const at = (p: Vec2) => P.paper(p[0], p[1]);
const M01: Vec2 = [(V[0][0] + V[1][0]) / 2, (V[0][1] + V[1][1]) / 2];

export const designSnowflakeOneCut: ModelDef = {
  id: 'origami.model.design-snowflake-one-cut',
  title: bi('Снежинка одним разрезом', 'One-cut snowflake'),
  blurb: bi(
    'Шестиугольник складывают в клин с углом 30°, режут один раз по прямой и разворачивают шестилучевую снежинку.',
    'A hexagon is folded into a 30° wedge, cut once along a straight line and opened into a six-pointed snowflake.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy по теореме об одном разрезе.', 'Designed in the damn.academy course from the one-cut theorem.'),
    sources: ['demaine-orourke-2007', 'demaine-demaine-lubiw-1998'],
  },
  designNote: bi(
    'У шестилучевой звезды двенадцать осей симметрии, и все шесть линий, по которым её складывают, проходят через центр шестиугольника: три через противоположные вершины и три через середины противоположных сторон. Сложенный по ним лист превращается в клин с углом 30°, и одна прямая поперёк клина после разворачивания даёт двенадцать отрезков контура.',
    'A six-pointed star has twelve axes of symmetry, and all six lines it is folded along pass through the centre of the hexagon: three through opposite vertices and three through the middles of opposite sides. Folded along them, the sheet becomes a 30° wedge, and one straight line across the wedge opens into twelve segments of the outline.',
  ),
  catalog: {
    category: 'design',
    tags: ['snowflake', 'fold-and-cut', 'new-year', 'scissors', 'hexagon'],
    occasions: ['new-year', 'children', 'party'],
    sheets: 1,
    techniques: ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
    hidden: true,
  },
  paper: { shape: 'hexagon', sizeCm: [15, 20], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [valley({ line: L.through(at(V[5]), at(V[2])), moving: at(V[3]) })],
      say: bi('Положите шестиугольник плоской стороной к себе и сложите его пополам по линии между левой и правой вершинами, верхнюю половину вниз.', 'Lay the hexagon with a flat side towards you and fold it in half along the line between the left and right vertices, top half down.'),
      check: bi('Получилась трапеция; верхние вершины легли точно на нижние.', 'You have a trapezoid; the top vertices lie exactly on the bottom ones.'),
    },
    {
      do: [valley({ line: L.through(at(C), at(V[1])), moving: at(V[2]), layers: 'all' })],
      say: bi('Загните правую треть трапеции по линии от центра к правой нижней вершине.', 'Fold the right third of the trapezoid over along the line from the centre to the bottom-right vertex.'),
      check: bi('Правый край лёг на линию от центра к левой нижней вершине.', 'The right edge lies on the line from the centre to the bottom-left vertex.'),
    },
    {
      do: [valley({ line: L.through(at(C), at(V[0])), moving: at(V[5]), layers: 'all' })],
      say: bi('Загните левую треть поверх по линии от центра к левой нижней вершине.', 'Fold the left third over along the line from the centre to the bottom-left vertex.'),
      check: bi('Получился равносторонний треугольник в шесть слоёв.', 'You have an equilateral triangle six layers thick.'),
    },
    {
      do: [valley({ line: L.through(at(C), at(M01)), moving: at(V[0]), layers: 'all' })],
      say: bi(
        'Сложите треугольник пополам по его высоте из центра. Проведите прямую поперёк клина под наклоном, разрежьте по ней и разверните часть, где был центр.',
        'Fold the triangle in half along its height from the centre. Draw a slanted line across the wedge, cut along it and unfold the part that held the centre.',
      ),
      check: bi('Клин с углом 30° при центре; после разреза разворачивается шестилучевая снежинка.', 'A wedge with a 30° angle at the centre; after the cut a six-pointed snowflake opens.'),
    },
  ],
  expect: { flat: { silhouette: [C, M01, V[1]], tol: 0.01 } },
};
