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
const b = (t: number) => P.on(B, t);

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
  mistakes: [
    {
      do: [valley({ line: B, moving: a(0.75), layers: 'all' })],
      why: bi(
        'Вниз сложили верхнюю часть с колпаком. Разверните и поднимите вверх ту часть, где лежит белый треугольник.',
        'The upper part with the hat was folded down. Unfold and fold up the part that holds the white triangle.',
      ),
    },
  ],
};
const ears = [
  {
    do: [valley({ line: O1(b(0.58), on(c('tl'), c('tr'), 0.25)), moving: c('tl'), layers: 'all' })],
    say: bi(
      'Отогните левый угол вверх и наружу по линии от точки чуть левее середины нижнего края к точке на верхнем левом крае, в четверти стороны от угла. Угол встанет торчком и станет острым левым ухом.',
      'Fold the left corner up and outwards along a line from a point just left of the middle of the bottom edge to a point on the upper left edge, a quarter of a side from the corner. The corner stands up and becomes the pointed left ear.',
    ),
    check: bi('Слева торчит вверх острый белый треугольник.', 'A pointed white triangle sticks up on the left.'),
  },
  {
    do: [valley({ line: O1(b(0.42), on(c('br'), c('tr'), 0.25)), moving: c('br'), layers: 'all' })],
    say: bi(
      'Так же отогните правый угол. Уши торчат в стороны и чуть вверх, как у эльфа.',
      'Fold the right corner in the same way. The ears stick out to the sides and slightly up, as an elf’s ears do.',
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
    'Эльф собран по той же раскладке, что Санта и Дед Мороз из этого курса, но боковые углы идут не вниз, а вверх и наружу и становятся острыми ушами. Уши и кончик колпака, свесившийся набок, отличают эльфа от остальных новогодних голов. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The elf follows the same layout as Santa and Father Frost from this course, but the side corners go up and outwards instead of down and become pointed ears. The ears and the drooping hat tip set the elf apart from the other New Year heads. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['elf', 'christmas', 'new-year', 'ears', 'hat', 'colour-change', 'gallery:christmas-elf'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.colour-change'],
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
    faceFlap(2 / 3, 'на две трети её длины, считая снизу', 'two thirds of the way up, counting from the bottom'),
    roll,
    ...ears,
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.christmas-elf */ [[-0.0303, 0.6768], [-0.0263, 0.9267], [0.0947, 0.8018], [0.2879, 0.995], [0.6061, 1.101], [0.9053, 0.8018], [1.0263, 0.9267], [1.0303, 0.6768], [0.6131, 0.5], [0.3869, 0.5]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.christmas-elf.v2',
      title: bi('Эльф-помощник: колпак с помпоном', 'Workshop elf: hat with a pompom'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Колпак стоит прямо и заканчивается белым помпоном, а лицо меньше, поэтому колпак выглядит выше.',
        'The hat stands upright and ends in a white pompom, and the face is smaller, so the hat looks taller.',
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
        faceFlap(0.58, 'чуть выше середины ромба', 'a little above the middle of the diamond'),
        roll,
        ...ears,
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.christmas-elf.v2 */ [[-0.0303, 0.6768], [-0.0263, 0.9267], [0.0947, 0.8018], [0.4434, 1.1505], [0.5566, 1.1505], [0.9053, 0.8018], [1.0263, 0.9267], [1.0303, 0.6768], [0.6131, 0.5], [0.3869, 0.5]], tol: 0.01 },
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
