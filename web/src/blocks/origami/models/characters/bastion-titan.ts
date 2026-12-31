import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
import { O1, O2, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Bastion the Titan: a giant robot of our own.
// Recognisable by the boxy navy head with a narrow silver visor slit (main model and the jaw
// version); the third version is the whole titan with arms and a leg.
// No film or anime mecha.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const X = P.center();
/** A point of a corner flap right next to its corner: selects that flap alone. */
const tip = (k: 'bl' | 'br' | 'tl' | 'tr') => on(c(k), X, 0.02);
/** The fold line across the half-diagonal from the centre towards `q`, at fraction `s` of it. */
const across = (q: Pt, s: number) => O4(on(X, q, s), L.through(X, on(X, q, 0.3)));
const diagonal = L.through(c('bl'), c('tr'));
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
    category: 'characters',
    tags: ['robot', 'mecha', 'giant', 'colour-change', 'gallery:bastion-titan'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.navy', back: 'paper.silver', kinds: ['kami', 'duo', 'foil'] },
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
          mistakes: [
            {
              do: [
                mountain({
                  line: O1(on(on(c('bl'), c('br'), 0.12), on(c('tl'), c('tr'), 0.12), 0.33), on(P.frac('left', 1, 4), P.frac('right', 1, 4), 0.2)),
                  moving: on(P.frac('left', 1, 4), P.frac('right', 1, 4), 0.13),
                  layers: { top: 1 },
                }),
              ],
              why: bi(
                'Отогнут только верхний слой, и сзади торчит угол. Разверните сгиб и отогните угол всеми слоями сразу.',
                'Only the top layer was folded, so a corner sticks out at the back. Undo the fold and fold the corner through all the layers at once.',
              ),
            },
          ],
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
    {
      id: 'origami.model.bastion-titan.v3',
      title: bi('Титан Бастион в полный рост', 'Bastion the Titan, full figure'),
      difficulty: 3,
      minutes: 25,
      note: bi(
        'Титан целиком: квадратный корпус, голова с двумя огнями-глазами, руки с серебряными кулаками и нога с серебряной стопой. Двадцать шагов, из них половина требует точной отмерки.',
        'The whole titan: a boxy body, a head with two eye lights, arms with silver fists and a leg with a silver foot. Twenty steps, half of which need precise measuring.',
      ),
      steps: [
        {
          do: [foldUnfold({ line: diagonal, moving: c('br'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите квадрат серебряной стороной вверх, сложите его пополам по диагонали и разверните. Складка отметит центр листа.',
            'Lay the square silver side up, fold it in half along a diagonal and unfold. The crease marks the centre of the sheet.',
          ),
          check: bi('Через лист от угла до угла идёт одна складка.', 'One crease runs across the sheet from corner to corner.'),
        },
        {
          do: [valley({ line: O2(c('tl'), X), moving: c('tl') })],
          say: bi('Сложите левый верхний угол точно в центр листа.', 'Fold the top left corner exactly to the centre of the sheet.'),
          check: bi('Кончик угла лежит на складке посередине листа.', 'The tip of the corner lies on the crease in the middle of the sheet.'),
        },
        {
          do: [valley({ line: O2(c('tr'), X), moving: c('tr') })],
          say: bi('Так же сложите в центр правый верхний угол.', 'Fold the top right corner to the centre in the same way.'),
          check: bi('Два тёмно-синих треугольника встречаются в центре вершинами.', 'Two navy triangles meet with their tips at the centre.'),
        },
        {
          do: [valley({ line: O2(c('br'), X), moving: c('br') })],
          say: bi('Сложите в центр правый нижний угол.', 'Fold the bottom right corner to the centre.'),
          check: bi('Три угла сошлись в центре.', 'Three corners meet at the centre.'),
        },
        {
          do: [valley({ line: O2(c('bl'), X), moving: c('bl') })],
          say: bi('Сложите в центр последний угол.', 'Fold the last corner to the centre.'),
          check: bi('Спереди квадрат целиком тёмно-синий, и все четыре угла сошлись в центре.', 'The front of the square is all navy, and all four corners meet at the centre.'),
        },
        {
          do: [rotate({ deg: 45 })],
          say: bi('Поверните квадрат так, чтобы он стоял на стороне.', 'Turn the square so that it stands on a side.'),
        },
        {
          do: [turnOver({ axis: 'vertical' })],
          say: bi(
            'Переверните модель. Гладкая сторона станет корпусом титана, а из четырёх клапанов сзади выйдут голова, руки и нога.',
            'Turn the model over. The smooth side becomes the titan’s body, and the four flaps behind will give the head, the arms and the leg.',
          ),
        },
        {
          do: [mountain({ line: across(c('tr'), 0.42), moving: tip('tr') })],
          say: bi(
            'Найдите сзади верхний клапан и выведите его кончик вверх так, чтобы над корпусом поднялась голова примерно в треть его высоты.',
            'Find the top flap behind and bring its tip up so that a head about a third of the body’s height rises above it.',
          ),
          check: bi('Над верхним краем корпуса стоит тёмно-синий треугольник.', 'A navy triangle stands above the top edge of the body.'),
          mistakes: [
            {
              do: [mountain({ line: across(c('tr'), 0.42), moving: tip('tr'), layers: 'all' })],
              why: bi(
                'Сложены все слои, и назад ушёл верх корпуса. Разверните сгиб и отогните только задний клапан.',
                'All the layers were folded, so the top of the body went behind. Undo the fold and fold only the back flap.',
              ),
            },
          ],
        },
        {
          do: [valley({ line: O2(tip('tr'), on(X, c('tr'), 0.72)), moving: tip('tr') })],
          say: bi(
            'Загните вершину головы вниз примерно на половину её высоты. Серебряный треугольник станет лицевой панелью.',
            'Fold the top of the head down by about half its height. The silver triangle becomes the face panel.',
          ),
          check: bi('На голове лежит серебряный треугольник вершиной вниз, а голова сверху стала плоской.', 'A silver triangle lies on the head, pointing down, and the head is now flat on top.'),
        },
        {
          do: [valley({ line: O2(tip('tr'), on(X, c('tr'), 0.94)), moving: tip('tr') })],
          say: bi(
            'Загните самый кончик серебряного треугольника обратно вверх. Панель разделится на два серебряных огня-глаза.',
            'Fold the very tip of the silver triangle back up. The panel splits into two silver eye lights.',
          ),
          check: bi('На голове видны два серебряных уголка, а между ними маленький тёмно-синий треугольник.', 'Two silver corners show on the head, with a small navy triangle between them.'),
        },
        {
          do: [mountain({ line: across(c('tl'), 0.45), moving: tip('tl') })],
          say: bi('Выведите кончик левого заднего клапана наружу: это левая рука.', 'Bring the tip of the left back flap outwards: this is the left arm.'),
          check: bi('Слева из-за корпуса выступает тёмно-синий треугольник.', 'A navy triangle sticks out from behind the left side of the body.'),
        },
        {
          do: [mountain({ line: across(c('br'), 0.45), moving: tip('br') })],
          say: bi('Так же выведите правую руку.', 'Bring out the right arm in the same way.'),
          check: bi('Руки выступают по бокам одинаково.', 'The arms stick out equally on both sides.'),
        },
        {
          do: [valley({ line: O2(tip('tl'), on(X, c('tl'), 0.84)), moving: tip('tl') })],
          say: bi('Загните кончик левой руки к корпусу, чтобы показался серебряный кулак.', 'Fold the tip of the left arm towards the body so that a silver fist shows.'),
          check: bi('На конце левой руки виден серебряный уголок.', 'A silver corner shows at the end of the left arm.'),
        },
        {
          do: [valley({ line: O2(tip('br'), on(X, c('br'), 0.84)), moving: tip('br') })],
          say: bi('Так же сделайте кулак на правой руке.', 'Make the fist on the right arm in the same way.'),
          check: bi('Оба кулака одинаковы.', 'Both fists are the same size.'),
        },
        {
          do: [mountain({ line: across(c('bl'), 0.45), moving: tip('bl') })],
          say: bi('Выведите нижний клапан вниз: это нога, на которой стоит титан.', 'Bring the bottom flap down: this is the leg the titan stands on.'),
          check: bi('Под корпусом выступает тёмно-синий треугольник.', 'A navy triangle sticks out below the body.'),
        },
        {
          do: [valley({ line: O2(tip('bl'), on(X, c('bl'), 0.84)), moving: tip('bl') })],
          say: bi('Загните кончик ноги вверх, чтобы показалась серебряная стопа.', 'Fold the tip of the leg up so that a silver foot shows.'),
          check: bi('Внизу на ноге виден серебряный уголок.', 'A silver corner shows at the bottom of the leg.'),
        },
        {
          do: [mountain({ line: across(P.mid('top'), 0.92), moving: P.mid('top'), layers: 'all' })],
          say: bi('Отогните назад самый кончик левого плеча, чтобы броня стала гранёной.', 'Fold the very tip of the left shoulder behind so that the armour looks bevelled.'),
          check: bi('Левый верхний угол корпуса чуть срезан.', 'The top left corner of the body is slightly cut off.'),
        },
        {
          do: [mountain({ line: across(P.mid('right'), 0.92), moving: P.mid('right'), layers: 'all' })],
          say: bi('Так же срежьте правое плечо.', 'Cut off the right shoulder in the same way.'),
          check: bi('Оба плеча срезаны одинаково.', 'Both shoulders are cut off evenly.'),
        },
        {
          do: [mountain({ line: across(P.mid('left'), 0.92), moving: P.mid('left'), layers: 'all' })],
          say: bi('Отогните назад кончик левого нижнего угла корпуса.', 'Fold the tip of the bottom left corner of the body behind.'),
          check: bi('Левый нижний угол чуть срезан.', 'The bottom left corner is slightly cut off.'),
        },
        {
          do: [mountain({ line: across(P.mid('bottom'), 0.92), moving: P.mid('bottom'), layers: 'all' })],
          say: bi('Так же срежьте правый нижний угол. Титан в полный рост готов.', 'Cut off the bottom right corner in the same way. The full-figure titan is finished.'),
          check: bi(
            'У гранёного корпуса две руки с серебряными кулаками, нога с серебряной стопой и голова с двумя огнями-глазами.',
            'The bevelled body has two arms with silver fists, a leg with a silver foot and a head with two eye lights.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.bastion-titan.v3 */ [[-0.0728, 0.4364], [-0.0728, 0.5636], [0.1464, 0.7828], [0.1464, 0.797], [0.203, 0.8536], [0.2596, 0.8536], [0.3939, 0.9879], [0.6061, 0.9879], [0.7404, 0.8536], [0.797, 0.8536], [0.8536, 0.797], [0.8536, 0.7828], [1.0728, 0.5636], [1.0728, 0.4364], [0.8536, 0.2172], [0.8536, 0.203], [0.797, 0.1464], [0.7828, 0.1464], [0.5636, -0.0728], [0.4364, -0.0728], [0.2172, 0.1464], [0.203, 0.1464], [0.1464, 0.203], [0.1464, 0.2172]], tol: 0.01 } },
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
  models: ['origami.model.bastion-titan', 'origami.model.bastion-titan.v2', 'origami.model.bastion-titan.v3'],
};
