// Module 3, lesson 2 «Модуль Сонобе». Core idea: the Sonobe unit is a
// parallelogram with two tabs at its ends and two pockets in its middle
// square; it is folded from a square in seven steps with folds the learner
// knows from modules 1–2 (the inside reverse fold of module 2 and a tuck).
// History: first published under Mitsunobu Sonobe's name in 1968, authorship
// debated (Wikipedia «Sonobe»).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, quiz, summary, text, widget } from './shared';

export const SONOBE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m03-sonobe-tuck',
    bi('На четвёртом шаге модуля Сонобе нижний конец полосы поднимают по диагонали. Куда девается получившийся угол?', 'At the fourth step of the Sonobe unit the lower end of the strip is lifted along a diagonal. Where does the resulting point go?'),
    options(
      [bi('Его заправляют под левый клапан полосы, и он остаётся между клапаном и нижним слоем.', 'It is tucked under the strip’s left flap and stays between the flap and the layer beneath.'), bi('Заправленный угол держит модуль сложенным и не даёт ему раскрыться при сборке, поэтому он должен уйти под клапан.', 'The tucked point keeps the unit folded and stops it from opening in assembly, so it must go under the flap.')],
      [bi('Угол остаётся сверху, поверх левого клапана.', 'The point stays on top of the left flap.'), bi('Так выглядит типичная ошибка этого шага. Угол поверх клапана ничем не закреплён, и модуль раскрывается, как только в него вставляют клапан соседа.', 'That is the typical mistake of this step. A point on top of the flap is held by nothing, and the unit opens as soon as a neighbour’s tab is pushed into it.')],
      [bi('Угол отгибают назад, на гладкую сторону модуля.', 'The point is folded back onto the smooth side of the unit.'), bi('Гладкая сторона модуля должна остаться ровной: на неё смотрят снаружи готовой модели. Угол прячут под клапан на лицевой стороне.', 'The smooth side of the unit must stay flat, because it faces outwards on the finished model. The point is hidden under the flap on the front.')],
    ),
    ['origami.sonobe-unit'],
  ),
  mcq(
    'origami.q.m03-sonobe-mirror',
    bi('Для куба нужно шесть модулей. Пять сложены по схеме, а шестой по ошибке зеркально: в нём вогнуты левый нижний и правый верхний углы. Что будет при сборке?', 'A cube needs six units. Five are folded by the diagram, and the sixth is folded as a mirror image by mistake: its lower left and upper right corners are pushed in. What happens in assembly?'),
    options(
      [bi('Клапаны зеркального модуля смотрят в другую сторону и не войдут в карманы соседей: этот модуль придётся сложить заново.', 'The mirrored unit’s tabs point the other way and will not go into its neighbours’ pockets: that unit has to be folded again.'), bi('Модули Сонобе сложены «правыми» или «левыми», и в одной сборке все должны быть одинаковыми. У зеркального модуля клапаны и карманы повёрнуты наоборот.', 'Sonobe units come out “right-handed” or “left-handed”, and all units of one assembly must be the same. A mirrored unit has its tabs and pockets turned the other way.')],
      [bi('Ничего: модуль можно перевернуть, и он станет таким же, как остальные.', 'Nothing: the unit can be turned over, and it becomes like the others.'), bi('Перевёрнутый зеркальный модуль показывает наружу сторону с клапанами и щелями, а его клапаны всё равно смотрят не туда. Зеркальное отражение переворотом не исправить.', 'A mirrored unit turned over shows its side with flaps and slits outwards, and its tabs still point the wrong way. A mirror image cannot be fixed by turning it over.')],
      [bi('Куб соберётся, но одна грань будет другого цвета.', 'The cube goes together, but one face is a different colour.'), bi('Цвет грани зависит от бумаги, а не от того, в какую сторону сложен модуль. Зеркальный модуль не встанет на своё место, какой стороной его ни поворачивай.', 'The colour of a face depends on the paper, not on which way the unit is folded. A mirrored unit simply does not fit.')],
    ),
    ['origami.sonobe-unit'],
  ),
];

