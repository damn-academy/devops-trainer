import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Santa: the red-hat folklore gift-bringer. Recognised by the pointed red hat with a white pompom
// and the white beard narrowing to a point. A folklore figure, no protected design.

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
};
const beardLeft = {
  do: [valley({ line: O1(b(0.68), on(c('tl'), c('tr'), 0.45)), moving: c('tl'), layers: 'all' })],
  say: bi(
    'Сложите левый угол вниз и вправо по линии от точки на горизонтальной диагонали, чуть левее середины, к точке на верхнем левом крае, немного не доходя до его середины. Угол ляжет наискосок через нижнюю часть и станет левой половиной бороды.',
    'Fold the left corner down and to the right along a line from a point on the horizontal diagonal just left of the middle to a point on the upper left edge a little short of its middle. The corner lies slanting across the lower part and becomes the left half of the beard.',
  ),
  check: bi(
    'Под опушкой лежит широкий белый клин, его кончик заходит за середину вправо.',
    'A wide white wedge lies below the trim, and its tip reaches past the middle to the right.',
  ),
};
const beardRight = {
  do: [valley({ line: O1(b(0.32), on(c('br'), c('tr'), 0.45)), moving: c('br'), layers: 'all' })],
  say: bi(
    'Так же сложите правый угол вниз и влево. Он ляжет поверх левого, и две половины бороды закроют весь низ без просвета.',
    'Fold the right corner down and to the left in the same way. It lies over the left one, and the two halves of the beard cover the whole lower part with no gap.',
  ),
  check: bi(
    'Под красным колпаком теперь одна сплошная белая борода, её края скошены к низу.',
    'Below the red hat there is now one solid white beard, and its sides slope inwards towards the bottom.',
  ),
};
const chinLeft = {
  do: [mountain({ line: L.now([0.16, 0.7], [0.5, 0.44]), moving: P.now(0.26, 0.52), layers: 'all' })],
  say: bi(
    'Отогните назад левый нижний угол бороды по линии от её левого края к середине нижнего края.',
    'Fold the lower left corner of the beard behind along a line from its left side to the middle of the bottom edge.',
  ),
  check: bi('Борода слева скошена к середине низа.', 'The beard slopes on the left towards the middle of the bottom.'),
};
const chinRight = {
  do: [mountain({ line: L.now([0.84, 0.7], [0.5, 0.44]), moving: P.now(0.74, 0.52), layers: 'all' })],
  say: bi(
    'Так же отогните назад правый нижний угол. Борода сужается книзу клином, как у Санты.',
    'Fold the lower right corner behind in the same way. The beard narrows to a point at the bottom, like Santa\'s.',
  ),
  check: bi(
    'Красный колпак с белым помпоном сидит на белой бороде, которая сужается книзу.',
    'The red hat with its white pompom sits on a white beard that narrows towards the bottom.',
  ),
};

const v1Steps = [turn, pompom, beardFlap, roll, beardLeft, beardRight, chinLeft, chinRight];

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
  chinLeft,
  chinRight,
];

export const santa: ModelDef = {
  id: 'origami.model.santa',
  title: bi('Санта: голова', 'Santa: head'),
  blurb: bi(
    'Голова Санты в красном колпаке с белым помпоном и с белой бородой клином: восемь сгибов, и подарок к ёлке готов.',
    'Santa’s head in a red hat with a white pompom and a pointed white beard: eight folds, and a gift for the tree is ready.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Схема держится на смене цвета: красная сторона лежит сверху, а белая появляется там, где углы отогнуты. Нижний угол поднимается и вместе со сгибом по диагонали даёт белую полосу с ровным краем, верхний угол даёт помпон, боковые углы ложатся наискосок друг на друга и закрывают низ белой бородой, а два скоса сзади сужают бороду клином. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. It relies on colour change: the red side faces up, and the white side shows wherever a corner is folded over. The bottom corner, folded up and then rolled along the diagonal, gives a white band with a straight edge; the top corner gives the pompom; the side corners cross over each other and cover the lower part with a white beard, and two bevels behind narrow the beard to a point. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['santa', 'christmas', 'beard', 'hat', 'colour-change', 'gallery:santa'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.rotate', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  steps: v1Steps,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.santa */ [[0.8385, 0.6989], [0.8889, 0.8182], [0.5884, 1.1187], [0.4116, 1.1187], [0.1111, 0.8182], [0.1615, 0.6989], [0.4215, 0.5], [0.5785, 0.5]], tol: 0.01 },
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
        flat: { silhouette: /* sil:origami.model.santa.v2 */ [[0.8385, 0.6989], [0.8889, 0.8182], [0.6061, 1.101], [0.2879, 0.995], [0.1111, 0.8182], [0.1615, 0.6989], [0.4215, 0.5], [0.5785, 0.5]], tol: 0.01 },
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
    'Санту узнают по красному остроконечному колпаку с белым помпоном и белой бороде, которая сужается книзу клином.',
    'Santa is recognised by the pointed red hat with a white pompom and the white beard narrowing to a point.',
  ),
  rightsCheck: bi(
    'Санта — фольклорный персонаж; силуэт собран из общих примет образа и не повторяет ни одного рекламного или мультипликационного варианта.',
    'Santa is a folklore figure; the silhouette is built from the shared traits of the figure and copies no advertising or cartoon version.',
  ),
  models: ['origami.model.santa', 'origami.model.santa.v2'],
};
