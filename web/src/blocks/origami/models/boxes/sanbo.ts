import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, squash, tag, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A sanbo-style offering stand: the star box folded from a blintzed square.
// The blintzed square B has its corners at the side midpoints of the sheet
// and side s = 1/√2, so every length of the star box shrinks by 1/√2.
// Frame after the preliminary base of B and the four squash folds (computed
// with the equivalent collapse of the whole crease pattern, blintz flaps
// included): the kite lies on the vertical axis x = 1 with the open end K
// (the side midpoints of the sheet) at (1, 1/2), the closed point C (the
// centre of the sheet) at (1, 0) and the widest points at (1 ± 0.1464,
// 0.3536). Folding the short edges at K to the axis (lines from K at 22.5°)
// narrows the kite; the waist is the perpendicular bisector of K–C, y = 1/4,
// and K folds down onto C. When the box is opened, the blintz corners are
// pulled out from inside the walls and stand as four ears round the rim.

const K = () => P.now(1, 0.5);
const C = () => P.now(1, 0);
const axis = () => L.through(K(), C());
const deg = (d: number) => (d * Math.PI) / 180;
const kiteR = () => L.through(K(), P.now(1 + Math.cos(deg(-67.5)), 0.5 + Math.sin(deg(-67.5))));
const kiteL = () => L.through(K(), P.now(1 + Math.cos(deg(-112.5)), 0.5 + Math.sin(deg(-112.5))));
const nearR = () => P.now(1.13, 0.36);
const nearL = () => P.now(0.87, 0.36);
const waist = () => O2(K(), C());
const nearK = () => P.now(1, 0.48);

