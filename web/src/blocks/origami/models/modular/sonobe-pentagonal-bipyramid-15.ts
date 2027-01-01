import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobePentagonalBipyramid15 = modularModel({
  slug: 'sonobe-pentagonal-bipyramid-15',
  title: bi('Пятиугольная бипирамида из пятнадцати модулей', 'Pentagonal bipyramid of fifteen units'),
  blurb: bi(
    'Две пятиугольные пирамиды, соединённые основаниями, образуют сплюснутый шар из десяти пирамидок.',
    'Two pentagonal pyramids joined base to base make a flattened ball of ten pyramids.',
  ),
  note: bi(
    'Это четвёртый выпуклый дельтаэдр. В каждой вершине экватора сходятся четыре грани, а на полюсах по пять, поэтому на полюсах пирамидки сходятся пятилучевыми звёздочками, а на экваторе четырёхлучевыми.',
    'This is the fourth convex deltahedron. Its equator vertices meet four faces and its poles five, so at the poles the pyramids gather into five-pointed stars and on the equator into four-pointed ones.',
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
