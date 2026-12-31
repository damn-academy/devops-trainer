import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanTruncatedTetrahedron = modularModel({
  slug: 'archimedean-truncated-tetrahedron',
  title: bi('Усечённый тетраэдр', 'Truncated tetrahedron'),
  blurb: bi(
    'Четыре шестиугольника и четыре треугольника собирают на восемнадцати скрепках в тетраэдр, у которого углы срезаны на треть длины рёбер.',
    'Four hexagons and four triangles are joined with eighteen clips into a tetrahedron with its corners cut off a third of the way along the edges.',
  ),
  note: bi(
    'Каждые два шестиугольника здесь соседствуют, поэтому все четыре должны быть разного цвета, и меньше чем четырьмя цветами не обойтись. Треугольники соседствуют только с шестиугольниками, и каждый треугольник может взять цвет того шестиугольника, которого он не касается.',
    'Every two hexagons here are neighbours, so all four must differ in colour, and fewer than four colours will not do. The triangles touch only hexagons, and each triangle can take the colour of the hexagon it does not touch.',
  ),
  polyhedron: POLY.truncatedTetrahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 4,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
