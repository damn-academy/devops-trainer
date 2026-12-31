// Fröbel star, traditional (German kindergarten material of the 19th century): four strips
// folded in half and woven into a square knot, locked by a second woven square, with eight
// flat points folded from the strip ends (steps 1–21 of the classic instructions, as given
// by mathematische-basteleien.de), and eight cone tips: the eight strip ends that stay free
// are wound into cones in the final pose (shaping `cone`), four on each face. Package P0;
// checked by the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { LineRef, ModelDef, Op, PointRef, Shaping, StepDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, tag, turnOver, valley, weave } from '../../../../engine/fold/ops';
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

// The woven knot lies in the frame between x = X0 … X0 + 2w and y = 0 … 2w; C is its centre.
const X0 = 0.5 - 2 * w;
const C: Vec2 = [X0 + w, w];
/** A paper point of strip k, at n strip widths along it and in the middle of its width. */
const at = (k: number, n: number): PointRef => P.sheet(k, n * w, w / 2);

/**
 * One flat point (steps 12–17): the strip that leaves the knot downwards on the left is turned
 * twice at 45°, first to the left and away and then upwards, which makes the point; then it is laid over
 * the knot's left column and slid under the small square at the bottom left (`stacks`: the
 * layer of that square, the strip, the layer beneath). The model is not turned between points:
 * the k-th point is the first one turned by k quarter turns about the knot's centre.
 */
/** A point of the folded frame turned by k quarter turns about the knot's centre. */
const turn = (k: number, x: number, y: number): Vec2 => {
  let dx = x - C[0];
  let dy = y - C[1];
  for (let i = 0; i < k; i++) [dx, dy] = [-dy, dx];
  return [C[0] + dx, C[1] + dy];
};

function flatPoint(k: number, stacks: PointRef[], back: boolean): Op[] {
  const T = (x: number, y: number) => turn(k, x, y);
  const ln = (a: Vec2, b: Vec2) => L.now(T(...a), T(...b));
  const pt = (x: number, y: number) => P.now(...T(x, y));
  const [x0, y0] = [C[0] - w, C[1] - w];
  return [
    // On the front the strip is turned away, behind the star, as the classic instructions say;
    // on the back the same turn is a valley fold.
    (back ? valley : mountain)({ line: ln([x0 + w, y0], [x0, y0 - w]), moving: pt(x0 + w / 2, y0 - 0.3), layers: { top: 1 } }),
    valley({ line: ln([x0 - w, y0], [x0, y0 - w]), moving: pt(x0 - 0.2, y0 - w / 2), layers: { top: 1 } }),
    valley({ line: ln([x0, y0], [x0, y0 + 1]), moving: pt(x0 - w / 2, y0 + 0.2), layers: { top: 1 }, stacks: [stacks] }),
  ];
}

// The layers each point's strip is slid between, found by folding the model in the kernel.
const FRONT: PointRef[][] = [
  [at(0, 15), at(3, 19), at(3, 16)],
  [at(1, 15), at(0, 19), at(0, 16)],
  [at(2, 15), at(1, 19), at(1, 16)],
  [at(3, 20), at(2, 19), at(3, 15)],
];
const BACK: PointRef[][] = [
  [at(0, 12), at(1, 8), at(1, 11)],
  [at(3, 12), at(0, 8), at(0, 11)],
  [at(2, 12), at(3, 8), at(3, 11)],
  [at(1, 7), at(2, 8), at(1, 12)],
];
// The second woven square (classic steps 7–11): the top layer of four strip ends is folded
// over the knot one after another, and the last one is threaded under the first (`stacks`:
// the green fold, the yellow strip, the layer under the green fold).
const Y2 = 2 * w;
const square2: Op[][] = [
  [valley({ line: L.now([0, Y2], [1, Y2]), moving: P.now(X0 + w / 2, 0.3), layers: { top: 1 } })],
  [valley({ line: L.now([X0, 0], [X0, 1]), moving: P.now(0.2, w / 2), layers: { top: 1 } })],
  [valley({ line: L.now([0, 0], [1, 0]), moving: P.now(X0 + 1.5 * w, -0.3), layers: { top: 1 } })],
  [valley({ line: L.now([X0 + 2 * w, 0], [X0 + 2 * w, 1]), moving: P.now(0.8, 1.5 * w), layers: { top: 1 }, stacks: [[at(3, 15), at(2, 16), at(2, 13)]] })],
];

/**
 * The eight free ends after the points: two side by side in each direction, beside the knot.
 * The inner one starts at the knot's edge, the outer one beyond the tip of the point that lies
 * over it. Each is tagged as a region, with the line across it where its cone starts.
 */
