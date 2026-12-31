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
    'Маленькая синица из предварительной базовой формы сидит боком: у неё синие голова с коротким клювом и крылья и жёлтое брюшко, а шею и голову даёт один «лепесток» спереди.',
    'A small tit from the preliminary base sits sideways: it has a blue head with a short bill, blue wings and a yellow belly, and one petal fold at the front gives the neck and the head.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от предварительной базовой формы, сложенной с плоского листа: «лепесток» сделан только на переднем клапане, а задний остаётся квадратом и даёт крылья; кончик «лепестка» сложен к закрытой вершине. Во второй проход по каталогу синицу на слепой проверке сначала не узнали, а после первой правки, когда она стояла анфас головой вверх, её приняли за синюю стрелку на жёлтом ромбе. Поэтому последний шаг теперь складывает модель пополам и кладёт её боком: длинный кончик «лепестка» поднимается внутренней обратной складкой как шея, вторая такая же складка поворачивает его кончик клювом, задний квадрат ложится на спину горбиком сложенных крыльев, а верхний слой у открытого угла, сложенный вправо, открывает жёлтую сторону листа брюшком. Число шагов и место «лепестка» остались прежними, потому что на них опирается экзамен. Все шаги сложены движком курса без разрывов и с проверкой сторон обратных складок, а вид спереди и объёмный вид мы сверили на отрисовке. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the preliminary base folded from the flat sheet: the petal fold is made on the front flap only, the back stays a square and gives the wings, and the tip of the petal folds to the closed point. In the second pass over the catalogue the tit was first not recognised in the blind check, and after the first revision, when it stood facing the viewer head up, it was read as a blue arrow on a yellow diamond. So the last step now folds the model in half and lays it on its side: the long petal point rises as the neck by an inside reverse fold, a second fold of the same kind turns its tip into the bill, the back square lies on the back as a hump of folded wings, and the top layer at the open corner, folded to the right, shows the yellow side of the sheet as the belly. The number of steps and the place of the petal fold stayed the same, because the exam relies on them. Every step was folded by the course engine without tearing and with the side check of the reverse folds, and we checked the front view and the 3D view on the render. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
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
        'Закончите синицу пятью движениями. Сначала сложите модель пополам вдоль средней линии складкой горой, отогнув правую половину назад, и поверните её так, чтобы сгиб лёг снизу, длинный кончик «лепестка» смотрел вправо, а открытый угол влево. Затем у открытого угла возьмите верхний слой и сложите его вправо по вертикальной линии примерно на трети пути от открытого угла к закрытой вершине: откроется жёлтая сторона листа, и получится брюшко. Потом поднимите шею внутренней обратной складкой: наметьте линию от сгиба чуть правее середины модели наискосок вверх и вправо, раскройте слои и вдавите длинный кончик между ними так, чтобы он встал почти вертикально. Наконец сделайте голову второй внутренней обратной складкой примерно на трети высоты шеи от её кончика, чтобы кончик повернул вправо и вниз и стал клювом.',
        'Finish the tit with five moves. First fold the model in half along the middle line with a mountain fold, folding the right half back, and turn it so that the fold lies at the bottom, the long petal point faces right and the open corner faces left. Then, at the open corner, take the top layer and fold it to the right along a vertical line about a third of the way from the open corner to the closed point: the yellow side of the sheet opens and becomes the belly. Next raise the neck with an inside reverse fold: mark a line from the fold a little to the right of the middle of the model running up and to the right, open the layers and push the long point in between them so that it stands almost upright. Finally make the head with a second inside reverse fold about a third of the neck\'s height down from its tip, so that the tip turns right and down and becomes the bill.',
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
