import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeGyroelongatedBipyramid24 = modularModel({
  slug: 'sonobe-gyroelongated-bipyramid-24',
  title: bi('Скрученная бипирамида из двадцати четырёх модулей', 'Gyroelongated bipyramid of twenty-four units'),
  blurb: bi(
    'Квадратную антипризму закрывают пирамидами сверху и снизу, и получается многогранник с шестнадцатью гранями и двадцатью четырьмя рёбрами, по модулю на каждое ребро.',
    'A square antiprism is capped with pyramids above and below, giving a solid with sixteen faces and twenty-four edges, one unit per edge.',
  ),
  note: bi(
    'Это седьмой выпуклый дельтаэдр, который полностью называется скрученной удлинённой квадратной бипирамидой. Два квадрата посередине повёрнуты друг относительно друга на 45°, а пояс из восьми треугольников соединяет их зигзагом; отсюда слово «скрученная».',
    'This is the seventh convex deltahedron, in full the gyroelongated square bipyramid. The two squares in the middle are turned 45° against each other, and a belt of eight triangles joins them in a zigzag; hence "gyro-".',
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
