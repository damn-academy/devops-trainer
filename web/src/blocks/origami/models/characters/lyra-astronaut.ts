import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Lyra the Astronaut: a helmet portrait of our own astronaut.
// Recognisable by the round white helmet and the large gold visor across the face;
// no agency logos, flags or mission patches.

const c = P.corner;
/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const pt = (x: number, y: number) => P.paper(x, y);
const vertical = (x: number) => O1(pt(x, 0), pt(x, 1));
const horizontal = (y: number) => O1(pt(0, y), pt(1, y));

/** The white frame around the gold visor: the four edges folded in, the sides first. */
const frame = [
  {
    do: [valley({ line: vertical(0.14), moving: c('bl') })],
    say: bi(
      'Положите квадрат золотой стороной вверх. Сложите левый край к середине на узкую полоску, примерно на седьмую часть ширины листа.',
      'Lay the square gold side up. Fold the left edge in by a narrow strip, about a seventh of the sheet\'s width.',
    ),
    check: bi('Вдоль левого края лежит белая полоса, остальной лист золотой.', 'A white strip lies along the left edge, and the rest of the sheet is gold.'),
  },
  {
    do: [valley({ line: vertical(0.86), moving: c('br') })],
    say: bi('Так же сложите правый край. Белые полосы станут боками шлема.', 'Fold the right edge in the same way. The white strips become the sides of the helmet.'),
    check: bi('Две белые полосы одинаковой ширины, а между ними широкое золотое поле.', 'The two white strips are the same width, with a wide gold field between them.'),
  },
  {
    do: [valley({ line: horizontal(0.82), moving: pt(0.5, 1), layers: 'all' })],
    say: bi(
      'Сложите верхний край вниз всеми слоями на полосу чуть шире боковых. Это купол шлема над забралом.',
      'Fold the top edge down through all the layers by a strip a little wider than the side ones. This is the dome of the helmet above the visor.',
    ),
    check: bi('Сверху поперёк листа лежит белая полоса, и с боковыми полосами она образует букву П.', 'A white band lies across the top of the sheet, and together with the side strips it forms an upside-down U.'),
  },
  {
    do: [valley({ line: horizontal(0.2), moving: pt(0.5, 0), layers: 'all' })],
    say: bi(
      'Сложите нижний край вверх всеми слоями на такую же полосу. Золотое окно посередине станет забралом, за которым не видно лица.',
      'Fold the bottom edge up through all the layers by a band of the same width. The gold window in the middle becomes the visor that hides the face.',
    ),
    check: bi(
      'Золотое забрало со всех сторон окружено белой рамкой, и оно шире, чем выше.',
      'The gold visor is framed in white on every side, and it is wider than it is tall.',
    ),
  },
];

/** The four corners folded behind: the helmet becomes round. */
const round = (top: number, bottom: number) => [
  {
    do: [
      mountain({ line: L.now([0.14, 0.82 - top], [0.14 + top, 0.82]), moving: P.now(0.15, 0.81), layers: 'all' }),
      mountain({ line: L.now([0.86, 0.82 - top], [0.86 - top, 0.82]), moving: P.now(0.85, 0.81), layers: 'all' }),
    ],
    say: bi('Отогните назад оба верхних угла косыми сгибами, чтобы купол шлема стал круглым.', 'Fold both top corners behind with slanting folds, so that the dome of the helmet becomes round.'),
    check: bi('Верхние углы срезаны одинаково, и белая рамка над забралом осталась целой.', 'The top corners are cut off equally, and the white frame above the visor is still whole.'),
  },
  {
    do: [
      mountain({ line: L.now([0.14, 0.2 + bottom], [0.14 + bottom, 0.2]), moving: P.now(0.15, 0.21), layers: 'all' }),
      mountain({ line: L.now([0.86, 0.2 + bottom], [0.86 - bottom, 0.2]), moving: P.now(0.85, 0.21), layers: 'all' }),
    ],
    say: bi('Так же отогните назад нижние углы, но меньше. Шлем космонавтки готов.', 'Fold the bottom corners behind in the same way, but less. The astronaut\'s helmet is finished.'),
    check: bi(
      'Шлем почти круглый и белый, а посередине, чуть выше центра, сияет широкое золотое забрало.',
      'The helmet is almost round and white, and a wide gold visor shines across the middle, a little above the centre.',
    ),
  },
];

