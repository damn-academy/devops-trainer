import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A jet seen from above, from three sheets: the fuselage, the wings and the
// tailplane. The fuselage is an 8 : 1 strip with both long edges folded to the
// middle (silver outside) and the nose tapered by two folds behind. The wings
// and the tailplane are blue squares folded in half along a diagonal; each
// lies under the fuselage with its right angle forward, so the wings sweep
// back like a jet's.

const WF = 0.5, TF = 0.2;
const WING: Vec2[] = [[0, 0], [WF, 0], [WF, WF], [0, WF]];
const TAIL: Vec2[] = [[0, 0], [TF, 0], [TF, TF], [0, TF]];
/** The square of sheet k folded in half along its diagonal from (0, 0) to (s, s). */
const halfDiag = (k: number, s: number) => valley({ line: L.through(P.sheet(k, 0, 0), P.sheet(k, s, s)), moving: P.sheet(k, 0.003, s - 0.01) });

export const jet: ModelDef = {
  id: 'origami.model.jet',
  title: bi('Реактивный самолёт', 'Jet'),
  blurb: bi(
    'Реактивный самолёт сверху: узкий серебристый фюзеляж, синие стреловидные крылья и такое же маленькое хвостовое оперение.',
    'A jet seen from above: a slim silver fuselage, blue swept wings and a small tailplane of the same shape.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Самолёт собран из трёх листов: фюзеляжа, крыльев и хвостового оперения. Фюзеляж — полоска 8 : 1, у которой длинные края сложены к середине серебристой стороной наружу, а нос сужен двумя складками назад. Крылья и оперение — синие квадраты, сложенные пополам по диагонали; каждый лежит под фюзеляжем прямым углом вперёд, поэтому крылья отведены назад, как у реактивного самолёта. Во втором проходе самолёт был ромбом со ступеньками, и зритель видел в нём ракету или рыбу; узкий фюзеляж и стреловидные крылья дают силуэт реактивного самолёта.',
    'The jet is made of three sheets: the fuselage, the wings and the tailplane. The fuselage is an 8 : 1 strip with its long edges folded to the middle, silver side out, and the nose tapered by two folds behind. The wings and the tailplane are blue squares folded in half along a diagonal; each lies under the fuselage with its right angle forward, so the wings sweep back as on a jet. In the second pass the jet was a diamond with steps, and viewers saw a rocket or a fish in it; the slim fuselage and the swept wings give the silhouette of a jet.',
  ),
  catalog: {
    category: 'vehicles', tags: ['plane', 'air'], occasions: ['children'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: {
    shape: 'strip', ratio: 8, sizeCm: [4, 32], front: 'paper.silver', back: 'paper.blue', kinds: ['kami'],
    sheets: [
      { shape: 'strip', ratio: 8 },
      { shape: 'custom', polygon: WING, front: 'paper.blue', back: 'paper.blue', at: [1.4, -2] },
      { shape: 'custom', polygon: TAIL, front: 'paper.blue', back: 'paper.blue', at: [2.2, -2] },
    ],
  },
  difficulty: 2,
  minutes: 10,
  steps: [
    { do: [
      valley({ line: now([0, 0.03125], [1, 0.03125]), moving: P.paper(0.5, 0.002) }),
      valley({ line: now([0, 0.09375], [1, 0.09375]), moving: P.paper(0.5, 0.123) }),
    ], say: bi(
      'Положите длинную полоску синей стороной вверх и вдоль стола. Сложите оба длинных края к средней линии: полоска станет вдвое уже и серебристой сверху.',
      'Lay the long strip blue side up and along the table. Fold both long edges to the centre line: the strip becomes half as wide and silver on top.',
    ), check: bi('Края встретились на середине, и сверху вся полоска серебристая.', 'The edges meet in the middle, and the whole strip is silver on top.') },
    { do: [mountain({ line: now([0, 0.05], [0.16, 0.03125]), moving: P.now(0.002, 0.033), layers: { top: 2 } })], say: bi(
      'Отогните назад нижний угол на левом конце по пологой линии, которая идёт к нижнему краю на шестую часть длины от конца.',
      'Fold the bottom corner at the left end behind along a shallow line that runs to the bottom edge a sixth of the length from the end.',
    ), check: bi('Левый конец снизу скошен.', 'The left end slopes at the bottom.') },
    { do: [mountain({ line: now([0, 0.075], [0.16, 0.09375]), moving: P.now(0.002, 0.092), layers: { top: 2 } })], say: bi(
      'Так же отогните назад верхний угол на левом конце: нос самолёта сузится.',
      'Fold the top corner at the left end behind in the same way: the nose of the jet narrows.',
    ), check: bi('Нос сужается к левому концу с обеих сторон одинаково.', 'The nose narrows towards the left end equally on both sides.') },
    { do: [halfDiag(1, WF)], say: bi(
      'Сложите большой синий квадрат пополам по диагонали: получатся крылья.',
      'Fold the large blue square in half along a diagonal: this gives the wings.',
    ), check: bi('Получился синий треугольник в два слоя.', 'You have a blue triangle two layers thick.') },
    { do: [halfDiag(2, TF)], say: bi(
      'Так же сложите пополам по диагонали маленький синий квадрат: получится хвостовое оперение.',
      'Fold the small blue square in half along a diagonal in the same way: this gives the tailplane.',
    ), check: bi('Маленький треугольник такой же формы, как крылья.', 'The small triangle has the same shape as the wings.') },
    { do: [weave({ piece: P.sheet(1, WF / 2 + 0.002, WF / 2 - 0.002), to: P.now(0.62, 0.0625), rotate: 225, under: true })], say: bi(
      'Подложите крылья под фюзеляж чуть дальше его середины, прямым углом к носу, а сгибом поперёк фюзеляжа. Концы крыльев отойдут назад. Крылья можно приклеить.',
      'Slide the wings under the fuselage a little behind its middle, with the right angle towards the nose and the fold across the fuselage. The wing tips sweep back. You can glue the wings in place.',
    ), check: bi('Крылья выступают с обеих сторон одинаково и отведены назад.', 'The wings stand out equally on both sides and sweep back.') },
    { do: [weave({ piece: P.sheet(2, TF / 2 + 0.002, TF / 2 - 0.002), to: P.now(0.97, 0.0625), rotate: 225, under: true })], say: bi(
      'Так же подложите оперение под хвост фюзеляжа, у самого заднего конца.',
      'Slide the tailplane under the tail of the fuselage in the same way, right at the back end.',
    ), check: bi('У самолёта большие крылья посередине и маленькое оперение сзади.', 'The jet has large wings in the middle and a small tailplane at the back.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.6228, 0.0937], [0.6228, 0.4161], [0.3005, 0.0937], [0.16, 0.0937], [0, 0.075], [0, 0.05], [0.16, 0.0312], [0.3005, 0.0312], [0.6228, -0.2911], [0.6228, 0.0312], [0.8627, 0.0312], [0.9728, -0.0789], [0.9728, 0.0312], [1, 0.0312], [1, 0.0937], [0.9728, 0.0937], [0.9728, 0.2039], [0.8627, 0.0937]], tol: 0.01 } },
};
