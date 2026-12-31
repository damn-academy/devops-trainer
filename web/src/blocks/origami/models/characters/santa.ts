import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Santa: the red-hat folklore gift-bringer. Recognised by the pointed red hat with a white pompom,
// the white fur band and the wide white beard. A folklore figure, no protected design.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const A = L.diag('a'); // bottom corner to top corner once the square stands on a corner
const B = L.diag('b'); // left corner to right corner
const a = (t: number) => P.on(A, t);
const b = (t: number) => P.on(B, t);

const turn = {
  do: [rotate({ deg: 45 })],
  say: bi(
    'Положите квадрат красной стороной вверх и поверните его углом к себе, чтобы получился ромб: один угол смотрит вверх, другой вниз.',
    'Lay the square red side up and turn it so that a corner points towards you: the sheet becomes a diamond with one corner up and one down.',
  ),
};
const pompom = {
  do: [valley({ line: O2(c('tr'), a(7 / 8)), moving: c('tr') })],
  say: bi(
    'Отогните верхний угол вниз совсем немного, на восьмую часть вертикальной диагонали. Маленький белый треугольник станет помпоном колпака.',
    'Fold the top corner down only a little, by one eighth of the vertical diagonal. The small white triangle becomes the pompom of the hat.',
  ),
  check: bi(
    'Наверху ромба лежит маленький белый треугольник остриём вниз, остальной ромб красный.',
    'A small white triangle lies at the top of the diamond, point down, and the rest of the diamond is red.',
  ),
};
const beardFlap = {
  do: [valley({ line: O2(c('bl'), a(2 / 3)), moving: c('bl') })],
  say: bi(
    'Поднимите нижний угол вверх по вертикальной диагонали и положите его на две трети её длины, считая снизу. Белый треугольник станет лицом и бородой.',
    'Fold the bottom corner up along the vertical diagonal and lay it two thirds of the way up, counting from the bottom. The white triangle becomes the face and the beard.',
  ),
  check: bi(
    'Белый треугольник остриём вверх лежит на красном, его острие выше середины ромба.',
    'A white triangle lies on the red paper with its point up, and the point is above the middle of the diamond.',
  ),
};
const roll = {
  do: [valley({ line: B, moving: a(0.4), layers: 'all' })],
  say: bi(
    'Сложите всю нижнюю часть вверх по горизонтальной диагонали, между левым и правым углами. Сгиб станет нижним краем меховой опушки, а её верхний край совпадёт с острием белого треугольника.',
    'Fold the whole lower part up along the horizontal diagonal, between the left and right corners. The fold becomes the lower edge of the fur trim, and its upper edge meets the point of the white triangle.',
  ),
  check: bi(
    'Поперёк ромба лежит широкая белая полоса с ровным верхним краем, над ней красный колпак с помпоном.',
    'A wide white band with a straight upper edge lies across the diamond, with the red hat and its pompom above it.',
  ),
  mistakes: [
    {
      do: [valley({ line: B, moving: a(0.75), layers: 'all' })],
      why: bi(
        'Вниз сложили верхнюю часть с колпаком, а не подняли нижнюю. Разверните сгиб и поднимите вверх ту часть, где лежит белый треугольник.',
        'The upper part with the hat was folded down instead of the lower part being folded up. Unfold and fold up the part that holds the white triangle.',
      ),
    },
  ],
};
const beardLeft = {
  do: [valley({ line: O1(b(3 / 4), on(c('tl'), c('tr'), 0.65)), moving: c('tl'), layers: 'all' })],
  say: bi(
    'Сложите левый угол вниз и к середине по линии от середины левой половины нижнего края к точке на верхнем левом крае, чуть дальше его середины. Угол повиснет под опушкой и станет левой половиной бороды.',
    'Fold the left corner down and towards the middle along a line from the middle of the left half of the bottom edge to a point on the upper left edge a little past its middle. The corner hangs below the trim and becomes the left half of the beard.',
  ),
  check: bi(
    'Слева под опушкой висит длинный белый клин, его кончик смотрит вниз, к середине.',
    'A long white wedge hangs on the left below the trim, its tip pointing down towards the middle.',
  ),
};
const beardRight = {
  do: [valley({ line: O1(b(1 / 4), on(c('br'), c('tr'), 0.65)), moving: c('br'), layers: 'all' })],
  say: bi(
    'Так же сложите правый угол. Две половины бороды сходятся внизу, и между ними остаётся узкий просвет.',
    'Fold the right corner in the same way. The two halves of the beard meet at the bottom with a narrow gap between them.',
  ),
  check: bi(
    'Борода симметрична: оба клина одинаковой длины и висят под одинаковым углом.',
    'The beard is symmetrical: both wedges have the same length and hang at the same angle.',
  ),
};

const v1Steps = [turn, pompom, beardFlap, roll, beardLeft, beardRight];

