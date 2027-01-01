// Lesson origami.action «Как бумага двигается» (plan §7, М7 п. 1): the hinge
// made of layers and the lever, on the flapping bird. Introduces the action
// model and the paper hinge; the bird itself is folded in the practice lesson.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, foldPredict, mcq, options, player, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';
import { after, no, pick, yes } from '../pick-kit';

export const ACTION_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m07-hinge-crease',
    bi('Почему складку, вокруг которой машет крыло, не проглаживают ногтем до конца?', 'Why is the fold the wing flaps about not pressed flat with a fingernail?'),
    options(
      [bi('Складка служит шарниром и должна раскрываться и закрываться много раз.', 'The fold works as a hinge and has to open and close many times.'), bi('Проглаженная до конца складка становится жёсткой и после нескольких взмахов надрывается на сгибе.', 'A fold pressed completely flat turns stiff and tears at the crease after a few flaps.')],
      [bi('Так модель получается аккуратнее и красивее на фотографии, где видны все складки.', 'That way the model looks neater and better in a photo where every fold shows.'), bi('Внешний вид здесь ни при чём: недожатая складка нужна для движения, а не для красоты.', 'Looks have nothing to do with it: the fold is left soft for the movement, not for beauty.')],
      [bi('Проглаженная складка не даст модели стоять.', 'A pressed fold will not let the model stand.'), bi('Машущая птица и не должна стоять: её держат в руке за шею.', 'The flapping bird is not meant to stand: you hold it by the neck.')],
    ),
    ['origami.mechanism-hinge'],
  ),
];

