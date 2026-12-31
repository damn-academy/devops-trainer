// The flat toy kite: the kite base turned over. Traditional (Gilad database,
// "Kite").
//
// Frame after the 45° turn: the lower edges fold to the vertical diagonal
// along creases from the bottom corner (paper (0, 0)) to the paper points
// (0.4142, 1) and (1, 0.4142), which sit at frame (0.0858, 0.7929) and
// (0.9142, 0.7929): the kite runs from (0.5, −0.2071) to (0.5, 1.2071).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, T22, traditional } from './_kit';

export const kite: ModelDef = {
  id: 'origami.model.kite',
  title: bi('Воздушный змей', 'Kite'),
  blurb: bi('Плоский воздушный змей из трёх складок: та же форма, что у базы «воздушный змей», только перевёрнутая.', 'A flat kite in three folds: the same shape as the kite base, turned over.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['kite', 'toy', 'first'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [10, 20], front: 'paper.yellow', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
      ['Сложите лист пополам от правого угла к левому и разверните.', 'Fold the sheet in half, right corner to left corner, and unfold.'],
      ['Посередине осталась вертикальная линия сгиба от нижнего угла к верхнему.', 'A vertical crease now runs down the middle from the bottom corner to the top.'],
    ),
    st(
      valley({ line: L.through(P.corner('bl'), P.paper(T22, 1)), moving: P.corner('tl') }),
      ['Сложите левый нижний край к средней линии.', 'Fold the lower left edge to the middle line.'],
      ['Край лежит точно вдоль средней линии, а сгиб начинается в нижнем углу.', 'The edge lies exactly along the middle line, and the fold starts at the bottom corner.'],
      [[valley({ line: L.through(P.corner('bl'), P.paper(0.25, 1)), moving: P.corner('tl') }), 'Край перешёл за среднюю линию, и змей выйдет кривым. Край должен лечь точно на линию.', 'The edge went past the middle line, and the kite will come out lopsided. The edge must lie exactly on the line.']],
    ),
    st(
      valley({ line: L.through(P.corner('bl'), P.paper(1, T22)), moving: P.corner('br') }),
      ['Так же сложите правый нижний край к средней линии.', 'Fold the lower right edge to the middle line in the same way.'],
      ['Два края встретились на средней линии, и снизу получился длинный острый угол.', 'The two edges meet on the middle line, and there is a long sharp point at the bottom.'],
    ),
    st(turnOver(), ['Переверните модель, и с этой стороны змей окажется гладким, без швов.', 'Turn the model over: this side of the kite is smooth, with no seams.']),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.5, -0.2071], [0.9142, 0.7929], [0.5, 1.2071], [0.0858, 0.7929]], tol: 0.01 },
  },
};
