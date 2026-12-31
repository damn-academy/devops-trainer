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
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  designNote: bi('Лист начинается с полосы с клапанами встык; четыре угла складываются к средней линии и дают заострённый лист, а потом вершины этих уголков отгибаются обратно наружу на три четверти их высоты и выходят за край колючками. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть листья остролиста Вивиан Берти и Джозефа Флеминга. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The leaf starts as a strip with flaps meeting edge to edge; the four corners are folded to the centre crease to make a pointed leaf, and then the tips of these corners are folded back out at three quarters of their height and stick out past the edge as spikes. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists holly by Viviane Berty and Joseph Fleming. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив нижний край с верхним, и разверните.', 'Lay the square white side up. Fold it in half, bringing the bottom edge to the top edge, and unfold it.'),
      check: bi('Поперёк квадрата осталась горизонтальная складка.', 'A horizontal crease is left across the square.'),
    },
    {
      do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }), valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') })],
      say: bi('Сложите нижний край к средней линии, а потом верхний край к ней же. Края встречаются посередине, и получается полоса вдвое ниже квадрата.', 'Fold the bottom edge to the centre crease, then the top edge to it as well. The edges meet in the middle, giving a strip half as tall as the square.'),
      check: bi('Два цветных клапана сходятся встык по средней линии.', 'Two coloured flaps meet edge to edge along the centre crease.'),
    },
    {
      do: [valley({ line: O3(L.through(P.mid('left'), P.frac('left', 1, 4)), L.through(P.mid('left'), P.mid('right')), 1), moving: P.now(0.02, 0.27) }), valley({ line: O3(L.through(P.mid('left'), P.frac('left', 3, 4)), L.through(P.mid('left'), P.mid('right')), 0), moving: P.now(0.02, 0.73) }), valley({ line: O3(L.through(P.mid('right'), P.frac('right', 1, 4)), L.through(P.mid('left'), P.mid('right')), 0), moving: P.now(0.98, 0.27) }), valley({ line: O3(L.through(P.mid('right'), P.frac('right', 3, 4)), L.through(P.mid('left'), P.mid('right')), 1), moving: P.now(0.98, 0.73) })],
      say: bi('Сложите все четыре угла полосы к средней линии так, чтобы короткий край каждого угла лёг на неё. Концы полосы становятся острыми, и получается вытянутый лист.', 'Fold all four corners of the strip to the centre crease so that the short edge at each corner lies along it. The ends of the strip become pointed, giving a long leaf.'),
      check: bi('Лист заострён с обоих концов, а сложенные уголки лежат треугольниками, вершины которых смотрят к середине листа.', 'The leaf is pointed at both ends, and the folded corners lie as triangles whose tips point towards the middle of the leaf.'),
      mistakes: [{ do: [mountain({ line: O3(L.through(P.mid('left'), P.frac('left', 1, 4)), L.through(P.mid('left'), P.mid('right')), 1), moving: P.now(0.02, 0.27) }), mountain({ line: O3(L.through(P.mid('left'), P.frac('left', 3, 4)), L.through(P.mid('left'), P.mid('right')), 0), moving: P.now(0.02, 0.73) }), mountain({ line: O3(L.through(P.mid('right'), P.frac('right', 1, 4)), L.through(P.mid('left'), P.mid('right')), 0), moving: P.now(0.98, 0.27) }), mountain({ line: O3(L.through(P.mid('right'), P.frac('right', 3, 4)), L.through(P.mid('left'), P.mid('right')), 1), moving: P.now(0.98, 0.73) })], why: bi('Уголки отогнуты назад, а не вперёд, и спереди лист остался гладким. Колючки делают из вершин этих уголков, поэтому разверните их и сложите вперёд.', 'The corners were folded behind instead of to the front, so the front of the leaf is still plain. The spikes are made from the tips of these corners, so unfold them and fold them to the front.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.frac('left', 1, 4), P.paper(0.125, 0.375)), moving: P.now(0.235, 0.48), as: 'valley' }), foldUnfold({ line: O2(P.frac('left', 3, 4), P.paper(0.125, 0.625)), moving: P.now(0.235, 0.52), as: 'valley' }), foldUnfold({ line: O2(P.frac('right', 1, 4), P.paper(0.875, 0.375)), moving: P.now(0.765, 0.48), as: 'valley' }), foldUnfold({ line: O2(P.frac('right', 3, 4), P.paper(0.875, 0.625)), moving: P.now(0.765, 0.52), as: 'valley' })],
      say: bi('У каждого из четырёх треугольников сложите вершину к середине его длинной стороны и разверните. Складка отметит середину треугольника.', 'On each of the four triangles fold the tip to the middle of its long side and unfold it. The crease marks the middle of the triangle.'),
      check: bi('На каждом треугольнике видна складка, параллельная его длинной стороне.', 'Each triangle shows a crease parallel to its long side.'),
    },
    {
      do: [valley({ line: O3(L.through(P.paper(0.125, 0.25), P.frac('left', 3, 8)), L.through(P.paper(0.25, 0.25), P.mid('left'))), moving: P.now(0.235, 0.48) }), valley({ line: O3(L.through(P.paper(0.125, 0.75), P.frac('left', 5, 8)), L.through(P.paper(0.25, 0.75), P.mid('left'))), moving: P.now(0.235, 0.52) }), valley({ line: O3(L.through(P.paper(0.875, 0.25), P.frac('right', 3, 8)), L.through(P.paper(0.75, 0.25), P.mid('right'))), moving: P.now(0.765, 0.48) }), valley({ line: O3(L.through(P.paper(0.875, 0.75), P.frac('right', 5, 8)), L.through(P.paper(0.75, 0.75), P.mid('right'))), moving: P.now(0.765, 0.52) })],
      say: bi('Теперь отогните вершину каждого треугольника наружу так, чтобы складка из прошлого шага легла на длинную сторону. Кончик выйдет за край листа и станет колючкой.', 'Now fold the tip of each triangle outwards so that the crease from the previous step lies on its long side. The tip sticks out past the edge of the leaf and becomes a spike.'),
      check: bi('По краям листа торчат четыре колючки, по две с каждой стороны, а концы листа остались острыми.', 'Four spikes stick out along the edges of the leaf, two on each side, and the ends of the leaf are still pointed.'),
      mistakes: [{ do: [valley({ line: O2(P.frac('left', 1, 4), P.paper(0.125, 0.375)), moving: P.now(0.235, 0.48) }), valley({ line: O2(P.frac('left', 3, 4), P.paper(0.125, 0.625)), moving: P.now(0.235, 0.52) }), valley({ line: O2(P.frac('right', 1, 4), P.paper(0.875, 0.375)), moving: P.now(0.765, 0.48) }), valley({ line: O2(P.frac('right', 3, 4), P.paper(0.875, 0.625)), moving: P.now(0.765, 0.52) })], why: bi('Вершины сложены только до середины длинной стороны и не вышли за край, поэтому колючек нет. Разверните их и сложите так, чтобы на длинную сторону легла складка, а не вершина.', 'The tips were folded only to the middle of the long side and do not reach past the edge, so there are no spikes. Unfold them and fold so that the crease, not the tip, lies on the long side.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лист.', 'Turn the leaf over.'),
      check: bi('С этой стороны лист гладкий и одного цвета, а колючки торчат по краям.', 'On this side the leaf is smooth and one colour, with the spikes sticking out along its edges.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.5], [0.0625, 0.5625], [0.0625, 0.6875], [0.1875, 0.6875], [0.25, 0.75], [0.75, 0.75], [0.8125, 0.6875], [0.9375, 0.6875], [0.9375, 0.5625], [1, 0.5], [0.9375, 0.4375], [0.9375, 0.3125], [0.8125, 0.3125], [0.75, 0.25], [0.25, 0.25], [0.1875, 0.3125], [0.0625, 0.3125], [0.0625, 0.4375]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.4], count: 2 }],
  },
};
