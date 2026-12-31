import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeIcosahedron30 = modularModel({
  slug: 'sonobe-icosahedron-30',
  title: bi('Шар из тридцати модулей', 'Thirty-unit ball'),
  blurb: bi(
    'Икосаэдр с двадцатью пирамидками — самый известный шар из модулей Сонобе, и его часто вешают на ёлку.',
    'An icosahedron with twenty pyramids is the best-known Sonobe ball and a common tree decoration.',
  ),
  note: bi(
    'Это последний и самый большой выпуклый дельтаэдр. На его тридцать рёбер уходит тридцать модулей, и если взять модули трёх цветов, каждая пирамидка получается трёхцветной.',
    'This is the last and largest convex deltahedron. Its thirty edges take thirty units, and with units in three colours every pyramid comes out in three colours.',
  ),
  polyhedron: POLY.icosahedron(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 120,
  colours: 3,
  tags: ['sonobe', 'icosahedron', 'ball', 'classic'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-platonic'],
  occasions: ['new-year', 'party'],
  featured: true,
});
