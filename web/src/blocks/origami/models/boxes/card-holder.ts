import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// A card holder from a square of 20–24 cm. The top and bottom quarters fold
// to the centre and become two pockets that open towards the middle; the side
// quarters fold over them from the back and lock the pockets.

export const cardHolder: ModelDef = {
  id: 'origami.model.card-holder',
  title: bi('Визитница', 'Card holder'),
  blurb: bi(
    'Визитница с двумя карманами из одного квадрата: в каждый входит стопка визитных карточек, а боковые складки не дают им выпасть.',
    'A card holder with two pockets from one square: each takes a stack of business cards, and the side folds keep them from falling out.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Визитница рассчитана под карточку 8,5 на 5,5\u00a0см. Из квадрата со стороной 22\u00a0см после всех складок остаётся квадрат 11 на 11\u00a0см, а карманы шириной 11 и глубиной 5,5\u00a0см открываются к середине, так что карточка входит в карман длинной стороной вдоль кармана. Боковые четверти ложатся поверх карманов с обратной стороны и прижимают их края, поэтому визитница держит форму без клея. Поиск по сети показал много визитниц с двумя карманами из квадрата, а в базе Гилада Аарони есть авторская визитница Боба Фёлкера из квадрата; её схемы мы не видели, поэтому совпадение с ней не исключено и требует сверки.',
    'The holder is sized for an 8.5 by 5.5\u00a0cm card. A 22\u00a0cm square leaves a square of 11 by 11\u00a0cm after all the folds, and the pockets, 11\u00a0cm wide and 5.5\u00a0cm deep, open towards the middle, so a card goes in with its long side along the pocket. The side quarters lie over the pockets from the back and press their edges down, so the holder keeps its shape without glue. A web search showed many two-pocket card holders from a square, and Gilad Aharoni’s database lists an authored square card holder by Bob Voelker; we have not seen its diagram, so a match with it is not ruled out and needs checking.',
  ),
  catalog: { category: 'boxes', tags: ['useful', 'pocket', 'office'], occasions: ['gift-wrap', 'birthday'], sheets: 1, bases: ['origami.base.cupboard'], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [20, 25], front: 'paper.navy', back: 'paper.white', kinds: ['kami', 'kraft'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' })],
      say: bi(
        'Положите квадрат цветной стороной вверх. Сложите его пополам снизу вверх и разверните, чтобы посередине осталась горизонтальная складка.',
        'Lay the square coloured side up. Fold it in half from bottom to top and unfold, so that a horizontal crease remains across the middle.',
      ),
      check: bi('Горизонтальная складка делит квадрат на две равные половины.', 'The horizontal crease divides the square into two equal halves.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') }),
      ],
      say: bi(
        'Поднимите нижний край к средней складке и прогладьте, затем опустите к ней же верхний край. Эти две полосы станут карманами, которые открываются к середине.',
        'Bring the bottom edge up to the centre crease and crease, then bring the top edge down to it. These two strips will become pockets that open towards the middle.',
      ),
      check: bi('Края встретились на средней складке, и лист стал вдвое ниже.', 'The edges have met on the centre crease, and the sheet is half as tall.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 1, 8), P.frac('right', 1, 8)), moving: P.mid('bottom') })],
          why: bi(
            'Нижний край загнули только на восьмую часть, и карман вышел мелким: карточка будет из него выпадать. Разверните край и доведите его до средней складки.',
            'The bottom edge was folded only an eighth of the way, and the pocket is shallow, so the cards will fall out. Unfold the edge and bring it all the way to the centre crease.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лист, не поворачивая его.', 'Turn the sheet over without rotating it.'),
      check: bi('Сверху гладкая сторона, а края карманов теперь снизу.', 'The smooth side is on top, and the pocket edges are now underneath.'),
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
      check: bi('Визитница готова: это квадрат в четверть листа, сзади у него сходятся два края, а спереди посередине открываются два кармана.', 'The holder is done: it is a square a quarter of the sheet, two edges meet on its back, and two pockets open in the middle of its front.'),
    },
  ],
  final: { shaping: [{ kind: 'open', region: 'pockets', angle: 15 }], view: { yaw: 0, pitch: 30 } },
  expect: {
    // Hand check: the pocket folds leave [0, 1] × [0.25, 0.75]; the side
    // folds narrow it to [0.25, 0.75]: a square of side 0.5.
    flat: { silhouette: [[0.2500, 0.7500], [0.7500, 0.7500], [0.7500, 0.2500], [0.2500, 0.2500]], tol: 0.01 },
  },
};
