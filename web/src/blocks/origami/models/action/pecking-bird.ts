import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, tag, use } from '../../../../engine/fold/ops';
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
    'Птичка устроена как качели. «Воздушный змей», сложенный пополам по оси, лежит на сгибе, а узкий конец, вогнутый обратной складкой под прямым углом к оси, уходит вниз и становится шеей с клювом. Птичка опирается на кончик клюва и на заднюю часть сгиба; точка поворота лежит там, где шея отходит от тела, поэтому лёгкий удар по хвосту поднимает клюв, а под весом шеи он падает обратно и стучит по столу. Сгиб шеи проходит через точку на 0,35 длины оси от узкого конца: так шея выходит примерно на треть длины тела, и птичка не опрокидывается. Во втором проходе курса добавлены две маленькие обратные складки: кончик шеи повёрнут вперёд и стал головой с клювом, а кончик хвоста поднят вверх, чтобы силуэт читался как птица, а не как зигзаг. В базе Гилада Аарони (giladorigami.com) есть «клюющая птица» Пола Джексона; его схемы мы не видели и не использовали, а наша модель из «воздушного змея» с тремя обратными складками совпадений в поиске не дала.',
    'The bird works like a seesaw. The kite base folded in half along its axis lies on its fold, and the narrow point, reverse-folded at a right angle to the axis, goes down and becomes the neck with the beak. The bird rests on the beak tip and on the back part of the fold; the pivot is where the neck leaves the body, so a light tap on the tail lifts the beak, and the weight of the neck brings it back down to knock on the table. The neck fold passes through a point 0.35 of the axis from the narrow point: the neck then comes out at about a third of the body’s length, and the bird does not tip over. The course’s second pass added two small reverse folds: the tip of the neck turns forwards into a head with a beak, and the tip of the tail is raised, so that the outline reads as a bird rather than a zigzag. The Gilad Aharoni database (giladorigami.com) lists a pecking bird by Paul Jackson; we have not seen or used his diagrams, and our kite-base model with its three reverse folds found no match in the search.',
  ),
  catalog: { category: 'action', tags: ['bird', 'pecking', 'animal', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.mountain', 'origami.inside-reverse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.blue', back: 'paper.sky', kinds: ['kami'] },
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
        'Отметьте на нижнем сгибе точку на трети его длины от острого конца. Вогните острый конец внутрь, между половинками, обратной складкой по линии, которая идёт от этой точки вверх и вправо под углом 45\u00a0градусов к сгибу, так чтобы конец вышел вниз под прямым углом к телу.',
        'Mark a point on the bottom fold a third of its length from the sharp point. Push the sharp point inside, between the halves, with an inside reverse fold along a line that runs up and to the right from this point at 45 degrees to the fold, so that the point comes out downwards at a right angle to the body.',
      ),
      check: bi(
        'Из-под передней части тела вниз под прямым углом выходит шея с острым концом.',
        'A neck with a sharp point comes down at a right angle from under the front of the body.',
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
    {
      do: [
        tag('head', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'head', line: L.now([0.6, 0], [0.6, 1]), moving: P.corner('bl') }),
      ],
      say: bi('Отмерьте от кончика клюва около трети длины шеи. Вогните кончик шеи внутрь, между её слоями, обратной складкой по линии, которая пересекает шею там под углом 45\u00a0градусов, так чтобы кончик повернул вперёд, в сторону груди. Получилась голова с коротким клювом, опущенным к земле.', 'Measure about a third of the neck’s length from the tip of the beak. Push the tip of the neck inside, between its layers, with an inside reverse fold along a line that crosses the neck there at 45 degrees, so that the tip turns forwards, towards the breast. You now have a head with a short beak lowered to the ground.'),
      check: bi('Шея внизу заканчивается маленькой головой, и клюв смотрит вперёд и вниз.', 'The neck ends in a small head at the bottom, and the beak points forwards and down.'),
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните птичку так, чтобы нижний сгиб лёг горизонтально.', 'Turn the bird so that the bottom fold lies level.'),
    },
    {
      do: [
        tag('tail', { flapAt: P.corner('tr') }),
        insideReverse({ flap: 'tail', line: L.now([0.95, 0.6243], [1.8739, 1.0070]), moving: P.corner('tr') }),
      ],
      say: bi('Вогните кончик хвоста внутрь обратной складкой по линии, которая начинается на нижнем сгибе примерно на треть длины тела от хвоста и поднимается к спине под небольшим углом, так чтобы кончик вышел вверх. Поставьте птичку на клюв и на нижний сгиб и легонько стукните пальцем по хвосту: она клюнет.', 'Push the tip of the tail inside with an inside reverse fold along a line that starts on the bottom fold about a third of the body’s length from the tail and rises gently towards the back, so that the tip comes out pointing up. Stand the bird on its beak and on the bottom fold and tap its tail lightly with your finger: it pecks.'),
      check: bi('Хвост поднят, спина горбится над шеей, а клюв касается стола.', 'The tail is raised, the back arches over the neck, and the beak touches the table.'),
    },
  ],
  final: {
    view: { yaw: -15, pitch: 5 },
    action: { kind: 'flap', frames: [] },
  },
  expect: {
    // Hand check (kite along the diagonal (0, 0)–(1, 1); the mountain fold leaves
    // the half-kite (0, 0), (0.4142, 1), (1, 1) in front): the neck line is
    // x = 0.35, so the tip (0, 0) goes to (0.7, 0); the head line x = 0.6 turns
    // it to (0.5, 0). After the 45° turn the fold lies level (y = 0.6237 in the
    // engine frame); the tail line from (0.95, 0.6237) at 22.5° lifts the tail
    // tip to (1.168, 0.843). Outline taken from the engine and checked against
    // these points.
    flat: { silhouette: [[0.1977, 0.2702], [0.3391, 0.3288], [0.3391, 0.6237], [0.6891, 0.9737], [0.8441, 1.0380], [1.1035, 0.7786], [1.1676, 0.8427], [1.1677, 0.7145], [0.9487, 0.6237], [0.5441, 0.6237], [0.4391, 0.3702], [0.3391, 0.2702]], tol: 0.01 },
  },
};
