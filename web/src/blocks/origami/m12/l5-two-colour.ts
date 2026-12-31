// Lesson 5 of module 12 «Две краски и порядок слоёв»: faces face up and
// face down, the two-colouring, the layer order of a whole sheet, the
// square twist and the Miura fold as patterns of many vertices.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { cpWidget, howto, mcq, quiz, simWidget, text } from './shared';
import { S12, src } from './sources';
import { squareTwist, TWO_COLOUR_TASKS } from './tasks';

export const TWO_COLOUR_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.two-colour-why',
    bi('Почему грани плоско сложенного узора всегда раскрашиваются в два цвета так, что соседние грани разного цвета?', 'Why can the faces of a flat-folded pattern always be coloured in two colours with neighbours differing?'),
    bi('Складка переворачивает бумагу, поэтому соседние через неё грани лежат одна лицом вверх, а другая лицом вниз.', 'A crease turns the paper over, so the faces on its two sides lie one face up and the other face down.'),
    [
      [bi('Потому что у бумаги две стороны разного цвета.', 'Because paper has two sides of different colours.'), bi('Раскраска граней не связана с цветом бумаги: она получается и на листе, одинаковом с обеих сторон. Дело в том, как лежит каждая грань в сложенной модели.', 'The colouring of faces has nothing to do with the paper’s colour: it works on a sheet that is the same on both sides. What matters is how each face lies in the folded model.')],
      [bi('Потому что горы и долины всегда чередуются вокруг каждой вершины, и раскраска граней повторяет это чередование.', 'Because mountains and valleys always alternate round every vertex, and the colouring of faces repeats that alternation.'), bi('Горы и долины вокруг вершины не чередуются: по теореме Маэкавы одних на две больше, чем других.', 'Mountains and valleys do not alternate round a vertex: by Maekawa’s theorem there are two more of one kind.')],
    ],
    ['origami.two-colourability'],
  ),
  mcq(
    'origami.q.layer-order-what',
    bi('Назначение гор и долин известно, и каждая вершина складывается. Чего ещё не хватает, чтобы сложить весь лист?', 'The assignment is known, and every vertex folds. What is still missing to fold the whole sheet?'),
    bi('Порядка слоёв: какой слой лежит над каким там, где модель перекрывает саму себя.', 'The layer order: which layer lies above which where the model overlaps itself.'),
    [
      [bi('Ничего: если складываются все вершины, складывается и весь лист, потому что лист состоит из вершин.', 'Nothing: if every vertex folds, the whole sheet folds, because the sheet is made of its vertices.'), bi('Вершины проверяются по отдельности, а слои далёких вершин могут лечь друг на друга и помешать один другому.', 'Vertices are checked one at a time, while the layers of distant vertices can land on each other and get in each other’s way.')],
      [bi('Порядка шагов, в котором складывают линии, потому что от него зависит, какая складка ляжет сверху.', 'The order of steps in which the lines are folded, because it decides which fold ends up on top.'), bi('Порядок шагов нужен рукам, но о том, складывается ли лист, говорит порядок слоёв в готовой модели.', 'The order of steps matters to the hands, but whether the sheet folds depends on the layer order of the finished model.')],
    ],
    ['origami.layer-order'],
  ),
];

