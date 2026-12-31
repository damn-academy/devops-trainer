import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A sweet dish with four compartments. The square is folded to the blintz
// base twice (corners to the centre, turn over, the new corners to the centre
// again); the four squares on the first side are pockets, and when they are
// pushed open from below they stand up as four cups around a centre.

export const candyDish: ModelDef = {
  id: 'origami.model.candy-dish',
  title: bi('Конфетница', 'Sweet dish'),
  blurb: bi(
    'Конфетница с четырьмя отделениями из одного квадрата: два раза «блинчик», а потом четыре кармана раскрываются чашечками.',
    'A sweet dish with four compartments from one square: the blintz fold twice, and then four pockets open into little cups.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Это традиционная «солонка»: та же форма, что у гадалки, только её ставят на стол концами вниз и кладут угощение в четыре открытых кармана. Происхождение формы не установлено; японский исследователь Косиро Хатори предполагал, что она европейская.',
      'This is the traditional salt cellar: the same shape as the fortune teller, only stood on the table with its points down, with treats put into the four open pockets. The origin of the shape is unknown; the Japanese researcher Koshiro Hatori suggested that it is European.',
    ),
    sources: ['paper-fortune-teller-wiki'],
  },
  designNote: bi(
    'Двойной «блинчик» даёт четыре квадратных кармана, и эта заготовка давно и широко известна: на ней же держится гадалка. Для конфетницы карманы раскрываются не пальцами, а наружу, в чашечки, а две средние складки, сделанные заранее, позволяют четырём чашечкам встать ровно и опереться друг на друга. Конфетница из квадрата 25\u00a0см вмещает в каждое отделение по две-три конфеты.',
    'The double blintz gives four square pockets, and this preform has long been widely known: the fortune teller is built on it too. For the sweet dish the pockets open outwards into cups rather than by the fingers, and the two centre creases made in advance let the four cups stand level and lean on each other. A dish from a 25\u00a0cm square holds two or three sweets in each compartment.',
  ),
  catalog: { category: 'boxes', tags: ['dish', 'table', 'sweets'], occasions: ['party', 'new-year', 'table', 'birthday'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.base.blintz'),
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните «блинчик» на другую сторону.', 'Turn the blintz over.'),
      check: bi('Перед вами гладкий квадрат, стоящий на углу.', 'You see a smooth square standing on one corner.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'b2' }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 't2' }),
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), name: 'l2' }),
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), name: 'r2' }),
      ],
      say: bi(
        'Ещё раз загните все четыре угла к центру. Слои стали толще, поэтому прижимайте складку ногтем и проверяйте, что углы сходятся в одной точке.',
        'Fold all four corners to the centre once more. The layers are thicker now, so press each fold with a fingernail and check that the corners meet at one point.',
      ),
      check: bi('Получился квадрат вдвое меньше исходного, и четыре угла сходятся в его центре.', 'You have a square half the size of the original, and four corners meet at its centre.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }), turnOver({ axis: 'vertical' })],
          why: bi(
            'После первого угла лист перевернули, и остальные углы легли на другую сторону. Карманы окажутся с разных сторон, и конфетница не раскроется: верните лист и загните все четыре угла на одной стороне.',
            'The sheet was turned over after the first corner, and the other corners went to the other side. The pockets end up on different sides and the dish will not open: turn the sheet back and fold all four corners on one side.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните квадрат. На этой стороне видны четыре маленьких квадрата: это карманы будущих отделений.', 'Turn the square over. On this side you can see four small squares: these are the pockets of the future compartments.'),
      check: bi('Четыре квадратика сходятся углами в центре.', 'Four little squares meet at their corners in the centre.'),
    },
    {
      do: [
        foldUnfold({ line: O4(P.center(), L.crease('r2')), moving: P.intersect(L.crease('b2'), L.crease('r2')), layers: 'all' }),
        foldUnfold({ line: O4(P.center(), L.crease('b2')), moving: P.intersect(L.crease('b2'), L.crease('r2')), layers: 'all' }),
      ],
      say: bi(
        'Сложите квадрат пополам сверху вниз и разверните, затем пополам слева направо и тоже разверните. После этого подденьте пальцем каждый маленький квадрат снизу, раскройте его карман и придайте ему форму чашечки.',
        'Fold the square in half from top to bottom and unfold, then in half from left to right and unfold as well. Then push each small square up from below with a finger, open its pocket and shape it into a cup.',
      ),
      check: bi(
        'Средние складки проходят между квадратиками, а раскрытые чашечки стоят вокруг центра одинаково высоко.',
        'The centre creases run between the little squares, and the opened cups stand around the centre at the same height.',
      ),
    },
  ],
  final: { shaping: [{ kind: 'open', region: 'pockets', angle: 80 }, { kind: 'inflate' }], view: { yaw: 20, pitch: 45 } },
  expect: {
    // Hand check: the first blintz leaves a square of side √2/2 on its corner,
    // the second (the edge midpoints to the centre) a square of side 1/2 with
    // edges along the original sides.
    flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]], tol: 0.01 },
  },
};
