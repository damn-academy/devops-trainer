import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, use } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// A cross divider for the masu: a waterbomb base whose four flaps, spread at
// right angles, split the box into four compartments. The divider sheet is a
// square as wide as the bottom of the box. For a masu sheet of side a the
// blintz side is a/√2 and the bottom is half of it, a·√2/4 ≈ 0.354·a; the
// waterbomb base of a square of side b is b/2 high at the centre, and b/2 is
// also the height of the masu wall (a/(4√2) = b/2), so the divider reaches the
// rim at the centre and slopes down to the walls.

export const masuDivider: ModelDef = {
  id: 'origami.model.masu-divider',
  title: bi('Перегородка-крестовина для масу', 'Cross divider for a masu'),
  blurb: bi(
    'Вставка из одного квадрата, которая делит масу на четыре отделения для мелочей, скрепок или конфет.',
    'An insert from one square that divides a masu into four compartments for small things, paper clips or sweets.',
  ),
  origin: { kind: 'course', sources: ['gilad-db'] },
  designNote: bi(
    'Модель курса. Мы взяли базовую форму «водяная бомбочка» и подобрали размер листа так, чтобы её высота в центре совпала с высотой стенки масу, а клапаны дотягивались до стенок: для этого сторона вставки равна стороне дна. В базе Гилада Аарони есть традиционная масу с перегородкой и крышкой, но перегородка в ней устроена иначе; вставки из водяной бомбочки с таким расчётом мы там не нашли.',
    'A course model. We took the waterbomb base and chose the sheet size so that its height at the centre equals the height of the masu wall and its flaps reach the walls: for that the side of the insert equals the side of the bottom. Gilad Aharoni’s database has a traditional masu with a divider and a lid, but its divider is built differently; we found no waterbomb insert with these proportions there.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'insert', 'organizer'], occasions: ['table'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.precrease', 'origami.waterbomb-base', 'origami.divider'] },
  paper: { shape: 'square', sizeCm: [5.3, 10.6], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'tant'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('tr'), layers: 'all' }),
      ],
      say: bi(
        'Возьмите квадрат со стороной, равной стороне дна вашей масу: для коробки из листа 15\u00a0см это 5,3\u00a0см. Положите его цветной стороной вверх, сложите пополам по одной диагонали и разверните, затем по другой.',
        'Take a square whose side equals the side of your masu’s bottom: for a box from a 15\u00a0cm sheet that is 5.3\u00a0cm. Lay it coloured side up, fold it in half along one diagonal and unfold, then along the other.',
      ),
      check: bi('Две диагональные складки-долины пересекаются в центре.', 'Two diagonal valley creases cross at the centre.'),
    },
    {
      do: [
        turnOver(),
        foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('tl'), layers: 'all' }),
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), layers: 'all' }),
        turnOver(),
      ],
      say: bi(
        'Переверните лист. Сложите его пополам вдоль одной стороны и разверните, затем вдоль другой. Переверните лист обратно: эти две складки теперь горы.',
        'Turn the sheet over. Fold it in half parallel to one side and unfold, then parallel to the other. Turn the sheet back over: these two creases are now mountains.',
      ),
      check: bi('Через центр проходят четыре складки: две диагонали-долины и две средние линии-горы.', 'Four creases pass through the centre: two valley diagonals and two mountain middle lines.'),
    },
    use('origami.base.waterbomb'),
  ],
  final: {
    shaping: [{ kind: 'spread', flap: 'all', angle: 90 }],
    view: { yaw: 45, pitch: 40 },
  },
  expect: {
    // Hand check: the waterbomb base of the unit square is a right isosceles
    // triangle with the centre at the apex and the corners at the ends of the
    // base, legs √2/2 long, base 1, height 1/2.
    flat: { silhouette: [[0.2500, 0.7500], [0.7500, 0.2500], [-0.2500, 0.2500]], tol: 0.01 },
  },
};
