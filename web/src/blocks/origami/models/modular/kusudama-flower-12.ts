// Flower kusudama: sixty petals glued into twelve flowers of five, one flower
// on each face of a dodecahedron. Package P2. The steps fold one petal;
// fold.assembly places all sixty by the assembly map.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';

export const kusudamaFlower12: ModelDef = {
  id: 'origami.model.kusudama-flower-12',
  title: bi('Цветочная кусудама из двенадцати цветков', 'Flower kusudama of twelve flowers'),
  blurb: bi('Шестьдесят лепестков склеивают в двенадцать цветков по пять, цветки располагаются на гранях додекаэдра, а снизу к шару обычно подвешивают кисть.', 'Sixty petals are glued into twelve flowers of five, and the flowers sit on the faces of a dodecahedron; a tassel usually hangs below the ball.'),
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
    tags: ['kusudama', 'flower', 'dodecahedron'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 60,
    bases: [],
    techniques: ['origami.kusudama', 'origami.squash', 'origami.assembly-map'],
    featured: true,
  },
  paper: { shape: 'square', sizeCm: [7.5, 7.5], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 240,
  units: { unit: 'origami.unit.kusudama-flower-petal', count: 60, colours: ['paper.red', 'paper.gold'], assembly: { polyhedron: 'kusudama-12x5' } },
  steps: [use('origami.unit.kusudama-flower-petal')],
  final: { view: { yaw: 25, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0, 0], [0.5, 0], [0.5, 0.5]], tol: 0.01 },
  },
};
