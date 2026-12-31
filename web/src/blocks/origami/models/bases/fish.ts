import { bi } from '../../../../core/i18n';
import { O3 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { CreaseSpec, ModelDef, PointRef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

const seg = (a: PointRef, b: PointRef): CreaseSpec => ({ line: L.through(a, b), from: a, to: b });
const C = P.center();
const BL = P.corner('bl');
const TR = P.corner('tr');
/** Where the two kite creases of one side meet: the corner of that side folded onto the diagonal. */
const X1 = P.intersect(L.crease('kite-1'), L.crease('kite-3'));
const X2 = P.intersect(L.crease('kite-2'), L.crease('kite-4'));

// Result: a long diamond along diagonal a, turned upright (bl at the bottom, tr at
// the top), with two small flaps (the corners br and tl, made by the rabbit
// ears) pointing out to the sides. Tags: 'flap.right' (br), 'flap.left' (tl).
export const fish: ModelDef = {
  id: 'origami.base.fish',
  title: bi('Базовая форма «рыба»', 'Fish base'),
  blurb: bi(
    'Две «заячьи ушки» на квадрате с намеченными складками «воздушного змея» дают ромб с двумя маленькими клапанами по бокам.',
    'Two rabbit ears on a square creased with kite folds give a diamond with two small flaps at its sides.',
  ),
  origin: BASE_ORIGIN('A traditional base named after the fish folded from it.', 'Традиционная базовая форма, названная по рыбке, которую из неё складывают.'),
  catalog: baseCatalog(['fish', 'rabbit-ear'], ['origami.rabbit-ear', 'origami.fold-unfold', 'origami.edge-to-line'], ['origami.base.kite']),
  paper: BASE_PAPER,
  difficulty: 2,
  minutes: 6,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' })],
      say: bi('Белой стороной вверх сложите лист по диагонали от нижнего левого угла к верхнему правому и разверните.', 'White side up, fold the sheet along the diagonal from the bottom left to the top right corner and unfold it.'),
      check: bi('Через лист проходит одна диагональная складка.', 'One diagonal crease runs across the sheet.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br'), name: 'kite-1' }),
        foldUnfold({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl'), name: 'kite-2' }),
      ],
      say: bi('Положите нижний и левый края на диагональ и каждый раз разверните: это складки «воздушного змея».', 'Lay the bottom and left edges on the diagonal, unfolding each time: these are the kite creases.'),
      check: bi('Две складки сходятся в нижнем левом углу.', 'Two creases meet at the bottom left corner.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('right'), L.diag('a'), 0), moving: P.corner('br'), name: 'kite-3' }),
        foldUnfold({ line: O3(L.edge('top'), L.diag('a'), 0), moving: P.corner('tl'), name: 'kite-4' }),
      ],
      say: bi('Так же положите на диагональ правый и верхний края и разверните.', 'In the same way, lay the right and top edges on the diagonal and unfold.'),
      check: bi('Теперь складки «воздушного змея» сходятся и в верхнем правом углу.', 'Now kite creases also meet at the top right corner.'),
    },
    {
      do: [
        collapse({
          creases: [seg(BL, X1), seg(TR, X1), seg(X1, P.corner('br')), seg(X1, C), seg(BL, X2), seg(TR, X2), seg(X2, P.corner('tl')), seg(X2, C)],
          fixed: P.paper(0.45, 0.35),
        }),
      ],
      say: bi(
        'Сведите все четыре края к диагонали по складкам «воздушного змея»: правый нижний и левый верхний углы встанут торчком, а вы сложите каждый «заячьим ушком» вдоль диагонали.',
        'Bring all four edges to the diagonal along the kite creases: the bottom right and top left corners stand up, and you fold each of them as a rabbit ear along the diagonal.',
      ),
      check: bi('Получился ромб, и два маленьких клапана лежат по бокам от его длинной оси.', 'The result is a diamond, with two small flaps lying at the sides of its long axis.'),
    },
    { do: [rotate({ deg: 45 })], say: bi('Поверните модель так, чтобы длинная ось стояла вертикально.', 'Rotate the model so that its long axis stands upright.') },
  ],
  expect: { flat: { silhouette: [[0.35355, -0.14645], [0.64645, 0.56066], [0.35355, 0.85355], [0.06066, 0.56066]], tol: 0.01 } },
};
