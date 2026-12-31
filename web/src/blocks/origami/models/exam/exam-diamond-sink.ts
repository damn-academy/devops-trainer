// Exam model: a diamond from the preliminary base with the closed point sunk.
// Hidden from the catalogue (R-P14-1); used by the part 4 exam (the open sink on a
// new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, sink } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS } from './shared-preliminary';

const R2 = Math.SQRT2;
const H = R2 / 2;
const Q = R2 / 4;
// The sink line is horizontal in the base, a quarter of the way down from the
// closed point: fold the closed point (the centre of the sheet) onto the point half
// way along the diagonal towards a corner. In paper terms that is the line where
// the base's height reads 3/4 of √2/2.
const MID_DIAG = P.on(L.through(P.center(), P.corner('bl')), 0.5);
const SINK_LINE = O2(P.center(), MID_DIAG);
const YS = 0.75 * H;

export const examDiamondSink: ModelDef = {
  id: 'origami.model.exam-diamond-sink',
  title: bi('Кристалл с утопленной вершиной', 'Sunk-point crystal'),
  blurb: bi(
    'Плоский кристалл из предварительной базовой формы: закрытая вершина утоплена внутрь, и квадрат превращается в пятиугольник.',
    'A flat crystal from the preliminary base: the closed point is sunk inside, and the square becomes a pentagon.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена на одном утапливании: в предварительной базовой форме закрытая вершина вдавлена внутрь по горизонтали на четверти высоты, и все четыре слоя вершины меняют направление разом. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built on a single sink: in the preliminary base the closed point is pushed inside along the horizontal a quarter of the height down, and all four layers of the point change direction at once. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'geometric', hidden: true, tags: ['exam', 'crystal', 'sink'], occasions: [],
    sheets: 1, bases: ['origami.base.preliminary'], techniques: ['origami.collapse', 'origami.open-sink'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.purple', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    ...PRELIMINARY_STEPS,
    {
      do: [sink({ moving: P.center(), line: SINK_LINE, mode: 'open' }), rotate({ deg: 45 })],
      say: bi(
        'Положите базовую форму открытым концом к себе. Наметьте горизонтальную складку на четверти высоты от закрытой вершины, сгибая вершину вперёд и назад. Раскройте модель, вдавите вершину по намеченному квадрату внутрь, чтобы горы вокруг неё стали долинами, и снова сложите модель.',
        'Lay the base with its open end towards you. Crease a horizontal fold a quarter of the height below the closed point, bending the point forward and back. Open the model, push the point in along the creased square so that the mountains round it become valleys, and close the model again.',
      ),
      check: bi('Вершины больше нет, сверху прямой край, а внутри модели под ним лежит перевёрнутый кончик всех четырёх слоёв. Силуэт модели похож на гранёный кристалл: прямой верх, скошенные плечи и острый низ.', 'The point is gone, the top is a straight edge, and inside the model below it lies the inverted tip of all four layers. The outline looks like a cut gem: a straight top, sloping shoulders and a sharp point below.'),
      mistakes: [
        {
          do: [sink({ moving: P.center(), line: O2(P.center(), P.on(L.through(P.center(), P.corner('bl')), 0.25)), mode: 'open' })],
          why: bi('Складка намечена на одной восьмой высоты вместо четверти, и вершина утоплена слишком мелко. Отмерьте четверть высоты от закрытой вершины.', 'The crease is an eighth of the height down instead of a quarter, so the point is sunk too shallow. Measure a quarter of the height from the closed point.'),
        },
      ],
    },
  ],
  // Silhouette by hand, in the frame of the base with the open point at (0,0), the
  // closed point at (0, √2/2) and the side points at (±√2/4, √2/4). The sink line
  // y = 3/4·√2/2 cuts the upper edges y = √2/2 − |x| at x = ±(√2/2 − y); the sunk
  // tip lies inside.
  expect: { flat: { silhouette: [[0, 0], [Q, Q], [H - YS, YS], [YS - H, YS], [-Q, Q]], tol: 0.01 } },
};
