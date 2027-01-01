import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Christmas elf: a workshop helper of the winter gift-bringer. Recognised by the long green
// hat whose tip droops to one side above a small white face. A generic folklore figure.

const c = P.corner;
const A = L.diag('a');
const B = L.diag('b');
const a = (t: number) => P.on(A, t);
/** The kite folds run from the top corner to the left and bottom edges, this far from the bottom-left corner. */
const KITE = 2 - Math.SQRT2;
/** Folded frame of the main model: the line between the kite's side corners, the hat edge, the chin folds. */
const KITE_Y = (Math.SQRT2 - 1) / 2;
const BRIM = 0.5;
const CHIN = 0.16;
const CHEEK = 0.29;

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
    `Согните нижний угол вверх вдоль вертикальной диагонали и положите его ${ru}. Белый треугольник станет лицом эльфа.`,
    `Fold the bottom corner up along the vertical diagonal and lay it ${en}. The white triangle becomes the elf’s face.`,
  ),
  check: bi(
    'Белый треугольник остриём вверх лежит на зелёной бумаге, и его острие находится выше середины ромба.',
    'A white triangle lies on the green paper with its point up, and the point is above the middle of the diamond.',
  ),
});
const roll = {
  do: [valley({ line: B, moving: a(0.4), layers: 'all' })],
  say: bi(
    'Сложите всю нижнюю часть вверх по горизонтальной диагонали, между левым и правым углами. Зелёным останется только колпак, а всё, что под ним, станет белым лицом.',
    'Fold the whole lower part up along the horizontal diagonal, between the left and right corners. Only the hat stays green, and everything below it becomes the white face.',
  ),
  check: bi(
    'Сверху лежит зелёный треугольник колпака, под ним широкая белая часть, и граница между ними ровная.',
    'The green triangle of the hat is on top, with a wide white part below it and a straight boundary between them.',
  ),
};
/** The ears: the side corners folded up and outwards in front, along lines from the bottom edge near
 * the chin to the upper slanted edges. The corners stick out past the sides of the hat as large pointed ears. */
