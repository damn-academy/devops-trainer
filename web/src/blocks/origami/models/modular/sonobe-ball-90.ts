import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeBall90 = modularModel({
  slug: 'sonobe-ball-90',
  title: bi('Шар из девяноста модулей', 'Ninety-unit ball'),
  blurb: bi(
    'На каждую грань додекаэдра ставят пятиугольную пирамиду из равносторонних треугольников, поверх треугольников встают шестьдесят пирамидок Сонобе, и получается почти круглый шар.',
    'A pyramid of equilateral triangles is set on every face of a dodecahedron, sixty Sonobe pyramids rise over the triangles, and the result is an almost round ball.',
  ),
  note: bi(
    'Девяносто рёбер этого многогранника дают девяносто модулей. Этот многогранник уже не выпуклый: вдоль рёбер исходного додекаэдра поверхность чуть прогибается внутрь, и модули там вставляются глубже.',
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