export const sanbo: ModelDef = {
  id: 'origami.model.sanbo',
  title: bi('Санбо, подставка для подношений', 'Sanbo offering stand'),
  blurb: bi(
    'Японская подставка для подношений: глубокая квадратная чаша, над краями которой стоят четыре ушка. В неё кладут мандарины, конфеты и новогодние угощения.',
    'A Japanese offering stand: a deep square bowl with four ears standing above its rim. It holds tangerines, sweets and New Year treats.',
  ),
  origin: { kind: 'course', sources: ['gilad-sanbo', 'gilad-star-box'] },
  designNote: bi(
    'Модель курса в традиции санбо. Традиционное санбо есть в базе Гилада Аарони, но мы не нашли открытого описания его последовательности, которое можно было бы проверить, поэтому собрали свою подставку из двух моделей, которые ученик уже знает: лист сначала складывается блинчиком, а затем из блинчика складывается звёздная коробка. Все размеры звёздной коробки уменьшаются в √2 раз, а углы блинчика оказываются внутри стенок; при раскрытии их вытягивают наружу, и они встают ушками над краем, как у санбо. Плоское состояние перед раскрытием мы проверили сборкой всей схемы складок в симуляторе, включая клапаны блинчика.',
    'A course model in the sanbo tradition. Gilad Aharoni’s database lists the traditional sanbo, but we found no open description of its sequence that we could check, so we built our own stand from two models the learner already knows: the sheet is first blintzed, and the star box is then folded from the blintzed square. Every size of the star box shrinks by a factor of √2, and the blintz corners end up inside the walls; when the box is opened they are pulled out and stand as ears above the rim, as on a sanbo. We checked the flat state before opening by collapsing the whole crease pattern in the simulator, blintz flaps included.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'stand', 'offering', 'classic'], occasions: ['new-year', 'table'], sheets: 1, bases: ['origami.base.blintz', 'origami.base.preliminary'], techniques: ['origami.blintz-base', 'origami.preliminary-base', 'origami.squash', 'origami.book-fold', 'origami.open-out'] },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.crimson', back: 'paper.gold', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('tr'), layers: 'all' }),
        use('origami.base.blintz'),
      ],
      say: bi(
        'Положите квадрат цветной стороной вверх, сложите его по обеим диагоналям и разверните. Загните все четыре угла в центр: получится блинчик, квадрат вдвое меньшей площади.',
        'Lay the square coloured side up, fold it along both diagonals and unfold. Fold all four corners to the centre: this is the blintz, a square of half the area.',
      ),
      check: bi('Все четыре угла сходятся в центре, а края нового квадрата прямые.', 'All four corners meet at the centre, and the edges of the new square are straight.'),
    },
    {
      do: [
        turnOver(),
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.mid('left'), layers: 'all' }),
        foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.mid('bottom'), layers: 'all' }),
        turnOver(),
      ],
      say: bi(
        'Переверните блинчик и сложите его по обеим диагоналям, каждый раз разворачивая. Переверните обратно: клапаны блинчика снова сверху.',
        'Turn the blintz over and fold it along both diagonals, unfolding each time. Turn it back over: the blintz flaps are on top again.',
      ),
      check: bi('Через центр блинчика проходят складки по его диагоналям и по средним линиям.', 'Creases along the diagonals and the middle lines of the blintz pass through its centre.'),
    },
    use('origami.base.preliminary'),
    {
      do: [
        tag('flap-1', { flapAt: nearR() }),
        tag('flap-2', { flapAt: nearL() }),
        squash({ flap: 'flap-1' }),
        squash({ flap: 'flap-2' }),
      ],
      say: bi(
        'Расплющьте оба передних клапана, как в звёздной коробке: поднимите клапан вертикально, раскройте и прижмите так, чтобы его ребро легло на среднюю линию. Клапаны блинчика внутри раскроются вместе со слоями и лягут гладко.',
        'Squash both front flaps as in the star box: lift the flap upright, open it and press it down so that its spine lies on the middle line. The blintz flaps inside open together with the layers and lie flat.',
      ),
      check: bi('Спереди два одинаковых ромбика.', 'Two identical diamonds lie at the front.'),
    },
    {
      do: [
        tag('flap-3', { flapAt: nearR() }),
        tag('flap-4', { flapAt: nearL() }),
        squash({ flap: 'flap-3' }),
        squash({ flap: 'flap-4' }),
      ],
      say: bi(
        'Переверните модель и расплющьте так же два клапана сзади.',
        'Turn the model over and squash the two flaps at the back in the same way.',
      ),
      check: bi('Модель стала узким ромбом, острый конец которого направлен к вам.', 'The model has become a narrow diamond with its sharp end pointing towards you.'),
    },
    {
      do: [
        valley({ line: axis(), moving: nearR(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearL(), layers: { behind: true } }),
        valley({ line: kiteR(), moving: nearR(), layers: { top: 1 } }),
        valley({ line: kiteL(), moving: nearL(), layers: { top: 1 } }),
        mountain({ line: kiteR(), moving: nearR(), layers: { behind: true } }),
        mountain({ line: kiteL(), moving: nearL(), layers: { behind: true } }),
      ],
      say: bi(
        'Переложите по слою, как страницы книги, спереди и сзади, чтобы грани стали гладкими. Сложите оба коротких края у открытого конца к средней линии, спереди и сзади.',
        'Turn one layer over like a page of a book at the front and at the back, so that the faces become smooth. Fold both short edges by the open end to the middle line, at the front and at the back.',
      ),
      check: bi('Две грани сузились, и их края лежат на средней линии встык.', 'Two faces have narrowed, and their edges meet on the middle line.'),
    },
    {
      do: [
        valley({ line: axis(), moving: nearR(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearL(), layers: { behind: true } }),
        valley({ line: kiteR(), moving: nearR(), layers: { top: 1 } }),
        valley({ line: kiteL(), moving: nearL(), layers: { top: 1 } }),
        mountain({ line: kiteR(), moving: nearR(), layers: { behind: true } }),
        mountain({ line: kiteL(), moving: nearL(), layers: { behind: true } }),
      ],
      say: bi(
        'Снова переложите по слою спереди и сзади и сложите к средней линии края двух оставшихся граней.',
        'Again turn one layer over at the front and at the back, and fold the edges of the two remaining faces to the middle line.',
      ),
      check: bi('Все четыре грани узкие и одинаковые.', 'All four faces are narrow and alike.'),
    },
    {
      do: [
        foldUnfold({ line: waist(), moving: nearK(), layers: 'all', as: 'waist' }),
        valley({ line: waist(), moving: nearK(), layers: { top: 1 } }),
        mountain({ line: waist(), moving: nearK(), layers: { behind: true } }),
        valley({ line: axis(), moving: nearR(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearL(), layers: { behind: true } }),
        valley({ line: waist(), moving: nearK(), layers: { top: 1 } }),
        mountain({ line: waist(), moving: nearK(), layers: { behind: true } }),
      ],
      say: bi(
        'Сложите открытый конец к закрытому так, чтобы кончики совпали, и разверните: эта складка наметит дно. Загните по ней кончик верхнего слоя к закрытому концу, сзади так же, переложите по слою, как страницы, и загните два оставшихся кончика.',
        'Fold the open end to the closed end so that the tips meet, and unfold: this crease marks the bottom. Fold the tip of the top layer along it to the closed end, do the same at the back, turn one layer over like a page at the front and back, and fold the two remaining tips.',
      ),
      check: bi('Модель стала маленьким треугольником, и все четыре кончика лежат у закрытого конца.', 'The model has become a small triangle, and all four tips lie at the closed end.'),
      mistakes: [
        {
          do: [valley({ line: L.through(P.now(0.9, 0.36), P.now(1.1, 0.36)), moving: nearK(), layers: { top: 1 } })],
          why: bi(
            'Кончик загнут по линии через самые широкие места грани, как кажется естественным. Тогда он не дойдёт до закрытого конца, и дно получится кривым: сложите кончик точно на закрытый конец.',
            'The tip was folded along the line through the widest points of the face, which feels natural. Then it does not reach the closed end and the bottom comes out crooked: fold the tip exactly onto the closed end.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'box', angle: 90 },
      { kind: 'spread', flap: 'all', angle: 120 },
      { kind: 'open', region: 'blintz-ears', angle: 60 },
    ],
    view: { yaw: 45, pitch: 35 },
  },
  expect: {
    // Hand check (shim-unverified because of the squash folds; recomputed with
    // the collapse of the whole crease pattern): the star box triangle shrunk
    // by 1/√2 in the frame above: C (1, 0) and W = (1 ± 0.1036, 0.25), where
    // 0.1036 = √(0.2706² − 0.25²) and 0.2706 = 0.3827/√2 is C–W.
    flat: { silhouette: [[1, 0], [1.1036, 0.25], [0.8964, 0.25]], tol: 0.01 },
  },
};
