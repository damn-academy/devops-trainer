import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A heart that holds a note. The heart's axis is the diagonal bl–tr, with
// the point at the bottom (bl side) and the notch at the top. The top corner
// goes to the centre (fold x + y = 3/2), the bottom corner goes up to the new
// top edge (fold x + y = 3/4, tip at (3/4, 3/4)), and the note slides into the
// pocket under that flap. The two halves of the bottom edge then fold up onto
// the axis (folds y = 3/8 and x = 3/8 through the bottom point (3/8, 3/8)),
// which turns the band into an L of two squares: rotated 45°, a heart with
// the point at (3/8, 3/8) and the notch at (3/4, 3/4). Four small corners are
// folded behind to round the lobes. The side folds trap the note.

/** The middle of the bottom edge, where the axis crosses it: (3/8, 3/8). */
const bottomPoint = () => P.now(0.375, 0.375);

export const envelopeHeart: ModelDef = {
  id: 'origami.model.envelope-heart',
  title: bi('Сердце-конверт', 'Heart envelope'),
  blurb: bi(
    'Сердце из одного квадрата с кармашком, в котором прячется записка: его складывают за пять минут, а держится оно без клея.',
    'A heart from one square with a pocket that hides a note: it takes five minutes to fold and holds without glue.',
  ),
  origin: {
    kind: 'course',
    note: bi('Сердце с кармашком для записки придумано для курса на основе распространённого приёма простых бумажных сердец.', 'The heart with a pocket for a note was designed for the course on top of a move common to simple paper hearts.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Простых сердец из квадрата много, и нижний угол, поднятый к верхнему краю, встречается в них часто; мы добавили к этому приёму кармашек. Записка вкладывается под нижний клапан, а боковые сгибы, которые превращают полосу в сердце, заходят поверх кармашка и запирают её. Пропорции подобраны так, что обе лопасти выходят квадратными, а их углы сгибаются назад на одну шестую ширины лопасти. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com) и сердца-конверта с таким кармашком в ней не нашли.',
    'There are many simple hearts from a square, and the bottom corner raised to the top edge is a common move in them; we added a pocket to this move. The note goes under the bottom flap, and the side folds that turn the band into a heart close over the pocket and lock it. The proportions make both lobes square, and their corners fold back by a sixth of the lobe width. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com), and no heart envelope with this pocket was found.',
  ),
  catalog: { category: 'boxes', tags: ['envelope', 'heart', 'note', 'card'], occasions: ['valentine', 'birthday'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.tab-pocket'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 3,
  minutes: 8,
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all', name: 'axis' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('tr'), layers: 'all', name: 'cross' }),
      ],
      say: bi(
        'Положите квадрат белой стороной вверх и поверните его углом к себе. Сложите его пополам по одной диагонали и разверните, затем по другой. Вертикальная диагональ станет осью сердца.',
        'Lay the square white side up and turn it so that a corner points towards you. Fold it in half along one diagonal and unfold, then along the other. The vertical diagonal will be the axis of the heart.',
      ),
      check: bi('Две диагонали пересекаются в центре, одна из них идёт сверху вниз.', 'Two diagonals cross at the centre, and one of them runs from top to bottom.'),
    },
    {
      do: [valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), name: 'top' })],
      say: bi(
        'Загните верхний угол вниз, точно в центр.',
        'Fold the top corner down, exactly to the centre.',
      ),
      check: bi('Сверху появился ровный горизонтальный край.', 'A straight horizontal edge has appeared at the top.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.intersect(L.crease('top'), L.crease('axis'))), moving: P.corner('bl'), layers: 'all', name: 'bottom' })],
      say: bi(
        'Поднимите нижний угол вверх, до середины верхнего края, и прогладьте. Под этим клапаном получился кармашек: вложите в него сложенную записку, не шире половины нижнего края.',
        'Bring the bottom corner up to the middle of the top edge and crease. This flap makes a pocket: slide a folded note into it, no wider than half the bottom edge.',
      ),
      check: bi('Лист стал широкой полосой, а остриё нижнего угла касается верхнего края на оси.', 'The sheet is now a wide band, and the tip of the bottom corner touches the top edge on the axis.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: 'all' })],
          why: bi(
            'Нижний угол загнут только до центра. Полоса выйдет слишком высокой, и лопасти сердца получатся вытянутыми: поднимите угол до верхнего края.',
            'The bottom corner was folded only to the centre. The band would be too tall and the lobes of the heart stretched: bring the corner up to the top edge.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.through(bottomPoint(), P.now(1, 0.375)), moving: P.now(0.9, 0.05), layers: 'all', name: 'side-r' })],
      say: bi(
        'Найдите середину нижнего края, где его пересекает ось. Сложите правую половину нижнего края вверх так, чтобы она легла на ось, и прогладьте. Правая часть полосы поднимется вверх и станет правой лопастью сердца.',
        'Find the middle of the bottom edge, where the axis crosses it. Fold the right half of the bottom edge up so that it lies on the axis, and crease. The right part of the band rises and becomes the right lobe of the heart.',
      ),
      check: bi('Правая лопасть стоит вертикально, а её край лежит точно на оси.', 'The right lobe stands upright, and its edge lies exactly on the axis.'),
    },
    {
      do: [valley({ line: L.through(bottomPoint(), P.now(0.375, 1)), moving: P.now(0.05, 0.9), layers: 'all', name: 'side-l' })],
      say: bi(
        'Сложите так же левую половину нижнего края на ось. Лопасти сойдутся на оси, а снизу получится острый кончик сердца.',
        'Fold the left half of the bottom edge onto the axis in the same way. The lobes meet on the axis, and the sharp point of the heart forms at the bottom.',
      ),
      check: bi('Две квадратные лопасти стоят рядом, между ними сверху вырез, а внизу острый угол.', 'Two square lobes stand side by side with a notch between them at the top and a sharp point at the bottom.'),
    },
    {
      do: [
        mountain({ line: L.through(P.now(0.375, 0.9375), P.now(0.4375, 1)), moving: P.now(0.38, 0.995), layers: 'all' }),
        // Both notch corners lie on one line, x + y = 27/16: one fold takes them together.
        mountain({ line: L.through(P.now(0.6875, 1), P.now(1, 0.6875)), moving: P.now(0.745, 0.995), layers: 'all' }),
        mountain({ line: L.through(P.now(0.9375, 0.375), P.now(1, 0.4375)), moving: P.now(0.995, 0.38), layers: 'all' }),
        rotate({ deg: 45 }),
      ],
      say: bi(
        'Теперь скруглите лопасти сердца. Два уголка у выреза лежат на одной прямой: загните их назад одним сгибом, примерно на шестую часть ширины лопасти, на листе 15\u00a0см это около 9\u00a0мм. Затем так же загните назад два внешних уголка, каждый отдельно, и поверните сердце остриём вниз.',
        'Round the lobes. The two corners at the notch lie on one straight line: fold them behind with a single fold, by about a sixth of the lobe’s width, which is about 9\u00a0mm on a 15\u00a0cm sheet. Then fold the two outer corners behind in the same way, each on its own, and turn the heart point down.',
      ),
      check: bi('У сердца скруглённые лопасти и острый кончик, а записка не видна.', 'The heart has rounded lobes and a sharp point, and the note is hidden.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 0 } },
  expect: {
    // Hand check: before rounding the heart is the L-shaped union of the squares
    // [3/8, 3/4] × [3/8, 1] and [3/8, 1] × [3/8, 3/4]; the four lobe corners
    // (3/8, 1), (3/4, 1), (1, 3/8), (1, 3/4) are cut back by 1/16 along each edge.
    // The last turn of 45° about the centre of the outline, (11/16, 11/16),
    // puts the point at (0.6875, 0.2456) and the notch at (0.6875, 0.7759).
    flat: {
      silhouette: [
        [0.6875, 0.2456], [1.0852, 0.6433], [1.0852, 0.7317], [0.9085, 0.9085], [0.8201, 0.9085],
        [0.6875, 0.7759], [0.5549, 0.9085], [0.4665, 0.9085], [0.2898, 0.7317], [0.2898, 0.6433],
      ],
      tol: 0.01,
    },
  },
};
