import { bi } from '../../../../core/i18n';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

const midV = L.crease('mid-v');
const midH = L.crease('mid-h');

// The creases of the windmill base, in paper coordinates: the sides of the middle
// square (the cupboard creases between their crossings), the diagonal of every corner
// square, and two slanted creases in each side strip, from the middle of the edge to
// the corners of the middle square. The top and bottom strips fold to the middle, and
// their corners are pulled out to the left and right. The cupboard creases outside the
// middle square stay flat.
const q = (x: number, y: number) => P.paper(x, y);
const seg = (a: [number, number], b: [number, number]) => ({ from: q(...a), to: q(...b) });
const WINDMILL = [
  seg([0.25, 0.25], [0.25, 0.75]), seg([0.75, 0.25], [0.75, 0.75]), seg([0.25, 0.25], [0.75, 0.25]), seg([0.25, 0.75], [0.75, 0.75]),
  seg([0, 0], [0.25, 0.25]), seg([1, 0], [0.75, 0.25]), seg([1, 1], [0.75, 0.75]), seg([0, 1], [0.25, 0.75]),
  seg([0, 0.5], [0.25, 0.25]), seg([0, 0.5], [0.25, 0.75]), seg([1, 0.5], [0.75, 0.25]), seg([1, 0.5], [0.75, 0.75]),
];

// The hands pull the four corners of the top and bottom strips out to the sides.
// The boats show this with open arrows (collapse.pull, as in the paper boat);
// the arrows only explain the move, the creases decide the result. Points of
// the flat sheet before the collapse.
export const WINDMILL_PULL = [
  { from: P.now(0.15, 0.85), to: P.now(0.02, 0.56) },
  { from: P.now(0.85, 0.85), to: P.now(0.98, 0.56) },
  { from: P.now(0.15, 0.15), to: P.now(0.02, 0.44) },
  { from: P.now(0.85, 0.15), to: P.now(0.98, 0.44) },
];

// Result: the middle square [0.25, 0.75]² with the top and bottom strips folded onto
// it, and four triangular flaps (the corner squares folded along their diagonals): two
// point left from the middle of the left side and two point right. Flaps 'flap.tl',
// 'flap.bl', 'flap.tr', 'flap.br', by the corner each one holds.
export const windmill: ModelDef = {
  id: 'origami.base.windmill',
  title: bi('Базовая форма «мельница»', 'Windmill base'),
  blurb: bi(
    'Шкаф, сложенный в обе стороны, у которого углы вытянуты наружу: если развернуть два её клапана, получится вертушка.',
    'The cupboard base made both ways with its corners pulled out: swing two of its four flaps round, and it becomes the pinwheel.',
  ),
  origin: BASE_ORIGIN(
    'A traditional base from European kindergarten paperfolding; the pinwheel is folded from it.',
    'Традиционная базовая форма из складывания в европейских детских садах; из неё складывают вертушку.',
  ),
  catalog: baseCatalog(['windmill', 'pinwheel', 'cupboard'], ['origami.precrease', 'origami.collapse'], ['origami.base.cupboard']),
  paper: BASE_PAPER,
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), name: 'mid-v' }),
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), name: 'mid-h' }),
      ],
      say: bi(
        'Сложите квадрат пополам и разверните, затем сложите пополам в другую сторону и снова разверните.',
        'Fold the square in half and unfold it, then fold it in half the other way and unfold it again.',
      ),
      check: bi('На листе крест из двух складок, который делит его на четыре квадрата.', 'A cross of two creases divides the sheet into four squares.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('left'), midV), moving: P.corner('bl'), name: 'door-l' }),
        foldUnfold({ line: O3(L.edge('right'), midV), moving: P.corner('br'), name: 'door-r' }),
      ],
      say: bi(
        'Сложите левый и правый края к вертикальной складке посередине, хорошо прогладьте и разверните оба. Это складки «шкафа».',
        'Fold the left and right edges to the vertical crease in the middle, crease them well and unfold both. These are cupboard creases.',
      ),
      check: bi('Вертикальные складки делят лист на четыре равные полосы.', 'Vertical creases divide the sheet into four equal strips.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('bottom'), midH), moving: P.mid('bottom'), name: 'door-b' }),
        foldUnfold({ line: O3(L.edge('top'), midH), moving: P.mid('top'), name: 'door-t' }),
      ],
      say: bi(
        'Так же сложите нижний и верхний края к горизонтальной складке посередине и разверните их.',
        'In the same way, fold the bottom and top edges to the horizontal crease in the middle and unfold them.',
      ),
      check: bi('Складки делят лист на шестнадцать одинаковых квадратиков.', 'The creases divide the sheet into sixteen equal small squares.'),
    },
    {
      do: [collapse({ creases: WINDMILL, fixed: P.center() })],
      say: bi(
        'Сложите верхний и нижний края к середине по готовым складкам, но не прижимайте их. Возьмитесь за углы верхней полосы и вытяните левый угол влево, а правый вправо; так же вытяните в стороны углы нижней полосы. Каждый вытянутый угол ложится плоским треугольником, и тогда прижмите всю форму.',
        'Bring the top and bottom edges to the middle along the existing creases, but do not press them flat. Take the corners of the top strip and pull the left corner out to the left and the right corner out to the right; pull the corners of the bottom strip out to the sides in the same way. Each corner you pull out lies flat as a triangle, and then you press the whole form flat.',
      ),
      check: bi(
        'В середине лежит квадрат, а слева и справа от него торчат по два треугольных клапана.',
        'A square lies in the middle, and two triangular flaps stick out on its left and two on its right.',
      ),
    },
    {
      do: [
        { op: 'tag', name: 'flap.tl', sel: { flapAt: P.corner('tl') } },
        { op: 'tag', name: 'flap.bl', sel: { flapAt: P.corner('bl') } },
        { op: 'tag', name: 'flap.tr', sel: { flapAt: P.corner('tr') } },
        { op: 'tag', name: 'flap.br', sel: { flapAt: P.corner('br') } },
      ],
      say: bi('Базовая форма «мельница» готова.', 'The windmill base is done.'),
    },
  ],
  // Hand check: the middle square stays in place; each corner square folds in half
  // along its diagonal and swings out, so the corners meet the middles of the side edges
  // at (0, 0.5) and (1, 0.5). The outline is a hexagon of area 0.25 + 4 × 0.03125.
  expect: { flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [1, 0.5], [0.75, 0.75], [0.25, 0.75], [0, 0.5]], tol: 0.01 } },
};

/** The windmill base without its naming step, its collapse drawn as the hands pulling the corners out. */
export const windmillPulledSteps = windmill.steps.slice(0, 4).map((st, i) => (i === 3 ? { ...st, do: [collapse({ creases: WINDMILL, fixed: P.center(), pull: WINDMILL_PULL })] } : st));
