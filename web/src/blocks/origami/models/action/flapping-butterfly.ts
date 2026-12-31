import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { tag, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Butterfly from a waterbomb base. The front base corners go up to the apex
// (they become springy inner flaps), the model is turned over, and the apex is
// folded down through all layers past the base: the poking tip is the body,
// the two halves of the trapezoid above and below the axis are the wings.

const C = P.center();
const LC = P.intersect(L.crease('base'), L.crease('sideL'));
const RC = P.intersect(L.crease('base'), L.crease('sideR'));
const axis = L.through(C, P.mid('bottom'));

export const flappingButterfly: ModelDef = {
  id: 'origami.model.flapping-butterfly',
  title: bi('Порхающая бабочка', 'Flapping butterfly'),
  blurb: bi(
    'Бабочка из «водяной бомбочки», у которой крылья поднимаются и опускаются, когда вы нажимаете на тельце и отпускаете его.',
    'A butterfly from a waterbomb base whose wings rise and fall when you press its body and let go.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Передние углы «водяной бомбочки», поднятые к вершине, лежат внутри модели двумя пружинящими клапанами. Когда вершину загибают через все слои за основание, сгиб на 5/8 высоты от вершины выводит её кончик наружу на четверть высоты: этот кончик — тельце, а половины трапеции по обе стороны оси — крылья. Если слегка согнуть крылья вдоль тельца, то нажатие на тельце сжимает внутренние клапаны, а когда палец отпускает тельце, клапаны распрямляются и поднимают крылья. В базе Гилада Аарони (giladorigami.com) есть «порхающие бабочки» разных авторов; их схем мы не использовали, а совпадения с нашей последовательностью от «водяной бомбочки» поиск не дал.',
    'The front corners of the waterbomb base, raised to the apex, lie inside the model as two springy flaps. When the apex is folded through all layers past the base, a fold at 5/8 of the height from the apex brings its tip out by a quarter of the height: this tip is the body, and the halves of the trapezoid on both sides of the axis are the wings. If the wings are bent slightly along the body, pressing the body squeezes the inner flaps, and when the finger lets go of the body the flaps straighten and lift the wings. The Gilad Aharoni database (giladorigami.com) lists flapping butterflies by several authors; we did not use their diagrams, and the search found no match for our sequence from the waterbomb base.',
  ),
  catalog: { category: 'action', tags: ['butterfly', 'insect', 'flapping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.pink', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 3,
  minutes: 8,
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [tag('base', { crease: L.edge('bottom') }), tag('sideL', { crease: L.through(C, P.corner('bl')) }), tag('sideR', { crease: L.through(C, P.corner('br')) })],
      say: bi('Сложите базовую форму «водяная бомбочка» и положите её вершиной вверх.', 'Fold a waterbomb base and lay it with the apex at the top.'),
      check: bi('Перед вами треугольник с двумя клапанами спереди и двумя сзади.', 'You see a triangle with two flaps at the front and two at the back.'),
    },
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
            'Угол подняли вместе с задними слоями, и сзади тоже ушёл клапан. Крыльям не на чем держаться, и бабочка выйдет узкой: разверните угол и поднимите только передний слой.',
            'The corner was lifted together with the back layers, so a back flap went up too. The wings have nothing to rest on, and the butterfly comes out narrow: unfold the corner and lift only the front layer.',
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
        'Загните вершину вниз через все слои так, чтобы её кончик выступил за нижний край на четверть высоты треугольника. Сгиб при этом проходит горизонтально, на пять восьмых высоты от вершины. Выступивший кончик — тельце бабочки, а половины фигуры слева и справа от него — крылья.',
        'Fold the apex down through all layers so that its tip sticks out past the bottom edge by a quarter of the triangle’s height. The fold then runs horizontally, five eighths of the height below the apex. The tip that sticks out is the butterfly’s body, and the halves of the shape to its left and right are the wings.',
      ),
      check: bi(
        'Под нижним краем торчит острый кончик, а над ним лежит широкая трапеция, верхний край которой — новый сгиб.',
        'A sharp tip sticks out below the bottom edge, and above it lies a wide trapezoid whose top edge is the new fold.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(C, P.mid('bottom')), moving: C, layers: 'all' })],
          why: bi(
            'Вершину загнули только до нижнего края, и тельце не выступает. Бабочку не за что держать, и крылья не будут двигаться: разверните сгиб и опустите вершину ниже края.',
            'The apex was folded only down to the bottom edge, so no body sticks out. There is nothing to hold the butterfly by, and the wings will not move: unfold and bring the apex lower than the edge.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'bend', region: 'wings', angle: 30 }],
    view: { yaw: 0, pitch: 35 },
    action: { kind: 'flap', frames: 16 },
  },
  expect: {
    // Hand check (frame apex (0, 0.5), base x = 0.5, mirrored by the turn):
    // the body fold x = 0.3125 sends the apex to x = 0.625, past the base by
    // 0.125; the fold spans y 0.1875…0.8125, the base 0…1, the tip is 0.25
    // wide where it crosses the base. Mirrored and shifted so the tip is x = 0.
    flat: { silhouette: [[0, 0.5], [0.125, 0.625], [0.125, 1], [0.3125, 0.8125], [0.3125, 0.1875], [0.125, 0], [0.125, 0.375]], tol: 0.01 },
  },
};
