import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Sheet ghost: a white sheet with two dark eye holes. The eyes are the uncovered dark side of the
// paper: a horizontal slit closed at both ends by the side flaps and split in the middle by the
// folded-down point of the head.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const lf = (t: number) => on(c('bl'), c('tl'), t);
const bt = (t: number) => on(c('bl'), c('br'), t);
const tp = (t: number) => on(c('tl'), c('tr'), t);
/** Paper point at x across and y up the unfolded sheet. */
const V = (x: number, y: number) => on(bt(x), tp(x), y);

interface Shape { tipY: number; hem: number; angry: boolean }

function ghostSteps(s: Shape) {
  const top = 0.5;
  const bot = 0.42;
  const side = 0.15;
  const gd = 0.25;
  const hT = (1 + top) / 2;
  const h = (hT + s.tipY) / 2;
  return [
    {
      do: [valley({ line: O2(c('tl'), lf(top)), moving: c('tl') })],
      say: bi(
        'Положите квадрат чёрной стороной вверх. Сложите верхний край вниз до середины листа: верх станет белым.',
        'Lay the square black side up. Fold the top edge down to the middle of the sheet: the upper part turns white.',
      ),
      check: bi('Верхняя половина белая, нижняя чёрная.', 'The upper half is white and the lower half is black.'),
    },
    {
      do: [valley({ line: O2(c('bl'), lf(bot)), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Сложите нижний край вверх, но не до середины: между ним и верхней белой частью должна остаться чёрная полоска шириной примерно в двенадцатую часть листа. Из этой полоски получатся глаза.',
        'Fold the bottom edge up, but not as far as the middle: a black strip about one twelfth of the sheet wide must stay between it and the white upper part. The eyes come from this strip.',
      ),
      check: bi(
        'Лист белый, только поперёк него, чуть ниже середины, тянется узкая чёрная полоска от края до края.',
        'The sheet is white except for a narrow black strip running across it from edge to edge, just below the middle.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(c('bl'), lf(top)), moving: c('bl'), layers: 'all' })],
          why: bi(
            'Нижний край довели до самой середины, и чёрная полоска исчезла: глаз не будет. Разверните сгиб и оставьте зазор.',
            'The bottom edge went all the way to the middle, so the black strip disappeared and there will be no eyes. Unfold and leave a gap.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.through(bt(side), tp(side)), moving: lf(0.5), layers: 'all' })],
      say: bi(
        'Сложите левый край вперёд по вертикальной линии примерно в седьмой части ширины от края. Отворот закроет левый конец чёрной полоски.',
        'Fold the left edge forwards along a vertical line about one seventh of the width in from the edge. The flap covers the left end of the black strip.',
      ),
      check: bi('Чёрная полоска теперь начинается не от края, а от белого отворота.', 'The black strip now starts at the white flap instead of at the edge.'),
    },
    {
      do: [valley({ line: L.through(bt(1 - side), tp(1 - side)), moving: on(c('br'), c('tr'), 0.5), layers: 'all' })],
      say: bi(
        'Так же сложите правый край. Чёрная полоска оказалась со всех сторон окружена белым.',
        'Fold the right edge in the same way. The black strip is now surrounded by white on all sides.',
      ),
      check: bi('Посередине белого прямоугольника лежит закрытая чёрная полоска.', 'A closed black strip lies in the middle of the white rectangle.'),
    },
    {
      do: [mountain({ line: L.through(V(0.5, hT), V(0.5 - gd, hT - gd)), moving: V(side + 0.01, hT - 0.01), layers: 'all' })],
      say: bi(
        'Отогните левый верхний угол назад по линии, которая идёт от середины верхнего края вниз под углом 45 градусов. Верх фигуры станет скатом.',
        'Fold the upper left corner behind along a line that runs down from the middle of the top edge at 45 degrees. The top of the figure becomes a slope.',
      ),
      check: bi('Слева верх срезан наискось, чёрная полоска не задета.', 'The top left is cut off diagonally, and the black strip is untouched.'),
    },
    {
      do: [mountain({ line: L.through(V(0.5, hT), V(0.5 + gd, hT - gd)), moving: V(1 - side - 0.01, hT - 0.01), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый верхний угол. Сверху получился острый угол, как у крыши.',
        'Fold the upper right corner behind in the same way. The top now ends in a point, like a roof.',
      ),
      check: bi('Фигура похожа на домик с чёрной полоской посередине.', 'The figure looks like a little house with a black strip across the middle.'),
    },
    {
      do: [valley({ line: L.through(V(0.4, h), V(0.6, h)), moving: V(0.5, hT - 0.005), layers: 'all' })],
      say: s.angry
        ? bi(
            'Сложите острый верх вниз по горизонтальной линии так, чтобы его кончик ушёл заметно ниже чёрной полоски. Белый треугольник разрежет полоску на два скошенных глаза, и привидение нахмурится.',
            'Fold the pointed top down along a horizontal line so that its tip goes well below the black strip. The white triangle cuts the strip into two slanted eyes, and the ghost frowns.',
          )
        : bi(
            'Сложите острый верх вниз по горизонтальной линии так, чтобы его кончик ушёл чуть ниже чёрной полоски. Белый треугольник разделит полоску на два глаза, а верх головы станет плоским.',
            'Fold the pointed top down along a horizontal line so that its tip goes just below the black strip. The white triangle divides the strip into two eyes, and the top of the head becomes flat.',
          ),
      check: bi(
        'На белой фигуре два отдельных чёрных глаза, между ними белый клин.',
        'The white figure has two separate black eyes with a white wedge between them.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.through(V(0.4, (hT + 0.47) / 2), V(0.6, (hT + 0.47) / 2)), moving: V(0.5, hT - 0.005), layers: 'all' })],
          why: bi(
            'Кончик не дошёл до низа полоски, и глаза остались соединены. Сложите верх ниже.',
            'The tip did not reach the bottom of the strip, so the eyes are still joined. Fold the top lower.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: L.through(V(side, bot / 2 + s.hem), V(side + s.hem, bot / 2)), moving: V(side + 0.005, bot / 2 + 0.005), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол. Подол простыни скруглится.',
        'Fold the lower left corner behind. The hem of the sheet becomes rounder.',
      ),
      check: bi('Левый нижний угол срезан наискось.', 'The lower left corner is cut off diagonally.'),
    },
    {
      do: [mountain({ line: L.through(V(1 - side, bot / 2 + s.hem), V(1 - side - s.hem, bot / 2)), moving: V(1 - side - 0.005, bot / 2 + 0.005), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний угол. Привидение в белой простыне готово.',
        'Fold the lower right corner behind in the same way. The ghost in its white sheet is finished.',
      ),
      check: bi(
        'Белая фигура с двумя чёрными глазами и скруглённым подолом.',
        'A white figure with two black eyes and a rounded hem.',
      ),
    },
  ];
}

export const ghost: ModelDef = {
  id: 'origami.model.ghost',
  title: bi('Привидение-простыня', 'Sheet ghost'),
  blurb: bi(
    'Белое привидение с двумя тёмными глазами: глаза получаются из чёрной стороны бумаги, которую не закрыли сгибы.',
    'A white ghost with two dark eyes: the eyes are the black side of the paper left uncovered by the folds.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж общий, схема придумана для курса damn.academy.', 'The character is generic; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Глаза в этой схеме ничем не нарисованы: это открытый участок чёрной стороны листа. Верхний и нижний края, сложенные с зазором, оставляют поперёк листа чёрную полоску, боковые отвороты закрывают её концы, а острый верх, сложенный вниз, делит её на два глаза. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'Nothing is drawn for the eyes in this diagram: they are an open patch of the black side of the sheet. The top and bottom edges, folded with a gap, leave a black strip across the sheet, the side flaps close its ends, and the pointed top, folded down, divides it into two eyes. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['ghost', 'halloween', 'eyes', 'colour-change', 'gallery:ghost'],
    occasions: ['party', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami', 'duo'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  steps: ghostSteps({ tipY: 0.4, hem: 0.08, angry: false }),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.ghost */ [[0.15, 0.29], [0.15, 0.4], [0.325, 0.575], [0.675, 0.575], [0.85, 0.4], [0.85, 0.29], [0.77, 0.21], [0.23, 0.21]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.ghost.v2',
      title: bi('Сердитое привидение', 'Grumpy ghost'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Острый верх уходит ниже, поэтому глаза становятся скошенными треугольниками и привидение хмурится; подол срезан сильнее.',
        'The pointed top goes lower, so the eyes become slanted triangles and the ghost frowns; the hem is cut off more.',
      ),
      steps: [
        {
          do: [foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: c('br'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите квадрат чёрной стороной вверх, сложите его пополам справа налево и разверните. По вертикальной складке потом удобно отмерить середину верхнего края.',
            'Lay the square black side up, fold it in half from right to left and unfold. The vertical crease later marks the middle of the top edge.',
          ),
          check: bi('Посередине листа идёт одна вертикальная складка.', 'One vertical crease runs down the middle of the sheet.'),
        },
        ...ghostSteps({ tipY: 0.37, hem: 0.12, angry: true }),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.ghost.v2 */ [[0.15, 0.33], [0.15, 0.4], [0.31, 0.56], [0.69, 0.56], [0.85, 0.4], [0.85, 0.33], [0.73, 0.21], [0.27, 0.21]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const ghostGallery = {
  slug: 'ghost',
  name: bi('Привидение', 'Ghost'),
  archetype: bi('привидение в белой простыне', 'a ghost in a white sheet'),
  recognisedBy: bi(
    'Привидение узнают по белой фигуре-простыне без рук и двум тёмным глазам.',
    'The ghost is recognised by the white sheet-like figure without arms and its two dark eyes.',
  ),
  rightsCheck: bi(
    'Привидение в простыне — общий образ; силуэт не повторяет ни одного персонажа из фильмов, игр или мультфильмов.',
    'The sheet ghost is a shared image; the silhouette copies no character from films, games or cartoons.',
  ),
  models: ['origami.model.ghost', 'origami.model.ghost.v2'],
};
