import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, tag, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// The pinwheel: the windmill base with all four vanes turned the same way.
// It takes the windmill base's creases (its first three steps) and collapses
// them with the four slanted creases leaning one way, so the corners come out
// as vanes in one move. Swinging two vanes of a finished windmill base would
// need the engine to open one layer's crease inside the stack, which its
// flatten does on every layer under the segment. Square paper [0, 1]².

// The creases of the pinwheel, in paper coordinates: the sides of the middle
// square (the cupboard creases between their crossings), the diagonal of every
// corner square, and one slanted crease per edge strip that turns its corner
// square out; all four slanted creases lean the same way, so the vanes turn
// one way. The cupboard creases outside the middle square stay flat.
const q = (x: number, y: number) => P.paper(x, y);
const seg = (a: [number, number], b: [number, number]) => ({ from: q(...a), to: q(...b) });
const PINWHEEL = [
  seg([0.25, 0.25], [0.25, 0.75]), seg([0.75, 0.25], [0.75, 0.75]), seg([0.25, 0.25], [0.75, 0.25]), seg([0.25, 0.75], [0.75, 0.75]),
  seg([0, 0], [0.25, 0.25]), seg([1, 0], [0.75, 0.25]), seg([1, 1], [0.75, 0.75]), seg([0, 1], [0.25, 0.75]),
  seg([0.5, 0], [0.25, 0.25]), seg([1, 0.5], [0.75, 0.25]), seg([0.5, 1], [0.75, 0.75]), seg([0, 0.5], [0.25, 0.75]),
];

export const pinwheel: ModelDef = {
  id: 'origami.model.pinwheel',
  title: bi('Вертушка', 'Pinwheel'),
  blurb: bi(
    'Вертушка с четырьмя лопастями: приколите её булавкой к палочке через центр, и она закрутится от ветра или если на неё подуть.',
    'A pinwheel with four vanes: pin it to a stick through the centre, and it spins in the wind or when you blow on it.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Вертушка сложена на базовой форме «мельница», которая пришла из складывания в европейских детских садах; её описывали уже в 1848 году, и автора у неё нет.',
      'The pinwheel is folded on the windmill base, which comes from paperfolding in European kindergartens; it was described as early as 1848, and it has no author.',
    ),
    sources: ['pphp-windmill', 'action-origami-wiki'],
  },
  catalog: { category: 'action', tags: ['pinwheel', 'toy', 'spinning', 'classic'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.windmill', 'origami.base.cupboard'], techniques: ['origami.precrease', 'origami.valley', 'origami.collapse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.orange', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    use('origami.base.windmill', 3),
    {
      do: [collapse({ creases: PINWHEEL, fixed: P.center() }), tag('model', { region: [[-0.01, -0.01], [1.01, -0.01], [1.01, 1.01], [-0.01, 1.01]] })],
      say: bi(
        'Сложите верхний и нижний края к середине по намеченным сгибам, но не прижимайте их. Возьмитесь за левый угол верхней полосы и вытяните его наружу, влево, а правый угол той же полосы вытяните вверх. Угол нижней полосы справа вытяните вправо, а её левый угол вниз. Каждый вытянутый угол ложится плоским треугольником, и квадрат в середине оказывается окружён четырьмя лопастями, которые смотрят в одну сторону по кругу.',
        'Bring the top and bottom edges to the middle along the existing creases, but do not press them flat. Take the left corner of the top strip and pull it outwards to the left, and pull the right corner of the same strip upwards. Pull the right corner of the bottom strip to the right and its left corner downwards. Each corner you pull out lies flat as a triangle, and the square in the middle ends up surrounded by four vanes that all point the same way around it.',
      ),
      check: bi('Если повернуть вертушку на четверть оборота, она выглядит так же, как раньше.', 'If you turn the pinwheel a quarter turn, it looks the same as before.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
          why: bi(
            'Угол загнули внутрь, к центру, а не вытянули наружу. Тогда лопасти не получится. Разверните этот угол и тяните его от центра.',
            'The corner was folded in towards the centre instead of being pulled out. Then there will be no vane. Unfold this corner and pull it away from the centre.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'open', region: 'model', angle: 45 }],
    view: { yaw: 0, pitch: 60 },
    action: { kind: 'spin', frames: [[{ kind: 'open', region: 'model', angle: 30 }], [{ kind: 'open', region: 'model', angle: 45 }]] },
  },
  expect: {
    // Hand check: the middle square [0.25, 0.75]² keeps its place; each corner
    // square folds in half along its diagonal and swings out across one side of
    // the middle square, as a right isosceles triangle with legs 0.25:
    // (0.25,0.75)-(0.25,0.5)-(0,0.5) on the left, (0.5,0.75)-(0.75,0.75)-(0.5,1)
    // on top, (0.75,0.25)-(0.75,0.5)-(1,0.5) on the right and
    // (0.25,0.25)-(0.5,0.25)-(0.5,0) below. Area 0.25 + 4 × 0.03125 = 0.375.
    flat: { silhouette: [[0.25, 0.25], [0.25, 0.5], [0, 0.5], [0.25, 0.75], [0.5, 0.75], [0.5, 1], [0.75, 0.75], [0.75, 0.5], [1, 0.5], [0.75, 0.25], [0.5, 0.25], [0.5, 0]], tol: 0.01 },
  },
};
