import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { P } from '../../../../engine/fold/refs';
import { folds, MASU_STEPS } from './masu';

// A basket with a handle from a square: the masu sequence, but the two opened
// corners do not wrap over the end walls into the box. They stand up from the
// top edge of the end walls and lean inwards until their tips meet over the
// middle of the box, so the pointed corners make the arch of the handle. The
// gussets lie against the end walls as in the masu.

/** The last masu step with the text for raising the basket. */
const LAST: ModelDef['steps'][number] = {
  ...(MASU_STEPS[MASU_STEPS.length - 1] as Exclude<ModelDef['steps'][number], { use: string }>),
  say: bi(
    'Сложите к средней линии две стороны с загнутыми углами, по уже готовым складкам. Затем поднимите стенки, как у масу: длинные стенки встают по краям дна, уголки в углах складываются пополам и прижимаются к торцам. Острые концы не заводите внутрь, а поставьте вверх над торцами и наклоните друг к другу, пока их кончики не сойдутся над серединой коробки: это ручка корзинки.',
    'Fold the two sides with the folded corners to the middle line along the creases you already made. Then raise the walls as in the masu: the long walls stand up along the bottom, and the corner gussets fold in half and press against the end walls. Do not bring the pointed ends inside: stand them up above the end walls and lean them towards each other until their tips meet over the middle of the box. They are the handle of the basket.',
  ),
  check: bi('Корзинка стоит на квадратном дне, а два острых конца аркой сходятся над ней.', 'The basket stands on its square bottom, and the two pointed ends meet over it as an arch.'),
};

/**
 * The masu ending (masu.ts, MASU_RAISED) with the opened corners raised as a handle: the
 * top edge of the end wall folds by 29°, so the corner leans inwards and its tip, half a
 * blintz side away, comes within a hair of the other tip over the middle (sin 29° · 1/2 ≈ 1/4).
 * Where the gusset lies doubled under that edge, the corner's side triangle stays folded
 * flat against it.
 */
const BASKET_RAISED: Shaping[] = [
  ...folds([0.25, 0.5], [0.5, 0.25], 90),
  // The corner folded inside each long wall leans in by 3°, as in the masu.
  ...folds([0.125, 0.375], [0.375, 0.125], 177),
  ...folds([0, 0.25], [0.25, 0], 87),
  ...folds([0.25, 0.5], [0.5, 0.75], 90),
  ...folds([0.125, 0.625], [0.375, 0.875], 29),
  ...folds([0, 0.5], [0.125, 0.625], -29),
  ...folds([0, 0.5], [0.25, 0.5], -178),
  ...folds([0.25, 0.5], [0.125, 0.625], 178),
  ...folds([0.125, 0.625], [0, 0.75], 178),
  ...folds([0.125, 0.375], [0.25, 0.5], 90),
  ...folds([0, 0.25], [0.125, 0.375], -90),
  { kind: 'stand', at: P.center() },
];

export const basket: ModelDef = {
  id: 'origami.model.basket',
  title: bi('Корзинка с ручкой', 'Basket with a handle'),
  blurb: bi(
    'Квадратная корзинка из одного листа: стенки и дно складываются как у масу, а два острых конца листа поднимаются над ней и сходятся аркой ручки.',
    'A square basket from one sheet: the walls and bottom fold as in the masu, and two pointed ends of the sheet rise over it and meet as the arch of the handle.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе традиционной масу.', 'Designed for the course from the traditional masu.'),
    sources: ['gilad-masu'],
  },
  designNote: bi(
    'Модель курса. Корзинка повторяет традиционную масу до последнего шага и меняет только концовку: острые концы, которые в масу заходят через стенку на дно, здесь остаются снаружи и становятся ручкой. Каждый конец длиной в половину стороны «блинчика» наклонён внутрь на 29°, поэтому кончики сходятся над серединой дна шириной в ту же половину. Прежний вариант из прямоугольника с запирающимися концами полосы мы заменили, потому что его ручка не встаёт без зазоров в углах. Мы проверили только то, что это вариация масу из базы Гилада Аарони; с авторскими корзинками-масу её отдельно не сравнивали.',
    'A course model. The basket follows the traditional masu up to the last step and changes only the ending: the pointed ends, which in the masu go over the wall onto the bottom, stay outside here and become the handle. Each end, half a blintz side long, leans inwards by 29°, so the tips meet over the middle of a bottom of the same half side. We replaced the earlier rectangle design with locking strip ends, because its handle cannot rise without gaps at the corners. We checked only that this is a variation of the masu from Gilad Aharoni’s database; we did not compare it with authored masu baskets.',
  ),
  catalog: { category: 'boxes', tags: ['basket', 'gift', 'table', 'masu'], occasions: ['party', 'children', 'birthday', 'table'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.green', back: 'paper.white', kinds: ['kami', 'washi', 'kraft'] },
  difficulty: 2,
  minutes: 12,
  steps: [...MASU_STEPS.slice(0, -1), LAST],
  final: {
    shaping: BASKET_RAISED,
    // Seen from the side, so the arch of the handle shows against the sky.
    view: { yaw: 180, pitch: 30 },
  },
  expect: {
    // Hand check: the last flat state is the masu's (masu.ts): the opened corners at
    // (0, 1) and (1, 0), the folded sides ending on x + y = 3/4 and x + y = 5/4.
    flat: { silhouette: [[0, 0.75], [0, 1], [0.25, 1], [1, 0.25], [1, 0], [0.75, 0]], tol: 0.01 },
  },
};
