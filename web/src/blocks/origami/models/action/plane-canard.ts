import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley, tag } from '../../../../engine/fold/ops';
import { O1, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A canard («утка»): a small foreplane at the nose and the main wing at the
// tail, both folded from the same half of the sheet along two separate lines,
// with the full-depth keel between them. A4 landscape ([0, √2] × [0, 1]); the
// nose is on the right. After the plane is folded in half the keel fold is the
// line y = 1/2 and the free edges lie along y = 0.

const axis = L.crease('axis');
// Main wing: from the tail end of the keel to the bottom edge three eighths
// of the way along it. The back wing mirrors the line through the top edge.
const mainFront = L.through(P.mid('left'), P.frac('bottom', 3, 8));
const mainBack = L.through(P.mid('left'), P.frac('top', 3, 8));
// Foreplane: from the middle of the bottom edge to the nose tip.
const foreFront = L.through(P.mid('bottom'), P.mid('right'));
const foreBack = L.through(P.mid('top'), P.mid('right'));

export const planeCanard: ModelDef = {
  id: 'origami.model.plane-canard',
  title: bi('Самолёт «утка»', 'Canard plane'),
  blurb: bi(
    'Самолёт с маленьким передним крылом у носа и большим крылом у хвоста; он летит плавно и сам выравнивается после броска.',
    'A plane with a small foreplane at the nose and a large wing at the tail; it flies smoothly and levels itself out after the throw.',
  ),
  origin: {
    kind: 'course',
    note: bi('Самолёт схемы «утка» придуман для курса: переднее и основное крыло складываются из одной половины листа без разрезов.', 'The canard plane was designed for the course: the foreplane and the main wing are folded from one half of the sheet without cuts.'),
    sources: ['paper-plane-wiki', 'nasa-cg', 'nasa-cp'],
  },
  designNote: bi(
    'Модель придумана для курса, чтобы показать схему «утка», в которой горизонтальное оперение стоит впереди крыла. Обе пары поверхностей складываются из одной половины листа по двум линиям, которые не пересекаются, поэтому разрезы не нужны. Переднее крыло в два с половиной раза меньше основного и оказывается впереди центра тяжести, а основное крыло лежит позади него; когда нос поднимается, переднее крыло нагружается раньше и возвращает его вниз. Известные «утки» складываются иначе: у одних переднее крыло вырезают ножницами, а Super Canard Джона Коллинза начинается с базовой формы «двойной треугольник».',
    'The model was designed for the course to show the canard layout, in which the horizontal surface sits ahead of the wing. Both pairs of surfaces are folded from the same half of the sheet along two lines that do not cross, so no cuts are needed. The foreplane is two and a half times smaller than the main wing and sits ahead of the centre of gravity, while the main wing lies behind it; when the nose rises, the foreplane takes the load first and brings it back down. Known canards are folded differently: some have the foreplane cut out with scissors, and John Collins’s Super Canard starts from a waterbomb base.',
  ),
  catalog: { category: 'action', tags: ['plane', 'flying', 'canard'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.paper-airplane-cg'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' }),
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'mid' }),
      ],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам вдоль и разверните, затем сложите пополам поперёк и тоже разверните. Поперечный сгиб понадобится потом как метка.',
        'Lay the sheet landscape. Fold it in half lengthwise and unfold, then fold it in half crosswise and unfold that too. The crosswise crease will serve as a mark later.',
      ),
      check: bi('На листе видны два намеченных сгиба, которые пересекаются крестом.', 'The sheet shows two creases that cross each other.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tr'), axis, P.mid('right'), 1), moving: P.corner('tr'), name: 'nose-top' }),
        valley({ line: O5(P.corner('br'), axis, P.mid('right'), 0), moving: P.corner('br'), name: 'nose-bottom' }),
      ],
      say: bi(
        'Загните оба правых угла на продольный сгиб так, чтобы линии сгиба прошли через середину правого края.',
        'Fold both right corners onto the lengthwise crease so that the fold lines pass through the middle of the right edge.',
      ),
      check: bi('Справа получился нос с прямым углом.', 'A right-angled nose has formed on the right.'),
    },
    {
      do: [mountain({ line: axis, moving: P.corner('tl'), layers: 'all' })],
      say: bi('Сложите самолёт пополам горой по продольному сгибу, так чтобы загнутые углы оказались снаружи.', 'Mountain-fold the plane in half along the lengthwise crease so that the folded corners end up outside.'),
      check: bi('Самолёт лежит на боку сгибом киля вверх и носом вправо.', 'The plane lies on its side with the keel fold on top and the nose on the right.'),
    },
    {
      do: [
        valley({ line: foreFront, moving: P.now(0.601, 0.0354), name: 'fore' }),
        mountain({ line: foreBack, moving: P.now(0.601, 0.0354), layers: 'all' }),
      ],
      say: bi(
        'Сделайте переднее крыло. Отогните вверх полоску у носа по линии, которая идёт от поперечной метки на нижнем краю к кончику носа. Затем так же отогните назад полоску с другой стороны.',
        'Make the foreplane. Fold up the strip at the nose along the line that runs from the crosswise mark on the bottom edge to the tip of the nose. Then fold the strip on the other side back in the same way.',
      ),
      check: bi('У носа с обеих сторон лежат узкие треугольные полоски, а нижний край перед ними стал короче.', 'Narrow triangular strips lie on both sides at the nose, and the bottom edge in front of them has become shorter.'),
      mistakes: [
        {
          do: [valley({ line: L.through(P.frac('bottom', 1, 4), P.mid('right')), moving: P.now(0.601, 0.0354) })],
          why: bi(
            'Линию начали слишком близко к хвосту, и переднее крыло вышло почти таким же большим, как основное. Такой самолёт не выравнивает нос после броска. Разверните полоску и начните линию от поперечной метки.',
            'The line was started too close to the tail, and the foreplane is almost as large as the main wing. Such a plane does not level its nose after the throw. Unfold the strip and start the line at the crosswise mark.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: mainFront, moving: P.now(0.0707, 0.0354), layers: { top: 1 } }),
        mountain({ line: mainBack, moving: P.now(0.0707, 0.0354), layers: 'all' }),
      // The two body panels (both layers) under the small squares round their centres; spreading them opens the wings and the foreplanes.
        tag('body-rear', { region: [[0.3, 0.19], [0.35, 0.19], [0.35, 0.23], [0.3, 0.23]] }),
        tag('body-front', { region: [[0.65, 0.215], [0.69, 0.215], [0.69, 0.25], [0.65, 0.25]] }),
      ],
      say: bi(
        'Сделайте основное крыло. Отогните вверх хвостовой угол по линии от конца сгиба киля у хвоста к точке нижнего края на трёх восьмых его длины, отмеренной от хвоста. Второе крыло отогните так же назад.',
        'Make the main wing. Fold the tail corner up along the line from the tail end of the keel fold to the point on the bottom edge three eighths of its length from the tail. Fold the second wing back in the same way.',
      ),
      check: bi('Между передним и основным крылом остаётся участок киля во всю глубину, а основное крыло заметно больше переднего.', 'A full-depth stretch of keel remains between the foreplane and the main wing, and the main wing is noticeably larger than the foreplane.'),
    },
  ],
  final: {
    shaping: [{ kind: 'spread', region: 'body-rear', angle: 80 }, { kind: 'spread', region: 'body-front', angle: 80 }],
    view: { yaw: -35, pitch: 20 },
    action: { kind: 'fly', frames: [[{ kind: 'spread', region: 'body-rear', angle: 80 }, { kind: 'spread', region: 'body-front', angle: 80 }]] },
  },
  expect: {
    // Hand check: folded in half, the plane is (0,0)-(0.914,0)-(1.414,0.5)-(0,0.5).
    // The foreplane line runs from (0.707, 0) to the nose tip and folds the
    // sliver below it onto the keel. The main-wing line runs from (0, 0.5) to
    // (0.530, 0); the tail corner (0, 0) reflects to (0.499, 0.529), just above
    // the keel line, and the bottom edge between 0.530 and 0.707 stays free.
    flat: { silhouette: [[0, 0.3536], [0.3529, 0.3744], [0.3542, 0.3536], [1, 0.3536], [0.5000, 0], [0.3750, 0]], tol: 0.01 },
  },
};
