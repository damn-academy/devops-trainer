import { bi } from '../../../../core/i18n';
import { O1 } from '../../../../engine/fold/axioms';
import { foldUnfold, petal, turnOver, use } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { Corner, EdgeName, ModelDef, Step } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

/**
 * The kite precreases and the petal fold of one face of a preliminary base.
 * `c` is the paper corner at the open end of that face, `e1`/`e2` the paper
 * edges whose midpoints are its side corners, `k` the name prefix.
 */
export function petalSteps(c: Corner, e1: EdgeName, e2: EdgeName, k: string, again: boolean): Step[] {
  const T = P.center();
  const B = P.corner(c);
  const A1 = P.mid(e1);
  const A2 = P.mid(e2);
  // Where the kite creases meet the side edges of the face: tan(22.5°) = √2 − 1 of the way from the side corner to the centre.
  const X1 = P.on(L.through(A1, T), Math.SQRT2 - 1);
  const X2 = P.on(L.through(A2, T), Math.SQRT2 - 1);
  return [
    {
      do: [
        foldUnfold({ line: O1(B, X1), moving: P.on(L.through(B, A1), 0.6), name: `${k}-kite-1` }),
        foldUnfold({ line: O1(B, X2), moving: P.on(L.through(B, A2), 0.6), name: `${k}-kite-2` }),
      ],
      say: again
        ? bi('Так же наметьте на этой стороне две складки «воздушного змея».', 'In the same way, crease the two kite folds on this side.')
        : bi(
            'Положите нижние края верхнего слоя на среднюю линию, прогладьте и разверните: на слое останутся складки «воздушного змея».',
            'Lay the lower edges of the top layer on the middle line, crease and unfold: the layer keeps the creases of a kite.',
          ),
      check: bi('Две складки сходятся в нижнем углу и делят слой на три части.', 'Two creases meet at the bottom corner and divide the layer into three parts.'),
    },
    {
      do: [
        foldUnfold({
          line: O1(X1, X2),
          moving: P.on(L.through(B, T), 0.95),
          name: `${k}-top`,
        }),
      ],
      say: bi(
        'Сложите верхний треугольник вниз по линии, соединяющей концы этих складок, и разверните его.',
        'Fold the top triangle down along the line joining the ends of those creases, then unfold it.',
      ),
      check: bi('Горизонтальная складка проходит ровно через концы складок «воздушного змея».', 'The horizontal crease passes exactly through the ends of the kite creases.'),
    },
    {
      do: [petal({ moving: P.on(L.through(B, T), 0.05), line: L.crease(`${k}-top`), sides: [L.crease(`${k}-kite-1`), L.crease(`${k}-kite-2`)] })],
      say: bi(
        'Поднимите нижний угол верхнего слоя вверх по горизонтальной складке, и бока сами лягут к середине по складкам «воздушного змея».',
        'Lift the bottom corner of the top layer up along the horizontal crease, and the sides fold in to the middle along the kite creases.',
      ),
      check: bi('Получился длинный ромб, а боковые края встретились на средней линии.', 'The layer becomes a long diamond, and its side edges meet on the middle line.'),
    },
  ];
}

// Result: a long diamond, the closed point (the sheet's centre) at the top, the
// open end at the bottom. Two upper flaps (front and back, made by the petal
// folds) end at the paper corners br (front) and tl (back), both now at the top;
// the two lower flaps end at bl and tr. Tags: 'flap.front', 'flap.back' (upper
// flaps), 'flap.left', 'flap.right' (lower flaps, as seen from the front).
export const bird: ModelDef = {
  id: 'origami.base.bird',
  title: bi('Базовая форма «птица»', 'Bird base'),
  blurb: bi(
    'Два лепестковых сгиба превращают квадрат в длинный ромб с четырьмя клапанами: из него складывают журавля.',
    'Two petal folds turn the preliminary base into a long diamond with four flaps: the crane is folded from it.',
  ),
  origin: BASE_ORIGIN('A traditional base; the crane of 1797 is folded from it.', 'Традиционная базовая форма; из неё складывали журавля ещё в 1797 году.'),
  catalog: baseCatalog(['bird', 'crane'], ['origami.petal-fold', 'origami.fold-unfold'], ['origami.base.preliminary']),
  paper: BASE_PAPER,
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.base.preliminary'),
    ...petalSteps('br', 'bottom', 'right', 'front', false),
    { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') },
    ...petalSteps('tl', 'top', 'left', 'back', true),
    {
      do: [
        { op: 'tag', name: 'flap.front', sel: { flapAt: P.corner('br') } },
        { op: 'tag', name: 'flap.back', sel: { flapAt: P.corner('tl') } },
        { op: 'tag', name: 'flap.left', sel: { flapAt: P.corner('bl') } },
        { op: 'tag', name: 'flap.right', sel: { flapAt: P.corner('tr') } },
      ],
      say: bi('Базовая форма «птица» готова.', 'The bird base is done.'),
    },
  ],
  expect: { flat: { silhouette: [[0.25, -0.10355], [0.45711, 0.39645], [0.25, 0.89645], [0.04289, 0.39645]], tol: 0.01 } },
};
