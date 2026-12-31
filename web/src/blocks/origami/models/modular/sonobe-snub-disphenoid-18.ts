import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeSnubDisphenoid18 = modularModel({
  slug: 'sonobe-snub-disphenoid-18',
  title: bi('Плосконосый двуклинник из восемнадцати модулей', 'Snub disphenoid of eighteen units'),
  blurb: bi(
    'Дельтаэдр из двенадцати треугольников, который нельзя повернуть на треть оборота так, чтобы он совпал с собой: у него нет ни одной оси третьего порядка.',
    'A deltahedron of twelve triangles that cannot be turned a third of a full turn onto itself: it has no three-fold axis at all.',
  ),
  note: bi(
    'Это пятый выпуклый дельтаэдр. Его координаты выражаются через корень кубического уравнения, а собирать его удобнее всего по сборочной карте, потому что вершины здесь двух видов.',
    'This is the fifth convex deltahedron. Its coordinates involve the root of a cubic equation, and it is easiest to assemble from the assembly map, because its vertices are of two kinds.',
  ),
  polyhedron: POLY.snubDisphenoid(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 72,
  colours: 3,
  tags: ['sonobe', 'deltahedron'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-deltahedron'],
});
