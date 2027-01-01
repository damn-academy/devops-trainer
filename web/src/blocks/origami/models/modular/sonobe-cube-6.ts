import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeCube6 = modularModel({
  slug: 'sonobe-cube-6',
  title: bi('Куб Сонобе из шести модулей', 'Sonobe cube of six units'),
  blurb: bi(
    'Шесть модулей Сонобе, по два каждого из трёх цветов, держат куб без клея. С этого куба, «цветной шкатулки» Мицунобу Сонобе, в 1968 году началась история модуля.',
    'Six Sonobe units, two of each of three colours, hold a cube together without glue: the unit began with this cube, Mitsunobu Sonobe\'s "Color Box", in 1968.',
  ),
  note: bi(
    'Каждый модуль даёт одну грань куба, а его два клапана уходят в карманы соседних граней; модули одного цвета ложатся на противоположные грани.',
    'Each unit makes one face of the cube, and its two tabs go into the pockets of the neighbouring faces; units of one colour lie on opposite faces.',
  ),
  polyhedron: POLY.cube(),
  scheme: 'sonobe-cube',
  difficulty: 2,
  minutes: 25,
  colours: 3,
  tags: ['sonobe', 'cube', 'classic'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe'],
  featured: true,
});
