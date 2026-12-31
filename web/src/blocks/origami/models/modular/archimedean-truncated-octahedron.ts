import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanTruncatedOctahedron = modularModel({
  slug: 'archimedean-truncated-octahedron',
  title: bi('Усечённый октаэдр', 'Truncated octahedron'),
  blurb: bi(
    'Восемь шестиугольников и шесть квадратов на тридцати шести скрепках: тело, копиями которого можно заполнить пространство без щелей.',
    'Eight hexagons and six squares on thirty-six clips: a solid whose copies fill space without gaps.',
  ),
  note: bi(
    'Одинаковые копии этого тела заполняют пространство без щелей, как кубики. Сложите два-три таких тела, и они встанут друг к другу квадратными и шестиугольными гранями без зазоров.',
    'Identical copies of this solid fill space without gaps, as cubes do. Fold two or three and they fit together along their square and hexagonal faces with no gaps.',
  ),
  polyhedron: POLY.truncatedOctahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 3,
  tags: ['archimedean'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean', 'wiki-truncated-octahedron'],
});