const v2Steps = [
  turn,
  {
    do: [foldUnfold({ line: A, moving: c('tl'), layers: 'all', as: 'valley' })],
    say: bi(
      'Сложите ромб пополам, совместив левый и правый углы, и разверните. Вертикальная складка поможет держать бороду симметричной.',
      'Fold the diamond in half, left corner onto right corner, and unfold. The vertical crease keeps the beard symmetrical.',
    ),
    check: bi('По вертикальной диагонали идёт одна ровная складка.', 'One straight crease runs along the vertical diagonal.'),
  },
  {
    do: [foldUnfold({ line: B, moving: c('bl'), layers: 'all', as: 'valley' })],
    say: bi(
      'Сложите ромб пополам, совместив нижний и верхний углы, и разверните. По горизонтальной складке потом пройдёт нижний край опушки.',
      'Fold the diamond in half, bottom corner onto top corner, and unfold. The lower edge of the fur trim will later lie on this horizontal crease.',
    ),
    check: bi('Две складки пересекаются в центре ромба под прямым углом.', 'Two creases cross at right angles in the centre of the diamond.'),
  },
  {
    do: [valley({ line: O1(on(c('tr'), c('tl'), 0.3), on(c('tr'), c('br'), 0.15)), moving: c('tr') })],
    say: bi(
      'Отогните верхний угол влево и немного вниз по косой линии: от точки на левом верхнем крае, отстоящей от угла на треть стороны, к точке на правом верхнем крае, отстоящей от угла на седьмую часть стороны. Кончик колпака свесится набок, а белый треугольник станет помпоном.',
      'Fold the top corner to the left and slightly down along a slanted line: from a point on the upper left edge a third of a side from the corner to a point on the upper right edge a seventh of a side from the corner. The tip of the hat flops to one side, and the white triangle becomes the pompom.',
    ),
    check: bi(
      'Наверху лежит белый треугольник, вытянутый влево, его кончик смотрит вниз и вправо.',
      'A white triangle stretched to the left lies at the top, and its tip points down and to the right.',
    ),
  },
  beardFlap,
  roll,
  beardLeft,
  beardRight,
];

export const santa: ModelDef = {
  id: 'origami.model.santa',
  title: bi('Санта: голова', 'Santa: head'),
  blurb: bi(
    'Голова Санты в красном колпаке с помпоном и белой бородой: шесть сгибов, и подарок к ёлке готов.',
    'Santa’s head in a red hat with a pompom and a white beard: six folds, and a gift for the tree is ready.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схема держится на смене цвета: красная сторона лежит сверху, а белая появляется там, где углы отогнуты. Нижний угол поднимается и вместе со сгибом по диагонали даёт меховую опушку с ровным краем, верхний угол даёт помпон, боковые углы опускаются и становятся бородой. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram relies on colour change: the red side faces up, and the white side shows wherever a corner is folded over. The bottom corner, folded up and then rolled along the diagonal, gives the fur trim a straight edge; the top corner gives the pompom; the side corners come down as the beard. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['santa', 'christmas', 'beard', 'hat', 'colour-change', 'gallery:santa'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  steps: v1Steps,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.santa */ [[0.1464, 0.5], [0.2525, 0.9596], [0.4116, 1.1187], [0.5884, 1.1187], [0.7475, 0.9596], [0.8536, 0.5], [0.5358, 0.3451], [0.5891, 0.5], [0.4109, 0.5], [0.4642, 0.3451]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.santa.v2',
      title: bi('Санта: колпак набок', 'Santa: hat with a drooping tip'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Та же голова, но колпак с кончиком, свесившимся набок, а разметка начинается с двух опорных складок по диагоналям.',
        'The same head, but the tip of the hat droops to one side, and the layout starts with two reference creases along the diagonals.',
      ),
      steps: v2Steps,
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.santa.v2 */ [[0.1464, 0.5], [0.2525, 0.9596], [0.2879, 0.995], [0.6061, 1.101], [0.7475, 0.9596], [0.8536, 0.5], [0.5358, 0.3451], [0.5891, 0.5], [0.4109, 0.5], [0.4642, 0.3451]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const santaGallery = {
  slug: 'santa',
  name: bi('Санта', 'Santa'),
  archetype: bi('Санта в красном колпаке', 'Santa in a red hat'),
  recognisedBy: bi(
    'Санту узнают по красному остроконечному колпаку с белым помпоном, белой опушке и широкой белой бороде.',
    'Santa is recognised by the pointed red hat with a white pompom, the white fur trim and the wide white beard.',
  ),
  rightsCheck: bi(
    'Санта — фольклорный персонаж; силуэт собран из общих примет образа и не повторяет ни одного рекламного или мультипликационного варианта.',
    'Santa is a folklore figure; the silhouette is built from the shared traits of the figure and copies no advertising or cartoon version.',
  ),
  models: ['origami.model.santa', 'origami.model.santa.v2'],
};