export const twoColour: Lesson = {
  id: 'origami.two-colour',
  block: 'origami',
  title: bi('Две краски и порядок слоёв', 'Two colours and the layer order'),
  summary: bi(
    'Грани плоско складываемого узора раскрашиваются в два цвета, и это быстрый признак узора, который не сложится. Но кроме правил для вершин лист должен ещё найти порядок слоёв, и урок показывает его на квадратном повороте и складке Миуры.',
    'The faces of a flat-foldable pattern take two colours, a quick sign of a pattern that will not fold. Besides the vertex rules, the sheet must also find a layer order, and the lesson shows it on the square twist and the Miura fold.',
  ),
  introduces: ['origami.two-colourability', 'origami.layer-order'],
  uses: ['origami.single-vertex', 'origami.maekawa', 'origami.big-little-big', 'origami.square-twist', 'origami.miura-ori', 'origami.layer'],
  tier: 'core',
  minutes: 30,
  sources: src([S12.maekawa, S12.mathFolding, S12.gfa, S12.hull, S12.miura, S12.flatFolder], [S12.ruMathFolding, S12.maekawa, S12.gfa, S12.hull, S12.miura]),
  sections: [
    text(
      'hook',
      'hook',
      'Сложите «водяную бомбочку» из листа, одна сторона которого цветная, а другая белая, и разверните её. Затем положите на стол несколько сложенных моделей и посмотрите: в каждой одни участки бумаги смотрят на вас цветной стороной, другие белой. Если раскрасить развёрнутый лист по тому, какой стороной лежит каждый участок в сложенной модели, получится картинка из двух цветов, где соседи через складку всегда разного цвета. Из этого наблюдения выходит ещё одна быстрая проверка узора и подход к главному вопросу модуля: как уложить слои целого листа, а не одной вершины.',
      'Fold a waterbomb base from a sheet coloured on one side and white on the other, and unfold it. Then lay several folded models on the table and look: in each, some parts of the paper face you with the coloured side, others with the white one. If you colour the unfolded sheet by which side each part shows in the folded model, you get a two-coloured picture where neighbours across a crease always differ. This observation gives one more quick test of a pattern and an approach to the main question of the module: how the layers of a whole sheet stack, not those of one vertex.',
    ),
    text(
      'colouring',
      'explain',
      'Каждый кусок листа между складками, или грань узора, в плоско сложенной модели лежит либо лицом вверх, либо перевёрнутым. Складка переворачивает бумагу, поэтому две грани, соседние через складку, всегда лежат по-разному. Значит, грани любого плоско складываемого узора можно раскрасить в два цвета так, чтобы соседи через складку были разного цвета. Такую раскраску называют [[origami.two-colourability|раскраской граней в два цвета]].\n\nКогда раскраска не получается, это видно в одной вершине. Обойдите её по кругу, меняя цвет на каждой складке: чтобы вернуться к исходному цвету, нужно чётное число складок. В вершине, где сходится нечётное число складок, раскраска ломается, и тот же вывод вы уже получили из теоремы Маэкавы. Для узора на листе бумаги верно и обратное: если в каждой внутренней вершине сходится чётное число складок, грани красятся в два цвета. Поэтому быстрая проверка звучит так: найдите вершину с нечётным числом складок, и узор отбракован.',
      'Each piece of the sheet between creases, a face of the pattern, lies in the flat-folded model either face up or flipped. A crease turns the paper over, so two faces across a crease always lie differently. Hence the faces of any flat-foldable pattern can be coloured in two colours with neighbours across a crease differing. Such a colouring is called the [[origami.two-colourability|two-colouring of faces]].\n\nWhen the colouring fails, it shows at one vertex. Walk round it, switching colour at each crease: returning to the starting colour takes an even number of creases. At a vertex where an odd number of creases meet the colouring breaks, the same conclusion you already drew from Maekawa’s theorem. For a pattern on a sheet the converse holds too: if every interior vertex has an even number of creases, the faces take two colours. So the quick test reads: find a vertex with an odd number of creases, and the pattern is rejected.',
      ['Грани лицом вверх и лицом вниз', 'Faces up and faces down'],
    ),
    text(
      'layers',
      'explain',
      'Раскраска говорит, какой стороной лежит каждая грань, а назначение гор и долин говорит, куда повёрнута каждая складка. Но в сложенной модели грани лежат стопкой, и нужно ещё решить, какая над какой. Это решение называют [[origami.layer-order|порядком слоёв]]. У одного узора с одним назначением порядков слоёв бывает несколько, а бывает ни одного: две складки могут требовать, чтобы слой A лёг над слоем B и одновременно под ним.\n\nПроверка вершин этот вопрос не решает, потому что она смотрит на кружок вокруг одной вершины, а слои могут прийти из далёкой части листа. Порядок слоёв ищут для всего листа сразу. Так работает программа Flat-Folder Джейсона Ку: она строит все пары перекрывающихся граней, выписывает, какие порядки им разрешают складки, и ищет порядок, который устраивает всех. Для квадратного поворота и складки Миуры такой порядок есть, и ниже вы увидите оба узора сложенными.',
      'The colouring says which side of each face is up, and the assignment says which way each crease turns. But in the folded model the faces lie in a stack, and it remains to decide which lies above which. That decision is called the [[origami.layer-order|layer order]]. One pattern with one assignment may have several layer orders or none: two creases can demand that layer A lie above layer B and below it at the same time.\n\nChecking vertices does not settle this, because it looks at a disc round one vertex, while layers can come from a distant part of the sheet. The layer order is sought for the whole sheet at once. That is how Jason Ku’s program Flat-Folder works: it lists every pair of overlapping faces, writes down which orders the creases allow them, and searches for an order that suits them all. The square twist and the Miura fold have such an order, and below you will see both patterns folded.',
      ['Какой слой над каким', 'Which layer lies above which'],
    ),
    text(
      'look-intro',
      'look',
      'Ниже квадратный поворот из модуля 10, сложенный по своему узору целиком, без шагов. Двигайте ползунок и смотрите, как центральный квадрат поворачивается, а четыре складки-ступеньки ложатся вокруг него. Кнопка «Просвет» делает бумагу полупрозрачной, и сквозь неё видно, в каком порядке легли слои у краёв квадрата.',
      'Below is the square twist of module 10, folded from its pattern all at once, without steps. Move the slider and watch the central square turn while four pleats settle round it. The “X-ray” button makes the paper translucent, and through it you can see in which order the layers settled at the square’s edges.',
    ),
    howto(
      'look-howto',
      'Ползунок «Насколько сложено» складывает узор от плоского листа до готового поворота. Модель вращается мышью или пальцем. Кнопка «Просвет» включает полупрозрачную бумагу, повторное нажатие выключает её.',
      'The “How far folded” slider folds the pattern from the flat sheet to the finished twist. The model rotates with the mouse or a finger. The “X-ray” button turns on translucent paper, and pressing it again turns it off.',
    ),
    simWidget('look-twist', { cp: squareTwist('MMMM', 'VMVMVMVM'), slider: true }),
    text(
      'try-intro',
      'try',
      'В заданиях ниже вы назначаете складки квадратного поворота и фрагмента складки Миуры, а проверка ищет порядок слоёв для всего листа, а не только для вершин. Между ними задание на раскраску: найдите вершину, вокруг которой грани не красятся в два цвета.',
      'In the tasks below you assign the creases of the square twist and of a Miura fragment, and the check looks for a layer order of the whole sheet, not only of the vertices. Between them is a colouring task: find the vertex round which the faces do not take two colours.',
    ),
    howto(
      'try-howto',
      'Щелчок по складке переключает её: гора, долина, не назначена. После «Проверить» движок складывает весь лист; если порядок слоёв не нашёлся, он показывает две грани, которые не могут лечь одна над другой.',
      'A click on a crease switches it: mountain, valley, unassigned. After “Check” the engine folds the whole sheet; if no layer order exists, it shows two faces that cannot lie one above the other.',
    ),
    cpWidget('try-tasks', TWO_COLOUR_TASKS),
    text(
      'after',
      'practice',
      'Для поворота и Миуры порядок слоёв нашёлся быстро: узоры повторяются, и решение одной вершины переносится на остальные. Но бывают узоры, где каждая вершина складывается, а порядка слоёв для всего листа нет вовсе. Следующий урок о таких узорах и о том, почему проверка большого узора трудна даже для компьютера.',
      'For the twist and the Miura fold a layer order was found quickly: the patterns repeat, and the solution of one vertex carries over to the rest. But there are patterns in which every vertex folds while the whole sheet has no layer order at all. The next lesson is about such patterns and about why checking a large pattern is hard even for a computer.',
    ),
    quiz('exit', TWO_COLOUR_QUIZ, ['Проверьте себя', 'Check yourself']),
  ],
};
