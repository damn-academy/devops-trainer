// Lesson «Открытое и закрытое утапливание» (plan §7, М5 п. 4). The open sink
// is folded virtually on the preliminary base; the closed sink is shown as a
// task for advanced levels, with the reason it cannot be folded rigidly.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { collapse, foldUnfold, rotate, sink, turnOver, valley } from '../../../engine/fold/ops';
import { O1, O2 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, mcq, options, quiz, src, text } from './shared';
import { no, ops, pick, yes } from '../pick-kit';

// The sink line crosses the preliminary base 40% of the way from the closed
// tip (the centre of the sheet) to its side corners (the midpoints of the sides).
/** The preliminary base as raw ops (the steps of origami.base.preliminary), for the pictures of the question. */
const PRELIM = [
  foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid-v' }),
  foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mid-h' }),
  turnOver(),
  foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' }),
  foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'diag-b' }),
  turnOver(),
  collapse({ creases: [{ line: L.crease('mid-v') }, { line: L.crease('mid-h') }, { line: L.crease('diag-a') }] }),
  rotate({ deg: 45 }),
];
const GOLD = { front: 'paper.gold', back: 'paper.white' };

const sinkLine = () => O1(P.on(L.through(P.center(), P.mid('bottom')), 0.4), P.on(L.through(P.center(), P.mid('top')), 0.4));

export const SINKS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-closed-why',
    bi(
      'Почему закрытое утапливание нельзя сложить, не изгибая бумагу, а открытое можно?',
      'Why can a closed sink not be folded without bending the paper, while an open sink can?',
    ),
    options(
      [bi('В открытом утапливании слои на время раскрываются и плоские грани поворачиваются по сгибам, а в закрытом бумага выворачивается в замкнутом кармане, и грани приходится на время изгибать.', 'In an open sink the layers open for a while and the flat faces turn about the creases, whereas in a closed sink the paper turns inside out within a closed pocket, and the faces have to bend for a while.'), bi('Поэтому движок показывает закрытое утапливание переходом кадров: жёсткой анимации, в которой грани остаются плоскими, для него не существует.', 'That is why the engine shows a closed sink as a crossfade of frames: no rigid animation with flat faces exists for it.')],
      [bi('Закрытое утапливание требует мокрой бумаги.', 'A closed sink needs wet paper.'), bi('Мокрая бумага облегчает его, но не обязательна: закрытое утапливание складывают и сухой бумагой, слегка изгибая грани.', 'Wet paper makes it easier but is not required: closed sinks are folded with dry paper too, bending the faces slightly.')],
      [bi('В закрытом утапливании больше сгибов.', 'A closed sink has more creases.'), bi('Сгибы у обоих видов одинаковые, разные только горы и долины внутри и то, раскрываются ли слои.', 'Both kinds have the same creases; only the mountains and valleys inside differ, and whether the layers open.')],
    ),
    ['origami.closed-sink'],
  ),
];

