import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobePentagonalBipyramid15 = modularModel({
  slug: 'sonobe-pentagonal-bipyramid-15',
  title: bi('Пятиугольная бипирамида из пятнадцати модулей', 'Pentagonal bipyramid of fifteen units'),
  blurb: bi(
    'Две пятигранные пирамиды основаниями друг к другу: сплюснутый шар из десяти пирамидок.',
    'Two five-sided pyramids base to base: a flattened ball of ten pyramids.',
  ),
  note: bi(
    'Четвёртый выпуклый дельтаэдр. На его экваторе вершины встречают по четыре грани, а на полюсах по пять, поэтому на полюсах пирамидки сходятся пятилучевыми звёздочками, а на экваторе четырёхлучевыми.',
    'The fourth convex deltahedron. Its equator vertices meet four faces and its poles five, so at the poles the pyramids gather into five-pointed stars and on the equator into four-pointed ones.',
  ),
  polyhedron: POLY.pentagonalBipyramid(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 60,
  colours: 3,
  tags: ['sonobe', 'deltahedron'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-deltahedron'],
});
