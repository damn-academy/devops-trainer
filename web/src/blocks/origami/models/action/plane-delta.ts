import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O4, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A delta: the dart’s narrow nose, its tip folded back into a short blunt
// edge, and wings parallel to the keel, so that the leading edge of each wing
// is swept back. A4 landscape (rect √2: [0, 1] × [0, 0.7071]); the nose is on the right.

const axis = L.crease('axis');
// The blunt nose: the reverse fold puts the tip (the middle of the right edge)
// onto the point where the right corners of the sheet met on the centre
// crease, x = 1 − 0.3536; its line is the vertical x ≈ 0.8232 halfway between.
const NOSE = O2(P.mid('right'), P.corner('tr'));
// The wing line lies parallel to the keel three eighths of the sheet’s height
// from the bottom edge. The middle of the bottom edge is hidden under the
// folded edge here, so the quarter line is taken from the left (tail) edge.
const quarterFront = O4(P.frac('left', 1, 4), L.through(P.corner('bl'), P.mid('left')));
const quarterBack = O4(P.frac('left', 3, 4), L.through(P.corner('tl'), P.mid('left')));

export const planeDelta: ModelDef = {
  id: 'origami.model.plane-delta',
  title: bi('Дельталёт', 'Delta plane'),
  blurb: bi(
    'Самолёт с треугольными стреловидными крыльями и коротким тупым носом: он летит быстрее планера и устойчивее «стрелы».',
    'A plane with swept triangular wings and a short blunt nose: it flies faster than the glider and steadier than the dart.',
  ),
  origin: {
    kind: 'course',
    note: bi('Самолёт с треугольным крылом придуман для курса как середина между «стрелой» и планером.', 'The delta-wing plane was designed for the course as a middle ground between the dart and the glider.'),
    sources: ['paper-plane-wiki', 'nasa-cg', 'nasa-cp'],
  },
  designNote: bi(
    'Модель придумана для курса как середина между «стрелой» и планером: нос сложен дважды, как у «стрелы», затем его острие вдавлено внутрь до точки, где сошлись первые углы, а крылья сложены параллельно килю на трёх восьмых высоты листа. Передняя кромка крыла остаётся наклонной, поэтому крыло получается треугольным. В курсе дельталёт стоит между «стрелой» и планером, чтобы ученик сравнил три формы крыла на одном и том же носе.',
    'The model was designed for the course as a middle ground between the dart and the glider: the nose is folded twice, as on the dart, then its tip is pushed inside as far as the point where the first corners met, and the wings are folded parallel to the keel at three eighths of the sheet’s height. The leading edge of the wing stays slanted, so the wing is triangular. In the course the delta sits between the dart and the glider so that the learner can compare three wing shapes on the same nose.',
  ),
  catalog: { category: 'action', tags: ['plane', 'flying', 'delta'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.paper-airplane-cg'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' })],
      say: bi('Положите лист горизонтально, сложите пополам вдоль и разверните.', 'Lay the sheet landscape, fold it in half lengthwise and unfold.'),
      check: bi('Вдоль середины листа проходит намеченный сгиб долиной.', 'A valley crease runs along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tr'), axis, P.mid('right'), 1), moving: P.corner('tr'), name: 'nose-top' }),
        valley({ line: O5(P.corner('br'), axis, P.mid('right'), 0), moving: P.corner('br'), name: 'nose-bottom' }),
      ],
      say: bi(
        'Загните оба правых угла на среднюю линию сгиба так, чтобы линии сгиба прошли через середину правого края.',
        'Fold both right corners onto the centre crease so that the fold lines pass through the middle of the right edge.',
      ),
      check: bi('Справа получился нос с прямым углом.', 'A right-angled nose has formed on the right.'),
    },
    {
      do: [
        valley({ line: O3(L.crease('nose-top'), axis, 1), moving: P.now(0.7071, 0.6364) }),
        valley({ line: O3(L.crease('nose-bottom'), axis, 0), moving: P.now(0.7071, 0.0707) }),
      ],
      say: bi(
        'Загните верхний наклонный край к средней линии сгиба так, чтобы он лёг вдоль неё, затем так же загните нижний наклонный край.',
        'Fold the upper slanted edge to the centre crease so that it lies along it, then fold the lower slanted edge the same way.',
      ),
      check: bi('Нос стал острее, наклонные края встретились на средней линии сгиба.', 'The nose is sharper, and the slanted edges meet on the centre crease.'),
    },
    {
      do: [mountain({ line: axis, moving: P.corner('tl'), layers: 'all' })],
      say: bi('Сложите самолёт пополам горой по средней линии сгиба, отведя верхнюю половину назад.', 'Mountain-fold the plane in half along the centre crease, taking the upper half backwards.'),
      check: bi('Самолёт лежит на боку сгибом киля вверх, а загнутые края оказались снаружи.', 'The plane lies on its side with the keel fold on top and the folded edges outside.'),
    },
    {
      do: [insideReverse({ line: NOSE, moving: P.mid('right') })],
      say: bi(
        'Сделайте нос тупым: вдавите его острие внутрь, между половинами, внутренней обратной складкой так, чтобы острие дошло до той точки средней линии сгиба, где под слоями сошлись правые углы листа. Найти её можно на ощупь или на просвет.',
        'Blunt the nose: push its tip inside, between the halves, with an inside reverse fold, so that the tip reaches the point of the centre crease where the right corners of the sheet met under the layers. You can find it by touch or by holding the plane against the light.',
      ),
      check: bi('Спереди появился короткий прямой край, а острие спрятано внутри.', 'A short straight edge has appeared at the front, and the tip is hidden inside.'),
      mistakes: [
        {
          do: [insideReverse({ line: L.now([0.95, 0], [0.95, 1]), moving: P.mid('right') })],
          why: bi(
            'Вдавлен только самый кончик, и нос остался почти острым. У такого дельталёта мало веса впереди, и он будет вилять. Вдавите острие глубже, до точки встречи углов.',
            'Only the very tip is pushed in, and the nose is still almost sharp. Such a delta has little weight at the front and will wobble. Push the tip further in, as far as the point where the corners met.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: O3(axis, quarterFront), moving: P.now(0.1, 0.05), layers: { top: 1 } }),
        mountain({ line: O3(axis, quarterBack), moving: P.now(0.1, 0.05), layers: 'all' }),
        // The two wing panels: the centres of their faces lie above the keel line y = 0.3536, those of the body below it.
        tag('wings', { region: [[-0.01, 0.36], [1.01, 0.36], [1.01, 0.6], [-0.01, 0.6]] }),
      ],
      say: bi(
        'Отогните переднее крыло вверх по линии, параллельной сгибу киля, на четверти расстояния от сгиба до нижнего края. Второе крыло отогните так же назад.',
        'Fold the front wing up along a line parallel to the keel fold, a quarter of the way from the fold to the bottom edge. Fold the second wing back in the same way.',
      ),
      check: bi('Крылья стали треугольными: они широкие у хвоста и сходят на нет у носа.', 'The wings have become triangles: wide at the tail and narrowing to nothing at the nose.'),
    },
  ],
  final: {
    shaping: [{ kind: 'spread', region: 'wings', angle: 80 }],
    view: { yaw: -30, pitch: 20 },
    action: { kind: 'fly', frames: [[{ kind: 'spread', region: 'wings', angle: 80 }]] },
  },
  expect: {
    // Hand check (sheet [0, 1] × [0, 0.7071], keel on y = 0.3536 after the half
    // fold): the outer edge of the folded nose has slope tan 22.5° ≈ 0.414 and
    // reaches the keel at the nose; the blunt nose edge stands at x ≈ 0.8232
    // from y ≈ 0.280 to the keel. The wing line y = 0.2652 (a quarter of the way
    // from the keel to the bottom edge) meets the outer edge at x ≈ 0.787, and
    // the wing folded over it reaches y = 0.5303, its reflected outer edge
    // crossing the keel line at x ≈ 0.573.
    flat: { silhouette: [[0.7866, 0.2652], [0, 0.2652], [0, 0.5303], [0.1464, 0.5303], [0.5732, 0.3536], [0.8232, 0.3536], [0.8232, 0.2803]], tol: 0.01 },
  },
};