const ENDS = [0, 1, 2, 3].flatMap((k) =>
  [0, 1].map((col) => {
    const x0 = C[0] - w + col * w;
    const y0 = C[1] + w * (col ? 2 : 1);
    const e = 1e-3;
    const poly = ([[x0 + e, y0 + e], [x0 + w - e, y0 + e], [x0 + w - e, C[1] + 1], [x0 + e, C[1] + 1]] as Vec2[]).map(([x, y]) => turn(k, x, y));
    const line: LineRef = L.now(turn(k, x0, y0), turn(k, x0 + w, y0));
    return { name: `tip-${k}-${col}`, poly, line };
  }),
);

const SIDES = [bi('нижней', 'bottom'), bi('правой', 'right'), bi('верхней', 'top'), bi('левой', 'left')];
const pointStep = (k: number, stacks: PointRef[], back: boolean): StepDef => ({
  do: flatPoint(k, stacks, back),
  say:
    k === 0 && !back
      ? bi(
          'Сложите первый зубец из полоски, которая выходит из узла вниз слева. Перегните её назад складкой «гора» под углом 45°, чтобы она ушла влево, затем согните её ещё раз под углом 45° вверх: внизу получится острый уголок. Положите полоску вдоль левого столбца узла и просуньте её конец под маленький квадрат внизу слева, а потом вытяните его вверх.',
          'Fold the first point from the strip that leaves the knot downwards on the left. Fold it back with a mountain fold at 45° so that it points to the left, then fold it again at 45° upwards, so that a sharp corner forms at the bottom. Lay the strip along the left column of the knot, slide its end under the small square at the bottom left, and pull it out upwards.',
        )
      : back && k === 0
        ? bi('Сложите зубец на нижней стороне узла. На этой стороне первая складка под углом 45° — «долина», вторая тоже «долина», а затем полоска ложится вдоль столбца узла и уходит под маленький квадрат.', 'Fold a point on the bottom side of the knot. On this face the first 45° fold is a valley fold, the second one is a valley fold too, and then the strip is laid along the column of the knot and goes under the small square.')
        : bi(`Сложите так же зубец на ${SIDES[k].ru} стороне узла.`, `Fold a point on the ${SIDES[k].en} side of the knot in the same way.`),
  check: bi(`На ${SIDES[k].ru} стороне узла торчит острый треугольный зубец, а конец полоски выходит из-под квадрата.`, `A sharp triangular point sticks out on the ${SIDES[k].en} side of the knot, and the end of the strip comes out from under the square.`),
});

