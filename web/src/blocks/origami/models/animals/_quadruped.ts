// Shared steps of the standing animals in profile (horse, giraffe), pass 3 of
// package P5. The bird base is narrowed as for the heron, folded in half and
// laid on its side: one narrow flap goes down as the front leg, the other rises
// as the neck and shows the back of the paper, an inside reverse fold of part of
// the wide end gives the hind leg, the rest of the wide end becomes the tail,
// and a crimp at the top of the neck gives the head. The same skeleton stands
// behind the course's unicorn character; files whose name starts with an
// underscore hold helpers, not models.

import { bi, type Bi } from '../../../../core/i18n';
import type { Step } from '../../../../engine/fold/types';
import { crimp, insideReverse, mountain, outsideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

const N = L.now;

/** The bird base with its lower flaps narrowed on both sides, as for the heron. */
export const NARROWED: Step[] = [
    use('origami.base.bird'),
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Согните нижние края двух передних слоёв к средней линии, сначала правый край, затем левый.", "Fold the lower edges of the two front layers to the centre line, first the right edge, then the left."),
      check: bi("Нижняя половина модели спереди стала вдвое уже, а верхний ромб остался прежним.", "The lower half is now half as wide at the front, and the upper diamond has not changed."),
      mistakes: [
        {
          do: [valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), layers: 'all' })],
          why: bi("Вместе с передними слоями согнулись и задние, и теперь края задней стороны уже не согнуть отдельно. Разогните сгиб и захватите только два передних слоя.", "The back layers have been folded together with the front one, so the back edges can no longer be folded on their own. Unfold and take only the two front layers."),
        },
      ],
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель.", "Turn the model over."),
    },
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Так же согните к средней линии нижние края слоёв на этой стороне.", "Fold the lower edges of the layers on this side to the centre line in the same way."),
      check: bi("Нижняя половина модели стала узкой с обеих сторон, и модель теперь похожа на воздушного змея с ромбом наверху.", "The lower half is narrow on both sides, and the model looks like a kite with a diamond on top."),
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель обратно.", "Turn the model back over."),
    },
];


export const HALVE: Step = {
  do: [mountain({ line: N([0.25, -1], [0.25, 2]), moving: P.now(0.3, 0.5), layers: 'all' })],
  say: bi(
    'Согните модель пополам горой по вертикальной средней линии, отогнув правую половину назад, за левую.',
    'Fold the model in half along the vertical centre line with a mountain fold: fold the right half back behind the left one.',
  ),
  check: bi(
    'Получился узкий треугольник, у которого прямой сгиб проходит справа, широкий угол смотрит влево, а узкие клапаны висят внизу.',
    'You have a narrow triangle with the straight fold on the right, the wide corner on the left and the narrow flaps at the bottom.',
  ),
};

export const LIE_DOWN: Step = {
  do: [rotate({ deg: 90 })],
  say: bi(
    'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Сгиб станет спиной, широкий конец слева станет задней ногой и хвостом, а узкие клапаны справа станут шеей и передней ногой.',
    'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The fold becomes the back, the wide end on the left becomes the hind leg and the tail, and the narrow flaps on the right become the neck and the front leg.',
  ),
  check: bi('Спина ровной линией лежит сверху, а оба узких клапана смотрят вправо.', 'The back lies straight at the top, and both narrow flaps point to the right.'),
};

export const FRONT_LEG: Step = {
  do: [insideReverse({ line: N([0.3, 0.5], [0.42, 0.38]), moving: P.corner('tr') })],
  say: bi(
    'Опустите передний узкий клапан вниз внутренней обратной складкой: раскройте его слои, вдавите кончик между ними по косой линии чуть правее середины спины и снова прижмите слои друг к другу. Клапан встанет почти вертикально и станет передней ногой.',
    'Lower the front narrow flap with an inside reverse fold: open its layers, push the tip in between them along a slanted line just right of the middle of the back and press them together again. The flap stands almost upright and becomes the front leg.',
  ),
  check: bi('Передняя нога смотрит прямо вниз, а второй узкий клапан по-прежнему лежит вправо.', 'The front leg points straight down, and the second narrow flap still lies to the right.'),
};

/** Raises the second narrow flap as the neck along the line from `from` on the back to `to`. */
export const neckStep = (to: [number, number], say: Bi, check: Bi, from: [number, number] = [0.33, 0.5]): Step => ({
  do: [insideReverse({ line: N(from, to), moving: P.corner('bl') })],
  say,
  check,
  mistakes: [
    {
      do: [valley({ line: N(from, to), moving: P.corner('bl'), layers: 'all' })],
      why: bi(
        'Клапан подняли простым сгибом через все слои, поэтому шея легла поверх туловища, а не между его половинками. Разогните сгиб, раскройте слои клапана и вдавите его внутрь, между половинками туловища.',
        'The flap was raised with a plain fold through all the layers: the neck lies on top of the body, and the back of the paper stays hidden inside. Undo the fold, open the layers of the flap and push it inwards, between the halves of the body.',
      ),
    },
  ],
});

export const HIND_LEG: Step = {
  do: [insideReverse({ line: N([-0.02, 0.4636], [-0.12, 0.3636]), moving: P.corner('br') })],
  say: bi(
    'Опустите нижнюю часть широкого левого конца внутренней обратной складкой по линии, которая идёт от спины вниз и влево под углом сорок пять градусов. Слои, которые лежат ближе к брюху, уйдут вниз и станут задней ногой, а верхний острый кончик останется торчать назад.',
    'Lower the lower part of the wide left end with an inside reverse fold along a line that runs from the back down and to the left at forty-five degrees. The layers nearer the belly go down and become the hind leg, and the upper sharp tip still sticks out backwards.',
  ),
  check: bi('Задняя нога стоит почти отвесно, а над ней назад торчит острый кончик.', 'The hind leg stands almost upright, and a sharp tip sticks out backwards above it.'),
};

/** The crimp of the head between two parallel slanted lines at heights a and b of the neck; `rise` sets their slant. */
export const headStep = (a: number, b: number, say: Bi, check: Bi, rise = 0.08): Step => ({
  do: [crimp({ moving: P.corner('bl'), lineA: N([0.2, a], [0.42, a + rise]), lineB: N([0.2, b], [0.42, b + rise]) })],
  say,
  check,
});

/** Turns the sharp tip left above the hind leg down and back with an outside reverse fold, which shows the back of the paper. */
export const tailStep = (say: Bi, check: Bi): Step => ({
  do: [outsideReverse({ line: N([-0.12, 0.4636], [-0.22, 0.4126]), moving: P.now(-0.3, 0.46) })],
  say,
  check,
});
