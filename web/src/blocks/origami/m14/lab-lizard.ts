// Module 14, practice «База ящерицы»: design the lizard base in fold.design
// (a packing task, then the molecules) and fold the course's lizard on real
// paper with the player and the self-check.

import type { Lesson } from '../../../core/types';
import { bi, design, note, player, selfcheck, src, text } from './kit';
import { M14_SOURCES as S } from './sources';
import { LIZARD } from './trees';

export const labLizard: Lesson = {
  id: 'origami.m14.lab-lizard',
  block: 'origami',
  title: bi('Практика: база ящерицы', 'Practice: a lizard base'),
  summary: bi(
    'Вы проектируете базу ящерицы с головой, четырьмя лапами и хвостом: рисуете дерево, упаковываете круги и реку туловища, строите молекулы, а затем складываете ящерицу курса из настоящей бумаги.',
    'You design a lizard base with a head, four legs and a tail: draw the tree, pack the circles and the river of the body, build the molecules, then fold the course’s lizard from real paper.',
  ),
  introduces: [],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.river', 'origami.scale-of-base', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 60,
  sources: src([S.ods, S.algorithm]),
  sections: [
    text(
      'intro',
      'Эта практика проходит путь проектировщика целиком. Сначала вы получите ящерицу на бумаге в виде дерева и упаковки, затем [[origami.crease-pattern|схему сгибов]], или развёртку, из молекул, а в конце сложите из квадрата ящерицу курса и сравните её базу со своей. Для складывания возьмите тонкую бумагу, лучше всего кальку или тонкую упаковочную, квадрат со стороной от 25\u00a0см: в базе с восемью клапанами много слоёв, и на толстой бумаге они не лягут.',
      'This practice walks the designer’s whole path. First you get the lizard on paper as a tree and a packing, then a [[origami.crease-pattern|crease pattern]] of molecules, and at the end you fold the course’s lizard from a square and compare its base with yours. For folding take thin paper, ideally tracing paper or thin wrapping paper, a square with a side of 25\u00a0cm or more: a base with eight flaps has many layers, and on thick paper they will not lie flat.',
      'hook',
    ),
    ...design(
      'pack',
      {
        mode: 'rivers',
        preset: 'lizard',
        task: {
          kind: 'pack',
          id: 'origami.m14.pack-lizard',
          prompt: bi('Упакуйте круги ящерицы (все палочки длины 1) с масштабом не меньше 0,25 и без перекрытий.', 'Pack the lizard’s circles (all sticks of length 1) with a scale of at least 0.25 and no overlaps.'),
          tree: LIZARD,
          minScale: 0.25,
        },
      },
      bi(
        'У ящерицы шесть клапанов одной длины: голова и передние лапы растут из плеч, задние лапы и хвост из таза, а между плечами и тазом туловище той же длины. Подумайте, какие клапаны лучше поставить в углы, а какие на края, прежде чем двигать круги: тонкий хвост просится в угол.',
        'The lizard has six flaps of equal length: the head and front legs grow from the shoulders, the hind legs and the tail from the hips, and between shoulders and hips lies a body of the same length. Think which flaps go into corners and which onto edges before you move the circles: the thin tail wants a corner.',
      ),
      bi(
        'Перетаскивайте центры кругов; река туловища рисуется сама. Задача решена, когда масштаб достигает 0,25. «Подобрать» можно нажать после того, как попробуете сами, и сравнить результат со своим.',
        'Drag the circle centres; the river of the body draws itself. The task is solved when the scale reaches 0.25. Press “Fit” after you have tried yourself and compare its result with yours.',
      ),
      'practice',
    ),
    ...design(
      'cp',
      { mode: 'molecule', preset: 'lizard' },
      bi(
        'Теперь постройте из упаковки схему сгибов. Найдите активные пути, многоугольники и молекулы, а затем включите «Сложить» и проверьте, что тень сложенной базы повторяет дерево ящерицы.',
        'Now build a crease pattern from the packing. Find the active paths, polygons and molecules, then switch on “Fold” and check that the shadow of the folded base repeats the lizard tree.',
      ),
      bi(
        'Кнопка ▶ ведёт построение по шагам, «Подобрать» заново подбирает упаковку, «Сложить» показывает тень базы, «Скачать FOLD» сохраняет узор для Origami Simulator.',
        'The ▶ button steps through the construction, “Fit” fits the packing again, “Fold” shows the shadow of the base, “Download FOLD” saves the pattern for Origami Simulator.',
      ),
      'practice',
    ),
    text(
      'fold-intro',
      'Ящерица курса устроена проще: у её дерева нет туловища, и все клапаны растут из одной точки. Такое звёздное дерево с восемью клапанами уже сложено в классической базовой форме «лягушка»: четыре клапана растут из середин сторон листа, четыре из углов. Ящерице нужны шесть частей, поэтому два клапана из середин сторон становятся передними лапами, два других вместе образуют голову, два угловых клапана становятся задними лапами, а два других вместе с серединой листа сужаются в хвост. Складывайте по схеме и сверяйтесь с эталоном после каждого шага.',
      'The course’s lizard is simpler: its tree has no body, and all the flaps grow from one point. Such a star tree with eight flaps is already folded in the classic frog base: four flaps grow from the middles of the sides of the sheet and four from the corners. The lizard needs six parts, so two edge flaps become the front legs, the other two together form the head, two corner flaps become the hind legs, and the other two narrow into the tail together with the middle of the sheet. Fold by the diagram and compare with the reference after every step.',
      'practice',
    ),
    player('fold', 'origami.model.design-lizard'),
    selfcheck('check', 'origami.model.design-lizard'),
    note(
      'summary',
      'Вы прошли путь проектировщика: дерево, упаковка кругов с рекой туловища, активные пути и молекулы, тень базы и складывание. Сравните свою упаковку с базой ящерицы курса: река туловища стоит бумаги, и поэтому ваша ящерица с туловищем выходит из того же листа мельче, зато похожа на настоящую.',
      'You have walked the designer’s path: the tree, the packing of circles with the river of the body, active paths and molecules, the shadow of the base and the folding. Compare your packing with the course lizard’s base: the river of the body costs paper, so your lizard with a body comes out smaller from the same sheet but looks like a real one.',
    ),
  ],
};
