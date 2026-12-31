// Paper lantern, a course design (accordion ribs instead of slits; slits cannot be modelled by a whole-model cut).
// The last move (roll into a tube, glue, add the handle) is the curl in final.shaping. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, foldUnfold, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const lantern: ModelDef = {
  id: 'origami.model.lantern',
  title: bi('Фонарик', 'Paper lantern'),
  blurb: bi('Бумажный фонарик с гранями: прямоугольник собирают в гармошку и сворачивают в трубку с ручкой из отрезанной полоски.', 'A ribbed paper lantern: a rectangle is creased into an accordion and rolled into a tube, with a handle from the strip cut off it.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['lantern', 'decoration', 'garland'],
    occasions: ['new-year', 'children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.precrease', 'origami.pleat', 'origami.cut', 'origami.shaping'],
  },
  paper: { shape: 'rect', ratio: 1.6667, sizeCm: [20, 12], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'], cuts: true },
  difficulty: 1,
  minutes: 8,
  designNote: bi('Фонарик сложен из прямоугольника: от него отрезается полоска для ручки, лист делится на восемь граней складками, которые чередуются горой и долиной, а в конце сворачивается в трубку, края склеиваются, и сверху приклеивается ручка. Классический фонарик с надрезами от сгиба курс не показывает в сборке, потому что надрез, не доходящий до края, тренажёр не изображает; гармошка даёт такие же грани. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть фонарик Йенса-Хельге Дамена. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The lantern is folded from a rectangle: a strip is cut off for the handle, the sheet is divided into eight panels with creases that alternate mountain and valley, and at the end it is rolled into a tube, the edges are glued, and the handle is glued on top. The course does not show the classic lantern with slits from the fold in the assembly view, because the trainer cannot draw a cut that stops short of the edge; the accordion gives the same ribs. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists a lantern by Jens-Helge Dahmen. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [cut({ line: O1(P.paper(0.9, 0), P.paper(0.9, 0.3)), keep: P.paper(0.4, 0.3) })],
      say: bi('Положите прямоугольник длинной стороной к себе, белой стороной вверх. Отрежьте от правого края узкую полоску шириной в десятую часть длины: она станет ручкой фонарика.', 'Lay the rectangle with a long side towards you, white side up. Cut a narrow strip off the right edge, a tenth of the length wide: it becomes the handle of the lantern.'),
      check: bi('Прямоугольник стал чуть короче, а полоска для ручки лежит отдельно.', 'The rectangle is slightly shorter, and the strip for the handle lies apart.'),
    },
    {
      do: [foldUnfold({ line: O2(P.paper(0, 0), P.paper(0.9, 0)), moving: P.paper(0.05, 0.3), as: 'valley' })],
      say: bi('Сложите прямоугольник пополам, совместив левый край с правым, и разверните.', 'Fold the rectangle in half, bringing the left edge to the right edge, and unfold it.'),
      check: bi('Посередине листа осталась вертикальная складка.', 'A vertical crease is left down the middle of the sheet.'),
    },
    {
      do: [foldUnfold({ line: O2(P.paper(0, 0), P.paper(0.45, 0)), moving: P.paper(0.05, 0.3), as: 'valley' }), foldUnfold({ line: O2(P.paper(0.45, 0), P.paper(0.9, 0)), moving: P.paper(0.85, 0.3), as: 'valley' })],
      say: bi('Сложите левый край к средней складке и разверните, потом так же правый край. Лист разделён на четыре равные полосы.', 'Fold the left edge to the centre crease and unfold it, then do the same with the right edge. The sheet is divided into four equal strips.'),
      check: bi('Три вертикальные складки делят лист на четыре равные полосы.', 'Three vertical creases divide the sheet into four equal strips.'),
      mistakes: [{ do: [valley({ line: O2(P.paper(0, 0), P.paper(0.45, 0)), moving: P.paper(0.05, 0.3) }), foldUnfold({ line: O2(P.paper(0.45, 0), P.paper(0.9, 0)), moving: P.paper(0.85, 0.3), as: 'valley' })], why: bi('Левый край сложен, но не развёрнут, и лист не ляжет ровно, когда вы будете делать следующие складки. Разверните его.', 'The left edge was folded but not unfolded, so the sheet will not lie flat for the next creases. Unfold it.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.paper(0, 0), P.paper(0.225, 0)), moving: P.paper(0.01, 0.3), as: 'mountain' }), foldUnfold({ line: O2(P.paper(0.225, 0), P.paper(0.45, 0)), moving: P.paper(0.235, 0.3), as: 'mountain' }), foldUnfold({ line: O2(P.paper(0.45, 0), P.paper(0.675, 0)), moving: P.paper(0.46, 0.3), as: 'mountain' }), foldUnfold({ line: O2(P.paper(0.675, 0), P.paper(0.9, 0)), moving: P.paper(0.685, 0.3), as: 'mountain' }), tag('sheet', { flapAt: P.paper(0.4, 0.3) })],
      say: bi('Теперь разделите пополам каждую из четырёх полос, но складывайте назад, от себя: край полосы ложится на её соседнюю складку, и сгиб разворачивается. Новые складки получатся горами, старые остались долинами, и лист соберётся в гармошку из восьми граней. Потом сверните лист в трубку гранями наружу, склейте короткие края внахлёст и приклейте отрезанную полоску ручкой к верхнему краю.', 'Now divide each of the four strips in half, but fold backwards, away from you: the edge of the strip goes onto its neighbouring crease, and the fold is opened again. The new creases are mountains, the old ones stay valleys, and the sheet gathers into an accordion of eight panels. Then roll the sheet into a tube with the panels outside, glue the short edges with an overlap and glue the strip you cut off to the top edge as a handle.'),
      check: bi('Складки чередуются: гора, долина, гора, и лист сам собирается в гармошку.', 'The creases alternate mountain, valley, mountain, and the sheet gathers into an accordion by itself.'),
    },
  ],
  final: { shaping: [{ kind: 'curl', region: 'sheet', angle: 330 }], view: { yaw: 20, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0, 0.6], [0.9, 0.6], [0.9, 0], [0, 0]], tol: 0.01 },
  },
};
