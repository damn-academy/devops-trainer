// Exam model: a tit from the preliminary base with one petal fold; the last step
// folds the model in half and lays it on its side, the long petal point rises as
// the neck by an inside reverse fold and a second one turns its tip into the bill,
// and the top layer at the open corner folds over to show the yellow belly. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (the petal fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS, petalSteps } from './shared-preliminary';

export const examCrestedTit: ModelDef = {
  id: 'origami.model.exam-crested-tit',
  title: bi('Синица', 'Tit'),
  blurb: bi(
    'Маленькая синица, сложенная из базовой формы «двойной квадрат», сидит боком. Голова с коротким клювом и крылья у неё синие, брюшко жёлтое, а шея и голова получаются из одной складки-лепестка на переднем клапане.',
    'A small tit folded from the preliminary base sits sideways. It has a blue head with a short bill, blue wings and a yellow belly, and one petal fold on the front flap gives the neck and the head.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «двойной квадрат», сложенной из плоского листа. Складку-лепесток делают только на переднем клапане, а задний клапан остаётся квадратом и даёт крылья. В последнем шаге модель складывают пополам и кладут боком, и синица становится узнаваемой по силуэту: длинный кончик лепестка поднимается внутренней обратной складкой и становится шеей, вторая такая же складка поворачивает его кончик клювом, задний квадрат ложится на спину горбиком сложенных крыльев, а верхний слой у открытого угла, сложенный вправо, открывает жёлтую сторону листа, которая становится брюшком. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from the preliminary base folded from the flat sheet. The petal fold is made on the front flap only, and the back flap stays a square and gives the wings. The last step folds the model in half and lays it on its side, which makes the tit recognisable by its outline: the long petal point rises as the neck by an inside reverse fold, a second fold of the same kind turns its tip into the bill, the back square lies on the back as a hump of folded wings, and the top layer at the open corner, folded to the right, shows the yellow side of the sheet as the belly. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'birds', hidden: true, tags: ['exam', 'bird', 'tit'], occasions: [],
    sheets: 1, bases: ['origami.base.preliminary'], techniques: ['origami.collapse', 'origami.petal-fold', 'origami.mountain', 'origami.inside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    ...PRELIMINARY_STEPS,
    ...petalSteps('br', 'bottom', 'right', 'front', false),
    {
      do: [mountain({ line: L.now([0, 0], [1, 1]), moving: P.now(0.4, 0.1), layers: 'all' }), rotate({ deg: -45 }), valley({ line: L.now([0.101, 0], [0.101, 1]), moving: P.now(-0.1, 0.37), layers: { top: 1 } }), insideReverse({ line: L.now([0.42, 0.3536], [0.573, 0.482]), moving: P.now(0.84, 0.356) }), insideReverse({ line: L.now([0.45, 0.62], [0.532, 0.677]), moving: P.now(0.4915, 0.755) })],
      say: bi(
        'Закончите синицу пятью движениями. Сначала согните модель пополам горой вдоль средней линии, отогнув правую половину назад, и поверните её так, чтобы сгиб лёг снизу, длинный кончик «лепестка» смотрел вправо, а открытый угол влево. Затем у открытого угла возьмите верхний слой и сложите его вправо по вертикальной линии примерно на трети пути от открытого угла к закрытой вершине: откроется жёлтая сторона листа, и она станет брюшком. Потом поднимите шею внутренней обратной складкой: наметьте линию от сгиба чуть правее середины модели наискосок вверх и вправо, раскройте слои и вдавите длинный кончик между ними так, чтобы он встал почти вертикально. Наконец сделайте голову второй внутренней обратной складкой примерно на трети высоты шеи от её кончика, чтобы кончик повернул вправо и вниз и стал клювом.',
        'Finish the tit with five moves. First mountain-fold the model in half along the middle line, folding the right half back, and turn it so that the fold lies at the bottom, the long petal point faces right and the open corner faces left. Then, at the open corner, take the top layer and fold it to the right along a vertical line about a third of the way from the open corner to the closed point: the yellow side of the sheet opens and becomes the belly. Next raise the neck with an inside reverse fold: mark a line from the fold a little to the right of the middle of the model running up and to the right, open the layers and push the long point in between them so that it stands almost upright. Finally make the head with a second inside reverse fold about a third of the neck\'s height down from its tip, so that the tip turns right and down and becomes the bill.',
      ),
      check: bi('Синица сидит боком и смотрит вправо: справа поднимаются синие шея и голова с клювом, на спине горбиком лежат синие крылья, а брюшко у хвоста жёлтое.', 'The tit sits sideways facing right: the blue neck and the head with its bill rise on the right, the blue wings lie on the back as a hump, and the belly near the tail is yellow.'),
      mistakes: [
        {
          do: [mountain({ line: L.now([0, 0], [1, 1]), moving: P.now(0.4, 0.1), layers: 'all' }), rotate({ deg: -45 }), valley({ line: L.now([0.101, 0], [0.101, 1]), moving: P.now(-0.1, 0.37), layers: { top: 1 } }), insideReverse({ line: L.now([0.62, 0.3536], [0.773, 0.482]), moving: P.now(0.84, 0.356) })],
          why: bi('Линия шеи начата слишком близко к кончику, поэтому шея вышла короткой и не поднялась над крыльями. Разверните её и начните линию левее, чуть правее середины модели.', 'The neck line starts too close to the point, so the neck came out short and does not rise above the wings. Unfold it and start the line further left, a little to the right of the middle of the model.'),
        },
      ],
    },
  ],
  // Silhouette from the engine run: the model lies on its side with the fold along
  // y = √2/4, the open corner on the left and the head on the right.
  expect: {
    flat: {
      silhouette: [[-0.1464, 0.3536], [0.4199, 0.3536], [0.5632, 0.4738], [0.5303, 0.6222], [0.6163, 0.6064], [0.52, 0.6687], [0.4692, 0.6334], [0.4494, 0.5209], [0.3536, 0.5607], [0.2071, 0.7071]],
      tol: 0.01,
    },
  },
};
