import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Christmas elf: a workshop helper of the winter gift-bringer. Recognised by the green pointed
// hat and the pointed ears sticking out to the sides. A generic folklore figure.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const A = L.diag('a');
const B = L.diag('b');
const a = (t: number) => P.on(A, t);

const turn = {
  do: [rotate({ deg: 45 })],
  say: bi(
    'Положите квадрат зелёной стороной вверх и поверните его углом к себе, чтобы получился ромб.',
    'Lay the square green side up and turn it so that a corner points towards you: the sheet becomes a diamond.',
  ),
};
const faceFlap = (t: number, ru: string, en: string) => ({
  do: [valley({ line: O2(c('bl'), a(t)), moving: c('bl') })],
  say: bi(
    `Поднимите нижний угол вверх по вертикальной диагонали и положите его ${ru}. Белый треугольник станет лицом эльфа.`,
    `Fold the bottom corner up along the vertical diagonal and lay it ${en}. The white triangle becomes the elf’s face.`,
  ),
  check: bi(
    'Белый треугольник остриём вверх лежит на зелёном, его острие выше середины ромба.',
    'A white triangle lies on the green paper with its point up, and the point is above the middle of the diamond.',
  ),
});
const roll = {
  do: [valley({ line: B, moving: a(0.4), layers: 'all' })],
  say: bi(
    'Сложите всю нижнюю часть вверх по горизонтальной диагонали, между левым и правым углами. Зелёным останется только колпак, всё под ним станет белым лицом.',
    'Fold the whole lower part up along the horizontal diagonal, between the left and right corners. Only the hat stays green, and everything below it becomes the white face.',
  ),
  check: bi(
    'Сверху зелёный треугольник колпака, под ним широкая белая часть с ровной границей.',
    'The green triangle of the hat is on top, with a wide white part below it and a straight boundary between them.',
  ),
};
/** The ears: the side corners folded up and outwards in front, along lines from the bottom edge near
 * the chin to the upper slanted edges. The corners stick out past the sides of the hat as large pointed ears. */
const ears = [
  {
    do: [valley({ line: L.now([0.3, 0.5], [0, 0.72]), moving: P.now(-0.15, 0.51), layers: 'all' })],
    say: bi(
      'Сложите левый угол вверх и наружу по косой линии: от точки на нижнем крае, отступив от середины примерно на пятую часть его длины, к левому верхнему краю чуть выше белой полосы. Угол встанет торчком в сторону и станет большим острым ухом.',
      'Fold the left corner up and outwards along a slanted line: from a point on the bottom edge about a fifth of its length from the middle to the upper left edge just above the white band. The corner sticks out to the side and becomes a large pointed ear.',
    ),
    check: bi(
      'Слева торчит вверх и в сторону длинный белый треугольник, его кончик выше полосы и дальше края колпака.',
      'A long white triangle sticks up and out on the left, and its tip is above the band and beyond the side of the hat.',
    ),
  },
  {
    do: [valley({ line: L.now([0.7, 0.5], [1, 0.72]), moving: P.now(1.15, 0.51), layers: 'all' })],
    say: bi(
      'Так же сложите правый угол. Большие острые уши торчат в стороны, а лицо между ними сужается книзу, как у эльфа.',
      'Fold the right corner in the same way. The large pointed ears stick out to the sides, and the face between them narrows towards the bottom, as an elf\'s does.',
    ),
    check: bi('Оба уха одинаковы и торчат на одной высоте.', 'Both ears are the same and stick out at the same height.'),
  },
];

