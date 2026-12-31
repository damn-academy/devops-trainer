import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeBipyramid9 = modularModel({
  slug: 'sonobe-bipyramid-9',
  title: bi('Треугольная бипирамида из девяти модулей', 'Triangular bipyramid of nine units'),
  blurb: bi(
    'Две треугольные пирамиды соединяют основаниями, и на каждой из шести граней встаёт пирамидка Сонобе.',
    'Two triangular pyramids are joined at their bases, and a Sonobe pyramid rises on each of the six faces.',
  ),
  note: bi(
    'Это второй из восьми выпуклых дельтаэдров, то есть многогранников, у которых все грани — равносторонние треугольники. Девять рёбер дают девять модулей.',
    'This is the second of the eight convex deltahedra, the polyhedra whose faces are all equilateral triangles. Nine edges give nine units.',
  ),
  polyhedron: POLY.triangularBipyramid(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 36,
  colours: 3,
  tags: ['sonobe', 'deltahedron'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-deltahedron'],
});
