import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Snowman: the head of a snowman in a black hat and a black scarf, folded from a square
// with the white side up. A generic winter figure.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const lf = (t: number) => on(c('bl'), c('tl'), t);
const rt = (t: number) => on(c('br'), c('tr'), t);
const bt = (t: number) => on(c('bl'), c('br'), t);
const tp = (t: number) => on(c('tl'), c('tr'), t);

interface Shape { side: number; crownL: number; brimL: number; crownR: number; brimR: number }

function snowmanSteps(s: Shape) {
  const hatTo = 0.5;
  const scarfTo = 0.25;
  const chin = 0.25;
  const fl = (1 + hatTo) / 2;
  const sl = scarfTo / 2;
  const L1 = (t: number) => on(bt(s.side), tp(s.side), t);
  const R1 = (t: number) => on(bt(1 - s.side), tp(1 - s.side), t);
  return [
    {
      do: [valley({ line: O2(c('tl'), lf(hatTo)), moving: c('tl'), layers: 'all' })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите верхний край вниз так, чтобы он лёг на середину листа. Чёрная полоса станет шляпой.',
        'Lay the square white side up. Fold the top edge down so that it lies along the middle of the sheet. The black band becomes the hat.',
      ),
      check: bi('Верхняя половина листа чёрная, нижняя белая.', 'The upper half of the sheet is black and the lower half is white.'),
    },
    {
      do: [valley({ line: O2(c('bl'), lf(scarfTo)), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Сложите нижний край вверх так, чтобы он лёг на четверть высоты листа. Узкая чёрная полоса внизу станет шарфом.',
        'Fold the bottom edge up so that it lies a quarter of the way up the sheet. The narrow black band at the bottom becomes the scarf.',
      ),
      check: bi(
        'Между чёрной шляпой и чёрным шарфом осталась широкая белая полоса лица.',
        'A wide white band of the face remains between the black hat and the black scarf.',
      ),
    },
    {
      do: [mountain({ line: L.through(bt(s.side), tp(s.side)), moving: lf(0.5), layers: 'all' })],
      say: bi(
        'Отогните левый край назад по вертикальной линии примерно в пятой части ширины от края.',
        'Fold the left edge behind along a vertical line about one fifth of the width in from the edge.',
      ),
      check: bi('Слева лист стал уже, отогнутая полоса спрятана сзади.', 'The sheet is narrower on the left, and the folded strip is hidden behind.'),
    },
    {
      do: [mountain({ line: L.through(bt(1 - s.side), tp(1 - s.side)), moving: rt(0.5), layers: 'all' })],
      say: bi('Так же отогните назад правый край.', 'Fold the right edge behind in the same way.'),
      check: bi('Фигура симметрична и вытянута вверх.', 'The figure is symmetrical and taller than it is wide.'),
    },
    {
      do: [mountain({ line: O1(L1(s.brimL), on(L1(fl), R1(fl), s.crownL)), moving: L1(fl), layers: 'all' })],
      say: bi(
        'Отогните назад левый верхний угол шляпы по косой линии от левого края, чуть выше нижней кромки шляпы, к верхнему краю. Шляпа сузится кверху.',
        'Fold the upper left corner of the hat behind along a slanted line from the left edge, just above the lower edge of the hat, to the top edge. The hat narrows towards the top.',
      ),
      check: bi('Левый бок шляпы стал скошенным, у её нижней кромки остались поля.', 'The left side of the hat now slopes, and a brim remains at its lower edge.'),
    },
    {
      do: [mountain({ line: O1(R1(s.brimR), on(R1(fl), L1(fl), s.crownR)), moving: R1(fl), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний угол шляпы.', 'Fold the upper right corner of the hat behind in the same way.'),
      check: bi('Шляпа похожа на ведро: сверху уже, снизу шире.', 'The hat looks like a bucket: narrower at the top and wider at the bottom.'),
    },
    {
      do: [mountain({ line: O1(L1(hatTo - 0.04), on(L1(sl), R1(sl), chin)), moving: L1(sl), layers: 'all' })],
      say: bi(
        'Отогните назад левый нижний угол по косой линии от левого края у нижней кромки шляпы к нижнему краю. Голова снеговика станет круглее.',
        'Fold the lower left corner behind along a slanted line from the left edge at the lower edge of the hat to the bottom edge. The snowman’s head becomes rounder.',
      ),
      check: bi('Левая щека скошена книзу, шарф стал уже.', 'The left cheek slopes inwards towards the bottom, and the scarf is narrower.'),
    },
    {
      do: [mountain({ line: O1(R1(hatTo - 0.04), on(R1(sl), L1(sl), chin)), moving: R1(sl), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый нижний угол. Голова снеговика в шляпе и шарфе готова.',
        'Fold the lower right corner behind in the same way. The snowman’s head with its hat and scarf is finished.',
      ),
      check: bi(
        'Сверху чёрная шляпа с полями, посередине белое лицо, внизу чёрный шарф.',
        'A black hat with a brim is on top, the white face is in the middle and the black scarf is at the bottom.',
      ),
    },
  ];
}

export const snowman: ModelDef = {
  id: 'origami.model.snowman',
  title: bi('Снеговик: голова', 'Snowman: head'),
  blurb: bi(
    'Голова снеговика в чёрной шляпе-ведре и чёрном шарфе: восемь простых сгибов вперёд и назад.',
    'A snowman’s head in a black bucket hat and a black scarf: eight simple folds forwards and backwards.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж общий для зимних праздников, схема придумана для курса damn.academy.', 'The character belongs to winter holidays in general; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схема собрана из двух полос смены цвета: верхний край даёт шляпу, нижний даёт шарф, а между ними остаётся белое лицо. Боковые отгибы назад сужают фигуру, скошенные углы сверху превращают полосу в шляпу-ведро, а скошенные углы снизу округляют голову. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram is built from two colour-change bands: the top edge gives the hat, the bottom edge gives the scarf, and the white face stays between them. Side folds behind narrow the figure, slanted corners at the top turn the band into a bucket hat, and slanted corners at the bottom round off the head. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['snowman', 'winter', 'new-year', 'hat', 'colour-change', 'gallery:snowman'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 6,
  steps: snowmanSteps({ side: 0.22, crownL: 0.35, brimL: 0.58, crownR: 0.35, brimR: 0.58 }),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.snowman */ [[0.22, 0.58], [0.416, 0.75], [0.584, 0.75], [0.78, 0.58], [0.78, 0.46], [0.64, 0.125], [0.36, 0.125], [0.22, 0.46]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.snowman.v2',
      title: bi('Снеговик: ведро набекрень', 'Snowman: tilted bucket'),
      difficulty: 2,
      minutes: 8,
      note: bi(
        'Те же сгибы, но левый и правый углы шляпы отогнуты по-разному, и ведро сидит набекрень.',
        'The same folds, but the left and right corners of the hat are folded differently, so the bucket sits at a jaunty angle.',
      ),
      steps: [
        {
          do: [foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: c('br'), layers: 'all', as: 'valley' })],
          say: bi(
            'Положите квадрат белой стороной вверх, сложите его пополам справа налево и разверните. Вертикальная складка поможет отогнуть бока одинаково.',
            'Lay the square white side up, fold it in half from right to left and unfold. The vertical crease helps fold the sides evenly.',
          ),
          check: bi('Посередине листа идёт одна вертикальная складка.', 'One vertical crease runs down the middle of the sheet.'),
        },
        ...snowmanSteps({ side: 0.22, crownL: 0.42, brimL: 0.62, crownR: 0.2, brimR: 0.55 }),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.snowman.v2 */ [[0.22, 0.62], [0.4552, 0.75], [0.668, 0.75], [0.78, 0.55], [0.78, 0.46], [0.64, 0.125], [0.36, 0.125], [0.22, 0.46]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const snowmanGallery = {
  slug: 'snowman',
  name: bi('Снеговик', 'Snowman'),
  archetype: bi('снеговик в шляпе-ведре', 'a snowman in a bucket hat'),
  recognisedBy: bi(
    'Снеговика узнают по белому круглому лицу между чёрной шляпой-ведром и чёрным шарфом.',
    'The snowman is recognised by the round white face between the black bucket hat and the black scarf.',
  ),
  rightsCheck: bi(
    'Снеговик — общий зимний образ; силуэт не повторяет ни одного персонажа из фильмов или мультфильмов.',
    'The snowman is a shared winter figure; the silhouette copies no character from films or cartoons.',
  ),
  models: ['origami.model.snowman', 'origami.model.snowman.v2'],
};
