// Lesson 4 of module 2 «Предварительная базовая форма и бомбочка» (plan §7, module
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
import { BLOCK, player, task, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const PRELIM_QUIZ: QuizItem[] = [];

export const preliminaryWaterbomb: Lesson = {
  id: 'origami.preliminary-waterbomb',
  block: BLOCK,
  title: bi('Предварительная базовая форма и бомбочка', 'The preliminary base and the waterbomb base'),
  summary: bi(
    'Предварительная базовая форма и бомбочка складываются по одним и тем же четырём следам, и бомбочка — это предварительная базовая форма, вывернутая наизнанку. Из бомбочки складывают надувную бомбочку, из предварительной базовой формы — журавля, лягушку и лилию.',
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
      'Возьмите квадрат, разметьте его следами двух диагоналей и двух средних линий, как в первом модуле, и сожмите лист с боков. В зависимости от того, какие следы вы согнёте горой, а какие долиной, лист сам соберётся в одну из двух форм: в маленький квадрат или в треугольник. Это предварительная базовая форма и бомбочка, две самые нужные базы оригами, и узор следов у них один и тот же.\n\nВ этом уроке вы сложите обе базы и увидите, что это одна и та же база, вывернутая наизнанку. Из бомбочки в конце урока получится надувная бомбочка, первая объёмная модель курса.',
      'Take a square, mark it with the creases of two diagonals and two middle lines as in the first module, and squeeze the sheet from the sides. Depending on which creases you bend as mountains and which as valleys, the sheet collapses by itself into one of two shapes: a small square or a triangle. These are the preliminary base and the waterbomb base, the two most needed bases in origami, and they share the same pattern of creases.\n\nIn this lesson you will fold both bases and see that they are one base turned inside out. At the end of the lesson the waterbomb base will turn into the inflatable waterbomb, the first three-dimensional model of the course.',
      'hook',
    ),
    text(
      'prelim',
      'Чтобы сложить [[origami.preliminary-base|предварительную базовую форму]], положите квадрат цветной стороной вверх и сделайте долинами следы обеих диагоналей. Переверните лист белой стороной вверх и сделайте долинами следы обеих средних линий. Если теперь перевернуть лист обратно, диагонали будут долинами, а средние линии горами. Возьмите лист за два противоположных угла и сведите их вниз: средние линии сложатся внутрь, и лист соберётся в квадрат вдвое меньше исходного по стороне, с четырьмя клапанами, двумя спереди и двумя сзади.\n\nЕсли сделать наоборот, средние линии долинами, а диагонали горами, лист соберётся в треугольник. Это [[origami.waterbomb-base|бомбочка]]: у неё тоже четыре клапана, но треугольных, по два с каждой стороны.\n\nЗначит, если смотреть на одну и ту же сторону листа, горы и долины у двух баз переставлены. Переверните лист, и каждая гора станет долиной, а каждая долина горой: узор бомбочки с белой стороны совпадёт с узором предварительной базовой формы с цветной. Поэтому бомбочку и называют предварительной базовой формой, вывернутой наизнанку.\n\nУ этих баз есть и второе сходство. В готовой базе одна из четырёх линий остаётся несложенной: в предварительной базовой форме это одна из диагоналей, а в бомбочке одна из средних линий. Если повернуть развёрнутую бомбочку на 45°, её сложенные сгибы лягут на сложенные сгибы предварительной базовой формы, и горы совпадут с горами, а долины с долинами. Вокруг центра узоры одинаковы, а квадрат и треугольник получаются потому, что по-разному сходится край листа: в предварительной базовой форме четыре угла собираются в одну точку на открытом конце, а в бомбочке в одну точку посередине основания сходятся середины сторон, и углы расходятся к его концам. Это первая встреча с мыслью, к которой курс вернётся в модуле о плоской складываемости: один и тот же узор сгибов вокруг точки может дать разные формы, и решает, куда уйдут края и углы листа.',
      'To fold the [[origami.preliminary-base|preliminary base]], lay the square coloured side up and crease both diagonals as valleys. Turn the sheet white side up and crease both middle lines as valleys. If you now turn the sheet back, the diagonals are valleys and the middle lines mountains. Take the sheet by two opposite corners and bring them down: the middle lines fold inwards, and the sheet collapses into a square with half the side of the original, with four flaps, two in front and two behind.\n\nDo the opposite, the middle lines as valleys and the diagonals as mountains, and the sheet collapses into a triangle. This is the [[origami.waterbomb-base|waterbomb base]]: it also has four flaps, but triangular ones, two on each side.\n\nSo, seen from one and the same side of the sheet, the two bases have their mountains and valleys swapped. Turn the sheet over, and every mountain becomes a valley and every valley a mountain: the pattern of the waterbomb base seen from the white side matches the pattern of the preliminary base seen from the coloured side. That is why the waterbomb base is called the preliminary base turned inside out.\n\nThe two bases are alike in a second way as well. In the finished base one of the four lines stays unfolded: in the preliminary base it is one of the diagonals, in the waterbomb base one of the middle lines. Turn the unfolded waterbomb base by 45°, and its folded creases lie on the folded creases of the preliminary base, mountains on mountains and valleys on valleys. Around the centre the patterns are the same, and a square and a triangle come out because the edge of the sheet comes together differently: in the preliminary base the four corners gather at one point at the open end, while in the waterbomb base the middles of the sides meet at one point in the middle of the base, and the corners spread to its ends. This is your first meeting with an idea the course returns to in the module on flat-foldability: one pattern of creases around a point can give different shapes, and where the edges and corners of the sheet go decides which.',
    ),
    text(
      'try-intro',
      'Сложите предварительную базовую форму на виртуальном листе. Разметку вы делаете сами, по одному сгибу, а сборку по готовым сгибам лист покажет кнопкой «Показать этот шаг»: посмотрите движение и повторите его на настоящем квадрате.',
      'Fold the preliminary base on the virtual sheet. You make the creases yourself, one fold at a time, and the sheet shows the collapse along them with the “Show this step” button: watch the movement and repeat it on a real square.',
      'try',
    ),
    task('try-prelim', {
      start: 'square',
      goal: { model: 'origami.base.preliminary', step: -1 },
      prompt: bi('Сложите предварительную базовую форму.', 'Fold the preliminary base.'),
      hints: [
        bi('Сначала разметьте лист: обе диагонали и обе средние линии. Если смотреть на цветную сторону, диагонали должны стать долинами, а средние линии горами.', 'First mark the sheet: both diagonals and both middle lines. Seen from the coloured side, the diagonals must be valleys and the middle lines mountains.'),
        bi('Когда разметка готова, сведите вниз два противоположных угла листа, и середины сторон сами уйдут внутрь.', 'When the creases are ready, bring two opposite corners of the sheet down, and the middles of the sides go inside by themselves.'),
      ],
    }),
    text(
      'by-hand',
      'Сборка разом по готовым следам получается не с первого раза: лист пружинит, и сгибы норовят лечь не туда. Поэтому у обеих баз есть второй способ, ручной, при котором лист ничего не собирает сам. Для предварительной базовой формы квадрат складывают пополам по диагонали, получившийся треугольник ещё раз пополам, а потом поднимают верхний клапан, раскрывают его кармашек и прижимают так, чтобы клапан лёг квадратом. То же делают со вторым клапаном, перевернув модель. Бомбочку складывают так же, только лист сначала дважды складывают пополам по средним линиям, а клапаны прижимают не квадратами, а треугольниками. Этот приём называется «раскрыть и расплющить», и подробно он разобран в следующем уроке.\n\nОба способа приводят к одной и той же базе. В плеерах ниже ручной способ показан шаг за шагом: сравните его со сборкой, которую вы только что сделали, и выберите тот, который удобнее вашим рукам.',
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
      'У предварительной базовой формы четыре широких клапана. Чтобы сделать из них длинные узкие концы журавля, нужны два новых приёма: клапан расплющивают и раскрывают лепестком. Они разобраны в следующем уроке.',
      'The preliminary base has four wide flaps. To turn them into the long narrow points of the crane you need two new moves: the flap is squashed and opened as a petal. They are taken apart in the next lesson.',
      'exit',
    ),
    pick('exit-pick-collapse', {
      prompt: bi('На схеме шаг сборки: лист лежит цветной стороной вверх, долины и горы показаны линиями, а стрелки показывают, куда идут стороны. Какая форма получится после этого шага?', 'The diagram shows a collapse step: the sheet lies coloured side up, the valleys and mountains are drawn as lines, and the arrows show where the sides go. Which base do you get after this step?'),
      figure: dia('origami.base.waterbomb', 4),
      options: [
        yes({ pic: after('origami.base.waterbomb', 'last') }, bi('Бомбочка: с цветной стороны средние линии прогнуты впадинами, а диагонали гребнями, поэтому середины сторон сходятся внутрь и лист ложится треугольником.', 'The waterbomb base: seen from the coloured side, the middle lines are troughs and the diagonals are ridges, so the middles of the sides meet inside and the sheet lies down as a triangle.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('Предварительная базовая форма складывается по тем же линиям, но наоборот: с цветной стороны впадинами должны быть диагонали, а гребнями средние линии.', 'The preliminary base folds along the same lines, but the other way round: seen from the coloured side, the diagonals must be troughs and the middle lines ridges.')),
        no({ pic: after('origami.base.fish', 'last') }, bi('Для «рыбы» нужны сгибы «воздушного змея» у диагонали, а на этом листе их нет.', 'The fish base needs the kite creases along a diagonal, and this sheet has none.')),
      ],
    }),
    pick('exit-pick-waterbomb', {
      prompt: bi('Это первый шаг надувной бомбочки после базы: нижние углы переднего слоя поднимают к вершине. Какой станет модель после него?', 'This is the first step of the inflatable waterbomb after the base: the bottom corners of the front layer go up to the top point. What will the model look like after it?'),
      figure: dia('origami.model.waterbomb', 6),
      options: [
        yes({ pic: after('origami.model.waterbomb', 6) }, bi('Оба нижних угла переднего слоя легли на вершину, и спереди получился ромб.', 'Both bottom corners of the front layer lie on the top point, and a diamond shows in front.')),
        no({ pic: after('origami.model.waterbomb', 5) }, bi('Это бомбочка до шага: углы ещё внизу, и модель остаётся треугольником.', 'This is the base before the step: the corners are still at the bottom, and the model is still a triangle.')),
        no({ pic: after('origami.model.waterbomb', 7) }, bi('Здесь сделан и следующий шаг: боковые углы ромба уже сложены к середине.', 'Here the next step is done too: the side corners of the diamond are already folded to the middle.')),
      ],
    }),
  ],
};
