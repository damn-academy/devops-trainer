// Lesson 1 of module 1 «Первая складка: долина и гора» (plan §7, module 1,
// lesson 1). The sheet and its two sides, the valley and the mountain fold,
// the crease as the trace a fold leaves; a free 3D sheet, a virtual diagonal
// fold (either diagonal counts), a prediction and the exit quiz.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, mcq, options, quiz, sheet, task, text } from './kit';
import { S1, src } from './sources';

export const FIRST_FOLD_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.valley-or-mountain',
    bi(
      'Квадрат лежит перед вами белой стороной вверх. Вы поднимаете нижний край, кладёте его на верхний и проглаживаете сгиб. Какую складку вы сделали?',
      'A square lies in front of you white side up. You lift the bottom edge, lay it on the top edge and crease the fold. Which fold have you made?',
    ),
    options(
      [bi('Складку долиной: бумага согнулась к вам, и сгиб оказался на дне впадины.', 'A valley fold: the paper bent towards you, and the fold lies at the bottom of a dip.'), bi('Край поднялся навстречу вам, поэтому развёрнутый лист образует впадину, а это долина.', 'The edge came up towards you, so the opened sheet forms a dip, which is a valley.')],
      [bi('Складку горой, потому что сгиб получился сверху, а горой называют любую складку, у которой сгиб смотрит на вас.', 'A mountain fold, because the fold ended up on top, and any fold whose crease points towards you is called a mountain.'), bi('Сгиб действительно оказался ближе к вам, но гора получается, когда бумага уходит от вас, назад, и развёрнутый лист образует хребет. Здесь край поднялся к вам.', 'The fold does end up nearer to you, but a mountain fold sends the paper away from you, behind, and the opened sheet forms a ridge. Here the edge came up towards you.')],
      [bi('Предварительную складку, потому что лист можно развернуть обратно и на нём останется только след, без складки.', 'A precrease, because the sheet can be unfolded again, and only a trace will remain on it, without a fold.'), bi('Предварительной называют складку, которую делают и сразу разворачивают, чтобы оставить след. Пока вы лист не развернули, это обычная складка долиной.', 'A precrease is a fold you make and unfold straight away to leave a trace. As long as you have not unfolded the sheet, this is an ordinary valley fold.')],
    ),
    ['origami.valley', 'origami.mountain'],
  ),
  mcq(
    'origami.q.mountain-from-behind',
    bi(
      'Вы сложили квадрат горой по диагонали, а потом перевернули его на другую сторону. Как теперь выглядит эта складка?',
      'You folded a square in half along a diagonal as a mountain fold, then turned it over. What does this fold look like now?',
    ),
    options(
      [bi('Как складка долиной: гора, если смотреть с обратной стороны, — это долина.', 'Like a valley fold: a mountain seen from the other side is a valley.'), bi('Хребет с лицевой стороны листа с обратной стороны выглядит как впадина. Поэтому одну и ту же складку называют горой или долиной в зависимости от того, с какой стороны на неё смотрят.', 'A ridge on one side of the sheet is a dip on the other. That is why one and the same fold is called a mountain or a valley depending on the side you look from.')],
      [bi('По-прежнему как гора, потому что тип складки не меняется.', 'Still like a mountain, because the type of a fold does not change.'), bi('Не меняется сгиб бумаги, но его название зависит от того, с какой стороны вы смотрите. После переворота хребет оказывается впадиной.', 'The bend in the paper does not change, but its name depends on the side you look from. After turning over, the ridge has become a dip.')],
      [bi('Складка исчезает: перевернув лист, вы её расправили.', 'The fold disappears: by turning the sheet over you have flattened it.'), bi('Переворот листа ничего не разворачивает: сложенная бумага остаётся сложенной, вы только смотрите на неё с другой стороны.', 'Turning the sheet over unfolds nothing: the folded paper stays folded, you only look at it from the other side.')],
    ),
    ['origami.mountain', 'origami.valley'],
  ),
  mcq(
    'origami.q.crease-trace',
    bi(
      'Вы сложили лист пополам, прогладили сгиб и развернули лист. Что осталось на бумаге?',
      'You folded a sheet in half, creased the fold and opened the sheet. What is left on the paper?',
    ),
    options(
      [bi('Линия складки: след, по которому бумага согнётся снова, если её сложить ещё раз.', 'A crease: a trace along which the paper will bend again if you fold it once more.'), bi('Волокна бумаги на сгибе примялись, и лист запомнил это место. По такой линии бумагу потом легко и точно сложить повторно.', 'The paper fibres along the fold were crushed, and the sheet remembers the place. Along such a line the paper is later easy to fold again, and accurately.')],
      [bi('Ничего: развёрнутый лист снова плоский и ровный, потому что бумага для оригами упругая и сама расправляется.', 'Nothing: the opened sheet is flat and smooth again, because origami paper is springy and straightens out by itself.'), bi('Развёрнутый лист снова плоский, но след сгиба на нём остался. Этот след и называется линией складки.', 'The opened sheet is flat again, but the trace of the fold remains on it. That trace is what we call a crease.')],
      [bi('Разрыв: волокна бумаги на сгибе перерезаны, и по этой линии лист со временем разделится на две половины.', 'A tear: the paper fibres along the fold are cut, and in time the sheet will split in two along this line.'), bi('Хорошо проглаженный сгиб не рвёт бумагу. Лист рвётся, только если его сгибать по одному месту много раз или если бумага слишком толстая и ломкая.', 'A well-creased fold does not tear the paper. A sheet tears only when it is bent at the same place many times or when the paper is too thick and brittle.')],
    ),
    ['origami.crease'],
  ),
];

