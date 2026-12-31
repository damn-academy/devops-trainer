// Lesson 5 of module 2 «Расплющивание и лепесток» (plan §7, module 2,
// lesson 5): the squash fold and the petal fold; the player in learn mode
// on the bird base, where the solver animates the layers spreading; a
// fold.predict on the petal fold.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, learn, mcq, options, predict, quiz, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const SQUASH_PETAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.squash-what',
    bi('Клапан из двух слоёв стоит вертикально. Вы раскрываете его слои, вдавливаете корешок вниз и прижимаете клапан к модели симметрично. Как называется этот приём?', 'A flap of two layers stands upright. You open its layers, push its spine down and press the flap flat onto the model symmetrically. What is this move called?'),
    options(
      [bi('Расплющивание.', 'A squash fold.'), bi('Клапан раскрывают и сплющивают так, что его корешок ложится посередине, а слои расходятся в обе стороны поровну.', 'The flap is opened and flattened so that its spine lies in the middle and the layers spread equally to both sides.')],
      [bi('Лепесток.', 'A petal fold.'), bi('Лепесток поднимает один слой вверх и сводит края к середине. Здесь клапан сплющивают сверху вниз, ничего не поднимая.', 'A petal fold lifts one layer up and brings the edges to the middle. Here the flap is flattened from above, lifting nothing.')],
      [bi('Внутренняя обратная складка.', 'An inside reverse fold.'), bi('Обратная складка меняет направление клапана и прячет кончик между слоями. При расплющивании клапан раскрывается и ложится плоско.', 'A reverse fold changes the direction of a flap and hides the tip between the layers. In a squash fold the flap opens and lies flat.')],
    ),
    ['origami.squash'],
  ),
  mcq(
    'origami.q.petal-precreases',
    bi('Зачем перед лепестком делают три предварительные складки: две стороны к средней линии и одну поперёк сверху?', 'Why are three precreases made before a petal fold: two sides to the middle line and one across the top?'),
    options(
      [bi('Они размечают треугольник, по которому слой поднимется и сложится сам, когда его потянут вверх.', 'They mark the triangle along which the layer will rise and fold by itself when it is pulled up.'), bi('Поперечный след становится осью, вокруг которой поднимается слой, а два боковых — линиями, по которым края сойдутся к середине. Без следов лепесток приходится собирать на глаз, и он выходит кривым.', 'The cross crease becomes the axis round which the layer rises, and the two side creases the lines along which the edges meet in the middle. Without them the petal is assembled by eye and comes out crooked.')],
      [bi('Чтобы бумага стала мягче и не порвалась, когда лепесток будут поднимать и прижимать к модели.', 'To soften the paper so that it does not tear when the petal is lifted and pressed against the model.'), bi('Следы нужны как разметка, а не для мягкости бумаги.', 'The creases serve as marks, not to soften the paper.')],
      [bi('Эти складки остаются сложенными до конца модели и держат лепесток, чтобы он не раскрывался обратно при сгибании.', 'These folds stay folded until the end of the model and hold the petal so that it does not spring open while you fold.'), bi('Боковые складки разворачивают перед тем, как поднять слой, и лепесток держится на тех же следах, сложенных уже по-другому.', 'The side folds are unfolded before the layer is lifted, and the petal holds on the same creases folded in a new way.')],
    ),
    ['origami.petal-fold', 'origami.precrease'],
  ),
];

