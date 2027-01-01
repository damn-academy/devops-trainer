// Practice lesson of module 12: twenty crease-pattern tasks of growing
// difficulty in one series, then three models folded on real paper from
// their crease patterns alone (patterns taken from models of the course).

import { bi } from '../../../core/i18n';
import type { Lesson, WidgetSection } from '../../../core/types';
import { cpWidget, howto, simWidget, text } from './shared';
import { S12, src } from './sources';
import { PRACTICE_TASKS, PRELIMINARY, WATERBOMB, squareTwist } from './tasks';

const print = (id: string, model: string): WidgetSection => ({ id, kind: 'widget', step: 'practice', widget: 'fold.print', props: { model, show: 'cp' } });

export const m12Practice: Lesson = {
  id: 'origami.m12.practice',
  block: 'origami',
  title: bi('Практика: схемы сгибов', 'Practice: crease patterns'),
  summary: bi(
    'Двадцать задач на схемы сгибов, или развёртки, по возрастанию трудности и три модели, которые нужно сложить на настоящей бумаге по одному узору, без шагов.',
    'Twenty crease-pattern tasks of growing difficulty and three models to fold on real paper from their pattern alone, without steps.',
  ),
  introduces: [],
  uses: ['origami.crease-pattern', 'origami.mv-assignment', 'origami.maekawa', 'origami.kawasaki', 'origami.big-little-big', 'origami.two-colourability', 'origami.layer-order', 'origami.local-vs-global', 'origami.collapse', 'origami.square-twist'],
  tier: 'core',
  minutes: 40,
  sources: src([S12.gfa, S12.hull, S12.mathFolding], [S12.ruMathFolding, S12.gfa, S12.hull]),
  sections: [
    text(
      'intro',
      'hook',
      'Этот урок закрепляет весь модуль. Сначала двадцать задач: от узнавания простых узоров до цепочки вершин, где решение передаётся по общим сгибам. Задачи идут по возрастанию трудности, и каждая следующая опирается на приёмы предыдущих. Потом вы отложите экран и сложите три модели на настоящей бумаге, глядя только на узор: так складывают современные модели, автор которых опубликовал один узор без шагов.',
      'This lesson consolidates the whole module. First come twenty tasks, from recognising simple patterns to a chain of vertices where the decision passes along shared creases. They go up in difficulty, and each builds on the techniques of the earlier ones. Then you put the screen aside and fold three models on real paper looking only at the pattern: that is how modern models are folded when their designer published a pattern and no steps.',
    ),
    howto(
      'series-howto',
      'Задачи идут одна за другой, полоса сверху показывает, сколько решено. Щелчок по сгибу переключает его, в задачах «найдите» щёлкните вершину или сгиб, в задачах «достройте» потяните новый сгиб от вершины к краю листа. Кнопка «Подсказка» открывает подсказки по одной, «Пропустить» откладывает задачу в конец серии.',
      'The tasks come one after another, and the bar at the top shows how many are solved. A click on a crease switches it; in “find” tasks click a vertex or a crease; in “complete” tasks drag a new crease from the vertex to the edge. The “Hint” button opens hints one by one, and “Skip” moves a task to the end of the series.',
    ),
    cpWidget('series', PRACTICE_TASKS, 'practice'),
    text(
      'paper-intro',
      'practice',
      'Теперь перейдите от экрана к настоящей бумаге. Для каждой модели ниже есть та же модель, сложенная движком, чтобы сверить результат, а узоры двух базовых форм можно ещё и распечатать в натуральную величину. Складывать по узору удобно так: сначала проложите каждую линию отдельно и разверните лист, затем переложите каждый сгиб в его сторону: горы назад, под лист, а долины поверх листа, и только потом сведите все сгибы вместе. Такое сведение по заготовленным сгибам вы делали в пятом модуле.\n\nПервые две модели — знакомые базовые формы, и вы узнаете их по узору. Третья — квадратный поворот: его узор вы перенесёте на лист с модели, развернув её ползунком, а вершин у него четыре, и сводить их нужно одновременно, поворачивая центральный квадрат. Если поворот не ложится, проверьте по узору вершину, где бумага сопротивляется, теми же правилами, что в задачах.',
      'Now move from the screen to real paper. For each model below there is the same model folded by the engine, to compare the result, and the patterns of the two bases can also be printed at full size. Folding from a pattern goes best like this: first crease each line separately and unfold the sheet, then re-crease each line its own way, mountains behind and valleys over the top, and only then bring all the creases together. You did this kind of collapse along prepared creases in module 5.\n\nThe first two models are familiar bases, and you will recognise them from the pattern. The third is the square twist: you copy its pattern onto the sheet from the model unfolded with the slider, and it has four vertices, and they must be brought together at once while the central square turns. If the twist does not lie flat, check the vertex where the paper resists by the same rules as in the tasks.',
      ['Три модели по узору', 'Three models from a pattern'],
    ),
    print('paper-waterbomb-print', 'origami.base.waterbomb'),
    simWidget('paper-waterbomb-sim', { cp: WATERBOMB, slider: true }, 'practice'),
    print('paper-preliminary-print', 'origami.base.preliminary'),
    simWidget('paper-preliminary-sim', { cp: PRELIMINARY, slider: true }, 'practice'),
    simWidget('paper-twist-sim', { cp: squareTwist('MMMM', 'VMVMVMVM'), slider: true }, 'practice'),
    text(
      'after',
      'practice',
      'Если все три модели сложились, вы прочитали узор так, как его читают авторы моделей: увидели в линиях вершины, у каждой вершины горы и долины, а в целом листе — форму. Следующий урок завершает модуль квизом по всем его правилам и рассказывает, чем займётся следующий модуль.',
      'If all three models folded, you read a pattern the way designers read it: you saw vertices in the lines, mountains and valleys at each vertex, and a shape in the whole sheet. The next lesson closes the module with a quiz on all its rules and tells you what the next module is about.',
    ),
  ],
};
