import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardDomino2 = modularModel({
  slug: 'card-domino-2',
  title: bi('Два куба из визиток на планках', 'Two business-card cubes on joint strips'),
  blurb: bi(
    'Два куба соединяют четырьмя планками и закрывают облицовкой. Это первая составная модель из визиток в курсе.',
    'Two cubes are joined by four strips and covered. This is the first compound business-card model in the course.',
  ),
  note: bi(
    'Кубы ставят вплотную, и на каждой из четырёх плоскостей, общих для обоих кубов, под их клапаны заводят планку. Потом наружные грани закрывают облицовкой, и шов исчезает.',
    'The cubes are set side by side, and on each of the four planes the two cubes share a strip is slid under their flaps. Then the outer faces are covered, and the seam disappears.',
  ),
  polyhedron: cubeCompound('card-domino-2', [[0, 0, 0], [1, 0, 0]]),
  scheme: 'card-cube',
  difficulty: 2,
  colours: 1,
  tags: ['card', 'compound'],
  techniques: ['origami.business-card-cube'],
  sources: [],
  cells: [[0, 0, 0], [1, 0, 0]],
  covered: true,
});
