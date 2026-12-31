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
    'Положите квадрат красной стороной вверх и поверните его углом к себе, чтобы получился ромб, у которого один угол смотрит вверх, а другой вниз.',
    'Lay the square red side up and turn it so that a corner points towards you, making a diamond with one corner up and one down.',
  ),
};
const pompom = {
  do: [valley({ line: O2(c('tr'), a(7 / 8)), moving: c('tr') })],
  say: bi(
    'Отогните верхний угол вниз ненамного, на восьмую часть вертикальной диагонали. Маленький белый треугольник, который при этом получится, станет помпоном колпака.',
    'Fold the top corner down only a little, by one eighth of the vertical diagonal. The small white triangle becomes the pompom of the hat.',
  ),
  check: bi(
    'Наверху ромба лежит маленький белый треугольник остриём вниз, а весь остальной ромб остаётся красным.',
    'A small white triangle lies at the top of the diamond, point down, and the rest of the diamond is red.',
  ),
};
const beardFlap = {
  do: [valley({ line: O2(c('bl'), a(2 / 3)), moving: c('bl') })],
  say: bi(
    'Согните нижний угол вверх вдоль вертикальной диагонали так, чтобы он лёг на две трети её длины, считая снизу. Белый треугольник, который при этом получится, станет лицом и бородой.',
    'Fold the bottom corner up along the vertical diagonal and lay it two thirds of the way up, counting from the bottom. The white triangle becomes the face and the beard.',
  ),
  check: bi(
    'Белый треугольник лежит на красной бумаге остриём вверх, и его острие находится выше середины ромба.',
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
    'Под опушкой лежит широкий белый клин, а его кончик заходит вправо за середину ромба.',
    'A wide white wedge lies below the trim, and its tip reaches past the middle to the right.',
  ),
};
const beardRight = {
  do: [valley({ line: O1(b(0.32), on(c('br'), c('tr'), 0.45)), moving: c('br'), layers: 'all' })],
  say: bi(
    'Так же сложите правый угол вниз и влево. Правый угол ляжет поверх левого, и две половины бороды закроют весь низ без просвета.',
    'Fold the right corner down and to the left in the same way. It lies over the left one, and the two halves of the beard cover the whole lower part with no gap.',
  ),
  check: bi(
    'Под красным колпаком теперь лежит сплошная белая борода, края которой сходятся книзу.',
    'Below the red hat there is now one solid white beard, and its sides slope inwards towards the bottom.',
  ),
};
const chinLeft = {
  do: [mountain({ line: L.now([0.16, 0.7], [0.5, 0.44]), moving: P.now(0.26, 0.52), layers: 'all' })],
  say: bi(
    'Отогните назад левый нижний угол бороды по линии от её левого края к середине нижнего края.',
    'Fold the lower left corner of the beard behind along a line from its left side to the middle of the bottom edge.',
  ),
  check: bi('Левый край бороды теперь скошен к середине нижнего края.', 'The left side of the beard now slopes towards the middle of the bottom edge.'),
};
const chinRight = {
  do: [mountain({ line: L.now([0.84, 0.7], [0.5, 0.44]), moving: P.now(0.74, 0.52), layers: 'all' })],
  say: bi(
    'Так же отогните назад правый нижний угол. Теперь борода сужается книзу клином, как у Санты.',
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
      'Сложите ромб пополам, совместив левый и правый углы, и разверните. Вертикальный сгиб поможет потом сложить бороду симметрично.',
      'Fold the diamond in half, left corner onto right corner, and unfold. The vertical crease will help you fold the beard symmetrically.',
    ),
    check: bi('По вертикальной диагонали идёт ровная линия сгиба.', 'One straight crease runs along the vertical diagonal.'),
  },
  {
    do: [foldUnfold({ line: B, moving: c('bl'), layers: 'all', as: 'valley' })],
    say: bi(
      'Сложите ромб пополам, совместив нижний и верхний углы, и разверните. По горизонтальному сгибу потом пройдёт нижний край опушки.',
      'Fold the diamond in half, bottom corner onto top corner, and unfold. The lower edge of the fur trim will later lie on this horizontal crease.',
    ),
    check: bi('Две линии сгиба пересекаются в центре ромба под прямым углом.', 'Two creases cross at right angles in the centre of the diamond.'),
  },
  {
    do: [valley({ line: O1(on(c('tr'), c('tl'), 0.3), on(c('tr'), c('br'), 0.15)), moving: c('tr') })],
    say: bi(
      'Отогните верхний угол влево и немного вниз по косой линии, которая идёт от точки на левом верхнем крае, отстоящей от угла на треть стороны, к точке на правом верхнем крае, отстоящей от угла на седьмую часть стороны. Кончик колпака свесится набок, а белый треугольник станет помпоном.',
      'Fold the top corner to the left and slightly down along a slanted line that runs from a point on the upper left edge a third of a side from the corner to a point on the upper right edge a seventh of a side from the corner. The tip of the hat flops to one side, and the white triangle becomes the pompom.',
    ),
    check: bi(
      'Наверху лежит белый треугольник, вытянутый влево, и его кончик смотрит вниз и вправо.',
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
    'За восемь шагов из квадрата получается голова Санты в красном колпаке с белым помпоном и с белой бородой клином, которую можно подарить или повесить на ёлку.',
    'In eight steps, a square becomes Santa’s head in a red hat with a white pompom and a pointed white beard, ready to give as a gift or hang on the tree.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схема построена на смене цвета: красная сторона лежит сверху, а белая появляется там, где углы отогнуты. Нижний угол поднимается и вместе со сгибом по диагонали даёт белую полосу с ровным краем, верхний угол даёт помпон, боковые углы ложатся наискосок друг на друга и закрывают низ белой бородой, а два скоса сзади сужают бороду клином. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The design relies on colour change: the red side faces up, and the white side shows wherever a corner is folded over. The bottom corner, folded up and then rolled along the diagonal, gives a white band with a straight edge; the top corner gives the pompom; the side corners cross over each other and cover the lower part with a white beard, and two bevels behind narrow the beard to a point. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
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
        'Та же голова, но кончик колпака свешивается набок, а складывание начинается с того, что по обеим диагоналям намечают два сгиба.',
        'The same head, but the tip of the hat droops to one side, and you start by precreasing both diagonals.',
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
    'Санта принадлежит фольклору, поэтому силуэт собран из общих примет этого образа и не повторяет ни одного рекламного или мультипликационного варианта.',
    'Santa is a folklore figure, so the silhouette is built from the shared traits of the figure and copies no advertising or cartoon version.',
  ),
  models: ['origami.model.santa', 'origami.model.santa.v2'],
};
