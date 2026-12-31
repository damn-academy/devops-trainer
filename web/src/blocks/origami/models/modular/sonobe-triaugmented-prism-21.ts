import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeTriaugmentedPrism21 = modularModel({
  slug: 'sonobe-triaugmented-prism-21',
  title: bi('Трижды наращённая призма из двадцати одного модуля', 'Triaugmented prism of twenty-one units'),
  blurb: bi(
    'Треугольная призма, на каждую боковую грань которой поставили пирамиду: четырнадцать треугольников и двадцать одно ребро.',
    'A triangular prism with a pyramid set on each side face: fourteen triangles and twenty-one edges.',
  ),
  note: bi(
    'Шестой выпуклый дельтаэдр. Из него хорошо видно, как многогранник из треугольников получается из призмы, когда квадратные грани закрывают пирамидами.',
    'The sixth convex deltahedron. It shows well how a polyhedron of triangles comes from a prism once its square faces are capped with pyramids.',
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
