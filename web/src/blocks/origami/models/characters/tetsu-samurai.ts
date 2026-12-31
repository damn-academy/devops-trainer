import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Tetsu the Samurai: the helmet of a samurai of our own.
// Recognisable by the black helmet with two gold crest horns flaring out of the forehead
// and the gold band of the brim. The sequence starts from a square, not from the
// triangle of the traditional paper kabuto, and builds the horns by folding the roof flaps outwards.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
/** A point at height `y` (from the top, in hundredths) and fraction `x` across the sheet. */
const row = (y: number, x: number) => on(P.frac('left', y, 100), P.frac('right', y, 100), x);
const vertical = L.through(P.mid('bottom'), P.mid('top'));

const helmet = [
  {
    do: [foldUnfold({ line: vertical, moving: c('br'), layers: 'all', as: 'valley' })],
    say: bi(
      'Положите квадрат золотой стороной вверх, сложите его пополам справа налево и разверните. Складка отметит середину.',
      'Lay the square gold side up, fold it in half from right to left and unfold. The crease marks the middle.',
    ),
    check: bi('Посередине листа идёт вертикальная складка.', 'A vertical crease runs down the middle of the sheet.'),
  },
  {
    do: [valley({ line: O1(P.mid('top'), P.mid('left')), moving: c('tl') })],
    say: bi(
      'Сложите левый верхний угол вниз так, чтобы сгиб прошёл от середины верхнего края к середине левого.',
      'Fold the top left corner down so that the fold runs from the middle of the top edge to the middle of the left edge.',
    ),
    check: bi('Угол лёг на лист чёрным треугольником.', 'The corner lies on the sheet as a black triangle.'),
  },
  {
    do: [valley({ line: O1(P.mid('top'), P.mid('right')), moving: c('tr') })],
    say: bi('Так же сложите правый верхний угол. Верх листа стал острым, как купол шлема.', 'Fold the top right corner in the same way. The top of the sheet is now pointed like the dome of a helmet.'),
    check: bi('Два чёрных треугольника встречаются на вертикальной складке.', 'Two black triangles meet on the vertical crease.'),
  },
  {
    do: [valley({ line: O1(on(c('tl'), P.mid('left'), 0.5), on(c('tl'), P.mid('top'), 0.35)), moving: c('tl') })],
    say: bi(
      'Отогните кончик левого треугольника вверх и наружу косым сгибом. Золотая изнанка покажет левый рог гребня.',
      'Fold the tip of the left triangle up and outwards with a slanting fold. The gold reverse side shows the left horn of the crest.',
    ),
    check: bi('Слева от середины на лбу шлема поднимается золотой рог.', 'A gold horn rises from the forehead of the helmet, left of the middle.'),
    mistakes: [
      {
        do: [valley({ line: O1(on(c('tl'), P.mid('left'), 0.5), on(c('tl'), P.mid('top'), 0.35)), moving: c('tl'), layers: 'all' })],
        why: bi(
          'Сложены все слои, и перегнулся весь шлем. Разверните сгиб и отогните только верхний треугольник.',
          'All the layers were folded, so the whole helmet bent. Undo the fold and fold only the top triangle.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: O1(on(c('tr'), P.mid('right'), 0.5), on(c('tr'), P.mid('top'), 0.35)), moving: c('tr') })],
    say: bi('Так же отогните правый треугольник. Два рога расходятся от середины лба.', 'Fold the right triangle in the same way. The two horns spread out from the middle of the forehead.'),
    check: bi('Золотые рога одинаковы и встречаются в одной точке посередине.', 'The gold horns match and meet at one point in the middle.'),
  },
  {
    do: [valley({ line: O2(c('bl'), P.mid('left')), moving: c('bl'), layers: 'all' })],
    say: bi('Сложите нижний край вверх, к середине листа, всеми слоями.', 'Fold the bottom edge up to the middle of the sheet through all the layers.'),
    check: bi('Нижняя половина закрыта чёрной полосой, край которой лежит у основания рогов.', 'The bottom half is covered by a black band whose edge lies at the foot of the horns.'),
  },
  {
    do: [valley({ line: O2(c('bl'), on(c('bl'), c('tl'), 0.42)), moving: c('bl') })],
    say: bi(
      'Отогните край полосы обратно вниз примерно на сантиметр: появится золотой край козырька.',
      'Fold the edge of the band back down by about a centimetre: the gold edge of the brim appears.',
    ),
    check: bi('Под рогами поперёк шлема идёт золотая полоса.', 'A gold band runs across the helmet below the horns.'),
  },
];

export const tetsuSamurai: ModelDef = {
  id: 'origami.model.tetsu-samurai',
  title: bi('Самурай Тэцу', 'Tetsu the Samurai'),
  blurb: bi(
    'Чёрный шлем самурая с двумя золотыми рогами гребня и золотым козырьком, сложенный из квадрата за семь шагов.',
    'A samurai’s black helmet with two gold crest horns and a gold brim, folded from a square in seven steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Традиционный бумажный шлем кабуто складывают из треугольника; наш начинается с квадрата. Верхние углы сложены к середине, как крыша, а кончики этих треугольников отогнуты наружу косыми сгибами, поэтому золотая изнанка поднимается со лба двумя рогами гребня. Нижний край поднят к середине, и его срез отогнут обратно: так появляется золотой край козырька. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The traditional paper kabuto is folded from a triangle; ours starts from a square. The top corners are folded to the middle like a roof, and the tips of these triangles are folded outwards with slanting folds, so the gold reverse side rises from the forehead as the two horns of the crest. The bottom edge is raised to the middle, and its raw edge is folded back, which gives the gold edge of the brim. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['samurai', 'helmet', 'kabuto', 'colour-change', 'gallery:tetsu-samurai'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.gold', kinds: ['kami', 'duo', 'foil'] },
  difficulty: 1,
  minutes: 6,
  steps: helmet,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.tetsu-samurai */ [[0.0, 0.25], [0.0, 0.5], [0.5, 1.0], [1.0, 0.5], [1.0, 0.25]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.tetsu-samurai.v2',
      title: bi('Самурай Тэцу: шлем с назатыльником', 'Tetsu the Samurai: helmet with neck guard'),
      difficulty: 2,
      minutes: 10,
      note: bi(
        'Тот же шлем, у которого срезан верх купола, а низ сужается, как пластины назатыльника: десять шагов.',
        'The same helmet with a flattened dome and a tapering bottom like the plates of a neck guard: ten steps.',
      ),
      steps: [
        ...helmet,
        {
          do: [mountain({ line: O1(on(P.mid('top'), P.mid('left'), 0.2), on(P.mid('top'), P.mid('right'), 0.2)), moving: P.mid('top'), layers: 'all' })],
          say: bi('Отогните назад верхушку купола, чтобы шлем стал плоским сверху.', 'Fold the top of the dome behind so that the helmet is flat on top.'),
          check: bi('Верх шлема срезан ровной горизонтальной линией.', 'The top of the helmet is cut off with a straight horizontal line.'),
        },
        {
          do: [mountain({ line: O1(row(25, 0.12), row(37, 0)), moving: row(26, 0.002), layers: 'all' })],
          say: bi('Отогните назад левый нижний угол косым сгибом.', 'Fold the bottom left corner behind with a slanting fold.'),
          check: bi('Левый нижний угол срезан наискосок.', 'The bottom left corner is cut off at an angle.'),
          mistakes: [
            {
              do: [mountain({ line: O1(row(25, 0.12), row(37, 0)), moving: row(26, 0.002), layers: { top: 1 } })],
              why: bi(
                'Отогнут только верхний слой, и сзади торчит угол. Разверните сгиб и отогните угол всеми слоями сразу.',
                'Only the top layer was folded, so a corner sticks out at the back. Undo the fold and fold the corner through all the layers at once.',
              ),
            },
          ],
        },
        {
          do: [mountain({ line: O1(row(25, 0.88), row(37, 1)), moving: row(26, 0.998), layers: 'all' })],
          say: bi('Так же срежьте правый нижний угол. Шлем самурая готов.', 'Cut off the bottom right corner in the same way. The samurai’s helmet is finished.'),
          check: bi('Шлем сверху плоский, книзу сужается, а над золотым козырьком стоят золотые рога.', 'The helmet is flat on top and tapers at the bottom, and the gold horns stand above the gold brim.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.tetsu-samurai.v2 */ [[0.0, 0.37], [0.0, 0.5], [0.4, 0.9], [0.6, 0.9], [1.0, 0.5], [1.0, 0.37], [0.88, 0.25], [0.12, 0.25]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const tetsuSamuraiGallery = {
  slug: 'tetsu-samurai',
  name: bi('Самурай Тэцу', 'Tetsu the Samurai'),
  archetype: bi('самурай в рогатом шлеме', 'a samurai in a horned helmet'),
  recognisedBy: bi(
    'Самурая узнают по чёрному шлему с двумя золотыми рогами гребня, которые расходятся со лба, и по золотому краю козырька.',
    'The samurai is recognised by the black helmet with two gold crest horns spreading from the forehead and by the gold edge of the brim.',
  ),
  rightsCheck: bi(
    'Шлем кабуто с рогами гребня — исторический доспех и общественное достояние; последовательность сгибов своя и начинается с квадрата, а имя придумано для курса.',
    'A kabuto with crest horns is historical armour and in the public domain; the folding sequence is our own and starts from a square, and the name was invented for the course.',
  ),
  models: ['origami.model.tetsu-samurai', 'origami.model.tetsu-samurai.v2'],
};
