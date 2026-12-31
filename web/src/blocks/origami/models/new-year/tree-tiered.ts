// Tree with two tiers and snow on the lower branches, from a kite: a course model of package P2 (module 4).
// The pleat-back fold names its moving layer by a P.now point just inside the lifted flap (P0 seeds from a face interior).
// Checked by the P2 reference simulator and the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const treeTiered: ModelDef = {
  id: 'origami.model.tree-tiered',
  title: bi('Ёлка со снегом на ветвях', 'Tree with snow on its branches'),
  blurb: bi('Ёлка из «воздушного змея»: две складки в складку дают два яруса ветвей, и на концах нижних лежит белый снег.', 'A tree from a kite: two pleats give two tiers of branches, with white snow on the ends of the lower ones.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса как первое знакомство со складкой в складку: «воздушный змей» задаёт силуэт ёлки, а складка дважды переворачивает нижний угол и показывает обе стороны бумаги.', 'Designed for the course as a first look at the pleat: the kite gives the tree its outline, and the pleat turns the lower corner over twice and shows both sides of the paper.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['tree', 'kite', 'pleat', 'card'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.precrease', 'origami.valley', 'origami.pleat', 'origami.landmark'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 8,
  designNote: bi('Квадрат складывается в «воздушный змей» по диагонали (операция O3: оба края ложатся на диагональ), змей переворачивается и ставится острым углом вверх. Нижний угол поднимается по средней линии на три четверти её длины, и треугольник выступает за края змея; затем его вершина складывается обратно вниз до середины нижнего края. Так одна складка в складку даёт ярус и белые уголки снега на концах ветвей. Вторая складка в складку повторяет тот же ход выше: макушка ложится на середину нижнего края и возвращается по сгибу на сантиметр ниже, и над нижним ярусом встаёт второй. В базе Гилада Аарони (giladorigami.com) по запросу «christmas tree» нашлись 282 записи; база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The square is folded into a kite along the diagonal (an O3 fold: both edges go onto the diagonal), turned over and stood with its sharp corner up. The lower corner is lifted along the middle line three quarters of its length, and the triangle sticks out past the edges of the kite; its tip is then folded back down to the middle of the bottom edge. One pleat thus gives a tier and white corners of snow on the ends of the branches. A second pleat repeats the move higher up: the top goes down to the middle of the bottom edge and comes back up along a crease one centimetre lower, and a second tier rises above the first. Gilad Aharoni’s database (giladorigami.com) returns 282 entries for “christmas tree”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам по диагонали, которая идёт от левого нижнего угла к правому верхнему, и разверните.', 'Lay the square white side up. Fold it in half along the diagonal from the lower left corner to the upper right one, and unfold it.'),
      check: bi('Через лист наискосок проходит одна складка, и она станет средней линией ёлки.', 'One crease runs diagonally across the sheet, and it will become the middle line of the tree.'),
    },
    {
      do: [valley({ line: O3(L.edge('top'), L.diag('a'), 0), moving: P.corner('tl') }), valley({ line: O3(L.edge('right'), L.diag('a'), 0), moving: P.corner('br') })],
      say: bi('Сложите верхний край к диагональной складке так, чтобы он лёг на неё по всей длине, а затем так же сложите правый край. Оба сгиба начинаются в правом верхнем углу.', 'Fold the top edge onto the diagonal crease so that it lies along it all the way, then fold the right edge in the same way. Both folds start at the upper right corner.'),
      check: bi('Получился «воздушный змей»: острый угол справа вверху, а два края сходятся на средней линии без зазора и без нахлёста.', 'The result is a kite: the sharp corner is at the upper right, and the two edges meet on the middle line with no gap and no overlap.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })], why: bi('Сложен угол, а не край: левый верхний угол лёг в центр, и вместо узкого змея получился срезанный квадрат. Совмещать со складкой нужно весь верхний край, тогда сгиб начнётся в правом верхнем углу.', 'A corner was folded instead of an edge: the upper left corner went to the centre, and the result is a square with a corner cut off instead of a narrow kite. The whole top edge must lie on the crease, so that the fold starts at the upper right corner.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель на другую сторону.', 'Turn the model over.'),
      check: bi('Сверху теперь ровная зелёная сторона змея без швов, а острый угол оказался слева вверху.', 'The smooth green side of the kite with no seams is now on top, and the sharp corner is at the upper left.'),
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните модель так, чтобы острый угол смотрел вверх, а широкий конец — вниз.', 'Turn the model on the table so that the sharp corner points up and the wide end points down.'),
      check: bi('Средняя линия стоит вертикально, острая макушка вверху, нижний угол внизу.', 'The middle line is vertical, the sharp top is at the top, and the lower corner is at the bottom.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.paper(0.75, 0.75)), moving: P.corner('bl') })],
      say: bi('Поднимите нижний угол вверх по средней линии так, чтобы он лёг на точку на трёх четвертях её длины, считая от нижнего угла, и прогладьте сгиб. Сгиб пройдёт горизонтально.', 'Lift the lower corner up along the middle line so that it lands on the point three quarters of the way up from the lower corner, and crease firmly. The crease runs horizontally.'),
      check: bi('Поднятый треугольник шире ёлки над ним, и его белые углы выступают по бокам, как нижний ярус ветвей. Под ним вдоль нижнего края видна зелёная полоса.', 'The lifted triangle is wider than the tree above it, and its white corners stick out at the sides like a lower tier of branches. A green band shows below it along the bottom edge.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') })], why: bi('Угол поднят до самой макушки, и сгиб лёг слишком высоко: ярус закрыл всю ёлку. Угол нужно вести только до точки на трёх четвертях средней линии.', 'The corner was taken all the way to the top, so the crease is too high and the tier covers the whole tree. Take the corner only to the point three quarters of the way up the middle line.') }],
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.paper(0.375, 0.375)), moving: P.now(0.52, 0.83) })],
      say: bi('Сложите вершину поднятого угла обратно вниз до середины нижнего края модели и прогладьте горизонтальный сгиб.', 'Fold the tip of the lifted corner back down to the middle of the bottom edge of the model, and crease the horizontal fold firmly.'),
      check: bi('Посередине яруса появился зелёный треугольник вершиной вниз, а по бокам от него остались белые уголки, похожие на снег на концах ветвей.', 'A green triangle pointing down now sits in the middle of the tier, and white corners are left on either side of it, like snow on the ends of the branches.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.7652), P.now(0.55, 0.7652)), moving: P.now(0.502, 1.15) })],
      say: bi('Теперь сделайте второй ярус. Сложите макушку ёлки вниз так, чтобы её острый угол лёг на середину нижнего края модели, и прогладьте горизонтальный сгиб.', 'Now make the second tier. Fold the top of the tree down so that its sharp point lands on the middle of the bottom edge of the model, and crease the horizontal fold firmly.'),
      check: bi('Сгиб прошёл немного выше нижнего яруса, а макушка лежит острым углом вниз поверх него.', 'The crease runs a little above the lower tier, and the top lies over it with its sharp point down.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.7052), P.now(0.55, 0.7052)), moving: P.now(0.502, 0.4) })],
      say: bi('Верните макушку вверх, но сделайте новый сгиб примерно на сантиметр ниже первого, чтобы между сгибами осталась узкая ступенька.', 'Fold the top back up, but make the new crease about one centimetre below the first one, so that a narrow step is left between the two creases.'),
      check: bi('Над нижним ярусом со снегом появился второй ярус: края ёлки выступают в стороны короткими ступеньками, а макушка снова смотрит вверх. Ёлка стоит на трёх ярусах, и снег лежит на концах нижних ветвей.', 'A second tier now sits above the snowy lower tier: the edges of the tree stick out to the sides in short steps, and the top points up again. The tree stands in three tiers, with snow on the ends of the lowest branches.'),
      mistakes: [{ do: [valley({ line: L.through(P.now(0.45, 0.7652), P.now(0.55, 0.7652)), moving: P.now(0.502, 0.4) })], why: bi('Макушку вернули по тому же сгибу, и ёлка снова стала гладкой: ступенька появляется, только когда второй сгиб лежит ниже первого.', 'The top was folded back along the same crease, so the tree is smooth again: the step appears only when the second crease lies below the first one.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.683, 0.7652], [0.6333, 0.7652], [0.5, 1.0871], [0.3667, 0.7652], [0.317, 0.7652], [0.2437, 0.5884], [0.2348, 0.5884], [0.0858, 0.4393], [0.1339, 0.3232], [0.8661, 0.3232], [0.9142, 0.4393], [0.7652, 0.5884], [0.7563, 0.5884]], tol: 0.01 },
  },
};
