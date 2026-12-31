import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicIcosahedron = modularModel({
  slug: 'platonic-icosahedron',
  title: bi('Икосаэдр из граней', 'Icosahedron of faces'),
  blurb: bi(
    'Двадцать треугольников и тридцать скрепок: самый круглый из правильных многогранников.',
    'Twenty triangles and thirty clips: the roundest of the regular polyhedra.',
  ),
  note: bi(
    'У икосаэдра столько же рёбер, сколько у додекаэдра, — тридцать: они двойники, и скрепок в обеих сборках поровну.',
    'The icosahedron has as many edges as the dodecahedron, thirty: they are duals, and both assemblies use the same number of clips.',
  ),
  polyhedron: POLY.icosahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 3,
  tags: ['platonic', 'icosahedron'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-platonic'],
});
