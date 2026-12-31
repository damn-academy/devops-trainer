// Paper lantern, the children's lantern with slits, as a course model: the sheet is folded in half,
// slit from the fold through both layers, unfolded, rolled into a tube and glued. The final shaping
// bends the uncut rims at the seams of the slits into a nine-sided ring and folds the strips out at
// the middle crease, so the 3D picture shows the tube with bulging ribs. Package P2, pass 3.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, tag, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

/** The slits, cut from the middle fold through both layers, a tenth of the length apart. */
const SLITS = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => k / 10);
/** Half the width of a slit's kerf: the two sides of a slit run on as seams through the uncut rims. */
const KERF = 0.0005;
const TOP = 1 / 1.6667;
/**
 * The tube: the rims above and below the slits bend at both seams of every slit. Nine sides need
 * 20° at each seam; the solve of the thin seam faces stops at about half the target, so the
 * shaping asks for 40°, which closes the ring (checked on the gate render, 31.12.2026).
 */
const RING = SLITS.flatMap((x) =>
  [x - KERF, x + KERF].flatMap((u) => [
    { kind: 'fold' as const, crease: { from: P.paper(u, 0), to: P.paper(u, 0.1) }, angle: -40 },
    { kind: 'fold' as const, crease: { from: P.paper(u, 0.5), to: P.paper(u, TOP) }, angle: -40 },
  ]),
);

export const lantern: ModelDef = {
  id: 'origami.model.lantern',
  title: bi('Фонарик', 'Paper lantern'),
  blurb: bi('Красный бумажный фонарик с прорезями: полоски между прорезями выгибаются наружу, как рёбра настоящего фонаря.', 'A red paper lantern with slits: the strips between the slits bow outwards like the ribs of a real lantern.'),
  origin: { kind: 'course', note: bi('Модель курса по мотивам детского фонарика с прорезями, который складывают к Новому году.', 'A course model after the children’s slit lantern made for New Year.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['lantern', 'decoration', 'garland'],
    occasions: ['new-year', 'children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.shaping'],
  },
  paper: { shape: 'rect', ratio: 1.6667, sizeCm: [20, 12], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'], cuts: true, start: 'colour-up' },
  difficulty: 1,
  minutes: 8,
  designNote: bi('Фонарик сложен из прямоугольника: от него отрезается полоска для ручки, лист складывается пополам вдоль, от сгиба через оба слоя делаются восемь прорезей, не доходящих до краёв, и лист разворачивается. Потом его сворачивают в трубку красной стороной наружу, склеивают края и слегка сжимают сверху, чтобы полоски выгнулись наружу. Так делают детский фонарик с надрезами; ход общий и встречается во многих сборниках поделок. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть фонарик Йенса-Хельге Дамена, сложенный без надрезов, так что совпадения с ним нет. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу (31.12.2026).', 'The lantern is folded from a rectangle: a strip is cut off for the handle, the sheet is folded in half lengthwise, eight slits that stop short of the edges are cut from the fold through both layers, and the sheet is unfolded. Then it is rolled into a tube with the red side out, the edges are glued, and the tube is pressed gently from the top so that the strips bow outwards. This is the children’s slit lantern; the method is common and appears in many craft books. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists a lantern by Jens-Helge Dahmen folded without slits, so there is no match with it. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper (31.12.2026).'),
  steps: [
    {
      do: [cut({ line: O1(P.paper(0.9, 0), P.paper(0.9, 0.3)), keep: P.paper(0.4, 0.3) })],
      say: bi('Положите прямоугольник длинной стороной к себе, красной стороной вверх. Отрежьте от правого края узкую полоску шириной в десятую часть длины: она станет ручкой фонарика.', 'Lay the rectangle with a long side towards you, red side up. Cut a narrow strip off the right edge, a tenth of the length wide: it becomes the handle of the lantern.'),
      check: bi('Прямоугольник стал чуть короче, а полоска для ручки лежит отдельно.', 'The rectangle is slightly shorter, and the strip for the handle lies apart.'),
    },
    {
      do: [valley({ line: O1(P.paper(0, 0.3), P.paper(0.9, 0.3)), moving: P.paper(0.4, 0), layers: 'all' })],
      say: bi('Сложите лист пополам вдоль, подняв нижний край к верхнему.', 'Fold the sheet in half lengthwise, bringing the bottom edge up to the top one.'),
      check: bi('Получилась длинная полоска в два слоя: сгиб внизу, а оба края листа сверху.', 'The result is a long strip of two layers: the fold is at the bottom and both edges of the sheet are at the top.'),
    },
    {
      do: SLITS.map((x) => cut({ from: P.now(x, 0.25), to: P.now(x, 0.5) })),
      say: bi('Разрежьте оба слоя от сгиба вверх восемью прорезями через каждую десятую часть длины. Не доводите прорези до верхних краёв: оставьте сверху полосу шириной в треть высоты сложенной полоски.', 'Cut through both layers from the fold upwards with eight slits, one every tenth of the length. Do not take the slits up to the top edges: leave a band a third of the height of the folded strip uncut at the top.'),
      check: bi('От сгиба поднимаются восемь ровных прорезей, а верхняя полоса осталась целой и держит всю заготовку.', 'Eight even slits rise from the fold, and the top band is still whole and holds the piece together.'),
    },
    {
      do: [valley({ line: O1(P.paper(0, 0.3), P.paper(0.9, 0.3)), moving: P.paper(0.45, 0.02) }), tag('sheet', { flapAt: P.paper(0.45, 0.55) })],
      say: bi('Разверните лист. Сверните его в трубку красной стороной наружу так, чтобы прорези шли сверху вниз, склейте короткие края и слегка сожмите трубку сверху: полоски между прорезями выгнутся наружу. Ручку из отрезанной полоски приклейте к верхнему краю.', 'Unfold the sheet. Roll it into a tube with the red side out so that the slits run from top to bottom, glue the short edges together, and press the tube gently from the top: the strips between the slits bow outwards. Glue the handle cut from the strip to the top edge.'),
      check: bi('Лист снова лежит прямоугольником, по его середине идёт сгиб, а поперёк сгиба видны восемь прорезей; свёрнутый в трубку, он становится фонариком с выпуклыми рёбрами.', 'The sheet lies flat as a rectangle again with the fold along its middle and eight slits across the fold; rolled into a tube, it becomes a lantern with bulging ribs.'),
    },
  ],
  final: { shaping: [...RING, { kind: 'fold', crease: { from: P.paper(0, 0.3), to: P.paper(0.9, 0.3) }, angle: -35 }, { kind: 'stand', up: { from: P.paper(0.45, 0), to: P.paper(0.45, TOP) } }], view: { yaw: 20, pitch: 70 } },
  expect: {
    flat: {
      silhouette: [[0, 0.6], [0.9, 0.6], [0.9, 0], [0, 0]],
      holes: SLITS.map((x) => [[x - KERF, 0.1], [x - KERF, 0.5], [x + KERF, 0.5], [x + KERF, 0.1]]),
      tol: 0.01,
    },
  },
};