export const lyraAstronaut: ModelDef = {
  id: 'origami.model.lyra-astronaut',
  title: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  blurb: bi(
    'Круглый белый шлем космонавтки с широким золотым забралом, сложенный из двухцветного квадрата за шесть шагов.',
    'An astronaut’s round white helmet with a wide gold visor, folded from a two-coloured square in six steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Все четыре края листа подогнуты к середине белой стороной наружу, и золотая сторона бумаги остаётся открытой только в середине, как забрало в белой рамке шлема. Боковые полосы уже верхней и нижней, поэтому забрало получается широким и низким, как у скафандра. Углы отогнуты назад, чтобы шлем стал круглым. Первая версия складывала забрало из кончиков «конвертика», и слепой зритель увидел в золотом кресте плитку орнамента, поэтому во втором проходе забрало сделано одним сплошным окном; результат проверен рендером настоящего движка. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'All four edges of the sheet are folded in with the white side out, so the gold side of the paper stays open only in the middle, as a visor in the white frame of the helmet. The side strips are narrower than the top and bottom bands, so the visor comes out wide and low, as on a spacesuit. The corners are folded behind to round the helmet. The first version built the visor from the tips of a blintz, and a blind viewer saw an ornamental tile in the gold cross, so the second pass makes the visor one solid window; the result was checked on a render of the real engine. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['astronaut', 'space', 'helmet', 'colour-change', 'gallery:lyra-astronaut'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.gold', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 10,
  steps: [...frame, ...round(0.18, 0.12)],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut */ [[0.26, 0.2], [0.74, 0.2], [0.86, 0.32], [0.86, 0.64], [0.68, 0.82], [0.32, 0.82], [0.14, 0.64], [0.14, 0.32]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.lyra-astronaut.v2',
      title: bi('Космонавтка Лира: круглый шлем', 'Lyra the Astronaut: round helmet'),
      difficulty: 2,
      minutes: 8,
      note: bi(
        'Тот же шлем, у которого углы отогнуты глубже, до самых углов забрала, поэтому шлем выходит почти круглым. Здесь нужна точность: сгиб не должен задеть золотое окно.',
        'The same helmet with its corners folded deeper, right up to the corners of the visor, so the helmet comes out almost round. This takes precision: the fold must not touch the gold window.',
      ),
      steps: [...frame, ...round(0.27, 0.2)],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut.v2 */ [[0.34, 0.2], [0.66, 0.2], [0.86, 0.4], [0.86, 0.55], [0.59, 0.82], [0.41, 0.82], [0.14, 0.55], [0.14, 0.4]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const lyraAstronautGallery = {
  slug: 'lyra-astronaut',
  name: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  archetype: bi('космонавт в белом шлеме с золотым забралом', 'an astronaut in a white helmet with a gold visor'),
  recognisedBy: bi(
    'Космонавтку узнают по круглому белому шлему и широкому золотому забралу, в котором не видно лица.',
    'The astronaut is recognised by the round white helmet and the wide gold visor that hides the face.',
  ),
  rightsCheck: bi(
    'Белый скафандр с золотым забралом — общий облик космонавтов, а не чей-то персонаж; на шлеме нет эмблем агентств, флагов и нашивок, имя придумано для курса.',
    'A white suit with a gold visor is the common look of astronauts rather than anyone’s character; the helmet carries no agency logos, flags or patches, and the name was invented for the course.',
  ),
  models: ['origami.model.lyra-astronaut', 'origami.model.lyra-astronaut.v2'],
};
