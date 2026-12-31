// Lesson 4 of module 2 «Предварительная форма и бомбочка» (plan §7, module
// 2, lesson 4): both bases collapse along the same four creases with the
// same mountains and valleys once the sheet is turned over: the waterbomb
// base is the preliminary base turned inside out, and the edge of the sheet
// (where its corners and edge midpoints go) makes the shapes differ (the
// first meeting with module 12); the repeat symbol; the inflatable waterbomb
// and the inflate symbol.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, player, quiz, task, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const PRELIM_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.prelim-vs-waterbomb',
    bi('Квадрат размечен следами обеих диагоналей и обеих средних линий. Чем отличаются предварительная форма и бомбочка, если обе складываются по этим следам?', 'A square is marked with the creases of both diagonals and both middle lines. How do the preliminary base and the waterbomb base differ if both collapse along these creases?'),
    options(
      [bi('Это одна база, вывернутая наизнанку: следы и горы с долинами совпадают, а различает их то, куда уходит край листа.', 'They are one base turned inside out: the creases, mountains and valleys match, and what tells them apart is where the edge of the sheet goes.'), bi('Если перевернуть лист, каждая гора станет долиной, поэтому бомбочка — это предварительная форма, вывернутая наизнанку. В предварительной форме в одной точке сходятся четыре угла листа, и выходит квадрат; в бомбочке сходятся середины сторон, и выходит треугольник.', 'Turn the sheet over and every mountain becomes a valley, so the waterbomb base is the preliminary base turned inside out. In the preliminary base the four corners of the sheet meet at one point, giving a square; in the waterbomb base the middles of the sides meet, giving a triangle.')],
      [bi('Бомбочку складывают из прямоугольника.', 'The waterbomb base is folded from a rectangle.'), bi('Обе базы складывают из одного и того же размеченного квадрата.', 'Both bases are folded from the same marked square.')],
      [bi('У бомбочки больше складок.', 'The waterbomb base has more folds.'), bi('Следов у обеих четыре, и это одни и те же следы. Различает базы край листа: в одной сходятся углы, в другой середины сторон.', 'Both have four creases, and they are the same creases. The edge of the sheet tells the bases apart: in one the corners meet, in the other the middles of the sides.')],
    ),
    ['origami.preliminary-base', 'origami.waterbomb-base'],
  ),
  mcq(
    'origami.q.repeat',
    bi('На шаге схемы поперёк стрелки нарисованы две короткие чёрточки. Что они значат?', 'In a diagram step, two short strokes are drawn across an arrow. What do they mean?'),
    options(
      [bi('Шаг нужно повторить ещё два раза, обычно с другими клапанами модели.', 'The step is to be repeated twice more, usually with other flaps of the model.'), bi('Знак повторения ставят, чтобы не рисовать одинаковый шаг несколько раз. Число чёрточек говорит, сколько раз повторить; если стрелка пунктирная, повтор делают сзади.', 'The repeat symbol saves drawing the same step several times. The number of strokes says how many times to repeat; a dotted arrow means the repeat is behind.')],
      [bi('Складку нужно сделать два раза в одном и том же месте, сначала туда, а потом обратно, чтобы след стал чётче.', 'The fold is to be made twice in the same place, first there and then back, so that the crease becomes sharper.'), bi('Сложить и развернуть показывает стрелка, которая возвращается назад. Чёрточки на стрелке — знак повторения.', 'Folding and unfolding is shown by an arrow that comes back. Strokes on an arrow are the repeat symbol.')],
      [bi('Здесь нужно сделать две параллельные складки на равном расстоянии друг от друга, как в гармошке.', 'Two parallel folds are to be made here, at an equal distance from each other, as in a pleat.'), bi('Складки рисуют линиями на модели, а не чёрточками на стрелке.', 'Folds are drawn as lines on the model, not as strokes on an arrow.')],
    ),
    ['origami.repeat-symbol'],
  ),
];

