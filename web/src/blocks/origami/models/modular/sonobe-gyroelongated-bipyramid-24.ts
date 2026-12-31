import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeGyroelongatedBipyramid24 = modularModel({
  slug: 'sonobe-gyroelongated-bipyramid-24',
  title: bi('Скрученная бипирамида из двадцати четырёх модулей', 'Gyroelongated bipyramid of twenty-four units'),
  blurb: bi(
    'Квадратная антипризма с пирамидами сверху и снизу: шестнадцать граней, двадцать четыре модуля.',
    'A square antiprism capped with pyramids above and below: sixteen faces, twenty-four units.',
  ),
  note: bi(
    'Седьмой выпуклый дельтаэдр. Пояс из восьми треугольников между двумя квадратами повёрнут на 45°, отсюда «скрученная».',
    'The seventh convex deltahedron. The belt of eight triangles between the two squares is turned by 45°, hence "gyro-".',
  ),
  polyhedron: POLY.gyroelongatedBipyramid(),
  scheme: 'edge',
  difficulty: 3,
  minutes: 96,
  colours: 3,
  tags: ['sonobe', 'deltahedron'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'wiki-deltahedron'],
});
