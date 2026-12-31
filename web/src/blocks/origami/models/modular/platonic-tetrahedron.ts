import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicTetrahedron = modularModel({
  slug: 'platonic-tetrahedron',
  title: bi('Тетраэдр из граней', 'Tetrahedron of faces'),
  blurb: bi(
    'Четыре треугольные грани и шесть скрепок: самый маленький из правильных многогранников.',
    'Four triangular faces and six clips: the smallest of the regular polyhedra.',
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
