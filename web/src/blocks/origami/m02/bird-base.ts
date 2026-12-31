// Lesson 6 of module 2 «Птица и журавль» (plan §7, module 2, lesson 6): the
// bird base and the crane on real paper, the flapping bird as the other
// ending of the same base (more in module 7), the history of the crane
// and the thousand cranes (the card «Откуда она» is P13's; the facts here
// cite the Public Paperfolding History Project and the Met).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, photo, player, predict, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const BIRD_QUIZ: QuizItem[] = [];

export const birdBase: Lesson = {
  id: 'origami.bird-base',
  block: BLOCK,
  title: bi('Птица и журавль', 'The bird base and the crane'),
  summary: bi(
    'Базовая форма «птица» — это предварительная базовая форма с лепестком спереди и сзади. Из неё складывают журавля: нижние клапаны сужают, поднимают внутренними обратными складками в шею и хвост, делают голову и опускают крылья.',
    'The bird base is the preliminary base with a petal fold in front and behind. The crane is folded from it: the lower flaps are narrowed and raised with inside reverse folds into the neck and the tail, the head is made and the wings are lowered.',
  ),
  introduces: ['origami.bird-base'],
  uses: ['origami.preliminary-base', 'origami.petal-fold', 'origami.inside-reverse', 'origami.kite-base', 'origami.flap', 'origami.repeat-symbol', 'origami.inflate'],
  tier: 'core',
  minutes: 35,
  sources: src([S1.pphpCrane, S1.orizuru, S1.senbazuruMet, S1.senbazuruPphp, S1.kuwanaCity, S1.pphpFlappingBird], [S1.pphpCrane, S1.orizuru, S1.senbazuruMet, S1.kuwanaCity, S1.ruOrigami]),
  sections: [
    text(
      'hook',
      'У вас квадрат и десять минут до прихода гостей. Из квадрата выйдет журавль, если сделать двадцать с небольшим шагов по порядку, а если ошибиться на шестом, не выйдет ничего. Все приёмы для журавля вы уже знаете: предварительную базовую форму, лепесток, сужение клапана, как у змея, и внутреннюю обратную складку. В этом уроке они складываются в одну модель.\n\nЖуравль считается самой известной моделью оригами. По-японски его называют орицуру, от слов «сложенный» и «журавль». Самое раннее известное изображение бумажного журавля исследователи датируют 1591–1593 годами, а в 1797 году в Киото вышла книга «Хидэн сэмбадзуру ориката», «Тайна складывания тысячи журавлей», где из одного листа с надрезами складывают целые цепочки соединённых журавлей. Одну из самых простых, [«Имосеяму»](/ru/origami/model/imoseyama), два журавля с общим крылом, вы найдёте в каталоге.',
      'You have a square and ten minutes before the guests arrive. The square will become a crane if you make some twenty steps in order, and if you go wrong at the sixth, nothing will come of it. You already know every move the crane needs: the preliminary base, the petal fold, narrowing a flap as in the kite, and the inside reverse fold. In this lesson they come together into one model.\n\nThe crane is the best-known origami model. In Japanese it is called orizuru, from the words for “folded” and “crane”. Historians date the earliest known picture of a paper crane to 1591–1593, and in 1797 a book came out in Kyoto, *Hiden Senbazuru Orikata*, “The Secret of Folding a Thousand Cranes”, in which whole chains of connected cranes are folded from one sheet with slits. One of the simplest, [Imoseyama](/en/origami/model/imoseyama), two cranes sharing a wing, is in the catalogue.',
      'hook',
    ),
    text(
      'bird',
      'Чтобы сложить [[origami.bird-base|базовую форму «птица»]], сложите предварительную базовую форму открытым концом к себе. Сделайте на верхнем слое три следа лепестка: нижние края к средней линии, верхний треугольник вниз, всё развернуть. Поднимите нижний угол верхнего слоя вверх и прижмите края к середине. Переверните модель и повторите лепесток с другой стороны. Получится длинный ромб с двумя узкими клапанами внизу, которые расходятся, как ножницы, и двумя широкими клапанами спереди и сзади.\n\nДальше начинается журавль. Нижние клапаны слишком широкие для шеи и хвоста, поэтому их сужают: края каждого клапана кладут на среднюю линию, как у воздушного змея, спереди и сзади. Потом каждый узкий клапан поднимают внутренней обратной складкой между крыльями: один станет шеей, другой хвостом. На кончике шеи ещё одной обратной складкой делают голову, а широкие клапаны опускают вниз, и это крылья.',
      'To fold the [[origami.bird-base|bird base]], fold the preliminary base with its open end towards you. Make the three petal creases on the top layer: the lower edges to the middle line, the top triangle down, unfold everything. Lift the bottom corner of the top layer and press the edges to the middle. Turn the model over and repeat the petal on the other side. You get a long diamond with two narrow flaps below that open like scissors, and two wide flaps in front and behind.\n\nThe crane begins here. The lower flaps are too wide for a neck and a tail, so they are narrowed: the edges of each flap are laid on the middle line, as in the kite, in front and behind. Then each narrow flap is raised between the wings with an inside reverse fold: one becomes the neck, the other the tail. One more reverse fold at the tip of the neck makes the head, and the wide flaps are lowered: these are the wings.',
    ),
    text(
      'crane-intro',
      'Сложите журавля по плееру. Шаги базы «птица» в нём идут первыми, а сам журавль начинается после второго лепестка. Самые трудные шаги — второй лепесток, который делают на обратной стороне, и обратные складки шеи и хвоста; на каждом из них плеер спрашивает, похожа ли ваша модель на эталон, и показывает ошибки, которые на этом шаге делают чаще всего. Для первого журавля возьмите квадрат со стороной 15–20' + '\u00a0' + 'см и тонкую бумагу.',
      'Fold the crane with the player. The steps of the bird base come first, and the crane itself starts after the second petal fold. The hardest steps are the second petal, made on the back, and the reverse folds of the neck and tail; at each of them the player asks whether your model looks like the reference and shows the mistakes most often made at that step. For your first crane take a square with a side of 15–20' + '\u00a0' + 'cm and thin paper.',
      'practice',
    ),
    ...player('crane-player', 'origami.model.crane'),
    photo('crane-photo', 'origami.model.crane'),
    text(
      'flapping',
      'Если узкие нижние клапаны базы «птица» не сужать, а сразу вывернуть вверх внутренними обратными складками, а на одном из них сделать голову, получится машущая птица. Возьмите её за низ шеи и потяните за хвост, и крылья начнут махать. Эта модель тоже традиционная, она известна по изданиям 1880-х годов. Подробно модели с движением разбираются в модуле 7, а машущую птицу можно сложить уже сейчас: она есть в каталоге.',
      'If you do not narrow the lower flaps of the bird base but turn them straight up with inside reverse folds, and make the head on one of them, you get the flapping bird. Hold it below the neck and pull the tail, and the wings start flapping. This model is traditional too, known from publications of the 1880s. Module 7 covers models that move in detail, and the flapping bird can be folded right now: it is in the catalogue.',
    ),
    ...player('flapping-player', 'origami.model.flapping-bird'),
    text(
      'thousand',
      'В Японии журавль связан с удачей и долголетием, и тысяча журавлей, нанизанных на нити, стала знаком пожелания выздоровления и мира. Книга 1797 года об этом и рассказывает: её 49 моделей — способы сложить из одного листа с надрезами от двух до девяноста семи соединённых журавлей. В XVIII и XIX веках журавля, по свидетельствам того времени, ещё и надували, вдувая воздух в отверстие снизу тела, как вы надували бомбочку.',
      'In Japan the crane is associated with good luck and long life, and a thousand cranes strung on threads have become a sign of the wish for recovery and for peace. The book of 1797 is about this: its 49 models are ways to fold from two to ninety-seven connected cranes from one slit sheet. In the eighteenth and nineteenth centuries, by the evidence of the time, the crane was also inflated by blowing air into the hole under its body, just as you inflated the waterbomb.',
    ),
    text(
      'exit-intro',
      'Из предварительной базовой формы выходит ещё одна база, «лягушка»: в ней каждый из четырёх клапанов сначала расплющивают, а потом делают лепестком. Из неё складывают лягушку и лилию, и о них последний урок теории модуля.',
      'The preliminary base gives one more base, the frog base: in it each of the four flaps is first squashed and then petal-folded. It gives the frog and the lily, and they are the subject of the last theory lesson of the module.',
      'exit',
    ),
    pick('exit-pick-crane-next', {
      prompt: bi('База «птица» сложена. Какой шаг журавля идёт следующим?', 'The bird base is folded. Which step of the crane comes next?'),
      figure: after('origami.model.crane', 13),
      options: [
        yes({ pic: dia('origami.model.crane', 14) }, bi('Сначала сужают нижние клапаны: край верхнего слоя ложится на среднюю линию. Узкий клапан потом аккуратно выворачивается в шею.', 'First the lower flaps are narrowed: the edge of the top layer is laid on the middle line. A narrow flap then turns neatly into the neck.')),
        no({ pic: dia('origami.model.crane', 19) }, bi('Шею поднимают обратной складкой позже. Если вывернуть широкий клапан сразу, шея выйдет толстой и не встанет ровно между крыльями.', 'The neck is raised with a reverse fold later. If the wide flap is turned at once, the neck comes out thick and does not stand straight between the wings.')),
        no({ pic: dia('origami.model.crane', 22) }, bi('Крылья опускают в самом конце, когда шея, хвост и голова уже готовы.', 'The wings are lowered at the very end, when the neck, the tail and the head are done.')),
      ],
    }),
    predict('exit-predict-neck', 'origami.model.crane', 18, bi('Это шаг журавля, где поднимают шею. Какой станет модель после него?', 'This is the crane step that raises the neck. What will the model look like after it?')),
  ],
};
