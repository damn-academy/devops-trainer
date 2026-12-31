import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanRhombicuboctahedron = modularModel({
  slug: 'archimedean-rhombicuboctahedron',
  title: bi('Ромбокубооктаэдр', 'Rhombicuboctahedron'),
  blurb: bi(
    'Восемь треугольников и восемнадцать квадратов на сорока восьми скрепках.',
    'Eight triangles and eighteen squares on forty-eight clips.',
  ),
  note: bi(
    'Его поясом служат восемь квадратов, а сверху и снизу — по шапке из квадратов и треугольников. Квадраты пояса соседствуют друг с другом, поэтому одного цвета на все квадраты не хватит, но двух цветов достаточно: квадраты пояса чередуются, а треугольники берут цвет, которого нет у их соседей.',
    'Its belt is eight squares, with a cap of squares and triangles above and below. The squares of the belt touch each other, so one colour cannot cover all the squares, but two colours are enough: the belt squares alternate, and each triangle takes the colour its neighbours lack.',
  ),
  polyhedron: POLY.rhombicuboctahedron(),
  scheme: 'face-clip',
  difficulty: 4,
  colours: 2,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
