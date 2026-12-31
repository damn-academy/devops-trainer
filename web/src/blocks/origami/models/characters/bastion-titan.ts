import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Bastion the Titan: a giant robot of our own.
// Recognisable by the boxy navy head with a narrow silver visor slit.
// No film or anime mecha.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const horizontal = L.through(P.mid('left'), P.mid('right'));
const leftSide = (s: number) => L.through(on(c('bl'), c('br'), s), on(c('tl'), c('tr'), s));
const rightSide = (s: number) => L.through(on(c('br'), c('bl'), s), on(c('tr'), c('tl'), s));

const headSteps = [
  {
    do: [foldUnfold({ line: horizontal, moving: c('tl'), layers: 'all', as: 'valley' })],
    say: bi(
      'Положите квадрат серебряной стороной вверх, сложите его пополам снизу вверх и разверните. Складка отметит среднюю линию.',
      'Lay the square silver side up, fold it in half from bottom to top and unfold. The crease marks the middle line.',
    ),
    check: bi('Посередине листа идёт одна горизонтальная складка.', 'One horizontal crease runs across the middle of the sheet.'),
  },
  {
    do: [valley({ line: O2(c('tl'), P.mid('left')), moving: c('tl') })],
    say: bi('Сложите верхний край к средней линии.', 'Fold the top edge down to the middle line.'),
    check: bi('Верхняя половина закрыта тёмно-синей полосой, край которой лежит на средней линии.', 'The top half is covered by a navy band whose edge lies on the middle line.'),
  },
  {
    do: [valley({ line: O2(c('bl'), P.mid('left')), moving: c('bl') })],
    say: bi('Сложите нижний край к средней линии.', 'Fold the bottom edge up to the middle line.'),
    check: bi('Обе полосы встречаются на средней линии, и лист спереди стал тёмно-синим.', 'Both bands meet on the middle line, and the front of the sheet is now navy.'),
  },
  {
    do: [valley({ line: O2(c('tl'), on(c('tl'), c('bl'), 0.46)), moving: c('tl') })],
    say: bi(
      'Отогните край верхней полосы обратно вверх на узкую полоску, шириной в несколько миллиметров.',
      'Fold the edge of the top band back up by a narrow strip a few millimetres wide.',
    ),
    check: bi('Над средней линией видна тонкая серебряная полоска.', 'A thin silver strip shows above the middle line.'),
    mistakes: [
      {
        do: [valley({ line: O2(c('tl'), on(c('tl'), c('bl'), 0.3)), moving: c('tl') })],
        why: bi(
          'Полоска отогнута слишком широкой, и смотровая щель превратилась в широкое окно. Разверните сгиб и отогните край на несколько миллиметров.',
          'The strip is folded back too wide, and the visor slit has become a wide window. Undo the fold and fold the edge back by a few millimetres.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: O2(c('bl'), on(c('bl'), c('tl'), 0.46)), moving: c('bl') })],
    say: bi(
      'Так же отогните край нижней полосы. Две серебряные полоски вместе дают смотровую щель робота.',
      'Fold back the edge of the bottom band in the same way. Together the two silver strips make the robot’s visor slit.',
    ),
    check: bi('Посередине идёт серебряная щель из двух одинаковых полосок.', 'A silver slit made of two equal strips runs across the middle.'),
  },
  {
    do: [mountain({ line: leftSide(0.12), moving: P.mid('left'), layers: 'all' })],
    say: bi('Отогните левый край назад примерно на одну восьмую ширины.', 'Fold the left edge behind by about an eighth of the width.'),
    check: bi('Левый край стал ровным тёмно-синим, щель доходит до него.', 'The left edge is now a straight navy edge, and the slit runs up to it.'),
  },
  {
    do: [mountain({ line: rightSide(0.12), moving: P.mid('right'), layers: 'all' })],
    say: bi('Так же отогните назад правый край.', 'Fold the right edge behind in the same way.'),
    check: bi('Голова стала прямоугольной и шире, чем выше.', 'The head is rectangular now and wider than it is tall.'),
  },
  {
    do: [
      mountain({
        line: O1(on(on(c('bl'), c('br'), 0.12), on(c('tl'), c('tr'), 0.12), 0.67), on(P.frac('left', 3, 4), P.frac('right', 3, 4), 0.2)),
        moving: on(P.frac('left', 3, 4), P.frac('right', 3, 4), 0.13),
        layers: 'all',
      }),
    ],
    say: bi('Отогните назад левый верхний угол небольшим косым сгибом.', 'Fold the top left corner behind with a small slanting fold.'),
    check: bi('Левый верхний угол срезан наискосок.', 'The top left corner is cut off at an angle.'),
  },
  {
    do: [
      mountain({
        line: O1(on(on(c('br'), c('bl'), 0.12), on(c('tr'), c('tl'), 0.12), 0.67), on(P.frac('right', 3, 4), P.frac('left', 3, 4), 0.2)),
        moving: on(P.frac('right', 3, 4), P.frac('left', 3, 4), 0.13),
        layers: 'all',
      }),
    ],
    say: bi('Так же срежьте правый верхний угол. Голова титана готова.', 'Cut off the top right corner in the same way. The titan’s head is finished.'),
    check: bi('Голова прямоугольная, верхние углы срезаны одинаково, посередине идёт серебряная щель.', 'The head is rectangular, the top corners are cut off evenly, and a silver slit runs across the middle.'),
  },
];

export const bastionTitan: ModelDef = {
  id: 'origami.model.bastion-titan',
  title: bi('Титан Бастион', 'Bastion the Titan'),
  blurb: bi(
    'Квадратная голова гигантского робота с узкой серебряной смотровой щелью, сложенная из квадрата за девять шагов.',
    'The boxy head of a giant robot with a narrow silver visor slit, folded from a square in nine steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Голова сложена из «шкафчика»: верхний и нижний края сложены к средней линии, а их срезы отогнуты обратно на узкую полоску, поэтому посередине появляется серебряная смотровая щель. Бока отогнуты назад, чтобы голова стала прямоугольной, а верхние углы срезаны, как у стальной брони. В основной модели нет ни одного сгиба, который нельзя сделать с первого раза. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The head starts from a cupboard fold: the top and bottom edges go to the middle line, and their raw edges are folded back by a narrow strip, so a silver visor slit appears in the middle. The sides are folded behind to make the head rectangular, and the top corners are cut off like steel armour. The main model has no fold that cannot be made on the first try. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['robot', 'mecha', 'giant', 'colour-change', 'gallery:bastion-titan'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.navy', back: 'paper.silver', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 8,
  steps: headSteps,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.bastion-titan */ [[0.12, 0.25], [0.12, 0.67], [0.2, 0.75], [0.8, 0.75], [0.88, 0.67], [0.88, 0.25]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.bastion-titan.v2',
      title: bi('Титан Бастион: голова с челюстью', 'Bastion the Titan: head with a jaw'),
      difficulty: 2,
      minutes: 10,
      note: bi(
        'Та же голова, у которой срезаны и нижние углы, поэтому снизу появляется тяжёлая стальная челюсть: одиннадцать шагов.',
        'The same head with its bottom corners cut off as well, which gives it a heavy steel jaw: eleven steps.',
      ),
      steps: [
        ...headSteps,
        {
          do: [
            mountain({
              line: O1(on(on(c('bl'), c('br'), 0.12), on(c('tl'), c('tr'), 0.12), 0.33), on(P.frac('left', 1, 4), P.frac('right', 1, 4), 0.2)),
              moving: on(P.frac('left', 1, 4), P.frac('right', 1, 4), 0.13),
              layers: 'all',
            }),
          ],
          say: bi('Срежьте назад левый нижний угол таким же косым сгибом, как верхние.', 'Cut the bottom left corner off behind with the same slanting fold as the top ones.'),
          check: bi('Левый нижний угол срезан наискосок.', 'The bottom left corner is cut off at an angle.'),
        },
        {
          do: [
            mountain({
              line: O1(on(on(c('br'), c('bl'), 0.12), on(c('tr'), c('tl'), 0.12), 0.33), on(P.frac('right', 1, 4), P.frac('left', 1, 4), 0.2)),
              moving: on(P.frac('right', 1, 4), P.frac('left', 1, 4), 0.13),
              layers: 'all',
            }),
          ],
          say: bi('Так же срежьте правый нижний угол. Голова с челюстью готова.', 'Cut off the bottom right corner in the same way. The head with a jaw is finished.'),
          check: bi('Все четыре угла срезаны одинаково, и голова похожа на восьмигранную стальную коробку со смотровой щелью.', 'All four corners are cut off evenly, and the head looks like an eight-sided steel box with a visor slit.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.bastion-titan.v2 */ [[0.12, 0.33], [0.12, 0.67], [0.2, 0.75], [0.8, 0.75], [0.88, 0.67], [0.88, 0.33], [0.8, 0.25], [0.2, 0.25]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const bastionTitanGallery = {
  slug: 'bastion-titan',
  name: bi('Титан Бастион', 'Bastion the Titan'),
  archetype: bi('гигантский боевой робот', 'a giant battle robot'),
  recognisedBy: bi(
    'Титана узнают по квадратной тёмно-синей голове с узкой серебряной смотровой щелью и срезанными углами брони.',
    'The titan is recognised by the boxy navy head with a narrow silver visor slit and bevelled armour corners.',
  ),
  rightsCheck: bi(
    'Квадратная голова со смотровой щелью — общий облик роботов в жанре; у Бастиона своя тёмно-сине-серебряная гамма, нет рогов-антенн и эмблем известных роботов, имя придумано для курса.',
    'A boxy head with a visor slit is the common look of genre robots; Bastion has its own navy and silver scheme, no antenna horns or emblems of known robots, and the name was invented for the course.',
  ),
  models: ['origami.model.bastion-titan', 'origami.model.bastion-titan.v2'],
};
