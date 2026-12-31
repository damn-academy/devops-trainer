import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, tag, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Talking crow on the kite base. The kite’s axis is the diagonal from bl to
// tr, its narrow point is bl. Folded in half, the model is the narrow
// triangle (0, 0)-(1, 1)-(0.414, 1): the folded diagonal is the crow’s back,
// the narrow point becomes the neck and beak, the wide end is the tail.
// Line points are given by position (P.now) because every landmark of the
// neck lies inside the stack after the first reverse fold.

export const talkingCrow: ModelDef = {
  id: 'origami.model.talking-crow',
  title: bi('Говорящая ворона', 'Talking crow'),
  blurb: bi(
    'Ворона с длинной шеей и клювом из двух створок: если сжимать голову у основания клюва, ворона открывает и закрывает клюв, будто каркает.',
    'A crow with a long neck and a two-part beak: squeeze the head where the beak starts, and the crow opens and closes its beak as if cawing.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Модель придумана для курса. Говорящая ворона Макото Ямагути складывается по-другому.',
      'Designed for the course. Makoto Yamaguchi’s talking crow is folded differently.',
    ),
    sources: ['gilad-talking-crow', 'action-origami-wiki'],
  },
  designNote: bi(
    'Модель придумана для курса. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). Говорящую ворону придумал и Макото Ямагути: в базе она записана за ним, со ссылками на книги «Let’s Enjoy Origami» (с. 34) и «Origami in English» (с. 46) и на журнал ORU (№ 12). Клюв у вороны Ямагути собирается по диагональным сгибам. Наша ворона проще: базовую форму «воздушный змей» складывают пополам и делают две внутренние обратные складки, каждую под прямым углом к предыдущему направлению. Клюв образуют две половинки узкого треугольника, поэтому он раскрывается, когда сжимают голову у основания клюва.',
    'The model was designed for the course. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). Makoto Yamaguchi also designed a talking crow: the database credits it to him, citing Let’s Enjoy Origami (p. 34), Origami in English (p. 46) and ORU no. 12. Yamaguchi’s crow forms the beak by collapsing diagonal creases. Our crow is simpler: a kite base is folded in half and given two inside reverse folds, each at a right angle to the previous direction. The beak is made of the two halves of the narrow triangle, so it opens when the head is squeezed where the beak starts.',
  ),
  catalog: { category: 'action', tags: ['bird', 'animal', 'talking', 'crow'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.base.kite'),
    {
      do: [mountain({ line: L.through(P.corner('bl'), P.corner('tr')), moving: P.now(0.9, 0.5), layers: 'all', name: 'back' })],
      say: bi(
        'Сложите «воздушного змея» пополам горой по диагонали, так чтобы подогнутые края оказались внутри.',
        'Mountain-fold the kite in half along the diagonal so that the folded-in edges end up inside.',
      ),
      check: bi('Получился длинный узкий треугольник. Сгиб по диагонали станет спиной вороны, узкий конец станет шеей, широкий станет хвостом.', 'You have a long, narrow triangle. The diagonal fold will be the crow’s back, the narrow end will be the neck, and the wide end will be the tail.'),
    },
    {
      do: [
        tag('neck', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'neck', line: O1(P.now(0.3, 0.3), P.now(0.3, 0.725)), moving: P.corner('bl') }),
      ],
      say: bi(
        'Сделайте шею: вогните узкий конец внутренней обратной складкой, так чтобы он поднялся над спиной под прямым углом к ней. Линия сгиба начинается на спине чуть ближе к кончику, чем на трети её длины.',
        'Make the neck: push the narrow end inside with an inside reverse fold so that it rises above the back at a right angle to it. The fold line starts on the back slightly closer to the tip than a third of its length.',
      ),
      check: bi('Шея стоит прямо над спиной, а её половинки лежат по обе стороны тела.', 'The neck stands straight up from the back, and its halves lie on both sides of the body.'),
      mistakes: [
        {
          do: [tag('neck', { flapAt: P.corner('bl') }), insideReverse({ flap: 'neck', line: O1(P.now(0.3, 0.3), P.now(0.05, 0.12)), moving: P.corner('bl') })],
          why: bi(
            'Сгиб получился слишком пологим, и шея ушла вперёд вдоль спины. Голове не хватит места для клюва. Разверните шею и сделайте сгиб круче, чтобы шея поднялась вверх.',
            'The fold is too shallow, and the neck has gone forward along the back. The head has no room for a beak. Unfold the neck and make the fold steeper so that the neck rises.',
          ),
        },
      ],
    },
    {
      do: [
        tag('beak', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'beak', line: O1(P.now(0.512, 0.0), P.now(0.512, 0.2)), moving: P.corner('bl') }),
      ],
      say: bi(
        'Сделайте голову и клюв: на верхнем конце шеи вогните кончик второй внутренней обратной складкой, так чтобы он смотрел вперёд, в сторону, откуда шея начинается.',
        'Make the head and beak: at the top of the neck, push the tip inside with a second inside reverse fold so that it points forward, towards the side the neck starts from.',
      ),
      check: bi('На конце шеи появилась голова с коротким острым клювом, и клюв состоит из двух слоёв.', 'A head with a short sharp beak has appeared at the end of the neck, and the beak is made of two layers.'),
    },
  ],
  final: {
    shaping: [{ kind: 'inflate' }],
    view: { yaw: 30, pitch: 10 },
    action: { kind: 'talk', frames: [[{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check: the folded kite is (0,0)-(1,1)-(0.414,1). The neck line x = 0.3
    // reflects the tip (0,0) to (0.6,0), at a right angle to the back from
    // S = (0.3, 0.3); the reflected neck edge crosses the back at (0.424, 0.424).
    // The beak line x = 0.512 reflects the tip again to (0.424, 0), pointing
    // forward along the back’s direction.
    flat: { silhouette: [[0.3, 0.7243], [0.4142, 1], [1, 1], [0.4243, 0.4243], [0.512, 0.2125], [0.512, 0.088], [0.424, 0], [0.4755, 0.1245], [0.3, 0.3]], tol: 0.01 },
  },
};
