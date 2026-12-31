// Inazuma (稲妻, "lightning"), a connected-crane model of Hiden senbazuru orikata
// (Kyoto, 1797). The plate (Met 2013.824, image 9, right page) and the Kuwana
// city page draw a strip three times as long as it is wide, cut into three
// squares; both cuts stop a little short of both long edges, so each pair of
// neighbouring cranes stays joined at two corners.
//
// Geometry. The sheet lies along x, 1 × 1/3: square A is [0, 1/3] × [0, 1/3],
// B is its mirror image to the right, C the mirror image of B. The slits run
// along x = 1/3 and x = 2/3 and stop E short of both edges, so the squares stay
// joined by two short bridges at the ends of each shared side. Two joints at
// both ends of a side force a crane onto the place of its neighbour: a flat
// state exists only with the cranes stacked (checked over all placements of
// the crane in the square, 31.12.2026). So B is folded from the other side and
// lies on A, the bridges at x = 1/3 fold as valleys, and C lies on B with the
// bridges at x = 2/3 folded as mountains, like the pages of a zigzag book. The
// finished cranes are eased apart by hand into the zigzag of the book's drawing.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, cut, rotate, turnOver } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { collapseStage, diagonals, middles, square, stageCp, type Slit, type CraneSquare } from './_connected';
import { st, traditional } from './_kit';

const K = 1 / 3;
const E = 0.008;
const A = square([0, 0], K);
const B = square([K, 0], K, 0, true);
const C = square([2 * K, 0], K);
const ALL: CraneSquare[] = [A, { map: B, flip: true }, C];
const bridge = (x: number, assign: 'V' | 'M') => [
  { a: [x, 0] as [number, number], b: [x, E] as [number, number], assign },
  { a: [x, K - E] as [number, number], b: [x, K] as [number, number], assign },
];
const J = [...bridge(K, 'V'), ...bridge(2 * K, 'M')];
const FIX: [number, number] = [0.02, 0.01];
const SLITS: Slit[] = [
  [[K, E], [K, K - E]],
  [[2 * K, E], [2 * K, K - E]],
];

/**
 * Two crane stages in one collapse: three cranes make every collapse slow, and the stages
 * that narrow and raise the legs, and that make the heads and lower the wings, are taught one by
 * one in the crane itself. A segment that both stages name takes the later assignment.
 */
