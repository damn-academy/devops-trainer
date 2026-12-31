import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A slow glider with a blunt nose and wide wings parallel to the keel.
// A4 landscape ([0, √2] × [0, 1]); the nose is on the right.

const axis = L.crease('axis');
// The wing line runs parallel to the keel three eighths of the sheet’s height
// from the bottom edge: halve the distance from the axis to the bottom edge
// twice. The back wing takes the same line from the top edge, which lies
// behind after the plane is folded in half.
const quarterFront = O3(axis, L.through(P.corner('bl'), P.mid('bottom')));
const quarterBack = O3(axis, L.through(P.corner('tl'), P.mid('top')));

export const planeGlider: ModelDef = {
  id: 'origami.model.plane-glider',
  title: bi('Планер', 'Glider'),
  blurb: bi(
    'Самолёт с тупым носом и широкими прямыми крыльями: он летит медленно и долго, если пустить его плавно, без замаха.',
    'A plane with a blunt nose and wide straight wings: it flies slowly and for a long time when launched gently, without a big swing.',
  ),
  origin: {
    kind: 'course',
    note: bi('Планер придуман для курса как противоположность «стреле»: у него тупой нос и широкие крылья, поэтому он летит медленно и далеко.', 'The glider was designed for the course as the opposite of the dart: it has a blunt nose and wide wings, so it flies slowly and far.'),
    sources: ['paper-plane-wiki', 'nasa-cg', 'nasa-cp'],
  },
  designNote: bi(
    'Модель придумана для курса как противоположность «стреле»: тот же нос из двух загнутых углов, но острие отогнуто назад до точки, где сошлись углы, а крылья сложены параллельно килю на трёх восьмых высоты листа. Так крылья становятся вдвое шире, центр давления сдвигается к середине, а тройной слой бумаги у носа держит центр тяжести впереди него. Тупой нос встречается у многих бумажных самолётов, а в курсе планер нужен, чтобы сравнить его полёт с полётом «стрелы» и увидеть, как ширина крыла и положение центра тяжести меняют траекторию.',
    'The model was designed for the course as the opposite of the dart: the same nose of two folded corners, but its tip is folded back to the point where the corners met, and the wings are folded parallel to the keel at three eighths of the sheet’s height. This makes the wings twice as wide and moves the centre of pressure towards the middle, while the triple layer at the nose keeps the centre of gravity ahead of it. Blunt noses are common on paper planes; in the course the glider is there to compare its flight with the dart’s and to see how wing width and the centre of gravity change the flight path.',
  ),
  catalog: { category: 'action', tags: ['plane', 'flying', 'glider'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.paper-airplane-cg'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer'] },
  difficulty: 1,
  minutes: 6,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' })],
      say: bi(
        'Положите лист горизонтально, сложите его пополам вдоль, совместив верхний край с нижним, и разверните.',
        'Lay the sheet landscape, fold it in half lengthwise by bringing the top edge to the bottom edge, and unfold it.',
      ),
      check: bi('Вдоль середины листа проходит намеченный сгиб долиной.', 'A valley crease runs along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tr'), axis, P.mid('right'), 1), moving: P.corner('tr'), name: 'nose-top' }),
        valley({ line: O5(P.corner('br'), axis, P.mid('right'), 0), moving: P.corner('br'), name: 'nose-bottom' }),
      ],
      say: bi(
        'Загните правый верхний угол на среднюю линию сгиба так, чтобы линия сгиба прошла через середину правого края. Так же загните правый нижний угол.',
        'Fold the top right corner onto the centre crease so that the fold line passes through the middle of the right edge. Fold the bottom right corner the same way.',
      ),
      check: bi('Справа получился острый нос с прямым углом, а оба угла сошлись в одной точке на средней линии сгиба.', 'A right-angled nose has formed on the right, and both corners meet at one point on the centre crease.'),
    },
    {
      do: [valley({ line: O2(P.mid('right'), P.corner('tr')), moving: P.mid('right'), layers: 'all', name: 'nose' })],
      say: bi(
        'Отогните острие носа влево так, чтобы оно легло точно на ту точку средней линии сгиба, где сошлись загнутые углы. Нос стал тупым.',
        'Fold the tip of the nose to the left so that it lands exactly on the point of the centre crease where the folded corners met. The nose is now blunt.',
      ),
      check: bi('Спереди у самолёта прямой край, перпендикулярный средней линии сгиба.', 'The front of the plane is a straight edge at right angles to the centre crease.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('top', 3, 4), P.frac('bottom', 3, 4)), moving: P.mid('right'), layers: 'all' })],
          why: bi(
            'Острие отогнули слишком далеко, и у носа оказалось мало слоёв бумаги. Центр тяжести уйдёт назад, и планер будет задирать нос и сваливаться. Разверните нос и положите острие на точку встречи углов.',
            'The tip was folded back too far, so the nose has few layers of paper. The centre of gravity moves back, and the glider will pitch up and stall. Unfold the nose and put the tip on the point where the corners meet.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: axis, moving: P.corner('tl'), layers: 'all' })],
      say: bi('Сложите самолёт пополам горой по средней линии сгиба, так чтобы все загнутые слои оказались снаружи.', 'Mountain-fold the plane in half along the centre crease so that all the folded layers end up outside.'),
      check: bi('Самолёт лежит на боку сгибом киля вверх и тупым носом вправо.', 'The plane lies on its side with the fold of the keel on top and the blunt nose on the right.'),
    },
    {
      do: [
        valley({ line: O3(axis, quarterFront), moving: P.now(0.2121, 0.0707), layers: { top: 1 } }),
        mountain({ line: O3(axis, quarterBack), moving: P.now(0.2121, 0.0707), layers: 'all' }),
      ],
      say: bi(
        'Отогните переднее крыло вверх по линии, которая идёт параллельно сгибу киля на четверти расстояния от сгиба до нижнего края. Затем так же отогните назад второе крыло.',
        'Fold the front wing up along a line parallel to the keel fold, a quarter of the way from the fold to the bottom edge. Then fold the second wing back in the same way.',
      ),
      check: bi('Киль остался узкой полосой, а крылья вдвое шире его и лежат точно друг на друге.', 'The keel is a narrow strip, and the wings, twice as wide, lie exactly on top of each other.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.now(0, 0.2652), P.now(0.8231, 0.2121)), moving: P.now(0.2121, 0.0707), layers: { top: 1 } })],
          why: bi(
            'Линия сгиба не параллельна килю, и крыло к носу сужается. Левое и правое крылья выйдут разными, и планер будет поворачивать. Разверните крыло и отмерьте линию от сгиба одинаково у носа и у хвоста.',
            'The fold line is not parallel to the keel, and the wing narrows towards the nose. The left and right wings will differ and the glider will turn. Unfold the wing and measure the line from the fold equally at the nose and at the tail.',
          ),
        },
      ],
    },
  ],
  final: {
    view: { yaw: -30, pitch: 20 },
    action: { kind: 'fly', frames: [] },
  },
  expect: {
    // Hand check: the nose edge stands at x = √2 − 1/4 ≈ 1.164 and reaches down
    // to y = 1/4 on the folded plane; the wing line is y = 3/8, and the wing
    // below it reflects up to y = 3/4, its slanted front edge ending at the
    // nose edge’s mirror point (1.164, 0.5).
    flat: { silhouette: [[0, 0.2652], [0, 0.5303], [0.6464, 0.5303], [0.8232, 0.3536], [0.8232, 0.2652]], tol: 0.01 },
  },
};