export const christmasElf: ModelDef = {
  id: 'origami.model.christmas-elf',
  title: bi('Эльф-помощник: голова', 'Workshop elf: head'),
  blurb: bi(
    'Эльф из мастерской подарков в зелёном колпаке, кончик которого свесился набок, и с острыми ушами.',
    'An elf from the gift workshop in a green hat with a drooping tip and with pointed ears.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Начало у эльфа то же, что у Санты из этого курса, но боковые углы складывают не вниз, а вверх и наружу: они торчат за краями колпака большими острыми ушами, а лицо между ними сужается книзу. Острые уши и кончик колпака, свесившийся набок, отличают эльфа от остальных новогодних голов. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. The elf starts like Santa from this course, but the side corners are folded up and outwards instead of down: they stick out past the sides of the hat as large pointed ears, and the face between them narrows towards the bottom. The pointed ears and the drooping hat tip set the elf apart from the other New Year heads. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['elf', 'christmas', 'new-year', 'ears', 'hat', 'colour-change', 'gallery:christmas-elf'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.rotate', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  steps: [
    turn,
    {
      do: [valley({ line: O1(on(c('tr'), c('tl'), 0.3), on(c('tr'), c('br'), 0.15)), moving: c('tr') })],
      say: bi(
        'Отогните верхний угол влево и немного вниз по косой линии: от точки на левом верхнем крае, отстоящей от угла на треть стороны, к точке на правом верхнем крае, отстоящей от угла на седьмую часть стороны. Кончик колпака свесится набок.',
        'Fold the top corner to the left and slightly down along a slanted line: from a point on the upper left edge a third of a side from the corner to a point on the upper right edge a seventh of a side from the corner. The tip of the hat flops to one side.',
      ),
      check: bi(
        'Наверху лежит белый треугольник, вытянутый влево, его кончик смотрит вниз и вправо.',
        'A white triangle stretched to the left lies at the top, and its tip points down and to the right.',
      ),
    },
    faceFlap(0.6, 'чуть выше середины ромба', 'a little above the middle of the diamond'),
    roll,
    ...ears,
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.christmas-elf */ [[0.8215, 0.8856], [0.6061, 1.101], [0.2879, 0.995], [0.1785, 0.8856], [0.1476, 0.9837], [0.0074, 0.7145], [0.3, 0.5], [0.7, 0.5], [0.9926, 0.7145], [0.8524, 0.9837]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.christmas-elf.v2',
      title: bi('Эльф-помощник: колпак с помпоном', 'Workshop elf: hat with a pompom'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Колпак стоит прямо и заканчивается белым помпоном, а разметка начинается с вертикальной складки, по которой уши выходят одинаковыми.',
        'The hat stands upright and ends in a white pompom, and the layout starts with a vertical crease that keeps the ears even.',
      ),
      steps: [
        turn,
        {
          do: [foldUnfold({ line: A, moving: c('tl'), layers: 'all', as: 'valley' })],
          say: bi(
            'Сложите ромб пополам, совместив левый и правый углы, и разверните. Вертикальная складка поможет сложить уши одинаково.',
            'Fold the diamond in half, left corner onto right corner, and unfold. The vertical crease helps fold the ears evenly.',
          ),
          check: bi('По вертикальной диагонали идёт одна ровная складка.', 'One straight crease runs along the vertical diagonal.'),
        },
        {
          do: [valley({ line: O2(c('tr'), a(0.92)), moving: c('tr') })],
          say: bi(
            'Отогните самый кончик верхнего угла вниз, примерно на двенадцатую часть диагонали. Маленький белый треугольник станет помпоном.',
            'Fold the very tip of the top corner down by about one twelfth of the diagonal. The small white triangle becomes the pompom.',
          ),
          check: bi('На вершине ромба лежит крошечный белый треугольник.', 'A tiny white triangle lies at the top of the diamond.'),
        },
        faceFlap(0.6, 'чуть выше середины ромба', 'a little above the middle of the diamond'),
        roll,
        ...ears,
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.christmas-elf.v2 */ [[0.8215, 0.8856], [0.5566, 1.1505], [0.4434, 1.1505], [0.1785, 0.8856], [0.1476, 0.9837], [0.0074, 0.7145], [0.3, 0.5], [0.7, 0.5], [0.9926, 0.7145], [0.8524, 0.9837]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const christmasElfGallery = {
  slug: 'christmas-elf',
  name: bi('Эльф-помощник', 'Workshop elf'),
  archetype: bi('новогодний эльф из мастерской подарков', 'a Christmas elf from the gift workshop'),
  recognisedBy: bi(
    'Эльфа узнают по зелёному остроконечному колпаку и острым ушам, которые торчат в стороны.',
    'The elf is recognised by the green pointed hat and the pointed ears sticking out to the sides.',
  ),
  rightsCheck: bi(
    'Новогодний эльф — общий фольклорный образ; силуэт не повторяет ни одного персонажа из фильмов, мультфильмов или рекламы.',
    'The Christmas elf is a shared folklore figure; the silhouette copies no character from films, cartoons or advertising.',
  ),
  models: ['origami.model.christmas-elf', 'origami.model.christmas-elf.v2'],
};
