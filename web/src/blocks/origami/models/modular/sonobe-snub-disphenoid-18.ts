import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeSnubDisphenoid18 = modularModel({
  slug: 'sonobe-snub-disphenoid-18',
  title: bi('Плосконосый двуклинник из восемнадцати модулей', 'Snub disphenoid of eighteen units'),
  blurb: bi(
    'Самый странный из дельтаэдров: двенадцать граней без единой оси пятого или шестого порядка, и каждая со своей пирамидкой.',
    'The oddest of the deltahedra: twelve faces with no five- or six-fold axis, each with its own pyramid.',
  ),
  note: bi(
    'Пятый выпуклый дельтаэдр. Его координаты выражаются через корень кубического уравнения, а собирать его удобнее всего по сборочной карте, потому что вершины здесь двух видов.',
    'The fifth convex deltahedron. Its coordinates involve the root of a cubic equation, and it is easiest to assemble from the assembly map, because its vertices are of two kinds.',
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
