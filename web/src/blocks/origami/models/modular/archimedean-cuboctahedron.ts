import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanCuboctahedron = modularModel({
  slug: 'archimedean-cuboctahedron',
  title: bi('Кубооктаэдр', 'Cuboctahedron'),
  blurb: bi(
    'Восемь треугольников и шесть квадратов, двадцать четыре скрепки: тело посередине между кубом и октаэдром.',
    'Eight triangles and six squares, twenty-four clips: the solid halfway between the cube and the octahedron.',
  ),
  note: bi(
    'Если срезать у куба углы до середин рёбер, получится кубооктаэдр; то же выйдет из октаэдра. Треугольники здесь соседствуют только с квадратами, поэтому хватает двух цветов.',
    'Cut the corners of a cube down to the midpoints of its edges and you get a cuboctahedron; the octahedron gives the same. Here triangles touch only squares, so two colours are enough.',
  ),
  polyhedron: POLY.cuboctahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 2,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
