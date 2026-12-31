// Exam model: a hare sitting in profile, from the bird base folded from the flat
// sheet (the preliminary base, then a petal fold on each side). The bird base is
// narrowed, folded in half and laid on its side as in _quadruped.ts; both narrow
// flaps are inside-reversed up together as the ears, the rear end is reversed under
// the body as the haunch, a crimp at the base of the ears gives the head, and one
// ear is reversed back so that the two ears part. Hidden from the catalogue
// (R-P14-1); used by the final exam, part A (the petal fold at state 7→8 and the
// inside reverse fold at state 19→20 on a new model, see roles.ts). Redone in
// pass 3: the earlier head seen from the front read as a horse's head.

import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { crimp, insideReverse, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { HALVE, LIE_DOWN, NARROWED } from '../animals/_quadruped';
import { PRELIMINARY_STEPS, petalSteps } from './shared-preliminary';

const N = L.now;
/** The collapse into the preliminary base; the model is then turned by 45° so that the bird base lies as origami.base.bird does. */
const COLLAPSE = PRELIMINARY_STEPS[4] as StepDef;
/** Both ears are reversed along the same line, so that they rise from one point. */
const EAR_LINE = N([0.3, 0.5], [0.243, 0.418]);
const EAR_LINE_FLAT = N([0.3, 0.5], [0.33, 0.33]);

export const examHare: ModelDef = {
  id: 'origami.model.exam-hare',
  title: bi('Заяц', 'Hare'),
  blurb: bi(
    'Заяц сидит в профиль: из головы поднимаются два длинных уха, а задняя лапа подогнута под туловище.',
    'A hare sitting in profile: two long ears rise from its head, and its hind leg is tucked under the body.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от птичьей базовой формы, сложенной с плоского листа. Нижние клапаны сужают, модель складывают пополам и кладут на бок, как для лошади курса. Оба узких клапана выворачивают вверх обратной складкой по одной линии, поэтому уши поднимаются из одной точки, а задний конец туловища уходит под него обратной складкой и становится задней лапой. Ступенька у основания ушей даёт голову, а последняя обратная складка отводит одно ухо назад. Модель переделана в третьем проходе: прежняя голова зайца анфас напоминала зрителю голову лошади или тюльпан. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the bird base folded from the flat sheet. The lower flaps are narrowed, and the model is folded in half and laid on its side, as for the course’s horse. Both narrow flaps are inside-reversed up along one line, so the ears rise from one point, and the rear end of the body goes under it by a reverse fold and becomes the hind leg. A crimp at the base of the ears gives the head, and a last reverse fold turns one ear back. The model was redone in the third pass: the earlier hare’s head seen from the front reminded viewers of a horse’s head or a tulip. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'hare', 'rabbit'], occasions: ['children'],
    sheets: 1, bases: ['origami.base.preliminary', 'origami.base.bird'], techniques: ['origami.collapse', 'origami.petal-fold', 'origami.inside-reverse', 'origami.crimp'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.brown', kinds: ['kraft', 'kami'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    ...PRELIMINARY_STEPS.slice(0, 4),
    { ...COLLAPSE, do: [...COLLAPSE.do, rotate({ deg: 45 })] },
    ...petalSteps('br', 'bottom', 'right', 'front', false),
    {
      do: [turnOver()],
      say: bi('Переверните модель, чтобы перед вами оказался второй квадратный слой.', 'Turn the model over so that the second square layer faces you.'),
    },
    ...petalSteps('tl', 'top', 'left', 'back', true),
    {
      do: [turnOver()],
      say: bi('Переверните модель обратно. Это птичья базовая форма: длинный ромб, внизу у которого два узких клапана, разделённых щелью.', 'Turn the model back over. This is the bird base: a long diamond with two narrow flaps at the bottom, separated by a slit.'),
    },
    ...NARROWED.slice(1),
    HALVE,
    {
      ...LIE_DOWN,
      say: bi(
        'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Сгиб станет спиной зайца, широкий конец слева станет задней лапой, а оба узких клапана справа станут ушами.',
        'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The fold becomes the hare’s back, the wide end on the left becomes the hind leg, and both narrow flaps on the right become the ears.',
      ),
    },
    {
      do: [insideReverse({ line: EAR_LINE, moving: P.corner('bl') })],
      say: bi(
        'Поднимите ближний узкий клапан вверх обратной складкой внутрь: раскройте его слои, вдавите кончик между ними по косой линии, которая идёт от спины вниз и влево, и снова сожмите. Клапан встанет вверх с наклоном назад: это первое ухо.',
        'Raise the near narrow flap with an inside reverse fold: open its layers, push the tip in between them along a slanted line that runs from the back down and to the left, and press them together again. The flap stands up and leans back: this is the first ear.',
      ),
      check: bi('Ухо поднимается над передним концом спины и наклонено назад, складка у его основания одинакова с обеих сторон.', 'The ear rises above the front end of the back and leans back, and the crease at its base is the same on both sides.'),
      mistakes: [
        {
          do: [valley({ line: EAR_LINE_FLAT, moving: P.corner('bl'), layers: 'all' })],
          why: bi(
            'Клапан поднят простым сгибом вместе со всеми слоями, и вместе с ним сложилась передняя часть туловища. Разверните сгиб, раскройте слои клапана и вдавите его внутрь, между половинками туловища.',
            'The flap was raised with a plain fold through all the layers, and the front of the body folded with it. Undo the fold, open the layers of the flap and push it inwards, between the halves of the body.',
          ),
        },
      ],
    },
    {
      do: [insideReverse({ line: EAR_LINE, moving: P.corner('tr') })],
      say: bi('Так же, по той же линии, поднимите второй узкий клапан: оба уха лягут одно на другое и будут расти из одной точки.', 'In the same way, along the same line, raise the second narrow flap: the two ears lie one on the other and grow from one point.'),
      check: bi('Оба уха совпадают и поднимаются из одного места спины.', 'Both ears coincide and rise from the same point of the back.'),
    },
    {
      do: [insideReverse({ line: N([0.0, 0.4636], [-0.06, 0.36]), moving: P.corner('br') })],
      say: bi(
        'Подогните длинный задний конец туловища под него обратной складкой внутрь по крутой линии, которая идёт от спины вниз и влево. Конец уйдёт вниз и вперёд под брюхо: это задняя лапа, а над ней останется круглый зад.',
        'Tuck the long rear end of the body under it with an inside reverse fold along a steep line that runs from the back down and to the left. The end goes down and forwards under the belly: this is the hind leg, and a rounded rump stays above it.',
      ),
      check: bi('Задняя лапа идёт вниз и вперёд под туловищем, а зад стал коротким и тупым.', 'The hind leg runs down and forwards under the body, and the rump is now short and blunt.'),
    },
    {
      do: [crimp({ moving: P.corner('bl'), lineA: N([0.0, 0.58], [0.3, 0.46]), lineB: N([0.0, 0.67], [0.3, 0.55]) })],
      say: bi(
        'Сложите ступеньку у основания ушей: две обратные складки подряд через все слои ушей, по двум параллельным линиям, которые спускаются вправо. Между ними получится голова, выступающая вперёд, а уши поднимутся над её затылком.',
        'Crimp the base of the ears: two reverse folds in a row through all the layers of the ears, along two parallel lines that slope down to the right. Between them you get a head that sticks out forwards, and the ears rise above the back of it.',
      ),
      check: bi('Впереди над туловищем выступает голова, а уши поднимаются над ней.', 'A head sticks out forwards above the body, and the ears rise above it.'),
    },
    {
      do: [insideReverse({ line: N([0.12, 0.5], [0.12, 0.7]), moving: P.corner('tr') })],
      say: bi('Отведите дальнее ухо немного вперёд обратной складкой внутрь по отвесной линии у его основания, чтобы уши разошлись.', 'Turn the far ear slightly forwards with an inside reverse fold along an upright line at its base, so that the ears part.'),
      check: bi('Два уха расходятся из одной точки узкой галочкой.', 'The two ears part from one point in a narrow V.'),
    },
    {
      do: [rotate({ deg: 15 })],
      say: bi('Поверните модель немного против часовой стрелки, чтобы заяц сел: зад опустится, а голова поднимется.', 'Turn the model slightly anticlockwise so that the hare sits up: the rump goes down and the head rises.'),
      check: bi('Заяц сидит, уши стоят над головой, а задняя лапа подогнута под туловище.', 'The hare sits, its ears stand above its head, and its hind leg is tucked under the body.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2239, 0.3984], [0.2628, 0.5063], [0.2581, 0.5129], [0.1678, 0.5237], [0.1391, 0.4867], [0.1216, 0.5113], [0.1024, 0.6987], [0.089, 0.5571], [0.0067, 0.673], [0.1008, 0.4629], [-0.0025, 0.4352], [-0.0344, 0.317], [0.2212, 0.2103], [0.0966, 0.3356]] } },
};
