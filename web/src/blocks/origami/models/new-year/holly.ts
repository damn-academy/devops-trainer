// Holly leaf, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, turnOver, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const holly: ModelDef = {
  id: 'origami.model.holly',
  title: bi('Лист остролиста', 'Holly leaf'),
  blurb: bi('Колючий лист остролиста для рождественского венка: вершины сложенных уголков выводятся за край и становятся колючками.', 'A spiky holly leaf for a Christmas wreath: the tips of the folded corners are brought out past the edge and become spikes.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['holly', 'leaf', 'wreath', 'christmas'],
    occasions: ['new-year', 'table'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.landmark', 'origami.turn-over'],
  },
  paper: { shape: 'rect', ratio: 2, sizeCm: [15, 7.5], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  designNote: bi('Лист складывается из прямоугольника 2:1: четыре угла складываются почти до средней линии и дают заострённый лист, а потом вершины этих уголков отгибаются обратно наружу на три четверти их высоты и выходят за край колючками. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть листья остролиста Вивиан Берти и Джозефа Флеминга. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The leaf is folded from a 2:1 rectangle: the four corners are folded almost to the centre crease to make a pointed leaf, and then the tips of these corners are folded back out at three quarters of their height and stick out past the edge as spikes. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists holly by Viviane Berty and Joseph Fleming. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Возьмите прямоугольник вдвое длиннее своей ширины, например половинку квадрата, и положите его длинной стороной к себе, белой стороной вверх. Сложите его пополам вдоль, совместив нижний край с верхним, и разверните.', 'Take a rectangle twice as long as it is wide, for example half a square, and lay it with a long side towards you, white side up. Fold it in half lengthwise, bringing the bottom edge to the top edge, and unfold it.'),
      check: bi('Вдоль прямоугольника посередине осталась горизонтальная складка.', 'A horizontal crease is left along the middle of the rectangle.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0.22, 0), P.paper(0, 0.25)), moving: P.now(0.02, 0.02) }), valley({ line: L.through(P.paper(0.22, 0.5), P.paper(0, 0.25)), moving: P.now(0.02, 0.48) }), valley({ line: L.through(P.paper(0.78, 0.5), P.paper(1, 0.25)), moving: P.now(0.98, 0.48) }), valley({ line: L.through(P.paper(0.78, 0), P.paper(1, 0.25)), moving: P.now(0.98, 0.02) })],
      say: bi('Сложите все четыре угла прямоугольника к средней линии так, чтобы короткий край у каждого угла лёг почти на неё, оставив узкий зазор. Концы прямоугольника становятся острыми, и получается вытянутый лист.', 'Fold all four corners of the rectangle towards the centre crease so that the short edge at each corner lies almost on it, leaving a narrow gap. The ends of the rectangle become pointed, giving a long leaf.'),
      check: bi('Лист заострён с обоих концов, а сложенные уголки лежат цветными треугольниками, вершины которых смотрят к середине листа.', 'The leaf is pointed at both ends, and the folded corners lie as triangles whose tips point towards the middle of the leaf.'),
      mistakes: [{ do: [mountain({ line: L.through(P.paper(0.22, 0), P.paper(0, 0.25)), moving: P.now(0.02, 0.02) }), mountain({ line: L.through(P.paper(0.22, 0.5), P.paper(0, 0.25)), moving: P.now(0.02, 0.48) }), mountain({ line: L.through(P.paper(0.78, 0.5), P.paper(1, 0.25)), moving: P.now(0.98, 0.48) }), mountain({ line: L.through(P.paper(0.78, 0), P.paper(1, 0.25)), moving: P.now(0.98, 0.02) })], why: bi('Уголки отогнуты назад, а не вперёд, и спереди лист остался гладким. Колючки делают из вершин этих уголков, поэтому разверните их и сложите вперёд.', 'The corners were folded behind instead of to the front, so the front of the leaf is still plain. The spikes are made from the tips of these corners, so unfold them and fold them to the front.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.paper(0, 0), P.paper(0.124, 0.1091)), moving: P.now(0.2294, 0.2018), as: 'valley' }), foldUnfold({ line: O2(P.paper(0, 0.5), P.paper(0.124, 0.3909)), moving: P.now(0.2294, 0.2982), as: 'valley' }), foldUnfold({ line: O2(P.paper(1, 0.5), P.paper(0.876, 0.3909)), moving: P.now(0.7706, 0.2982), as: 'valley' }), foldUnfold({ line: O2(P.paper(1, 0), P.paper(0.876, 0.1091)), moving: P.now(0.7706, 0.2018), as: 'valley' })],
      say: bi('У каждого из четырёх треугольников сложите вершину к длинной стороне так, чтобы сгиб прошёл параллельно этой стороне, и разверните. Складка разделит высоту треугольника пополам.', 'On each of the four triangles fold the tip to the long side so that the fold runs parallel to that side, and unfold it. The crease halves the height of the triangle.'),
      check: bi('На каждом треугольнике видна складка, параллельная его длинной стороне.', 'Each triangle shows a crease parallel to its long side.'),
    },
    {
      do: [valley({ line: O3(L.through(P.paper(0.062, 0.0546), P.paper(0.04, 0.0796)), L.through(P.paper(0.22, 0), P.paper(0, 0.25))), moving: P.now(0.2294, 0.2018) }), valley({ line: O3(L.through(P.paper(0.062, 0.4454), P.paper(0.04, 0.4204)), L.through(P.paper(0.22, 0.5), P.paper(0, 0.25))), moving: P.now(0.2294, 0.2982) }), valley({ line: O3(L.through(P.paper(0.938, 0.4454), P.paper(0.96, 0.4204)), L.through(P.paper(0.78, 0.5), P.paper(1, 0.25))), moving: P.now(0.7706, 0.2982) }), valley({ line: O3(L.through(P.paper(0.938, 0.0546), P.paper(0.96, 0.0796)), L.through(P.paper(0.78, 0), P.paper(1, 0.25))), moving: P.now(0.7706, 0.2018) })],
      say: bi('Теперь отогните вершину каждого треугольника наружу так, чтобы складка из прошлого шага легла на длинную сторону. Кончик выйдет за край листа и станет колючкой.', 'Now fold the tip of each triangle outwards so that the crease from the previous step lies on its long side. The tip sticks out past the edge of the leaf and becomes a spike.'),
      check: bi('По краям листа торчат четыре колючки, по две с каждой стороны, а концы листа остались острыми.', 'Four spikes stick out along the edges of the leaf, two on each side, and the ends of the leaf are still pointed.'),
      mistakes: [{ do: [valley({ line: O2(P.paper(0, 0), P.paper(0.124, 0.1091)), moving: P.now(0.2294, 0.2018) }), valley({ line: O2(P.paper(0, 0.5), P.paper(0.124, 0.3909)), moving: P.now(0.2294, 0.2982) }), valley({ line: O2(P.paper(1, 0.5), P.paper(0.876, 0.3909)), moving: P.now(0.7706, 0.2982) }), valley({ line: O2(P.paper(1, 0), P.paper(0.876, 0.1091)), moving: P.now(0.7706, 0.2018) })], why: bi('Вершины сложены только до длинной стороны и не вышли за край, поэтому колючек нет. Разверните их и сложите так, чтобы на длинную сторону легла складка, а не вершина.', 'The tips were folded only to the long side and do not reach past the edge, so there are no spikes. Unfold them and fold so that the crease, not the tip, lies on the long side.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лист.', 'Turn the leaf over.'),
      check: bi('С этой стороны лист гладкий и одного цвета, а колючки торчат по краям.', 'On this side the leaf is smooth and one colour, with the spikes sticking out along its edges.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.25], [0.062, 0.3204], [0.062, 0.4455], [0.172, 0.4455], [0.22, 0.5], [0.78, 0.5], [0.828, 0.4455], [0.938, 0.4455], [0.938, 0.3204], [1, 0.25], [0.938, 0.1796], [0.938, 0.0545], [0.828, 0.0545], [0.78, 0], [0.22, 0], [0.172, 0.0545], [0.062, 0.0545], [0.062, 0.1796]], tol: 0.01 },
  },
};