export const firstFold: Lesson = {
  id: 'origami.first-fold',
  block: BLOCK,
  title: bi('Первая складка: долина и гора', 'The first fold: valley and mountain'),
  summary: bi(
    'Любая модель оригами состоит из двух движений: бумагу сгибают к себе, и получается складка долиной, или от себя, и получается складка горой. Каждая складка оставляет на листе след, по которому бумага согнётся снова.',
    'Every origami model is made of two movements: you bend the paper towards you, which makes a valley fold, or away from you, which makes a mountain fold. Every fold leaves a trace on the sheet along which the paper will bend again.',
  ),
  introduces: ['origami.sheet', 'origami.valley', 'origami.mountain', 'origami.crease'],
  uses: [],
  tier: 'core',
  minutes: 20,
  sources: src([S1.yrSystem, S1.historyOrigami], [S1.ruOrigami, S1.yrSystem]),
  sections: [
    text(
      'hook',
      'Перед вами квадратный листок и схема из интернета. На схеме пунктиры двух видов, стрелки с разными наконечниками и подпись «сложите горой». Чтобы сложить по такой схеме кораблик, журавля или звезду, нужно уметь всего две вещи: согнуть бумагу к себе и согнуть её от себя. Все модели этого курса, от стаканчика в первом модуле до моделей, которые вы спроектируете сами в конце, составлены из этих двух движений.\n\nВ этом уроке вы сложите лист двумя способами, увидите, чем они различаются, и узнаете, как их называют на схемах. К концу урока вы сложите квадрат пополам по диагонали на виртуальном листе и предскажете, как выглядит складка с обратной стороны.',
      'You have a square of paper and a diagram from the internet. The diagram has two kinds of dashed lines, arrows with different heads and a note saying “mountain fold”. To fold a boat, a crane or a star from such a diagram, you need to be able to do only two things: bend the paper towards you and bend it away from you. Every model in this course, from the cup of the first module to the models you will design yourself at the end, is made of these two movements.\n\nIn this lesson you will fold a sheet in both ways, see how they differ and learn what diagrams call them. By the end of the lesson you will fold a square in half along a diagonal on a virtual sheet and predict what the fold looks like from the other side.',
      'hook',
    ),
    text(
      'sheet',
      'Почти все модели складывают из [[origami.sheet|листа]] квадратной формы. Бумага для оригами обычно окрашена с одной стороны и белая с другой, и схемы этим пользуются: цвет на рисунке сразу показывает, какой стороной лист лежит к вам. Большинство схем начинаются с листа, повёрнутого белой стороной вверх, так что после первых складок наружу выходит цветная сторона. Если у вас нет бумаги для оригами, подойдёт любая тонкая бумага, например офисная, а как вырезать из прямоугольного листа квадрат без ножниц и линейки, вы узнаете через урок.\n\nСторону листа, которая смотрит на вас, называют лицевой, а ту, что лежит на столе, обратной. Края листа на схемах называют по положению: нижний, верхний, левый, правый, а углы — по двум краям, которые в них сходятся: левый нижний, правый верхний и так далее.',
      'Almost all models are folded from a square [[origami.sheet|sheet]]. Origami paper is usually coloured on one side and white on the other, and diagrams rely on this: the colour in a drawing shows at once which side of the sheet faces you. Most diagrams start with the sheet white side up, so that after the first folds the coloured side comes out. If you have no origami paper, any thin paper will do, office paper for example, and two lessons from now you will learn how to make a square from a rectangular sheet without scissors or a ruler.\n\nThe side of the sheet that faces you is called the front, and the side that lies on the table the back. Diagrams name the edges of the sheet by position: bottom, top, left, right; and the corners by the two edges that meet there: bottom left, top right and so on.',
    ),
    text(
      'two-folds',
      'Возьмите лист и поднимите его нижний край к себе, а потом положите на верхний край. Бумага согнулась в вашу сторону, и если теперь чуть развернуть лист, сгиб окажется на дне впадины, как долина между двумя склонами. Такую складку называют [[origami.valley|складкой долиной]].\n\nТеперь согните лист в другую сторону: нижний край уведите назад, за лист, и положите на верхний край сзади. Сгиб получился наверху, на хребте, и развёрнутый лист похож на гребень горы. Это [[origami.mountain|складка горой]]. На самом деле гора — та же долина, только сделанная с обратной стороны: переверните сложенный горой лист, и вы увидите долину. Поэтому многие складывают гору так, что переворачивают лист, делают долину и переворачивают его обратно.\n\nКогда вы проглаживаете сгиб ногтем и разворачиваете лист, на бумаге остаётся след. Его называют [[origami.crease|линией складки]]. Волокна бумаги вдоль неё примяты, и лист в этом месте сгибается снова легко и точно. Из таких следов на развёрнутом листе потом складывают модели, поэтому каждую складку стоит проглаживать до конца, от середины к краям.',
      'Take the sheet, lift its bottom edge towards you and lay it on the top edge. The paper has bent towards you, and if you now open the sheet a little, the fold lies at the bottom of a dip, like a valley between two slopes. This is called a [[origami.valley|valley fold]].\n\nNow bend the sheet the other way: take the bottom edge back, behind the sheet, and lay it on the top edge from behind. The fold is now on top, on a ridge, and the opened sheet looks like the crest of a mountain. This is a [[origami.mountain|mountain fold]]. A mountain is in fact the same valley made from the other side: turn a sheet folded as a mountain over and you will see a valley. That is why many people make a mountain fold by turning the sheet over, making a valley and turning it back.\n\nWhen you run a fingernail along the fold and open the sheet, a trace remains on the paper. It is called a [[origami.crease|crease]]. The paper fibres along it are crushed, and the sheet bends there again easily and accurately. Models are later folded from such traces on the opened sheet, so each fold is worth creasing all the way, from the middle out to the edges.',
    ),
    text(
      'sheet-intro',
      'Ниже лежит виртуальный квадрат, такой же, как у вас на столе. Он белый с одной стороны и красный с другой, и его можно сгибать в обе стороны. Сложите его сначала долиной, потом горой и посмотрите, чем отличаются следы на развёрнутом листе: движок рисует след долины одним цветом, а след горы другим, как это делают на чертежах складок.',
      'Below is a virtual square, the same as the one on your table. It is white on one side and red on the other, and it bends both ways. Fold it first as a valley, then as a mountain, and see how the traces differ on the opened sheet: the engine draws a valley trace in one colour and a mountain trace in another, as crease drawings do.',
      'look',
    ),
    howto(
      'sheet-howto',
      'Возьмите угол или край листа мышью или пальцем и тяните. Если тянуть к себе, лист сгибается долиной, если с нажатой кнопкой «Горой» — горой. Отпустите, когда край ляжет туда, куда вы хотите, и складка зафиксируется. Кнопка «Развернуть» раскладывает лист и показывает все следы, причём долины видны синими пунктирами, а горы красными. Кнопка «Сначала» возвращает чистый лист, а перетаскивание пустого места поворачивает лист, чтобы посмотреть на него сбоку или сзади.',
      'Take a corner or an edge of the sheet with the mouse or a finger and drag. Dragging towards you bends the sheet as a valley; with the “Mountain” button pressed, as a mountain. Let go when the edge lies where you want it, and the fold is fixed. The “Unfold” button opens the sheet and shows every trace: valleys as blue dashes, mountains as red. The “Start over” button gives a clean sheet back, and dragging an empty spot turns the sheet so you can look at it from the side or from behind.',
    ),
    sheet('sheet-play', { start: 'square', free: true, show: ['valley', 'mountain', 'crease'] }),
    text(
      'try-intro',
      'Теперь задание. Сложите квадрат пополам по диагонали складкой долиной: один угол должен лечь точно на противоположный. Подойдёт любая из двух диагоналей, потому что проверка смотрит не на ваши движения, а на то, какой стала бумага.',
      'Now a task. Fold the square in half along a diagonal with a valley fold: one corner must land exactly on the opposite one. Either of the two diagonals will do, because the check looks not at your movements but at the state of the paper.',
      'try',
    ),
    task('try-diagonal', {
      start: 'square',
      goal: { creases: ['valley:diag-a'] },
      accept: 'any-diagonal',
      prompt: bi('Сложите квадрат пополам по диагонали складкой долиной.', 'Fold the square in half along a diagonal with a valley fold.'),
      hints: [
        bi('Диагональ соединяет два противоположных угла. Возьмите любой угол и ведите его к противоположному.', 'A diagonal joins two opposite corners. Take any corner and bring it to the opposite one.'),
        bi('Тяните угол к себе, без кнопки «Горой»: так получится долина. Отпускайте, когда угол совпадёт с противоположным углом.', 'Drag the corner towards you without the “Mountain” button: that makes a valley. Let go when the corner meets the opposite corner.'),
      ],
    }),
    quiz('try-predict', 'origami.q.mountain-from-behind'),
    text(
      'exit-intro',
      'Вы умеете делать две складки, из которых состоит любая модель, и знаете, что гора и долина различаются только стороной, с которой на них смотрят. Следующий урок научит читать схему: как нарисованы эти складки, что означают стрелки и как схема показывает переворот листа.',
      'You can make the two folds every model is made of, and you know that a mountain and a valley differ only in the side you look at them from. The next lesson teaches you to read a diagram: how these folds are drawn, what the arrows mean and how a diagram shows that the sheet is turned over.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.valley-or-mountain', 'origami.q.crease-trace'),
  ],
};
