// Shared steps of the two-colour heads (pass 2 of the animals category). Files
// whose name starts with an underscore hold helpers, not models. These heads
// start from the triangle of _kit.ts but show the inside of the paper where the
// animal has its marks: the triangle is folded with the face colour outside,
// so every flap of the front layer that is folded over, and every part of the
// back layer that the front layer uncovers, shows the second colour.
//
// The frame after the first step: the long fold (the top of the head) runs
// along y = 0.5 from x = -0.207 (corner tr) to x = 1.207 (corner bl); the chin
// (corners tl at the back and br at the front) is at (0.5, -0.207).

import { bi } from '../../../../core/i18n';
import type { StepDef } from '../../../../engine/fold/types';
import { outsideReverse, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

/** The triangle with the face colour outside; `ru`/`en` name the inside colour (the side laid up). */
export const triangleInside = (ru: string, en: string): StepDef => ({
  do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br'), layers: 'all' }), rotate({ deg: 135 })],
  say: bi(
    `Положите квадрат ${ru} стороной вверх и согните его пополам по диагонали, перенося правый нижний угол на левый верхний. Поверните треугольник длинным сгибом вверх: этот сгиб станет макушкой, а прямой угол внизу станет подбородком. Цвет этой стороны теперь спрятан внутри и покажется там, где у зверя отметины другого цвета.`,
    `Lay the square ${en} side up and fold it in half along the diagonal, taking the bottom right corner onto the top left one. Turn the triangle with its long fold at the top: the fold becomes the top of the head, and the right angle at the bottom becomes the chin. This colour is now hidden inside and will show where the animal has its markings.`,
  ),
  check: bi('Углы совпали, края обоих слоёв лежат точно друг на друге, и снаружи виден только цвет морды.', 'The corners meet, the edges of both layers lie exactly on top of each other, and only the colour of the face shows outside.'),
});

/**
 * Outside reverse folds of both top corners: each corner wraps round the head and
 * stands up as an ear that shows the inside colour. `a` is where the crease meets
 * the top edge (left ear; the right one mirrors it), `b` where it meets the side.
 */
export const reverseEars = (a: number, b: [number, number], ru: string, en: string, checkRu: string, checkEn: string): StepDef => ({
  do: [
    outsideReverse({ line: L.now([a, 0.5], b), moving: P.corner('tr') }),
    outsideReverse({ line: L.now([1 - a, 0.5], [1 - b[0], b[1]]), moving: P.corner('bl') }),
  ],
  say: bi(ru, en),
  check: bi(checkRu, checkEn),
});

/** The front chin folded up to the middle of the top edge: the whole lower half of the face shows the inside colour. */
export const chinToTop = (ru: string, en: string, checkRu: string, checkEn: string): StepDef => ({
  do: [valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), layers: { top: 1 } })],
  say: bi(ru, en),
  check: bi(checkRu, checkEn),
});

/** A horizontal valley of the top layer at height y (the frame above); `moving` names a paper point of the flap. */
export const flapAcross = (y: number, moving: [number, number], ru: string, en: string, checkRu: string, checkEn: string): StepDef => ({
  do: [valley({ line: L.now([-0.3, y], [1.3, y]), moving: P.paper(moving[0], moving[1]), layers: { top: 1 } })],
  say: bi(ru, en),
  check: bi(checkRu, checkEn),
});
