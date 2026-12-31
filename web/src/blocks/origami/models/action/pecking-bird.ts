import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, tag, use } from '../../../../engine/fold/ops';
import { O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Pecking bird: a kite base folded in half along its axis; the narrow point is
// reverse-folded at a right angle to the axis, down under the body, as the neck
// with the beak. The bird rests on the beak tip and the tail end of the fold;
// a tap on the tail lifts the beak, and it drops back as a peck.

const A = L.diag('a');

export const peckingBird: ModelDef = {
  id: 'origami.model.pecking-bird',
  title: bi('Клюющая птичка', 'Pecking bird'),
  blurb: bi(
    'Птичка из базовой формы «воздушный змей», которая клюёт, когда вы постукиваете пальцем по её хвосту.',
    'A bird from a kite base that pecks when you tap its tail with your finger.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Птичка устроена как качели. «Воздушный змей», сложенный пополам по оси, лежит на сгибе, а узкий конец, вогнутый обратной складкой под прямым углом к оси, уходит вниз и становится шеей с клювом. Птичка опирается на кончик клюва и на заднюю часть сгиба; точка поворота лежит там, где шея отходит от тела, поэтому лёгкий удар по хвосту поднимает клюв, а под весом шеи он падает обратно и стучит по столу. Сгиб шеи проходит через точку на 0,35 длины оси от узкого конца: так шея выходит примерно на треть длины тела, и птичка не опрокидывается. В базе Гилада Аарони (giladorigami.com) есть «клюющая птица» Пола Джексона; его схемы мы не видели и не использовали, а наша модель из «воздушного змея» с одной обратной складкой совпадений в поиске не дала.',
    'The bird works like a seesaw. The kite base folded in half along its axis lies on its fold, and the narrow point, reverse-folded at a right angle to the axis, goes down and becomes the neck with the beak. The bird rests on the beak tip and on the back part of the fold; the pivot is where the neck leaves the body, so a light tap on the tail lifts the beak, and the weight of the neck brings it back down to knock on the table. The neck fold passes through a point 0.35 of the axis from the narrow point: the neck then comes out at about a third of the body’s length, and the bird does not tip over. The Gilad Aharoni database (giladorigami.com) lists a pecking bird by Paul Jackson; we have not seen or used his diagrams, and our kite-base model with a single reverse fold found no match in the search.',
  ),
  catalog: { category: 'action', tags: ['bird', 'pecking', 'animal', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.mountain', 'origami.inside-reverse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 5,
  steps: [
    use('origami.base.kite'),
    {
      do: [mountain({ line: A, moving: P.now(0.7, 0.3), layers: 'all' })],
      say: bi(
        'Сложите змея пополам горой по его оси, отведя одну половину назад, так чтобы загнутые клапаны оказались снаружи. Положите фигуру сгибом вниз, узким концом влево.',
        'Mountain-fold the kite in half along its axis, taking one half backwards, so that the folded flaps end up outside. Lay the shape with the fold at the bottom and the narrow point on the left.',
      ),
      check: bi('Получился узкий треугольник: внизу прямой сгиб, слева острый конец, справа широкий хвост.', 'You have a narrow triangle: a straight fold at the bottom, a sharp point on the left and a wide tail on the right.'),
    },
    {
      do: [
        tag('neck', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'neck', line: O3(A, O4(P.on(A, 0.35), A), 1), moving: P.corner('bl') }),
      ],
      say: bi(
        'Отметьте на нижнем сгибе точку на трети его длины от острого конца. Вогните острый конец внутрь, между половинками, обратной складкой по линии, которая идёт от этой точки вверх и вправо под углом 45\u00a0градусов к сгибу, так чтобы конец вышел вниз под прямым углом к телу. Поставьте птичку на клюв и на задний конец сгиба и легонько стукните пальцем по хвосту: она клюнет.',
        'Mark a point on the bottom fold a third of its length from the sharp point. Push the sharp point inside, between the halves, with an inside reverse fold along a line that runs up and to the right from this point at 45 degrees to the fold, so that the point comes out downwards at a right angle to the body. Stand the bird on its beak and on the back end of the fold and tap its tail lightly with your finger: it pecks.',
      ),
      check: bi(
        'Из-под передней части тела вниз под прямым углом выходит шея с острым клювом, а птичка стоит на клюве и на хвосте, покачиваясь.',
        'A neck with a sharp beak comes down at a right angle from under the front of the body, and the bird stands on its beak and tail, rocking.',
      ),
      mistakes: [
        {
          do: [tag('neck', { flapAt: P.corner('bl') }), insideReverse({ flap: 'neck', line: O3(A, O4(P.on(A, 0.35), A), 0), moving: P.corner('bl') })],
          why: bi(
            'Обратную складку провели наклоном в другую сторону, и шея поднялась вверх, а не ушла вниз. Птичке не на что опереться передом, и она не клюёт: разверните складку и вогните конец вниз.',
            'The reverse fold was sloped the other way, so the neck went up instead of down. The bird has nothing to rest its front on and does not peck: unfold and push the point downwards.',
          ),
        },
      ],
    },
  ],
  final: {
    view: { yaw: -15, pitch: 5 },
    action: { kind: 'flap', frames: [] },
  },
  expect: {
    // Hand check (kite along the diagonal (0, 0)–(1, 1); the mountain fold leaves
    // the half-kite (0, 0), (0.4142, 1), (1, 1) in front): the neck line is
    // x = 0.35, so the tip (0, 0) goes to (0.7, 0) and the edge point
    // (0.35, 0.845) stays; the reflected edge from (0.7, 0) to (0.35, 0.845)
    // meets the diagonal at (0.495, 0.495).
    flat: { silhouette: [[0.3500, 0.8450], [0.4142, 1], [1, 1], [0.4950, 0.4950], [0.7000, 0], [0.3500, 0.3500]], tol: 0.01 },
  },
};
