// Cube from six Sonobe units: 6 Sonobe units assembled into sonobe-6. Package P2.
// The steps fold one unit; fold.assembly places all 6 by the assembly map.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';

export const kusudamaSonobe6: ModelDef = {
  id: 'origami.model.kusudama-sonobe-6',
  title: bi('Куб из шести модулей Сонобе', 'Cube from six Sonobe units'),
  blurb: bi('Самая простая сборка из модулей Сонобе: шесть модулей складываются в куб, каждая грань которого — квадратная середина одного модуля.', 'The simplest Sonobe assembly: six units make a cube, each face of which is the square middle of one unit.'),
  origin: { kind: 'traditional', note: bi('Сборка из модулей Сонобе: число модулей и многогранник, который они образуют (6 — куб или триакистетраэдр, 12 — триакисоктаэдр, 30 — триакисикосаэдр), описаны в статье о модуле Сонобе. Модуль приписывают Мицунобу Сонобэ (журнал «Оригами», № 2, 1968).', 'An assembly of Sonobe units: the number of units and the polyhedron they form (6 — a cube or a triakis tetrahedron, 12 — a triakis octahedron, 30 — a triakis icosahedron) are described in the article on the Sonobe unit. The unit is credited to Mitsunobu Sonobe (Origami no. 2, 1968).'), sources: ['sonobe-wikipedia'] },
  catalog: {
    category: 'modular',
    tags: ['kusudama', 'sonobe', 'cube'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 6,
    bases: [],
    techniques: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map'],
    featured: true,
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 25,
  units: { unit: 'origami.unit.sonobe', count: 6, colours: ['paper.red', 'paper.gold', 'paper.blue'], assembly: { polyhedron: 'sonobe-6' } },
  steps: [
    {
      do: [use('origami.unit.sonobe')],
      say: bi('Сложите шесть модулей Сонобе: лучше по два модуля трёх цветов, тогда противоположные грани куба выйдут одного цвета. Каждый модуль складывается по своей схеме, а сборку показывает следующий экран.', 'Fold six Sonobe units, preferably two units in each of three colours, so that opposite faces of the cube come out the same colour. Each unit follows its own diagram, and the next screen shows the assembly.'),
      check: bi('У каждого модуля посередине квадрат, а по краям два треугольных клапана, согнутых вдоль и развёрнутых обратно.', 'Every unit has a square in the middle and two triangular tabs at its ends, creased and unfolded again.'),
    },
  ],
  final: { view: { yaw: 25, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.25, 1], [0.75, 0.5], [0.75, 0], [0.25, 0.5]], tol: 0.01 },
  },
};
