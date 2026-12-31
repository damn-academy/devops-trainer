import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, tag, use } from '../../../../engine/fold/ops';
import { O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Pecking bird: a kite base folded in half along its axis; the narrow point is
// reverse-folded up at a right angle to the axis as the neck, its tip turned
// forwards as the head with the beak, and the tail tip raised. The bird sits on
// its fold; pressed on the head, it bows onto its chest as if pecking and rocks
// back when let go.

const A = L.diag('a');

export const peckingBird: ModelDef = {
  id: 'origami.model.pecking-bird',
  title: bi('Клюющая птичка', 'Pecking bird'),
  blurb: bi(
    'Птичка из базовой формы «воздушный змей» с поднятой шеей и клювом: если нажать ей на голову, она наклоняется и клюёт, а потом качается обратно.',
    'A bird from a kite base with a raised neck and a beak: press its head, and it bows to peck, then rocks back.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Птичка устроена как качалка. «Воздушный змей», сложенный пополам по оси, сидит на сгибе, а узкий конец, вогнутый обратной складкой под прямым углом к оси, поднимается вверх и становится шеей. Вторая обратная складка поворачивает кончик шеи вперёд, и получается голова с клювом, а третья поднимает кончик хвоста. Почти весь вес птички лежит позади груди, поэтому, если нажать на голову, птичка наклоняется вперёд на грудь, как будто клюёт зерно, а когда палец отпускают, она качается обратно на живот. Сгиб шеи проходит через точку на 0,45 длины оси от узкого конца, так что шея получается высокой, а тело коротким. Птица из «воздушного змея» с поднятой шеей — давняя народная форма, на ней построены, например, простые лебеди; от них наша модель отличается головой, повёрнутой вперёд обратной складкой, поднятым хвостом и тем, что птичку качают. В первой версии курса шея уходила вниз под тело, но в слепой проверке силуэт приняли за дельфина, поэтому шею подняли. В базе Гилада Аарони (giladorigami.com) есть «клюющая птица» Пола Джексона; его схемы мы не видели и не использовали, а наша последовательность из трёх обратных складок совпадений в поиске не дала.',
    'The bird works like a rocker. The kite base folded in half along its axis sits on its fold, and the narrow point, reverse-folded at a right angle to the axis, rises and becomes the neck. A second reverse fold turns the tip of the neck forwards into a head with a beak, and a third raises the tip of the tail. Nearly all the weight of the bird lies behind its chest, so when you press the head, the bird bows forwards onto its chest as if pecking grain, and when you let go, it rocks back onto its belly. The neck fold passes through a point 0.45 of the axis from the narrow point, so the neck comes out tall and the body short. A kite-base bird with a raised neck is an old folk form, the basis of simple swans, for example; our model differs from them in the head turned forwards by a reverse fold, the raised tail and the rocking. In the course’s first version the neck went down under the body, but in the blind check the outline was taken for a dolphin, so the neck now rises. The Gilad Aharoni database (giladorigami.com) lists a pecking bird by Paul Jackson; we have not seen or used his diagrams, and our sequence of three reverse folds found no match in the search.',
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
        insideReverse({ flap: 'neck', line: O3(A, O4(P.on(A, 0.45), A), 0), moving: P.corner('bl') }),
      ],
      say: bi(
        'Отметьте на нижнем сгибе точку чуть ближе к острому концу, чем середина сгиба: на 45 сотых его длины от острого конца. Вогните острый конец внутрь, между половинками, обратной складкой по линии, которая идёт от этой точки вверх и влево под углом 45\u00a0градусов к сгибу, так чтобы конец вышел вверх под прямым углом к сгибу.',
        'Mark a point on the bottom fold a little nearer the sharp point than the middle of the fold: 45 hundredths of its length from the sharp point. Push the sharp point inside, between the halves, with an inside reverse fold along a line that runs up and to the left from this point at 45 degrees to the fold, so that the point comes out upwards at a right angle to the fold.',
      ),
      check: bi(
        'Над передней частью тела вверх поднимается длинная узкая шея с острым концом.',
        'A long, narrow neck with a sharp point rises above the front of the body.',
      ),
      mistakes: [
        {
          do: [tag('neck', { flapAt: P.corner('bl') }), insideReverse({ flap: 'neck', line: O3(A, O4(P.on(A, 0.35), A), 1), moving: P.corner('bl') })],
          why: bi(
            'Обратную складку провели наклоном в другую сторону, и шея ушла вниз под тело. Такая птичка похожа на рыбу с плавником, и ей не на что поднять голову: разверните складку и вогните конец вверх.',
            'The reverse fold was sloped the other way, so the neck went down under the body. Such a bird looks like a fish with a fin, and there is nothing to raise its head on: unfold and push the point upwards.',
          ),
        },
      ],
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните птичку так, чтобы нижний сгиб лёг горизонтально.', 'Turn the bird so that the bottom fold lies level.'),
    },
    {
      do: [
        tag('head', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'head', line: L.now([0.27, 1.0], [0.17, 1.1]), moving: P.corner('bl') }),
      ],
      say: bi(
        'Отмерьте от кончика шеи около трети её длины. Вогните кончик внутрь, между слоями шеи, обратной складкой по линии, которая пересекает шею там под углом 45\u00a0градусов, так чтобы кончик повернул вперёд и лёг почти горизонтально. Получилась голова с клювом.',
        'Measure about a third of the neck’s length from its tip. Push the tip inside, between the layers of the neck, with an inside reverse fold along a line that crosses the neck there at 45 degrees, so that the tip turns forwards and lies almost level. You now have a head with a beak.',
      ),
      check: bi('Шея наверху заканчивается головой, и клюв смотрит вперёд.', 'The neck ends in a head at the top, and the beak points forwards.'),
    },
    {
      do: [
        tag('tail', { flapAt: P.corner('tr') }),
        insideReverse({ flap: 'tail', line: L.now([0.85, 0.566], [1.2, 0.8]), moving: P.corner('tr') }),
      ],
      say: bi(
        'Вогните кончик хвоста внутрь обратной складкой по линии, которая начинается на нижнем сгибе недалеко от хвоста и поднимается под углом около 30\u00a0градусов, так чтобы кончик вышел вверх. Поставьте птичку на нижний сгиб и нажмите пальцем ей на голову: она наклонится на грудь, как будто клюёт зерно, а когда вы отпустите палец, качнётся обратно.',
        'Push the tip of the tail inside with an inside reverse fold along a line that starts on the bottom fold near the tail and rises at about 30 degrees, so that the tip comes out pointing up. Stand the bird on its bottom fold and press its head with your finger: it bows onto its chest as if pecking grain, and when you let go, it rocks back.',
      ),
      check: bi('Хвост поднят, шея стоит над грудью, а птичка сидит на нижнем сгибе.', 'The tail is raised, the neck stands over the chest, and the bird sits on its bottom fold.'),
    },
  ],
  final: {
    view: { yaw: -15, pitch: 5 },
    action: { kind: 'flap', frames: [] },
  },
  expect: {
    // Engine outline after the second pass (neck at 0.45 of the axis, rising; head turned
    // forwards across the neck at y + x = 1.27; tail raised from (0.85, 0.566) at about 34°),
    // checked against the hand points: the neck rises from (0.270, 0.566) and the reflected
    // tip lands at (0.068, 1.0).
    flat: { silhouette: [[0.0838, 0.7523], [0.2702, 0.5659], [0.8499, 0.5659], [0.9686, 0.6453], [0.9256, 0.749], [0.9078, 0.7061], [0.6338, 0.9801], [0.2702, 0.8295], [0.2702, 0.9998], [0.2109, 1.0591], [0.0677, 0.9998], [0.1863, 0.9998]], tol: 0.01 },
  },
};
