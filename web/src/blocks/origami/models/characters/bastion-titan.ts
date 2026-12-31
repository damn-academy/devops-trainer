import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, use, insideReverse } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Bastion the Titan: a giant robot of our own.
// The main model is a full figure from the bird base: broad pointed shoulders,
// two raised arms, a flat-topped head and two legs set wide apart. The alternatives are the boxy navy
// head with a narrow silver visor slit. No film or anime mecha.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const horizontal = L.through(P.mid('left'), P.mid('right'));
const leftSide = (s: number) => L.through(on(c('bl'), c('br'), s), on(c('tl'), c('tr'), s));
const rightSide = (s: number) => L.through(on(c('br'), c('bl'), s), on(c('tr'), c('tl'), s));

/** A segment in the frame of the bird base: open end down, the bottom point at (0.25, -0.1), the side corners at y = 0.4. */
const seg = (a: [number, number], b: [number, number]) => L.now(a, b);
/** The direction of the leg creases: 77.5° from the horizontal, so each leg swings out by 25°. */
const LEG: [number, number] = [0.216, 0.976];

const figureSteps = [
  use('origami.base.bird'),
  {
    do: [insideReverse({ line: seg([0.25, 0.3], [0.25 + LEG[0], 0.3 + LEG[1]]), moving: c('bl') })],
    say: bi(
      'Поверните птичью базовую форму разрезом вниз. Внизу лежат две узкие ножки, одна поверх другой. Отведите переднюю ножку влево внутренним обратным сгибом: раскройте слои и вдавите ножку между ними по косой линии, которая идёт от развилки вверх и немного вправо.',
      'Turn the bird base with the split end down. Two narrow legs lie at the bottom, one on top of the other. Swing the front leg to the left with an inside reverse fold: open the layers and push the leg in between them along a slanting line that runs from the fork upwards and slightly to the right.',
    ),
    check: bi('Передняя ножка отошла влево и смотрит вниз наискосок.', 'The front leg has moved to the left and points down at a slant.'),
  },
  {
    do: [insideReverse({ line: seg([0.25, 0.3], [0.25 - LEG[0], 0.3 + LEG[1]]), moving: c('tr') })],
    say: bi('Так же отведите вправо заднюю ножку. Титан встал, широко расставив ноги.', 'Swing the back leg to the right in the same way. The titan now stands with its legs set wide apart.'),
    check: bi('Ноги расходятся от развилки одинаково, а между ними видна щель.', 'The legs spread equally from the fork, with a gap between them.'),
  },
  {
    do: [
      valley({ line: seg([0.04, 0.4], [0.46, 0.4]), moving: c('tl'), layers: { top: 1 } }),
      mountain({ line: seg([0.04, 0.4], [0.46, 0.4]), moving: c('br'), layers: { bottom: 1 } }),
    ],
    say: bi(
      'Опустите передний длинный клапан вниз по линии между боковыми углами, а задний клапан так же опустите назад. Боковые углы станут широкими плечами.',
      'Fold the front long flap down along the line between the side corners, and fold the back flap down behind in the same way. The side corners become broad shoulders.',
    ),
    check: bi('Над плечами остался невысокий треугольник, а длинные клапаны свисают вниз между ног.', 'A low triangle remains above the shoulders, and the long flaps hang down between the legs.'),
  },
  {
    do: [
      valley({ line: seg([0, 0.14], [0.46, 0.33]), moving: c('tl'), layers: { top: 1 } }),
      mountain({ line: seg([0.5, 0.14], [0.04, 0.33]), moving: c('br'), layers: { bottom: 1 } }),
    ],
    say: bi(
      'Поднимите передний клапан вверх и влево косым сгибом, который идёт от левого края у пояса вверх вправо и не доходит до плеч. Кончик клапана выйдет над левым плечом: это рука. Задний клапан поднимите так же назад и вправо, это вторая рука.',
      'Fold the front flap up and to the left with a slanting fold that runs from the left side at the waist up to the right and stays below the shoulders. The tip of the flap comes out above the left shoulder: this is an arm. Fold the back flap up behind and to the right in the same way for the second arm.',
    ),
    check: bi('Обе руки подняты, их кончики торчат над плечами по обе стороны от верхнего угла.', 'Both arms are raised, and their tips stick out above the shoulders on either side of the top point.'),
    mistakes: [
      {
        do: [valley({ line: seg([0, 0.12], [0.45, 0.62]), moving: c('tl'), layers: { top: 1 } })],
        why: bi(
          'Сгиб прошёл через плечи, и вместе с рукой поднялась половина корпуса. Разверните сгиб и ведите его ниже, чтобы он не задевал линию плеч.',
          'The fold crossed the shoulders, and half of the body came up with the arm. Undo the fold and make it lower, so that it does not touch the shoulder line.',
        ),
      },
    ],
  },
  {
    do: [mountain({ line: seg([0, 0.54], [0.5, 0.54]), moving: P.now(0.25, 0.59), layers: 'all' })],
    say: bi(
      'Отогните верхний угол назад по горизонтали всеми слоями, чтобы голова между руками стала плоской сверху, как у робота. Титан в полный рост готов.',
      'Fold the top point behind along a horizontal line through all the layers, so that the head between the arms becomes flat on top, like a robot\'s. The full-figure titan is finished.',
    ),
    check: bi(
      'У титана плоская квадратная голова, широкие плечи, поднятые руки и широко расставленные ноги.',
      'The titan has a flat square head, broad shoulders, raised arms and legs set wide apart.',
    ),
  },
];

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
    'Гигантский боевой робот в полный рост, с плоской головой, широкими плечами, поднятыми руками и широко расставленными ногами, сложенный из птичьей базовой формы.',
    'A full-figure giant battle robot with a flat head, broad shoulders, raised arms and legs set wide apart, folded from the bird base.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Основная модель — фигура в полный рост из птичьей базовой формы. Две узкие ножки разведены внутренними обратными сгибами, длинные клапаны опущены, и боковые углы становятся плечами, а затем каждый клапан поднят косым сгибом в сторону, так что его кончик выходит над плечом поднятой рукой. Последний сгиб делает плоской голову, которая остаётся между руками. Раньше основной моделью была голова, и слепой зритель увидел в ней кошелёк, а прежняя фигура из первой сборки читалась как бесформенный многоугольник, поэтому во втором проходе фигура построена заново, а в третьем у неё появились руки, без которых она походила на ракету. Голова осталась во второй и третьей версиях. Она сложена из «шкафчика»: верхний и нижний края сложены к средней линии, а их срезы отогнуты обратно на узкую полоску, поэтому посередине появляется серебряная смотровая щель. Бока отогнуты назад, чтобы голова стала прямоугольной, а верхние углы срезаны, как у стальной брони. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The main model is a full figure from the bird base. The two narrow legs are swung apart with inside reverse folds, and the long flaps are folded down, so the side corners become the shoulders; each flap is then raised to one side with a slanting fold, so its tip comes out above a shoulder as a raised arm. The last fold makes the head between the arms flat on top. The head used to be the main model, and a blind viewer saw a wallet in it, while the earlier figure from the first build read as a shapeless polygon, so the second pass built the figure anew, and the third pass gave it arms, without which it looked like a rocket. The head remains as the second and third versions. It starts from a cupboard fold: the top and bottom edges go to the middle line, and their raw edges are folded back by a narrow strip, so a silver visor slit appears in the middle. The sides are folded behind to make the head rectangular, and the top corners are cut off like steel armour. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['robot', 'mecha', 'giant', 'colour-change', 'gallery:bastion-titan'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: ['origami.base.bird'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.navy', back: 'paper.silver', kinds: ['kami', 'foil'] },
  difficulty: 3,
  minutes: 20,
  steps: figureSteps,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.bastion-titan */ [[0.0429, 0.3964], [0.1616, 0.11], [0.0797, -0.0659], [0.1918, 0.037], [0.2362, 0.2376], [0.25, 0.2433], [0.2638, 0.2376], [0.3082, 0.037], [0.4203, -0.0659], [0.3384, 0.11], [0.4571, 0.3964], [0.4556, 0.4], [0.4552, 0.4], [0.4897, 0.4839], [0.4049, 0.4486], [0.3136, 0.54], [0.1864, 0.54], [0.0951, 0.4486], [0.0103, 0.4839], [0.0448, 0.4], [0.0444, 0.4]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.bastion-titan.v2',
      title: bi('Титан Бастион: голова', 'Bastion the Titan: head'),
      difficulty: 1,
      minutes: 8,
      note: bi(
        'Простая версия: квадратная тёмно-синяя голова титана с узкой серебряной смотровой щелью и срезанными верхними углами, девять шагов.',
        'The simple version: the titan\'s boxy navy head with a narrow silver visor slit and bevelled top corners, nine steps.',
      ),
      steps: headSteps,
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.bastion-titan.v2 */ [[0.12, 0.25], [0.88, 0.25], [0.88, 0.67], [0.8, 0.75], [0.2, 0.75], [0.12, 0.67]], tol: 0.01 } },
    },
    {
      id: 'origami.model.bastion-titan.v3',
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
      expect: { flat: { silhouette: /* sil:origami.model.bastion-titan.v3 */ [[0.88, 0.67], [0.8, 0.75], [0.2, 0.75], [0.12, 0.67], [0.12, 0.33], [0.2, 0.25], [0.8, 0.25], [0.88, 0.33]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const bastionTitanGallery = {
  slug: 'bastion-titan',
  name: bi('Титан Бастион', 'Bastion the Titan'),
  archetype: bi('гигантский боевой робот', 'a giant battle robot'),
  recognisedBy: bi(
    'Титана в полный рост узнают по плоской квадратной голове, широким плечам, поднятым рукам и широко расставленным ногам, а голову титана — по узкой серебряной смотровой щели и срезанным углам брони.',
    'The full-figure titan is recognised by its flat square head, broad shoulders, raised arms and legs set wide apart, and the titan\'s head by the narrow silver visor slit and bevelled armour corners.',
  ),
  rightsCheck: bi(
    'Квадратная голова со смотровой щелью — общий облик роботов в жанре; у Бастиона своя тёмно-сине-серебряная гамма, нет рогов-антенн и эмблем известных роботов, имя придумано для курса.',
    'A boxy head with a visor slit is the common look of genre robots; Bastion has its own navy and silver scheme, no antenna horns or emblems of known robots, and the name was invented for the course.',
  ),
  models: ['origami.model.bastion-titan', 'origami.model.bastion-titan.v2', 'origami.model.bastion-titan.v3'],
};