const ears = [
  {
    do: [valley({ line: L.now([0.3, 0.5], [0, 0.72]), moving: P.now(-0.15, 0.51), layers: 'all' })],
    say: bi(
      'Сложите левый угол вверх и наружу по косой линии, которая идёт от точки на нижнем крае, отстоящей от середины примерно на пятую часть его длины, к левому верхнему краю чуть выше белой полосы. Угол встанет торчком в сторону и станет большим острым ухом.',
      'Fold the left corner up and outwards along a slanting line that runs from a point on the bottom edge about a fifth of its length from the middle to the upper left edge just above the white band. The corner sticks out to the side and becomes a large pointed ear.',
    ),
    check: bi(
      'Слева торчит вверх и в сторону длинный белый треугольник, и его кончик поднимается выше полосы и выходит за край колпака.',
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
    'Эльф из мастерской подарков в длинном зелёном колпаке, кончик которого свешивается набок, с маленьким белым лицом и узким подбородком.',
    'An elf from the gift workshop in a long green hat whose tip droops to one side, with a small white face and a narrow chin.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Лист складывается в базовую форму «воздушный змей» с углами, отогнутыми назад, поэтому колпак зелёный с обеих сторон, а нижний угол поднимается и становится белым лицом. Главной приметой эльфа служит кончик колпака, согнутый набок и свисающий за край: такой колпак не похож ни на шапку Деда Мороза, ни на треугольный кулёк. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The sheet is folded into a kite base with its corners behind, so the hat is green on both sides, and the bottom corner comes up as the white face. The elf’s main feature is the tip of the hat, bent to one side so that it hangs over the edge: such a hat resembles neither Father Frost’s cap nor a paper cone. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['elf', 'christmas', 'new-year', 'ears', 'hat', 'colour-change', 'gallery:christmas-elf'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.rotate', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  steps: [
    turn,
    {
      do: [
        mountain({ line: O1(c('tr'), P.paper(0, KITE)), moving: c('tl') }),
        mountain({ line: O1(c('tr'), P.paper(KITE, 0)), moving: c('br') }),
      ],
      say: bi(
        'Отогните назад левый и правый углы так, чтобы верхние края ромба легли на вертикальную диагональ. Оба сгиба начинаются от верхнего угла, и лист принимает базовую форму «воздушный змей».',
        'Fold the left and right corners behind so that the upper edges of the diamond lie on the vertical diagonal. Both folds start at the top corner, and the sheet takes the shape of a kite base.',
      ),
      check: bi(
        'Получился зелёный воздушный змей с длинным острым верхом и коротким низом, и сзади он тоже зелёный.',
        'The result is a green kite with a long sharp top and a short bottom, and it is green at the back too.',
      ),
    },
    {
      do: [valley({ line: O1(P.paper(0, KITE), P.paper(KITE, 0)), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Согните нижний угол вверх по линии между боковыми углами змея. Белый треугольник станет лицом эльфа.',
        'Fold the bottom corner up along the line between the side corners of the kite. The white triangle becomes the elf’s face.',
      ),
      check: bi('Внизу лежит белый треугольник остриём вверх, а низ фигуры стал прямым.', 'A white triangle lies at the bottom with its point up, and the bottom of the model is straight.'),
    },
    {
      do: [mountain({ line: L.now([0, BRIM], [1, BRIM]), moving: P.now(0.5, BRIM + 0.05), layers: { top: 1 } })],
      say: bi(
        'Подверните острие белого треугольника назад, под него самого, по горизонтальной линии примерно на трети высоты фигуры. Ровный верхний край лица станет краем колпака.',
        'Tuck the point of the white triangle behind, under itself, along a horizontal line about a third of the way up the model. The straight top edge of the face becomes the edge of the hat.',
      ),
      check: bi('Под зелёным колпаком видно белое лицо с ровным верхним краем.', 'A white face with a straight top edge lies below the green hat.'),
    },
    {
      do: [
        mountain({ line: L.now([0.5 - CHIN, KITE_Y], [0.5 - CHEEK, BRIM]), moving: P.now(0.12, KITE_Y + 0.01), layers: 'all' }),
        mountain({ line: L.now([0.5 + CHIN, KITE_Y], [0.5 + CHEEK, BRIM]), moving: P.now(0.88, KITE_Y + 0.01), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад оба нижних угла косыми сгибами от нижнего края к бокам у края колпака. Лицо сузится книзу, к подбородку.',
        'Fold both bottom corners behind with slanting folds from the bottom edge to the sides at the edge of the hat. The face narrows towards the chin.',
      ),
      check: bi('Лицо сузилось книзу, а колпак над ним остался широким и высоким.', 'The face is narrower at the bottom, and the hat above it is wide and tall.'),
    },
    {
      do: [valley({ line: L.now([0.42, 0.85], [0.62, 1.0]), moving: P.now(0.5, 1.15), layers: 'all' })],
      say: bi(
        'Согните верхушку колпака вниз и вправо по косой линии, чтобы кончик свесился за правый край. Эльф в колпаке со свисающим кончиком готов.',
        'Fold the top of the hat down and to the right along a slanting line, so that the tip hangs over past the right edge. The elf in a hat with a drooping tip is finished.',
      ),
      check: bi(
        'Длинный зелёный колпак свешивается кончиком набок, а под ним видно белое лицо.',
        'The long green hat droops to one side at the tip, with the white face below it.',
      ),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.christmas-elf */ [[0.66, 0.2071], [0.7915, 0.5034], [0.6631, 0.8135], [0.7852, 0.8268], [0.5939, 0.9804], [0.3215, 0.7761], [0.2085, 0.5034], [0.34, 0.2071]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.christmas-elf.v2',
      title: bi('Эльф-помощник: колпак с помпоном', 'Workshop elf: hat with a pompom'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Колпак стоит прямо и заканчивается белым помпоном, а складывание начинается с вертикального сгиба, благодаря которому уши выходят одинаковыми.',
        'The hat stands upright and ends in a white pompom, and the layout starts with a vertical crease that keeps the ears even.',
      ),
      steps: [
        turn,
        {
          do: [foldUnfold({ line: A, moving: c('tl'), layers: 'all', as: 'valley' })],
          say: bi(
            'Сложите ромб пополам, совместив левый и правый углы, и разверните. Вертикальный сгиб поможет сложить уши одинаково.',
            'Fold the diamond in half, left corner onto right corner, and unfold. The vertical crease helps fold the ears evenly.',
          ),
          check: bi('По вертикальной диагонали идёт ровная линия сгиба.', 'One straight crease runs along the vertical diagonal.'),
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
    'Эльфа узнают по длинному зелёному колпаку, кончик которого свешивается набок над белым лицом.',
    'The elf is recognised by the long green hat whose tip droops to one side above the white face.',
  ),
  rightsCheck: bi(
    'Новогодний эльф относится к общим фольклорным образам; силуэт не повторяет ни одного персонажа из фильмов, мультфильмов или рекламы.',
    'The Christmas elf is a shared folklore figure; the silhouette copies no character from films, cartoons or advertising.',
  ),
  models: ['origami.model.christmas-elf', 'origami.model.christmas-elf.v2'],
};
