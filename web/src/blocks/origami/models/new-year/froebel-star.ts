// Fröbel star, traditional (German kindergarten material of the 19th century): four strips
// folded in half and woven into a square knot. Package P0 (multi-sheet weaving); checked by
// the P0 kernel. The assembly shows the woven core; the eight flat points and the eight cone
// tips are only named in the text, because the engine does not fold them yet.

import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef } from '../../../../engine/fold/types';
import { valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Strips 1:25, as the traditional instructions ask (between 1:25 and 1:30).
const RATIO = 25;
const w = 1 / RATIO;
// Each strip is folded in half at x = 0.5; the doubled strip has a top layer (x > 0.5) and a
// bottom layer (x < 0.5). A crossing is named by points near the fold (`near`) of the strip
// that holds and one strip width further along the strip that is held (`far`).
const near = w / 2;
const far = 1.5 * w;
const top = (k: number, d: number): PointRef => P.sheet(k, 0.5 + d, w / 2);
const bottom = (k: number, d: number): PointRef => P.sheet(k, 0.5 - d, w / 2);
/** Strip a holds strip b: b lies between the two layers of a. */
const holds = (a: number, b: number): PointRef[] => [top(a, near), top(b, far), bottom(b, far), bottom(a, near)];
const half = (k: number) => valley({ line: L.through(P.sheet(k, 0.5, 0), P.sheet(k, 0.5, w)), moving: P.sheet(k, 0.9, w / 2) });

export const froebelStar: ModelDef = {
  id: 'origami.model.froebel-star',
  title: bi('Звезда Фрёбеля: плетёный узел', 'Fröbel star: the woven knot'),
  blurb: bi('Четыре полоски, сложенные пополам, сплетаются в квадратный узел, с которого начинается объёмная рождественская звезда Фрёбеля.', 'Four strips folded in half are woven into the square knot that starts the three-dimensional Christmas star named after Fröbel.'),
  origin: {
    kind: 'traditional',
    note: bi('Звезда носит имя Фридриха Фрёбеля (1782–1852), основателя детского сада, который учил детей складывать бумагу. Сам Фрёбель звезду, скорее всего, не придумывал: Дэвид Листер считает её гораздо более старой, а описания её сборки известны по меньшей мере с XIX века, например в немецкой книге для детей 1891 года. Схема нарисована движком курса.', 'The star is named after Friedrich Fröbel (1782–1852), the founder of the kindergarten, who taught children to fold paper. Fröbel most likely did not invent it: David Lister considers it much older, and instructions for it are known at least from the nineteenth century, for example in a German children’s book of 1891. The diagram is drawn by the course engine.'),
    sources: ['wiki-froebel-star'],
  },
  catalog: {
    category: 'new-year',
    tags: ['star', 'weaving', 'strips', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 4,
    bases: [],
    techniques: ['origami.paper-weaving', 'origami.strip-folding', 'origami.valley'],
  },
  paper: {
    shape: 'strip',
    ratio: RATIO,
    sizeCm: [50, 2],
    front: 'paper.red',
    back: 'paper.red',
    kinds: ['kami', 'printer'],
    sheets: [
      { shape: 'strip', ratio: RATIO, front: 'paper.red', back: 'paper.red' },
      { shape: 'strip', ratio: RATIO, front: 'paper.blue', back: 'paper.blue', at: [0, 0.3] },
      { shape: 'strip', ratio: RATIO, front: 'paper.yellow', back: 'paper.yellow', at: [0, 0.5] },
      { shape: 'strip', ratio: RATIO, front: 'paper.green', back: 'paper.green', at: [0, 0.7] },
    ],
  },
  difficulty: 2,
  minutes: 10,
  designNote: bi('Узел звезды держится без клея, потому что каждая полоска обнимает соседнюю: красная обнимает синюю, синяя жёлтую, жёлтая зелёную, а зелёная снова красную. Такое кольцо нельзя положить стопкой, где одна полоска целиком лежит над другой, поэтому в каждом из четырёх квадратов узла сверху оказывается своя полоска. Полоски в схеме разного цвета, чтобы было видно, какая из них где лежит; настоящую звезду обычно складывают из одноцветных. Из этого узла дальше складывают восемь плоских зубцов и восемь объёмных кульков, а без кульков звезда остаётся плоской восьмиконечной.', 'The knot holds without glue because every strip embraces its neighbour: red embraces blue, blue embraces yellow, yellow embraces green, and green embraces red again. Such a ring cannot be laid as a stack in which one strip lies wholly above another, so a different strip is on top in each of the four squares of the knot. The strips in the diagram have different colours so that one can see which lies where; a real star is usually folded from strips of one colour. From this knot one folds eight flat points and eight cone-shaped tips, and without the tips the star stays flat with eight points.'),
  steps: [
    {
      do: [half(0), half(1), half(2), half(3)],
      say: bi('Сложите каждую из четырёх полосок пополам, совместив концы. Сгиб у всех полосок окажется справа.', 'Fold each of the four strips in half, bringing the ends together. The fold of every strip is on the right.'),
      check: bi('Все четыре полоски стали вдвое короче и вдвое толще.', 'All four strips are half as long and doubled.'),
    },
    {
      do: [weave({ piece: P.sheet(1, 0.5, 0), rotate: 90, to: P.now(0.5, 2 * w), stacks: [holds(0, 1)] })],
      say: bi('Положите красную полоску сгибом вправо. Синюю поверните сгибом вверх и вставьте её концы между слоями красной у самого сгиба, так что красная полоска обнимет синюю.', 'Lay the red strip with its fold to the right. Turn the blue strip so that its fold points up and slide its ends between the layers of the red strip right at the fold, so that the red strip embraces the blue one.'),
      check: bi('Синяя полоска идёт вниз и проходит между слоями красной.', 'The blue strip runs down and passes between the layers of the red one.'),
    },
    {
      do: [weave({ piece: P.sheet(2, 0.5, 0), rotate: 180, to: P.now(0.5 - 2 * w, 2 * w), stacks: [holds(1, 2)] })],
      say: bi('Жёлтую полоску поверните сгибом влево и вставьте её концы между слоями синей полоски у её сгиба. Теперь синяя полоска обнимает жёлтую.', 'Turn the yellow strip so that its fold points left and slide its ends between the layers of the blue strip at its fold. Now the blue strip embraces the yellow one.'),
      check: bi('Жёлтая полоска уходит вправо и проходит между слоями синей.', 'The yellow strip runs to the right and passes between the layers of the blue one.'),
    },
    {
      do: [weave({ piece: P.sheet(3, 0.5, 0), rotate: -90, to: P.now(0.5 - 2 * w, 0), stacks: [holds(2, 3), holds(3, 0)] })],
      say: bi('Зелёную полоску поверните сгибом вниз, вставьте её между слоями жёлтой, а её концы проденьте в петлю красной полоски, которую образует её сгиб. Подтяните все восемь концов, чтобы узел стал плотным квадратом.', 'Turn the green strip so that its fold points down, slide it between the layers of the yellow strip, and pass its ends through the loop that the fold of the red strip forms. Pull all eight ends so that the knot becomes a tight square.'),
      check: bi('В середине лежит квадрат из четырёх клеток, и в каждой клетке сверху своя полоска. Из узла торчат восемь концов, по два в каждую сторону. Из этих концов складывают восемь плоских зубцов, а затем восемь объёмных кульков.', 'A square of four cells lies in the middle, and a different strip is on top in each cell. Eight ends stick out of the knot, two in each direction. These ends are folded into eight flat points, and then into eight cone-shaped tips.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0,0],[0.46,0],[0.46,-0.42],[0.5,-0.42],[0.5,0.04],[0.92,0.04],[0.92,0.08],[0.46,0.08],[0.46,0.5],[0.42,0.5],[0.42,0.04],[0,0.04]], tol: 0.01 },
  },
};
