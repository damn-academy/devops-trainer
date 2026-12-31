import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicCube = modularModel({
  slug: 'platonic-cube',
  title: bi('Куб из граней', 'Cube of faces'),
  blurb: bi(
    'Куб собирают из шести квадратных граней на двенадцати скрепках, и вдоль каждого ребра стоит плавник.',
    'The cube is assembled from six square faces with twelve clips, and a fin stands along every edge.',
  ),
  note: bi(
    'Противоположные грани куба не соприкасаются, поэтому трёх цветов достаточно: каждый цвет занимает пару противоположных граней.',
    'Opposite faces of a cube do not touch, so three colours are enough: each colour takes a pair of opposite faces.',
  ),
  polyhedron: POLY.cube(),
  scheme: 'face-clip',
  difficulty: 2,
  colours: 3,
  tags: ['platonic', 'cube'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-platonic'],
});
