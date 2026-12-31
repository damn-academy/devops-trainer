// Exam model: a tit from the preliminary base with one petal fold; the tip of the
// petal folds down as the head. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (the petal fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, petal, squash, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS } from './shared-preliminary';

const R2 = Math.SQRT2;
const T = R2 - 1;
const H = R2 / 2;
const Q = R2 / 4;
// The petal line joins the points where the kite creases of the front flap meet its
// closed side edges: on the midlines, a fraction T of the way from the edge
// midpoint to the centre of the sheet (paper points (T/2, 1/2) and (1/2, T/2)).
const PETAL_LINE = O1(P.on(L.through(P.mid('left'), P.center()), T), P.on(L.through(P.mid('bottom'), P.center()), T));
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
    {
      do: [tag('front', { flapAt: P.corner('bl') }), petal({ flap: 'front', line: PETAL_LINE })],
      say: bi(
        'Положите базовую форму открытым концом к себе. Поднимите нижний угол переднего слоя вверх по линии, соединяющей точки, где сгибы воздушного змея касаются боковых краёв; боковые края слоя при этом сходятся к середине. Разгладьте получившийся длинный ромб.',
        'Lay the base with its open end towards you. Lift the bottom corner of the front layer up along the line joining the points where the kite creases touch the side edges; the side edges of the layer close in to the middle as you do. Flatten the long diamond you get.',
      ),
      check: bi('Спереди лежит длинный ромб, его кончик поднимается выше закрытой вершины квадрата, а сзади по-прежнему виден квадрат.', 'A long diamond lies at the front, its tip rises above the closed point of the square, and the square is still visible behind.'),
      mistakes: [
        {
          do: [tag('front', { flapAt: P.corner('bl') }), valley({ line: PETAL_LINE, moving: P.corner('bl'), layers: { flap: 'front' } })],
          why: bi('Слой поднят простой долиной, без складок воздушного змея, и его бока торчат за квадрат. В «лепестке» боковые края слоя заходят внутрь по заранее намеченным складкам.', 'The layer is lifted with a plain valley fold, without the kite creases, and its sides stick out beyond the square. In a petal fold the side edges of the layer go in along creases made beforehand.'),
        },
        {
          do: [tag('front', { flapAt: P.corner('bl') }), squash({ flap: 'front' })],
          why: bi('Клапан расплющен, а не поднят «лепестком». Расплющивание раскрывает слой на две стороны, а «лепесток» поднимает его вверх и сужает.', 'The flap is squashed instead of petal-folded. A squash opens the layer to both sides, while a petal fold lifts it and narrows it.'),
        },
      ],
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: { flap: 'front' } })],
      say: bi(
        'Сложите кончик ромба долиной вниз так, чтобы он лёг на закрытую вершину квадрата. Сложенный кончик станет клювом, а край над ним — макушкой.',
        'Valley-fold the tip of the diamond down so that it lies on the closed point of the square. The folded tip becomes the bill and the edge above it the crown.',
      ),
      check: bi('Кончик касается закрытой вершины квадрата, и верх головы стал коротким прямым краем.', 'The tip touches the closed point of the square, and the top of the head is a short straight edge.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: { flap: 'front' } })],
          why: bi('Кончик ушёл горой назад, между ромбом и квадратом, и клюва спереди не видно. Сложите его к себе.', 'The tip went behind as a mountain fold, between the diamond and the square, so the bill is not visible. Fold it towards you.'),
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
