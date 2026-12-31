// Lesson 5 of module 2 «Раскрыть и расплющить» и лепесток (plan §7, module 2,
// lesson 5): the squash fold and the petal fold; the player in learn mode
// on the bird base, where the solver animates the layers spreading; a
// fold.predict on the petal fold.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, learn, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const SQUASH_PETAL_QUIZ: QuizItem[] = [];

export const squashPetal: Lesson = {
  id: 'origami.squash-petal',
  block: BLOCK,
  title: bi('«Раскрыть и расплющить» и лепесток', 'The squash fold and the petal fold'),
  summary: bi(
    'Приём «раскрыть и расплющить» раскрывает клапан и прижимает его плоско, так что слои расходятся поровну в обе стороны. Лепесток поднимает один слой вверх и сводит края к середине по трём заранее размеченным следам; он делает из широкого клапана длинный узкий.',
    'A squash fold opens a flap and presses it flat so that the layers spread equally to both sides. A petal fold lifts one layer up and brings its edges to the middle along three creases marked in advance; it turns a wide flap into a long narrow one.',
  ),
  introduces: ['origami.squash', 'origami.petal-fold'],
  uses: ['origami.flap', 'origami.layer', 'origami.precrease', 'origami.preliminary-base', 'origami.xray', 'origami.repeat-symbol'],
  tier: 'core',
  minutes: 35,
  sources: src([S1.yrSystem], [S1.ruOrigami, S1.yrSystem]),
  sections: [
    text(
      'hook',
      'На шестом шаге журавля бывает так, что всё до этого места получилось, а дальше схема показывает длинный острый ромб, и как его сделать из маленького квадрата, непонятно. Здесь работает лепесток, самый важный приём первой части курса, а рядом с ним приём «раскрыть и расплющить». Оба приёма двигают несколько слоёв сразу, и в обоих бумага на секунду раскрывается в объём, прежде чем снова лечь плоско. Поэтому по двумерной схеме их понять труднее всего, а в «Смотреть сборку» видно, куда уходит каждый слой.\n\nВ этом уроке вы посмотрите оба движения медленно, со всех сторон, а потом предскажете результат лепестка, не видя его.',
      'At step six of the crane it often happens that everything so far has worked, and then the diagram shows a long sharp diamond, and it is unclear how to make it from a small square. This is the petal fold at work, the most important move of the first part of the course, with the squash fold beside it. Both moves shift several layers at once, and in both the paper opens into three dimensions for a moment before lying flat again. That is why they are the hardest to understand from a flat diagram, while “Watch it fold” shows where each layer goes.\n\nIn this lesson you will watch both movements slowly, from every side, and then predict the result of a petal fold without seeing it.',
      'hook',
    ),
    text(
      'squash',
      'Приём «[[origami.squash|раскрыть и расплющить]]» делают с клапаном, который состоит из двух слоёв и может стоять вертикально, перпендикулярно модели. Поставьте клапан так, раскройте его слои, вставив палец между ними, и надавите на корешок сверху. Корешок пойдёт вниз и ляжет посередине клапана, а слои разойдутся влево и вправо поровну, так что клапан превратится в плоский квадрат или ромб, симметричный относительно корешка. На схеме этот приём рисуют стрелкой-толчком, полой и тупой, у открытого края клапана и линией сгиба, по которой клапан сначала поднимают.\n\nЧтобы клапан лёг ровно, следите за корешком: он должен лечь точно на линию, которая продолжает ось модели. Если корешок съехал в сторону, слои разойдутся неравно, и следующие шаги станут несимметричными.',
      'A [[origami.squash|squash fold]] is made on a flap of two layers that can stand upright, perpendicular to the model. Stand the flap up, open its layers by putting a finger between them, and press down on the spine from above. The spine goes down and lies in the middle of the flap, while the layers spread left and right equally, so that the flap becomes a flat square or diamond, symmetrical about the spine. Diagrams draw a squash fold as a hollow blunt push arrow at the open edge of the flap and the fold line along which the flap is first raised.\n\nFor a neat squash, watch the spine: it must land exactly on the line that continues the axis of the model. If the spine drifts aside, the layers spread unequally, and the following steps become lopsided.',
    ),
    text(
      'petal',
      '[[origami.petal-fold|Лепесток]] превращает широкий клапан из нескольких слоёв в длинный и узкий. Его готовят тремя намеченными сгибами. Сначала нижние стороны верхнего слоя кладут на среднюю линию, как у воздушного змея, и проглаживают. Потом верхний треугольник, который получился над этими сгибами, загибают вниз по линии, соединяющей их верхние концы, проглаживают и разворачивают всё обратно. На слое остаются три следа, и вместе они образуют треугольник.\n\nТеперь возьмите нижний угол верхнего слоя и поднимите его вверх, как страницу, по поперечному следу. Боковые края слоя сами пойдут к середине по боковым следам и лягут вдоль средней линии. Прижмите их, и получится длинный острый ромб. Лепесток похож на два одинаковых движения, сделанных одновременно справа и слева от средней линии: каждая половина слоя поворачивается вокруг своего бокового следа, а обе встречаются на средней линии. На схеме лепесток рисуют тремя линиями треугольника и стрелкой, которая ведёт нижний угол вверх.',
      'A [[origami.petal-fold|petal fold]] turns a wide flap of several layers into a long narrow one. It is prepared with three precreases. First the lower edges of the top layer are laid on the middle line, as in a kite, and creased. Then the top triangle that has formed above these folds is folded down along the line joining their upper ends, creased, and everything is unfolded again. Three creases remain on the layer, and together they form a triangle.\n\nNow take the bottom corner of the top layer and lift it up like a page along the cross crease. The side edges of the layer go to the middle by themselves along the side creases and lie along the middle line. Press them flat, and you have a long sharp diamond. A petal fold resembles two identical movements made at once to the right and left of the middle line: each half of the layer turns about its side crease, and the two meet on the middle line. Diagrams draw a petal fold as the three lines of the triangle and an arrow that lifts the bottom corner up.',
    ),
    text(
      'look-intro',
      'Плеер ниже показывает базовую форму «птица», которую складывают из предварительной базовой формы одним лепестком спереди и другим сзади. Проиграйте шаг с лепестком медленно, на скорости ×0,5: видно, как нижний угол поднимается, как боковые края идут к середине и в какой момент слой снова становится плоским. Включите «Просвет», чтобы видеть слои, которые остаются на месте, и поверните модель боком: сбоку видно, что лепесток на секунду становится объёмным.',
      'The player below shows the bird base, which is folded from the preliminary base with one petal fold in front and another behind. Play the petal step slowly, at ×0.5 speed: you can see the bottom corner rise, the side edges travel to the middle and the moment when the layer lies flat again. Switch on “X-ray” to see the layers that stay in place, and turn the model sideways: from the side you can see the petal become three-dimensional for a moment.',
      'look',
    ),
    howto(
      'look-howto',
      '«Дальше» складывает шаг, «Назад» его отменяет. Скорость ×0,5 и «Просвет» лежат в меню «Ещё» под сценой, а модель поворачивается, если потянуть её мышью или пальцем.',
      '“Next” folds the step and “Back” undoes it. The ×0.5 speed and “X-ray” are in the “More” menu under the stage, and the model turns when you drag it with the mouse or a finger.',
    ),
    learn('look-bird', 'origami.base.bird'),
    text(
      'predict-intro',
      'Теперь предскажите результат лепестка. Задание показывает предварительную базовую форму с тремя следами на верхнем слое и значок лепестка. Выберите, какой станет модель, а после ответа каждый вариант объяснит, чем он отличается от верного.',
      'Now predict the result of a petal fold. The task shows the preliminary base with three creases on the top layer and the petal symbol. Choose what the model will become, and after you answer each option explains how it differs from the right one.',
      'try',
    ),
    pick(
      'predict-petal',
      {
        prompt: bi('Какой станет модель после лепестка?', 'What will the model look like after the petal fold?'),
        figure: dia('origami.base.bird', 9),
        options: [
          yes({ pic: after('origami.base.bird', 9) }, bi('Нижний угол верхнего слоя поднялся и стал новой вершиной, бока легли к середине, и квадрат вытянулся в длинный узкий ромб.', 'The bottom corner of the top layer has gone up and become the new top point, the sides have met in the middle, and the square has stretched into a long narrow diamond.')),
          no({ pic: after('origami.base.bird', 8) }, bi('Это модель до лепестка: три сгиба намечены, но нижний угол ещё не поднят.', 'This is the model before the petal fold: the three creases are made, but the bottom corner has not been lifted yet.')),
          no({ pic: after('origami.base.frog', 7) }, bi('Это приём «раскрыть и расплющить»: клапан раскрыт и прижат к модели, но ничего не поднято вверх, поэтому модель не вытянулась.', 'This is a squash fold: the flap is opened and pressed flat, but nothing is lifted, so the model has not stretched.')),
        ],
      },
      'try',
    ),
    text(
      'exit-intro',
      'С лепестком у вас есть всё для журавля: предварительная базовая форма, лепесток спереди и сзади, а потом сужение нижних клапанов и две обратные складки. Следующий урок собирает эти приёмы в одну модель.',
      'With the petal fold you have everything you need for the crane: the preliminary base, a petal in front and behind, then narrowing the lower flaps and two reverse folds. The next lesson puts these moves together into one model.',
      'exit',
    ),
    pick('exit-pick-petal-next', {
      prompt: bi('На верхнем слое предварительной базовой формы уже намечены три сгиба. Какой шаг схемы делают следующим?', 'Three creases are already made on the top layer of the preliminary base. Which diagram step comes next?'),
      figure: after('origami.base.bird', 8),
      options: [
        yes({ pic: dia('origami.base.bird', 9) }, bi('Лепесток: нижний угол верхнего слоя поднимают по поперечному сгибу, и бока ложатся к середине по двум другим. Ради него и намечали три сгиба.', 'The petal fold: the bottom corner of the top layer goes up along the cross crease, and the sides lie down to the middle along the other two. The three creases were made for it.')),
        no({ pic: dia('origami.base.bird', 7) }, bi('Это шаг, который намечает сгибы «воздушного змея». Он уже сделан: сгибы видны на слое.', 'This is the step that makes the kite creases. It is already done: the creases show on the layer.')),
        no({ pic: dia('origami.base.frog', 7) }, bi('Здесь клапан раскрыли и расплющили, как в «лягушке». Для птицы клапаны не расплющивают, а сразу складывают лепестком.', 'This is the squash fold of the frog base. For the bird base the flaps are not squashed but petal-folded at once.')),
      ],
    }),
  ],
};
