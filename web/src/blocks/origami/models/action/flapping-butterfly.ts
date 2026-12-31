import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Butterfly from a waterbomb base. The front base corners go up to the apex
// (they become springy inner flaps), the model is turned over, and the apex is
// folded down through all layers past the base: the poking tip is the body,
// the two halves of the trapezoid above and below the axis are the wings.

const C = P.center();
// After the waterbomb base (apex up) the front-left flap ends in the corner br
// and the front-right flap in the corner bl.
const LC = P.corner('br');
const RC = P.corner('bl');
const axis = L.through(C, P.mid('bottom'));

export const flappingButterfly: ModelDef = {
  id: 'origami.model.flapping-butterfly',
  title: bi('Порхающая бабочка', 'Flapping butterfly'),
  blurb: bi(
    'Бабочка из базовой формы «двойной треугольник», у которой крылья поднимаются и опускаются, когда вы нажимаете на тельце и отпускаете его.',
    'A butterfly from a waterbomb base whose wings rise and fall when you press its body and let go.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Передние углы базовой формы «двойной треугольник», поднятые к вершине, лежат внутри модели двумя пружинящими клапанами. Когда вершину загибают через все слои за основание, сгиб на 5/8 высоты от вершины выводит её кончик наружу на четверть высоты. Этот кончик становится тельцем, а половины трапеции по обе стороны оси становятся крыльями. Если слегка согнуть крылья вдоль тельца, то нажатие на тельце сжимает внутренние клапаны, а когда палец отпускает тельце, клапаны распрямляются и поднимают крылья. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней есть «порхающие бабочки» разных авторов, но их схем мы не использовали, а последовательности, совпадающей с нашей, в базе нет.',
    'The front corners of the waterbomb base, raised to the apex, lie inside the model as two springy flaps. When the apex is folded through all layers past the base, a fold at 5/8 of the height from the apex brings its tip out by a quarter of the height: this tip is the body, and the halves of the trapezoid on both sides of the axis are the wings. If the wings are bent slightly along the body, pressing the body squeezes the inner flaps, and when the finger lets go of the body the flaps straighten and lift the wings. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists flapping butterflies by several designers; we did not use their diagrams, and the database holds no sequence that matches ours.',
  ),
  catalog: { category: 'action', tags: ['butterfly', 'insect', 'flapping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.pink', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 3,
  minutes: 8,
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [
        valley({ line: O2(LC, C), moving: LC, layers: { top: 1 } }),
        valley({ line: O2(RC, C), moving: RC, layers: { top: 1 } }),
      ],
      say: bi(
        'Поднимите левый нижний угол переднего слоя к вершине и прогладьте. Затем поднимите к вершине и правый нижний угол переднего слоя. Задние клапаны не трогайте.',
        'Lift the bottom left corner of the front layer up to the apex and crease. Then lift the bottom right corner of the front layer to the apex as well. Leave the back flaps alone.',
      ),
      check: bi(
        'Спереди получился ромб, обе его половины сходятся на средней линии, а сзади треугольник остался целым.',
        'A diamond has formed at the front, its two halves meet on the centre line, and the triangle at the back is still whole.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(LC, C), moving: LC, layers: 'all' })],
          why: bi(
            'Угол подняли вместе с задними слоями, и сзади тоже ушёл клапан. Крыльям не на чем держаться, и бабочка выйдет узкой. Разверните угол и поднимите только передний слой.',
            'The corner was lifted together with the back layers, so a back flap went up too. The wings have nothing to rest on, and the butterfly comes out narrow. Unfold the corner and lift only the front layer.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель, сохранив вершину наверху.', 'Turn the model over, keeping the apex at the top.'),
      check: bi('Сверху снова гладкий треугольник, а ромб из поднятых углов лежит снизу.', 'A smooth triangle faces up again, and the diamond of raised corners lies underneath.'),
    },
    {
      do: [valley({ line: O4(P.on(axis, 0.625), axis), moving: C, layers: 'all', name: 'body' })],
      say: bi(
        'Загните вершину вниз через все слои так, чтобы её кончик выступил за нижний край на четверть высоты треугольника. Сгиб при этом проходит горизонтально, на пять восьмых высоты от вершины. Выступивший кончик станет тельцем бабочки, а половины фигуры слева и справа от него станут крыльями.',
        'Fold the apex down through all layers so that its tip sticks out past the bottom edge by a quarter of the triangle’s height. The fold then runs horizontally, five eighths of the height below the apex. The tip that sticks out is the butterfly’s body, and the halves of the shape to its left and right are the wings.',
      ),
      check: bi(
        'Под нижним краем торчит острый кончик, а над ним лежит широкая трапеция, верхним краем которой служит новый сгиб.',
        'A sharp tip sticks out below the bottom edge, and above it lies a wide trapezoid whose top edge is the new fold.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(C, P.mid('bottom')), moving: C, layers: 'all' })],
          why: bi(
            'Вершину загнули только до нижнего края, и тельце не выступает. Бабочку не за что держать, и крылья не будут двигаться. Разверните сгиб и опустите вершину ниже края.',
            'The apex was folded only down to the bottom edge, so no body sticks out. There is nothing to hold the butterfly by, and the wings will not move. Unfold and bring the apex lower than the edge.',
          ),
        },
      ],
    },
  ],
  final: {
    // The wings lift in a V along the body, as when the butterfly flaps.
    shaping: [{ kind: 'bend', line: axis, angle: 70 }],
    view: { yaw: 0, pitch: 35 },
    action: { kind: 'flap', frames: [[{ kind: 'bend', line: axis, angle: 70 }], [{ kind: 'bend', line: axis, angle: 20 }]] },
  },
  expect: {
    // Hand check, in the engine's frame (the waterbomb base apex up at (0.25, 0.75),
    // the base on y = 0.25 from x = -0.25 to 0.75, then turned over): the body
    // fold y = 0.4375 sends the apex to y = 0.125, 0.125 past the base, so the
    // tip shows below the base between x = 0.125 and 0.375.
    flat: { silhouette: [[-0.0625, 0.4375], [0.5625, 0.4375], [0.7500, 0.2500], [0.3750, 0.2500], [0.2500, 0.1250], [0.1250, 0.2500], [-0.2500, 0.2500]], tol: 0.01 },
  },
};
