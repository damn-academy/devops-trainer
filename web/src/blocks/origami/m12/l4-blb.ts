// Lesson 4 of module 12 «Большой — маленький — большой»: the rule of the
// narrow angle, crimping a vertex down to two creases, and the tasks. The
// live part is fold.sim on a vertex whose narrow angle the learner tries to
// fold between two like creases.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { radial } from './cp-types';
import { cpWidget, howto, mcq, quiz, simWidget, text } from './shared';
import { S12, src } from './sources';
import { BLB_TASKS } from './tasks';

export const BLB_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.blb-which',
    bi(
      'Углы вершины по кругу равны 30°, 100°, 150° и 80°; первый угол лежит между складками A и B. Какая складка может быть единственной горой среди трёх долин?',
      'The angles of a vertex round it are 30°, 100°, 150° and 80°; the first angle lies between creases A and B. Which crease can be the single mountain among three valleys?',
    ),
    bi('A или B.', 'A or B.'),
    [
      [bi('Любая из четырёх.', 'Any of the four.'), bi('Если единственная гора стоит далеко от угла в 30°, складки по его краям окажутся обе долинами, а узкий угол не может лежать между складками одного вида.', 'If the single mountain stands away from the 30° angle, both creases at its sides are valleys, and a narrow angle cannot lie between creases of one kind.')],
      [bi('Только складка напротив угла в 30°.', 'Only the crease opposite the 30° angle.'), bi('Наоборот: складка другого вида должна стоять у самого узкого угла, а не напротив него.', 'The other way round: the odd crease must stand at the narrowest angle, not opposite it.')],
    ],
    ['origami.big-little-big'],
  ),
  mcq(
    'origami.q.blb-crimp',
    bi(
      'В вершине подряд идут углы 90°, 20° и 70°, а складки по краям угла в 20° разного вида. Каким станет угол, если сжать узкий угол вместе с его складками?',
      'A vertex has the angles 90°, 20° and 70° in a row, and the creases at the sides of the 20° angle differ. What angle remains after crimping the narrow angle with its creases?',
    ),
    bi('140°: 90 − 20 + 70.', '140°: 90 − 20 + 70.'),
    [
      [bi('180°: 90 + 20 + 70.', '180°: 90 + 20 + 70.'), bi('При сжатии узкий клапан ложится поверх соседних углов в обратную сторону, поэтому его угол вычитается, а не прибавляется.', 'When crimped, the narrow flap lies over its neighbours the other way, so its angle is subtracted, not added.')],
      [bi('160°: 90 + 70.', '160°: 90 + 70.'), bi('Узкий угол не исчезает бесследно: при сжатии узкий клапан ложится обратно поверх соседних углов, поэтому его угол вычитается.', 'The narrow angle does not vanish without trace: when crimped, the narrow flap lies back over the neighbouring angles, so its angle is subtracted.')],
    ],
    ['origami.big-little-big'],
  ),
];

