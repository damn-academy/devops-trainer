// Lesson 3 of module 2 «Обратные складки» (plan §7, module 2, lesson 3):
// the inside and the outside reverse fold, the x-ray line; the swan's neck
// in the player with x-ray on, virtual inside reverse fold of the swan's
// head, the engine's rendering of the mistake «valley instead of reverse».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, learn, task, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const REVERSE_QUIZ: QuizItem[] = [];

export const reverseFolds: Lesson = {
  id: 'origami.reverse-folds',
  block: BLOCK,
  title: bi('Обратные складки', 'Reverse folds'),
  summary: bi(
    'Обратная складка меняет направление клапана, сложенного из двух половин, так что клапан остаётся симметричным: при внутренней его кончик уходит между слоями, при наружной слои выворачиваются наружу. Так в моделях делают шеи, головы, клювы, хвосты и лапы.',
    'A reverse fold changes the direction of a flap made of two halves so that the flap stays symmetrical: in an inside reverse fold its tip goes between the layers, in an outside one the layers turn outwards. Necks, heads, beaks, tails and legs are made this way.',
  ),
  introduces: ['origami.inside-reverse', 'origami.outside-reverse', 'origami.xray'],
  uses: ['origami.flap', 'origami.layer', 'origami.kite-base', 'origami.valley', 'origami.mountain', 'origami.precrease'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.yrSystem], [S1.ruOrigami, S1.yrSystem]),
  sections: [
    text(
      'hook',
      'Сложите лебедя из прошлого урока пополам вдоль, чтобы шея оказалась вверху, и попробуйте приподнять голову. Если согнуть шею долиной, голова ляжет на одну сторону тела, а с другой стороны лебедь останется без головы. Чтобы голова стояла посередине и была видна с обеих сторон, её нужно вывернуть между слоями. Такой приём называют обратной складкой, и он встречается почти в каждой модели животного: так делают шеи и головы, клювы, хвосты и лапы.\n\nВ этом уроке вы увидите, как клапан выворачивается между слоями, научитесь различать внутреннюю и наружную обратную складку и сделаете голову лебедя на виртуальном листе.',
      'Fold the swan from the last lesson in half lengthwise, neck up, and try to raise its head. If you bend the neck as a valley, the head lies on one side of the body, and on the other side the swan is left headless. For the head to stand in the middle and show from both sides, it has to be turned inside out between the layers. This move is called a reverse fold, and it appears in almost every animal model: necks and heads, beaks, tails and legs are made this way.\n\nIn this lesson you will see a flap turn inside out between the layers, learn to tell the inside reverse fold from the outside one and make the swan’s head on the virtual sheet.',
      'hook',
    ),
    text(
      'inside',
      'Обратную складку делают на клапане, который состоит из двух половин, сложенных пополам, как шея лебедя или нога птицы. При [[origami.inside-reverse|внутренней обратной складке]] кончик клапана вдавливают внутрь, между его половинами, и он выходит в обратную сторону. Каждая половина складывается по одной и той же линии, но так, что сгиб у одной долина, а у другой гора, если смотреть с одной стороны модели. Корешок клапана, по которому сложены половины, при этом переламывается и меняет направление.\n\nНа схеме внутреннюю обратную складку рисуют одной линией складки на видимой половине и стрелкой, которая толкает кончик внутрь. Чтобы сделать её точно, сначала сложите клапан по этой линии туда и обратно долиной через все слои, чтобы остался след. Потом чуть раскройте половины, вдавите кончик между ними по следу и снова сожмите половины.',
      'A reverse fold is made on a flap consisting of two halves folded together, like the swan’s neck or a bird’s leg. In an [[origami.inside-reverse|inside reverse fold]] the tip of the flap is pushed inside, between its halves, and comes out pointing the other way. Each half folds along the same line, but so that one fold is a valley and the other a mountain as seen from one side of the model. The spine of the flap, along which the halves are folded, breaks and changes direction.\n\nDiagrams draw an inside reverse fold as one fold line on the visible half and an arrow that pushes the tip inside. To make it accurately, first fold the flap along that line back and forth as a valley through all layers, leaving a crease. Then open the halves slightly, push the tip between them along the crease, and close the halves again.',
    ),
    text(
      'outside',
      'При [[origami.outside-reverse|наружной обратной складке]] всё наоборот: половины клапана раскрывают и выворачивают наружу, так что они охватывают кончик, как капюшон охватывает голову. Наружную обратную складку делают, когда кончик должен оказаться снаружи, например для головы птицы, у которой клюв выходит из шеи, или для хвоста, который должен держаться жёстко. На схеме её рисуют линией и стрелкой, которая огибает кончик снаружи.\n\nЧтобы видеть, что происходит внутри модели, схемы пользуются [[origami.xray|линией просвета]]: точками рисуют край или складку, скрытые за слоями бумаги. В плеере тот же приём включается кнопкой «Просвет»: бумага становится полупрозрачной, и видно, как кончик уходит между слоями.',
      'In an [[origami.outside-reverse|outside reverse fold]] everything is the other way round: the halves of the flap are opened and turned outwards, so that they wrap round the tip the way a hood wraps round a head. An outside fold is used when the tip has to end up outside, for example for a bird’s head with the beak coming out of the neck, or for a tail that must hold stiffly. Diagrams draw it as a line and an arrow that goes round the tip from outside.\n\nTo show what happens inside the model, diagrams use the [[origami.xray|x-ray line]]: dots draw an edge or a fold hidden behind layers of paper. In the player the same idea is switched on with the “X-ray” button: the paper becomes translucent, and you can see the tip go between the layers.',
    ),
    text(
      'look-intro',
      'Ниже плеер лебедя открыт на шаге, где поднимают шею. Включите «Просвет» и проиграйте шаг: подсвеченная линия на обеих половинах шеи — одна и та же складка, но на ближней половине она долина, а на дальней гора, и кончик проходит между ними. Поверните модель, чтобы посмотреть на неё сверху, вдоль корешка: так лучше всего видно, что шея стоит посередине.',
      'The swan’s player below opens at the step where the neck is raised. Switch on “X-ray” and play the step: the highlighted line on both halves of the neck is one and the same fold, but on the near half it is a valley and on the far half a mountain, and the tip passes between them. Turn the model to look at it from above, along the spine: that shows best that the neck stands in the middle.',
      'look',
    ),
    howto(
      'look-howto',
      '«Дальше» складывает шаг, «Назад» его отменяет. Кнопка «Просвет» лежит в меню «Ещё» под сценой, а модель поворачивается, если потянуть её мышью или пальцем.',
      '“Next” folds the step and “Back” undoes it. The “X-ray” button is in the “More” menu under the stage, and the model turns when you drag it with the mouse or a finger.',
    ),
    learn('look-swan', 'origami.model.swan', 5),
    text(
      'try-intro',
      'Теперь сделайте обратную складку сами. На виртуальном листе лебедь уже сложен до шага с головой. Опустите голову внутренней обратной складкой так, чтобы она смотрела вперёд и вниз, а потом повторите то же на своём лебеде.',
      'Now make a reverse fold yourself. On the virtual sheet the swan is already folded up to the head step. Bring the head down with an inside reverse fold so that it points forward and down, then do the same on your own swan.',
      'try',
    ),
    task('try-swan-head', {
      start: { model: 'origami.model.swan', step: 6 },
      goal: { model: 'origami.model.swan', step: 7 },
      prompt: bi('Сделайте голову лебедя внутренней обратной складкой.', 'Make the swan’s head with an inside reverse fold.'),
      hints: [
        bi('Линия складки отсекает верхний кончик шеи. Сначала сложите кончик туда и обратно, чтобы был след.', 'The fold line cuts off the top tip of the neck. First fold the tip back and forth to make a crease.'),
        bi('Кончик должен уйти между двумя половинами шеи, а не лечь поверх одной из них.', 'The tip must go between the two halves of the neck, not lie on top of one of them.'),
      ],
    }),
    text(
      'exit-intro',
      'Обратные складки меняют направление клапана, но не создают новых. Чтобы получить клапаны, нужно сложить базу, и следующий урок даёт две самые важные из них: предварительную форму и бомбочку, которые складываются по одним и тем же следам.',
      'Reverse folds change the direction of a flap but create no new flaps. To get flaps you fold a base, and the next lesson gives the two most important ones: the preliminary base and the waterbomb base, which fold along the same creases.',
      'exit',
    ),
    pick('exit-pick-reverse-sign', {
      prompt: bi('На каком из этих шагов схемы лебедя нарисована внутренняя обратная складка?', 'Which of these steps of the swan’s diagram shows an inside reverse fold?'),
      options: [
        yes({ pic: dia('origami.model.swan', 6) }, bi('Здесь шею поднимают внутренней обратной складкой: линия сгиба проходит поперёк узкой части, а стрелка вталкивает её между половинами тела.', 'Here the neck is raised with an inside reverse fold: the fold line crosses the narrow part, and the arrow pushes it between the halves of the body.')),
        no({ pic: dia('origami.model.swan', 5) }, bi('Здесь модель складывают пополам горой: половина уходит назад, но ни один клапан не выворачивается между слоями.', 'Here the model is mountain-folded in half: one half goes behind, but no flap turns between the layers.')),
        no({ pic: dia('origami.model.swan', 4) }, bi('Здесь длинные края кладут на среднюю линию простыми складками долиной, по одному слою.', 'Here the long edges are laid on the middle line with plain valley folds, one layer each.')),
      ],
    }),
    pick('exit-pick-head', {
      prompt: bi('Это шаг с головой лебедя, который вы только что сложили. Какой станет модель после него?', 'This is the swan’s head step, which you have just folded. What will the model look like after it?'),
      figure: dia('origami.model.swan', 7),
      options: [
        yes({ pic: after('origami.model.swan', 7) }, bi('Кончик шеи вывернут вниз между её половинами, и голова смотрит вперёд и вниз.', 'The tip of the neck is turned down between its halves, and the head points forward and down.')),
        no({ pic: after('origami.model.swan', 6) }, bi('Это лебедь до шага: шея поднята, но её кончик ещё прямой.', 'This is the swan before the step: the neck is raised, but its tip is still straight.')),
        no({ pic: after('origami.model.swan', 5) }, bi('Здесь не поднята даже шея: модель только сложена пополам, это два шага назад.', 'Here even the neck is not raised: the model is only folded in half, two steps back.')),
      ],
    }),
  ],
};
