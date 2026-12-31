// Tree from a waterbomb base, a course model of package P2 (module 4).
// Needs origami.base.waterbomb registered in P0 (requests.md item 19). Lines and moving points are paper points (P.paper), found under
// the folded positions in the sim, because P0 and the sim place the base at different folded coordinates. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const treeWaterbomb: ModelDef = {
  id: 'origami.model.tree-waterbomb',
  title: bi('Ёлка из «водяной бомбочки»', 'Waterbomb-base tree'),
  blurb: bi('Базовая форма «водяная бомбочка» сужается в «воздушного змея», а две складки в складку дают три яруса.', 'A waterbomb base is narrowed into a kite, and two pleats give it three tiers.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса, чтобы показать базовую форму «водяная бомбочка» в деле: четыре её клапана сужаются к средней линии, и узкий змей получается сразу в несколько слоёв, которые держат ярусы.', 'Designed for the course to put the waterbomb base to work: its four flaps are narrowed to the middle line, giving a slim kite several layers thick that holds the tiers.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['tree', 'waterbomb', 'pleat'],
    occasions: ['new-year'],
    sheets: 1,
    bases: ['origami.base.waterbomb'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 15,
  designNote: bi('Базовая форма «водяная бомбочка» лежит остриём вверх; наружные края четырёх клапанов ложатся на среднюю линию (операция O3), и треугольник превращается в узкого «воздушного змея», у которого нижние уголки клапанов образуют острый низ. Две складки в складку через все слои укорачивают верхнюю часть: каждая опускает макушку и поднимает её обратно чуть ниже первого сгиба, так что над сгибом выступает более узкая часть змея, и получается уступ. Нижний угол уходит назад и даёт ровное основание. В базе Гилада Аарони (giladorigami.com) по запросу «christmas tree» нашлись 282 записи; база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The waterbomb base lies point up; the outer edges of its four flaps are laid onto the middle line (an O3 fold), and the triangle becomes a slim kite whose bottom point is formed by the lower corners of the flaps. Two pleats through all the layers shorten the upper part: each lowers the top and lifts it back just below the first fold, so a narrower part of the kite sticks out above the fold and a step forms. The lower corner goes behind and gives a straight base. Gilad Aharoni’s database (giladorigami.com) returns 282 entries for “christmas tree”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: L.through(P.center(), P.paper(1 - Math.SQRT1_2, 0)), moving: P.paper(0.1, 0.05) }), valley({ line: L.through(P.center(), P.paper(Math.SQRT1_2, 0)), moving: P.paper(0.9, 0.05) })],
      say: bi('Сложите наружный край левого переднего клапана к средней линии, а затем так же сложите правый передний клапан. Нижние уголки клапанов выйдут ниже основания треугольника.', 'Fold the outer edge of the left front flap to the middle line, then fold the right front flap in the same way. The lower corners of the flaps come out below the base of the triangle.'),
      check: bi('Спереди получился узкий ромб, его нижний угол выступает под основанием, а задние клапаны пока торчат по бокам.', 'A narrow diamond is now at the front, its lower corner sticks out below the base, and the back flaps still stick out at the sides.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.paper(0.1, 0.05) })], why: bi('К вершине поднят нижний угол клапана, а не его край положен на среднюю линию, и клапан стал маленьким треугольником. Сгиб должен идти от вершины, тогда наружный край ляжет вдоль средней линии.', 'The lower corner of the flap was lifted to the point instead of laying its edge on the middle line, so the flap became a small triangle. The fold must start at the point, so that the outer edge lies along the middle line.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель на другую сторону.', 'Turn the model over.'),
      check: bi('Сверху теперь два задних клапана, по-прежнему широкие.', 'The two back flaps, still wide, are now on top.'),
    },
    {
      do: [valley({ line: L.through(P.center(), P.paper(Math.SQRT1_2, 1)), moving: P.paper(0.9, 0.95) }), valley({ line: L.through(P.center(), P.paper(1 - Math.SQRT1_2, 1)), moving: P.paper(0.1, 0.95) })],
      say: bi('Так же сложите наружные края обоих клапанов к средней линии.', 'Fold the outer edges of both flaps to the middle line in the same way.'),
      check: bi('Модель стала узким «воздушным змеем»: острый верх, острый низ и два боковых уголка на уровне прежнего основания.', 'The model is now a slim kite: a sharp top, a sharp bottom and two side corners at the level of the former base.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0.6556, 0.5707), P.paper(0.6273, 0.599)), moving: P.paper(0.4753, 0.5177) })],
      say: bi('Сложите макушку вниз через все слои по горизонтальной линии примерно в 2,4 см от неё (на листе 15 см).', 'Fold the top down through all the layers along a horizontal line about 2.4 cm below it (on a 15 cm sheet).'),
      check: bi('Верх модели стал плоским, а опущенный кончик лежит на средней линии остриём вниз.', 'The top of the model is now flat, and the lowered tip lies on the middle line, pointing down.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0.6909, 0.6061), P.paper(0.6626, 0.6344)), moving: P.paper(0.4753, 0.4823) })],
      say: bi('Отогните кончик обратно вверх по горизонтальной линии чуть меньше сантиметра ниже предыдущего сгиба.', 'Fold the tip back up along a horizontal line just under a centimetre below the previous fold.'),
      check: bi('Над плоским верхом снова поднимается макушка, а по бокам от её основания видны две ступеньки: это верхний ярус.', 'The top rises above the flat edge again, and two steps show at the sides of its base: this is the top tier.'),
      mistakes: [{ do: [valley({ line: L.through(P.paper(0.7546, 0.6697), P.paper(0.7263, 0.698)), moving: P.paper(0.4753, 0.4823) })], why: bi('Обратный сгиб сделан слишком низко, и кончик спрятался под верхним краем. Сгиб должен лежать всего на сантиметр ниже первого, тогда кончик выйдет наружу.', 'The return fold is too low, so the tip is hidden under the top edge. The fold must lie only a centimetre below the first one, so that the tip comes out.') }],
    },
    {
      do: [valley({ line: L.through(P.paper(0.8111, 0.7263), P.paper(0.7828, 0.7546)), moving: P.paper(0.4753, 0.5177) })],
      say: bi('Сложите всю верхнюю часть вместе с ярусом вниз по горизонтальной линии примерно в 4 см от макушки.', 'Fold the whole upper part, tier included, down along a horizontal line about 4 cm below the top.'),
      check: bi('Макушка теперь смотрит вниз и выступает под нижним углом модели.', 'The top now points down and sticks out below the lower corner of the model.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0.7864, 0.2985), P.paper(0.7581, 0.2702)), moving: P.paper(0.4753, 0.4823) })],
      say: bi('Отогните верхнюю часть обратно вверх по горизонтальной линии примерно на полсантиметра ниже предыдущего сгиба.', 'Fold the upper part back up along a horizontal line about half a centimetre below the previous fold.'),
      check: bi('У ёлки три яруса, каждый шире предыдущего, и макушка снова смотрит вверх.', 'The tree has three tiers, each wider than the one above, and the top points up again.'),
    },
    {
      do: [mountain({ line: L.through(P.paper(0.8818, 0.797), P.paper(0.8536, 0.8253)), moving: P.paper(0.0192, 0.9667) })],
      say: bi('Отогните нижний угол назад, за модель, по горизонтальной линии чуть выше боковых уголков.', 'Fold the lower corner back, behind the model, along a horizontal line just above the side corners.'),
      check: bi('Ёлка стоит на ровном нижнем крае, и спереди не видно ни одного уголка.', 'The tree stands on a straight bottom edge, and no corner shows at the front.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.2929, 0.04], [0.3212, 0.0683], [0.3426, 0.12], [0.3716, 0.12], [0.4337, 0.27], [0.4751, 0.27], [0.5, 0.33], [0.5249, 0.27], [0.5663, 0.27], [0.6284, 0.12], [0.6574, 0.12], [0.6788, 0.0683], [0.7071, 0.04], [0.6988, 0.02], [0.3012, 0.02]], tol: 0.01 },
  },
};
