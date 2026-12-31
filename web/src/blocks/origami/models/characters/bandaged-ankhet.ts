import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Ankhet the Bandaged: a mummy from an imaginary desert tomb.
// Recognisable by the tall head wrapped in pale bandages with one dark slit for the eyes,
// never by any film or game mummy: no royal headdress, no named pharaoh, no glowing eyes.

/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const pt = (x: number, y: number) => P.paper(x, y);
/** Where the side edges are folded behind: the head is narrower than it is tall. */
const SIDE = 0.33;
/** The width of each bandage pleat. */
const W = 0.018;
/** The top and bottom edges of the head once the four pleats are made. */
const TOP = 0.728;
const BOT = 0.362;

/**
 * One bandage pleat: the band beyond the line `a` is folded over the face through all the layers,
 * then folded back along the parallel line `b`, so a narrow ridge of bandage stands across the head.
 * `up` says whether the pleat is made in the upper flap.
 */
const pleat = (a: [number, number], up: boolean, say: ReturnType<typeof bi>, check: ReturnType<typeof bi>) => {
  const d = up ? -W : W;
  const mid = (a[0] + a[1]) / 2;
  return {
    do: [
      valley({ line: L.now([0, a[0]], [1, a[1]]), moving: P.now(0.5, mid + (up ? 0.03 : -0.03)), layers: 'all' as const }),
      valley({ line: L.now([0, a[0] + d], [1, a[1] + d]), moving: P.now(0.5, mid + d - (up ? 0.015 : -0.015)), layers: { top: 2 } }),
    ],
    say,
    check,
  };
};

