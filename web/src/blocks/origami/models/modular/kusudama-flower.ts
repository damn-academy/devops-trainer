// One flower of the flower kusudama: five petals glued around a pentagon.
// Package P2. The steps fold one petal; fold.assembly places all five.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';

const R = 0.5;
const PENTAGON = Array.from({ length: 5 }, (_, i) => [R * Math.cos((2 * Math.PI * i) / 5 + Math.PI / 2), R * Math.sin((2 * Math.PI * i) / 5 + Math.PI / 2), 0] as [number, number, number]);

export const kusudamaFlower: ModelDef = {
  id: 'origami.model.kusudama-flower',
  title: bi('Цветок кусудамы', 'Kusudama flower'),
  blurb: bi('Пять лепестков склеивают в цветок, который составляет одну двенадцатую цветочной кусудамы и сам по себе может украсить открытку или подарок.', 'Five petals are glued into a flower, which is one twelfth of the flower kusudama and can decorate a card or a gift on its own.'),
  origin: {
    kind: 'traditional',
    note: bi(
      'Кусудаму из бумажных цветков склеивают или сшивают в шар и вешают на нитке, а лепесток этой кусудамы распространяется в сообществе оригами без имени автора. В самых распространённых руководствах её собирают из двенадцати цветков по пять лепестков.',
      'A kusudama of paper flowers is glued or sewn into a ball and hung on a thread, and the petal of this kusudama circulates in the origami community without an author’s name. The most common tutorials assemble it from twelve flowers of five petals.',
    ),
    sources: ['wiki-kusudama', 'planetjune-kusudama'],
  },
  catalog: {
    category: 'modular',
    tags: ['kusudama', 'flower'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 5,
    bases: [],
    techniques: ['origami.kusudama', 'origami.squash', 'origami.assembly-map'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 7.5], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 25,
  units: { unit: 'origami.unit.kusudama-flower-petal', count: 5, colours: ['paper.red'], assembly: { polyhedron: 'pentagon', data: { name: 'pentagon', vertices: PENTAGON, faces: [[0, 1, 2, 3, 4]] }, scheme: 'flower' } },
  steps: [use('origami.unit.kusudama-flower-petal')],
  final: { view: { yaw: 25, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0, 0], [0.5, 0], [0.5, 0.5]], tol: 0.01 },
  },
};
