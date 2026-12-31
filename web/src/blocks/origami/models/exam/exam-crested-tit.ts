// Exam model: a tit from the preliminary base with one petal fold; the tip of the
// petal folds down as the head. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (the petal fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS, petalSteps } from './shared-preliminary';

const R2 = Math.SQRT2;
const T = R2 - 1;
const H = R2 / 2;
const Q = R2 / 4;
const Y_HEAD = (1 + H) / 2;

export const examCrestedTit: ModelDef = {
  id: 'origami.model.exam-crested-tit',
  title: bi('Синица', 'Tit'),
  blurb: bi(
    'Маленькая синица из предварительной базовой формы: один «лепесток» спереди даёт голову и грудку, а кончик, сложенный вниз, — клюв.',
    'A small tit from the preliminary base: one petal fold at the front gives the head and breast, and the tip folded down gives the bill.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от предварительной базовой формы, сложенной с плоского листа: «лепесток» сделан только на переднем клапане, а задний остаётся квадратом и даёт крылья; кончик «лепестка» сложен к закрытой вершине. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the preliminary base folded from the flat sheet: the petal fold is made on the front flap only, the back stays a square and gives the wings, and the tip of the petal folds to the closed point. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'birds', hidden: true, tags: ['exam', 'bird', 'tit'], occasions: [],
    sheets: 1, bases: ['origami.preliminary-base'], techniques: ['origami.collapse', 'origami.petal-fold'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    ...PRELIMINARY_STEPS,
    ...petalSteps('br', 'bottom', 'right', 'front', false),
    {
      do: [valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), layers: 'top' })],
      say: bi(
        'Сложите кончик ромба долиной вниз так, чтобы он лёг на закрытую вершину квадрата. Сложенный кончик станет клювом, а край над ним — макушкой.',
        'Valley-fold the tip of the diamond down so that it lies on the closed point of the square. The folded tip becomes the bill and the edge above it the crown.',
      ),
      check: bi('Кончик касается закрытой вершины квадрата, и верх головы стал коротким прямым краем.', 'The tip touches the closed point of the square, and the top of the head is a short straight edge.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('br'), P.now(0.6, 0.6)), moving: P.corner('br'), layers: 'top' })],
          why: bi('Кончик сложен только до середины пути к закрытой вершине, и голова вышла высокой и узкой. Опорная точка — сама закрытая вершина квадрата.', 'The tip is folded only half way to the closed point, so the head came out tall and narrow. The landmark is the closed point of the square itself.'),
        },
      ],
    },
  ],
  // Silhouette by hand, in the frame of the base with the open point O at (0,0) and
  // the closed point C at (0, √2/2); the square's side points are (±√2/4, √2/4).
  // The kite creases from O at 22.5° to the vertical meet the edges at (±T/2, 1/2),
  // so the petal line is y = 1/2 and O goes up to (0,1). The head fold y = (1 + √2/2)/2
  // meets the petal edges x = ±T·(1 − y).
  expect: {
    flat: {
      silhouette: [[0, 0], [Q, Q], [T / 2, 0.5], [T * (1 - Y_HEAD), Y_HEAD], [-T * (1 - Y_HEAD), Y_HEAD], [-T / 2, 0.5], [-Q, Q]],
      tol: 0.01,
    },
  },
};
