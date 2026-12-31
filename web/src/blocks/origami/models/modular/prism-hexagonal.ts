import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const prismHexagonal = modularModel({
  slug: 'prism-hexagonal',
  title: bi('Шестигранная коробочка', 'Hexagonal box'),
  blurb: bi(
    'Два шестиугольника и шесть квадратов собирают на восемнадцати скрепках в призму, похожую на коробочку для подарка.',
    'Two hexagons and six squares are joined with eighteen clips into a prism that looks like a gift box.',
  ),
  note: bi(
    'Шесть квадратов по кругу раскрашиваются через один в два цвета, а оба шестиугольника касаются всех квадратов, но не друг друга, поэтому им хватает третьего цвета на двоих.',
    'The six squares round the side take two colours, alternating, and both hexagons touch every square but not each other, so they share a third colour.',
  ),
  polyhedron: POLY.hexagonalPrism(),
  scheme: 'face-clip',
  difficulty: 2,
  colours: 3,
  tags: ['prism', 'box', 'gift'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-hexagonal-prism'],
  occasions: ['new-year'],
});
