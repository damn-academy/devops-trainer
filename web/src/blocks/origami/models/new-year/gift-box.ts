// Gift box seen from above, a course design (second pass; replaces the holly leaf,
// which did not read without its caption).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Gold side up, the four corners stop short of the centre, so the gold between
// them is a ribbon cross between four red triangles. Folding the four points of
// the diamond behind onto the centre squares the outline to [0.25, 0.75]².
const GAP = 0.05;

export const giftBox: ModelDef = {
  id: 'origami.model.gift-box',
  title: bi('Подарок с лентой', 'Gift box with a ribbon'),
  blurb: bi(
    'Красная коробка, перевязанная крест-накрест золотой лентой, если смотреть на неё сверху. Лента — это изнанка бумаги, которая остаётся видна между уголками.',
    'A red box tied crosswise with a gold ribbon, seen from above. The ribbon is the back of the paper, which stays visible between the corners.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['gift', 'present', 'box', 'ribbon', 'colour-change'],
    occasions: ['new-year', 'birthday', 'children', 'gift-wrap'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi(
    'Модель построена на смене цвета. Четыре угла складываются к центру, но не доходят до него, и между ними остаётся крест из изнанки; затем четыре вершины получившегося ромба уходят назад на центр, и контур становится квадратом, по которому лента проходит от середины одной стороны к середине другой. Это блинц с промежутком, поэтому похожие приёмы могут найтись у многих авторов; модели-подарки в базе Гилада Аарони (giladorigami.com) нужно сверить вручную, потому что сайт закрыт для автоматических запросов.',
    'The model is built on colour change. The four corners are folded towards the centre but stop short of it, so a cross of the back colour stays between them; then the four points of the resulting diamond go behind onto the centre, and the outline becomes a square across which the ribbon runs from the middle of one side to the middle of the other. This is a blintz with a gap, so similar moves may exist in many designers’ work; gift models in the Gilad Aharoni database (giladorigami.com) need to be compared by hand, because the site refuses automated requests.',
  ),
  steps: [
    {
      do: [
        valley({ line: O2(P.corner('bl'), P.paper(0.5 - GAP, 0.5 - GAP)), moving: P.corner('bl') }),
        valley({ line: O2(P.corner('br'), P.paper(0.5 + GAP, 0.5 - GAP)), moving: P.corner('br') }),
        valley({ line: O2(P.corner('tr'), P.paper(0.5 + GAP, 0.5 + GAP)), moving: P.corner('tr') }),
        valley({ line: O2(P.corner('tl'), P.paper(0.5 - GAP, 0.5 + GAP)), moving: P.corner('tl') }),
      ],
      say: bi(
        'Положите квадрат золотой стороной вверх. Сложите каждый угол к центру, но не доводите его до центра: между кончиками соседних углов должна остаться золотая полоса шириной в десятую часть стороны.',
        'Lay the square gold side up. Fold each corner towards the centre, but stop short of it: a gold strip a tenth of the side wide must stay between the tips of neighbouring corners.',
      ),
      check: bi(
        'Четыре красных треугольника смотрят остриями к центру, а между ними лежит золотой крест одинаковой ширины.',
        'Four red triangles point at the centre, and a gold cross of even width lies between them.',
      ),
      mistakes: [
        {
          do: [
            valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
            valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
            valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
            valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }),
          ],
          why: bi(
            'Углы доведены до самого центра, и лента пропала: красные треугольники сомкнулись. Разверните их и сложите снова, оставив промежуток.',
            'The corners went all the way to the centre, and the ribbon has disappeared because the red triangles meet. Unfold them and fold them again, leaving a gap.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now([0, 0.25], [1, 0.25]), moving: P.mid('bottom'), layers: 'all' }),
        mountain({ line: L.now([0, 0.75], [1, 0.75]), moving: P.mid('top'), layers: 'all' }),
      ],
      say: bi(
        'Заготовка стала ромбом, и лента выходит к его вершинам. Отогните нижнюю вершину назад так, чтобы она легла на центр с обратной стороны, а потом так же верхнюю.',
        'The piece is now a diamond, and the ribbon runs out to its points. Fold the bottom point behind so that it lands on the centre at the back, and then the top point in the same way.',
      ),
      check: bi('Снизу и сверху у заготовки прямые края, а золотая полоса упирается в их середины.', 'The piece has straight edges at the bottom and top, and the gold strip meets them in the middle.'),
    },
    {
      do: [
        mountain({ line: L.now([0.25, 0], [0.25, 1]), moving: P.mid('left'), layers: 'all' }),
        mountain({ line: L.now([0.75, 0], [0.75, 1]), moving: P.mid('right'), layers: 'all' }),
      ],
      say: bi(
        'Так же отогните назад на центр левую и правую вершины. Получится квадратная коробка, перевязанная лентой крест-накрест.',
        'Fold the left and right points behind onto the centre in the same way. You get a square box tied crosswise with a ribbon.',
      ),
      check: bi(
        'Коробка квадратная, лента проходит через середины всех четырёх сторон, а четыре красных квадрата по углам одинаковы.',
        'The box is square, the ribbon runs through the middles of all four sides, and the four red squares in the corners are the same size.',
      ),
      mistakes: [
        {
          do: [
            valley({ line: L.now([0.25, 0], [0.25, 1]), moving: P.mid('left'), layers: 'all' }),
            valley({ line: L.now([0.75, 0], [0.75, 1]), moving: P.mid('right'), layers: 'all' }),
          ],
          why: bi(
            'Вершины сложены вперёд, и красные треугольники закрыли ленту на крышке. Разверните их и отогните назад.',
            'The points were folded to the front, so red triangles cover the ribbon on the lid. Unfold them and fold them behind.',
          ),
        },
      ],
    },
  ],
  expect: { flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]], tol: 0.01 } },
};
