import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A sled seen from the side, from two strips: the seat and the runner. The
// seat is a red 10 : 1 strip with both ends folded down at 45 degrees, so it
// stands on two legs. The runner is a longer brown strip: a 45-degree fold
// near its front end turns the end straight up, and a second one turns its
// tip back over the front of the seat, as the curled front of a sled.

const RL = 1.17, RW = 0.05;
const RUNNER: Vec2[] = [[0, 0], [RL, 0], [RL, RW], [0, RW]];

export const sled: ModelDef = {
  id: 'origami.model.sled',
  title: bi('Сани', 'Sled'),
  blurb: bi(
    'Сани сбоку: красное сиденье на двух ножках и коричневый полоз, загнутый спереди вверх и назад.',
    'A sled seen from the side: a red seat on two legs and a brown runner whose front curls up and back.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Сани собраны из двух полосок: сиденья и полоза. Сиденье — красная полоска 10 : 1, у которой оба конца загнуты вниз складками под 45 градусов, поэтому она стоит на двух ножках. Полоз — коричневая полоска подлиннее: складка под 45 градусов у переднего конца поднимает его вертикально, а вторая такая же загибает кончик назад над сиденьем. Во втором проходе сани были красной полосой с одним загнутым концом, и зритель видел в ней колено трубы; сиденье на ножках и отдельный загнутый полоз дают силуэт саней.',
    'The sled is made of two strips: the seat and the runner. The seat is a red 10 : 1 strip with both ends folded down at 45 degrees, so it stands on two legs. The runner is a longer brown strip: a 45-degree fold near its front end turns the end straight up, and a second one turns its tip back over the seat. In the second pass the sled was a red strip with one end turned up, and viewers saw a pipe elbow in it; the seat on legs and the separate curled runner give the silhouette of a sled.',
  ),
  catalog: {
    category: 'vehicles', tags: ['winter', 'santa'], occasions: ['new-year', 'children'],
    sheets: 2, bases: [], techniques: ['origami.valley'],
  },
  paper: {
    shape: 'strip', ratio: 10, sizeCm: [3, 30], front: 'paper.red', back: 'paper.red', kinds: ['kami'],
    sheets: [
      { shape: 'strip', ratio: 10 },
      { shape: 'custom', polygon: RUNNER, front: 'paper.brown', back: 'paper.brown', at: [0, -2] },
    ],
  },
  difficulty: 1,
  minutes: 6,
  steps: [
    { do: [valley({ line: now([0.14, 0], [0.24, 0.1]), moving: P.paper(0.01, 0.05) })], say: bi(
      'Положите красную полоску вдоль стола. Загните её левый конец вниз по косой складке под 45 градусов, примерно на седьмую часть длины от края: конец повернёт вниз под прямым углом и станет передней ножкой.',
      'Lay the red strip along the table. Fold its left end down along a 45-degree fold about a seventh of the length from the edge: the end turns down at a right angle and becomes the front leg.',
    ), check: bi('Левый конец полоски смотрит вниз.', 'The left end of the strip points down.') },
    { do: [valley({ line: now([0.86, 0], [0.76, 0.1]), moving: P.paper(0.99, 0.05) })], say: bi(
      'Так же загните вниз правый конец: получится сиденье на двух ножках.',
      'Fold the right end down in the same way: this gives a seat on two legs.',
    ), check: bi('Обе ножки одной длины и стоят ровно.', 'Both legs have the same length and stand level.') },
    { do: [valley({ line: L.through(P.sheet(1, 0.32, 0), P.sheet(1, 0.27, RW)), moving: P.sheet(1, 0.01, RW / 2) })], say: bi(
      'Возьмите коричневую полоску полоза и загните её левый конец вверх складкой под 45 градусов, на четверть длины от края: конец встанет вертикально.',
      'Take the brown strip of the runner and fold its left end up along a 45-degree fold a quarter of the length from the edge: the end stands upright.',
    ), check: bi('Левый конец полоза поднят вверх под прямым углом.', 'The left end of the runner is raised at a right angle.') },
    { do: [valley({ line: L.through(P.sheet(1, 0.07, 0), P.sheet(1, 0.12, RW)), moving: P.sheet(1, 0.01, RW / 2) })], say: bi(
      'Загните кончик поднятого конца вправо такой же складкой под 45 градусов: полоз загнётся крючком.',
      'Fold the tip of the raised end to the right along another 45-degree fold: the runner curls into a hook.',
    ), check: bi('Полоз похож на длинную букву L с крючком наверху.', 'The runner looks like a long L with a hook at the top.') },
    { do: [weave({ piece: P.sheet(1, 0.8, RW / 2), to: P.now(0.6, -0.165) })], say: bi(
      'Поставьте сиденье ножками на полоз так, чтобы загнутый конец полоза поднимался перед передней ножкой, а крючок лёг на край сиденья. Ножки можно приклеить к полозу.',
      'Stand the seat with its legs on the runner so that the curled end of the runner rises in front of the front leg and the hook rests on the edge of the seat. You can glue the legs to the runner.',
    ), check: bi('Сиденье стоит на полозе, а загнутый нос полоза поднимается спереди.', 'The seat stands on the runner, and the curled nose of the runner rises at the front.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.86, 0], [0.76, 0.1], [0.24, 0.1], [0.19, 0.05], [0.19, 0.06], [0.12, 0.06], [0.07, 0.01], [0.07, -0.14], [0.12, -0.19], [0.97, -0.19], [0.97, -0.14], [0.86, -0.14]], holes: [[[0.24, 0], [0.76, 0], [0.76, -0.14], [0.24, -0.14]], [[0.15, 0.01], [0.14, 0], [0.14, -0.14], [0.12, -0.14], [0.12, 0.01]]], tol: 0.01 } },
};
