// Shared steps of the horned heads (bull, cow, ram), pass 2 of package P5.
// The head is a bird base seen from the front: the two narrow lower flaps
// become the horns by inside reverse folds, the tips of the horns turn up or
// curl by outside reverse folds, and the two wide flaps hang down as the long
// face once the model is turned upside down. Files whose name starts with an
// underscore hold helpers, not models.

import { bi, type Bi } from '../../../../core/i18n';
import type { Op, StepDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const T1 = Math.SQRT2 - 1;
const T2 = Math.sqrt(2 - Math.SQRT2);

/** Narrows one lower flap of the bird base: the edge `mid` of the layer is laid on the middle line. */
const narrow = (mid: 'top' | 'right' | 'left' | 'bottom', c: 'tr' | 'bl'): Op =>
  valley({
    line: O2(P.on(L.through(P.mid(mid), P.center()), T1), P.on(L.through(P.corner(c), P.center()), T2)),
    moving: P.on(L.through(P.on(L.through(P.corner(c), P.on(L.through(P.mid(mid), P.center()), T1)), 0.6), P.on(L.through(P.corner(c), P.center()), 0.3)), 0.2),
  });

/** A reverse fold of the lower flap that ends at corner c; `a` and `b` place the fold line along the flap. */
export const flapReverse = (c: 'tr' | 'bl', a: number, b: number, outside = false): Op => {
  const m = c === 'tr' ? 'right' : 'bottom';
  const line = O1(P.on(L.through(P.corner(c), P.center()), a), P.on(L.through(P.corner(c), P.on(L.through(P.on(L.through(P.mid(m), P.center()), T1), P.corner('br')), 0.3511533024)), b));
  return (outside ? outsideReverse : insideReverse)({ line, moving: P.corner(c) });
};

/** The four steps that narrow both lower flaps on the front and on the back. */
export const NARROW_LOWER: StepDef[] = [
  {
    do: [narrow('top', 'tr'), narrow('left', 'bl')],
    say: bi(
      'Согните нижние края верхнего слоя к средней линии, и оба нижних клапана станут вдвое уже.',
      'Fold the lower edges of the top layer to the middle line, and both lower flaps become half as wide.',
    ),
    check: bi('Нижняя половина ромба превратилась в узкий клин, а верхняя осталась широкой.', 'The lower half of the diamond has become a narrow wedge, while the upper half stays wide.'),
  },
  { do: [turnOver({ axis: 'vertical' })], say: bi('Переверните модель.', 'Turn the model over.') },
  {
    do: [narrow('right', 'tr'), narrow('bottom', 'bl')],
    say: bi('Так же согните к средней линии нижние края верхнего слоя на этой стороне.', 'In the same way, fold the lower edges of the top layer on this side to the middle line.'),
    check: bi('Нижние клапаны теперь одинаково узкие с обеих сторон модели.', 'The lower flaps are equally narrow on both sides.'),
  },
  { do: [turnOver({ axis: 'vertical' })], say: bi('Переверните модель обратно.', 'Turn the model back over.') },
];

/** Both lower flaps reverse-folded outwards as horns. */
export const hornsStep = (a: number, b: number, say: Bi, check: Bi): StepDef => ({ do: [flapReverse('tr', a, b), flapReverse('bl', a, b)], say, check });

/** Both horn tips turned by a reverse fold (outside by default). */
export const tipsStep = (a: number, b: number, outside: boolean, say: Bi, check: Bi): StepDef => ({ do: [flapReverse('tr', a, b, outside), flapReverse('bl', a, b, outside)], say, check });

/** Turns the head upside down: the horns go to the top, the wide flaps hang down as the face. */
export const TURN_HEAD: StepDef = {
  do: [rotate({ deg: 180 })],
  say: bi('Поверните модель вверх ногами: рога окажутся наверху, а широкие клапаны повиснут вниз и станут мордой.', 'Turn the model upside down: the horns go to the top, and the wide flaps hang down and become the face.'),
  check: bi('Рога расходятся в стороны наверху, а морда сужается книзу.', 'The horns spread at the top, and the face narrows towards the bottom.'),
};

/** Blunts the muzzle: the lower point of the face goes behind through every layer. */
export const muzzleStep = (t: number): StepDef => ({
  do: [mountain({ line: L.foldCornerTo(P.corner('br'), P.on(L.through(P.corner('br'), P.center()), t)), moving: P.corner('br'), layers: 'all' })],
  say: bi('Отогните нижний кончик морды назад через все слои, чтобы морда стала тупой.', 'Fold the lower tip of the face behind through every layer: the muzzle becomes blunt.'),
  check: bi('Внизу морды вместо острого угла теперь проходит короткий ровный край.', 'At the bottom of the face, a short straight edge replaces the sharp point.'),
});

/** Flattens the top of the head between the horns: the point above them goes behind. */
export const pollStep = (y: number): StepDef => ({
  do: [mountain({ line: L.now([0, y], [0.5, y]), moving: P.mid('bottom'), layers: 'all' })],
  say: bi('Отогните назад острый верх головы между рогами, чтобы лоб стал плоским.', 'Fold the pointed top of the head between the horns behind, so that the forehead becomes flat.'),
  check: bi('Между основаниями рогов проходит прямой край лба.', 'A straight edge of the forehead runs between the bases of the horns.'),
});

