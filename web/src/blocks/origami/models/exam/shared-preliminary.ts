// The preliminary base folded from the flat sheet, shared by the exam models that
// start from it (exam-crested-tit, exam-hare, exam-diamond-sink). The models do not
// use('origami.base.preliminary'): the steps below are part of each model's own
// sequence. They follow the engine's base: midlines creased as valleys and
// diagonals as mountains seen from the white side, then the collapse brings the
// four corners together at the bottom left corner, and the centre of the sheet
// becomes the closed point.
//
// petalSteps() adds the kite creases, the crease across the top and the petal
// fold on one face, like the engine's bird base, with the course's own words.

import { bi } from '../../../../core/i18n';
import type { Corner, EdgeName, ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, petal, turnOver } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

type Steps = ModelDef['steps'];

export const PRELIMINARY_STEPS: Steps = [
  {
    do: [
      foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid-v' }),
      foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mid-h' }),
    ],
    say: bi(
      'Положите лист белой стороной вверх, сложите его пополам слева направо и разверните, затем снизу вверх и снова разверните.',
      'Lay the sheet white side up, fold it in half from left to right and unfold, then from bottom to top and unfold again.',
    ),
    check: bi('Два сгиба долиной делят лист на четыре равных квадрата и пересекаются в центре.', 'Two valley creases divide the sheet into four equal squares and cross at the centre.'),
  },
  {
    do: [turnOver()],
    say: bi('Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.'),
  },
  {
    do: [
      foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' }),
      foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'diag-b' }),
    ],
    say: bi('Сложите лист по обеим диагоналям, каждый раз разворачивая его обратно.', 'Fold the sheet along both diagonals, unfolding it each time.'),
    check: bi('С этой стороны диагональные сгибы прогнуты долиной, а средние сгибы выступают горой.', 'On this side the diagonals are valley creases, and the midline creases are mountains.'),
  },
  {
    do: [turnOver()],
    say: bi('Снова переверните лист белой стороной вверх.', 'Turn the sheet over again, white side up.'),
  },
  {
    do: [collapse({ creases: [{ line: L.crease('mid-v') }, { line: L.crease('mid-h') }, { line: L.crease('diag-a') }] })],
    say: bi(
      'Сведите три угла листа к левому нижнему углу, складывая лист по намеченным сгибам. Середины сторон уйдут внутрь, и лист сложится в маленький квадрат, открытый с одного конца. Это базовая форма «двойной квадрат».',
      'Bring three corners of the sheet down to the bottom left one, folding along the existing creases. The middles of the sides go inside, and the sheet collapses into a small square open at one end. This is the preliminary base.',
    ),
    check: bi('Получился квадрат вчетверо меньше листа: все углы листа сошлись у открытого конца, а центр листа стал закрытой вершиной.', 'The result is a square a quarter the size of the sheet: all the corners of the sheet meet at the open end, and the centre of the sheet is the closed point.'),
  },
];

/**
 * The kite creases, the crease across the top and the petal fold of one face of
 * the preliminary base. `c` is the paper corner at the open end of that face,
 * `e1` and `e2` the paper edges whose midpoints are its side corners, `k` the
 * prefix of the crease names. `again` shortens the words for the second face.
 */
export function petalSteps(c: Corner, e1: EdgeName, e2: EdgeName, k: string, again: boolean): Steps {
  const T = P.center();
  const B = P.corner(c);
  const X1 = P.on(L.through(P.mid(e1), T), Math.SQRT2 - 1);
  const X2 = P.on(L.through(P.mid(e2), T), Math.SQRT2 - 1);
  return [
    {
      do: [
        foldUnfold({ line: O1(B, X1), moving: P.on(L.through(B, P.mid(e1)), 0.6), name: `${k}-kite-1` }),
        foldUnfold({ line: O1(B, X2), moving: P.on(L.through(B, P.mid(e2)), 0.6), name: `${k}-kite-2` }),
      ],
      say: again
        ? bi('Так же наметьте на этой стороне два сгиба «воздушного змея».', 'Crease the two kite folds on this side in the same way.')
        : bi(
            'Положите модель открытым концом к себе, сложите нижние края верхнего слоя к средней линии, прогладьте и разверните. На слое останутся сгибы, как у базовой формы «воздушный змей».',
            'Lay the model with the open end towards you, fold the lower edges of the top layer to the middle line, crease and unfold. The layer keeps the creases of a kite base.',
          ),
      check: bi('Два новых сгиба сходятся в открытом углу и упираются в боковые края слоя.', 'Two creases meet at the open corner and touch the side edges of the layer.'),
    },
    {
      do: [foldUnfold({ line: O1(X1, X2), moving: P.on(L.through(B, T), 0.95), name: `${k}-top` })],
      say: bi(
        'Сложите верхний треугольник вниз по линии, которая соединяет концы этих сгибов, и разверните его.',
        'Fold the top triangle down along the line joining the ends of those creases, then unfold it.',
      ),
      check: bi('Поперечный сгиб проходит точно через концы сгибов «воздушного змея».', 'The crease across passes exactly through the ends of the kite creases.'),
    },
    {
      do: [petal({ moving: P.on(L.through(B, T), 0.05), line: L.crease(`${k}-top`), sides: [L.crease(`${k}-kite-1`), L.crease(`${k}-kite-2`)] })],
      say: bi(
        'Поднимите открытый угол верхнего слоя вверх, сгибая его по поперечному сгибу, и бока слоя сами лягут к середине по сгибам «воздушного змея». Этот приём называется складкой-лепестком.',
        'Lift the open corner of the top layer up along the crease across, and the sides of the layer fold in to the middle along the kite creases. This is the petal fold.',
      ),
      check: bi('Слой превратился в длинный ромб: его боковые края встретились на средней линии, а кончик поднялся выше закрытой вершины.', 'The layer becomes a long diamond, its side edges meet on the middle line, and its tip rises above the closed point.'),
    },
  ];
}
