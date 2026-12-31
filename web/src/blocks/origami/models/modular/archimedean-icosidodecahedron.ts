import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanIcosidodecahedron = modularModel({
  slug: 'archimedean-icosidodecahedron',
  title: bi('Икосододекаэдр', 'Icosidodecahedron'),
  blurb: bi(
    'Двадцать треугольников и двенадцать пятиугольников на шестидесяти скрепках: шар, где каждая вершина окружена треугольником, пятиугольником, треугольником и пятиугольником.',
    'Twenty triangles and twelve pentagons on sixty clips: a ball where every vertex is surrounded by triangle, pentagon, triangle, pentagon.',
  ),
  note: bi(
    'Это то же срезание углов до середин рёбер, только у додекаэдра или икосаэдра. Как и у кубооктаэдра, грани чередуются, и двух цветов достаточно.',
    'This is the same cutting of corners to the midpoints of edges, applied to the dodecahedron or the icosahedron. As in the cuboctahedron the faces alternate, and two colours are enough.',
  ),
  polyhedron: POLY.icosidodecahedron(),
  scheme: 'face-clip',
  difficulty: 4,
  colours: 2,
  tags: ['archimedean', 'ball'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
