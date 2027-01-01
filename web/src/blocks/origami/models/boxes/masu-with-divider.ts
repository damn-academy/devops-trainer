import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef, Shaping } from '../../../../engine/fold/types';
import { collapse, foldUnfold, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { MASU_RAISED } from './masu';

// A masu with its cross divider standing inside, folded from two sheets: the
// box from a square of side 1 (sheet 0, the masu's own steps) and the divider
// from a square as wide as the box's floor, S = √2/4 (sheet 1). The divider is
// the waterbomb base of masu-divider.ts, written out on sheet 1 because `use`
// folds the first sheet. Sheet 1 lies on the table where no line of the masu's
// steps crosses it, and the masu's lines miss it too (the 45° lines through
// the masu's band x + y ∈ [0.75, 1.25] and its middle lines stay clear of
// [2.5, 2.5 + S] × [−1, −1 + S]).

const S = Math.SQRT2 / 4;
/** The divider's centre stands this high above the floor (its height S/2 less the gap under the fins). */
const TOP = S / 2;
const TURN = 0;
const D = (x: number, y: number): PointRef => P.sheet(1, x * S, y * S);
const dfold = (a: [number, number], b: [number, number], angle: number): Shaping => ({ kind: 'fold', crease: { from: D(...a), to: D(...b) }, angle });

export const masuWithDivider: ModelDef = {
  id: 'origami.model.masu-with-divider',
  title: bi('Масу с перегородкой', 'Masu with a divider'),
  blurb: bi(
    'Масу и крестовина из второго, маленького квадрата: перегородка встаёт в коробку и делит её на четыре отделения для скрепок, пуговиц или конфет.',
    'A masu and a cross divider from a second, small square: the divider stands in the box and splits it into four compartments for paper clips, buttons or sweets.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Коробка — традиционная масу, а перегородку придумали для этого курса: это базовая форма «двойной треугольник» из листа по размеру дна.',
      'The box is the traditional masu, and the divider was designed for this course: it is a waterbomb base from a sheet sized to the floor.',
    ),
    sources: ['gilad-masu', 'gilad-db'],
  },
  designNote: bi(
    'Модель собрана из двух моделей каталога, масу и перегородки-крестовины. Сторона квадрата для перегородки равна стороне дна масу, то есть √2/4, или примерно 0,354 стороны листа коробки. Тогда высота «двойного треугольника» в центре совпадает с высотой стенки, а клапаны, разведённые под прямым углом, упираются в середины стенок.',
    'The model is assembled from two catalogue models, the masu and the cross divider. The side of the divider square equals the side of the masu floor, √2/4, or about 0.354 of the box sheet. Then the height of the waterbomb base at the centre matches the wall height, and the flaps, spread at right angles, rest against the middles of the walls.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'insert', 'organizer'], occasions: ['table', 'gift-wrap'], sheets: 2, bases: ['origami.base.blintz', 'origami.base.waterbomb'], techniques: ['origami.masu', 'origami.waterbomb-base', 'origami.divider'] },
  paper: {
    shape: 'square',
    sizeCm: [15, 30],
    front: 'paper.crimson',
    back: 'paper.white',
    kinds: ['kami', 'washi', 'printer'],
    sheets: [
      { shape: 'square' },
      { shape: 'custom', polygon: [[0, 0], [S, 0], [S, S], [0, S]], front: 'paper.gold', back: 'paper.white', at: [2.5, -1] },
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
      // The divider spreads to a cross as masu-divider does and stands on its fins.
      dfold([0, 0], [1, 1], 176),
      dfold([1, 0], [0, 1], 176),
      dfold([0.5, 0], [0.5, 1], -90),
      dfold([0, 0.5], [1, 0.5], 90),
      { kind: 'stand', sheet: 1, on: [D(0, 0), D(1, 0), D(1, 1)] },
      // Then it goes into the box: the centre of the divider above the centre of the floor.
      { kind: 'place', sheet: 1, move: { from: D(0.5, 0.5), to: P.paper(0.5, 0.5), offset: [0, 0, TOP], turn: TURN } },
    ],
    view: { yaw: -30, pitch: 55 },
  },
  expect: {
    // Hand check: the masu ends flat as in masu.ts. The divider square [2.5, 2.5 + S] × [−1, −1 + S]
    // collapses about its bottom half (the fixed point) into the waterbomb triangle: the four
    // corners at the ends of the bottom edge and the centre at the apex, S/2 above it.
    flat: {
      silhouette: [[0, 0.75], [0, 1], [0.25, 1], [1, 0.25], [1, 0], [0.75, 0]],
      others: [[[2.5, -1], [2.5 + S, -1], [2.5 + S / 2, -1 + S / 2]]],
      tol: 0.01,
    },
  },
};
