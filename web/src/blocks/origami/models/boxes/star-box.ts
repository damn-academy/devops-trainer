import { bi } from '../../../../core/i18n';
import type { Corner, ModelDef, PointRef, Step } from '../../../../engine/fold/types';
import { foldUnfold, petal, squash, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The traditional star box (incense box). The preliminary base is squashed
// flap by flap as for the frog base (frog.ts): the squash creases run from the
// centre at 22.5° to the edges and meet them 1 − √½ of the way from a corner.
// The squashed model is a kite with the sheet's centre at its top point and its
// widest points at y = 1/4. The crease of the floor runs across it there,
// through every layer; on the sheet it is a regular octagon around the centre
// with apothem √2/4, and when the box opens it becomes the floor. Each smooth
// face is then narrowed and its bottom tip lifted along the line through its
// widest points: together these two moves are the petal fold, and the four
// lifted tips are the points of the star.

const K = 1 - Math.SQRT1_2;
const T = P.center();

// The kite's top point lies at height TOP and its bottom point at BOTTOM; its spine lies at
// x = 1/4 at first and at x = 1/4 + K/2 once it has been turned over with all four flaps squashed.
const TOP = (Math.SQRT2 + 1) / 4;
const BOTTOM = -(Math.SQRT2 - 1) / 4;
const AX1 = 0.25;
const AX2 = 0.25 + K / 2;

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

/** A book fold: the top page on one side of the spine at x = `ax` turns over, picked at (`ax` + `dx`, `y`). */
function book(ax: number, dx: number, y: number): Step {
  return {
    do: [valley({ line: O1(P.now(ax, TOP), P.now(ax, BOTTOM)), moving: P.now(ax + dx, y), layers: 'page' })],
    say:
      dx < 0
        ? bi('Переложите верхний слой слева направо, как страницу книги.', 'Turn the top layer from left to right, like a page of a book.')
        : bi('Переложите верхний слой справа налево, как страницу книги.', 'Turn the top layer from right to left, like a page of a book.'),
    check: bi('Сверху лежит гладкая грань, которая ещё не сложена.', 'A smooth face that has not been folded yet now lies on top.'),
  };
}

/**
 * The narrowing and the lifted tip of the smooth face around paper corner `c`, whose side
 * corners are the paper points `a1` and `a2` (where the squash creases meet the edges). The
 * first face gets the creases first, so the edges and the tip have lines to follow.
 */
function point(c: Corner, a1: PointRef, a2: PointRef, again: boolean): Step[] {
  const B = P.corner(c);
  // The narrowing crease halves the 45° angle at the corner; it meets the squash crease 1 − √½ of the way to the centre.
  const X1 = P.on(L.through(a1, T), K);
  const X2 = P.on(L.through(a2, T), K);
  return [
    ...(again
      ? []
      : [
          {
            do: [
              foldUnfold({ line: O1(B, X1), moving: P.on(L.through(B, a1), 0.6), name: `${c}-edge-1` }),
              foldUnfold({ line: O1(B, X2), moving: P.on(L.through(B, a2), 0.6), name: `${c}-edge-2` }),
            ],
            say: bi(
              'Сложите оба нижних края верхней грани к её средней линии, так чтобы они встретились на ней встык, прогладьте и разверните.',
              'Fold both lower edges of the top face to its middle line, so that they meet edge to edge on it, crease and unfold.',
            ),
            check: bi('Две складки сходятся в нижнем углу грани.', 'Two creases meet at the bottom corner of the face.'),
          },
        ]),
    {
      do: [petal({ moving: P.on(L.through(B, T), 0.05), line: O1(X1, X2), sides: again ? [O1(B, X1), O1(B, X2)] : [L.crease(`${c}-edge-1`), L.crease(`${c}-edge-2`)] })],
      say: again
        ? bi('Так же сузьте эту грань и поднимите её кончик.', 'Narrow this face and lift its tip in the same way.')
        : bi(
            'Поднимите нижний кончик верхней грани вверх по линии через её самые широкие места. Края грани при этом лягут по складкам к средней линии, а кончик ляжет остриём на закрытый верх.',
            'Lift the bottom tip of the top face up along the line through its widest points. The edges of the face fold in along the creases to the middle line, and the tip lies with its point on the closed top.',
          ),
      check: bi('Грань стала узким ромбом, а её кончик лежит остриём на закрытом верху.', 'The face is now a narrow diamond, and its tip lies with its point on the closed top.'),
    },
  ];
}

const turn: Step = { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') };

export const starBox: ModelDef = {
  id: 'origami.model.star-box',
  title: bi('Звёздная коробка', 'Star box'),
  blurb: bi(
    'Коробочка, над краями которой расходятся четыре острых луча: традиционная японская модель для благовоний, конфет и мелочей.',
    'A box with four sharp points flaring out above its rim: a traditional Japanese model for incense, sweets and small things.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Звёздную коробку передают как традиционную японскую модель. Последовательность общая для известных нам описаний: базовая форма «квадрат», четыре расплющивания, складка дна, края граней к средней линии, кончики вверх и раскрытие.',
      'The star box is handed down as a traditional Japanese model. The sequence is common to the descriptions we know: the preliminary base, four squash folds, the crease of the floor, the edges of the faces to the middle line, the tips folded up, and opening.',
    ),
    sources: ['make-origami-star-box', 'kasahara-omnibus-1988'],
  },
  designNote: bi(
    'В описаниях модели гладкую грань сначала сужают, складывая её нижние края к средней линии, а затем поднимают её нижний кончик по линии через самые широкие места. Вместе эти два движения дают складку «лепесток», как у базовой формы «лягушка», и схема показывает их одним шагом. Складка дна идёт поперёк модели по самым широким местам. На развёрнутом листе она образует правильный восьмиугольник вокруг центра, и при раскрытии этот восьмиугольник становится дном коробки.',
    'Descriptions of the model first narrow a smooth face, folding its lower edges to the middle line, and then lift its bottom tip along the line through its widest points. Together these two moves make a petal fold, as in the frog base, and the diagram shows them as one step. The crease of the floor runs across the model through its widest points. On the unfolded sheet it forms a regular octagon around the centre, and when the box opens, this octagon becomes its floor.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'star', 'classic', 'dish'], occasions: ['new-year', 'table', 'gift-wrap'], sheets: 1, bases: ['origami.base.preliminary'], techniques: ['origami.preliminary-base', 'origami.squash', 'origami.petal-fold'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'washi'] },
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
    {
      do: [foldUnfold({ line: O1(P.now(0.1, 0.25), P.now(0.7, 0.25)), moving: P.now(AX2, 0.55), layers: 'all', name: 'floor' })],
      say: bi(
        'Сложите верхнюю часть модели вниз по линии через её самые широкие места, хорошо прогладьте через все слои и разверните. Эта часть станет дном коробки.',
        'Fold the top part of the model down along the line through its widest points, crease well through all the layers and unfold. This part will become the floor of the box.',
      ),
      check: bi('Поперёк модели по самым широким местам идёт складка.', 'A crease runs across the model through its widest points.'),
    },
    turn,
    book(AX2, 0.05, 0.2),
    ...point('bl', P.paper(K, 0), P.paper(0, K), false),
    turn,
    book(AX2, -0.05, 0.2),
    ...point('tl', P.paper(K, 1), P.paper(0, 1 - K), true),
    book(AX2, 0.05, 0.2),
    book(AX2, 0.05, 0.2),
    ...point('tr', P.paper(1 - K, 1), P.paper(1, 1 - K), true),
    book(AX2, 0.05, 0.2),
    book(AX2, 0.05, 0.2),
    ...point('br', P.paper(1 - K, 0), P.paper(1, K), true),
  ],
  final: {
    view: { yaw: 45, pitch: 40 },
  },
  expect: {
    // Hand check: the outline of the frog base (frog.ts): the crease of the floor and the four
    // petal folds leave a narrow kite with the centre and the corners at the top point.
    flat: { silhouette: [[0.39645, 0.10355], [0.54289, 0.25], [0.39645, 0.60355], [0.25, 0.25]], tol: 0.01 },
  },
};
