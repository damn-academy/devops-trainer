import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicIcosahedron = modularModel({
  slug: 'platonic-icosahedron',
  title: bi('Икосаэдр из граней', 'Icosahedron of faces'),
  blurb: bi(
    'Двадцать треугольников собирают на тридцати скрепках в самый круглый из правильных многогранников.',
    'Twenty triangles are joined with thirty clips into the roundest of the regular polyhedra.',
  ),
  note: bi(
    'У икосаэдра тридцать рёбер, столько же, сколько у додекаэдра, потому что эти многогранники двойственны друг другу, и скрепок в обеих сборках уходит поровну.',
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
