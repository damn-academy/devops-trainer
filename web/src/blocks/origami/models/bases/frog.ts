import { bi } from '../../../../core/i18n';
import { O1 } from '../../../../engine/fold/axioms';
import { foldUnfold, petal, squash, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { Corner, ModelDef, PointRef, Step } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// The squash creases run from the centre at 22.5° to the midlines: they meet the
// edges 1 − √½ of the way from a corner.
const K = 1 - Math.SQRT1_2;
const T = P.center();

/** Squash of the flap whose folded edge is the half-midline from the centre to `m`. */
function squashFlap(m: PointRef, edgePoint: PointRef, again: boolean): Step {
  return {
    do: [squash({ moving: P.on(L.through(T, m), 0.5), line: O1(T, edgePoint) })],
    say: again
      ? bi('Так же поднимите и расплющите следующий клапан.', 'Lift and squash the next flap in the same way.')
      : bi(
          'Поднимите клапан вертикально, раскройте его и прижмите так, чтобы сгиб лёг на среднюю линию.',
          'Lift the flap upright, open it and press it flat so that its folded edge lies on the middle line.',
        ),
    check: bi('Клапан стал ромбом, сгиб лежит на средней линии.', 'The flap is now a diamond, and its folded edge lies on the middle line.'),
  };
}

/**
 * The kite precreases and the petal fold of the smooth face around paper corner `c`, whose
 * side corners are the paper points `a1` and `a2` (where the squash creases meet the edges).
 * A smooth face is the spread between two squashed flaps: the whole corner lies flat in it,
 * its diagonal on the middle line, so the petal fold lifts one corner and nothing else.
 */
function petalCorner(c: Corner, a1: PointRef, a2: PointRef, again: boolean): Step[] {
  const B = P.corner(c);
  // A kite crease halves the 45° angle at the corner; it meets the side 1 − √½ of the way to the centre.
  const X1 = P.on(L.through(a1, T), K);
  const X2 = P.on(L.through(a2, T), K);
  const pre = !again;
  return [
    ...(pre
      ? [
          {
            do: [
              foldUnfold({ line: O1(B, X1), moving: P.on(L.through(B, a1), 0.6), name: `${c}-kite-1` }),
              foldUnfold({ line: O1(B, X2), moving: P.on(L.through(B, a2), 0.6), name: `${c}-kite-2` }),
            ],
            say: bi(
              'Положите нижние края гладкой грани на среднюю линию, прогладьте и разверните.',
              'Lay the lower edges of the smooth face on the middle line, crease and unfold.',
            ),
            check: bi('Две складки сходятся в нижнем углу грани.', 'Two creases meet at the bottom corner of the face.'),
          },
        ]
      : []),
    {
      do: [petal({ moving: P.on(L.through(B, T), 0.05), line: O1(X1, X2), sides: pre ? [L.crease(`${c}-kite-1`), L.crease(`${c}-kite-2`)] : [O1(B, X1), O1(B, X2)] })],
      say: again
        ? bi('Так же сложите эту гладкую грань «лепестком».', 'Petal-fold this smooth face in the same way.')
        : bi(
            'Поднимите нижний угол верхнего слоя вверх по линии, соединяющей концы складок, и бока лягут к середине.',
            'Lift the bottom corner of the top layer up along the line joining the ends of the creases, and the sides fold in to the middle.',
          ),
      check: bi('Нижний угол поднялся до верхней точки, получился узкий ромб.', 'The bottom corner has risen to the top point, and the layer is a narrow diamond.'),
    },
  ];
}

// The model's outline is a kite whose top point (the sheet's centre) lies at height
// TOP and whose bottom point lies at height BOTTOM. Its spine, the vertical through
// both points, lies at x = 1/4 at first and at x = 1/4 + K/2 once the outline has been
// turned over with all four flaps squashed (turning over mirrors it about its middle).
const TOP = (Math.SQRT2 + 1) / 4;
const BOTTOM = -(Math.SQRT2 - 1) / 4;
const AX1 = 0.25;
const AX2 = 0.25 + K / 2;

/**
 * A book fold: the top page on one side of the spine at x = `ax` turns over to the other
 * side, every layer of the flap stack that lies over it included. The page is picked at
 * the folded point (`ax` + `dx`, `y`).
 */
function book(ax: number, dx: number, y: number): Step {
  const to = dx < 0 ? 'right' : 'left';
  return {
    do: [valley({ line: O1(P.now(ax, TOP), P.now(ax, BOTTOM)), moving: P.now(ax + dx, y), layers: 'page' })],
    say:
      to === 'right'
        ? bi('Переложите верхний слой слева направо, как страницу книги.', 'Turn the top layer from left to right, like a page of a book.')
        : bi('Переложите верхний слой справа налево, как страницу книги.', 'Turn the top layer from right to left, like a page of a book.'),
    check: bi('Сверху лежит грань, которая ещё не сложена.', 'A face that has not been folded yet now lies on top.'),
  };
}

const turn: Step = { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') };

// Result: a narrow diamond, the sheet's centre and all four corners at the top point.
// The four squashed flaps alternate with four smooth faces around the spine, and each
// smooth face carries one petal flap (one corner): turn two pages to go from one petal
// to the next.
// Tags: 'flap.tr', 'flap.bl', 'flap.br', 'flap.tl' (the petal flaps, by corner).
export const frog: ModelDef = {
  id: 'origami.base.frog',
  title: bi('Базовая форма «лягушка»', 'Frog base'),
  blurb: bi(
    'Четыре клапана базовой формы «квадрат» расплющиваются и складываются «лепестком»: из этой формы складывают лягушку, лилию и ирис.',
    'The four flaps of the preliminary base are squashed and petal-folded: the frog, the lily and the iris are folded from this base.',
  ),
  origin: BASE_ORIGIN('A traditional base; the classic frog and lily are folded from it.', 'Традиционная базовая форма; из неё складывают классические лягушку и лилию.'),
  catalog: baseCatalog(['frog', 'lily', 'iris'], ['origami.squash', 'origami.petal-fold', 'origami.precrease'], ['origami.base.preliminary']),
  paper: BASE_PAPER,
  difficulty: 3,
  minutes: 15,
  steps: [
    use('origami.base.preliminary'),
    squashFlap(P.mid('right'), P.paper(1, K), false),
    turn,
    squashFlap(P.mid('left'), P.paper(0, K), true),
    book(AX1, -0.03, 0.1),
    squashFlap(P.mid('bottom'), P.paper(K, 0), true),
    turn,
    book(AX2, -0.15, 0.32),
    squashFlap(P.mid('top'), P.paper(K, 1), true),
    // A squashed flap lies on top; one page further lies a smooth face with a whole corner.
    turn,
    book(AX2, 0.05, 0.2),
    ...petalCorner('bl', P.paper(K, 0), P.paper(0, K), false),
    turn,
    book(AX2, -0.05, 0.2),
    ...petalCorner('tl', P.paper(K, 1), P.paper(0, 1 - K), true),
    book(AX2, 0.05, 0.2),
    book(AX2, 0.05, 0.2),
    ...petalCorner('tr', P.paper(1 - K, 1), P.paper(1, 1 - K), true),
    book(AX2, 0.05, 0.2),
    book(AX2, 0.05, 0.2),
    ...petalCorner('br', P.paper(1 - K, 0), P.paper(1, K), true),
    {
      do: [
        { op: 'tag', name: 'flap.tr', sel: { flapAt: P.corner('tr') } },
        { op: 'tag', name: 'flap.bl', sel: { flapAt: P.corner('bl') } },
        { op: 'tag', name: 'flap.br', sel: { flapAt: P.corner('br') } },
        { op: 'tag', name: 'flap.tl', sel: { flapAt: P.corner('tl') } },
      ],
      say: bi('Базовая форма «лягушка» готова.', 'The frog base is done.'),
      check: bi('Получился узкий ромб, и все четыре угла листа сошлись в его верхней точке.', 'You have a narrow diamond, and all four corners of the sheet meet at its top point.'),
    },
  ],
  expect: { flat: { silhouette: [[0.39645, 0.10355], [0.54289, 0.25], [0.39645, 0.60355], [0.25, 0.25]], tol: 0.01 } },
};
