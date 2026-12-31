import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The business-card unit: a card whose two short ends are folded over so that
// the middle becomes a square. Six of them make the traditional business-card
// cube (module 8, lesson origami.business-card). The square is found by
// folding, not by measuring: the 45° fold from a corner marks the card's
// height on its long edge (step 1), and folding the far edge to that mark
// halves what is left over (step 3).

/** Height of a card whose long side is 1 (sheet.ts rect). */
const H = 55 / 85;

export const businessCard: ModelDef = {
  id: 'origami.unit.business-card',
  title: bi('Модуль из визитной карточки', 'Business-card unit'),
  blurb: bi(
    'Визитка, у которой концы загнуты так, что середина стала квадратом: шесть таких модулей держат куб без клея.',
    'A business card with its ends folded over so that the middle becomes a square: six of these hold a cube together without glue.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Куб из визитных карточек считается традиционным: Википедия называет его так в статье о Джинин Мозли, которая в 1994 году придумала, как соединять такие кубы в большие конструкции.',
      'The business-card cube is regarded as traditional: Wikipedia calls it so in its article on Jeannine Mosely, who in 1994 invented a way of linking such cubes into large structures.',
    ),
    sources: ['wiki-jeannine-mosely'],
  },
  catalog: { category: 'modular', tags: ['unit', 'card'], occasions: [], sheets: 1, bases: [], techniques: ['origami.business-card-cube'] },
  paper: { shape: 'rect', ratio: 85 / 55, sizeCm: [8.5, 9], front: 'paper.white', back: 'paper.white', kinds: ['card'] },
  difficulty: 1,
  minutes: 2,
  steps: [
    {
      do: [
        foldUnfold({ line: O3(L.edge('right'), L.edge('top'), 0), moving: P.corner('tr'), name: 'diag-r' }),
        foldUnfold({ line: O3(L.edge('left'), L.edge('top'), 1), moving: P.corner('tl'), name: 'diag-l' }),
      ],
      say: bi(
        'Положите визитку длинной стороной к себе. Совместите правый край с верхним, чтобы правый верхний угол сложился под 45°, прогладьте и разверните. Повторите то же с левым верхним углом.',
        'Lay the card with a long edge towards you. Bring the right edge onto the top edge so that the top right corner folds at 45°, crease and unfold. Repeat with the top left corner.',
      ),
      check: bi(
        'Две наклонные складки идут из верхних углов к нижнему краю, и каждая отсекает от визитки квадрат.',
        'Two slanted creases run from the top corners to the bottom edge, and each cuts a square off the card.',
      ),
    },
    {
      do: [
        foldUnfold({ line: O4(P.intersect(L.crease('diag-r'), L.edge('bottom')), L.edge('bottom')), moving: P.corner('br'), name: 'side-r' }),
        foldUnfold({ line: O4(P.intersect(L.crease('diag-l'), L.edge('bottom')), L.edge('bottom')), moving: P.corner('bl'), name: 'side-l' }),
      ],
      say: bi(
        'Там, где каждая наклонная складка встретила нижний край, сложите визитку поперёк, перпендикулярно длинному краю, и разверните.',
        'Where each slanted crease meets the bottom edge, fold the card across, at right angles to the long edge, and unfold.',
      ),
      check: bi(
        'Две поперечные складки отделяют справа и слева по квадрату со стороной, равной высоте визитки; квадраты заходят друг на друга посередине.',
        'Two crosswise creases mark off a square on the right and one on the left, each as wide as the card is high; the squares overlap in the middle.',
      ),
    },
    {
      do: [valley({ line: O3(L.edge('left'), L.crease('side-r')), moving: P.corner('tl'), name: 'flap-l' })],
      say: bi(
        'Сложите левый край долиной к правой поперечной складке: так полоса, которая осталась слева от правого квадрата, делится пополам.',
        'Valley-fold the left edge to the right crosswise crease: this halves the strip left over to the left of the right-hand square.',
      ),
      check: bi('Левый край лежит ровно на правой поперечной складке, без зазора и нахлёста.', 'The left edge lies exactly on the right crosswise crease, with no gap and no overlap.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.edge('left'), L.crease('diag-r')), moving: P.corner('tl') })],
          why: bi(
            'Левый край совместили с наклонной складкой, а не с поперечной: клапан вышел косым, и середина не станет квадратом. Разверните и совместите край с поперечной линией.',
            'The left edge was laid on the slanted crease instead of the crosswise one: the flap is skewed and the middle will not become a square. Unfold and lay the edge on the crosswise crease.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O3(L.edge('right'), L.crease('side-l')), moving: P.corner('tr'), name: 'flap-r' })],
      say: bi(
        'Так же сложите правый край долиной к левой поперечной складке: правый клапан выйдет такой же ширины, как левый.',
        'In the same way, valley-fold the right edge to the left crosswise crease: the right flap comes out as wide as the left one.',
      ),
      check: bi(
        'Между сгибами остался квадрат, а два клапана одной ширины лежат сверху и не касаются друг друга.',
        'A square is left between the folds, and the two flaps of equal width lie on top without touching each other.',
      ),
    },
  ],
  expect: {
    // sheet.ts rect(): the long side is 1, the short side H = 55/85; the middle square is H × H.
    flat: { silhouette: [[0, 0], [H, 0], [H, H], [0, H]], tol: 0.01 },
    layersAt: [{ at: [0.2, 0.3], count: 2 }, { at: [0.5, 0.3], count: 1 }],
  },
};
