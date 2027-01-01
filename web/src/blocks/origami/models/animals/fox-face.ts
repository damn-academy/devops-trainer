// Fox face (fox-face): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const foxFace: ModelDef = {
  id: 'origami.model.fox-face',
  title: bi('Мордочка лисы', 'Fox face'),
  blurb: bi('Острая мордочка с высокими ушами; из влажной бумаги она выгибается и становится маской.', 'A sharp face with tall ears; folded from damp paper, it curves into a mask.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['fox', 'mask', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.wet-folding', 'origami.shaping'] },
  paper: square('paper.orange', ['elephant-hide', 'kraft'], [25, 35], 'paper.white'),
  difficulty: 4,
  minutes: 25,
  designNote: designNote(
    'Голову складывают из треугольника. Уши отгибают по линии от макушки к боковому краю, и наклон этой линии задаёт их форму, а нос делают складкой-молнией на переднем слое.',
    'The head is folded from a triangle. The ears are folded along a line from the top of the head to the side edge, and the slant of that line sets their shape; the nose is a pleat in the front layer.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2906, 0.1803), P.paper(0.6569, 0.0318)), moving: BL }), valley({ line: O1(P.paper(0.8197, 0.7094), P.paper(0.9682, 0.3431)), moving: TR })],
      say: bi('Согните левый и правый углы вверх долиной по линиям, которые идут от макушки к боковым краям, так чтобы углы легли выше макушки. Так получается голова с высокими острыми ушами.', 'Valley-fold the left and right corners up along creases that run from the top of the head to the side edges, so that the corners land above the top of the head. This gives a head with tall pointed ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2906, 0.1803), P.paper(0.6569, 0.0318)), moving: BL })], why: bi('Согнуто только одно ухо. Согните второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.9500, 0.0167), P.paper(0.9833, 0.0500)), lineB: O1(P.paper(0.9800, 0.0067), P.paper(0.9933, 0.0200)) })],
      say: bi('Сложите нижний угол переднего слоя складкой-молнией: согните его вверх долиной по верхней линии, а затем отогните обратно вниз горой по нижней линии, ближе к углу. Задний слой остаётся на месте, а складка-молния образует кончик носа.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the tip of the nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', line: O1(P.corner('tl'), P.center()), angle: 25 }],
    view: { yaw: 20, pitch: 15 },
  },
  expect: { flat: { silhouette: [[0.6950, 0.5000], [0.3050, 0.5000], [0.3018, 0.7153], [0.0929, 0.5000], [0.3129, -0.0200], [0.5000, -0.2071], [0.6871, -0.0200], [0.9071, 0.5000], [0.6982, 0.7153]] } },
};
