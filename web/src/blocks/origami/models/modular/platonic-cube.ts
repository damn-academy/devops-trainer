import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicCube = modularModel({
  slug: 'platonic-cube',
  title: bi('Куб из граней', 'Cube of faces'),
  blurb: bi(
    'Шесть квадратных граней, двенадцать скрепок и плавники вдоль каждого ребра.',
    'Six square faces, twelve clips and a fin along every edge.',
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
