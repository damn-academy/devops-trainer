// Ball from thirty Sonobe units: 30 Sonobe units assembled into sonobe-30. Package P2.
// The steps fold one unit; fold.assembly places all 30 by the assembly map.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const kusudamaSonobe30: ModelDef = {
  id: 'origami.model.kusudama-sonobe-30',
  title: bi('Шар из тридцати модулей Сонобе', 'Ball from thirty Sonobe units'),
  blurb: bi('Тридцать модулей образуют икосаэдр с пирамидой на каждой из двадцати граней; три цвета раскладываются так, что у каждой пирамиды все три ребра разного цвета.', 'Thirty units form an icosahedron with a pyramid on each of its twenty faces; three colours are laid out so that the three edges of every pyramid differ.'),
  origin: { kind: 'traditional', note: bi('Сборка из модулей Сонобе: число модулей и многогранник, который они образуют (6 — куб или триакистетраэдр, 12 — триакисоктаэдр, 30 — триакисикосаэдр), описаны в статье о модуле Сонобе. Модуль приписывают Мицунобу Сонобэ (журнал «Оригами», № 2, 1968).', 'An assembly of Sonobe units: the number of units and the polyhedron they form (6 — a cube or a triakis tetrahedron, 12 — a triakis octahedron, 30 — a triakis icosahedron) are described in the article on the Sonobe unit. The unit is credited to Mitsunobu Sonobe (Origami no. 2, 1968).'), sources: ['sonobe-wikipedia'] },
  catalog: {
    category: 'modular',
    tags: ['kusudama', 'sonobe', 'ball', 'icosahedron'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 30,
    bases: [],
    techniques: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map', 'origami.colouring-rule'],
    featured: true,
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 90,
  units: { unit: 'origami.unit.sonobe', count: 30, colours: ['paper.red', 'paper.gold', 'paper.green'], assembly: { polyhedron: 'sonobe-30', colouring: 'three-colour' } },
  steps: [
    {
      do: [use('origami.unit.sonobe')],
      say: bi('Сложите тридцать модулей Сонобе, по десять модулей трёх цветов. Работа долгая, поэтому удобно складывать модули партиями: сначала все первые шаги, потом все вторые.', 'Fold thirty Sonobe units, ten in each of three colours. The work is long, so it pays to fold in batches: first every unit’s first step, then every second step.'),
      check: bi('Тридцать одинаковых модулей лежат тремя стопками по цветам.', 'Thirty identical units lie in three piles by colour.'),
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
