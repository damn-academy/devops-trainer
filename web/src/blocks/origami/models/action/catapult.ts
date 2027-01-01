import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Catapult. A4 landscape (rect √2: [0, 1] × [0, 1/√2]). The sheet becomes a stiff
// four-layer lever: the left quarter folded over thickens the striking end,
// the right eighth folded over makes a lip that is raised into a cup, the long
// edges go to the middle and the strip is folded in half lengthwise.

// The paper ball: a square of side 0.1 lying to the right of the sheet at step 0 (view frame).
const X0 = 1.3;
const Y0 = 0.3;
const E = 0.1;

export const catapult: ModelDef = {
  id: 'origami.model.catapult',
  title: bi('Катапульта', 'Catapult'),
  blurb: bi(
    'Жёсткий бумажный рычаг с чашечкой на конце: положите его на карандаш, насыпьте в чашечку бумажный шарик и ударьте по другому концу.',
    'A stiff paper lever with a cup at its end: lay it across a pencil, put a paper ball in the cup and strike the other end.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Катапульту придумали для курса: это жёсткий рычаг из одного листа A4, который кладут на карандаш и бьют по свободному концу.',
      'The catapult was designed for the course: it is a stiff lever from one A4 sheet that is laid across a pencil and struck at its free end.',
    ),
    sources: [],
  },
  designNote: bi(
    'Катапульта из одного листа должна быть жёстким рычагом. Длинные края, загнутые к середине, и сгиб пополам вдоль дают полосу в четыре слоя с углом-ребром по всей длине, поэтому она не прогибается от удара. Левая четверть, сложенная внахлёст, утяжеляет ударный конец, а правая восьмая часть, отогнутая вверх, становится бортиком чашечки, который удерживает шарик до броска. Опорой служит карандаш, положенный поперёк стола: чем ближе он к ударному концу, тем быстрее поднимается чашечка и тем дальше летит шарик. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней есть катапульта Роберта Лэнга (опус 461) и самодельные катапульты с палочками и резинками, а наша полоса-рычаг на карандаше с ними не совпадает.',
    'A one-sheet catapult has to be a stiff lever. The long edges folded to the middle and the lengthwise fold in half give a four-layer strip with a ridge along its whole length, so it does not bend under a blow. The left quarter folded over weights the striking end, and the right eighth turned up becomes the rim of the cup that holds the ball until the throw. A pencil laid across the table is the pivot: the closer it is to the striking end, the faster the cup rises and the farther the ball flies. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists Robert J. Lang’s catapult (opus 461) and home-made catapults with sticks and rubber bands, and our lever strip on a pencil does not match them.',
  ),
  catalog: { category: 'action', tags: ['catapult', 'launcher', 'toy', 'physics'], occasions: ['children', 'party'], sheets: 2, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.kraft', back: 'paper.kraft', kinds: ['printer', 'kraft'],
    sheets: [{ shape: 'rect', ratio: Math.SQRT2 }, { shape: 'custom', polygon: [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], front: 'paper.red', back: 'paper.red', at: [1.3, 0.3] }],
  },
  difficulty: 2,
  minutes: 7,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'mid' }),
        foldUnfold({ line: O3(L.edge('bottom'), L.crease('mid')), moving: P.corner('bl'), name: 'qb' }),
        foldUnfold({ line: O3(L.edge('top'), L.crease('mid')), moving: P.corner('tl'), name: 'qt' }),
      ],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам вдоль и разверните. Затем загните нижний край к средней линии сгиба и разверните, а потом так же наметьте сгиб для верхнего края.',
        'Lay the sheet landscape. Fold it in half lengthwise and unfold. Then fold the bottom edge to the centre crease and unfold, and crease the same way for the top edge.',
      ),
      check: bi('Лист разделён тремя продольными сгибами на четыре равные полосы.', 'Three lengthwise creases divide the sheet into four equal bands.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'half' }),
        valley({ line: O3(L.edge('left'), L.crease('half')), moving: P.corner('bl'), layers: 'stack' }),
      ],
      say: bi(
        'Сложите лист пополам поперёк, правый край к левому, прищипните середину и разверните. Затем загните левый край к этой поперечной метке, так что левая четверть листа ляжет поверх.',
        'Fold the sheet in half crosswise, right edge to left edge, pinch the middle and unfold. Then fold the left edge to this crosswise mark, so that the left quarter of the sheet lies on top.',
      ),
      check: bi('Слева лист стал двойным, и его левым краем теперь служит прямой сгиб.', 'The sheet is double on the left, and its left edge is now a straight fold.'),
    },
    {
      do: [
        valley({ line: O1(P.frac('bottom', 7, 8), P.frac('top', 7, 8)), moving: P.corner('br'), layers: 'stack', name: 'lip' }),
      ],
      say: bi(
        'Загните правый край влево так, чтобы поверх легла узкая полоска в восьмую часть длины листа. Эта полоска станет бортиком чашечки. Чтобы найти линию сгиба, мысленно разделите правую половину листа на четыре части: сгиб проходит по границе первой четверти от правого края.',
        'Fold the right edge to the left so that a narrow strip an eighth of the sheet’s length lies on top. This strip will be the rim of the cup. To find the fold line, divide the right half of the sheet into four parts in your mind: the fold runs along the first quarter from the right edge.',
      ),
      check: bi('Справа лежит узкая двойная полоска, а длина фигуры теперь равна пяти восьмым длины листа.', 'A narrow double strip lies on the right, and the shape is now five eighths of the sheet’s length.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.corner('br'), layers: 'stack' })],
          why: bi(
            'Правый край загнули на четверть длины листа, и полоска вышла вдвое шире. Рычаг стал слишком коротким, и чашечка окажется над самой опорой. Разверните сгиб и загните край вдвое меньше.',
            'The right edge was folded over a quarter of the sheet’s length, so the strip came out twice as wide. The lever is now too short, and the cup will end up right over the pivot. Unfold and fold the edge over half as much.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: L.crease('qb'), moving: P.now(0.6364, 0.0707), layers: 'stack' }),
        valley({ line: L.crease('qt'), moving: P.now(0.6364, 0.6364), layers: 'stack' }),
      ],
      say: bi(
        'Загните нижнюю полосу вверх по нижнему продольному сгибу, а верхнюю вниз по верхнему, так чтобы оба длинных края встретились на средней линии сгиба.',
        'Fold the bottom band up along the lower lengthwise crease and the top band down along the upper one, so that both long edges meet on the centre crease.',
      ),
      check: bi('Получилась длинная полоса вдвое уже фигуры, и оба края сходятся посередине.', 'You have a long strip half as wide as the shape, with both edges meeting in the middle.'),
    },
    {
      do: [mountain({ line: L.crease('mid'), moving: P.now(0.6364, 0.2), layers: 'stack' })],
      say: bi(
        'Сложите полосу пополам вдоль горой, отведя нижнюю половину назад, и сильно прогладьте сгиб по всей длине. Поднимите узкую полоску справа под прямым углом: она станет бортиком чашечки. Положите карандаш поперёк стола, а на него положите рычаг крест-накрест, так чтобы карандаш пришёлся примерно на треть длины рычага от левого, ударного конца. Положите в чашечку бумажный шарик и резко ударьте ладонью по левому концу.',
        'Mountain-fold the strip in half lengthwise, taking the bottom half backwards, and crease hard along its whole length. Raise the narrow strip on the right at a right angle: this is the rim of the cup. Lay a pencil across the table and the lever across the pencil, about a third of its length from the left, striking end. Put a paper ball into the cup and strike the left end sharply with your palm.',
      ),
      check: bi(
        'Рычаг стал жёстким брусочком, который не гнётся в руке, а справа стоит бортик чашечки.',
        'The lever has become a stiff bar that does not bend in your hand, with the rim of the cup standing up on the right.',
      ),
    },
    {
      do: [
        foldUnfold({ line: L.now([X0, Y0], [X0 + E, Y0 + E]), moving: P.now(X0 + 0.7 * E, Y0 + 0.2 * E), name: 'ball-d1' }),
        foldUnfold({ line: L.now([X0 + E, Y0], [X0, Y0 + E]), moving: P.now(X0 + 0.2 * E, Y0 + 0.2 * E), name: 'ball-d2' }),
        foldUnfold({ line: L.now([X0, Y0 + E / 2], [X0 + E, Y0 + E / 2]), moving: P.now(X0 + 0.5 * E, Y0 + 0.1 * E), name: 'ball-m1' }),
        foldUnfold({ line: L.now([X0 + E / 2, Y0], [X0 + E / 2, Y0 + E]), moving: P.now(X0 + 0.1 * E, Y0 + 0.5 * E), name: 'ball-m2' }),
      ],
      say: bi(
        'Для снаряда возьмите маленький квадратик бумаги со стороной в десятую часть длины листа. Сложите его по обеим диагоналям и пополам в обе стороны, каждый раз разворачивая, а потом сомните по этим сгибам в комочек.',
        'For the missile, take a small square of paper whose side is a tenth of the sheet’s length. Fold it along both diagonals and in half both ways, unfolding each time, then crumple it along these creases into a little ball.',
      ),
      check: bi('Получился маленький бумажный комочек, который помещается в чашечке рычага.', 'You have a small paper ball that fits in the cup of the lever.'),
    },
  ],
  final: {
    shaping: [
      // The paper ball: a small square crumpled along its creases into a knobbly lump.
      { kind: 'bend', line: L.now([X0, Y0], [X0 + E, Y0 + E]), angle: 120 },
      { kind: 'bend', line: L.now([X0 + E, Y0], [X0, Y0 + E]), angle: 120 },
      { kind: 'bend', line: L.now([X0, Y0 + E / 2], [X0 + E, Y0 + E / 2]), angle: -70 },
      { kind: 'bend', line: L.now([X0 + E / 2, Y0], [X0 + E / 2, Y0 + E]), angle: -70 },
      // The lever: the striking end lies on the table, the arm rises over the pencil, and the rim of the cup stands up.
      { kind: 'bend', line: L.now([0.45, 0], [0.45, 1]), angle: 40 },
      { kind: 'bend', line: L.now([0.8, 0], [0.8, 1]), angle: 100 },
      { kind: 'stand', sheet: 0, at: P.paper(0.35, 0.3) },
      // The moment of the shot: the ball has just left the cup and flies up above the rim.
      { kind: 'place', sheet: 1, move: { from: P.sheet(1, 0.05, 0.05), to: P.paper(0.74, 0.44), offset: [0, 0, 0.12] } },
    ],
    view: { yaw: -25, pitch: 65 },
    action: { kind: 'jump', frames: [[{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check (sheet 1 × 1/√2): the left quarter and the right eighth are
    // folded over, so the bar runs from x = 0.25 to x = 0.875; the bands to the
    // middle halve the height to 0.3536 and the fold in half, which takes the
    // bottom half back, leaves the strip between y = 0.3536 and y = 0.5303.
    // The ball square only takes creases, so it stays the square it was at step 0.
    flat: { silhouette: [[0.2500, 0.5303], [0.8750, 0.5303], [0.8750, 0.3536], [0.2500, 0.3536]], others: [[[1.3, 0.3], [1.4, 0.3], [1.4, 0.4], [1.3, 0.4]]], tol: 0.01 },
  },
};
