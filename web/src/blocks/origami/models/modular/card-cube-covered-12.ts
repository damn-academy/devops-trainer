import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardCubeCovered12 = modularModel({
  slug: 'card-cube-covered-12',
  title: bi('Куб из визиток с облицовкой', 'Covered business-card cube'),
  blurb: bi(
    'Куб из шести визиток, на каждую грань которого надета ещё одна визитка: клапаны спрятаны, грани гладкие.',
    'A six-card cube with one more card slipped over each face: the flaps are hidden and the faces are smooth.',
  ),
  note: bi(
    'Облицовочная карточка складывается так же, как модуль, и её клапаны заходят под клапаны соседних граней. Шесть граней — шесть облицовок, всего двенадцать визиток.',
    'A cover card is folded like a unit, and its flaps go under the flaps of the neighbouring faces. Six faces take six covers, twelve cards in all.',
  ),
  polyhedron: cubeCompound('card-cube-covered-12', [[0, 0, 0]]),
  scheme: 'card-cube',
  difficulty: 2,
  colours: 1,
  tags: ['card', 'cube'],
  techniques: ['origami.business-card-cube'],
  sources: [],
  cells: [[0, 0, 0]],
  covered: true,
});
