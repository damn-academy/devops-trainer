// The traditional lily: four petals from a square, folded from the frog base.
// The petal flaps of the base fold down one face at a time, every face is
// narrowed to the spine, and the long narrow flaps become the petals, curled
// outward around the closed point at the bottom (PPHP, "The Lily / Iris":
// four petals from a square; the earliest known illustration is in the Kan no
// mado, usually dated 1845).
//
// Frame after the frog base: the spine is the vertical x = SP, the side corners
// lie at height H, the base's top point (the sheet's centre and all four corners)
// lies at TOP. A petal flap folded down ends with its tip at H − (TOP − H).

import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { rotate, tag, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const K = 1 - Math.SQRT1_2;
export const SP = 0.25 + K / 2;
export const H = 0.25;
const TOP = (Math.SQRT2 + 1) / 4;
const TIP = H - (TOP - H);
// A narrowing crease halves the 22.5° between a lower edge and the spine at the tip.
const TN = Math.tan(Math.PI / 16);

/** Fold the front petal flap down along the line through the side corners. */
export const petalDown: Op = valley({ line: L.now([-1, H], [2, H]), moving: P.now(SP + 0.004, 0.45) });
/** Turn one page from left to right about the spine. */
export const pageRight = (y = 0.3): Op => valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP - 0.05, y), layers: 'page' });
/** Fold the lower edges of every face to the spine, the left one (sg = −1) or the right one (sg = 1). */
export const narrowAll = (sg: -1 | 1): Op =>
  valley({ line: L.now([SP, TIP], [SP + sg * TN * (H - TIP), H]), moving: P.now(SP + sg * 0.12, H - 0.02), layers: 'all' });

// The narrowing swings the side corner (0.25, H) across its crease, to the top of the narrowed model.
const NARROW_TOP = (() => {
  const d = [-TN, 1].map((v) => v / Math.hypot(TN, 1));
  const v = [0.25 - SP, H - TIP];
  const t = v[0] * d[0] + v[1] * d[1];
  return TIP + 2 * t * d[1] - v[1];
})();
/** The height of the petals' hinge after the half turn about the middle of the outline. */
export const HINGE_UP = TIP + NARROW_TOP - H;
/** The four petals, named by the corner at each tip. */
export const PETALS = ['tr', 'bl', 'br', 'tl'] as const;
/** Tag each petal as a flap limited by the hinge line, so a shaping can take one petal. */
export const tagPetals = (): Op[] => PETALS.map((c) => tag(`petal.${c}`, { flapAt: P.corner(c), hinge: L.now([-1, HINGE_UP], [2, HINGE_UP]) }));

/** The steps both the lily and the iris share: the four petal flaps down, then the narrowing. */
export const petalsDownSteps = () => [
  st(
    petalDown,
    ['Опустите верхний клапан передней грани вниз по линии, соединяющей боковые углы.', 'Fold the top flap of the front face down along the line joining the side corners.'],
    ['Клапан смотрит острым концом вниз, а наверху открылась гладкая часть грани.', 'The flap points down, and the smooth part of the face is uncovered at the top.'],
  ),
  st(
    [pageRight(), pageRight()],
    ['Переложите две страницы слева направо, и сверху окажется следующая грань с поднятым клапаном.', 'Turn two pages from left to right: the next face with its flap still up comes to the top.'],
    ['Сверху снова лежит клапан, который смотрит вверх.', 'A flap pointing up lies on top again.'],
  ),
  st(petalDown, ['Опустите и этот клапан.', 'Fold this flap down too.'], ['На этой стороне оба верхних клапана смотрят вниз.', 'On this side both top flaps now point down.']),
  st(turnOver(), ['Переверните модель.', 'Turn the model over.'], ['Сверху лежит грань, клапан которой ещё смотрит вверх.', 'A face whose flap still points up now lies on top.']),
  st(petalDown, ['Опустите клапан и на этой стороне.', 'Fold the flap down on this side as well.'], ['Три клапана из четырёх смотрят вниз.', 'Three of the four flaps point down.']),
  st([pageRight(), pageRight()], ['Снова переложите две страницы слева направо.', 'Turn two pages from left to right again.'], ['Сверху лежит последний клапан, который ещё смотрит вверх.', 'The last flap that still points up lies on top.']),
  st(
    petalDown,
    ['Опустите последний клапан.', 'Fold the last flap down.'],
    ['Все четыре клапана смотрят вниз, фигура стала треугольником острием вниз.', 'All four flaps point down, and the shape is a triangle pointing down.'],
  ),
  st(
    [narrowAll(-1), narrowAll(1)],
    [
      'Сложите нижние края всех граней к средней линии, сначала левые, потом правые: нижняя часть станет узкой.',
      'Fold the lower edges of every face to the middle line, first the left ones, then the right ones: the lower part becomes narrow.',
    ],
    ['Фигура стала длинной и узкой, сверху остались четыре коротких уголка.', 'The shape is long and narrow, with four short corners left at the top.'],
  ),
];

export const lily: ModelDef = {
  id: 'origami.model.lily',
  title: bi('Лилия', 'Lily'),
  blurb: bi(
    'Четырёхлепестковая лилия из квадрата: её складывают из лягушки, сужают лепестки и закручивают их наружу карандашом.',
    'A four-petal lily from a square: it is folded from the frog base, the petals are narrowed and then curled outward with a pencil.',
  ),
  origin: traditional(
    'Традиционная японская модель. Самая ранняя известная иллюстрация есть в «Кан-но мадо», которую обычно датируют 1845 годом. По истории модели у Дэвида Митчелла, из квадрата складывают четырёхлепестковую лилию, а тем же способом из шестиугольника или треугольника получается трёхлепестковый ирис.',
    'A traditional Japanese model. The earliest known illustration is in the Kan no mado, usually dated 1845. According to David Mitchell’s history of the model, the four-petal lily is folded from a square, and the same method gives the three-petal iris from a hexagon or a triangle.',
    ['pphp-lily'],
  ),
  catalog: { category: 'traditional', tags: ['flower', 'lily', 'frog-base'], occasions: ['birthday', 'wedding', 'table'], sheets: 1, bases: ['origami.base.frog'], techniques: ['origami.valley', 'origami.turn-over', 'origami.rotate', 'origami.shaping'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.white', back: 'paper.gold', kinds: ['kami'] },
  difficulty: 3,
  minutes: 25,
  steps: [
    use('origami.base.frog'),
    ...petalsDownSteps(),
    st(
      [rotate({ deg: 180 }), ...tagPetals()],
      [
        'Поверните модель узким концом вверх, и четыре узких клапана станут лепестками. Отведите каждый лепесток от середины и закрутите его наружу, намотав на круглый карандаш, а потом осторожно снимите карандаш.',
        'Turn the model with the narrow end up: the four narrow flaps become the petals. Pull each petal away from the middle and curl it outward around a round pencil, then slide the pencil out carefully.',
      ],
      ['Четыре лепестка одинаковой длины расходятся от середины и закручены наружу, а внизу остался короткий острый конец.', 'Four petals of equal length spread from the middle and curl outward, and a short sharp point stays at the bottom.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 20 } },
  expect: { flat: { silhouette: [[0.3964, 0.2791], [0.3261, -0.0744], [0.3964, -0.1036], [0.4668, -0.0744]], tol: 0.01 } },
};
