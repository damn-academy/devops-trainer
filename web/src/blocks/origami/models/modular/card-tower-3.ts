import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardTower3 = modularModel({
  slug: 'card-tower-3',
  title: bi('Башня из трёх кубов', 'Tower of three cubes'),
  blurb: bi(
    'Три куба из визиток друг на друге, восемь планок и четырнадцать облицовок.',
    'Three business-card cubes stacked, eight strips and fourteen covers.',
  ),
  note: bi(
    'Каждый шов между кубами держат четыре планки на четырёх боковых плоскостях. Башня показывает, как растёт число деталей: кубов три, а визиток уже пятьдесят.',
    'Each seam between cubes is held by four strips on the four side planes. The tower shows how the part count grows: three cubes already take fifty cards.',
  ),
  polyhedron: cubeCompound('card-tower-3', [[0, 0, 0], [0, 0, 1], [0, 0, 2]]),
  scheme: 'card-cube',
  difficulty: 2,
  colours: 1,
  tags: ['card', 'compound'],
  techniques: ['origami.business-card-cube'],
  sources: [],
  cells: [[0, 0, 0], [0, 0, 1], [0, 0, 2]],
  covered: true,
});
