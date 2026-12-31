import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// Result (paper frame, white side up): a kite along diagonal a, the long point at the
// bottom-left corner bl (0, 0), the short point at tr (1, 1); the two flaps br and tl
// lie on the diagonal. Tags: crease 'diag', flaps 'flap.right' (corner br) and
// 'flap.left' (corner tl).
export const kite: ModelDef = {
  id: 'origami.base.kite',
  title: bi('Базовая форма «воздушный змей»', 'Kite base'),
  blurb: bi(
    'Самая простая базовая форма: два края квадрата ложатся на диагональ, и лист становится похож на воздушного змея.',
    'The simplest base: two edges of the square meet on the diagonal, and the sheet turns into a kite.',
  ),
  origin: BASE_ORIGIN('A traditional base, shown in every classic manual.', 'Традиционная базовая форма, её показывает каждое классическое руководство.'),
  catalog: baseCatalog(['kite'], ['origami.valley', 'origami.fold-unfold', 'origami.edge-to-line']),
  paper: BASE_PAPER,
  difficulty: 1,
  minutes: 2,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag' })],
      say: bi(
        'Сложите квадрат пополам по диагонали от нижнего левого угла к верхнему правому и разверните его.',
        'Fold the square in half along the diagonal from the bottom left corner to the top right corner, then unfold it.',
      ),
      check: bi('Через лист проходит одна диагональная складка, а углы при сгибе совпали точно.', 'One diagonal crease runs across the sheet, and the corners met exactly when you folded.'),
    },
    {
      do: [valley({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br'), name: 'kite-r' })],
      say: bi('Положите нижний край на диагональную складку и прогладьте сгиб от нижнего левого угла.', 'Lay the bottom edge on the diagonal crease and flatten the fold from the bottom left corner.'),
      check: bi('Нижний край лежит ровно вдоль диагонали, без щели и без нахлёста.', 'The bottom edge lies exactly along the diagonal, with no gap and no overlap.'),
    },
    {
      do: [valley({ line: L.foldEdgeTo(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl'), name: 'kite-l' })],
      say: bi('Так же положите левый край на диагональ.', 'In the same way, lay the left edge on the diagonal.'),
      check: bi('Два края встретились на диагонали, и получился воздушный змей с острым углом внизу слева.', 'The two edges meet on the diagonal, and the sheet is a kite with its sharp point at the bottom left.'),
    },
    {
      do: [
        { op: 'tag', name: 'flap.right', sel: { flapAt: P.corner('br') } },
        { op: 'tag', name: 'flap.left', sel: { flapAt: P.corner('tl') } },
      ],
      say: bi('Базовая форма «воздушный змей» готова.', 'The kite base is done.'),
    },
  ],
  expect: {
    flat: {
      silhouette: [
        [0, 0],
        [1, Math.SQRT2 - 1],
        [1, 1],
        [Math.SQRT2 - 1, 1],
      ],
      tol: 0.01,
    },
  },
};
