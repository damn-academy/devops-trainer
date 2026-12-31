import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';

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
    'Вставка из одного квадрата, которая делит масу на четыре отделения для мелочей, скрепок или конфет. Сторона квадрата для неё равна стороне дна масу: если коробка сложена из листа 15\u00a0см, возьмите квадрат 5,3\u00a0см.',
    'An insert from one square that divides a masu into four compartments for small things, paper clips or sweets. The side of its square equals the side of the masu’s bottom: for a box from a 15\u00a0cm sheet, take a 5.3\u00a0cm square.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Вставку придумали для этого курса: это базовая форма «водяная бомбочка», лист для которой подобран по размеру дна масу.',
      'The insert was designed for this course: it is a waterbomb base folded from a sheet sized to the bottom of the masu.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Модель курса. Мы взяли базовую форму «водяная бомбочка» и подобрали размер листа так, чтобы её высота в центре совпала с высотой стенки масу, а клапаны дотягивались до стенок: для этого сторона вставки равна стороне дна. В базе Гилада Аарони есть традиционная масу с перегородкой и крышкой, но перегородка в ней устроена иначе; вставки из водяной бомбочки с таким расчётом мы там не нашли.',
    'A course model. We took the waterbomb base and chose the sheet size so that its height at the centre equals the height of the masu wall and its flaps reach the walls: for that the side of the insert equals the side of the bottom. Gilad Aharoni’s database has a traditional masu with a divider and a lid, but its divider is built differently; we found no waterbomb insert with these proportions there.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'insert', 'organizer'], occasions: ['table'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.precrease', 'origami.waterbomb-base', 'origami.divider'] },
  paper: { shape: 'square', sizeCm: [5.3, 10.6], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'tant'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    use('origami.base.waterbomb'),
  ],
  final: {
    // The four flaps spread to a cross: each diagonal stays folded, so every flap is a
    // doubled triangle (a fin), and the middle lines open to right angles between the fins.
    // The fins stand on their bottom edges (corner to edge middle), with the centre of the
    // sheet on top of the vertical line where they meet.
    shaping: [
      { kind: 'fold', crease: { from: P.paper(0, 0), to: P.paper(1, 1) }, angle: 176 },
      { kind: 'fold', crease: { from: P.paper(1, 0), to: P.paper(0, 1) }, angle: 176 },
      { kind: 'fold', crease: { from: P.paper(0.5, 0), to: P.paper(0.5, 1) }, angle: -90 },
      { kind: 'fold', crease: { from: P.paper(0, 0.5), to: P.paper(1, 0.5) }, angle: 90 },
      { kind: 'stand', on: [P.paper(0, 0), P.paper(1, 0), P.paper(1, 1)] },
    ],
    view: { yaw: 30, pitch: 30 },
  },
  expect: {
    // Hand check: the waterbomb base of the unit square is a right isosceles
    // triangle with the centre at the apex and the corners at the ends of the
    // base, legs √2/2 long, base 1, height 1/2.
    flat: { silhouette: [[0.2500, 0.7500], [0.7500, 0.2500], [-0.2500, 0.2500]], tol: 0.01 },
  },
};