export const sinks: Lesson = {
  id: 'origami.sinks',
  block: 'origami',
  title: bi('Открытое и закрытое утапливание', 'Open and closed sinks'),
  summary: bi(
    'Утапливание прячет вершину формы внутрь по заранее сделанному сгибу: в открытом слои на время раскрываются и ложатся обратно плоско, а в закрытом бумага выворачивается в замкнутом кармане.',
    'A sink hides the tip of a form inside along a crease made in advance: in an open sink the layers open for a while and lie back flat, in a closed sink the paper turns inside out within a closed pocket.',
  ),
  introduces: ['origami.open-sink', 'origami.closed-sink'],
  uses: ['origami.preliminary-base', 'origami.layer', 'origami.xray', 'origami.precrease', 'origami.mountain', 'origami.valley'],
  tier: 'core',
  minutes: 40,
  sources: src(['lang-ods-2011', 'yoshizawa-randlett', 'demaine-orourke-2007'], ['lang-ods-2011', 'yoshizawa-randlett', 'demaine-orourke-2007']),
  sections: [
    text(
      'hook',
      'В схеме сложной модели стоит значок с полой стрелкой и подписью «утопить», и многие на этом месте откладывают бумагу. Приём выглядит страшно, потому что вершину формы нужно вдавить внутрь неё самой. На деле в нём нет ничего, кроме сгиба, сделанного заранее, и терпения: после двух-трёх попыток руки запоминают движение. Утапливание нужно, когда острая вершина мешает, например когда из верхушки базовой формы надо сделать тупой край или спрятать лишние слои внутрь модели.',
      'A diagram of a complex model shows a symbol with a hollow arrow labelled “sink”, and many people put the paper down at that point. The move looks frightening because the tip of the form has to be pushed inside the form itself. In fact there is nothing to it but a crease made in advance and some patience: after two or three tries the hands remember the motion. A sink is needed when a sharp tip is in the way, for example when the top of a base must become a blunt edge or extra layers must be hidden inside the model.',
      'hook',
    ),
    text(
      'open',
      'Возьмите [[origami.preliminary-base|предварительную базовую форму]] закрытой вершиной вверх. Загните верхушку долиной вниз по линии поперёк формы, прогладьте через все [[origami.layer|слои]] и разверните. Так появился опорный сгиб, по которому верхушка уйдёт внутрь.\n\nТеперь раскройте форму почти до плоского листа. На развёрнутом листе вокруг центра видна квадратная рамка из только что сделанного сгиба. Переделайте её в гору по всему контуру, а сгибы внутри рамки, которые шли к центру, оставьте как есть, только поменяйте их направление на противоположное. Затем надавите на центр пальцем и сложите форму обратно: центр уйдёт внутрь, а слои снова лягут плоско. Это [[origami.open-sink|открытое утапливание]]: на время приёма слои раскрываются, и каждый сгиб видно.\n\nВ режиме «Просвет» плеера бумага становится полупрозрачной, и внутри формы видно, куда ушла верхушка: её грани лежат между слоями, перевёрнутые и сложенные по тем же линиям, что и снаружи.',
      'Take a [[origami.preliminary-base|preliminary base]] with its closed tip up. Valley-fold the tip down along a line across the form, crease through all the [[origami.layer|layers]], and unfold. This makes the reference crease along which the tip will go inside.\n\nNow open the form almost to a flat sheet. On the opened sheet, a square frame of the crease you just made surrounds the centre. Turn it into a mountain all the way round, and the creases inside the frame that run to the centre stay where they are, only with their direction reversed. Then press on the centre with a finger and fold the form back: the centre goes inside, and the layers lie flat again. This is the [[origami.open-sink|open sink]]: during the move the layers open, and every crease is visible.\n\nIn the player’s «X-ray» mode the paper becomes translucent, and inside the form you can see where the tip went: its faces lie between the layers, turned over and folded along the same lines as outside.',
    ),
    foldTask('task-open-sink', {
      id: 'origami.task.m05-open-sink',
      prompt: bi(
        'Перед вами предварительная базовая форма. Утопите её верхушку открытым утапливанием по линии, которая проходит на двух пятых пути от вершины к боковым углам.',
        'Here is a preliminary base. Sink its tip with an open sink along the line two fifths of the way from the tip to the side corners.',
      ),
      paper: { shape: 'square', front: 'paper.gold', back: 'paper.white' },
      start: { model: 'origami.base.preliminary', step: 6 },
      goal: {
        ops: [
          sink({ moving: P.now(0.25, 0.55), line: sinkLine(), mode: 'open' }),
        ],
      },
      hints: [
        bi('Сначала сделайте опорный сгиб: загните верхушку вниз через все слои и разверните.', 'First make the reference crease: fold the tip down through all the layers and unfold.'),
        bi('Утапливать нужно верхушку формы по только что сделанному сгибу, и утапливание здесь открытое: слои раскрывают и вдавливают верхушку внутрь.', 'The tip of the form is sunk along the crease you have just made, and the sink is open: the layers are spread and the tip is pushed inside.'),
      ],
    }),
    pick('quiz-pick-sink', {
      prompt: bi('Верхушку предварительной базовой формы можно загнуть долиной вниз или утопить по той же линии. На какой картинке верхушка утоплена?', 'The tip of the preliminary base can be valley-folded down or sunk along the same line. Which picture shows the tip sunk?'),
      options: [
        yes({ pic: ops([...PRELIM, sink({ moving: P.now(0.25, 0.55), line: sinkLine(), mode: 'open' })], 'state', GOLD) }, bi('Верхушка ушла внутрь формы, и сверху осталась ровная тупая кромка: снаружи не видно ни одного лишнего слоя.', 'The tip has gone inside the form, leaving a clean blunt edge at the top: no extra layer shows outside.')),
        no({ pic: ops([...PRELIM, valley({ line: sinkLine(), moving: P.now(0.25, 0.55) })], 'state', GOLD) }, bi('Здесь верхушку загнули долиной: она лежит треугольником поверх формы, а при утапливании она прячется внутрь.', 'Here the tip is valley-folded: it lies on top of the form as a triangle, while a sink hides it inside.')),
        no({ pic: ops(PRELIM, 'state', GOLD) }, bi('Это предварительная базовая форма до шага: верхушка ещё острая и никуда не сложена.', 'This is the preliminary base before the step: the tip is still pointed and not folded anywhere.')),
      ],
    }),
    text(
      'closed',
      'Бывает, что раскрыть форму нельзя: верхушку держат слои, которые уже заперты другими сгибами. Тогда её утапливают, не раскрывая, и это [[origami.closed-sink|закрытое утапливание]]. Вершина вдавливается внутрь и одновременно выворачивается, так что внутренние слои вершины оказываются снаружи кармана. Такой шаг нельзя выполнить, оставляя каждую грань плоской: бумагу приходится на время слегка изогнуть, а потом расправить. Поэтому в плеере закрытое утапливание показано не непрерывной анимацией, а переходом от кадра «до» к кадру «после» с промежуточным рисунком из схемы.\n\nВ руках это делают так: сначала тщательно продавливают опорный сгиб в обе стороны, чтобы он стал мягким, затем немного разводят слои снизу и проталкивают вершину внутрь большим пальцем, расправляя её изнутри. Плотная бумага сопротивляется, а тонкая или чуть влажная проходит легче.',
      'Sometimes the form cannot be opened: the tip is held by layers that other folds have already locked. Then the tip is sunk without opening, and this is the [[origami.closed-sink|closed sink]]. The tip is pushed inside and at the same time turned inside out, so the inner layers of the tip end up on the outside of the pocket. Such a step cannot be done while keeping every face flat: the paper has to bend slightly for a while and then straighten. That is why the player shows a closed sink not as a continuous animation but as a crossfade from the “before” frame to the “after” frame with the diagram’s intermediate drawing.\n\nIn the hands it goes like this: first work the reference crease well in both directions so it becomes soft, then spread the layers a little from below and push the tip inside with your thumb, straightening it from within. Thick paper resists, while thin or slightly damp paper goes through more easily.',
    ),
    foldTask('task-closed-sink', {
      id: 'origami.task.m05-closed-sink',
      prompt: bi(
        'Утопите верхушку предварительной базовой формы закрытым утапливанием по той же линии. Сравните результат с открытым: снаружи формы они выглядят одинаково, а различаются слои внутри.',
        'Sink the tip of the preliminary base with a closed sink along the same line. Compare the result with the open sink: from outside they look the same, and the difference is in the layers inside.',
      ),
      paper: { shape: 'square', front: 'paper.gold', back: 'paper.white' },
      start: { model: 'origami.base.preliminary', step: 6 },
      goal: {
        ops: [
          sink({ moving: P.now(0.25, 0.55), line: sinkLine(), mode: 'closed' }),
        ],
      },
    }, ['intermediate', 'experienced']),
    callout(
      'summary',
      'note',
      'Утапливание прячет вершину внутрь формы по опорному сгибу, который делают заранее через все слои. В открытом утапливании форму раскрывают, переделывают рамку вокруг вершины в гору и складывают обратно, и каждая грань при этом остаётся плоской. В закрытом утапливании форму не раскрывают, вершина выворачивается в кармане, и бумагу приходится на время изогнуть.',
      'A sink hides a tip inside the form along a reference crease made in advance through all the layers. In an open sink the form is opened, the frame around the tip is turned into a mountain and the form is folded back, with every face staying flat. In a closed sink the form is not opened, the tip turns inside out in its pocket, and the paper has to bend for a while.',
      undefined,
      'review',
    ),
    quiz('quiz-closed', 'origami.q.m05-closed-why'),
  ],
};
