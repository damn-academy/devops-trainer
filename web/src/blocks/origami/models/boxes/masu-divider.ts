import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef, Shaping } from '../../../../engine/fold/types';
import { collapse, foldUnfold, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { MASU_RAISED } from './masu';

// A cross divider for the masu, shown in use: a waterbomb base whose four flaps,
// spread at right angles, split the box into four compartments. The divider
// square is as wide as the box floor, S = √2/4 of the box sheet. The waterbomb
// base of a square of side S is S/2 high at the centre, the height of the masu
// wall, so the divider reaches the rim at the centre and slopes down to the
// walls. The catalogue picture shows it in its box, so the masu is folded first
// from sheet 0 (its own steps), and the divider from sheet 1, which lies on the
// table at (2.5, −1), clear of the masu's lines; this is the pair of
// masu-with-divider, kept here as the divider's own catalogue item and the
// model of the dividers lesson.

const S = Math.SQRT2 / 4;
const X0 = 2.5;
const Y0 = -1;
/** The divider's centre stands this high above the floor (its height S/2). */
const TOP = S / 2;
const D = (x: number, y: number): PointRef => P.sheet(1, x * S, y * S);
const dfold = (a: [number, number], b: [number, number], angle: number): Shaping => ({ kind: 'fold', crease: { from: D(...a), to: D(...b) }, angle });

export const masuDivider: ModelDef = {
  id: 'origami.model.masu-divider',
  title: bi('Перегородка-крестовина для масу', 'Cross divider for a masu'),
  blurb: bi(
    'Вставка из одного квадрата, которая делит масу на четыре отделения для мелочей, скрепок или конфет; на рисунке готовой модели она стоит в своей коробке. Сторона квадрата для неё равна стороне дна масу: если коробка сложена из листа 15\u00a0см, возьмите квадрат 5,3\u00a0см.',
    'An insert from one square that divides a masu into four compartments for small things, paper clips or sweets; the picture shows it standing in its box. The side of its square equals the side of the masu’s bottom: for a box from a 15\u00a0cm sheet, take a 5.3\u00a0cm square.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Вставку придумали для этого курса: это базовая форма «двойной треугольник», лист для которой подобран по размеру дна масу.',
      'The insert was designed for this course: it is a waterbomb base folded from a sheet sized to the bottom of the masu.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Мы взяли базовую форму «двойной треугольник» и подобрали размер листа так, чтобы её высота в центре совпала с высотой стенки масу, а клапаны дотягивались до стенок: для этого сторона вставки должна быть равна стороне дна. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): в ней есть традиционная масу с перегородкой и крышкой, но перегородка там устроена иначе, а вставки из «двойного треугольника» с таким расчётом не нашли. На объёмной картинке перегородка стоит в своей масу, как в модели «Масу с перегородкой».',
    'We took the waterbomb base and chose the sheet size so that its height at the centre equals the height of the masu wall and its flaps reach the walls: for that the side of the insert must equal the side of the bottom. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it has a traditional masu with a divider and a lid, but its divider is built differently, and no waterbomb-base insert with these proportions was found. The 3D picture shows the divider standing in its masu, as in the masu box with a divider.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'insert', 'organizer'], occasions: ['table'], sheets: 2, bases: ['origami.base.waterbomb', 'origami.base.blintz'], techniques: ['origami.precrease', 'origami.waterbomb-base', 'origami.divider', 'origami.masu'] },
  paper: {
    shape: 'square',
    sizeCm: [15, 30],
    front: 'paper.crimson',
    back: 'paper.white',
    kinds: ['kami', 'tant'],
    sheets: [
      { shape: 'square' },
      { shape: 'custom', polygon: [[0, 0], [S, 0], [S, S], [0, S]], front: 'paper.gold', back: 'paper.white', at: [X0, Y0] },
    ],
  },
  difficulty: 2,
  minutes: 15,
  steps: [
    use('origami.model.masu'),
    {
      do: [
        foldUnfold({ line: O1(D(0, 0), D(1, 1)), moving: D(1, 0), name: 'd-diag-a' }),
        foldUnfold({ line: O1(D(1, 0), D(0, 1)), moving: D(0, 0), name: 'd-diag-b' }),
      ],
      say: bi(
        'Возьмите для перегородки квадрат со стороной, равной стороне дна масу: для коробки из листа 15\u00a0см это 5,3\u00a0см. Положите его белой стороной вверх и сложите по обеим диагоналям, каждый раз разворачивая.',
        'For the divider, take a square whose side equals the side of the masu floor: for a box from a 15\u00a0cm sheet that is 5.3\u00a0cm. Lay it white side up and fold it along both diagonals, unfolding it each time.',
      ),
      check: bi('Две диагональные линии сгиба маленького квадрата пересекаются в его центре.', 'Two diagonal creases of the small square cross at its centre.'),
    },
    {
      do: [
        foldUnfold({ line: O1(D(0.5, 0), D(0.5, 1)), moving: D(1, 0.5), as: 'mountain', name: 'd-mid-v' }),
        foldUnfold({ line: O1(D(0, 0.5), D(1, 0.5)), moving: D(0.5, 1), as: 'mountain', name: 'd-mid-h' }),
      ],
      say: bi(
        'Не переворачивая квадрат, согните его пополам горой, то есть отводя половину назад, сначала в одну сторону, потом в другую, и каждый раз разверните.',
        'Without turning the square over, fold it in half both ways as a mountain, taking each half behind, and unfold it each time.',
      ),
      check: bi('Диагональные сгибы прогнуты внутрь, как долины, а средние линии выступают гребнями, как горы.', 'The diagonals are troughs, and the middle lines stand up as ridges.'),
    },
    {
      do: [collapse({ creases: [{ line: L.crease('d-diag-a') }, { line: L.crease('d-diag-b') }, { line: L.crease('d-mid-h') }], fixed: D(0.5, 0.1) })],
      say: bi(
        'Сведите левую и правую стороны внутрь по намеченным сгибам и прижмите верх: квадрат сложится в базовую форму «двойной треугольник». Разведите четыре его клапана под прямым углом друг к другу и поставьте крестовину в масу вершиной вверх, чтобы клапаны упёрлись в середины стенок.',
        'Push the left and right sides inward along the existing creases and press the top down: the square collapses into the waterbomb triangle. Spread its four flaps at right angles to each other and stand the cross in the masu with its point up, so that the flaps rest against the middles of the walls.',
      ),
      check: bi(
        'Перегородка стоит в коробке ровно, её вершина вровень с краем масу, а дно разделено на четыре одинаковых отделения.',
        'The divider stands straight in the box, its point is level with the rim of the masu, and the floor is split into four equal compartments.',
      ),
    },
  ],
  final: {
    shaping: [
      // The box rises as the masu does and stands on its floor.
      ...MASU_RAISED.filter((x) => x.kind !== 'stand'),
      { kind: 'stand', sheet: 0, at: P.paper(0.5, 0.5) },
      // The divider spreads to a cross: each diagonal stays folded, so every flap is a doubled
      // triangle (a fin), and the middle lines open to right angles between the fins; it stands
      // on its fins and goes into the box, its centre above the centre of the floor.
      dfold([0, 0], [1, 1], 176),
      dfold([1, 0], [0, 1], 176),
      dfold([0.5, 0], [0.5, 1], -90),
      dfold([0, 0.5], [1, 0.5], 90),
      { kind: 'stand', sheet: 1, on: [D(0, 0), D(1, 0), D(1, 1)] },
      { kind: 'place', sheet: 1, move: { from: D(0.5, 0.5), to: P.paper(0.5, 0.5), offset: [0, 0, TOP] } },
    ],
    view: { yaw: -25, pitch: 45 },
  },
  expect: {
    // Hand check: the divider square [X0, X0 + S] × [Y0, Y0 + S] collapses about its bottom half
    // into the waterbomb triangle (corners at the ends of the bottom edge, the centre at the apex
    // S/2 above it); the masu ends flat as in masu.ts.
    flat: {
      silhouette: [[0, 0.75], [0, 1], [0.25, 1], [1, 0.25], [1, 0], [0.75, 0]],
      others: [[[X0, Y0], [X0 + S, Y0], [X0 + S / 2, Y0 + S / 2]]],
      tol: 0.01,
    },
  },
};
