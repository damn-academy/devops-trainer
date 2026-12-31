import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicTetrahedron = modularModel({
  slug: 'platonic-tetrahedron',
  title: bi('Тетраэдр из граней', 'Tetrahedron of faces'),
  blurb: bi(
    'Тетраэдр собирают из четырёх треугольных граней на шести скрепках. Это самый простой из правильных многогранников, потому что граней у него меньше всего.',
    'The tetrahedron is assembled from four triangular faces with six clips. It is the simplest of the regular polyhedra, with the fewest faces.',
  ),
  note: bi(
    'Каждые две грани тетраэдра соседствуют, поэтому раскраска, при которой соседи различаются, требует всех четырёх цветов.',
    'Every two faces of a tetrahedron are neighbours, so a colouring in which neighbours differ needs all four colours.',
  ),
  polyhedron: POLY.tetrahedron(),
  scheme: 'face-clip',
  difficulty: 2,
  colours: 4,
  tags: ['platonic', 'tetrahedron'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-platonic'],
  featured: true,
});
