// Dog face (dog-face): the traditional dog face from a triangle, with the ears
// hanging down beside the face and a black nose by colour change.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');
// The ear line runs from the top edge at (A, A), near the middle, to the side edge at (B, 0).
const A = 0.45, B = 0.33;
const EAR_L = O1(P.paper(A, A), P.paper(B, 0));
const EAR_R = O1(P.paper(1 - A, 1 - A), P.paper(1, 1 - B));
const NOSE = O1(P.paper(0.8, 0), P.paper(1, 0.2));

export const dogFace: ModelDef = {
  id: 'origami.model.dog-face',
  title: bi('Мордочка собаки', 'Dog face'),
  blurb: bi('Мордочка собаки с висячими ушами и чёрным носом.', 'A dog’s face with floppy ears and a black nose.'),
  origin: {
    kind: 'traditional',
    note: bi(
      'Мордочка собаки из треугольника с висячими ушами традиционна: база Гилада Аарони числит её среди традиционных мордочек животных вместе с мордочками кошки и кролика. В курсе к ней добавлен чёрный нос: передний слой подбородка поднят и показывает изнанку бумаги.',
      'The dog face from a triangle with hanging ears is traditional: Gilad Aharoni’s database lists it among the traditional animal faces, together with the cat and rabbit faces. The course adds a black nose: the chin of the front layer is lifted and shows the back of the paper.',
    ),
    sources: ['gilad-animal-faces'],
  },
  catalog: { category: 'animals', tags: ['dog', 'face', 'pet'], occasions: ['children'], sheets: 1, techniques: ['origami.valley'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.black'),
  difficulty: 1,
  minutes: 5,
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: EAR_L, moving: BL }), valley({ line: EAR_R, moving: TR })],
      say: bi(
        'Сложите левый и правый углы долиной вниз: каждая складка идёт от точки на макушке рядом с серединой к боковому краю, и угол свисает вдоль щеки, выходя за край мордочки. Так получаются висячие уши.',
        'Valley-fold the left and right corners down: each crease runs from a point on the top of the head near the middle to the side edge, and the corner hangs along the cheek, sticking out past the edge of the face. These are the floppy ears.',
      ),
      check: bi('Оба уха свисают одинаково, их кончики выходят за щёки, а между ушами остаётся узкая полоска макушки.', 'Both ears hang the same way, their tips stick out past the cheeks, and a narrow strip of the top of the head stays between them.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.42, 0.42), P.paper(0.18, 0)), moving: BL }), valley({ line: O1(P.paper(0.58, 0.58), P.paper(1, 0.82)), moving: TR })], why: bi('Складки начинаются слишком близко к углам, и уши торчат в стороны, как крылья. Начните складку ближе к середине макушки и ведите её к краю круче.', 'The creases start too close to the corners, so the ears stick out sideways like wings. Start each crease nearer the middle of the head and run it more steeply to the edge.') }],
    },
    {
      do: [valley({ line: NOSE, moving: BR })],
      say: bi(
        'Поднимите долиной нижний угол только переднего слоя. Он показывает чёрную изнанку и становится носом, а задний слой под ним остаётся на месте.',
        'Valley-fold the bottom corner of the front layer only upward. It shows the black back of the paper and becomes the nose, while the back layer under it stays where it is.',
      ),
      check: bi('Внизу мордочки виден чёрный ромб носа, а задний слой по-прежнему заканчивается углом.', 'A black diamond of the nose shows at the bottom of the face, and the back layer still ends in a corner.'),
    },
  ],
  expect: { flat: { silhouette: [[0.9738, 0.2667], [0.5707, 0.5], [0.4293, 0.5], [0.0262, 0.2667], [0.1124, -0.0519], [0.1972, 0.0957], [0.5, -0.2071], [0.8028, 0.0957], [0.8876, -0.0519]] } },
};
