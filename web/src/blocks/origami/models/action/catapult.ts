import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Catapult. A4 landscape ([0, √2] × [0, 1]). The sheet becomes a stiff
// four-layer lever: the left quarter folded over thickens the striking end,
// the right eighth folded over makes a lip that is raised into a cup, the long
// edges go to the middle and the strip is folded in half lengthwise.

export const catapult: ModelDef = {
  id: 'origami.model.catapult',
  title: bi('Катапульта', 'Catapult'),
  blurb: bi(
    'Жёсткий бумажный рычаг с чашечкой на конце: положите его на карандаш, насыпьте в чашечку бумажный шарик и ударьте по другому концу.',
    'A stiff paper lever with a cup at its end: lay it across a pencil, put a paper ball in the cup and strike the other end.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Катапульта из одного листа должна быть жёстким рычагом. Длинные края, загнутые к середине, и сгиб пополам вдоль дают полосу в четыре слоя с углом-ребром по всей длине, поэтому она не прогибается от удара. Левая четверть, сложенная внахлёст, утяжеляет ударный конец, а правая восьмая часть, отогнутая вверх, становится бортиком чашечки, который удерживает шарик до броска. Опорой служит карандаш, положенный поперёк стола: чем ближе он к ударному концу, тем быстрее поднимается чашечка и тем дальше летит шарик. В базе Гилада Аарони (giladorigami.com) и в поиске мы нашли катапульту Роберта Лэнга (опус 461) и самодельные катапульты с палочками и резинками; наша полоса-рычаг на карандаше с ними не совпадает.',
    'A one-sheet catapult has to be a stiff lever. The long edges folded to the middle and the lengthwise fold in half give a four-layer strip with a ridge along its whole length, so it does not bend under a blow. The left quarter folded over weights the striking end, and the right eighth turned up becomes the rim of the cup that holds the ball until the throw. A pencil laid across the table is the pivot: the closer it is to the striking end, the faster the cup rises and the farther the ball flies. In the Gilad Aharoni database (giladorigami.com) and in the search we found Robert J. Lang’s catapult (opus 461) and home-made catapults with sticks and rubber bands; our lever strip on a pencil does not match them.',
  ),
  catalog: { category: 'action', tags: ['catapult', 'launcher', 'toy', 'physics'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer'] },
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
        'Положите лист горизонтально. Сложите его пополам вдоль и разверните. Затем загните нижний край к средней складке и разверните, и так же наметьте складку для верхнего края.',
        'Lay the sheet landscape. Fold it in half lengthwise and unfold. Then fold the bottom edge to the centre crease and unfold, and crease the same way for the top edge.',
      ),
      check: bi('Лист разделён тремя продольными складками на четыре равные полосы.', 'Three lengthwise creases divide the sheet into four equal bands.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'half' }),
        valley({ line: O3(L.edge('left'), L.crease('half')), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi(
        'Сложите лист пополам поперёк, правый край к левому, прищипните середину и разверните. Затем загните левый край к этой поперечной метке, так что левая четверть листа ляжет поверх.',
        'Fold the sheet in half crosswise, right edge to left edge, pinch the middle and unfold. Then fold the left edge to this crosswise mark, so that the left quarter of the sheet lies on top.',
      ),
      check: bi('Слева лист стал двойным, а его левый край — прямой сгиб.', 'The sheet is double on the left, and its left edge is now a straight fold.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('right'), L.crease('half')), moving: P.corner('br'), name: 'q3' }),
        valley({ line: O3(L.edge('right'), L.crease('q3')), moving: P.corner('br'), layers: 'all', name: 'lip' }),
      ],
      say: bi(
        'Загните правый край к поперечной метке середины, прогладьте и разверните. Затем загните правый край к этой новой складке, так что поверх ляжет узкая полоска в восьмую часть длины листа: это будущий бортик чашечки.',
        'Fold the right edge to the crosswise middle mark, crease and unfold. Then fold the right edge to this new crease, so that a narrow strip an eighth of the sheet’s length lies on top: this will be the rim of the cup.',
      ),
      check: bi('Справа лежит узкая двойная полоска, а длина фигуры теперь равна пяти восьмым длины листа.', 'A narrow double strip lies on the right, and the shape is now five eighths of the sheet’s length.'),
      mistakes: [
        {
          do: [
            foldUnfold({ line: O3(L.edge('right'), L.crease('half')), moving: P.corner('br'), name: 'q3' }),
            valley({ line: L.crease('q3'), moving: P.corner('br'), layers: 'all' }),
          ],
          why: bi(
            'Правый край загнули сразу по четвертной складке, и полоска вышла вдвое шире. Рычаг стал слишком коротким, и чашечка окажется над самой опорой: разверните сгиб и загните край только до складки.',
            'The right edge was folded straight along the quarter crease, so the strip came out twice as wide. The lever is now too short, and the cup will end up right over the pivot: unfold and fold the edge only up to the crease.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: L.crease('qb'), moving: P.now(0.6364, 0.0707), layers: 'all' }),
        valley({ line: L.crease('qt'), moving: P.now(0.6364, 0.6364), layers: 'all' }),
      ],
      say: bi(
        'Загните нижнюю полосу вверх по нижней продольной складке, а верхнюю вниз по верхней, так чтобы оба длинных края встретились на средней складке.',
        'Fold the bottom band up along the lower lengthwise crease and the top band down along the upper one, so that both long edges meet on the centre crease.',
      ),
      check: bi('Получилась длинная полоса вдвое уже фигуры, и оба края сходятся посередине.', 'You have a long strip half as wide as the shape, with both edges meeting in the middle.'),
    },
    {
      do: [mountain({ line: L.crease('mid'), moving: P.now(0.6364, 0.495), layers: 'all' })],
      say: bi(
        'Сложите полосу пополам вдоль горой, отведя верхнюю половину назад, и сильно прогладьте сгиб по всей длине. Поднимите узкую полоску справа под прямым углом: это бортик чашечки. Положите карандаш поперёк стола, а рычаг — поперёк карандаша, примерно на трети длины от левого, ударного конца. Положите в чашечку бумажный шарик и резко ударьте ладонью по левому концу.',
        'Mountain-fold the strip in half lengthwise, taking the top half backwards, and crease hard along its whole length. Raise the narrow strip on the right at a right angle: this is the rim of the cup. Lay a pencil across the table and the lever across the pencil, about a third of its length from the left, striking end. Put a paper ball into the cup and strike the left end sharply with your palm.',
      ),
      check: bi(
        'Рычаг стал жёстким брусочком, который не гнётся в руке, а справа стоит бортик чашечки.',
        'The lever has become a stiff bar that does not bend in your hand, with the rim of the cup standing up on the right.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.crease('mid'), moving: P.now(0.6364, 0.495), layers: 'all' })],
          why: bi(
            'Полосу сложили долиной, и загнутые края оказались снаружи. Они расходятся от удара, рычаг гнётся, и шарик падает рядом: разверните и сложите полосу в другую сторону.',
            'The strip was valley-folded, so the folded edges ended up outside. They spread apart under the blow, the lever bends, and the ball drops nearby: unfold and fold the strip the other way.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'bend', region: 'cup', angle: 90 }],
    view: { yaw: -35, pitch: 20 },
    action: { kind: 'jump', frames: 20 },
  },
  expect: {
    // Hand check: the left quarter (√2/4) and the right eighth (√2/8) are folded
    // over, so the length is 5√2/8 = 0.8839; the bands to the middle halve the
    // height to 0.5 and the fold in half to 0.25.
    flat: { silhouette: [[0.8750, 0.1768], [0.2500, 0.1768], [0.2500, 0.3536], [0.8750, 0.3536]], tol: 0.01 },
  },
};
