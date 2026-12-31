// Lesson 3 of module 2 «Обратные складки» (plan §7, module 2, lesson 3):
// the inside and the outside reverse fold, the x-ray line; the swan's neck
// in the player with x-ray on, virtual inside reverse fold of the swan's
// head, the engine's rendering of the mistake «valley instead of reverse».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, learn, mcq, options, quiz, task, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const REVERSE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.inside-vs-outside',
    bi('Чем внутренняя обратная складка отличается от внешней?', 'How does an inside reverse fold differ from an outside one?'),
    options(
      [bi('При внутренней кончик клапана уходит внутрь, между слоями, а при внешней слои клапана выворачиваются наружу и охватывают его.', 'In an inside reverse fold the tip of the flap goes inside, between the layers; in an outside one the layers of the flap turn outwards and wrap round it.'), bi('Обе меняют направление клапана, но внутренняя прячет кончик между слоями, а внешняя надевает слои поверх, как капюшон.', 'Both change the direction of the flap, but the inside fold hides the tip between the layers, while the outside one pulls the layers over it like a hood.')],
      [bi('Внутреннюю складывают долиной, а внешнюю горой.', 'The inside one is a valley fold, the outside one a mountain fold.'), bi('Каждая обратная складка — пара линий, гора и долина, на разных слоях. Различаются они тем, куда уходит кончик клапана.', 'Every reverse fold is a pair of lines, a mountain and a valley, on different layers. They differ in where the tip of the flap goes.')],
      [bi('Внутреннюю делают на одном слое, внешнюю на всех.', 'The inside one is made on one layer, the outside one on all.'), bi('Обе делают на всех слоях клапана сразу: в этом их отличие от простой складки одного слоя.', 'Both are made on all layers of the flap at once: that is how they differ from a simple fold of one layer.')],
    ),
    ['origami.inside-reverse', 'origami.outside-reverse'],
  ),
  mcq(
    'origami.q.reverse-mistake',
    bi('Вы хотели сделать внутреннюю обратную складку шеи лебедя, а сложили её долиной через все слои. Как это заметить?', 'You meant to inside-reverse fold the swan’s neck, but folded it as a valley through all layers. How can you tell?'),
    options(
      [bi('Шея лежит сверху на теле, а не стоит между его слоями, и с обратной стороны её не видно.', 'The neck lies on top of the body instead of standing between its layers, and it cannot be seen from the other side.'), bi('При обратной складке клапан симметрично раздвигает слои и виден с обеих сторон модели. Долина кладёт его на одну сторону.', 'A reverse fold spreads the layers symmetrically and the flap shows on both sides of the model. A valley lays it on one side.')],
      [bi('Никак: результат одинаковый, потому что и долина, и обратная складка поднимают шею вверх на один и тот же угол.', 'There is no way: the result is the same, because both a valley and a reverse fold raise the neck up by exactly the same angle.'), bi('Контур похож, но модель несимметрична: шея прилегает к одной стороне тела, а с другой её нет.', 'The outline is similar, but the model is lopsided: the neck lies against one side of the body and is missing from the other.')],
      [bi('Бумага порвётся на сгибе шеи, потому что долина через все слои растягивает внешний слой сильнее обратной складки.', 'The paper will tear at the neck, because a valley through all the layers stretches the outer layer more than a reverse fold.'), bi('Складка долиной ничего не рвёт. Ошибка видна по тому, где оказалась шея.', 'A valley fold tears nothing. The mistake shows in where the neck ended up.')],
    ),
    ['origami.inside-reverse'],
  ),
];