/** The bandaged head: two flaps that stop short of the middle, so a dark slit stays open between them. */
const head = [
  {
    do: [valley({ line: O1(pt(0, 0.8), pt(1, 0.8)), moving: pt(0.5, 1), layers: 'all' })],
    say: bi(
      'Положите квадрат тёмной стороной вверх. Сложите верхний край вниз так, чтобы он остановился выше середины листа на десятую часть стороны. Светлая створка станет верхними витками бинта, а прорезь для глаз окажется выше середины, где у головы глаза.',
      'Lay the square dark side up. Fold the top edge down so that it stops a tenth of the side above the middle of the sheet. The pale flap becomes the upper turns of bandage, and the eye slit will lie above the middle, where a head has its eyes.',
    ),
    check: bi('Светлая створка закрывает верхние две пятых листа, а под её краем видна тёмная сторона.', 'The pale flap covers the top two fifths of the sheet, and the dark side shows below its edge.'),
    mistakes: [
      {
        do: [valley({ line: O1(pt(0, 0.75), pt(1, 0.75)), moving: pt(0.5, 1), layers: 'all' })],
        why: bi(
          'Край створки лёг точно на середину, и прорезь для глаз окажется посередине головы, где она читается как пояс. Разверните сгиб и сложите выше.',
          'The edge of the flap landed exactly on the middle, so the eye slit would lie in the middle of the head, where it reads as a belt. Undo the fold and fold higher.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: O1(pt(0, 0.29), pt(1, 0.29)), moving: pt(0.5, 0), layers: 'all' })],
    say: bi(
      'Сложите нижний край вверх так, чтобы он не дошёл до края верхней створки на ширину спички. Между краями двух створок осталась узкая тёмная прорезь: это глаза мумии в щели между бинтами.',
      'Fold the bottom edge up so that it stops a matchstick\'s width short of the edge of the upper flap. A narrow dark slit remains between the edges of the two flaps: these are the mummy\'s eyes in the gap between the bandages.',
    ),
    check: bi('Тёмная прорезь одинаковой ширины по всей длине и лежит немного выше середины.', 'The dark slit is the same width along its whole length and lies a little above the middle.'),
  },
  pleat(
    [0.72, 0.75],
    true,
    bi(
      'Сделайте на верхней створке первый виток бинта. Сложите верх головы вниз всеми слоями по линии, которая слегка поднимается вправо, а затем отогните его обратно вверх по параллельной линии чуть ниже. Поперёк головы встал узкий валик.',
      'Make the first turn of bandage on the upper flap. Fold the top of the head down through all the layers along a line that rises slightly to the right, then fold it back up along a parallel line a little lower. A narrow ridge now stands across the head.',
    ),
    bi('Поперёк верхней створки идёт узкая складка, немного наискосок.', 'A narrow pleat runs across the upper flap, at a slight slant.'),
  ),
  pleat(
    [0.37, 0.34],
    false,
    bi(
      'Так же сделайте виток на нижней створке, но наклоните линию в другую сторону. Бинты на настоящей мумии лежат неровно, поэтому складки и не должны быть параллельны.',
      'Make a turn of bandage on the lower flap in the same way, but slant the line the other way. The bandages on a real mummy lie unevenly, so the pleats should not be parallel.',
    ),
    bi('На нижней створке появилась складка с наклоном в другую сторону.', 'The lower flap now has a pleat slanting the other way.'),
  ),
  pleat(
    [0.665, 0.65],
    true,
    bi(
      'Сделайте второй виток на верхней створке, ближе к прорези, с лёгким наклоном вниз вправо.',
      'Make a second turn on the upper flap, closer to the slit, slanting slightly down to the right.',
    ),
    bi('Над прорезью лежат два витка бинта под разными углами.', 'Two turns of bandage lie above the slit at different angles.'),
  ),
  pleat(
    [0.49, 0.505],
    false,
    bi(
      'Сделайте второй виток на нижней створке, ближе к прорези. Голова обмотана четырьмя неровными витками.',
      'Make a second turn on the lower flap, closer to the slit. The head is now wrapped in four uneven turns.',
    ),
    bi('Две складки над прорезью и две под ней, все под разными углами.', 'Two pleats above the slit and two below it, all at different angles.'),
  ),
  {
    do: [
      mountain({ line: L.now([SIDE, 0], [SIDE, 1]), moving: P.now(0.01, 0.5), layers: 'all' }),
      mountain({ line: L.now([1 - SIDE, 0], [1 - SIDE, 1]), moving: P.now(0.99, 0.5), layers: 'all' }),
    ],
    say: bi(
      'Отогните назад левый и правый края так, чтобы голова стала чуть выше, чем шире: каждый край уходит назад на треть листа.',
      'Fold the left and right edges behind so that the head becomes a little taller than it is wide: each edge goes behind by a third of the sheet.',
    ),
    check: bi('Голова — светлый прямоугольник в неровных витках бинта, с тёмной прорезью поперёк.', 'The head is a pale rectangle in uneven turns of bandage, with a dark slit across it.'),
  },
];

/** The four corners of the head folded behind: `top` and `bottom` say how deep. */
const corners = (top: number, bottom: number) => [
  {
    do: [
      mountain({ line: L.now([SIDE, TOP - top], [SIDE + top, TOP]), moving: P.now(SIDE + 0.002, TOP - 0.002), layers: 'all' }),
      mountain({ line: L.now([1 - SIDE, TOP - top], [1 - SIDE - top, TOP]), moving: P.now(1 - SIDE - 0.002, TOP - 0.002), layers: 'all' }),
    ],
    say: bi('Отогните назад оба верхних угла головы небольшими косыми сгибами. Макушка скругляется.', 'Fold both top corners of the head behind with small slanting folds. The crown becomes rounded.'),
    check: bi('Оба верхних угла срезаны одинаково.', 'Both top corners are cut off the same way.'),
  },
  {
    do: [
      mountain({ line: L.now([SIDE, BOT + bottom], [SIDE + bottom, BOT]), moving: P.now(SIDE + 0.002, BOT + 0.002), layers: 'all' }),
      mountain({ line: L.now([1 - SIDE, BOT + bottom], [1 - SIDE - bottom, BOT]), moving: P.now(1 - SIDE - 0.002, BOT + 0.002), layers: 'all' }),
    ],
    say: bi(
      bottom > top
        ? 'Отогните назад оба нижних угла глубже, чем верхние. Низ головы сужается в подбородок. Анхет готова.'
        : 'Отогните назад оба нижних угла так же, как верхние. Анхет готова: светлая голова в бинтах и тёмная прорезь для глаз.',
      bottom > top
        ? 'Fold both bottom corners behind, deeper than the top ones. The bottom of the head narrows into a chin. Ankhet is finished.'
        : 'Fold both bottom corners behind like the top ones. Ankhet is finished: a pale bandaged head with a dark slit for the eyes.',
    ),
    check: bi(
      'Вытянутая светлая голова со скруглёнными углами, а поперёк неё тёмная прорезь для глаз.',
      'A tall pale head with rounded corners, and a dark slit for the eyes across it.',
    ),
  },
];

export const bandagedAnkhet: ModelDef = {
  id: 'origami.model.bandaged-ankhet',
  title: bi('Анхет Забинтованная: голова', 'Ankhet the Bandaged: head'),
  blurb: bi(
    'Голова мумии в неровных светлых витках бинта с тёмной прорезью для глаз, сложенная из квадрата за девять шагов.',
    'A mummy head in uneven turns of pale bandage with a dark slit for the eyes, folded from a square in nine steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Голова сложена из двух створок, которые не доходят до середины листа, поэтому между их краями остаётся узкая полоса тёмной стороны бумаги: это прорезь для глаз между витками бинта. Четыре узкие складки поперёк створок, сделанные под разными углами, изображают неровные витки бинта. Боковые края уходят назад глубже четверти листа, и голова становится чуть выше, чем шире, а отогнутые назад углы скругляют её. В первой версии края створок отгибались обратно полосками, но у такой полоски наружу выходит тёмная сторона, и вместо узкой прорези получалась широкая тёмная лента; во втором проходе створки просто не доводятся до середины; но с одной полосой голова походила на подарочную коробку, поэтому в третьем проходе добавлены складки-витки, а результат проверен рендером настоящего движка. Узнаваемость держится на светлой голове в неровных витках с одной тёмной прорезью. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском. В третьем проходе прорезь поднята выше середины, где у головы глаза, а углы отогнуты глубже, особенно снизу, потому что слепой зритель принял прямоугольник с прорезью посередине за полосатую коробку или торт. In the third pass the slit was raised above the middle, where a head has its eyes, and the corners were folded behind further, especially at the bottom, because a blind viewer took the rectangle with a slit across its middle for a striped box or a cake.',
    'The head is made from two flaps that stop short of the middle of the sheet, so a narrow band of the dark side of the paper stays open between their edges: this is the eye slit between turns of bandage. Four narrow pleats across the flaps, made at different angles, show the uneven turns of bandage. The side edges go behind by more than a quarter of the sheet, which makes the head a little taller than it is wide, and the corners folded behind round it off. In the first version the edges of the flaps were folded back as strips, but such a strip shows its dark side, and the result was a wide dark band instead of a narrow slit; the second pass simply stops the flaps short of the middle; with a single band, however, the head looked like a gift box, so the third pass added the pleats as turns of bandage, and the result was checked on a render of the real engine. The character is recognised by the pale head in uneven turns with one dark slit. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['mummy', 'bandages', 'colour-change', 'gallery:bandaged-ankhet'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.ivory', back: 'paper.brown', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [...head, ...corners(0.055, 0.09)],
  alternatives: [
    {
      id: 'origami.model.bandaged-ankhet.v2',
      title: bi('Анхет Забинтованная: голова с подбородком', 'Ankhet the Bandaged: head with a chin'),
      blurb: bi(
        'Та же мумия, у которой голова сужается книзу в подбородок, как у настоящего лица, сложенная за девять шагов.',
        'The same mummy with the head narrowing into a chin at the bottom, as on a real face, folded in nine steps.',
      ),
      note: bi(
        'Нижние углы отгибаются назад глубже верхних, поэтому голова сужается к подбородку, а прорезь оказывается выше середины видимой части.',
        'The bottom corners are folded behind deeper than the top ones, so the head narrows towards the chin and the slit sits above the middle of what is visible.',
      ),
      difficulty: 2,
      minutes: 10,
      steps: [...head, ...corners(0.04, 0.12)],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.bandaged-ankhet.v2 */ [[0.33,0.482],[0.45,0.362],[0.55,0.362],[0.67,0.482],[0.67,0.688],[0.63,0.728],[0.37,0.728],[0.33,0.688]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.bandaged-ankhet */ [[0.33,0.452],[0.42,0.362],[0.58,0.362],[0.67,0.452],[0.67,0.673],[0.615,0.728],[0.385,0.728],[0.33,0.673]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const bandagedAnkhetGallery = {
  slug: 'bandaged-ankhet',
  name: bi('Анхет Забинтованная', 'Ankhet the Bandaged'),
  archetype: bi('мумия в бинтах', 'a mummy in bandages'),
  recognisedBy: bi(
    'Мумию узнают по голове, обмотанной неровными витками светлых бинтов, и одной тёмной прорези для глаз между витками.',
    'The mummy is recognised by the head wrapped in uneven turns of pale bandage and a single dark slit for the eyes between the turns.',
  ),
  rightsCheck: bi(
    'Голова в бинтах — общий образ мумии; у Анхет нет царского убора, светящихся глаз и примет какой-либо мумии из фильмов и игр, а имя придумано для курса.',
    'A bandaged head is the common image of a mummy; Ankhet has no royal headdress, no glowing eyes and no feature of any mummy from films or games, and the name was invented for the course.',
  ),
  models: ['origami.model.bandaged-ankhet', 'origami.model.bandaged-ankhet.v2'],
};
