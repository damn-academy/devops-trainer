// Module 16, lesson 4 «Киригами». Cuts plus creases: the pop-up card (the box
// step: height plus depth equals the length of the cut), Chatani's origamic
// architecture, and the rotating-squares lattice that stretches in both
// directions. Living model: fold.design in mode kirigami, three scenes.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { design, mcq, note, options, quiz, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const KIRIGAMI_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m16-popup-step',
    bi(
      'Вы делаете открытку-раскладушку: от линии сгиба открытки идут два параллельных надреза длиной 6\u00a0см, а полоску между ними вы выдавили внутрь ступенькой. Открытка раскрыта под прямым углом, и ступенька поднялась на 4\u00a0см над нижней половиной. На сколько ступенька выступает вперёд от задней половины?',
      'You are making a pop-up card: two parallel cuts 6\u00a0cm long run from the card’s fold, and you pushed the strip between them inwards as a step. The card is open at a right angle, and the step stands 4\u00a0cm above the lower half. How far does the step stick out from the back half?',
    ),
    options(
      [bi('На 2\u00a0см: высота и глубина ступеньки вместе равны длине надреза.', 'By 2\u00a0cm: the step’s height and depth together equal the length of the cut.'), bi('Полоска длиной 6\u00a0см сгибается в две грани под прямым углом, вертикальную и горизонтальную, поэтому если вертикальная грань занимает 4\u00a0см, на горизонтальную остаётся 2\u00a0см.', 'The 6\u00a0cm strip bends into two faces at a right angle, a vertical one and a horizontal one, so if the vertical face takes 4\u00a0cm, 2\u00a0cm remain for the horizontal one.')],
      [bi('На 4\u00a0см, как и высота: ступенька всегда квадратная.', 'By 4\u00a0cm, like the height: the step is always square.'), bi('Ступенька квадратная только тогда, когда полоску согнули ровно посередине. Здесь высота 4\u00a0см, и на глубину остаётся меньше.', 'The step is square only when the strip is bent exactly in the middle. Here the height is 4\u00a0cm, and less remains for the depth.')],
      [bi('На 6\u00a0см: ступенька выступает на всю длину надреза.', 'By 6\u00a0cm: the step sticks out by the whole length of the cut.'), bi('Длина надреза делится между высотой и глубиной ступеньки, поэтому глубина не может равняться всей длине, если высота не нулевая.', 'The length of the cut is shared between the height and the depth of the step, so the depth cannot equal the whole length unless the height is zero.')],
    ),
    ['origami.kirigami'],
  ),
];

