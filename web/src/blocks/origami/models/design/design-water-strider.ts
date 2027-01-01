// The water strider: four long legs from the corners and a short head from
// the centre. The smallest tree-method base with an inner flap: the centre
// tip forces four triangles, each folded as a rabbit ear.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold, mountain, turnOver, valley } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign } from './kit';
import { striderPattern } from './patterns';

export const STRIDER_CODE = 'VVMMVMMVVVMVMMMVMVVMMVMVMVMMMVMV';

export const designWaterStrider: ModelDef = {
  id: 'origami.model.design-water-strider',
  title: bi('Водомерка', 'Water strider'),
  blurb: bi(
    'У водомерки четыре длинные лапы выходят из углов листа, а короткая голова выходит из его середины. Это самая простая база метода дерева с внутренним клапаном.',
    'Four long legs come from the corners and a short head from the middle of the sheet. This is the simplest tree-method base with an inner flap.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом дерева.', 'Designed in the damn.academy course by the tree method.'),
    sources: ['lang-ods'],
  },
  designNote: bi(
    'Дерево водомерки представляет собой звезду из пяти рёбер: это четыре лапы длиной в половину стороны листа и голова длиной √½ − ½ ≈ 0,207. Кончики лап стоят в углах листа, а кончик головы стоит в центре. Расстояние от угла до центра равно сумме длин лапы и головы, поэтому все стороны четырёх треугольников активны и каждый треугольник складывается «заячьим ухом».',
    'The water strider’s tree is a star of five edges: four legs half a side long and a head √½ − ½ ≈ 0.207 long. The leg tips stand in the corners and the head tip in the centre. The distance from a corner to the centre equals the leg plus the head, so every side of the four triangles is active and each triangle folds as a rabbit ear.',
  ),
  catalog: {
    category: 'design',
    tags: ['insect', 'water-strider', 'tree-method', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.circle-packing', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 25,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') })],
      say: bi(
        'Положите квадрат белой стороной вверх, сложите пополам по диагонали из левого нижнего угла в правый верхний и разверните.',
        'Lay the square white side up, fold it in half along the diagonal from the bottom-left corner to the top-right one and unfold.',
      ),
      check: bi('Линия сгиба идёт точно из угла в угол.', 'The crease runs exactly from corner to corner.'),
    },
    {
      do: [foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      say: bi('Так же сложите и разверните вторую диагональ.', 'Fold and unfold the other diagonal the same way.'),
      check: bi('Диагонали пересекаются в центре листа, и в этой точке окажется кончик головы.', 'The diagonals cross in the centre of the sheet, where the tip of the head will be.'),
    },
    {
      do: [collapseDesign(assigned(striderPattern(), STRIDER_CODE))],
      say: bi(
        'В каждом из четырёх треугольников наметьте биссектрисы углов до их общей точки и перпендикуляры из неё к сторонам. Затем сложите базовую форму по намеченным сгибам: каждый треугольник складывается «заячьим ухом», четыре длинных клапана ложатся вдоль оси, а короткий клапан из центра оказывается между ними.',
        'In each of the four triangles crease the angle bisectors up to their common point and the perpendiculars from it to the sides. Then collapse the base along the creases: each triangle gathers as a rabbit ear, the four long flaps lie along the axis, and the short flap from the centre ends up between them.',
      ),
      check: bi('Четыре клапана получились одной длины, а пятый клапан в два с половиной раза короче их.', 'Four flaps have the same length, and the fifth is two and a half times shorter.'),
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi(
        'Переверните базу сверху вниз, чтобы прямой край, на котором лежат все клапаны, оказался наверху. Этот край станет спиной водомерки, а клапаны теперь свисают под ним.',
        'Turn the base over top to bottom, so that the straight edge all the flaps lie on is at the top. This edge becomes the back of the water strider, and the flaps now hang below it.',
      ),
      check: bi('Наверху лежит прямой край, а все кончики собраны справа.', 'The straight edge lies at the top, and all the tips are gathered on the right.'),
    },
    {
      do: [
        valley({ line: L.now([0.5, -1], [0.5, 1]), moving: P.corner('bl'), layers: 'flap' }),
        valley({ line: L.now([0.5, -1], [0.5, 1]), moving: P.corner('tl'), layers: 'flap' }),
      ],
      say: bi(
        'Отведите влево, как страницу книги, длинный клапан из левого нижнего угла листа, а затем так же второй длинный клапан из левого верхнего угла. Остальные клапаны при этом разойдутся и пропустят его, а намеченные сгибы останутся на местах. Сгиб, по которому вы отводите клапан, проходит там, где сходятся все клапаны.',
        'Swing the long flap from the bottom-left corner of the sheet to the left like a page of a book, then the second long flap from the top-left corner the same way. The other flaps move apart to let it through, and the existing creases stay where they are. The flap swings on a fold where all the flaps meet.',
      ),
      check: bi('Две длинные лапы смотрят влево, две вправо, а короткий клапан головы остался справа.', 'Two long legs point left and two point right, and the short head flap stays on the right.'),
    },
    {
      do: [
        valley({ line: L.now([0.47, 0.2071], [0.37, 0.1657]), moving: P.corner('bl'), layers: 'flap' }),
        mountain({ line: L.now([0.44, 0.2071], [0.34, 0.1803]), moving: P.corner('tl'), layers: 'flap' }),
      ],
      say: bi(
        'Согните вниз кончик верхней левой лапы по косой линии, которая начинается у спины на трети длины лапы и идёт вниз влево. Кончик второй левой лапы согните так же, но ближе к концу, чтобы колени двух лап оказались в разных местах.',
        'Fold the tip of the upper left leg down with a slanting fold that starts on the back a third of the way along the leg and runs down to the left. Fold the tip of the other left leg the same way, but nearer its end, so that the knees of the two legs come at different places.',
      ),
      check: bi('Обе левые лапы согнуты в коленях и смотрят вниз влево.', 'Both left legs bend at the knee and point down to the left.'),
    },
    {
      do: [
        valley({ line: L.now([0.53, 0.2071], [0.63, 0.1657]), moving: P.corner('br'), layers: 'flap' }),
        mountain({ line: L.now([0.56, 0.2071], [0.66, 0.1803]), moving: P.corner('tr'), layers: 'flap' }),
      ],
      say: bi('Так же согните вниз обе правые лапы, зеркально левым.', 'Fold both right legs down in the same way, mirroring the left ones.'),
      check: bi('Все четыре лапы расходятся от тела вниз и в стороны.', 'All four legs spread from the body down and outwards.'),
    },
    {
      do: [
        valley({ line: L.now([0.7842, -0.0472], [0.8766, -0.0855]), moving: P.corner('br'), layers: 'flap' }),
        mountain({ line: L.now([0.8631, 0.032], [0.9597, 0.0061]), moving: P.corner('tr'), layers: 'flap' }),
        valley({ line: L.now([0.2158, -0.0472], [0.1234, -0.0855]), moving: P.corner('bl'), layers: 'flap' }),
        mountain({ line: L.now([0.1369, 0.032], [0.0403, 0.0061]), moving: P.corner('tl'), layers: 'flap' }),
      ],
      say: bi(
        'Отогните кончик каждой лапы наружу так, чтобы он лёг горизонтально: на эти ступни водомерка опирается о воду. Кончики передних лап отогните назад, за модель, а кончики задних лап отогните вперёд, поверх модели.',
        'Fold the end of each leg outwards so that it lies horizontally: these are the feet the water strider rests on the water with. Fold the ends of the front legs behind the model and the ends of the hind legs over the top.',
      ),
      check: bi('Водомерка стоит на четырёх длинных согнутых лапах, их ступни лежат горизонтально, а спина прямая.', 'The water strider stands on four long bent legs, their feet lie horizontally, and its back is straight.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0.3323,0.0695], [0.5,0], [0.6677,0.0695], [0.7847,-0.0474], [0.8397,-0.0702], [0.8946,-0.0475], [0.8302,-0.0474], [0.7766,0.082], [0.8633,0.0319], [0.9178,0.0173], [0.9531,0.0319], [0.9066,0.0319], [0.8271,0.1355], [0.676,0.176], [0.7071,0.2071], [0.56,0.2071], [0.44,0.2071], [0.1729,0.1355], [0.0934,0.0319], [0.0469,0.0319], [0.0822,0.0173], [0.1367,0.0319], [0.2234,0.082], [0.1698,-0.0474], [0.1054,-0.0475], [0.1603,-0.0702], [0.2153,-0.0474]], tol: 0.01 } },
};
