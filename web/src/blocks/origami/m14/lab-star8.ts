// Module 14, practice «База с восемью лучами»: pack eight equal flaps from
// one point, see why the bird base's corners are no longer enough, and fold
// the course's eight-ray base on real paper.

import type { Lesson } from '../../../core/types';
import { bi, design, note, player, selfcheck, src, text } from './kit';
import { M14_SOURCES as S } from './sources';
import { STAR8 } from './trees';

export const labStar8: Lesson = {
  id: 'origami.m14.lab-star8',
  block: 'origami',
  title: bi('Практика: база с восемью лучами', 'Practice: an eight-ray base'),
  summary: bi(
    'Восемь одинаковых клапанов из одной точки — база осьминога, паука без туловища или восьмиконечной звезды. Вы упаковываете восемь кругов, находите масштаб и складываете из бумаги восьмиконечную звезду, у которой клапанами служат только четыре луча.',
    'Eight equal flaps from one point make the base of an octopus, a spider without a body or an eight-pointed star. You pack eight circles, find the scale and fold an eight-pointed star in which only four rays are flaps.',
  ),
  introduces: [],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.scale-of-base', 'origami.active-path', 'origami.molecule'],
  tier: 'core',
  minutes: 45,
  sources: src([S.ods, S.gfa]),
  sections: [
    text(
      'intro',
      'Четыре угла квадрата дают четыре клапана длиной в половину стороны, и для журавля этого хватает. Если клапанов нужно восемь, углов на всех не хватит: четыре клапана встанут на края, и масштаб упадёт. Насколько упадёт и где встанут новые кончики, вы найдёте сами, а потом сложите звезду, которая получает восемь лучей всего из четырёх клапанов.',
      'The four corners of the square give four flaps half a side long, and for a crane that is enough. If eight flaps are needed, there are not enough corners for all: four flaps will go onto edges, and the scale will drop. You will find out how far it drops and where exactly the new tips go, and then fold a star that gets eight rays from only four flaps.',
      'hook',
    ),
    ...design(
      'pack',
      {
        mode: 'circles',
        preset: 'star8',
        lockTree: true,
        task: {
          kind: 'pack',
          id: 'origami.m14.pack-star8',
          prompt: bi('Упакуйте восемь одинаковых кругов с масштабом не меньше 0,25.', 'Pack eight equal circles with a scale of at least 0.25.'),
          tree: STAR8,
          minScale: 0.25,
        },
      },
      bi(
        'Начните с очевидного: четыре круга в углы, четыре в середины сторон. Посмотрите, какой получится масштаб, а затем попробуйте сдвинуть круги сторон внутрь листа.',
        'Start with the obvious: four circles in the corners, four in the middles of the sides. See what scale you get, then try moving the side circles into the sheet.',
      ),
      bi(
        'Перетаскивайте центры. Задание засчитывается при масштабе не меньше 0,25. Касающиеся пары соединены линией: по ним видно, какие клапаны мешают расти базе.',
        'Drag the centres. The task counts at a scale of at least 0.25. Touching pairs are joined by a line: they show which flaps keep the base from growing.',
      ),
      'practice',
    ),
    text(
      'why',
      'Расстановка «углы и середины сторон» даёт масштаб 0,25: соседние кончики на краю стоят в половине стороны друг от друга, а путь между ними — две единицы. Лучшая известная расстановка сдвигает четыре кончика с середин сторон внутрь листа, примерно на 0,13 стороны от края, так что каждый из них оказывается одинаково далеко от двух ближних углов и от двух соседних внутренних кончиков, и масштаб чуть подрастает, примерно до 0,259. Срединные клапаны при этом становятся толще угловых, и это видно на сложенной базе.',
      'The “corners and side middles” arrangement gives a scale of 0.25: neighbouring tips on an edge stand half a side apart, and the path between them is two units. The best known arrangement moves the four tips from the side middles into the sheet, about 0.13 of a side from the edge, so that each of them is equally far from the two nearest corners and from its two inner neighbours, and the scale grows a little, to about 0.259. The inner flaps then become thicker than the corner ones, and this shows on the folded base.',
    ),
    text(
      'fold-intro',
      'Восемь лучей обходятся дешевле, если не требовать, чтобы каждый луч был клапаном. Сложите звезду из базовой формы «блинчик»: четыре её луча дают отогнутые клапаны, а ещё четыре луча дают углы квадрата, которые не стоят ни одного клапана. Сравните, сколько бумаги уходит на луч-клапан здесь и в базе, которую вы только что упаковали.',
      'Eight rays cost less if not every ray has to be a flap. Fold a star from the blintz base: four of its rays come from flaps folded back out, and four more come from the corners of the square, which cost no flap at all. Compare how much paper a flap ray takes here and in the base you have just packed.',
      'practice',
    ),
    player('fold', 'origami.model.design-star8'),
    selfcheck('check', 'origami.model.design-star8'),
    note(
      'summary',
      'Восемь одинаковых клапанов уже не помещаются в углы: четыре кончика уходят на края или внутрь листа, и масштаб падает с 0,5 у журавля до 0,25–0,26. Каждый лишний клапан стоит бумаги, и метод кругов показывает, во что обходится каждый. Звезда из «блинчика» показывает обходной путь: луч, которому не нужно быть отдельным клапаном, можно взять из угла сложенной фигуры.',
      'Eight equal flaps no longer fit into the corners: four tips go onto edges or into the sheet, and the scale drops from the crane’s 0.5 to 0.25–0.26. Every extra flap costs paper, and the circle method shows how much. The blintz star shows the way around it: a ray that does not have to be a separate flap can come from a corner of the folded shape.',
    ),
  ],
};