export const bigLittleBig: Lesson = {
  id: 'origami.big-little-big',
  block: 'origami',
  title: bi('Большой — маленький — большой', 'Big–little–big'),
  summary: bi(
    'Если угол вершины меньше обоих соседних, складки по его краям должны быть разного вида. Повторное сжатие узкого угла позволяет проверить любую одиночную вершину.',
    'If an angle of a vertex is smaller than both neighbours, the creases at its sides must differ. Crimping the narrow angle again and again lets you check any single vertex.',
  ),
  introduces: ['origami.big-little-big'],
  uses: ['origami.single-vertex', 'origami.maekawa', 'origami.kawasaki', 'origami.flap', 'origami.layer'],
  tier: 'core',
  minutes: 25,
  sources: src([S12.gfa, S12.hull, S12.mit6849, S12.kawasaki], [S12.gfa, S12.hull, S12.mit6849, S12.ruMathFolding]),
  sections: [
    text(
      'hook',
      'hook',
      'Вершина прошла обе проверки: гор и долин три к одной, углы через один дают по 180°. И всё же она не складывается. Такое случилось в последнем задании урока о теореме Маэкавы, и причина была в том, какая складка оказалась единственной. В этом уроке вы узнаете третье правило, которое ищет эту складку, и с ним сможете решить любую одиночную вершину, как бы ни были устроены её углы.',
      'A vertex passed both checks: three mountains to one valley, alternate angles of 180° each. Still it does not fold. That happened in the last task of the Maekawa lesson, and the reason was which crease turned out to be the odd one. In this lesson you learn a third rule that finds that crease, and with it you can settle any single vertex, however its angles are arranged.',
    ),
    text(
      'rule',
      'explain',
      'Посмотрите на любой угол вершины, который строго меньше обоих соседних. Пусть складки по его краям обе горы. Тогда узкий клапан между ними должен завернуться в ту же сторону, что и оба широких соседа, и оказаться зажатым между ними. Но соседи шире, их края выходят за край узкого клапана, и в сложенном виде одному из соседей пришлось бы пройти сквозь складку другого. Бумага так не умеет, поэтому складки по краям строго меньшего угла обязаны быть разного вида: одна гора и одна долина. Это правило называют [[origami.big-little-big|«большой — маленький — большой»]].\n\nИз правила следует способ проверки. Если складки у узкого угла разного вида, узкий клапан ложится зигзагом, как гармошка из двух сгибов, и его можно мысленно сжать: убрать обе складки, а три соседних угла заменить одним, равным разности большого и маленького плюс второй большой. Получается вершина на две складки меньше, в которой одна гора и одна долина исчезли, а суммы через один по-прежнему равны. Повторяя сжатие, вы доходите до двух складок, и вершина складывается, если они одного вида.\n\nЕсли два равных угла стоят рядом и оба уже своих соседей, правило мягче: из трёх складок по их краям одного вида должно быть на одну складку больше, чем другого, то есть хотя бы у одного из двух углов складки разного вида. С таким уточнением сжатие самого узкого угла превращается в способ, которым проверяют любую одиночную вершину.',
      'Look at any angle of the vertex that is strictly smaller than both its neighbours. Suppose the creases at its sides are both mountains. Then the narrow flap between them must wrap the same way as both wide neighbours and end up squeezed between them. But the neighbours are wider, their edges reach past the edge of the narrow flap, and in the folded state one neighbour would have to pass through the fold of the other. Paper cannot do that, so the creases at the sides of a strictly smaller angle must differ: one mountain and one valley. This is called the [[origami.big-little-big|big–little–big rule]].\n\nThe rule gives a way to check a vertex. If the creases at the narrow angle differ, the narrow flap lies as a zigzag, like a two-fold accordion, and can be crimped away in your head: remove both creases and replace the three neighbouring angles by one, equal to the first big one minus the little one plus the second big one. The vertex now has two creases fewer, one mountain and one valley have gone, and the alternate sums are still equal. Repeating the crimp, you come down to two creases, and the vertex folds if they are of one kind.\n\nIf two equal angles stand side by side and both are narrower than their neighbours, the rule is softer: of the three creases at their sides, one kind must outnumber the other by one, so at least one of the two angles has creases of different kinds. With that refinement, crimping the narrowest angle becomes a method that checks any single vertex.',
      ['Правило узкого угла', 'The narrow-angle rule'],
    ),
    text(
      'look-intro',
      'look',
      'Ниже вершина с углами 30°, 70°, 150° и 110°. Узкий угол в 30° лежит между складками, которые сейчас обе горы, а теоремы Маэкавы и Кавасаки выполнены. Сложите вершину ползунком и посмотрите, где широкие клапаны упираются друг в друга. Потом переключите одну из складок у узкого угла и сложите снова.',
      'Below is a vertex with angles of 30°, 70°, 150° and 110°. The narrow 30° angle lies between creases that are both mountains now, while the theorems of Maekawa and Kawasaki hold. Fold the vertex with the slider and see where the wide flaps run into each other. Then switch one of the creases at the narrow angle and fold again.',
    ),
    howto(
      'look-howto',
      'Щелчок по складке переключает её между горой и долиной. Ползунок «Насколько сложено» складывает вершину; место, где слои упираются друг в друга, подсвечивается. Строка под моделью показывает обе проверки прошлых уроков.',
      'A click on a crease switches it between mountain and valley. The “How far folded” slider folds the vertex; the place where layers run into each other is highlighted. The line under the model shows both checks of the previous lessons.',
    ),
    simWidget('look-vertex', { cp: radial([0, 30, 100, 250], 'MMVM'), edit: 'mv', readout: ['maekawa', 'kawasaki'], slider: true }),
    text(
      'try-intro',
      'try',
      'В заданиях ниже правило узкого угла решает всё: вы ищете вершину, которая проходит обе теоремы и всё же не складывается, назначаете складки у вершины из шести неравных углов и достраиваете вершину, не нарушая правила.',
      'In the tasks below the narrow-angle rule decides everything: you look for a vertex that passes both theorems and still does not fold, assign the creases of a vertex with six unequal angles and complete a vertex without breaking the rule.',
    ),
    howto(
      'try-howto',
      'Щелчок по складке переключает её: гора, долина, не назначена. Назначенные заранее складки заблокированы. В заданиях «найдите» щёлкните вершину или складку и нажмите «Проверить».',
      'A click on a crease switches it: mountain, valley, unassigned. Creases given in advance are locked. In the “find” tasks, click a vertex or a crease and press “Check”.',
    ),
    cpWidget('try-tasks', BLB_TASKS),
    text(
      'after',
      'practice',
      'Теперь любую одиночную вершину вы проверяете полностью: сумма углов, затем сжатие самого узкого угла снова и снова, пока не останутся две складки. Компьютер делает то же самое за доли секунды. Но в настоящих моделях вершин десятки и сотни, и следующий урок показывает, что бумага добавляет к правилам для вершин ещё одно: слои разных вершин должны уложиться друг относительно друга.',
      'You can now check any single vertex fully: the angle sums, then crimping the narrowest angle again and again until two creases remain. A computer does the same in a fraction of a second. But real models have tens and hundreds of vertices, and the next lesson shows that paper adds one more demand to the vertex rules: the layers of different vertices must stack with respect to each other.',
    ),
    quiz('exit', BLB_QUIZ, ['Проверьте себя', 'Check yourself']),
  ],
};