export const reverseFolds: Lesson = {
  id: 'origami.reverse-folds',
  block: BLOCK,
  title: bi('Обратные складки', 'Reverse folds'),
  summary: bi(
    'Обратная складка меняет направление клапана, сложенного из двух половин, так что клапан остаётся симметричным: при внутренней его кончик уходит между слоями, при внешней слои выворачиваются наружу. Так в моделях делают шеи, головы, клювы, хвосты и лапы.',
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
      'Сложите лебедя из прошлого урока пополам вдоль, чтобы шея оказалась вверху, и попробуйте приподнять голову. Если согнуть шею долиной, голова ляжет на одну сторону тела, а с другой стороны лебедь останется без головы. Чтобы голова стояла посередине и была видна с обеих сторон, её нужно вывернуть между слоями. Такой приём называют обратной складкой, и он встречается почти в каждой модели животного: так делают шеи и головы, клювы, хвосты и лапы.\n\nВ этом уроке вы увидите, как клапан выворачивается между слоями, научитесь различать внутреннюю и внешнюю обратную складку и сделаете голову лебедя на виртуальном листе.',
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
      'При [[origami.outside-reverse|внешней обратной складке]] всё наоборот: половины клапана раскрывают и выворачивают наружу, так что они охватывают кончик, как капюшон охватывает голову. Внешнюю складку делают, когда кончик должен оказаться снаружи, например для головы птицы, у которой клюв выходит из шеи, или для хвоста, который должен держаться жёстко. На схеме её рисуют линией и стрелкой, которая огибает кончик снаружи.\n\nЧтобы видеть, что происходит внутри модели, схемы пользуются [[origami.xray|линией просвета]]: точками рисуют край или складку, скрытые за слоями бумаги. В плеере тот же приём включается кнопкой «Просвет»: бумага становится полупрозрачной, и видно, как кончик уходит между слоями.',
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
      'Кнопка «Просвет» или клавиша X делает бумагу полупрозрачной. «Дальше» и «Назад» проигрывают шаг, ползунок под сценой останавливает движение посередине. Перетаскивание сцены поворачивает модель.',
      'The “X-ray” button or the X key makes the paper translucent. “Next” and “Back” play the step, and the slider under the stage stops the motion halfway. Dragging the stage turns the model.',
    ),
    learn('look-swan', 'origami.model.swan', 5),
    text(
      'try-intro',
      'Теперь сделайте обратную складку сами. На виртуальном листе лебедь уже сложен до шага с головой. Опустите голову внутренней обратной складкой так, чтобы она смотрела вперёд и вниз. Если вместо обратной складки сделать долину, проверка покажет, чем ваш результат отличается от эталона: шея ляжет на одну сторону.',
      'Now make a reverse fold yourself. On the virtual sheet the swan is already folded up to the head step. Bring the head down with an inside reverse fold so that it points forward and down. If you make a valley instead of a reverse fold, the check shows how your result differs from the reference: the neck will lie on one side.',
      'try',
    ),
    task('try-swan-head', {
      start: { model: 'origami.model.swan', step: 6 },
      goal: { model: 'origami.model.swan', step: 7 },
      prompt: bi('Сделайте голову лебедя внутренней обратной складкой.', 'Make the swan’s head with an inside reverse fold.'),
      hints: [
        bi('Линия складки отсекает верхний кончик шеи. Сначала сложите кончик туда и обратно, чтобы был след.', 'The fold line cuts off the top tip of the neck. First fold the tip back and forth to make a crease.'),
        bi('Выберите «Внутренняя обратная», а не «Долина»: кончик должен уйти между двумя половинами шеи.', 'Choose “Inside reverse”, not “Valley”: the tip must go between the two halves of the neck.'),
      ],
    }),
    text(
      'exit-intro',
      'Обратные складки меняют направление клапана, но не создают новых. Чтобы получить клапаны, нужно сложить базу, и следующий урок даёт две самые важные из них: предварительную форму и бомбочку, которые складываются по одним и тем же следам.',
      'Reverse folds change the direction of a flap but create no new flaps. To get flaps you fold a base, and the next lesson gives the two most important ones: the preliminary base and the waterbomb base, which fold along the same creases.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.inside-vs-outside', 'origami.q.reverse-mistake'),
  ],
};
