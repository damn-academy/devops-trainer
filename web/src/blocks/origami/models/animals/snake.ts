// Snake (snake): second pass of the animals category. A long strip folded
// into a zigzag: every valley turns the strip and shows its other side, so the
// body comes out banded black and yellow. Points are paper coordinates.

import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { courseOrigin } from './_kit';

/** The strip is 1 long and W wide; M is its middle line. */
const W = 1 / 14;
const M = W / 2;
/** Every turn is a crease across the strip at 35° to its length, so the body runs at ±35°. */
const TURN = (35 * Math.PI) / 180;
const E = 0.008;
const DX = E / Math.tan(TURN);
const turnAt = (x: number) => valley({ line: O1(P.paper(x - DX, M - E), P.paper(x + DX, M + E)), moving: P.paper(0.999, M), layers: 'all' });

const turns: StepDef[] = [
  {
    do: [rotate({ deg: -35 }), turnAt(0.24)],
    say: bi(
      'Поверните полоску так, чтобы хвост был слева вверху, а голова справа внизу. Отмерьте от кончика хвоста четверть длины и согните полоску долиной поперёк, наискось, так чтобы оставшаяся часть легла вправо и вверх. Линия сгиба идёт к краю не под прямым углом, а наклонно, и от её наклона зависит, насколько круто изгибается тело.',
      'Turn the strip so that the tail is at the top left and the head at the bottom right. Measure a quarter of the length from the tip of the tail and valley-fold the strip across at a slant, so that the rest of it lies to the right and up. The crease is not square to the edge but slanted, and its angle sets how sharply the body bends.',
    ),
    check: bi('Полоска повернула вверх, и на втором участке тела видна жёлтая сторона бумаги.', 'The strip has turned upward, and the second part of the body shows the yellow side of the paper.'),
  },
  {
    do: [turnAt(0.42)],
    say: bi(
      'Отступите вдоль полоски чуть меньше четверти её длины и так же наискось согните её долиной: теперь тело поворачивает вниз, и снова видна чёрная сторона бумаги.',
      'Move a little less than a quarter further along the strip and valley-fold it at the same slant: now the body turns down, and the black side shows again.',
    ),
    check: bi('Получилась первая волна: за чёрным участком идёт жёлтый, за ним снова чёрный, а изгибы между ними острые и одинаковые.', 'The first wave is there: a black part, a yellow one and a black one again, with sharp, equal bends.'),
  },
  {
    do: [turnAt(0.6)],
    say: bi('Отступите на то же расстояние и под тем же углом согните полоску ещё раз, чтобы тело снова пошло вверх.', 'At the same spacing and the same angle, fold the strip once more so that the body runs up again.'),
    check: bi('Жёлтые и чёрные участки чередуются, а все верхние изгибы стоят на одной высоте.', 'The yellow and black parts alternate, and all the upper bends are at the same height.'),
  },
  {
    do: [turnAt(0.78)],
    say: bi(
      'Последним сгибом поверните тело вниз. Оставшийся участок длиннее остальных: на его конце будет голова, и змея как будто ползёт вправо.',
      'With the last fold, turn the body down. The part that is left is longer than the others: the head is at its end, and the snake seems to crawl to the right.',
    ),
    check: bi('Тело из пяти полос лежит волной, тонкий хвост остался слева, а тупая голова справа.', 'The body of five bands lies in a wave, with the thin tail on the left and the blunt head on the right.'),
  },
];

