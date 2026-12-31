import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanTruncatedOctahedron = modularModel({
  slug: 'archimedean-truncated-octahedron',
  title: bi('Усечённый октаэдр', 'Truncated octahedron'),
  blurb: bi(
    'Восемь шестиугольников и шесть квадратов собирают на тридцати шести скрепках в многогранник, копиями которого можно заполнить пространство без щелей.',
    'Eight hexagons and six squares are joined with thirty-six clips into a solid whose copies fill space without gaps.',
  ),
  note: bi(
    'Если заполнить пространство такими многогранниками, вокруг каждого ребра сойдутся три многогранника, и между ними не останется зазоров. Сложите два-три таких многогранника, и они встанут друг к другу квадратными и шестиугольными гранями без зазоров.',
    'If space is filled with these solids, three of them meet round every edge, and no gaps are left between them. Fold two or three and they fit together along their square and hexagonal faces with no gaps.',
  ),
  polyhedron: POLY.truncatedOctahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 3,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean', 'wiki-truncated-octahedron'],
});
