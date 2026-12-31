import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, tag, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Crane glider from a square on the kite base. The kite’s axis is the
// diagonal from bl to tr, and its narrow point bl becomes a long, weighted
// nose like a crane’s outstretched neck. After the kite is folded in half the
// model lies in the triangle (0, 0)-(1, 1)-(0.414, 1), with the keel along the
// diagonal; line points are given by position (P.now) because the reference
// corners lie inside the stack by then.

const keel = L.through(P.center(), P.corner('tr'));
// The wing root runs parallel to the keel through the corner of the blunt
// nose, X = (0.146, 0.354), which lies 0.146 from the keel. X is named as a
// paper point so the line passes exactly through the corner of the nose.
const X = P.paper((2 - Math.SQRT2) / 4, Math.SQRT2 / 4);
const wingRoot = L.through(X, P.now((2 - Math.SQRT2) / 4 + 0.5, Math.SQRT2 / 4 + 0.5));

export const craneGlider: ModelDef = {
  id: 'origami.model.crane-glider',
  title: bi('Журавль-планёр', 'Crane glider'),
  blurb: bi(
    'Планер из квадрата с длинным утяжелённым носом и широкими треугольными крыльями: в полёте он похож на журавля с вытянутой шеей.',
    'A glider from a square with a long weighted nose and wide triangular wings: in flight it looks like a crane with its neck stretched out.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['paper-plane-wiki', 'nasa-cg', 'nasa-cp'],
  },
  designNote: bi(
    'Модель придумана для курса как самолёт из квадрата, а не из листа A4. Узкий угол базовой формы «воздушный змей» загнут назад до центра листа: так нос получается тупым и тяжёлым, а центр тяжести уходит вперёд. Корень крыла проходит через угол затупленного носа параллельно килю, поэтому крыло получается треугольным и начинается сразу за носом, как у журавля, у которого крылья растут от основания шеи. Модель стоит на третьем уровне сложности, потому что линию корня крыла нужно провести точно через этот угол, иначе крылья выйдут разными.',
    'The model was designed for the course as a plane from a square rather than from an A4 sheet. The narrow point of the kite base is folded back to the centre of the sheet, which makes the nose blunt and heavy and moves the centre of gravity forward. The wing root runs through the corner of the blunt nose parallel to the keel, so the wing is triangular and starts right behind the nose, like a crane whose wings grow from the base of its neck. The model is rated difficulty three because the wing-root line has to pass exactly through that corner, or the wings come out unequal.',
  ),
  catalog: { category: 'action', tags: ['plane', 'flying', 'glider', 'crane', 'bird'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.paper-airplane-cg'] },
  paper: { shape: 'square', sizeCm: [20, 20], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'kami'] },
  difficulty: 3,
  minutes: 10,
  steps: [
    use('origami.base.kite'),
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: 'all', name: 'nose' })],
      say: bi(
        'Загните узкий угол «воздушного змея» на переднюю сторону модели через все слои так, чтобы его кончик лёг точно в центр листа, то есть в точку на диагонали, где встретились подогнутые края. Линия сгиба пройдёт поперёк модели под прямым углом к диагонали.',
        'Fold the narrow corner of the kite over onto the front of the model, through all layers, so that its tip lands exactly on the centre of the sheet, the point on the diagonal where the folded-in edges meet. The fold line runs across the kite at a right angle to the diagonal.',
      ),
      check: bi('Нос стал тупым, и у него два одинаковых угла по сторонам от диагонали.', 'The nose is blunt now, with two equal corners on either side of the diagonal.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), layers: 'all' })],
          why: bi(
            'Кончик загнули до противоположного угла, и «воздушный змей» сложился пополам поперёк. Носа не осталось. Разверните модель и положите кончик в центр листа.',
            'The tip was folded all the way to the opposite corner, and the kite is folded in half crosswise. No nose is left. Unfold the model and put the tip on the centre of the sheet.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: keel, moving: P.now(0.9, 0.5), layers: 'all' })],
      say: bi('Сложите модель пополам горой по диагонали, так чтобы загнутый нос и подогнутые края оказались снаружи.', 'Mountain-fold the model in half along the diagonal so that the folded nose and the folded-in edges end up outside.'),
      check: bi('Получился длинный треугольник с тупым носом, а сгиб по диагонали стал килем.', 'You have a long triangle with a blunt nose, and the diagonal fold has become the keel.'),
    },
    {
      do: [
        valley({ line: wingRoot, moving: P.now(0.4, 0.8), layers: { top: 2 }, name: 'wing-front' }),
        mountain({ line: wingRoot, moving: P.now(0.4, 0.8), layers: 'all', name: 'wing-back' }),
        // The wing layers (the outer wing and the folded-in edge inside it) by the centres of their faces, for the 3D pose.
        tag('wings', { region: [[0.5, 0.569], [0.59, 0.659], [0.59, 0.681], [0.5, 0.591]] }),
      ],
      say: bi(
        'Отогните переднее крыло по линии, которая начинается в углу тупого носа и идёт параллельно килю до заднего края. Затем так же отогните назад второе крыло, выровняв его по первому.',
        'Fold the front wing along the line that starts at the corner of the blunt nose and runs parallel to the keel to the back edge. Then fold the second wing back in the same way, lining it up with the first.',
      ),
      check: bi('Крылья стали треугольными: у носа они начинаются остриём, у хвоста они шире всего, и оба крыла лежат точно одно на другом.', 'The wings are triangles: they start in a point at the nose, are widest at the tail, and lie exactly on top of each other.'),
      mistakes: [
        {
          do: [valley({ line: L.through(X, P.now(0.8, 0.8)), moving: P.now(0.4, 0.8), layers: { top: 2 } })],
          why: bi(
            'Линия корня крыла сходится с килем к хвосту. Корпус у хвоста стал слишком узким, и второе крыло не совпадёт с первым. Разверните крыло и проведите линию параллельно килю.',
            'The wing-root line converges with the keel towards the tail. The body has become too narrow at the tail, and the second wing will not match the first. Unfold the wing and draw the line parallel to the keel.',
          ),
        },
      ],
    },
  ],
  final: {
    // The wings turn out about their roots until they stand level, as the glider leaves the hand.
    shaping: [{ kind: 'hinge', crease: 'wing-front', angle: 95 }, { kind: 'hinge', crease: 'wing-back', angle: 95 }, { kind: 'stand', up: { from: P.paper(0.55, 0.55), to: P.paper(0.446, 0.654) } }],
    view: { yaw: 150, pitch: 65 },
    action: { kind: 'fly', frames: [[{ kind: 'spread', region: 'wings', angle: 80 }]] },
  },
  expect: {
    // Hand check: the tip of the kite lands on the centre, so the blunt nose
    // edge runs across the keel at (0.25, 0.25) and ends at X = (0.146, 0.354).
    // The wing root y = x + 0.207 runs from X to the back edge at (0.793, 1);
    // the wing triangle X-(0.414, 1)-(0.793, 1) reflects across it, sending
    // (0.414, 1) to (0.793, 0.621), past the keel line.
    flat: { silhouette: [[0.1464, 0.3536], [0.7928, 1], [1, 1], [0.7928, 0.7928], [0.7928, 0.6214], [0.5, 0.5], [0.25, 0.25]], tol: 0.01 },
  },
};