function twoStages(n: number): ReturnType<typeof collapse> {
  const seen = new Map<string, number>();
  const creases = [...stageCp(n, ALL, SLITS).creases, ...stageCp(n + 1, ALL, SLITS).creases];
  const key = (c: (typeof creases)[number]) => [c.a, c.b].map((p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`).sort().join('|');
  creases.forEach((c, i) => seen.set(key(c), i));
  return collapse({ cp: { creases: creases.filter((c, i) => seen.get(key(c)) === i) }, fixed: P.paper(FIX[0], FIX[1]) });
}

export const inazuma: ModelDef = {
  id: 'origami.model.inazuma',
  title: bi('Инадзума', 'Inazuma'),
  blurb: bi(
    'Три журавля из полоски с двумя надрезами, которые не доходят до краёв: каждая пара соседей держится за два угла. Модель из книги 1797 года о тысяче журавлей.',
    'Three cranes from a strip with two cuts that stop short of the edges, so each pair of neighbours holds on at two corners. A model from the 1797 book of a thousand cranes.',
  ),
  origin: traditional(
    'Модель «Инадзума» (稲妻, «молния») из книги «Хидэн сэмбадзуру ориката», вышедшей в Киото в 1797 году. На её странице нарисована полоска втрое длиннее своей ширины с двумя надрезами, которые оставляют нетронутыми концы, и три журавля. Модели книги придумал Гидо Итиэн, настоятель храма Тёэн-дзи в Кувана.',
    'The Inazuma model (稲妻, "lightning") from Hiden senbazuru orikata, published in Kyoto in 1797. Its page shows a strip three times as long as it is wide with two cuts that leave their ends uncut, and three cranes. The models of the book were designed by Gidō Ichien, abbot of the Chōen-ji temple in Kuwana.',
    ['met-senbazuru-1797', 'kuwana-city', 'pphp-connected-cranes'],
  ),
  designNote: bi(
    'Каждый надрез оставляет два узких мостика на концах общей стороны, поэтому соседние журавли соединены в двух углах. Плоско такие журавли складываются только стопкой: средний журавль сложен с обратной стороны и лежит на первом, а третий лежит на среднем, как страницы книжки-гармошки. Готовую стопку разводят руками, и журавли встают зигзагом, как на рисунке книги.',
    'Each cut leaves two narrow bridges at the ends of the shared side, so neighbouring cranes are joined at two corners. Such cranes fold flat only as a stack: the middle crane is folded from the other side and lies on the first, and the third lies on the middle one, like the pages of a zigzag book. The finished stack is eased apart by hand, and the cranes stand in a zigzag as in the book’s drawing.',
  ),
  catalog: {
    category: 'traditional',
    tags: ['crane', 'connected cranes', 'senbazuru', 'japan', 'cut', 'rokoan'],
    occasions: ['wedding'],
    sheets: 1,
    bases: ['origami.base.preliminary', 'origami.base.bird'],
    techniques: ['origami.precrease', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: { shape: 'rect', ratio: 3, sizeCm: [10, 30], front: 'paper.red', back: 'paper.white', kinds: ['washi', 'kami'], cuts: true },
  difficulty: 4,
  minutes: 45,
  steps: [
    st(
      [cut({ from: P.paper(K, E), to: P.paper(K, K - E) }), cut({ from: P.paper(2 * K, E), to: P.paper(2 * K, K - E) })],
      [
        'Положите полоску белой стороной вверх, длинной стороной к себе, и разделите её на три квадрата. Разрежьте обе границы между квадратами, но не доводите надрезы до краёв: с каждой стороны оставьте по два-три миллиметра.',
        'Lay the strip white side up, long side towards you, and divide it into three squares. Cut along both borders between the squares, but stop each cut two or three millimetres short of both edges.',
      ],
      ['Три квадрата держатся друг за друга узкими мостиками у краёв полоски.', 'The three squares hold on to each other by narrow bridges at the edges of the strip.'],
    ),
    st(
      [...middles(A), ...middles(B), ...middles(C)],
      [
        'Сложите каждый квадрат пополам по горизонтали и по вертикали и разверните. Складывайте квадраты по одному и сгибайте только тот квадрат, с которым работаете.',
        'Fold each square in half horizontally and vertically and unfold. Fold the squares one at a time, bending only the square you are working on.',
      ],
      ['На каждом квадрате две средние линии, а мостики остались ровными.', 'Each square shows two middle lines, and the bridges are still flat.'],
    ),
    st(turnOver(), ['Переверните полоску цветной стороной вверх.', 'Turn the strip over, coloured side up.']),
    st(
      [...diagonals(A), ...diagonals(B), ...diagonals(C)],
      ['Сложите каждый квадрат по обеим диагоналям и разверните.', 'Fold each square along both diagonals and unfold.'],
      ['На каждом квадрате диагонали лежат впадинами, а средние линии гребнями.', 'On each square the diagonals are troughs and the middle lines are ridges.'],
    ),
    st(turnOver(), ['Переверните полоску белой стороной вверх.', 'Turn the strip white side up.']),
    st(
      collapseStage(1, ALL, FIX, SLITS, J),
      [
        'Сложите из каждого квадрата предварительную базовую форму, как в начале журавля. Мостики между первым и вторым квадратом перегните долиной, а между вторым и третьим горой: формы лягут стопкой, как страницы книжки-гармошки.',
        'Collapse each square into a preliminary base, as at the start of the crane. Fold the bridges between the first and the second square as valleys and those between the second and the third as mountains: the bases stack like the pages of a zigzag book.',
      ],
      ['Три предварительные базовые формы лежат стопкой, а мостики стали сгибами по их общим краям.', 'Three preliminary bases lie in a stack, and the bridges have become folds along their shared edges.'],
    ),
    st(
      collapseStage(2, ALL, FIX, SLITS),
      ['Сделайте из каждой формы базу «птица»: наметьте линии-змей и поднимите лепесток спереди и сзади.', 'Make a bird base from each preliminary base: crease the kite lines and lift the petal at the front and at the back.'],
      ['Три базы «птица» лежат стопкой.', 'Three bird bases lie in a stack.'],
    ),
    st(
      twoStages(3),
      [
        'Сузьте нижние ноги всех баз с обеих сторон, как в журавле, и поднимите их внутренними обратными складками. У каждого журавля одна нога станет шеей, а другая хвостом.',
        'Narrow the lower legs of all the bases on both sides, as in the crane, and raise them with inside reverse folds: on each crane one leg becomes the neck and the other the tail.',
      ],
      ['У всех журавлей узкие шея и хвост поднялись между слоями тела.', 'On every crane the narrow neck and tail rise between the layers of the body.'],
    ),
    st(
      twoStages(5),
      [
        'Отогните кончики шей внутренними обратными складками, чтобы получились головы, и опустите крылья. Крылья соседних журавлей держатся друг за друга мостиками, поэтому их опускают вместе.',
        'Bend the tips of the necks with inside reverse folds to make the heads, and fold the wings down. The wings of neighbouring cranes hold on to each other by the bridges, so they go down together.',
      ],
      ['Три журавля лежат стопкой и соединены мостиками у кончиков крыльев.', 'Three cranes lie in a stack, joined by the bridges at the tips of their wings.'],
    ),
    st(rotate({ deg: 45 }), ['Поверните стопку крыльями вверх.', 'Turn the stack wings up.']),
  ],
  final: { view: { yaw: 20, pitch: 25 } },
  expect: {
    flat: {
      silhouette: [[0.0076, 0.0844], [0.0037, 0.0752], [0.0147, 0.0166], [-0.0471, 0.0784], [-0.0433, 0.0691], [0.0228, -0.0272], [0.048, -0.0168], [0.0732, -0.0272], [0.1261, 0.0499], [0.1338, 0.0313], [0.1338, 0.0413], [0.1306, 0.0564], [0.1228, 0.058], [0.0814, 0.0166], [0.0923, 0.0752], [0.0885, 0.0844]],
      tol: 0.01,
    },
  },
};
