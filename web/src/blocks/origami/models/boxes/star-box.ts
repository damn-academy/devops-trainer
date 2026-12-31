import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, squash, tag, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// The traditional star box (incense box). Frame: after the preliminary base
// the model lies as the square [1/2, 1] × [0, 1/2] with the closed point C
// (the centre of the sheet) at (1/2, 1/2) and the open end K (all four
// corners) at (1, 0); the axis C–K runs along x + y = 1. Squashing the four
// flaps gives a kite C, P1 = (1, 1 − 1/√2), K, P2 = (1/√2, 0): the squash
// creases leave C at 22.5° to the old flap spines. Folding the short edges
// K–P1 and K–P2 of every face to the axis (lines from K at 22.5° to the axis)
// narrows the kite to C, W1 = (0.8536, 0.3536), K, W2 = (0.6464, 0.1464).
// The line W1–W2 (y = x − 1/2) is perpendicular to the axis, and folding K
// down along it puts K exactly on C. Opening the box raises the four K flaps
// as the points of the star.

const a = 1 - Math.SQRT1_2; // 0.2929
const K = () => P.now(1, 0);
const C = () => P.now(0.5, 0.5);
const axis = () => L.through(C(), K());
/** Kite folds: lines from K at 22.5° to the axis, towards P1 and towards P2. */
const kiteR = () => L.through(K(), P.now(1 + Math.cos((5 * Math.PI) / 8), Math.sin((5 * Math.PI) / 8)));
const kiteL = () => L.through(K(), P.now(1 + Math.cos((7 * Math.PI) / 8), Math.sin((7 * Math.PI) / 8)));
const nearP1 = () => P.now(0.99, a - 0.02);
const nearP2 = () => P.now(Math.SQRT1_2 + 0.02, 0.01);
/** The line through the widest points W1 and W2, perpendicular to the axis. */
const waist = () => L.through(P.now(0.8536, 0.3536), P.now(0.6464, 0.1464));
const nearK = () => P.now(0.97, 0.02);