export const preliminaryWaterbomb: Lesson = {
  id: 'origami.preliminary-waterbomb',
  block: BLOCK,
  title: bi('Предварительная форма и бомбочка', 'The preliminary base and the waterbomb base'),
  summary: bi(
    'Предварительная форма и бомбочка складываются по одним и тем же четырём следам, и бомбочка — это предварительная форма, вывернутая наизнанку. Из бомбочки складывают надувную бомбочку, из предварительной формы — журавля, лягушку и лилию.',
    'The preliminary base and the waterbomb base collapse along the same four creases, and the waterbomb base is the preliminary base turned inside out. The waterbomb base gives the inflatable waterbomb, the preliminary base the crane, the frog and the lily.',
  ),
  introduces: ['origami.preliminary-base', 'origami.waterbomb-base', 'origami.repeat-symbol', 'origami.inflate'],
  uses: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.flap', 'origami.base'],
  tier: 'core',
  minutes: 25,
  sources: src([S1.yrSystem, S1.maekawa, S1.giladTraditional, S1.pphpWaterbomb], [S1.ruOrigami, S1.yrSystem, S1.pphpWaterbomb]),
  sections: [
    text(
      'hook',
      'Возьмите квадрат, разметьте его следами двух диагоналей и двух средних линий, как в первом модуле, и сожмите лист с боков. В зависимости от того, какие следы вы согнёте горой, а какие долиной, лист сам соберётся в одну из двух форм: в маленький квадрат или в треугольник. Это предварительная форма и бомбочка, две самые нужные базы оригами, и узор следов у них один и тот же.\n\nВ этом уроке вы сложите обе базы и увидите, что это одна и та же база, вывернутая наизнанку. Из бомбочки в конце урока получится надувная бомбочка, первая объёмная модель курса.',
      'Take a square, mark it with the creases of two diagonals and two middle lines as in the first module, and squeeze the sheet from the sides. Depending on which creases you bend as mountains and which as valleys, the sheet collapses by itself into one of two shapes: a small square or a triangle. These are the preliminary base and the waterbomb base, the two most needed bases in origami, and they share the same pattern of creases.\n\nIn this lesson you will fold both bases and see that they are one base turned inside out. At the end of the lesson the waterbomb base will turn into the inflatable waterbomb, the first three-dimensional model of the course.',
      'hook',
    ),
    text(
      'prelim',
      'Чтобы сложить [[origami.preliminary-base|предварительную форму]], положите квадрат цветной стороной вверх и сделайте долинами следы обеих диагоналей. Переверните лист белой стороной вверх и сделайте долинами следы обеих средних линий. Если теперь перевернуть лист обратно, диагонали будут долинами, а средние линии горами. Возьмите лист за два противоположных угла и сведите их вниз: средние линии сложатся внутрь, и лист соберётся в квадрат вдвое меньше исходного по стороне, с четырьмя клапанами, двумя спереди и двумя сзади.\n\nЕсли сделать наоборот, средние линии долинами, а диагонали горами, лист соберётся в треугольник. Это [[origami.waterbomb-base|бомбочка]]: у неё тоже четыре клапана, но треугольных, по два с каждой стороны.\n\nПереставленные горы и долины здесь только кажутся разницей. Переверните лист, и каждая гора станет долиной, а каждая долина горой: узор бомбочки с белой стороны совпадёт с узором предварительной формы с цветной. Бомбочка — та же предварительная форма, вывернутая наизнанку, с теми же следами и теми же горами и долинами. Квадрат и треугольник получаются потому, что по-разному сходится край листа: в предварительной форме четыре угла собираются в одну точку на открытом конце, а в бомбочке в одну точку посередине основания сходятся середины сторон, и углы расходятся к его концам. Это первая встреча с мыслью, к которой курс вернётся в модуле о плоской складываемости: один и тот же узор складок может дать разные формы, и решает, куда уйдут края и углы листа.',
      'To fold the [[origami.preliminary-base|preliminary base]], lay the square coloured side up and crease both diagonals as valleys. Turn the sheet white side up and crease both middle lines as valleys. If you now turn the sheet back, the diagonals are valleys and the middle lines mountains. Take the sheet by two opposite corners and bring them down: the middle lines fold inwards, and the sheet collapses into a square with half the side of the original, with four flaps, two in front and two behind.\n\nDo the opposite, the middle lines as valleys and the diagonals as mountains, and the sheet collapses into a triangle. This is the [[origami.waterbomb-base|waterbomb base]]: it also has four flaps, but triangular ones, two on each side.\n\nThe swapped mountains and valleys only look like a difference. Turn the sheet over, and every mountain becomes a valley and every valley a mountain: the pattern of the waterbomb base seen from the white side matches the pattern of the preliminary base seen from the coloured side. The waterbomb base is the same preliminary base turned inside out, with the same creases and the same mountains and valleys. A square and a triangle come out because the edge of the sheet comes together differently: in the preliminary base the four corners gather at one point at the open end, while in the waterbomb base the middles of the sides meet at one point in the middle of the base, and the corners spread to its ends. This is your first meeting with an idea the course returns to in the module on flat-foldability: one pattern of creases can give different shapes, and where the edges and corners of the sheet go decides which.',
    ),
    text(
      'try-intro',
      'Сложите предварительную форму на виртуальном листе. Засчитывается форма открытым концом в любую сторону.',
      'Fold the preliminary base on the virtual sheet. The base counts with its open end pointing any way.',
      'try',
    ),
    task('try-prelim', {
      start: 'square',
      goal: { model: 'origami.base.preliminary', step: -1 },
      prompt: bi('Сложите предварительную форму.', 'Fold the preliminary base.'),
      hints: [
        bi('Сначала разметьте лист: обе диагонали и обе средние линии. Если смотреть на цветную сторону, диагонали должны стать долинами, а средние линии горами.', 'First mark the sheet: both diagonals and both middle lines. Seen from the coloured side, the diagonals must be valleys and the middle lines mountains.'),
        bi('Выберите «Собрать по следам» и сведите вниз два противоположных угла листа.', 'Choose “Collapse along creases” and bring two opposite corners of the sheet down.'),
      ],
    }),
    text(
      'repeat',
      'Шаги многих моделей нужно сделать дважды: с левым клапаном и с правым, спереди и сзади. Чтобы не рисовать одно и то же два раза, схема ставит [[origami.repeat-symbol|знак повторения]]: короткие чёрточки поперёк стрелки, по одной на каждый повтор. Если стрелка со знаком повторения нарисована пунктиром, повторить шаг нужно сзади, перевернув модель. Плеер «Смотреть сборку» проигрывает повтор отдельным шагом, так что вы видите оба движения.',
      'Many models have steps you make twice: with the left flap and the right one, in front and behind. To avoid drawing the same thing twice, the diagram puts a [[origami.repeat-symbol|repeat symbol]]: short strokes across the arrow, one per repeat. If an arrow with the repeat symbol is dotted, the step is repeated behind, after turning the model over. The “Watch it fold” player plays a repeat as a step of its own, so you see both movements.',
    ),
    text(
      'waterbomb',
      'Из бомбочки складывают надувную бомбочку. Её история прослеживается до 1863 года, автор неизвестен, а название она получила оттого, что её можно наполнить водой. Нижние углы каждого клапана поднимают к вершине, боковые углы кладут к центру, а маленькие клапаны сверху заправляют в карманы, которые появились на предыдущем шаге. В последнем шаге нужно [[origami.inflate|надуть]] модель: на схеме это значок стрелки, которая входит в отверстие, с маленьким облачком воздуха. Подуйте в отверстие внизу, и плоская модель расправится в кубик.',
      'The waterbomb base gives the inflatable waterbomb. Its history goes back to 1863, its author is unknown, and it is named for the fact that it can be filled with water. The bottom corners of each flap are raised to the top point, the side corners are laid towards the centre, and the small flaps at the top are tucked into the pockets made in the previous step. The last step asks you to [[origami.inflate|inflate]] the model: diagrams draw this as an arrow entering a hole with a small puff of air. Blow into the hole at the bottom, and the flat model opens out into a cube.',
    ),
    ...player('waterbomb-player', 'origami.model.waterbomb'),
    text(
      'exit-intro',
      'У предварительной формы четыре широких клапана. Чтобы сделать из них длинные узкие концы журавля, нужны два новых приёма: клапан расплющивают и раскрывают лепестком. Они разобраны в следующем уроке.',
      'The preliminary base has four wide flaps. To turn them into the long narrow points of the crane you need two new moves: the flap is squashed and opened as a petal. They are taken apart in the next lesson.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.prelim-vs-waterbomb', 'origami.q.repeat'),
  ],
};
