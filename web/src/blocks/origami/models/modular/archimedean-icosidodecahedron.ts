import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanIcosidodecahedron = modularModel({
  slug: 'archimedean-icosidodecahedron',
  title: bi('Икосододекаэдр', 'Icosidodecahedron'),
  blurb: bi(
    'Двадцать треугольников и двенадцать пятиугольников собирают на шестидесяти скрепках в шар, у которого вокруг каждой вершины чередуются треугольник, пятиугольник, треугольник и пятиугольник.',
    'Twenty triangles and twelve pentagons are joined with sixty clips into a ball in which every vertex is surrounded by a triangle, a pentagon, a triangle and a pentagon.',
  ),
  note: bi(
    'Икосододекаэдр получается тем же срезанием углов до середин рёбер, только у додекаэдра или икосаэдра. Как и у кубооктаэдра, грани чередуются, и двух цветов достаточно.',
    'The icosidodecahedron comes from the same cutting of corners to the midpoints of edges, applied to the dodecahedron or the icosahedron. As in the cuboctahedron the faces alternate, and two colours are enough.',
  ),
  polyhedron: POLY.icosidodecahedron(),
  scheme: 'face-clip',
  difficulty: 4,
  colours: 2,
  tags: ['archimedean', 'ball'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
