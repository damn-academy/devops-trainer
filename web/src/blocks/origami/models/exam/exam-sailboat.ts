// Exam model: a sailboat in three simple folds. Hidden from the catalogue
// (R-P14-1); used by the part 1 exam and the level check (predict three steps in a
// row; virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O2, O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examSailboat: ModelDef = {
  id: 'origami.model.exam-sailboat',
  title: bi('Парусник', 'Sailboat'),
  blurb: bi(
    'Парусник складывается в три шага: треугольник становится парусом, а нижняя полоса, загнутая вверх, становится корпусом с острым носом.',
    'A sailboat folded in three steps: the triangle becomes the sail, and the bottom strip folded up becomes the hull with a pointed bow.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата, сложенного пополам по диагонали: полоса в четверть высоты, загнутая вверх, выступает за гипотенузу и даёт нос, а вершина паруса отогнута назад. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from a square folded in half along the diagonal: a strip a quarter high folded up sticks out beyond the long edge and gives the bow, and the top of the sail is folded behind. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'vehicles', hidden: true, tags: ['exam', 'boat', 'sea'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
      say: bi(
        'Положите лист белой стороной вверх и сложите его пополам по диагонали, совместив левый верхний угол с правым нижним. Получится треугольник с прямым углом справа внизу.',
        'Lay the sheet white side up and fold it in half along the diagonal, bringing the top left corner to the bottom right one. You get a triangle with its right angle at the bottom right.',
      ),
      check: bi('Углы совпали точно, а сложенный край идёт от левого нижнего угла к правому верхнему.', 'The corners coincide exactly, and the folded edge runs from the bottom left corner to the top right one.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
          why: bi('Половина листа согнута назад горой, и сверху осталась белая сторона. Сложите половину листа долиной, поверх другой половины, чтобы сверху оказалась цветная сторона.', 'The half is mountain-folded behind, leaving the white side on top. Valley-fold it over the top so that the coloured side is on top.'),
        },
        {
          do: [valley({ line: O3(L.edge('top'), L.edge('bottom')), moving: P.corner('tl') })],
          why: bi('Лист сложен пополам край к краю, и вышел прямоугольник. Для паруса нужен треугольник: совмещайте углы, а не края.', 'The sheet is folded in half edge to edge, giving a rectangle. The sail needs a triangle: bring the corners together, not the edges.'),
        },
      ],
    },
    {
      do: [valley({ line: O4(P.frac('right', 1, 4), L.edge('right')), moving: P.corner('br'), layers: 'all' })],
      say: bi(
        'Согните нижнюю полосу треугольника вверх долиной по горизонтальной линии на четверти высоты правого края, захватив оба слоя. Полоса станет корпусом, а её левый конец выйдет за длинный край острым носом.',
        'Valley-fold the bottom strip of the triangle up along the horizontal line a quarter of the way up the right edge, taking both layers. The strip becomes the hull, and its left end sticks out beyond the long edge as a pointed bow.',
      ),
      check: bi('Корпус лежит горизонтально, его левый конец выступает за край паруса, а нижний край лодки прямой.', 'The hull lies horizontally, its left end sticks out beyond the edge of the sail, and the bottom of the boat is straight.'),
      mistakes: [
        {
          do: [valley({ line: O4(P.mid('right'), L.edge('right')), moving: P.corner('br'), layers: 'all' })],
          why: bi('Полоса сложена на половине высоты, и корпус закрыл половину паруса. Отмерьте четверть высоты, то есть середину нижней половины правого края.', 'The strip is folded at half the height, and the hull covers half the sail. Measure a quarter of the height, which is the middle of the lower half of the right edge.'),
        },
        {
          do: [mountain({ line: O4(P.frac('right', 1, 4), L.edge('right')), moving: P.corner('br'), layers: 'all' })],
          why: bi('Полоса согнута назад, и спереди корпуса не видно. Сложите её вперёд, поверх листа.', 'The strip is folded behind, so the hull is not visible at the front. Fold it over the top.'),
        },
      ],
    },
    {
      do: [mountain({ line: O4(P.frac('right', 3, 4), L.edge('right')), moving: P.corner('tr'), layers: 'all' })],
      say: bi(
        'Отогните вершину паруса горой назад по горизонтальной линии на трёх четвертях высоты правого края. Парус станет короче и ровнее встанет на корпусе.',
        'Mountain-fold the top of the sail behind along the horizontal line three quarters of the way up the right edge. The sail gets shorter and sits more evenly on the hull.',
      ),
      check: bi('Вершина паруса срезана горизонтальным краем, а спереди её кончика не видно.', 'The top of the sail is cut off by a horizontal edge, and its tip is not visible at the front.'),
      mistakes: [
        {
          do: [valley({ line: O4(P.frac('right', 3, 4), L.edge('right')), moving: P.corner('tr'), layers: 'all' })],
          why: bi('Вершина сложена вперёд и лежит на парусе белым треугольником. Отогните её назад.', 'The top is folded forward and lies on the sail as a white triangle. Fold it behind.'),
        },
        {
          do: [mountain({ line: O4(P.mid('right'), L.edge('right')), moving: P.corner('tr'), layers: 'all' })],
          why: bi('Линия взята на середине высоты, и парус почти исчез за корпусом. Сгибайте на трёх четвертях высоты.', 'The line is at the middle, and the sail nearly disappeared behind the hull. Fold at three quarters of the height.'),
        },
      ],
    },
  ],
  // Silhouette by hand (checked with an independent polygon simulator). After step 1
  // the triangle is (0,0), (1,0), (1,1). The strip below y = 1/4, reflected across it,
  // becomes (1/4,1/4), (1,1/4), (1,1/2), (0,1/2): the bow (0,1/2) sticks out. The top
  // above y = 3/4 goes behind, inside.
  expect: { flat: { silhouette: [[0.25, 0.25], [1, 0.25], [1, 0.75], [0.75, 0.75], [0.5, 0.5], [0, 0.5]], tol: 0.01 } },
};
