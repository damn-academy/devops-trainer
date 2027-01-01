// Lesson origami.m09.lab «Практика: мокрые модели» (module 9, lesson 6):
// five models of the animals category folded on real paper, wet, with the
// camera check after each.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { BLOCK, NB, photo, player, text, titled } from './kit';
import { S9, src } from './sources';

const model = (slug: string, title: [string, string], ru: string, en: string): Section[] => [
  titled(`${slug}-intro`, bi(title[0], title[1]), ru, en, 'practice'),
  ...player(slug, `origami.model.${slug}`),
  photo(`${slug}-photo`, `origami.model.${slug}`),
];

export const m09Lab: Lesson = {
  id: 'origami.m09.lab',
  block: BLOCK,
  title: bi('Практика: мокрые модели', 'Practice: wet folded models'),
  summary: bi(
    'Пять голов зверей из каталога, сложенных мокрыми из плотной бумаги: мордочка лисы, мышь, рысь, медведь и бык.',
    'Five animal heads from the catalogue, wet folded from heavy paper: the fox face, the mouse, the lynx, the bear and the bull.'),
  introduces: [],
  uses: ['origami.wet-folding', 'origami.shaping', 'origami.paper-weight-gsm'],
  tier: 'core',
  minutes: 60,
  sections: [
    text('intro',
      `В этом уроке нужна настоящая бумага: пять листов слоновьей кожи или плотного танта, влажная ткань и несколько скрепок. Все пять моделей складываются из треугольника, поэтому шаги у них похожи, а разница в положении ушей и носа. Эта похожесть и нужна: вы будете думать не о схеме, а о воде и о лепке. Складывайте каждую модель сначала сухой, чтобы запомнить шаги, а затем мокрой, и после каждой наведите на неё камеру: поверх кадра ляжет контур эталона.`,
      `This lesson needs real paper: five sheets of elephant hide or heavy tant, a damp cloth and a few clips. All five models are folded from a triangle, so their steps are alike, and they differ in where the ears and the nose go. That likeness is the point: you will think about the water and the shaping rather than the diagram. Fold each model dry first to learn the steps, then wet, and after each one point the camera at it: the outline of the reference lies over the frame.`,
      'practice'),
    ...model('fox-face', ['Мордочка лисы', 'The fox face'],
      `Квадрат 25–35${NB}см. Мордочку лисы вы уже складывали в уроке о мокром складывании; теперь сложите её мокрой до конца и выгните щёки вперёд, чтобы мордочка встала на стол.`,
      `A 25–35${NB}cm square. You already folded the fox face in the lesson on wet folding; now fold it wet to the end and curve the cheeks forward so that the face stands on the table.`),
    ...model('mouse', ['Мышь', 'The mouse'],
      `Квадрат 15–25${NB}см. У мыши крупные уши со скруглёнными кончиками: подогните их назад влажными, и они станут круглыми без единого острого сгиба.`,
      `A 15–25${NB}cm square. The mouse has large ears with rounded tips: turn them back while damp, and they become round without a single sharp crease.`),
    ...model('lynx', ['Рысь', 'The lynx'],
      `Квадрат 15–25${NB}см. Уши рыси острые и стоят над широкими скулами. После последнего шага слегка раскройте уши влажными пальцами, а затем выгните скулы вперёд, чтобы морда стала широкой.`,
      `A 15–25${NB}cm square. The lynx’s ears are pointed and stand above its wide cheekbones. After the last step open the ears slightly with damp fingers, then curve the cheekbones forward so that the face becomes wide.`),
    ...model('bear', ['Медведь', 'The bear'],
      `Квадрат 15–25${NB}см. В уроке о лепке вы выгибали щёки мордочки лисы на экране; теперь сделайте то же руками с медведем: выгните щёки вперёд от середины морды к краям.`,
      `A 15–25${NB}cm square. In the lesson on shaping you curved the fox face’s cheeks on screen; now do the same by hand with the bear: curve the cheeks forward from the middle of the face to the edges.`),
    ...model('bull', ['Бык', 'The bull'],
      `Квадрат 25–35${NB}см, лучше чёрный. Уши быка опущены на щёки, а подбородок загнут обоими слоями. Выгните лоб вперёд, чтобы голова стала тяжёлой и упрямой.`,
      `A 25–35${NB}cm square, black is best. The bull’s ears lie down over the cheeks, and the chin is folded up through both layers. Curve the forehead forward so that the head looks heavy and stubborn.`),
  ],
  sources: src([S9.wetFolding, S9.elephantHide, S9.paperGuide]),
};
