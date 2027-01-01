// Lesson 4 of module 2 «Предварительная форма и бомбочка» (plan §7, module
// 2, lesson 4): both bases collapse along the same four creases, and seen
// from one side of the sheet their mountains and valleys are swapped (the
// fold engine gives, from the white side, preliminary: diagonals M, midlines
// V; waterbomb: diagonals V, midlines M), so the waterbomb base is the
// preliminary base turned inside out. Around the centre the two folded
// patterns coincide after a 45° turn, and the edge of the sheet makes the
// shapes differ (the first meeting with module 12); the repeat symbol; the
// inflatable waterbomb and the inflate symbol.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, player, quiz, task, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const PRELIM_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.prelim-vs-waterbomb',
    bi('Квадрат размечен следами обеих диагоналей и обеих средних линий. Чем отличаются предварительная форма и бомбочка, если обе складываются по этим следам?', 'A square is marked with the creases of both diagonals and both middle lines. How do the preliminary base and the waterbomb base differ if both collapse along these creases?'),
    options(
      [bi('Если смотреть с одной стороны листа, горы и долины у них переставлены.', 'Seen from one side of the sheet, their mountains and valleys are swapped.'), bi('С цветной стороны у предварительной формы диагонали — долины, а средние линии — горы, у бомбочки наоборот, поэтому бомбочку называют предварительной формой, вывернутой наизнанку. От этого в предварительной форме в одной точке сходятся четыре угла листа, и выходит квадрат, а в бомбочке сходятся середины сторон, и выходит треугольник.', 'Seen from the coloured side, the preliminary base has valley diagonals and mountain middle lines, the waterbomb base the other way round, which is why the waterbomb base is called the preliminary base turned inside out. As a result, in the preliminary base the four corners of the sheet meet at one point, giving a square, while in the waterbomb base the middles of the sides meet, giving a triangle.')],
      [bi('Бомбочку складывают из прямоугольника, а предварительную форму из квадрата.', 'The waterbomb base is folded from a rectangle, the preliminary base from a square.'), bi('Обе базы складывают из одного и того же размеченного квадрата.', 'Both bases are folded from the same marked square.')],
      [bi('У бомбочки больше складок, потому что к диагоналям и средним линиям добавляются ещё две.', 'The waterbomb base has more folds, because two more are added to the diagonals and middle lines.'), bi('Следов у обеих четыре, и это одни и те же следы. Различает базы то, какие из них сложены горами, а какие долинами.', 'Both have four creases, and they are the same creases. What tells the bases apart is which of them are folded as mountains and which as valleys.')],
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
  minutes: 30,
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
      'Чтобы сложить [[origami.preliminary-base|предварительную форму]], положите квадрат цветной стороной вверх и сделайте долинами следы обеих диагоналей. Переверните лист белой стороной вверх и сделайте долинами следы обеих средних линий. Если теперь перевернуть лист обратно, диагонали будут долинами, а средние линии горами. Возьмите лист за два противоположных угла и сведите их вниз: средние линии сложатся внутрь, и лист соберётся в квадрат вдвое меньше исходного по стороне, с четырьмя клапанами, двумя спереди и двумя сзади.\n\nЕсли сделать наоборот, средние линии долинами, а диагонали горами, лист соберётся в треугольник. Это [[origami.waterbomb-base|бомбочка]]: у неё тоже четыре клапана, но треугольных, по два с каждой стороны.\n\nЗначит, если смотреть на одну и ту же сторону листа, горы и долины у двух баз переставлены. Переверните лист, и каждая гора станет долиной, а каждая долина горой: узор бомбочки с белой стороны совпадёт с узором предварительной формы с цветной. Поэтому бомбочку и называют предварительной формой, вывернутой наизнанку.\n\nУ этих баз есть и второе сходство. В готовой базе одна из четырёх линий остаётся несложенной: в предварительной форме это одна из диагоналей, а в бомбочке одна из средних линий. Если повернуть развёрнутую бомбочку на 45°, её сложенные складки лягут на сложенные складки предварительной формы, и горы совпадут с горами, а долины с долинами. Вокруг центра узоры одинаковы, а квадрат и треугольник получаются потому, что по-разному сходится край листа: в предварительной форме четыре угла собираются в одну точку на открытом конце, а в бомбочке в одну точку посередине основания сходятся середины сторон, и углы расходятся к его концам. Это первая встреча с мыслью, к которой курс вернётся в модуле о плоской складываемости: один и тот же узор складок вокруг точки может дать разные формы, и решает, куда уйдут края и углы листа.',
      'To fold the [[origami.preliminary-base|preliminary base]], lay the square coloured side up and crease both diagonals as valleys. Turn the sheet white side up and crease both middle lines as valleys. If you now turn the sheet back, the diagonals are valleys and the middle lines mountains. Take the sheet by two opposite corners and bring them down: the middle lines fold inwards, and the sheet collapses into a square with half the side of the original, with four flaps, two in front and two behind.\n\nDo the opposite, the middle lines as valleys and the diagonals as mountains, and the sheet collapses into a triangle. This is the [[origami.waterbomb-base|waterbomb base]]: it also has four flaps, but triangular ones, two on each side.\n\nSo, seen from one and the same side of the sheet, the two bases have their mountains and valleys swapped. Turn the sheet over, and every mountain becomes a valley and every valley a mountain: the pattern of the waterbomb base seen from the white side matches the pattern of the preliminary base seen from the coloured side. That is why the waterbomb base is called the preliminary base turned inside out.\n\nThe two bases are alike in a second way as well. In the finished base one of the four lines stays unfolded: in the preliminary base it is one of the diagonals, in the waterbomb base one of the middle lines. Turn the unfolded waterbomb base by 45°, and its folded creases lie on the folded creases of the preliminary base, mountains on mountains and valleys on valleys. Around the centre the patterns are the same, and a square and a triangle come out because the edge of the sheet comes together differently: in the preliminary base the four corners gather at one point at the open end, while in the waterbomb base the middles of the sides meet at one point in the middle of the base, and the corners spread to its ends. This is your first meeting with an idea the course returns to in the module on flat-foldability: one pattern of creases around a point can give different shapes, and where the edges and corners of the sheet go decides which.',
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
      'by-hand',
      'Сборка разом по готовым следам получается не с первого раза: лист пружинит, и складки норовят лечь не туда. Поэтому у обеих баз есть второй способ, ручной, при котором лист ничего не собирает сам. Для предварительной формы квадрат складывают пополам по диагонали, получившийся треугольник ещё раз пополам, а потом поднимают верхний клапан, раскрывают его кармашек и прижимают так, чтобы клапан лёг квадратом. То же делают со вторым клапаном, перевернув модель. Бомбочку складывают так же, только лист сначала дважды складывают пополам по средним линиям, а клапаны прижимают не квадратами, а треугольниками. Такое движение называется расплющиванием, и подробно оно разобрано в следующем уроке.\n\nОба способа приводят к одной и той же базе. В плеерах ниже ручной способ показан шаг за шагом: сравните его со сборкой, которую вы только что сделали, и выберите тот, который удобнее вашим рукам.',
      'Collapsing the sheet along the creases all at once rarely works the first time: the paper springs back, and the folds tend to go the wrong way. That is why both bases have a second method, by hand, in which the sheet collapses nothing by itself. For the preliminary base the square is folded in half along the diagonal, the triangle is folded in half again, and then the top flap is lifted, its pocket opened and the flap pressed down so that it lies flat as a square. The same is done with the second flap after turning the model over. The waterbomb base is folded in the same way, except that the sheet is first folded in half twice along the middle lines, and the flaps are pressed down as triangles rather than squares. This movement is called the squash fold, and the next lesson takes it apart in detail.\n\nBoth methods lead to one and the same base. The players below show the hand method step by step: compare it with the collapse you have just made, and pick the one that suits your hands better.',
    ),
    ...player('prelim-hand-player', 'origami.base.preliminary', { alternative: 'origami.base.preliminary.by-hand' }),
    ...player('waterbomb-hand-player', 'origami.base.waterbomb', { alternative: 'origami.base.waterbomb.by-hand' }),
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
