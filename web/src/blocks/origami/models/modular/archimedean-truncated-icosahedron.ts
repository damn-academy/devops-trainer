import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const archimedeanTruncatedIcosahedron = modularModel({
  slug: 'archimedean-truncated-icosahedron',
  title: bi('Усечённый икосаэдр, «мяч»', 'Truncated icosahedron, the "football"'),
  blurb: bi(
    'Двенадцать пятиугольников и двадцать шестиугольников собирают на девяноста скрепках, и они складываются в рисунок футбольного мяча.',
    'Twelve pentagons and twenty hexagons are joined with ninety clips into the pattern of a football.',
  ),
  note: bi(
    'Каждый пятиугольник окружён шестиугольниками. Из формулы Эйлера следует, что в таком мяче пятиугольников всегда ровно двенадцать, сколько бы ни было шестиугольников.',
    'Every pentagon is surrounded by hexagons. Euler\'s formula implies that such a ball always has exactly twelve pentagons, however many hexagons it has.',
  ),
  polyhedron: POLY.truncatedIcosahedron(),
  scheme: 'face-clip',
  difficulty: 4,
  colours: 4,
  tags: ['archimedean', 'ball'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-archimedean', 'wiki-fullerene'],
  featured: true,
});