export const snake: ModelDef = {
  id: 'origami.model.snake',
  title: bi('Змея', 'Snake'),
  blurb: bi('Полосатая змея ползёт волной: каждый сгиб поворачивает тело и меняет цвет полосы.', 'A banded snake crawls in a wave: every fold turns the body and changes the colour of the band.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['snake', 'reptile', 'strip'], occasions: ['children'], sheets: 1, techniques: ['origami.valley'] },
  paper: { shape: 'rect', ratio: 14, sizeCm: [35, 2.5], front: 'paper.yellow', back: 'paper.black', kinds: ['kami', 'printer'] },
  difficulty: 1,
  minutes: 8,
  designNote: bi(
    'Тело змеи сделано из длинной полоски одинаковой ширины: параллельные наклонные сгибы поворачивают её то вверх, то вниз, и при каждом повороте наверх выходит другая сторона бумаги, поэтому змея получается полосатой. Хвост сужают, загибая два угла, а голову затупляют, загибая два маленьких уголка. Складывание полоски зигзагом широко распространено в поделках из бумаги и не принадлежит одному автору. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The body of the snake is a long strip of even width: parallel slanted creases turn it up and down, and every turn brings the other side of the paper to the top, so the snake comes out banded. The tail is narrowed by folding in two corners, and the head is blunted by two small corner folds. Folding a strip into a zigzag is a common paper-craft move that belongs to no single designer. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  steps: [
    {
      do: [
        valley({ line: O1(P.paper(0, M + 0.002), P.paper(0.2, W)), moving: P.paper(0.001, W - 0.001), layers: 'all' }),
        valley({ line: O1(P.paper(0, M - 0.002), P.paper(0.2, 0)), moving: P.paper(0.001, 0.001), layers: 'all' }),
      ],
      say: bi(
        'Положите длинную полоску чёрной стороной вверх. Левый конец станет хвостом: согните оба его угла долиной к средней линии так, чтобы сгибы начинались почти в середине короткого края и доходили до длинных краёв на пятой части длины. Конец сузится в длинное острие.',
        'Lay the long strip black side up. The left end becomes the tail: valley-fold both of its corners to the middle line, so that the creases start almost at the middle of the short edge and reach the long edges a fifth of the way along. The end narrows into a long point.',
      ),
      check: bi('Хвост сужается в острие, и вдоль него видны две жёлтые полоски загнутых углов.', 'The tail narrows into a point, and the two folded corners show as yellow strips along it.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.paper(0, M + 0.002), P.paper(0.2, W)), moving: P.paper(0.001, W - 0.001), layers: 'all' })],
          why: bi('Загнут только один угол, поэтому хвост скошен на одну сторону. Загните второй угол зеркально первому, чтобы острие легло посередине.', 'Only one corner is folded, and the tail slants to one side. Fold the other corner as its mirror image so that the point lies in the middle.'),
        },
      ],
    },
    {
      do: [
        valley({ line: O1(P.paper(1, W - 0.024), P.paper(0.976, W)), moving: P.paper(0.999, W - 0.001), layers: 'all' }),
        valley({ line: O1(P.paper(1, 0.024), P.paper(0.976, 0)), moving: P.paper(0.999, 0.001), layers: 'all' }),
      ],
      say: bi('На правом конце полоски, где будет голова, загните долиной два маленьких уголка под углом сорок пять градусов, чтобы голова стала тупой и закруглённой.', 'At the right end, where the head is, valley-fold two small corners at forty-five degrees, so that the head becomes blunt and rounded.'),
      check: bi('Углы на конце полоски загнуты с двух сторон, и у краёв видны два жёлтых треугольничка.', 'The end of the strip is cut off on both sides, and two small yellow triangles show at its edges.'),
    },
    ...turns,
  ],
  expect: { flat: { silhouette: [[0.7294, 0.2445], [0.8694, 0.1464], [0.9029, 0.1523], [0.9163, 0.1715], [0.9104, 0.2049], [0.7916, 0.2881], [0.6671, 0.2881], [0.5819, 0.2284], [0.4967, 0.2881], [0.3722, 0.2881], [0.287, 0.2284], [0.2747, 0.237], [0.1674, 0.2881], [0.1226, 0.2881], [0.0893, 0.2553], [0.0916, 0.252], [0.0929, 0.2527], [0.1166, 0.2356], [0.1413, 0.2697], [0.2274, 0.1848], [0.3493, 0.1848], [0.4345, 0.2445], [0.5196, 0.1848], [0.6442, 0.1848]] } },
};
