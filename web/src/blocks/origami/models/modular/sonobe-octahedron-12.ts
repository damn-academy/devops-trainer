import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeOctahedron12 = modularModel({
  slug: 'sonobe-octahedron-12',
  title: bi('Звезда из двенадцати модулей', 'Twelve-unit star'),
  blurb: bi(
    'Октаэдр с пирамидкой на каждой из восьми граней: классическая звезда Сонобе, которая получается в трёх цветах без одинаковых соседей.',
    'An octahedron with a pyramid on each of its eight faces: the classic Sonobe star, which works in three colours with no two alike next to each other.',
  ),
  note: bi(
    'Двенадцать рёбер октаэдра — двенадцать модулей. Раскраска в три цвета, при которой у каждой пирамидки три разных цвета, существует, и модуль 8 учит её находить.',
    'The octahedron\'s twelve edges are twelve units. A three-colouring in which every pyramid has three different colours exists, and module 8 teaches how to find it.',
  ),
  polyhedron: POLY.octahedron(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 48,
  colours: 3,
  tags: ['sonobe', 'octahedron', 'star', 'classic'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-platonic'],
  occasions: ['new-year'],
  featured: true,
});