export const starBox: ModelDef = {
  id: 'origami.model.star-box',
  title: bi('Звёздная коробка', 'Star box'),
  blurb: bi(
    'Квадратная коробочка, над краями которой расходятся четыре острых луча: традиционная японская модель для благовоний, конфет и мелочей.',
    'A square box with four sharp points flaring out above its rim: a traditional Japanese model for incense, sweets and small things.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Звёздную коробку, которую в Японии делали для благовоний, передают как традиционную модель, и база Гилада Аарони отмечает её как традиционную под названиями «коробка для благовоний» и «звёздная коробка». Последовательность общая для всех известных нам описаний: предварительная база, четыре расплющивания, сгибы краёв к оси и раскрытие.',
      'The star box, made in Japan to hold incense, is handed down as a traditional model, and Gilad Aharoni’s database lists it as traditional under the names “incense box” and “star box”. The sequence is common to every description we know: the preliminary base, four squash folds, edges folded to the axis, and opening.',
    ),
    sources: ['gilad-star-box', 'kasahara-omnibus-1988'],
  },
  catalog: { category: 'boxes', tags: ['box', 'star', 'classic', 'dish'], occasions: ['new-year', 'table', 'gift-wrap'], sheets: 1, bases: ['origami.base.preliminary'], techniques: ['origami.preliminary-base', 'origami.squash', 'origami.book-fold', 'origami.open-out'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('tr'), layers: 'all' }),
        turnOver(),
        foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('tl'), layers: 'all' }),
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), layers: 'all' }),
        turnOver(),
      ],
      say: bi(
        'Положите квадрат цветной стороной вверх. Сложите его по обеим диагоналям, каждый раз разворачивая. Переверните лист и сложите его пополам вдоль сторон, тоже в обе стороны. Переверните обратно.',
        'Lay the square coloured side up. Fold it along both diagonals, unfolding each time. Turn the sheet over and fold it in half parallel to the sides, both ways as well. Turn it back over.',
      ),
      check: bi('На листе восемь лучей складок из центра: диагонали — долины, средние линии — горы.', 'The sheet has eight crease rays from the centre: the diagonals are valleys and the middle lines are mountains.'),
    },
    use('origami.base.preliminary'),
    {
      do: [
        tag('flap-1', { flapAt: P.mid('right') }),
        tag('flap-2', { flapAt: P.mid('bottom') }),
        squash({ flap: 'flap-1' }),
        squash({ flap: 'flap-2' }),
      ],
      say: bi(
        'Поднимите правый передний клапан вертикально, раскройте его пальцем и расплющьте так, чтобы его ребро легло точно на среднюю линию. Сделайте то же с левым передним клапаном.',
        'Lift the right front flap upright, open it with a finger and squash it so that its spine lies exactly on the middle line. Do the same with the left front flap.',
      ),
      check: bi('Спереди лежат два симметричных ромбика, а ребро каждого совпадает со средней линией.', 'Two symmetrical diamonds lie at the front, and the spine of each matches the middle line.'),
      mistakes: [
        {
          do: [valley({ line: axis(), moving: nearP1(), layers: { top: 1 } })],
          why: bi(
            'Клапан перевернули на другую сторону, не раскрыв его. Расплющивание раскрывает клапан пополам, иначе ромбика не будет: верните клапан, поднимите его вертикально и раскройте.',
            'The flap was flipped over without opening it. A squash fold opens the flap in half, otherwise there is no diamond: bring the flap back, lift it upright and open it.',
          ),
        },
      ],
    },
    {
      do: [
        tag('flap-3', { flapAt: P.mid('left') }),
        tag('flap-4', { flapAt: P.mid('top') }),
        squash({ flap: 'flap-3' }),
        squash({ flap: 'flap-4' }),
      ],
      say: bi(
        'Переверните модель и расплющьте так же два клапана на обратной стороне.',
        'Turn the model over and squash the two flaps on the back in the same way.',
      ),
      check: bi('Все четыре клапана расплющены, и модель похожа на узкий ромб с острым кончиком наверху.', 'All four flaps are squashed, and the model looks like a narrow diamond with a sharp tip at the top.'),
    },
    {
      do: [
        valley({ line: axis(), moving: nearP1(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearP2(), layers: { behind: true } }),
      ],
      say: bi(
        'Переложите верхний правый слой налево, как страницу книги, а сзади сделайте то же в обратную сторону. Спереди и сзади теперь гладкие грани без разрезов.',
        'Turn the top right layer over to the left like a page of a book, and do the same at the back in the opposite direction. The front and back are now smooth faces without slits.',
      ),
      check: bi('Спереди гладкий треугольный клапан без щели посередине.', 'The front is a smooth triangular flap with no slit in the middle.'),
    },
    {
      do: [
        valley({ line: kiteR(), moving: nearP1(), layers: { top: 1 } }),
        valley({ line: kiteL(), moving: nearP2(), layers: { top: 1 } }),
        mountain({ line: kiteR(), moving: nearP1(), layers: { behind: true } }),
        mountain({ line: kiteL(), moving: nearP2(), layers: { behind: true } }),
      ],
      say: bi(
        'Сложите оба коротких края у открытого конца к средней линии верхнего слоя. Переверните модель и повторите на обратной стороне.',
        'Fold both short edges by the open end to the middle line of the top layer. Turn the model over and repeat on the back.',
      ),
      check: bi('Обе грани сузились, края лежат на средней линии встык.', 'Both faces have narrowed, and the edges meet on the middle line.'),
    },
    {
      do: [
        valley({ line: axis(), moving: nearP1(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearP2(), layers: { behind: true } }),
        valley({ line: kiteR(), moving: nearP1(), layers: { top: 1 } }),
        valley({ line: kiteL(), moving: nearP2(), layers: { top: 1 } }),
        mountain({ line: kiteR(), moving: nearP1(), layers: { behind: true } }),
        mountain({ line: kiteL(), moving: nearP2(), layers: { behind: true } }),
      ],
      say: bi(
        'Снова переложите по слою, как страницы, спереди и сзади, и сложите к средней линии края двух оставшихся граней.',
        'Again turn one layer over like a page at the front and at the back, and fold the edges of the two remaining faces to the middle line.',
      ),
      check: bi('Все четыре грани узкие и одинаковые.', 'All four faces are narrow and alike.'),
    },
    {
      do: [
        foldUnfold({ line: waist(), moving: nearK(), layers: 'all', name: 'waist' }),
        valley({ line: waist(), moving: nearK(), layers: { top: 1 } }),
        mountain({ line: waist(), moving: nearK(), layers: { behind: true } }),
        valley({ line: axis(), moving: nearP1(), layers: { top: 1 } }),
        mountain({ line: axis(), moving: nearP2(), layers: { behind: true } }),
        valley({ line: waist(), moving: nearK(), layers: { top: 1 } }),
        mountain({ line: waist(), moving: nearK(), layers: { behind: true } }),
      ],
      say: bi(
        'Сложите открытый конец модели к закрытому по линии через самые широкие места и разверните, чтобы наметить дно. Затем загните острый кончик верхнего слоя по этой складке к закрытому концу, сзади так же, переложите по слою, как страницы, и загните два оставшихся кончика.',
        'Fold the open end of the model to the closed end along the line through the widest points and unfold, to mark the bottom. Then fold the sharp tip of the top layer along this crease to the closed end, do the same at the back, turn one layer over like a page at the front and back, and fold the two remaining tips.',
      ),
      check: bi('Модель стала треугольником, а все четыре кончика лежат остриями у закрытого конца.', 'The model has become a triangle, and all four tips lie with their points at the closed end.'),
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'box', angle: 90 },
      { kind: 'spread', flap: 'all', angle: 120 },
    ],
    view: { yaw: 45, pitch: 40 },
  },
  expect: {
    // Hand check (shim-unverified because of the squash folds; recomputed with
    // the equivalent collapse of the squashed preliminary base): the final flat
    // state is the triangle C (0.5, 0.5), W1 (0.8536, 0.3536), W2 (0.6464, 0.1464).
    flat: { silhouette: [[0.5, 0.5], [0.8536, 0.3536], [0.6464, 0.1464]], tol: 0.01 },
  },
};