export const kirigamiLesson: Lesson = {
  id: 'origami.kirigami',
  block: 'origami',
  title: bi('Киригами', 'Kirigami'),
  summary: bi(
    'Киригами добавляет к складкам разрезы. Урок разбирает открытку-раскладушку, где ступенька из полоски между двумя надрезами поднимается при раскрытии, архитектурные открытки Масахиро Тятани и решётку из поворачивающихся квадратов, которая растягивается сразу в двух направлениях.',
    'Kirigami adds cuts to creases. The lesson takes apart the pop-up card, where a step made from the strip between two cuts rises as the card opens, Masahiro Chatani’s architectural cards and the lattice of rotating squares, which stretches in two directions at once.',
  ),
  introduces: ['origami.kirigami'],
  uses: ['origami.valley', 'origami.mountain', 'origami.rigid-origami', 'origami.square-twist', 'origami.fold-and-cut-theorem'],
  tier: 'core',
  minutes: 25,
  sources: src([S.kirigamiWiki, S.origamicArch, S.grimaEvans, S.shyu], [S.kirigamiRuWiki, S.origamicArch, S.grimaEvans, S.shyu]),
  sections: [
    text(
      'hook',
      'Вам нужна открытка ко дню рождения, у которой при раскрытии поднимается подарочная коробка или ступенчатый торт. Классическое оригами запрещает ножницы, и такую открытку из одного листа без клея не сделать. Стоит разрешить несколько надрезов, и задача решается за пять минут. Складывание с разрезами называют киригами, и оно годится не только для открыток: инженеры делают по тем же правилам материалы, которые растягиваются во много раз.',
      'You need a birthday card in which a gift box or a tiered cake rises as the card opens. Classical origami forbids scissors, and such a card cannot be made from one sheet without glue. Allow a few cuts, and the problem is solved in five minutes. Folding with cuts is called kirigami, and it is good for more than cards: engineers make materials that stretch many times over by the same rules.',
      'hook',
    ),
    text(
      'idea',
      'В [[origami.kirigami|киригами]] на листе делают и складки, и надрезы, но клей по-прежнему не нужен. Название составлено из японских слов «кири» (резать) и «ками» (бумага); в английский язык его ввела Флоренс Темко книгой 1962 года. В отличие от урока об одном разрезе, где разрез делают один раз в самом конце, здесь надрезы делают на развёрнутом листе, а складки потом превращают разрезанный лист в объёмную форму.\n\nСамый простой механизм — ступенька открытки-раскладушки. Сложите лист пополам, сделайте от линии сгиба два параллельных надреза и выдавите полоску между ними внутрь, перегнув её в обратную сторону. Когда открытка раскрыта под прямым углом, полоска превращается в коробочку из двух граней: вертикальной и горизонтальной. Полоска при этом не растягивается, поэтому высота ступеньки и её глубина вместе равны длине надреза: чем выше вы хотите ступеньку, тем меньше она выступает. Если ступеньку повторить на ступеньке, получится лестница или торт в несколько ярусов.',
      'In [[origami.kirigami|kirigami]] the sheet gets both creases and cuts, but glue is still not needed. The name is made from the Japanese words kiri (to cut) and kami (paper); Florence Temko brought it into English with a book of 1962. Unlike the lesson on the single cut, where one cut is made at the very end, here the cuts are made on the unfolded sheet, and the creases then turn the cut sheet into a three-dimensional shape.\n\nThe simplest mechanism is the step of a pop-up card. Fold a sheet in half, make two parallel cuts from the fold and push the strip between them inwards, bending it the other way. When the card is open at a right angle, the strip becomes a little box of two faces: a vertical one and a horizontal one. The strip does not stretch, so the height of the step and its depth together equal the length of the cut: the higher you want the step, the less it sticks out. Repeat the step on top of the step, and you get a staircase or a cake of several tiers.',
    ),
    text(
      'architecture',
      'Японский архитектор Масахиро Тятани, профессор Токийского технологического института, около 1980 года придумал так называемую оригамическую архитектуру: из одного листа плотной бумаги он вырезал и складывал здания и памятники, которые поднимаются, когда открытку раскрывают под прямым углом. Все его постройки собраны из тех же ступенек: каждая стена здания — вертикальная грань какой-то полоски, а каждая крыша или терраса — горизонтальная. Поэтому архитектурную открытку можно спроектировать на клетчатой бумаге, отмечая для каждой полоски, где её согнуть.',
      'The Japanese architect Masahiro Chatani, a professor at the Tokyo Institute of Technology, invented what is called origamic architecture around 1980: from one sheet of thick paper he cut and folded buildings and monuments that rise when the card is opened at a right angle. All his buildings are assembled from the same steps: every wall of a building is the vertical face of some strip, and every roof or terrace a horizontal one. So an architectural card can be designed on squared paper by marking for each strip where to bend it.',
    ),
    ...design(
      'try-popup',
      { mode: 'kirigami', scene: 'popup-box' },
      bi(
        'На модели открытка с одной ступенькой. Начните с закрытой открытки и раскройте её ползунком до прямого угла, следя за полоской между надрезами. Затем меняйте место сгиба полоски и смотрите, как высота ступеньки и её глубина перетекают друг в друга, а их сумма остаётся равной длине надреза. Потом переключитесь на сцену «Лестница» и посмотрите, как ступеньки опираются одна на другую.',
        'The model shows a card with one step. Start with the card closed and open it with the slider to a right angle, watching the strip between the cuts. Then change where the strip is bent and see how the step’s height and depth flow into each other while their sum stays equal to the length of the cut. Then switch to the “Staircase” scene and see how the steps rest on one another.',
      ),
      bi(
        'Ползунок «Раскрытие» открывает открытку от 0° до 180°. Ползунок «Место сгиба» передвигает складку на полоске, а «Длина разреза» меняет надрезы; размеры ступеньки выводятся под моделью. Список «Сцена» переключает одну ступеньку, лестницу и решётку из квадратов; перетаскивание вращает модель.',
        'The “Opening” slider opens the card from 0° to 180°. The “Bend position” slider moves the crease on the strip, and “Cut length” changes the cuts; the step’s dimensions are shown under the model. The “Scene” list switches between one step, the staircase and the lattice of squares; dragging rotates the model.',
      ),
    ),
    text(
      'lattice',
      'Инженеров в киригами привлекает другое: надрезы меняют то, как лист растягивается. Сделайте на листе ряды надрезов так, чтобы он распался на квадраты, соединённые только уголками. Если тянуть такой лист, квадраты начинают поворачиваться вокруг уголков, попеременно по часовой стрелке и против неё, и лист расширяется сразу в обе стороны. Вы уже видели похожее движение в [[origami.square-twist|квадратном повороте]], только там квадрат поворачивался, оставаясь соединённым складками, а здесь его держат лишь уголки. Джозеф Грима и Кен Эванс в 2000 году описали такую решётку из поворачивающихся квадратов как материал, который при растяжении становится шире, а не уже.\n\nТот же приём позволяет сделать растяжимым материал, который сам по себе почти не растягивается. В 2015 году Терри Шю с коллегами из Мичиганского университета нанесли ряды надрезов на проводящую плёнку из нанокомпозита, и плёнка, которая раньше рвалась, удлинившись на несколько процентов, стала растягиваться в несколько раз и при этом сохраняла проводимость.',
      'What draws engineers to kirigami is something else: cuts change how a sheet stretches. Make rows of cuts in a sheet so that it falls apart into squares joined only at their corners. If such a sheet is pulled, the squares start turning about their corners, alternately clockwise and anticlockwise, and the sheet widens in both directions at once. You have already seen a similar motion in the [[origami.square-twist|square twist]], only there the square turned while staying joined by creases, and here only its corners hold it. Joseph Grima and Ken Evans described such a lattice of rotating squares in 2000 as a material that gets wider, not narrower, when stretched.\n\nThe same technique makes stretchable a material that by itself hardly stretches at all. In 2015 Terry Shyu and colleagues at the University of Michigan put rows of cuts into a conductive nanocomposite film, and the film, which used to tear after lengthening by a few percent, began to stretch several times over while staying conductive.',
    ),
    ...design(
      'try-lattice',
      { mode: 'kirigami', scene: 'rotating-squares' },
      bi(
        'Теперь на модели лист, разрезанный на квадраты, которые держатся друг за друга уголками. Тяните лист за правый край ползунком и следите за соседними квадратами: они поворачиваются в разные стороны, а лист раздаётся и в длину, и в ширину.',
        'Now the model shows a sheet cut into squares that hold on to each other by their corners. Pull the sheet by its right edge with the slider and watch neighbouring squares: they turn in opposite directions, and the sheet spreads both in length and in width.',
      ),
      bi(
        'Ползунок «Растяжение» поворачивает квадраты от 0° до 45°: при 45° решётка раскрыта полностью. Счётчики под моделью показывают длину и ширину листа по сравнению с исходными; щелчок по квадрату открывает карточку о том, в какую сторону он поворачивается.',
        'The “Stretch” slider turns the squares from 0° to 45°: at 45° the lattice is fully open. The counters under the model show the sheet’s length and width compared with the original; a click on a square opens a card saying which way it turns.',
      ),
    ),
    quiz('quiz-1', 'origami.q.m16-popup-step'),
    note(
      'summary',
      'Киригами сочетает складки и надрезы без клея. В ступеньке открытки-раскладушки полоска между двумя надрезами сгибается в вертикальную и горизонтальную грани, и их длины вместе равны длине надреза; из таких ступенек Масахиро Тятани собирал свои архитектурные открытки. Решётка из квадратов, соединённых уголками, при растяжении расширяется в обе стороны, и этим пользуются инженеры, чтобы делать растяжимые материалы.',
      'Kirigami combines creases and cuts without glue. In the step of a pop-up card the strip between two cuts bends into a vertical and a horizontal face, and their lengths together equal the length of the cut; Masahiro Chatani built his architectural cards from such steps. A lattice of squares joined at their corners widens in both directions when stretched, and engineers use this to make stretchable materials.',
    ),
  ],
};
