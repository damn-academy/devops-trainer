import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardCubeCovered12 = modularModel({
  slug: 'card-cube-covered-12',
  title: bi('Куб из визиток с облицовкой', 'Covered business-card cube'),
  blurb: bi(
    'На каждую грань куба из шести визиток надевают ещё одну визитку, поэтому клапаны оказываются спрятаны, а грани становятся гладкими.',
    'One more card is slipped over each face of a six-card cube, so the flaps are hidden and the faces are smooth.',
  ),
  note: bi(
    'Облицовочная карточка складывается так же, как модуль, и её клапаны заходят под клапаны соседних граней. На шесть граней нужно шесть облицовок, так что всего уходит двенадцать визиток.',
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
