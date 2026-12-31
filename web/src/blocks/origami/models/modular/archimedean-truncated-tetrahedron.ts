import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanTruncatedTetrahedron = modularModel({
  slug: 'archimedean-truncated-tetrahedron',
  title: bi('Усечённый тетраэдр', 'Truncated tetrahedron'),
  blurb: bi(
    'Четыре шестиугольника и четыре треугольника на восемнадцати скрепках: тетраэдр, у которого углы срезаны на треть длины рёбер.',
    'Four hexagons and four triangles on eighteen clips: a tetrahedron with its corners cut off a third of the way along the edges.',
  ),
  note: bi(
    'Каждые два шестиугольника здесь соседствуют, поэтому все четыре должны быть разного цвета, и меньше чем четырьмя цветами не обойтись; треугольники соседствуют только с шестиугольниками.',
    'Every two hexagons here are neighbours, so all four must differ in colour, and fewer than four colours will not do; the triangles touch only hexagons.',
  ),
  polyhedron: POLY.truncatedTetrahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 4,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean'],
});
