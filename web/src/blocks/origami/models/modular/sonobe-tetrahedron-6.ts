import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeTetrahedron6 = modularModel({
  slug: 'sonobe-tetrahedron-6',
  title: bi('Звёздчатый тетраэдр из шести модулей', 'Stellated tetrahedron of six units'),
  blurb: bi(
    'Шесть модулей ложатся на шесть рёбер тетраэдра, и над каждой его гранью вырастает пирамидка.',
    'Six units lie along the six edges of a tetrahedron, and a small pyramid rises over each of its faces.',
  ),
  note: bi(
    'Модуль Сонобе в сборке на многогранник из треугольников всегда ложится на одно ребро, поэтому модулей столько, сколько рёбер: у тетраэдра их шесть. Противоположные рёбра тетраэдра не соприкасаются, и модули на них можно взять одного цвета.',
    'In an assembly on a polyhedron of triangles a Sonobe unit always lies along one edge, so there are as many units as edges: a tetrahedron has six. Opposite edges of a tetrahedron do not touch, so the units on them can share a colour.',
  ),
  polyhedron: POLY.tetrahedron(),
  scheme: 'edge',
  difficulty: 2,
  minutes: 25,
  colours: 3,
  tags: ['sonobe', 'tetrahedron', 'star'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-platonic'],
});
