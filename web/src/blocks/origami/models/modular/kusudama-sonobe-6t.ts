// Triakis tetrahedron from six Sonobe units: 6 Sonobe units assembled into tetrahedron. Package P2.
// The steps fold one unit; fold.assembly places all 6 by the assembly map.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const kusudamaSonobe6t: ModelDef = {
  id: 'origami.model.kusudama-sonobe-6t',
  title: bi('Триакистетраэдр из шести модулей Сонобе', 'Triakis tetrahedron from six Sonobe units'),
  blurb: bi('Те же шесть модулей, что и в кубе, собранные иначе: каждый модуль сгибается по диагонали квадрата, и выходит звезда из четырёх трёхгранных пирамид.', 'The same six units as in the cube, assembled differently: every unit bends along the diagonal of its square, and the result is a star of four three-sided pyramids.'),
  origin: { kind: 'traditional', note: bi('Сборка из модулей Сонобе: число модулей и многогранник, который они образуют (6 — куб или триакистетраэдр, 12 — триакисоктаэдр, 30 — триакисикосаэдр), описаны в статье о модуле Сонобе. Модуль приписывают Мицунобу Сонобэ (журнал «Оригами», № 2, 1968).', 'An assembly of Sonobe units: the number of units and the polyhedron they form (6 — a cube or a triakis tetrahedron, 12 — a triakis octahedron, 30 — a triakis icosahedron) are described in the article on the Sonobe unit. The unit is credited to Mitsunobu Sonobe (Origami no. 2, 1968).'), sources: ['sonobe-wikipedia'] },
  catalog: {
    category: 'modular',
    tags: ['kusudama', 'sonobe', 'star'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 6,
    bases: [],
    techniques: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 25,
  units: { unit: 'origami.unit.sonobe', count: 6, colours: ['paper.green', 'paper.gold', 'paper.red'], assembly: { polyhedron: 'tetrahedron' } },
  steps: [
    use('origami.unit.sonobe'),
    {
      do: [foldUnfold({ line: O1(P.paper(0.75, 0.5), P.paper(0.25, 0.5)), moving: P.frac('bottom', 1, 4), layers: 'all', as: 'valley' })],
      say: bi('Согните модуль гладкой стороной вверх по диагонали среднего квадрата, от одного тупого угла к другому, и разверните. По этой линии модуль потом согнётся в ребро пирамиды.', 'With the smooth side up, crease the unit along the diagonal of its middle square, from one blunt corner to the other, and unfold it. Later the unit bends along this line into the edge of a pyramid.'),
      check: bi('Средний квадрат разделён линией сгиба на два треугольника, а клапаны остались согнутыми, как были.', 'A crease divides the middle square into two triangles, and the tabs remain creased as before.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.75, 0.5), P.paper(0.25, 0.5)), moving: P.frac('bottom', 1, 4), layers: 'all' })], why: bi('Модуль согнули по диагонали квадрата, но не развернули. Сложенный пополам модуль не войдёт клапанами в карманы соседей; разверните его, чтобы на квадрате осталась только линия сгиба.', 'The unit was folded along the diagonal of its square but not unfolded. A unit folded in half will not fit its tabs into the neighbours’ pockets; unfold it so that only the crease remains on the square.') }],
    },
  ],
  final: { view: { yaw: 25, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.25, 1], [0.75, 0.5], [0.75, 0], [0.25, 0.5]], tol: 0.01 },
  },
};
