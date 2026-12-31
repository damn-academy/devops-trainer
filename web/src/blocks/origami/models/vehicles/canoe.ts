import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { FAR_SIDE, courseOrigin, designNote, now, openSides, tentSteps } from './_kit';

// A canoe: a long shallow hull with a pointed bow and stern that rise above
// the gunwale. The fold of the tent is the keel; the reverse folds at both
// ends of the keel are shallow, so the reflected corners stand up as the
// raised ends. In 3D the sides open into a hull.

export const canoe: ModelDef = {
  id: 'origami.model.canoe',
  title: bi('Каноэ', 'Canoe'),
  blurb: bi(
    'Длинная узкая лодка с острыми задранными носом и кормой, которая в объёме раскрывается корпусом.',
    'A long narrow boat with a pointed, raised bow and stern that opens into a hull in 3D.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Квадрат складывают пополам вдоль, спрятав подгибки внутрь, и сгиб становится килем. Оба конца киля срезаны пологими внутренними обратными складками через все слои, и отражённые углы поднимаются над бортом острыми носом и кормой. В объёме борта расходятся, и полоса становится корпусом лодки.',
    'The square is folded in half lengthwise with the hems inside; the fold becomes the keel. Shallow inside reverse folds through all the layers cut both ends of the keel, and the reflected corners rise above the gunwale as the pointed bow and stern. In 3D the sides open, and the strip becomes the hull of a boat.',
  ),
  catalog: {
    category: 'vehicles', tags: ['boat', 'river'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.turn-over', 'origami.valley', 'origami.inside-reverse', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.kraft', back: 'paper.brown', kinds: ['kami'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    ...tentSteps(0.3, 'коричневой', 'brown', 'светлая', 'light'),
    {
      do: [insideReverse({ line: now([0, 0.3], [0.32, 0.5]), moving: P.now(0.01, 0.49) })],
      say: bi(
        'Сгиб наверху полосы станет килем лодки. Наметьте пологую линию сгиба от точки на левом краю чуть ниже верхнего сгиба до точки на сгибе на трети длины полосы. Затем раскройте борта и вдавите левый угол внутрь по этой линии: получится внутренняя обратная складка.',
        'The fold at the top of the strip becomes the keel. Mark a shallow crease from a point on the left edge just below the top fold to a point on the fold a third of the way along the strip. Then open the sides and push the left corner inside along this line: this is an inside reverse fold.',
      ),
      check: bi('Кончик вдавленного угла торчит под полосой острым клином.', 'The tip of the pushed-in corner sticks out below the strip as a sharp wedge.'),
    },
    {
      do: [insideReverse({ line: now([1, 0.3], [0.68, 0.5]), moving: P.now(0.99, 0.49) })],
      say: bi('Так же вдавите внутрь правый угол полосы внутренней обратной складкой, зеркально левому.', 'Push the right corner of the strip inside with an inside reverse fold in the same way, mirroring the left one.'),
      check: bi('Оба конца полосы срезаны одинаково, зеркально друг другу.', 'Both ends of the strip are cut the same way and mirror each other.'),
    },
    {
      do: [rotate({ deg: 180 }), FAR_SIDE],
      say: bi(
        'Поверните лодку килем вниз и слегка разведите борта, чтобы получился корпус.',
        'Turn the boat keel down and spread the sides slightly to make the hull.',
      ),
      check: bi('Нос и корма поднимаются над бортом острыми концами.', 'The bow and the stern rise above the gunwale as pointed ends.'),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[0.32,0.2124],[0.68,0.2124],[1,0.4124],[0.8202,0.5],[0.7775,0.4124],[0.2225,0.4124],[0.1798,0.5],[0,0.4124]], tol: 0.01 } },
};