export const froebelStar: ModelDef = {
  id: 'origami.model.froebel-star',
  title: bi('Звезда Фрёбеля', 'Fröbel star'),
  blurb: bi('Четыре полоски, сложенные пополам, сплетаются в квадратный узел, а из их концов складываются восемь плоских зубцов и восемь объёмных кульков рождественской звезды Фрёбеля.', 'Four strips folded in half are woven into a square knot, and their ends are folded into the eight flat points and the eight cone-shaped tips of the Christmas star named after Fröbel.'),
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
  difficulty: 4,
  minutes: 40,
  designNote: bi('Узел звезды держится без клея, потому что каждая полоска обнимает соседнюю: красная обнимает синюю, синяя жёлтую, жёлтая зелёную, а зелёная снова красную. Такое кольцо нельзя положить стопкой, где одна полоска целиком лежит над другой, поэтому в каждом из четырёх квадратов узла сверху оказывается своя полоска. Полоски в схеме разного цвета, чтобы было видно, какая из них где лежит; настоящую звезду обычно складывают из одноцветных. Второй квадрат запирает узел, восемь плоских зубцов складываются из концов полосок, а последние восемь концов сворачиваются в кульки, по четыре на каждой стороне звезды. Без кульков звезда остаётся плоской восьмиконечной.', 'The knot holds without glue because every strip embraces its neighbour: red embraces blue, blue embraces yellow, yellow embraces green, and green embraces red again. Such a ring cannot be laid as a stack in which one strip lies wholly above another, so a different strip is on top in each of the four squares of the knot. The strips in the diagram have different colours so that one can see which lies where; a real star is usually folded from strips of one colour. A second woven square locks the knot, eight flat points are folded from the strip ends, and the last eight ends are rolled into cones, four on each face of the star. Without the cones the star stays flat with eight points.'),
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
      check: bi('В середине лежит квадрат из четырёх клеток, и в каждой клетке сверху своя полоска. Из узла торчат восемь концов, по два в каждую сторону.', 'A square of four cells lies in the middle, and a different strip is on top in each cell. Eight ends stick out of the knot, two in each direction.'),
    },
    {
      do: square2[0],
      say: bi('Начните второй квадрат. Верхний слой полоски, которая выходит из узла вверх слева, перегните вниз по верхнему краю узла.', 'Start the second square. Fold the top layer of the strip that leaves the knot upwards on the left down along the top edge of the knot.'),
      check: bi('Перегнутая полоска лежит поверх левого столбца узла и уходит вниз.', 'The folded strip lies over the left column of the knot and runs downwards.'),
    },
    {
      do: square2[1],
      say: bi('Верхний слой полоски, которая выходит из узла влево снизу, перегните вправо по левому краю узла, поверх только что сложенной полоски.', 'Fold the top layer of the strip that leaves the knot to the left at the bottom over to the right along the left edge of the knot, on top of the strip you have just folded.'),
      check: bi('Эта полоска лежит поверх нижнего ряда узла и уходит вправо.', 'This strip lies over the bottom row of the knot and runs to the right.'),
    },
    {
      do: square2[2],
      say: bi('Верхний слой полоски, которая выходит из узла вниз справа, перегните вверх по нижнему краю узла.', 'Fold the top layer of the strip that leaves the knot downwards on the right up along the bottom edge of the knot.'),
      check: bi('Полоска лежит поверх правого столбца узла и уходит вверх.', 'The strip lies over the right column of the knot and runs upwards.'),
    },
    {
      do: square2[3],
      say: bi('Верхний слой полоски, которая выходит из узла вправо сверху, перегните влево по правому краю узла и проденьте её конец под первую полоску второго квадрата, в петлю у её сгиба. Протяните полоску до конца.', 'Fold the top layer of the strip that leaves the knot to the right at the top over to the left along the right edge of the knot, and thread its end under the first strip of the second square, through the loop at its fold. Pull the strip all the way through.'),
      check: bi('Второй квадрат лежит поверх первого, и каждая его полоска придавлена соседней, как в первом квадрате. Из звезды снова торчат восемь концов, по два в каждую сторону.', 'The second square lies on top of the first, and each of its strips is held down by its neighbour, as in the first square. Eight ends stick out of the star again, two in each direction.'),
    },
    ...FRONT.map((st, k) => pointStep(k, st, false)),
    {
      do: [turnOver()],
      say: bi('Переверните звезду. На обратной стороне тоже торчат по два конца в каждую сторону, и из верхних слоёв складываются ещё четыре зубца.', 'Turn the star over. On the back, two ends also stick out in each direction, and four more points are folded from their top layers.'),
      check: bi('Сверху видны концы, из которых ещё не сложены зубцы.', 'The ends from which no points are folded yet are on top.'),
    },
    ...BACK.map((st, k) => pointStep(k, st, true)),
    {
      do: ENDS.map((e) => tag(e.name, { region: e.poly })),
      say: bi('Сверните оставшиеся восемь концов в кульки. Каждый конец оберните вокруг пальца или карандаша у самого узла так, чтобы полоска пошла по спирали и сузилась к вершине. Кульки встают над обеими сторонами звезды, по четыре на каждой.', 'Roll the remaining eight ends into cones. Wrap each end round a finger or a pencil right at the knot so that the strip runs in a spiral and narrows towards the tip. The cones stand over both faces of the star, four on each.'),
      check: bi('Над каждой стороной звезды стоят четыре кулька, а между ними лежат плоские зубцы. Если кулёк разворачивается, подклейте кончик полоски каплей клея.', 'Four cones stand over each face of the star, with the flat points lying between them. If a cone unrolls, fix the end of the strip with a drop of glue.'),
    },
  ],
  final: {
    shaping: ENDS.map((e): Shaping => ({ kind: 'cone', region: e.name, line: e.line })),
    view: { yaw: 30, pitch: 35 },
  },
  expect: {
    // From the kernel (the star lies back up): the points lie over the neighbouring ends, so the
    // outline is the cross of the eight ends, which differ in length after the folds.
    flat: {
      silhouette: [[0.76,0.08],[0.5,0.08],[0.5,0.26],[0.46,0.26],[0.46,0.34],[0.42,0.34],[0.42,0.08],[0.24,0.08],[0.24,0.04],[0.16,0.04],[0.16,0],[0.42,0],[0.42,-0.18],[0.46,-0.18],[0.46,-0.26],[0.5,-0.26],[0.5,0],[0.68,0],[0.68,0.04],[0.76,0.04]],
      tol: 0.01,
    },
  },
};