export const sonobe: Lesson = {
  id: 'origami.sonobe',
  block: 'origami',
  title: bi('Модуль Сонобе', 'The Sonobe unit'),
  summary: bi(
    'Модуль Сонобе складывается из квадрата за семь шагов и становится параллелограммом с двумя клапанами по концам и двумя карманами в квадрате посередине. Из таких модулей собирают куб, звёзды и шары следующих уроков. Вы сложите модуль по схеме и по сборке в 3D, сверите его с эталоном и узнаете, откуда этот модуль взялся.',
    'The Sonobe unit is folded from a square in seven steps and becomes a parallelogram with two tabs at its ends and two pockets in the square in its middle. The cube, stars and balls of the next lessons are assembled from such units. You fold the unit from the diagram and the 3D fold, check it against the reference and learn where this unit came from.',
  ),
  introduces: ['origami.sonobe-unit'],
  uses: ['origami.unit', 'origami.tab-pocket', 'origami.valley', 'origami.precrease', 'origami.inside-reverse', 'origami.turn-over', 'origami.notation'],
  tier: 'core',
  minutes: 25,
  sources: src([M.sonobe, M.modular, M.yoshizawaRandlett], [M.sonobe, M.ruModular, M.yoshizawaRandlett]),
  sections: [
    text(
      'idea',
      'Если в модульном оригами и есть одна деталь, которую знают все, то это [[origami.sonobe-unit|модуль Сонобе]]. Он складывается за несколько минут, из него собирают и куб из шести штук, и шар из тридцати, а сложенные модули легко хранить стопкой и собирать в любой момент. Начните модуль сейчас, а к концу урока у вас будет первый готовый модуль из тех, что понадобятся для куба.',
      'If there is one piece in modular origami that everyone knows, it is the [[origami.sonobe-unit|Sonobe unit]]. It takes a few minutes to fold, it makes both a cube of six and a ball of thirty, and folded units are easy to keep in a stack and assemble whenever you like. Start a unit now, and by the end of the lesson you will have the first finished unit of the ones the cube needs.',
      'hook',
    ),
    text(
      'shape',
      'Готовый модуль Сонобе — параллелограмм с острыми углами по 45° и тупыми по 135°. Посередине у него квадрат, поставленный на угол, а по концам два треугольника. Треугольники служат клапанами, а в квадрате есть два кармана: их края — сгибы бумаги, которые встречаются посередине модуля. Одна сторона модуля гладкая, и в готовой модели она смотрит наружу, а на другой видны клапаны и щели.\n\nСкладывается модуль приёмами, которые вы уже знаете. Сначала квадрат складывают пополам и разворачивают, потом края складывают к средней линии, и получается полоса. Два угла полосы вгибают внутрь обратной складкой, как голову лебедя во втором модуле. Затем концы полосы поднимают по диагонали и заправляют под клапаны, и в конце размечают складками границу между квадратом и клапанами. Последние складки — предварительные: модуль разворачивают обратно, а сгибы пригодятся при сборке.',
      'A finished Sonobe unit is a parallelogram with sharp corners of 45° and blunt corners of 135°. In its middle there is a square standing on its corner, and at its ends there are two triangles. The triangles are the tabs, and the square holds two pockets whose edges are folds of the paper meeting in the middle of the unit. One side of the unit is smooth and faces outwards on the finished model; the other side shows the flaps and slits.\n\nThe unit is folded with moves you already know. First the square is folded in half and unfolded, then the edges are folded to the centre crease, which gives a strip. Two corners of the strip are pushed in with an inside reverse fold, like the swan’s head in module 2. Then the ends of the strip are lifted along a diagonal and tucked under the flaps, and finally creases mark the border between the square and the tabs. These last creases are precreases: the unit is unfolded again, and the creases are used in assembly.',
    ),
    ...widget(
      'unit',
      'fold.player',
      { model: 'origami.unit.sonobe', mode: 'learn' },
      bi('Ниже схема модуля Сонобе из семи шагов. Каждый шаг показан в нотации, которую вы читаете с первого модуля: пунктир — складка долиной, стрелка показывает, куда идёт бумага, кольца отмечают точки, которые нужно совместить. На четвёртом и пятом шагах есть новый для вас значок: стрелка уходит под край клапана, и это значит, что угол нужно заправить под клапан, а не положить сверху. Возьмите квадрат со стороной 7,5–15 см, цветной стороной вниз, и складывайте вместе со схемой.', 'Below is the seven-step diagram of the Sonobe unit. Each step is drawn in the notation you have read since module 1: a dashed line is a valley fold, an arrow shows where the paper goes, and rings mark the points to bring together. Steps 4 and 5 have a symbol that is new to you: the arrow goes under the edge of a flap, which means the point is tucked under the flap instead of being laid on top. Take a square with a side of 7.5–15 cm, coloured side down, and fold along with the diagram.'),
      bi('Кнопка «Смотреть сборку» открывает шаг в 3D: «Дальше» складывает бумагу по одной складке, «Назад» возвращает её. Модель вращается перетаскиванием, а переключатель «Просвет» делает бумагу полупрозрачной, и тогда виден заправленный угол под клапаном. После каждого шага сравните свою бумагу с эталоном и ответьте на вопрос «Ваша модель выглядит так?»; ответ «Нет, иначе» покажет типичные ошибки этого шага.', 'The “Watch the fold” button opens a step in 3D: “Next” folds the paper by one fold, and “Back” returns it. Drag to rotate the model, and the “X-ray” toggle makes the paper translucent so that you can see the point tucked under the flap. After each step compare your paper with the reference and answer the question “Does yours look like this?”; the answer “No, it’s different” shows the typical mistakes of that step.'),
      bi('Если ваш модуль совпал с эталоном, сложите ещё пять таких же: для куба в практике модуля их понадобится шесть. Складывайте все модули одинаково, не меняя местами левый и правый углы на третьем шаге, иначе модули выйдут зеркальными и не соберутся.', 'If your unit matches the reference, fold five more just like it: the cube in the module’s practice needs six. Fold every unit the same way, without swapping the left and right corners at step 3, or the units come out mirrored and will not go together.'),
    ),
    ...widget(
      'predict',
      'fold.predict',
      { model: 'origami.unit.sonobe', step: 4 },
      bi('Проверьте, читаете ли вы схему без анимации. Перед вами состояние модуля после третьего шага и значки четвёртого шага. Один из вариантов ниже показывает, что получится, если выполнить шаг правильно, а остальные показывают частые ошибки.', 'Check whether you read the diagram without the animation. Here is the unit after step 3 together with the symbols of step 4. One of the pictures below shows what comes out when the step is done right, and the others show common mistakes.'),
      bi('Рассмотрите значки шага и выберите картинку с результатом. Картинки можно вращать. После ответа откроется объяснение для каждого варианта.', 'Study the step’s symbols and choose the picture of the result. The pictures can be rotated. After you answer, an explanation opens for every option.'),
      bi('Значок «заправить под клапан» встретится вам ещё не раз: в коробках, конвертах и замках звёзд следующих модулей. Каждый раз он говорит одно и то же: угол уходит под слой бумаги, а не ложится сверху.', 'The “tuck under the flap” symbol will meet you again and again: in the boxes, envelopes and star locks of the modules ahead. Every time it says the same thing: the point goes under a layer of paper instead of lying on top.'),
    ),
    text(
      'history',
      'Модуль носит имя японского мастера Мицунобу Сонобэ. Самая ранняя известная публикация — схема куба, подписанная его именем, во втором номере журнала «Оригами» 1968 года, который выпускала группа «Сосаку оригами гуруппу 67». В 1970 году та же группа повторила схему в книге «Новое введение в оригами». Кто первым придумал модуль, до сих пор спорят: среди возможных авторов называют и Сонобэ, и его коллегу по группе Тосиэ Такахаму. Бесспорно другое: в середине 1970-х Стив Кримболл собрал из модулей шар из тридцати штук, и об этом шаре писал журнал The Origamian в 1976 году. Сообщество оригами свободно складывает и рисует его, поэтому курс отрисовывает модуль своим движком и называет его по имени Сонобэ.',
      'The unit bears the name of the Japanese folder Mitsunobu Sonobe. The earliest known publication is a diagram of a cube credited to him in issue 2 of the magazine Origami in 1968, published by the group Sōsaku Origami Gurūpu ’67. In 1970 the same group repeated the diagram in its book New Introduction to Origami. Who invented the unit first is still debated: the possible authors named are Sonobe himself and his fellow member of the group, Toshie Takahama. What is certain is that in the mid-1970s Steve Krimball assembled a ball of thirty units, which The Origamian reported in 1976. The origami community folds and diagrams it freely, so the course draws the unit with its own engine and names it after Sonobe.',
    ),
    ...widget(
      'photo',
      'fold.photo',
      { model: 'origami.unit.sonobe' },
      bi('Сверьте свой готовый модуль с эталоном камерой телефона. Платформа ничего не отправляет и не оценивает: камера нужна только вам, чтобы увидеть, совпадают ли углы и края.', 'Check your finished unit against the reference with your phone camera. The platform sends and grades nothing: the camera is there only for you, to see whether the corners and edges match.'),
      bi('Положите модуль гладкой стороной вниз на тёмный стол и наведите камеру. Поверх изображения появится контур эталона; перетащите его и поверните ручками, чтобы совместить с модулем. Если вы подключили свою нейросеть, кнопка «Попросить разбор у вашей нейросети» отправит ей снимок и эталон, и она опишет, где модуль расходится с эталоном.', 'Lay the unit smooth side down on a dark table and point the camera at it. The reference outline appears over the picture; drag and rotate it with its handles to line it up with the unit. If you have connected your own AI, the button “Ask your AI for a review” sends it the photo and the reference, and it describes where the unit differs from the reference.'),
      bi('Чаще всего модуль расходится с эталоном на острых углах: если края на втором шаге не дошли до средней линии или зашли за неё, острые углы выходят тупее 45°, и клапан хуже входит в карман. Такой модуль лучше сложить заново.', 'A unit most often differs from the reference at its sharp corners: if the edges at step 2 stopped short of the centre crease or went past it, the sharp corners come out blunter than 45°, and the tab goes into the pocket less well. Such a unit is better folded again.'),
    ),
    quiz('check', 'origami.q.m03-sonobe-tuck', 'origami.q.m03-sonobe-mirror'),
    summary(
      'Модуль Сонобе — параллелограмм с острыми углами по 45°, двумя клапанами-треугольниками по концам и двумя карманами в квадрате посередине. Его складывают из квадрата за семь шагов: средняя линия, края к ней, два угла обратной складкой внутрь, два конца под клапаны, переворот и предварительные складки. Все модули одной сборки складывают одинаково, иначе они выйдут зеркальными. В следующем уроке вы узнаете, сколько модулей нужно для куба, звезды и шара и куда ложится каждый из них.',
      'The Sonobe unit is a parallelogram with sharp corners of 45°, two triangular tabs at its ends and two pockets in the square in its middle. It is folded from a square in seven steps: the centre crease, the edges to it, two corners pushed in with an inside reverse fold, both ends tucked under the flaps, turning over and the precreases. All units of one assembly are folded the same way, or they come out mirrored. In the next lesson you learn how many units a cube, a star and a ball need and where each of them goes.',
    ),
  ],
};
