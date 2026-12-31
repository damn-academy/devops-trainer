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
    'Двадцать пять клапанов одной длины на сетке 8 × 8: решётка жука, увеличенная на один размер, даёт двадцать ног, голову, усики и хвост.',
    'Twenty-five flaps of one length on an 8 × 8 grid: the beetle\'s lattice taken one size further gives twenty legs, a head, antennae and a tail.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом box pleating.', 'Designed in the damn.academy course by box pleating.'),
    sources: ['lang-ods-2011', 'bp-studio'],
  },
  designNote: bi(
    'Кончики двадцати пяти клапанов стоят в узлах решётки 5 × 5 с шагом в четверть стороны, и каждый клапан — квадрат со стороной в четверть листа вокруг своего кончика. Квадраты соседних клапанов касаются, поэтому в метрике квадратов все пути между соседями активны, а масштаб равен 0,125. Складки идут по сетке 8 × 8 и по диагоналям через кончики. Двадцать клапанов становятся ногами, а пять — головой, двумя усиками и двумя хвостовыми нитями.',
    'The tips of the twenty-five flaps stand at the points of a 5 × 5 lattice a quarter of the side apart, and each flap is a square a quarter of the sheet wide around its tip. The squares of neighbouring flaps touch, so in the square metric every path between neighbours is active and the scale is 0.125. The creases follow the 8 × 8 grid and the diagonals through the tips. Twenty flaps become legs, and five become the head, two antennae and two tail threads.',
  ),
  catalog: {
    category: 'design',
    tags: ['centipede', 'insect', 'box-pleating', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.box-pleating', 'origami.bp-flaps', 'origami.uniaxial-base'],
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
        'Сложите и разверните обе диагонали. Затем разметьте сетку 8 × 8: подогните каждый край к средней линии, потом каждый край к ближней новой складке и к дальней, и разверните.',
        'Fold and unfold both diagonals. Then mark out the 8 × 8 grid: fold each edge to the midline, then each edge to the nearer and to the farther new crease, and unfold.',
      ),
      check: bi('Все шестьдесят четыре клетки одного размера.', 'All sixty-four cells are the same size.'),
    },
    {
      do: [collapseDesign(assigned(bpLatticePattern(5), BP_CENTIPEDE_CODE))],
      say: bi(
        'Наметьте диагонали через каждый узел сетки с чётными номерами, так чтобы вокруг каждого из двадцати пяти кончиков получился ромб, и сложите базу целиком: каждый квадрат клапана собирается вокруг своего кончика.',
        'Crease the diagonals through every grid point with even numbers, so that a diamond forms around each of the twenty-five tips, and collapse the whole base: each flap square gathers around its tip.',
      ),
      check: bi('Все двадцать пять клапанов одной длины, в одну восьмую стороны листа.', 'All twenty-five flaps have the same length, an eighth of the side of the sheet.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.125, 0], [0.125, 0.125]], tol: 0.01 } },
};
