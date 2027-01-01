// Lesson 7 of module 2 «Лягушка» (plan §7, module 2, lesson 7): the frog
// base (the preliminary base with all four flaps squashed and petal-folded),
// the traditional frog and the lily on real paper.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, learn, player, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const FROG_QUIZ: QuizItem[] = [];

export const frogBase: Lesson = {
  id: 'origami.frog-base',
  block: BLOCK,
  title: bi('Лягушка и лилия', 'The frog base, the frog and the lily'),
  summary: bi(
    'Базовая форма «лягушка» получается из предварительной базовой формы, когда каждый из четырёх клапанов расплющивают и делают лепестком. У неё четыре длинных узких клапана: из них складывают лапы традиционной лягушки и лепестки лилии.',
    'The frog base comes from the preliminary base when each of its four flaps is squashed and petal-folded. It has four long narrow flaps: they become the legs of the traditional frog and the petals of the lily.',
  ),
  introduces: ['origami.frog-base'],
  uses: ['origami.preliminary-base', 'origami.squash', 'origami.petal-fold', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.repeat-symbol', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.pphpLily, S1.giladTraditional, S1.yrSystem], [S1.pphpLily, S1.giladTraditional, S1.ruOrigami]),
  sections: [
    text(
      'hook',
      'Лилия из сложенной бумаги с четырьмя загнутыми наружу лепестками известна уже больше полутора веков: исследователи истории складывания находят её в японском собрании «Кан-но мадо», которое относят примерно к 1845 году. Её складывают из той же базовой формы, что и традиционную лягушку с четырьмя лапами. Эта база требует больше шагов, чем «птица», зато даёт вдвое больше длинных клапанов.\n\nВ этом уроке вы сложите базовую форму «лягушка», увидите, как из неё выходят лягушка и лилия, и получите всё, чтобы в практическом уроке сложить обе модели, а потом и ирис.',
      'A lily of folded paper with four petals curled outwards has been known for more than a century and a half: historians of paperfolding find it in the Japanese collection *Kan no Mado*, dated to about 1845. It is folded from the same base as the traditional frog with four legs. This base takes more steps than the bird base, but it gives twice as many long flaps.\n\nIn this lesson you will fold the frog base, see how the frog and the lily come out of it, and get everything you need to fold both models in the practice lesson, and the iris after them.',
      'hook',
    ),
    text(
      'frog-base',
      'Начните с предварительной базовой формы открытым концом к себе. Поднимите один из клапанов вертикально и расплющьте его, так чтобы корешок лёг на среднюю линию: клапан превратится в маленький ромб. Повторите со вторым клапаном спереди, потом переверните модель и сделайте то же с двумя клапанами сзади. Теперь у модели четыре ромба, и на каждом из них нужно сделать лепесток, как на «птице»: сложить нижние края к середине, опустить верхний треугольник, развернуть всё обратно и приподнять нижний угол. После четырёх лепестков получится [[origami.frog-base|базовая форма «лягушка»]]: узкая, вытянутая, с четырьмя длинными клапанами внизу и четырьмя короткими сверху.\n\nСхемы «лягушки» почти целиком состоят из знаков повторения, потому что каждое движение делают четыре раза. Поэтому достаточно разобрать движение на первом клапане, а с остальными тремя повторить его самому.',
      'Start with the preliminary base, open end towards you. Raise one of the flaps upright and squash it so that its spine lies on the middle line: the flap becomes a small diamond. Repeat with the second flap in front, then turn the model over and do the same with the two flaps behind. The model now has four diamonds, and on each of them you make a petal fold, as in the bird base: the lower edges to the middle, the top triangle down, unfold, lift the bottom corner. After four petal folds you have the [[origami.frog-base|frog base]]: narrow, elongated, with four long flaps below and four short ones above.\n\nDiagrams of the frog base consist almost entirely of repeat symbols, because each movement is made four times. So it is enough to work out the movement on the first flap and repeat it yourself on the other three.',
    ),
    text(
      'frog-base-look',
      'Ниже плеер показывает базовую форму «лягушка» по шагам. Кнопка «Дальше» складывает следующий шаг, а рядом со сценой нарисован этот шаг так, как его показывает схема. Складывайте вместе с плеером настоящий квадрат: на каждом шаге сверяйте свою модель с картинкой.',
      'The player below shows the frog base step by step. The “Next” button folds the next step, and the step is drawn beside the stage the way a diagram shows it. Fold a real square along with the player and compare your model with the picture at every step.',
      'practice',
    ),
    learn('frog-base-learn', 'origami.base.frog'),
    text(
      'frog',
      'Традиционная лягушка складывается из этой базы так. Нижнюю часть каждой грани сужают, кладя её края на среднюю линию, и между гранями перекладывают слои, как страницы книги. Четыре узких клапана внизу становятся лапами: передние выводят в стороны внутренними обратными складками, задние выводят в стороны и вниз, а потом внешними обратными складками сгибают передние лапы в коленях и делают на задних ступни. В конце верх модели загибают назад, и получается голова. Плеер ниже показывает все шаги лягушки, начиная с готовой базы.',
      'The traditional frog is folded from this base as follows. The lower part of each face is narrowed by laying its edges on the middle line, and between the faces the layers are turned like the pages of a book. The four narrow flaps at the bottom become the legs: the front ones are brought out to the sides with inside reverse folds, the back ones out to the sides and down, and then outside reverse folds bend the front legs at the knees and give the back legs their feet. Finally the top of the model is folded behind, and it becomes the head. The player below shows every step of the frog, starting from the finished base.',
      'practice',
    ),
    ...player('frog-player', 'origami.model.frog-traditional'),
    text(
      'lily',
      'Лилию складывают из той же базы иначе. Короткие клапаны сверху перекладывают так, чтобы наружу вышли гладкие грани, затем нижние края каждой грани кладут на середину, и база становится ещё уже. Четыре длинных лепестка в конце отгибают вниз и скручивают, наматывая на карандаш, и цветок раскрывается. Если не скручивать лепестки, а резко отогнуть их назад от трети длины, получится цветок, который в западных книгах обычно называют ирисом, и его вы тоже найдёте в практическом уроке.',
      'The lily is folded from the same base in another way. The short flaps at the top are swung so that smooth faces come to the front, then the lower edges of each face are laid on the middle, and the base becomes narrower still. At the end the four long petals are bent down and curled round a pencil, and the flower opens. If the petals are not curled but bent back sharply from a third of their length, you get the flower Western books usually call the iris, which you will also find in the practice lesson.',
      'practice',
    ),
    text(
      'exit-intro',
      'Теорию модуля вы прошли и теперь знаете шесть базовых форм, обратные складки, приём «раскрыть и расплющить» и лепесток. Дальше идут практические уроки, где вы сложите модели модуля на настоящей бумаге, от лебедя до лягушки и ириса, а после них итоговый урок с вопросами по всему модулю.',
      'You have covered the theory of the module: you know six bases, the reverse folds, the squash fold and the petal fold. The practice lessons come next, where you will fold the models of the module on real paper, from the swan to the frog and the iris, followed by the final lesson with questions on the whole module.',
      'exit',
    ),
    pick('exit-pick-squash', {
      prompt: bi('Это шаг из базовой формы «лягушка»: клапан поднимают, раскрывают и прижимают. Какой станет модель после него?', 'This is a step of the frog base: the flap is raised, opened and pressed down. What will the model look like after it?'),
      figure: dia('origami.base.frog', 7),
      options: [
        yes({ pic: after('origami.base.frog', 7) }, bi('Клапан расплющен: его корешок лёг на среднюю линию, и из клапана получился маленький ромб.', 'The flap is squashed: its spine lies on the middle line, and the flap has become a small diamond.')),
        no({ pic: after('origami.base.frog', 6) }, bi('Это модель до шага: клапан ещё не поднят и не раскрыт.', 'This is the model before the step: the flap has not been raised or opened yet.')),
        no({ pic: after('origami.base.bird', 9) }, bi('Это лепесток: нижний угол поднят вверх, и модель вытянулась в длинный ромб. Если клапан раскрыть и расплющить, он ляжет плоско, а угол не поднимется.', 'This is a petal fold: the bottom corner is lifted, and the model has stretched into a long diamond. A squash fold lays the flap flat without lifting a corner.')),
      ],
    }),
    pick('exit-pick-frog-next', {
      prompt: bi('Все четыре клапана предварительной базовой формы расплющены в ромбы. Какой шаг делают с каждым ромбом дальше?', 'All four flaps of the preliminary base are squashed into diamonds. Which step is made on each diamond next?'),
      figure: after('origami.base.frog', 16),
      options: [
        yes({ pic: dia('origami.base.frog', 17) }, bi('Нижние края гладкой грани кладут на среднюю линию и разворачивают: так намечают сгибы для лепестка, как в «птице».', 'The lower edges of the smooth face are laid on the middle line and unfolded: this marks the creases for a petal fold, as in the bird base.')),
        no({ pic: dia('origami.base.frog', 7) }, bi('Здесь клапаны раскрывают и расплющивают. Все четыре клапана уже расплющены, второй раз их не расплющивают.', 'This is the squash fold. All four flaps are already squashed, and they are not squashed a second time.')),
        no({ pic: dia('origami.base.frog', 18) }, bi('Лепесток без намеченных сгибов не ляжет ровно: бокам не по чему сложиться к середине. Сначала нужны сгибы.', 'A petal fold without creases does not lie flat: the sides have nothing to fold along to the middle. The creases come first.')),
      ],
    }),
  ],
};
