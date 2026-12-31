// Star from twelve Sonobe units: 12 Sonobe units assembled into sonobe-12. Package P2.
// The steps fold one unit; fold.assembly places all 12 by the assembly map.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const kusudamaSonobe12: ModelDef = {
  id: 'origami.model.kusudama-sonobe-12',
  title: bi('Звезда из двенадцати модулей Сонобе', 'Star from twelve Sonobe units'),
  blurb: bi('Двенадцать модулей образуют октаэдр, на каждой из восьми граней которого стоит трёхгранная пирамида; в каждой вершине сходятся четыре модуля.', 'Twelve units form an octahedron with a three-sided pyramid on each of its eight faces; four units meet at every vertex.'),
  origin: { kind: 'traditional', note: bi('Сборка из модулей Сонобе: число модулей и многогранник, который они образуют (6 — куб или триакистетраэдр, 12 — триакисоктаэдр, 30 — триакисикосаэдр), описаны в статье о модуле Сонобе. Модуль приписывают Мицунобу Сонобэ (журнал «Оригами», № 2, 1968).', 'An assembly of Sonobe units: the number of units and the polyhedron they form (6 — a cube or a triakis tetrahedron, 12 — a triakis octahedron, 30 — a triakis icosahedron) are described in the article on the Sonobe unit. The unit is credited to Mitsunobu Sonobe (Origami no. 2, 1968).'), sources: ['sonobe-wikipedia'] },
  catalog: {
    category: 'modular',
    tags: ['kusudama', 'sonobe', 'star', 'octahedron'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 12,
    bases: [],
    techniques: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map', 'origami.colouring-rule'],
    featured: true,
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 40,
  units: { unit: 'origami.unit.sonobe', count: 12, colours: ['paper.red', 'paper.gold', 'paper.green'], assembly: { polyhedron: 'sonobe-12', colouring: 'three-colour' } },
  steps: [
    {
      do: [use('origami.unit.sonobe')],
      say: bi('Сложите двенадцать модулей Сонобе, по четыре модуля трёх цветов: каждый модуль станет общим ребром двух соседних пирамид.', 'Fold twelve Sonobe units, four in each of three colours: each unit becomes the shared edge of two neighbouring pyramids.'),
      check: bi('Все двенадцать модулей одинаковы, и у каждого клапаны согнуты в одну сторону.', 'All twelve units are the same, and on each of them the tabs are creased the same way.'),
    },
    {
      do: [foldUnfold({ line: O1(P.on(L.through(P.mid('left'), P.mid('right')), 0.75), P.on(L.through(P.mid('left'), P.mid('right')), 0.25)), moving: P.on(L.edge('bottom'), 0.25), layers: 'all', as: 'valley' })],
      say: bi('Согните модуль гладкой стороной вверх по диагонали среднего квадрата, от одного тупого угла к другому, и разверните. По этой линии модуль потом согнётся в ребро пирамиды.', 'With the smooth side up, crease the unit along the diagonal of its middle square, from one blunt corner to the other, and unfold it. Later the unit bends along this line into the edge of a pyramid.'),
      check: bi('Средний квадрат разделён линией сгиба на два треугольника, а клапаны остались согнутыми, как были.', 'A crease divides the middle square into two triangles, and the tabs remain creased as before.'),
      mistakes: [{ do: [foldUnfold({ line: O1(P.on(L.edge('bottom'), 0.25), P.on(L.edge('top'), 0.25)), moving: P.on(L.through(P.mid('left'), P.mid('right')), 0.75), layers: 'all', as: 'valley' })], why: bi('Сгиб прошёл по длинной диагонали, от острого угла к острому, и разрезал клапаны пополам. Модуль с такой складкой не встанет ребром пирамиды; разгладьте его и согните между тупыми углами.', 'The crease runs along the long diagonal, from sharp corner to sharp corner, and cuts the tabs in half. A unit creased like this will not stand as the edge of a pyramid; flatten it and crease between the blunt corners.') }],
    },
  ],
  final: { view: { yaw: 25, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.25, 1], [0.75, 0.5], [0.75, 0], [0.25, 0.5]], tol: 0.01 },
  },
};
