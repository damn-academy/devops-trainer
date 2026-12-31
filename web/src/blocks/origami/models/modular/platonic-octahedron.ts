import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicOctahedron = modularModel({
  slug: 'platonic-octahedron',
  title: bi('Октаэдр из граней', 'Octahedron of faces'),
  blurb: bi(
    'Восемь треугольников собирают на двенадцати скрепках в октаэдр, двойственный кубу: вершин у него столько же, сколько у куба граней.',
    'Eight triangles are joined with twelve clips into the octahedron, the dual of the cube, with as many vertices as the cube has faces.',
  ),
  note: bi(
    'В каждой вершине октаэдра сходятся четыре грани, чётное число, поэтому его грани можно раскрасить в два цвета, как шахматную доску.',
    'Four faces meet at every vertex of the octahedron, an even number, so its faces can be coloured in two colours like a chessboard.',
  ),
  polyhedron: POLY.octahedron(),
  scheme: 'face-clip',
  difficulty: 2,
  colours: 2,
  tags: ['platonic', 'octahedron'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-platonic'],
});
