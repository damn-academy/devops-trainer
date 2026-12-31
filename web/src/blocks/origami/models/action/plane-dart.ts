import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley, tag } from '../../../../engine/fold/ops';
import { O1, O3, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The dart. A4 lies portrait ([0, 1/√2] × [0, 1]); the nose is the middle of
// the top edge, the centre line is the long axis.

export const planeDart: ModelDef = {
  id: 'origami.model.plane-dart',
  title: bi('Самолёт «стрела»', 'Dart paper plane'),
  blurb: bi(
    'Узкий острый самолёт из листа A4, который летит быстро и прямо, если бросить его резко и чуть вверх.',
    'A narrow, sharp plane from an A4 sheet that flies fast and straight when you throw it hard and slightly upwards.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Бумажные самолёты складывают больше ста лет, и «стрелу» все справочники приводят как общеизвестную модель без автора.',
      'Paper planes have been folded for more than a century, and every reference gives the dart as a common model without an author.',
    ),
    sources: ['paper-plane-wiki'],
  },
  catalog: { category: 'action', tags: ['plane', 'flying', 'classic'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.paper-airplane-cg'] },
  paper: { shape: 'a4', sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'axis' })],
      say: bi(
        'Положите лист вертикально. Сложите его пополам вдоль, совместив левый край с правым, хорошо прогладьте сгиб и разверните лист обратно.',
        'Lay the sheet portrait. Fold it in half lengthwise, bringing the left edge over to the right edge, crease it well and unfold the sheet again.',
      ),
      check: bi('Посередине листа вдоль длинной стороны проходит прямой сгиб долиной.', 'A straight valley crease runs along the middle of the sheet, parallel to the long edges.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tl'), L.crease('axis'), P.mid('top'), 0), moving: P.corner('tl'), name: 'nose-top' }),
        valley({ line: O5(P.corner('tr'), L.crease('axis'), P.mid('top'), 1), moving: P.corner('tr'), name: 'nose-bottom' }),
      ],
      say: bi(
        'Нос самолёта будет сверху, в середине короткой стороны. Загните левый верхний угол к центру так, чтобы он лёг на среднюю линию сгиба, а линия сгиба прошла через середину верхнего края. Затем так же загните правый верхний угол.',
        'The nose of the plane will be at the top, at the middle of the short edge. Fold the top left corner in so that it lands on the centre crease while the fold line passes through the middle of the top edge. Then fold the top right corner in the same way.',
      ),
      check: bi(
        'Верхний конец листа стал прямым углом, и оба загнутых угла сходятся на средней линии сгиба.',
        'The top end of the sheet has become a right-angled point, and both folded corners meet on the centre crease.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 3, 4), P.mid('top')), moving: P.corner('tl') })],
          why: bi(
            'Угол загнули на глаз, и он не дошёл до средней линии сгиба. Нос получится кривым, и самолёт будет заваливаться набок. Разверните угол и положите его на саму линию сгиба.',
            'The corner was folded by eye and stops short of the centre crease. The nose comes out crooked and the plane will roll to one side. Unfold the corner and put it on the crease itself.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: O3(L.crease('nose-top'), L.crease('axis'), 0), moving: P.now(0.0707, 0.7071), name: 'edge-top' }),
        valley({ line: O3(L.crease('nose-bottom'), L.crease('axis'), 1), moving: P.now(0.6364, 0.7071), name: 'edge-bottom' }),
      ],
      say: bi(
        'Теперь у листа сверху два наклонных края. Загните левый наклонный край к средней линии сгиба так, чтобы он лёг вдоль неё, и прогладьте. Повторите то же с правым наклонным краем.',
        'The sheet now has two slanted edges at the top. Fold the left slanted edge to the centre crease so that it lies along it, and crease. Repeat with the right slanted edge.',
      ),
      check: bi(
        'Нос стал ещё острее, а оба наклонных края лежат на средней линии сгиба и не заходят друг на друга.',
        'The nose is sharper still, and both slanted edges lie on the centre crease without overlapping each other.',
      ),
    },
    {
      do: [mountain({ line: L.crease('axis'), moving: P.corner('bl'), layers: 'all' })],
      say: bi(
        'Сложите самолёт пополам горой по средней линии сгиба, так чтобы загнутые слои оказались снаружи.',
        'Mountain-fold the plane in half along the centre crease so that the folded layers end up outside.',
      ),
      check: bi('Самолёт лежит на боку узким треугольником, нос смотрит вверх.', 'The plane lies on its side as a narrow triangle with the nose pointing up.'),
    },
    {
      do: [
        valley({ line: O3(L.crease('edge-bottom'), L.crease('axis'), 1), moving: P.now(0.4738, 0.6718), layers: { top: 4 } }),
        mountain({ line: O3(L.crease('edge-top'), L.crease('axis'), 1), moving: P.now(0.4738, 0.6718), layers: 'all' }),
      tag('model', { region: [[0.3436, -0.0692], [0.5625, -0.0692], [0.5625, 1.01], [0.3436, 1.01]] })],
      say: bi(
        'Загните верхнее крыло: опустите его наклонный внешний край на нижний край киля, то есть на сгиб самолёта, так чтобы линия сгиба начиналась у самого носа. Затем загните так же второе крыло назад, на другую сторону.',
        'Fold the front wing: bring its slanted outer edge down onto the bottom edge of the keel, that is onto the plane’s fold, so that the fold line starts at the very nose. Then fold the second wing the same way, backwards onto the other side.',
      ),
      check: bi(
        'Оба крыла лежат одно на другом, их внешние края совпадают со сгибом киля, а сам киль торчит из-под крыльев узким треугольником.',
        'Both wings lie one on the other, their outer edges along the fold of the keel, and the keel itself sticks out below the wings as a narrow triangle.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(P.mid('top'), P.now(0.6718, 0)), moving: P.now(0.5657, 0.3536), layers: { top: 1 } })],
          why: bi(
            'Крыло загнули слишком узко, и киль получился почти во всю высоту самолёта. Такой самолёт мало опирается на воздух и падает носом вниз. Разверните крыло и опустите его край до самого сгиба.',
            'The wing was folded too narrow, so the keel takes up almost the whole height of the plane. Such a plane has little to lean on in the air and dives nose first. Unfold the wing and bring its edge all the way to the fold.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'open', region: 'model', angle: 45 }],
    view: { yaw: -30, pitch: 15 },
    action: { kind: 'fly', frames: [[{ kind: 'open', region: 'model', angle: 10 }], [{ kind: 'open', region: 'model', angle: 45 }]] },
  },
  expect: {
    // Hand check: the wing line runs from the nose at 11.25° to the keel, so it
    // meets the tail edge at y = 0.5 − √2·tan 11.25° ≈ 0.2187; the folded wing
    // reflects the tail corner (0, 0) to (−0.084, 0.421).
    flat: { silhouette: [[0.3536, 0], [0.3536, 1], [0.5525, 0], [0.4096, -0.0592], [0.3851, 0]], tol: 0.01 },
  },
};