export const action: Lesson = {
  id: 'origami.action',
  block: 'origami',
  title: bi('Как бумага двигается: шарнир и рычаг', 'How paper moves: the hinge and the lever'),
  summary: bi(
    'Модель с действием двигается потому, что её слои соединены складками-шарнирами, а одна из частей работает рычагом. На машущей птице видно, как хвост поворачивает тело, а тело приводит в движение крылья.',
    'An action model moves because its layers are joined by hinge folds and one of its parts works as a lever. On the flapping bird you can see how the tail turns the body and the body sets the wings in motion.',
  ),
  introduces: ['origami.action-model', 'origami.mechanism-hinge'],
  uses: ['origami.bird-base', 'origami.inside-reverse', 'origami.flap', 'origami.layer'],
  tier: 'core',
  minutes: 25,
  sources: src7(['action-origami-wiki', 'origami-wiki'], ['action-origami-wiki', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'Ребёнок гостей скучает за столом, а у вас в кармане квадратик бумаги. За пять минут из него выходит птица, которая машет крыльями, когда её тянут за хвост, и ребёнок занят до конца вечера. Птица не держится ни на клее, ни на нитках: она двигается, потому что её слои соединены так, что одна часть тянет за собой другую.\n\nЭтот модуль о таких моделях. Сначала разберём, что заставляет бумагу двигаться, на машущей птице, потом сложим прыгающую лягушку, говорящую ворону, гадалку и хлопушку, запустим три самолёта и закончим бумажной фигурой из треугольников, которая выворачивается наизнанку и показывает спрятанные лица.',
      'A guest’s child is bored at the table, and you have a square of paper in your pocket. In five minutes it becomes a bird that flaps its wings when you pull its tail, and the child is busy for the rest of the evening. The bird is held together by neither glue nor thread: it moves because its layers are joined so that one part pulls another along.\n\nThis module is about such models. First we take apart what makes paper move, on the flapping bird; then we fold a jumping frog, a talking crow, a fortune teller and a banger, launch three planes, and finish with a paper figure of triangles that turns itself inside out and shows hidden faces.',
      'hook',
    ),
    text(
      'what-moves',
      'До сих пор каждая складка в курсе была окончательной: вы проглаживали её, и она оставалась на месте. В [[origami.action-model|модели с действием]] часть складок работает иначе. Две части модели соединены складкой, и одна из них может поворачиваться вокруг этой складки, как дверь вокруг петель. Такую складку мы будем называть [[origami.mechanism-hinge|бумажным шарниром]]. Шарнир сгибают чётко, чтобы он стоял на своём месте, но не проглаживают ногтем до конца: проглаженная складка становится жёсткой, а после нескольких десятков движений бумага на ней надрывается.\n\nОдного шарнира для движения мало. Нужна ещё часть, за которую удобно взяться и которая передаёт движение дальше, то есть рычаг. В машущей птице рычагом служит хвост. Вы держите птицу за основание шеи и тянете хвост вниз и назад; хвост поворачивает тело, а тело соединено с основаниями крыльев, поэтому крылья поднимаются и опускаются.',
      'Until now every fold in the course was final: you creased it, and it stayed where it was. In an [[origami.action-model|action model]] some folds work differently. Two parts of the model are joined by a fold, and one of them can turn about that fold like a door about its hinges. We will call such a fold a [[origami.mechanism-hinge|paper hinge]]. A hinge is folded cleanly so that it stays in its place, but it is not pressed flat with a fingernail: a fold pressed flat turns stiff, and after a few dozen movements the paper tears along it.\n\nOne hinge is not enough for movement. You also need a part that is easy to hold and that passes the movement on, that is, a lever. In the flapping bird the tail is the lever. You hold the bird at the base of the neck and pull the tail down and back; the tail turns the body, and the body is joined to the bases of the wings, so the wings rise and fall.',
    ),
    callout(
      'tradition',
      'note',
      'Машущую птицу считают первой традиционной моделью с действием: от неё ведут отсчёт все прыгающие, говорящие и машущие модели, которые придумали позже.',
      'The flapping bird is considered the original traditional action model: all the jumping, talking and flapping models invented later trace back to it.',
      bi('Откуда она', 'Where it comes from'),
    ),
    text(
      'look-intro',
      'Ниже машущая птица в плеере. Она складывается из базовой формы «птица», которую вы сложили во втором модуле, когда делали журавля: нижние клапаны поднимают внутренними обратными складками и превращают в шею и хвост, а верхние клапаны становятся крыльями. Посмотрите сборку до конца, а на последнем шаге поверните модель и найдите две складки, вокруг которых поворачиваются крылья. Это и есть шарниры, о которых шла речь выше.',
      'Below is the flapping bird in the player. It is folded from the bird base you made in module 2 for the crane: the lower flaps are lifted with inside reverse folds and become the neck and the tail, and the upper flaps become the wings. Watch the whole sequence, and at the last step turn the model and find the two folds the wings turn about. These are the hinges this lesson is about.',
      'look',
    ),
    player('bird', 'origami.model.flapping-bird', { mode: 'learn' }),
    foldPredict('predict-neck', {
      id: 'origami.m07.predict-neck',
      prompt: bi('Перед вами базовая форма «птица». Какой будет модель после следующего шага, когда нижний правый клапан поднимут внутренней обратной складкой?', 'Here is the bird base. What will the model look like after the next step, when the lower right flap is lifted with an inside reverse fold?'),
      model: 'origami.model.flapping-bird',
      step: 14,
      explain: bi('Внутренняя обратная складка выворачивает клапан между слоями тела, поэтому шея поднимается вверх, но остаётся зажатой между двумя половинами тела. Если бы клапан сложили долиной, он лёг бы поверх тела и шея не держалась бы.', 'An inside reverse fold turns the flap between the layers of the body, so the neck rises but stays held between the two halves of the body. Had the flap been valley-folded, it would lie on top of the body and the neck would not hold.'),
    }),
    text(
      'try-it',
      'Возьмите сложенную птицу двумя руками: одной держите основание шеи, где она выходит из тела, другой хвост. Потяните хвост вниз и назад и отпустите. Если крылья почти не двигаются, проверьте две вещи. Во-первых, крылья не должны быть плотно прижаты к телу: слегка изогните их наружу. Во-вторых, держать нужно основание шеи, а не её кончик: кончик шеи сам гнётся и забирает движение себе.',
      'Take the folded bird in both hands: hold the base of the neck, where it leaves the body, with one hand and the tail with the other. Pull the tail down and back and let go. If the wings hardly move, check two things. First, the wings must not be pressed tight against the body: curve them outwards a little. Second, hold the base of the neck, not its tip: the tip bends by itself and takes the movement for itself.',
      'practice',
    ),
    quiz('quiz-action', 'origami.q.m07-hinge-crease'),
    pick('exit-bird-base', {
      prompt: bi('Перед вами готовая машущая птица. Из какой базовой формы её складывают?', 'Here is the finished flapping bird. Which base is it folded from?'),
      figure: after('origami.model.flapping-bird', 'last'),
      options: [
        yes({ pic: after('origami.model.flapping-bird', 14) }, bi('Это базовая форма «птица»: у неё два длинных клапана сверху, которые становятся крыльями, и две узкие ножки снизу, из которых получаются шея и хвост.', 'This is the bird base: it has two long flaps on top that become the wings, and two narrow points at the bottom that become the neck and the tail.')),
        no({ pic: after('origami.model.fortune-teller', 4) }, bi('Это «блинчик»: четыре угла загнуты к центру, и длинных клапанов для крыльев и шеи у него нет. Из «блинчика» складывают гадалку.', 'This is the blintz base: four corners are folded to the centre, and it has no long flaps for wings and a neck. The fortune teller is folded from it.')),
        no({ pic: after('origami.model.talking-crow', 4) }, bi('Это «воздушный змей»: у него один острый угол и нет отдельных клапанов для крыльев. Из змея складывают говорящую ворону.', 'This is the kite base: it has one sharp corner and no separate flaps for the wings. The talking crow is folded from it.')),
      ],
    }),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Модель с действием двигается благодаря шарнирам и рычагу. Шарнир — складка, вокруг которой одна часть поворачивается относительно другой; его сгибают чётко, но не проглаживают до конца. Рычаг — часть, за которую берутся и которая передаёт движение дальше. В следующем уроке шарнир превратится в пружину, и лягушка будет прыгать сама.',
        'An action model moves thanks to hinges and a lever. A hinge is a fold about which one part turns relative to another; it is folded cleanly but not pressed flat. A lever is the part you hold that passes the movement on. In the next lesson the hinge becomes a spring, and the frog will jump by itself.',
      ),
    },
  ],
};
