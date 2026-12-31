import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { tag, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Paper ninja star (shuriken) from two rectangles 3 × 2. Each is folded in half
// lengthwise into a strip 3 × 1, and two opposite corners of the strip are folded
// in at 45°, which leaves a unit of a square with a right triangle on either end.
// The two units cross at right angles, square on square, and the four triangles
// make the points of the star. Folds use `layers: 'stack'` so that the infinite
// fold lines of one sheet do not catch the other.

const W = 1 / 3; // strip width after the lengthwise fold
const DX = 1.3; // where sheet 1 lies at step 0, to the right of sheet 0

// The two corner folds of a unit whose sheet starts at x0.
const corners = (x0: number) => [
  valley({ line: L.now([x0, W], [x0 + W, 2 * W]), moving: P.now(x0 + 0.05, 2 * W - 0.02), layers: 'stack' as const }),
  valley({ line: L.now([x0 + 2 * W, W], [x0 + 1, 2 * W]), moving: P.now(x0 + 0.95, W + 0.02), layers: 'stack' as const }),
];

export const ninjaStar: ModelDef = {
  id: 'origami.model.ninja-star',
  title: bi('Сюрикэн', 'Ninja star'),
  blurb: bi(
    'Четырёхконечная звёздочка из двух бумажных модулей: её бросают вращением кисти, и она летит, кружась, как метательная звезда ниндзя.',
    'A four-pointed star from two paper units: throw it with a flick of the wrist, and it flies spinning, like a ninja’s throwing star.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Упрощённая для курса последовательность знакомой детской звезды из двух модулей.',
      'A sequence simplified for the course from the familiar two-unit children’s star.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Каждый модуль — это квадрат с двумя прямоугольными треугольниками по краям, и треугольники смотрят в разные стороны. Когда два модуля кладут крест-накрест, квадраты совпадают, а четыре треугольника расходятся по кругу в одну сторону и становятся лучами звезды. Поэтому звезда симметрична при повороте на четверть оборота и в полёте вращается ровно. Модули из бумаги разного цвета делают лучи заметными. В настоящей звезде концы каждого модуля заправляют в кармашки другого; здесь модули показаны просто лежащими друг на друге, а заправка описана в последнем шаге. В первой версии курса на этом месте была голова дракона на механизме гадалки, но в слепой проверке её принимали за бумажный самолётик. Перед выпуском модель сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Each unit is a square with a right triangle at either end, and the triangles point opposite ways. When the two units are laid crosswise, the squares coincide, and the four triangles turn out around the centre in the same direction and become the points of the star. The star is therefore symmetric under a quarter turn and spins evenly in flight. Units in two colours make the points stand out. In a real star the ends of each unit are tucked into pockets of the other; here the units are shown simply lying one on the other, and the tucking is described in the last step. In the course’s first version this place held a dragon head on the fortune-teller mechanism, but in the blind check it was taken for a paper airplane. Before release the model is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: { category: 'action', tags: ['ninja-star', 'shuriken', 'star', 'throwing', 'toy'], occasions: ['children', 'party'], sheets: 2, bases: [], techniques: ['origami.valley', 'origami.action-model'] },
  paper: {
    shape: 'rect',
    ratio: 1.5,
    sizeCm: [10, 15],
    front: 'paper.navy',
    back: 'paper.navy',
    kinds: ['kami', 'printer'],
    sheets: [{ shape: 'rect', ratio: 1.5 }, { shape: 'rect', ratio: 1.5, front: 'paper.gold', back: 'paper.gold', at: [DX, 0] }],
  },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [
        valley({ line: L.now([0, W], [1, W]), moving: P.now(0.5, 0.1), layers: 'stack' }),
        valley({ line: L.now([DX, W], [DX + 1, W]), moving: P.now(DX + 0.5, 0.1), layers: 'stack' }),
      ],
      say: bi(
        'Возьмите два прямоугольника разного цвета со сторонами 10 и 15\u00a0см и положите их горизонтально. Сложите каждый пополам вдоль, нижний край к верхнему.',
        'Take two rectangles of different colours, 10 by 15\u00a0cm, and lay them landscape. Fold each in half lengthwise, bottom edge to top edge.',
      ),
      check: bi('Получились две полоски, каждая втрое длиннее своей ширины.', 'You have two strips, each three times as long as it is wide.'),
    },
    {
      do: [...corners(0), ...corners(DX)],
      say: bi(
        'На каждой полоске загните левый верхний угол вниз, а правый нижний угол вверх, оба под углом 45\u00a0градусов, так чтобы срез угла шёл от угла полоски до точки на противоположном крае на расстоянии ширины полоски.',
        'On each strip fold the top left corner down and the bottom right corner up, both at 45 degrees, so that each fold runs from a corner of the strip to the point on the opposite edge one strip width along.',
      ),
      check: bi(
        'Каждая полоска стала модулем: квадрат посередине и по прямоугольному треугольнику на концах, один смотрит вниз, другой вверх.',
        'Each strip has become a unit: a square in the middle and a right triangle at each end, one pointing down and the other up.',
      ),
    },
    {
      do: [tag('star', { region: [[0, W], [1, W], [1, 2 * W], [0, 2 * W]] })],
      say: bi(
        'Положите второй модуль на первый крест-накрест, повернув его на четверть оборота, так чтобы квадраты совпали, а треугольники разошлись по кругу в одну сторону. Заправьте концы каждого модуля в складки другого. Чтобы бросить звезду, возьмите её за луч и резко бросьте плашмя, крутанув кистью.',
        'Lay the second unit crosswise on the first, turned a quarter turn, so that the squares coincide and the triangles turn out around the centre in the same direction. Tuck the ends of each unit into the folds of the other. To throw the star, hold it by a point and throw it flat with a sharp flick of the wrist.',
      ),
      check: bi('Получилась четырёхконечная звезда с квадратом посередине, лучи двух цветов чередуются.', 'You have a four-pointed star with a square in the middle, its points alternating in two colours.'),
    },
  ],
  final: {
    // The finished star on the table: the gold unit lies a quarter turn across the navy one, square on square.
    shaping: [
      { kind: 'stand', sheet: 0, at: P.paper(0.5, 0.5) },
      { kind: 'place', sheet: 1, move: { from: P.sheet(1, 0.5, 0.5), to: P.paper(0.5, 0.5), offset: [0, 0, 0.02], turn: 90 } },
    ],
    view: { yaw: 15, pitch: 20 },
    action: { kind: 'fly', frames: [] },
  },
  expect: {
    // Hand check: folded lengthwise, each strip is [0, 1] × [1/3, 2/3] (sheet 1 shifted by 1.3);
    // the corner folds along y − 1/3 = x and y − 1/3 = x − 2/3 cut off the top left and bottom right
    // corners, leaving the parallelogram (0, 1/3), (2/3, 1/3), (1, 2/3), (1/3, 2/3).
    flat: {
      silhouette: [[0, 0.3333], [0.6667, 0.3333], [1, 0.6667], [0.3333, 0.6667]],
      others: [[[1.3, 0.3333], [1.9667, 0.3333], [2.3, 0.6667], [1.6333, 0.6667]]],
      tol: 0.01,
    },
  },
};
