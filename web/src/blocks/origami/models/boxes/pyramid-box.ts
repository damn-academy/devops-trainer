import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, mountain, rotate, tag, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// A pyramid box (a pyramid-shaped cover for a small gift) from the
// preliminary base. The engine's preliminary base ends as a diamond with the
// closed point (the centre of the sheet) at the top, (0.25, 0.6036), the open
// point (the four corners) at the bottom, (0.25, −0.1036), and the side
// corners (the middles of the edges) at (−0.1036, 0.25) and (0.6036, 0.25).
// The fold line joins the side corners, where the middles of the bottom and
// the right edge of the sheet lie. The open point of the front flap folds up to the
// closed point, and the back flap repeats the fold behind with a mountain
// fold along the same line, so no turn-over is needed. Opened, the four faces of the base form a pyramid,
// and the corners folded up onto the faces turn its bottom edge into a fold.

export const pyramidBox: ModelDef = {
  id: 'origami.model.pyramid-box',
  title: bi('Коробка-пирамида', 'Pyramid box'),
  blurb: bi(
    'Четырёхгранная пирамидка из одного квадрата, которой накрывают маленький подарок: углы листа загнуты к вершине, и поэтому нижний край у неё сложен вдвое и жёсткий.',
    'A four-sided pyramid from one square that covers a small gift: the corners of the sheet are folded up towards the tip, so the bottom edge is doubled and stiff.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе базовой формы «квадрат».', 'Designed for the course on the preliminary base.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Базовая форма «квадрат» уже содержит пирамиду: если раскрыть её и поставить на открытый конец, четыре грани сходятся в центре листа. Мешают ей стоять свободные углы листа, которые расходятся внизу. Поэтому открытый конец каждой половины загибается вверх, к закрытой вершине: углы листа ложатся на грани снаружи, нижний край становится сгибом, а не свободными краями, и пирамидка держит форму без клея. Высота пирамидки из квадрата 20\u00a0см около 5\u00a0см. Поиск по сети и по записям базы Гилада Аарони показал авторские пирамиды, например Томо Огавы, но их схем мы не видели; той же последовательности из базовой формы «квадрат» среди найденных описаний нет.',
    'The preliminary base already contains a pyramid: opened and stood on its open end, it has four faces that meet at the centre of the sheet. What stops it from standing are the loose corners of the sheet spreading at the bottom. So the open end of each half folds up to the closed point: the corners lie on the faces from outside, the bottom edge becomes a fold instead of loose edges, and the pyramid keeps its shape without glue. A 20\u00a0cm square gives a pyramid about 5\u00a0cm high. A search of the web and of Gilad Aharoni’s database entries showed authored pyramids, for example by Tomo Ogawa, but we have not seen their diagrams; none of the descriptions found uses the same sequence from the preliminary base.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'gift', 'pyramid'], occasions: ['gift-wrap', 'new-year', 'birthday'], sheets: 1, bases: ['origami.base.preliminary'], techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 3,
  minutes: 10,
  steps: [
    use('origami.base.preliminary', 4),
    {
      do: [
        tag('half', { region: [[-0.01, -0.01], [1.01, -0.01], [1.01, 1.01]] }),
        collapse({ creases: [{ line: L.crease('mid-v') }, { line: L.crease('mid-h') }, { line: L.crease('diag-a') }] }),
      ],
      say: bi(
        'Сведите три угла к нижнему по готовым складкам: середины сторон уходят внутрь, и лист складывается в маленький квадрат.',
        'Bring three corners down to the fourth along the existing creases: the middles of the sides go inside, and the sheet collapses into a small square.',
      ),
      check: bi('Получился квадрат в четверть листа, по два клапана с каждой стороны.', 'The result is a square a quarter of the sheet, with two flaps on each side.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните квадрат так, чтобы открытый конец смотрел вниз.', 'Rotate the square so that the open end points down.'),
    },
    {
      do: [
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('right')), moving: P.now(0.25, -0.05), layers: 'all', name: 'rim-line' }),
        tag('body', { region: [[-0.2, 0.26], [0.7, 0.26], [0.25, 0.7]] }),
      ],
      say: bi(
        'Сложите все слои базовой формы по линии между боковыми углами, так чтобы открытый конец лёг на закрытую вершину, хорошо прогладьте и разверните. Эта складка станет нижним краем пирамиды.',
        'Fold all layers of the base along the line between the side corners, so that the open point lies on the closed point, crease well and unfold. This crease will become the bottom edge of the pyramid.',
      ),
      check: bi('Поперёк ромба между боковыми углами видна чёткая складка через все слои.', 'A sharp crease through all layers runs across the diamond between the side corners.'),
    },
    {
      do: [
        valley({ line: L.through(P.mid('bottom'), P.mid('right')), moving: P.now(0.25, -0.05), layers: { top: 2 }, name: 'rim-front' }),
      ],
      say: bi(
        'Положите базовую форму «квадрат» открытым концом к себе. Поднимите открытый конец верхнего слоя к закрытой вершине: складка пройдёт через два боковых угла. Прогладьте её.',
        'Lay the preliminary base with its open end towards you. Lift the open end of the top layer up to the closed point: the fold runs through the two side corners. Crease it.',
      ),
      check: bi('Передняя половина стала треугольником, и загнутый конец лежит точно на закрытой вершине.', 'The front half has become a triangle, and the folded end lies exactly on the closed point.'),
      mistakes: [
        {
          do: [valley({ line: L.through(P.mid('bottom'), P.mid('right')), moving: P.now(0.25, -0.05), layers: 'all' })],
          why: bi(
            'Загнули сразу все слои, и задняя половина ушла вместе с передней. Пирамидка не раскроется: разверните и поднимите только два передних слоя.',
            'All the layers were folded together, and the back half went with the front one. The pyramid will not open: unfold and lift only the two front layers.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: L.through(P.mid('bottom'), P.mid('right')), moving: P.now(0.25, -0.05), layers: 'all', name: 'rim-back' })],
      say: bi(
        'Повторите складку сзади: отогните открытый конец заднего слоя назад и вверх к закрытой вершине по той же линии. Затем разведите четыре грани, поставьте форму на нижний край и поправьте рёбра пирамиды пальцами.',
        'Repeat the fold behind: fold the open end of the back layer backwards and up to the closed point along the same line. Then spread the four faces, stand the form on its bottom edge and shape the edges of the pyramid with your fingers.',
      ),
      check: bi(
        'Сложенная форма стала треугольником вдвое меньше, а раскрытая пирамидка стоит на столе ровно, и её четыре грани одинаковы.',
        'The folded form has become a triangle half the size, and the opened pyramid stands level on the table with four equal faces.',
      ),
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'body', angle: 90 },
      { kind: 'spread', region: 'half', angle: 0 },
    ],
    view: { yaw: 30, pitch: 20 },
  },
  expect: {
    // Hand check: both halves fold along the horizontal diagonal through the
    // side corners, which leaves the right triangle under the closed point:
    // (−0.1036, 0.25), (0.6036, 0.25), (0.25, 0.6036); the folded ends reach
    // up from y = −0.1036 to exactly the closed point at y = 0.6036.
    flat: { silhouette: [[-0.1036, 0.25], [0.6036, 0.25], [0.25, 0.6036]], tol: 0.01 },
  },
};
