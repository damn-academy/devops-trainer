import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardCorner4 = modularModel({
  slug: 'card-corner-4',
  title: bi('Уголок из четырёх кубов', 'Corner of four cubes'),
  blurb: bi(
    'К кубу из визиток приставляют ещё три куба, по одному к трём его граням в трёх направлениях, и получается деталь, из которой удобно собирать большие конструкции.',
    'Three more cubes are set against three faces of a cube, one in each direction, and the result is a part from which large structures are easy to build.',
  ),
  note: bi(
    'У центрального куба три грани заняты соседями, поэтому планки здесь лежат только на тех плоскостях, где у двух кубов рядом наружные грани. Такие уголки удобно собирать заранее, а потом соединять в губку.',
    'Three faces of the central cube are taken by neighbours, so the strips lie only on planes where two cubes have outer faces side by side. Such corners are handy to build in advance and then join into a sponge.',
  ),
  polyhedron: cubeCompound('card-corner-4', [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]),
  scheme: 'card-cube',
  difficulty: 3,
  colours: 1,
  tags: ['card', 'compound'],
  techniques: ['origami.business-card-cube'],
  sources: [],
  cells: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  covered: true,
});
