import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeBall90 = modularModel({
  slug: 'sonobe-ball-90',
  title: bi('Шар из девяноста модулей', 'Ninety-unit ball'),
  blurb: bi(
    'Додекаэдр, на каждую грань которого поставлена пятиугольная пирамида из равносторонних треугольников, и шестьдесят пирамидок Сонобе поверх: почти круглый шар.',
    'A dodecahedron with a pyramid of equilateral triangles on every face and sixty Sonobe pyramids on top: an almost round ball.',
  ),
  note: bi(
    'Девяносто рёбер этого многогранника дают девяносто модулей. Он уже не выпуклый: вдоль рёбер исходного додекаэдра поверхность чуть прогибается внутрь, и модули там вставляются глубже.',
    'The ninety edges of this polyhedron give ninety units. It is no longer convex: along the edges of the original dodecahedron the surface dips slightly inwards, and the units go deeper there.',
  ),
  polyhedron: POLY.pentakisDodecahedron(),
  scheme: 'edge',
  difficulty: 4,
  minutes: 300,
  colours: 3,
  tags: ['sonobe', 'ball', 'large'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-platonic'],
  occasions: ['new-year'],
});
