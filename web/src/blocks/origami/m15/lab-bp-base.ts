// Module 15, practice «Сеточная база жука»: design the beetle's box-pleated
// base in fold.design (goal grid-pack on 16 × 16), then fold the course model
// origami.model.design-bp-beetle on real paper with the player and the
// self-check after each step.

import type { Lesson } from '../../../core/types';
import { bi, design, note, player, selfcheck, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const labBpBase: Lesson = {
  id: 'origami.m15.lab-bp-base',
  block: 'origami',
  title: bi('Практика: сеточная база жука', 'Practice: the beetle’s grid base'),
  summary: bi(
    'Вы раскладываете клапаны жука на сетке 16 × 16, сверяете свою раскладку с проектом курса и складываете по нему настоящую модель: сначала сетку предварительных складок, затем всю базу целиком, а потом сужаете лапы и усики.',
    'You lay out the beetle’s flaps on a 16 × 16 grid, compare your layout with the course design and fold the real model from it: first the grid of precreases, then the whole base at once, and then you narrow the legs and antennae.',
  ),
  introduces: [],
  uses: ['origami.box-pleating', 'origami.pleat-flap', 'origami.tree', 'origami.uniaxial-base', 'origami.flap'],
  tier: 'core',
  minutes: 60,
  sources: src([S.ods2, S.bpStudioApp]),
  sections: [
    text(
      'hook',
      'Жук — хорошая первая сеточная модель: у него шесть одинаковых лап, два усика и брюшко, то есть девять клапанов, и все они должны выйти тонкими и ровными. В этом уроке вы сначала спроектируете базу сами на сетке 16 × 16, а потом сложите проект курса на более крупной сетке 4 × 4 и увидите, чем раскладки отличаются. Понадобится квадрат бумаги со стороной не меньше 20 см.',
      'A beetle makes a good first grid model: it has six identical legs, two antennae and an abdomen, that is nine flaps, and all of them must come out thin and even. In this lesson you first design the base yourself on a 16 × 16 grid and then fold the course design on a coarser 4 × 4 grid, seeing how the layouts differ. You need a square of paper at least 20 cm on a side.',
      'hook',
    ),
    ...design(
      'design',
      {
        mode: 'grid',
        preset: 'beetle',
        grid: 16,
        task: {
          kind: 'grid-pack',
          id: 'origami.m15.t-beetle-grid',
          prompt: bi('Разложите на сетке 16 × 16 шесть лап, два усика и брюшко жука без наложений квадратов и рек.', 'Lay out the beetle’s six legs, two antennae and abdomen on a 16 × 16 grid with no overlapping squares or rivers.'),
          tree: 'beetle',
          grid: 16,
        },
      },
      bi(
        'Начните с проекта. Дерево жука уже нарисовано: туловище с тремя парами лап, голова с двумя усиками и брюшко. Подумайте, какие клапаны поставить в углы, а какие на края, и разложите все девять так, чтобы не осталось красных наложений. Запишите масштаб, который у вас получился.',
        'Start with the design. The beetle’s tree is already drawn: a body with three pairs of legs, a head with two antennae and an abdomen. Decide which flaps go into the corners and which onto the edges, and lay out all nine so that no red overlap is left. Note the scale you get.',
      ),
      bi(
        'Узлы перетаскиваются и прилипают к пересечениям сетки. Красным выделены наложения; масштаб базы выводится справа. Задание засчитывается, когда наложений нет.',
        'Nodes are dragged and snap to grid intersections. Overlaps are red; the scale of the base is shown on the right. The goal counts when there are no overlaps.',
      ),
      'try',
    ),
    text(
      'compare',
      'Теперь сравните свою раскладку с проектом курса. Он устроен проще: все девять клапанов одной длины, их кончики стоят в углах, в серединах сторон и в центре листа, а каждый [[origami.flap|клапан]] занимает квадрат в половину стороны вокруг своего кончика, так что квадраты покрывают лист без зазоров и база складывается на сетке 4 × 4. Передние лапы выходят из верхних углов, средние из середин боковых краёв, задние из нижних углов, голова из середины верхнего края, брюшко из середины нижнего, а клапан из центра ложится на спину надкрыльями. Усиков у этого жука нет: девятый клапан ушёл на надкрылья. Если ваша раскладка на сетке 16 × 16 дала больший масштаб, это не ошибка: дерево допускает несколько хороших раскладок.',
      'Now compare your layout with the course design. It is simpler: all nine flaps have one length, their tips stand in the corners, at the side middles and in the centre of the sheet, and each [[origami.flap|flap]] takes a square half a side wide around its tip, so the squares cover the sheet without gaps and the base folds on a 4 × 4 grid. The front legs come from the top corners, the middle legs from the middles of the side edges, the hind legs from the bottom corners, the head from the middle of the top edge, the abdomen from the middle of the bottom one, and the flap from the centre lies on the back as wing cases. This beetle has no antennae: the ninth flap went into the wing cases. If your layout on the 16 × 16 grid gave a larger scale, that is not a mistake: the tree allows several good layouts.',
    ),
    text(
      'fold-intro',
      'Ниже схема модели. Первые шаги размечают сетку 4 × 4 предварительными складками: лист складывают пополам в обе стороны, затем каждый край к средней линии. Следующий шаг добавляет диагонали и ромб через середины сторон, после чего база складывается целиком по уже намеченным складкам. Если не уверены, как движется бумага, нажмите «Смотреть сборку» и пройдите шаг в трёх измерениях, а после каждого шага сверьтесь с эталоном.',
      'Below is the model’s diagram. The first steps mark out the 4 × 4 grid with precreases: the sheet is folded in half both ways, then each edge to the midline. The next step adds the diagonals and the diamond through the side middles, after which the base is collapsed as a whole along the creases already in place. If you are unsure how the paper moves, press “Watch the fold” and go through the step in three dimensions, and after every step compare with the reference.',
      'practice',
    ),
    player('fold', 'origami.model.design-bp-beetle'),
    selfcheck('check', 'origami.model.design-bp-beetle'),
    note(
      'summary',
      'Сеточная база складывается в три приёма: разметить сетку предварительными складками, добавить диагонали и сложить базу целиком, а затем сузить клапаны. Если лапы вышли разной толщины, вернитесь к раскладке: чаще всего толстый клапан стоит в середине края, а не в углу.',
      'A grid base folds in three stages: mark out the grid with precreases, add the diagonals and collapse the base as a whole, then narrow the flaps. If the legs came out of different thickness, go back to the layout: most often the thick flap stands in the middle of an edge rather than in a corner.',
      'practice',
    ),
  ],
};
