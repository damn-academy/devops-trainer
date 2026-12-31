import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeTriaugmentedPrism21 = modularModel({
  slug: 'sonobe-triaugmented-prism-21',
  title: bi('Трижды наращённая призма из двадцати одного модуля', 'Triaugmented prism of twenty-one units'),
  blurb: bi(
    'На каждую боковую грань треугольной призмы ставят пирамиду, и получается многогранник из четырнадцати треугольников с двадцатью одним ребром.',
    'A pyramid is set on each side face of a triangular prism, giving a solid of fourteen triangles with twenty-one edges.',
  ),
  note: bi(
    'Это шестой выпуклый дельтаэдр. На нём хорошо видно, как многогранник из одних треугольников получается из призмы, когда её квадратные грани закрывают пирамидами.',
    'This is the sixth convex deltahedron. It shows well how a polyhedron of triangles comes from a prism once its square faces are capped with pyramids.',
  ),
  polyhedron: POLY.triaugmentedPrism(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 84,
  colours: 3,
  tags: ['sonobe', 'deltahedron'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-deltahedron'],
});
