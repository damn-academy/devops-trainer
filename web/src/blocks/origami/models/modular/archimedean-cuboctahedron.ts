import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanCuboctahedron = modularModel({
  slug: 'archimedean-cuboctahedron',
  title: bi('Кубооктаэдр', 'Cuboctahedron'),
  blurb: bi(
    'Многогранник из восьми треугольников и шести квадратов собирают на двадцати четырёх скрепках, и по форме он стоит посередине между кубом и октаэдром.',
    'Eight triangles and six squares are joined with twenty-four clips into a solid halfway between the cube and the octahedron.',
  ),
  note: bi(
    'Если срезать у куба углы до середин рёбер, получится кубооктаэдр, и тот же многогранник выйдет из октаэдра. Треугольники здесь соседствуют только с квадратами, поэтому хватает двух цветов.',
    'Cut the corners of a cube down to the midpoints of its edges and you get a cuboctahedron, and the octahedron cut in the same way gives the same solid. Here triangles touch only squares, so two colours are enough.',
  ),
  polyhedron: POLY.cuboctahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 2,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
