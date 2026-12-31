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
    'Седьмой выпуклый дельтаэдр, скрученная удлинённая квадратная бипирамида. Два квадрата посередине повёрнуты друг относительно друга на 45°, а пояс из восьми треугольников соединяет их зигзагом; отсюда слово «скрученная».',
    'The seventh convex deltahedron, the gyroelongated square bipyramid. The two squares in the middle are turned 45° against each other, and a belt of eight triangles joins them in a zigzag; hence "gyro-".',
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