export const squashPetal: Lesson = {
  id: 'origami.squash-petal',
  block: BLOCK,
  title: bi('Расплющивание и лепесток', 'The squash fold and the petal fold'),
  summary: bi(
    'Расплющивание раскрывает клапан и прижимает его плоско, так что слои расходятся поровну в обе стороны. Лепесток поднимает один слой вверх и сводит края к середине по трём заранее размеченным следам; он делает из широкого клапана длинный узкий.',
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
      'На шестом шаге журавля бывает так, что всё до этого места получилось, а дальше схема показывает длинный острый ромб, и как его сделать из маленького квадрата, непонятно. Здесь работает лепесток, самый важный приём первой части курса, а рядом с ним расплющивание. Оба приёма двигают несколько слоёв сразу, и в обоих бумага на секунду раскрывается в объём, прежде чем снова лечь плоско. Поэтому по двумерной схеме их понять труднее всего, а в «Смотреть сборку» видно, куда уходит каждый слой.\n\nВ этом уроке вы посмотрите оба движения медленно, со всех сторон, а потом предскажете результат лепестка, не видя его.',
      'At step six of the crane it often happens that everything so far has worked, and then the diagram shows a long sharp diamond, and it is unclear how to make it from a small square. This is the petal fold at work, the most important move of the first part of the course, with the squash fold beside it. Both moves shift several layers at once, and in both the paper opens into three dimensions for a moment before lying flat again. That is why they are the hardest to understand from a flat diagram, while “Watch it fold” shows where each layer goes.\n\nIn this lesson you will watch both movements slowly, from every side, and then predict the result of a petal fold without seeing it.',
      'hook',
    ),
    text(
      'squash',
      '[[origami.squash|Расплющивание]] делают с клапаном, который состоит из двух слоёв и может стоять вертикально, перпендикулярно модели. Поставьте клапан так, раскройте его слои, вставив палец между ними, и надавите на корешок сверху. Корешок пойдёт вниз и ляжет посередине клапана, а слои разойдутся влево и вправо поровну, так что клапан превратится в плоский квадрат или ромб, симметричный относительно корешка. На схеме расплющивание рисуют стрелкой-толчком, полой и тупой, у открытого края клапана и линией складки, по которой клапан сначала поднимают.\n\nЧтобы расплющивание вышло ровным, следите за корешком: он должен лечь точно на линию, которая продолжает ось модели. Если корешок съехал в сторону, слои разойдутся неравно, и следующие шаги станут несимметричными.',
      'A [[origami.squash|squash fold]] is made on a flap of two layers that can stand upright, perpendicular to the model. Stand the flap up, open its layers by putting a finger between them, and press down on the spine from above. The spine goes down and lies in the middle of the flap, while the layers spread left and right equally, so that the flap becomes a flat square or diamond, symmetrical about the spine. Diagrams draw a squash fold as a hollow blunt push arrow at the open edge of the flap and the fold line along which the flap is first raised.\n\nFor a neat squash, watch the spine: it must land exactly on the line that continues the axis of the model. If the spine drifts aside, the layers spread unequally, and the following steps become lopsided.',
    ),
    text(
      'petal',
      '[[origami.petal-fold|Лепесток]] превращает широкий клапан из нескольких слоёв в длинный и узкий. Его готовят тремя предварительными складками. Сначала нижние стороны верхнего слоя кладут на среднюю линию, как у воздушного змея, и проглаживают. Потом верхний треугольник, который получился над этими складками, загибают вниз по линии, соединяющей их верхние концы, проглаживают и разворачивают всё обратно. На слое остаются три следа, и вместе они образуют треугольник.\n\nТеперь возьмите нижний угол верхнего слоя и поднимите его вверх, как страницу, по поперечному следу. Боковые края слоя сами пойдут к середине по боковым следам и лягут вдоль средней линии. Прижмите их, и получится длинный острый ромб. Лепесток похож на два одинаковых движения, сделанных одновременно справа и слева от средней линии: каждая половина слоя поворачивается вокруг своего бокового следа, а обе встречаются на средней линии. На схеме лепесток рисуют тремя линиями треугольника и стрелкой, которая ведёт нижний угол вверх.',
      'A [[origami.petal-fold|petal fold]] turns a wide flap of several layers into a long narrow one. It is prepared with three precreases. First the lower edges of the top layer are laid on the middle line, as in a kite, and creased. Then the top triangle that has formed above these folds is folded down along the line joining their upper ends, creased, and everything is unfolded again. Three creases remain on the layer, and together they form a triangle.\n\nNow take the bottom corner of the top layer and lift it up like a page along the cross crease. The side edges of the layer go to the middle by themselves along the side creases and lie along the middle line. Press them flat, and you have a long sharp diamond. A petal fold resembles two identical movements made at once to the right and left of the middle line: each half of the layer turns about its side crease, and the two meet on the middle line. Diagrams draw a petal fold as the three lines of the triangle and an arrow that lifts the bottom corner up.',
    ),
    text(
      'look-intro',
      'Плеер ниже показывает базовую форму «птица», которую складывают из предварительной формы одним лепестком спереди и другим сзади. Проиграйте шаг с лепестком медленно, на скорости ×0,5: видно, как нижний угол поднимается, как боковые края идут к середине и в какой момент слой снова становится плоским. Включите «Просвет», чтобы видеть слои, которые остаются на месте, и поверните модель боком: сбоку видно, что лепесток на секунду становится объёмным.',
      'The player below shows the bird base, which is folded from the preliminary base with one petal fold in front and another behind. Play the petal step slowly, at ×0.5 speed: you can see the bottom corner rise, the side edges travel to the middle and the moment when the layer lies flat again. Switch on “X-ray” to see the layers that stay in place, and turn the model sideways: from the side you can see the petal become three-dimensional for a moment.',
      'look',
    ),
    howto(
      'look-howto',
      'Кнопка скорости под сценой переключает ×0,5, ×1 и ×2, ползунок останавливает движение в любой точке шага. «Просвет» или клавиша X делает бумагу полупрозрачной. Перетаскивание сцены поворачивает модель, клавиша 0 возвращает исходный вид.',
      'The speed button under the stage switches between ×0.5, ×1 and ×2, and the slider stops the motion at any point of the step. “X-ray” or the X key makes the paper translucent. Dragging the stage turns the model, and the 0 key resets the view.',
    ),
    learn('look-bird', 'origami.base.bird'),
    text(
      'predict-intro',
      'Теперь предскажите результат лепестка. Задание показывает предварительную форму с тремя следами на верхнем слое и значок лепестка. Выберите, какой станет модель; неверные варианты показывают ошибки, которые на этом шаге делают чаще всего: подняли сразу все слои, подняли слой не по поперечному следу или забыли боковые складки.',
      'Now predict the result of a petal fold. The task shows the preliminary base with three creases on the top layer and the petal symbol. Choose what the model will become; the wrong options show the mistakes most often made at this step: lifting all the layers at once, lifting the layer along the wrong crease, or forgetting the side folds.',
      'try',
    ),
    predict('predict-petal', 'origami.base.bird', 3, bi('Какой станет модель после лепестка?', 'What will the model look like after the petal fold?')),
    text(
      'exit-intro',
      'С лепестком у вас есть всё для журавля: предварительная форма, лепесток спереди и сзади, а потом сужение нижних клапанов и две обратные складки. Следующий урок собирает эти приёмы в одну модель.',
      'With the petal fold you have everything you need for the crane: the preliminary base, a petal in front and behind, then narrowing the lower flaps and two reverse folds. The next lesson puts these moves together into one model.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.squash-what', 'origami.q.petal-precreases'),
  ],
};
