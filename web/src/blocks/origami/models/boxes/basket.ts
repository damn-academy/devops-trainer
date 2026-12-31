import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef, Shaping } from '../../../../engine/fold/types';
import { tag, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { MASU_RAISED, MASU_STEPS } from './masu';

// A basket with a handle: a masu from a square of side 1 (sheet 0, the masu's
// own steps) and a handle from a strip of the same paper (sheet 1), folded in
// half lengthwise. The strip's ends stand inside the box against two opposite
// walls, and its middle bends into an arch over the box.
//
// The masu's floor is √2/4 ≈ 0.354 wide and its walls √2/8 ≈ 0.177 high. The
// handle's legs are as long as the walls; the arch between them is seven equal
// pieces turned by 30° at six bends (the shaping `curl`), so it starts and ends
// upright, and with pieces A long it spans (2 + √3)·A between the legs. With
// A = 0.08 the legs stand 0.3 apart, about 0.03 inside the walls.

const A = 0.08;
const LEG = Math.SQRT2 / 8;
const ARCH = 7 * A;
/** The strip: as long as both legs and the arch, and twice as wide as the folded handle. */
const LEN = 2 * LEG + ARCH;
const W = 0.1;
/** The strip lies on the table where no line of the masu's steps crosses it (as in masu-with-divider). */
const X0 = 2.5;
const Y0 = -1;
const H = (x: number, y: number): PointRef => P.sheet(1, x, y);
/** The top of the arch above the floor: a leg, then the rise of the first three pieces (1 + sin 60° + sin 30°). */
const TOP = LEG + A * (1 + Math.sqrt(3) / 2 + 0.5);

const BASKET_RAISED: Shaping[] = [
  // The box rises as the masu does and stands on its floor.
  ...MASU_RAISED.filter((x) => x.kind !== 'stand'),
  { kind: 'stand', sheet: 0, at: P.center() },
  // The handle's middle bends into the arch, the legs stand on the floor of the box
  // against the middles of two opposite walls, and the top of the arch is over the centre.
  { kind: 'curl', region: 'arch', radius: A / (Math.PI / 6) },
  { kind: 'stand', sheet: 1, on: [H(0, 0), H(0, W / 2), H(LEN, 0)] },
  { kind: 'place', sheet: 1, move: { from: H(LEN / 2, W / 4), to: P.center(), offset: [0, 0, TOP + 0.01] } },
];

export const basket: ModelDef = {
  id: 'origami.model.basket',
  title: bi('Корзинка с ручкой', 'Basket with a handle'),
  blurb: bi(
    'Квадратная корзинка: масу из одного листа и ручка-арка из полоски той же бумаги, концы которой стоят внутри коробки у стенок.',
    'A square basket: a masu from one sheet and an arched handle from a strip of the same paper, whose ends stand inside the box against the walls.',
  ),
  origin: { kind: 'course', note: bi('Модель собрана для курса из традиционной масу и полоски-ручки.', 'Put together for the course from the traditional masu and a strip handle.'),
    sources: ['gilad-masu'],
  },
  designNote: bi(
    'Модель курса. Коробка — традиционная масу без изменений, а ручка — полоска той же бумаги, сложенная вдоль пополам для жёсткости. Её концы длиной в высоту стенки вставляют внутрь коробки у середин двух противоположных стенок, а середина выгибается аркой: ножки стоят на 0,3 стороны листа друг от друга, чуть внутри стенок, и верх арки поднимается над краем коробки примерно на высоту стенки. Корзинки из масу с ручкой-полоской делают давно, и в этом приёме нет авторской находки; прежний вариант, где ручкой служили острые концы самого листа, мы заменили, потому что в объёме он читался как коробка с приоткрытой крышкой, а не как корзинка. С авторскими корзинками из базы Гилада Аарони модель отдельно не сравнивали.',
    'A course model. The box is the traditional masu unchanged, and the handle is a strip of the same paper folded in half lengthwise for stiffness. Its ends, as long as the wall is high, go inside the box against the middles of two opposite walls, and its middle bends into an arch: the legs stand 0.3 of the sheet’s side apart, just inside the walls, and the top of the arch rises above the rim by about the height of a wall. Masu baskets with a strip handle are an old craft, and the move is nobody’s invention; we replaced the earlier design, whose handle was the pointed ends of the sheet itself, because in 3D it read as a box with a half-open lid rather than as a basket. The model was not compared separately with authored baskets in Gilad Aharoni’s database.',
  ),
  catalog: { category: 'boxes', tags: ['basket', 'gift', 'table', 'masu'], occasions: ['party', 'children', 'birthday', 'table'], sheets: 2, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu'] },
  paper: {
    shape: 'square',
    sizeCm: [15, 30],
    front: 'paper.green',
    back: 'paper.white',
    kinds: ['kami', 'washi', 'kraft'],
    sheets: [{ shape: 'square' }, { shape: 'custom', polygon: [[0, 0], [LEN, 0], [LEN, W], [0, W]], at: [X0, Y0] }],
  },
  difficulty: 2,
  minutes: 15,
  steps: [
    ...MASU_STEPS,
    {
      do: [
        valley({ line: L.through(H(0, W / 2), H(LEN, W / 2)), moving: H(LEN / 2, W * 0.9), name: 'handle' }),
        tag('arch', { region: [[X0 + LEG, Y0 - 0.01], [X0 + LEG + ARCH, Y0 - 0.01], [X0 + LEG + ARCH, Y0 + W + 0.01], [X0 + LEG, Y0 + W + 0.01]] }),
      ],
      say: bi(
        'Отрежьте от такого же листа полоску шириной в десятую часть его стороны и длиной чуть меньше стороны: для листа 15\u00a0см это 1,5 на 13,8\u00a0см. Сложите её вдоль пополам цветной стороной наружу. Отмерьте от каждого конца высоту стенки коробки, вставьте эти концы внутрь масу у середин двух противоположных стенок, а середину полоски выгните аркой над коробкой.',
        'Cut a strip from a sheet like the first one, a tenth of its side wide and a little shorter than its side: for a 15\u00a0cm sheet that is 1.5 by 13.8\u00a0cm. Fold it in half lengthwise with the coloured side out. Measure the height of the box wall from each end, put these ends inside the masu against the middles of two opposite walls, and bend the middle of the strip into an arch over the box.',
      ),
      check: bi('Ножки ручки стоят на дне у стенок, а арка поднимается над серединой коробки.', 'The legs of the handle stand on the floor against the walls, and the arch rises over the middle of the box.'),
    },
  ],
  final: {
    shaping: BASKET_RAISED,
    // Seen from the side and a little above, so the arch of the handle shows over the open box.
    view: { yaw: 70, pitch: 62 },
  },
  expect: {
    // Hand check: the last flat state of the box is the masu's (masu.ts): the opened corners
    // at (0, 1) and (1, 0), the folded sides ending on x + y = 3/4 and x + y = 5/4. The strip,
    // folded in half along its length, lies apart: [X0, X0 + LEN] × [Y0, Y0 + W/2].
    flat: {
      silhouette: [[0, 0.75], [0, 1], [0.25, 1], [1, 0.25], [1, 0], [0.75, 0]],
      others: [[[X0, Y0], [X0 + LEN, Y0], [X0 + LEN, Y0 + W / 2], [X0, Y0 + W / 2]]],
      tol: 0.01,
    },
  },
};
