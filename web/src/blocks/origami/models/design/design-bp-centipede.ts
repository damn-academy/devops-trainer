// The box-pleated centipede of module 15: twenty-five equal flaps on an
// 8 × 8 grid, the beetle's lattice taken one size further.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign } from './kit';
import { bpLatticePattern } from './patterns';

export const BP_CENTIPEDE_CODE = 'VVVVVVVVMVMVMVMVMMMMMMMMMVMVMVMVVVVVVVVVMVMVMVMVMMMMMMMMMVMVMVMVVVVVVVVVMVMVMVMVMMMMMMMMMVMVMVMVVVVVVVVVMVMVMVMVVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVMVM';

export const designBpCentipede: ModelDef = {
  id: 'origami.model.design-bp-centipede',
  title: bi('Сеточная сороконожка', 'Box-pleated centipede'),
  blurb: bi(
    'Сороконожка складывается из двадцати пяти клапанов одной длины на сетке 8 × 8. Это решётка жука, увеличенная на один размер, и из её клапанов получаются двадцать ног, голова, усики и хвост.',
    'A centipede folded from twenty-five flaps of equal length on an 8 × 8 grid. It is the beetle\'s lattice taken one size further, and its flaps become twenty legs, a head, antennae and a tail.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом box pleating.', 'Designed in the damn.academy course by box pleating.'),
    sources: ['lang-ods', 'box-pleating-studio'],
  },
  designNote: bi(
    'Кончики двадцати пяти клапанов стоят в узлах решётки 5 × 5 с шагом в четверть стороны, и каждому клапану отведён квадрат со стороной в четверть листа вокруг его кончика. Квадраты соседних клапанов касаются, поэтому в метрике квадратов все пути между соседями активны, а масштаб равен 0,125. Линии сгиба идут по сетке 8 × 8 и по диагоналям через кончики. Двадцать клапанов становятся ногами, а остальные пять становятся головой, двумя усиками и двумя хвостовыми нитями.',
    'The tips of the twenty-five flaps stand at the points of a 5 × 5 lattice a quarter of the side apart, and each flap is a square a quarter of the sheet wide around its tip. The squares of neighbouring flaps touch, so in the square metric every path between neighbours is active and the scale is 0.125. The creases follow the 8 × 8 grid and the diagonals through the tips. Twenty flaps become legs, and five become the head, two antennae and two tail threads.',
  ),
  catalog: {
    category: 'design',
    tags: ['centipede', 'insect', 'box-pleating', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.box-pleating', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [30, 50], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 5,
  minutes: 90,
  steps: [
    {
      do: [foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl') }), foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам снизу вверх и разверните, затем слева направо и разверните.', 'Lay the square white side up. Fold it in half bottom to top and unfold, then left to right and unfold.'),
      check: bi('Лист разделён на четыре равных квадрата.', 'The sheet is divided into four equal squares.'),
    },
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      say: bi(
        'Наметьте обе диагонали: сложите лист по каждой из них и разверните. Затем разметьте сетку 8 × 8. Сложите каждый край к параллельной ему средней линии и разверните, а потом сложите каждый край к ближнему и к дальнему из новых сгибов, каждый раз разворачивая лист.',
        'Precrease both diagonals. Then mark out the 8 × 8 grid: fold each edge to the midline parallel to it and unfold, then fold each edge to the nearer and to the farther of the new creases, unfolding each time.',
      ),
      check: bi('Линии сгиба делят лист на шестьдесят четыре одинаковые клетки.', 'All sixty-four cells are the same size.'),
    },
    {
      do: [collapseDesign(assigned(bpLatticePattern(5), BP_CENTIPEDE_CODE))],
      say: bi(
        'Наметьте диагональные сгибы через каждый узел сетки с чётными номерами, так чтобы вокруг каждого из двадцати пяти кончиков получился ромб. Затем сложите базовую форму целиком по намеченным сгибам: бумага каждого клапана собирается вокруг его кончика.',
        'Crease the diagonals through every grid point with even numbers, so that a diamond forms around each of the twenty-five tips. Then collapse the whole base along the creases: the paper of each flap gathers around its tip.',
      ),
      check: bi('Все двадцать пять клапанов получились одной длины, в одну восьмую стороны листа.', 'All twenty-five flaps have the same length, an eighth of the side of the sheet.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.125, 0], [0.125, 0.125]], tol: 0.01 } },
};
