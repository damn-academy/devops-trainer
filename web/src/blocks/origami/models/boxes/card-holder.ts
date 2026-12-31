import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// A card holder from a square of 20–24 cm. The top and bottom quarters fold
// to the centre and become two pockets that open towards the middle; the side
// quarters fold over them from the back and lock the pockets.

/** The business card, 8.5 × 5.5 cm against a 22 cm square. */
const CW = 8.5 / 22;
const CH = 5.5 / 22;

export const cardHolder: ModelDef = {
  id: 'origami.model.card-holder',
  title: bi('Визитница', 'Card holder'),
  blurb: bi(
    'Визитница с двумя карманами из одного квадрата: в каждый входит стопка визитных карточек, а загнутые боковые части не дают им выпасть.',
    'A card holder with two pockets from one square: each takes a stack of business cards, and the side folds keep them from falling out.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Визитница рассчитана под карточку 8,5 на 5,5\u00a0см. Из квадрата со стороной 22\u00a0см после всех складок остаётся квадрат 11 на 11\u00a0см, а карманы шириной 11 и глубиной 5,5\u00a0см открываются к середине, так что карточка входит в карман длинной стороной вдоль кармана. Карманы складывают белой стороной вверх, поэтому визитница получается цветной с обеих сторон. Боковые четверти ложатся поверх карманов с обратной стороны и прижимают их края, поэтому визитница держит форму без клея. Визитниц с двумя карманами из квадрата известно много. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): в ней есть авторская визитница из квадрата Боба Фёлкера. На объёмной картинке визитница показана с карточкой в верхнем кармане.',
    'The holder is sized for an 8.5 by 5.5\u00a0cm card. A 22\u00a0cm square leaves a square of 11 by 11\u00a0cm after all the folds, and the pockets, 11\u00a0cm wide and 5.5\u00a0cm deep, open towards the middle, so a card goes in with its long side along the pocket. The pockets are folded from the white side up, so the holder comes out coloured on both faces. The side quarters lie over the pockets from the back and press their edges down, so the holder keeps its shape without glue. Many two-pocket card holders from a square are known. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists an authored square card holder by Bob Voelker. The 3D picture shows the holder with a card in its upper pocket.',
  ),
  catalog: { category: 'boxes', tags: ['useful', 'pocket', 'office'], occasions: ['gift-wrap', 'birthday'], sheets: 1, bases: ['origami.base.cupboard'], techniques: ['origami.valley', 'origami.precrease'] },
  paper: {
    shape: 'square', sizeCm: [20, 25], front: 'paper.navy', back: 'paper.white', kinds: ['kami', 'kraft'],
    // Sheet 1 is not folded: a business card, 8.5 by 5.5 cm against the 22 cm square, that goes into a pocket at the end.
    sheets: [{ shape: 'square' }, { shape: 'custom', polygon: [[0, 0], [CW, 0], [CW, CH], [0, CH]], front: 'paper.gold', back: 'paper.gold', at: [1.15, -0.4] }],
  },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' })],
      say: bi(
        'Положите квадрат белой стороной вверх, а визитку отложите в сторону: она понадобится в конце. Сложите квадрат пополам снизу вверх и разверните, чтобы посередине осталась горизонтальная линия сгиба.',
        'Lay the square white side up and put the business card aside: you will need it at the end. Fold the square in half from bottom to top and unfold, so that a horizontal crease remains across the middle.',
      ),
      check: bi('Горизонтальная линия сгиба делит квадрат на две равные половины.', 'The horizontal crease divides the square into two equal halves.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') }),
      ],
      say: bi(
        'Поднимите нижний край к средней линии сгиба и прогладьте, затем опустите к ней же верхний край. Эти две полосы станут карманами, которые открываются к середине.',
        'Bring the bottom edge up to the centre crease and crease, then bring the top edge down to it. These two strips will become pockets that open towards the middle.',
      ),
      check: bi('Края встретились на средней линии сгиба, и лист стал вдвое ниже.', 'The edges have met on the centre crease, and the sheet is half as tall.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 1, 8), P.frac('right', 1, 8)), moving: P.mid('bottom') })],
          why: bi(
            'Нижний край загнули только на восьмую часть, и карман вышел мелким: карточка будет из него выпадать. Разверните край и доведите его до средней линии сгиба.',
            'The bottom edge was folded only an eighth of the way, and the pocket is shallow, so the cards will fall out. Unfold the edge and bring it all the way to the centre crease.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лист, не поворачивая его.', 'Turn the sheet over without rotating it.'),
      check: bi('Сверху лежит гладкая сторона, а края карманов оказались снизу.', 'The smooth side is on top, and the pocket edges are now underneath.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }),
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') }),
      ],
      say: bi(
        'Загните левый край к вертикальной середине листа, а затем правый край туда же. Загнутые четверти прижимают края карманов с обратной стороны и держат их закрытыми с боков.',
        'Fold the left edge to the vertical middle of the sheet, then the right edge to the same place. The folded quarters press the pocket edges from the back and keep the pockets closed at the sides.',
      ),
      check: bi('Визитница стала квадратом в четверть листа, и на этой стороне посередине сходятся два загнутых края.', 'It is a square a quarter of the sheet, and two edges meet on this side.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi(
        'Переверните визитницу. Посередине лицевой стороны сходятся края двух карманов: вставьте визитку в верхний карман длинной стороной вдоль него.',
        'Turn the holder over. The edges of two pockets meet in the middle of the front: slide a business card into the upper pocket with its long side along it.',
      ),
      check: bi('Визитница готова: карточка сидит в верхнем кармане, а её нижняя половина выглядывает наружу.', 'The holder is done: the card sits in the upper pocket, and its lower half shows below it.'),
    },
  ],
  final: {
    // The holder lies with its pockets up, and a business card sits in the upper pocket,
    // slightly askew, with most of it out of the pocket's mouth.
    shaping: [
      { kind: 'fold', crease: { from: P.paper(0.25, 0.25), to: P.paper(0.75, 0.25) }, angle: 178 },
      { kind: 'fold', crease: { from: P.paper(0.25, 0.75), to: P.paper(0.75, 0.75) }, angle: 172 },
      { kind: 'place', sheet: 1, move: { from: P.sheet(1, CW / 2, CH / 2), to: P.paper(0.5, 0.44), offset: [0, 0, 0.009], turn: 6 } },
    ],
    view: { yaw: -15, pitch: 20 },
  },
  expect: {
    // Hand check: the pocket folds leave [0, 1] × [0.25, 0.75]; the side
    // folds narrow it to [0.25, 0.75]: a square of side 0.5. The last turn
    // over leaves it at [0, 0.5] × [0.25, 0.75] in the view frame.
    flat: {
      silhouette: [[0, 0.7500], [0.5000, 0.7500], [0.5000, 0.2500], [0, 0.2500]],
      // The card, carried by both turns: it lay at (1.15, −0.4) and ends 1/4 further left.
      others: [[[0.9, -0.4], [0.9 + CW, -0.4], [0.9 + CW, -0.4 + CH], [0.9, -0.4 + CH]]],
      tol: 0.01,
    },
  },
};
