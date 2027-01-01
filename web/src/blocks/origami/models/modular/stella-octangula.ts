import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const stellaOctangula = modularModel({
  slug: 'stella-octangula',
  title: bi('Звёздчатый октаэдр Кеплера', 'Kepler\'s stella octangula'),
  blurb: bi(
    'Двадцать четыре треугольника собирают на тридцати шести скрепках в звезду, которую можно видеть как восемь правильных тетраэдров на гранях октаэдра или как два тетраэдра, проросшие друг сквозь друга.',
    'Twenty-four triangles are joined with thirty-six clips into a star that can be seen as eight regular tetrahedra on the faces of an octahedron, or as two tetrahedra grown through each other.',
  ),
  note: bi(
    'Кеплер получил эту звезду, продолжив грани октаэдра до пересечения, и назвал её stella octangula, «восьмиконечной звездой». В сборке рёбра двух видов: на выпуклых рёбрах плавник стоит снаружи, а во впадинах между лучами он уходит в щель.',
    'Kepler obtained this star by extending the faces of the octahedron until they meet and named it the "eight-pointed star". The assembly has edges of two kinds: on the convex ones the fin stands outside, and in the hollows between the points it goes into the crevice.',
  ),
  polyhedron: POLY.stellaOctangula(),
  scheme: 'face-clip',
  difficulty: 4,
  colours: 3,
  tags: ['stellation', 'star'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-stellation'],
  occasions: ['new-year'],
});
