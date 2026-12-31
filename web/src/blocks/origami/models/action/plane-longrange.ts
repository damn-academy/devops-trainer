import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, tag, valley } from '../../../../engine/fold/ops';
import { O1, O3, O4, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A long-range plane with a heavy nose: the nose triangle is folded back onto
// the sheet, and the next pair of corner folds covers it, so the layers lock
// each other and the nose does not spring open in flight.
// A4 landscape ([0, √2] × [0, 1]); the nose is on the right.

const axis = L.crease('axis');
const topEdge = L.through(P.corner('tl'), P.mid('top'));
const bottomEdge = L.through(P.corner('bl'), P.mid('bottom'));
const upperEnd = P.intersect(L.crease('nose-top'), topEdge);
const lowerEnd = P.intersect(L.crease('nose-bottom'), bottomEdge);
const quarterFront = O4(P.frac('left', 1, 4), L.through(P.corner('bl'), P.mid('left')));
const quarterBack = O4(P.frac('left', 3, 4), L.through(P.corner('tl'), P.mid('left')));

export const planeLongrange: ModelDef = {
  id: 'origami.model.plane-longrange',
  title: bi('Дальний самолёт', 'Long-range plane'),
  blurb: bi(
    'Самолёт с тяжёлым носом, который не раскрывается в полёте: его можно бросать сильно, и он уходит далеко по пологой линии.',
    'A plane with a heavy nose that does not open in flight: you can throw it hard, and it travels far along a shallow path.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Дальний самолёт придуман для курса: его нос складывается замком из двух слоёв углов, как у многих бумажных самолётов на дальность, но последовательность сгибов своя.',
      'The long-range plane was designed for the course: its nose is locked by two layers of corners, as in many distance paper planes, but the folding sequence is our own.',
    ),
    sources: ['paper-plane-wiki', 'nasa-cg'],
  },
  designNote: bi(
    'Модель придумана для курса. Нос складывается в два слоя углов: острие первого носа отогнуто назад по линии, соединяющей концы первых сгибов, а вторая пара углов ложится поверх и прижимает его. Слоёв у носа получается шесть, поэтому центр тяжести лежит далеко впереди. Похожий замок есть у самолёта Эйдзи Накамуры, но там острие после второй пары углов отгибают вперёд поверх них; в нашей модели этого шага нет.',
    'The model was designed for the course. The nose is folded in two layers of corners: the tip of the first nose is folded back along the line joining the ends of the first folds, and the second pair of corners lies over it and holds it down. The nose ends up six layers thick, so the centre of gravity sits far forward. Eiji Nakamura’s plane has a similar lock, but there the tip is folded forward over the second pair of corners; our model has no such step.',
  ),
  catalog: { category: 'action', tags: ['plane', 'flying', 'distance'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.lock', 'origami.paper-airplane-cg'] },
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
      check: bi('Справа получился нос с прямым углом, а углы сошлись на средней линии сгиба.', 'A right-angled nose has formed on the right, and the corners meet on the centre crease.'),
    },
    {
      do: [valley({ line: O1(upperEnd, lowerEnd), moving: P.mid('right'), layers: 'all', name: 'nose' })],
      say: bi(
        'Отогните весь треугольник носа влево по линии, которая соединяет концы двух наклонных сгибов на верхнем и нижнем краях листа.',
        'Fold the whole nose triangle to the left along the line that joins the ends of the two slanted folds on the top and bottom edges of the sheet.',
      ),
      check: bi('Треугольник лежит на листе остриём назад, а спереди появился прямой край во всю высоту листа.', 'The triangle lies on the sheet with its point backwards, and a straight edge the full height of the sheet has appeared at the front.'),
    },
    {
      do: [
        valley({ line: O5(upperEnd, axis, P.corner('tr'), 1), moving: upperEnd, layers: 'all' }),
        valley({ line: O5(lowerEnd, axis, P.corner('br'), 0), moving: lowerEnd, layers: 'all' }),
      ],
      say: bi(
        'Загните новые правые углы на среднюю линию сгиба. Линии сгиба начинаются в середине переднего края, и углы ложатся поверх острия отогнутого треугольника, прижимая его.',
        'Fold the new right corners onto the centre crease. The fold lines start at the middle of the front edge, and the corners land over the point of the folded-back triangle, holding it down.',
      ),
      check: bi('Нос снова острый, а из-под загнутых углов выглядывает кончик треугольника.', 'The nose is pointed again, and the tip of the triangle peeks out from under the folded corners.'),
      mistakes: [
        {
          do: [valley({ line: O5(upperEnd, axis, P.mid('right'), 1), moving: upperEnd, layers: 'all' })],
          why: bi(
            'Линию провели от прежнего кончика носа, и угол не накрыл треугольник. Такой замок не держит, и нос раскроется в полёте. Разверните углы и начните линию в середине переднего края.',
            'The line was started from the old tip of the nose, and the corner does not cover the triangle. Such a lock does not hold, and the nose will open in flight. Unfold the corners and start the line at the middle of the front edge.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: axis, moving: P.corner('tl'), layers: 'all' })],
      say: bi('Сложите самолёт пополам горой по средней линии сгиба.', 'Mountain-fold the plane in half along the centre crease.'),
      check: bi('Самолёт лежит на боку сгибом киля вверх и носом вправо.', 'The plane lies on its side with the keel fold on top and the nose on the right.'),
    },
    {
      do: [
        valley({ line: O3(axis, quarterFront), moving: P.now(0.2121, 0.0707), layers: { top: 1 } }),
        mountain({ line: O3(axis, quarterBack), moving: P.now(0.2121, 0.0707), layers: 'all' }),
        // Every wing layer: the centres of the wing faces lie above y = 0.34, those of the body below it.
        tag('wings', { region: [[-0.01, 0.34], [1.01, 0.34], [1.01, 0.6], [-0.01, 0.6]] }),
      ],
      say: bi(
        'Отогните переднее крыло вверх по линии, параллельной сгибу киля, на четверти расстояния от сгиба до нижнего края. Второе крыло отогните так же назад.',
        'Fold the front wing up along a line parallel to the keel fold, a quarter of the way from the fold to the bottom edge. Fold the second wing back in the same way.',
      ),
      check: bi('Крылья широкие и одинаковые, а нос остаётся плотным и не раскрывается.', 'The wings are wide and match each other, and the nose stays tight and does not open.'),
    },
  ],
  final: {
    shaping: [{ kind: 'spread', region: 'wings', angle: 80 }],
    view: { yaw: -30, pitch: 20 },
    action: { kind: 'fly', frames: [[{ kind: 'spread', region: 'wings', angle: 80 }]] },
  },
  expect: {
    // Hand check: after the second corner folds the outline is the pentagon
    // (0,0)-(0.414,0)-(0.914,0.5)-(0.414,1)-(0,1); folded in half and with the
    // wing line y = 3/8, the slanted edge meets the wing line at x ≈ 0.789 and
    // its reflection crosses the keel line at x ≈ 0.664.
    flat: { silhouette: [[0.2929, 0.5303], [0.4697, 0.3536], [0.6464, 0.3536], [0.5581, 0.2652], [0, 0.2652], [0, 0.5303]], tol: 0.01 },
  },
};
