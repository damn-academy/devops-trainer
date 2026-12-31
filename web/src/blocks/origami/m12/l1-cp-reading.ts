// Lesson 1 of module 12 «Схема сгибов»: the unfolded model as a drawing,
// mountains and valleys on it, and the first reading tasks. The live part is
// fold.sim with the fold-percent slider on the crane from module 2.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { cpWidget, howto, mcq, quiz, simWidget, text } from './shared';
import { S12, src } from './sources';
import { READ_TASKS } from './tasks';
import { after, dia, no, pick, yes } from '../pick-kit';

export const CP_READING_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.cp-reading-swap',
    bi(
      'В узоре «водяной бомбочки» поменяли все горы на долины, а долины на горы. Что произойдёт со сложенной формой?',
      'In the waterbomb pattern every mountain became a valley and every valley a mountain. What happens to the folded shape?',
    ),
    bi('Получится тот же треугольник, только с другой стороны листа: лист как будто перевернули.', 'The same triangle comes out, only from the other side of the sheet: as if the sheet were turned over.'),
    [
      [bi('Лист перестанет складываться.', 'The sheet stops folding.'), bi('Гора с одной стороны листа — это долина с другой, поэтому замена всех линий сразу ничего не ломает.', 'A mountain seen from one side is a valley from the other, so swapping all lines at once breaks nothing.')],
      [bi('Получится предварительная базовая форма, потому что треугольник и квадрат различаются только назначением гор и долин.', 'The preliminary base comes out, because the triangle and the square differ only in which lines are mountains and which are valleys.'), bi('Для предварительной базовой формы нужны другие линии: обе средние линии и одна диагональ, а не обе диагонали и одна средняя линия.', 'The preliminary base needs other lines: both midlines and one diagonal, not both diagonals and one midline.')],
    ],
    ['origami.mv-assignment'],
  ),
];

export const cpReading: Lesson = {
  id: 'origami.cp-reading',
  block: 'origami',
  title: bi('Схема сгибов', 'The crease pattern'),
  summary: bi(
    'Развёрнутая модель — это чертёж всех её сгибов. Урок учит читать такой чертёж: какие линии сложены, гора каждая из них или долина, и во что сложится лист.',
    'An unfolded model is a drawing of all its creases. The lesson teaches you to read such a drawing: which lines are folded, whether each is a mountain or a valley, and what the sheet will fold into.',
  ),
  introduces: ['origami.crease-pattern', 'origami.mv-assignment'],
  uses: ['origami.valley', 'origami.mountain', 'origami.crease', 'origami.notation', 'origami.waterbomb-base', 'origami.preliminary-base', 'origami.kite-base'],
  tier: 'core',
  minutes: 30,
  sources: src([S12.gfa, S12.ods, S12.mathFolding, S12.hull, S12.origamiSimulator], [S12.ruMathFolding, S12.gfa, S12.ods, S12.mathFolding, S12.hull]),
  sections: [
    text(
      'hook',
      'hook',
      'Сложите журавля из второго модуля и аккуратно разверните его обратно в квадрат. На листе останется сетка линий: длинные диагонали, короткие отрезки под странными углами, звёздочка в центре. Эта сетка хранит все сгибы, которые вы сделали, и опытный складыватель по одному её виду скажет, что это был журавль. В этом модуле вы научитесь читать такие сетки и отвечать на вопрос, который кажется вопросом к рукам, а не к глазам: сложится ли лист плоско, если сложить все эти линии сразу. В конце урока вы узнаете по сетке четыре знакомые формы, не складывая ни одной.',
      'Fold the crane of module 2 and carefully unfold it back into a square. A grid of lines stays on the sheet: long diagonals, short segments at odd angles, a star at the centre. That grid keeps every crease you made, and an experienced folder can tell from it alone that it was a crane. In this module you learn to read such grids and to answer a question that seems to be for the hands, not the eyes: will the sheet fold flat if all these lines are folded at once. By the end of the lesson you will recognise four familiar forms from their grids without folding any of them.',
    ),
    text(
      'what',
      'explain',
      'Сетку, которая остаётся на развёрнутой модели, называют [[origami.crease-pattern|схемой сгибов]], или развёрткой. Каждая линия схемы — это след сгиба, и в готовой модели каждая такая линия сложена в одну из двух сторон. На схеме это показывают теми же знаками, что и в схемах первого модуля: долину рисуют пунктиром, а гору рисуют штрихпунктиром. Намеченные сгибы, которые сложили и развернули ради опорных точек, в готовой модели не работают, поэтому в схему их обычно не включают.\n\nСхема сгибов отвечает на вопрос «что сложено», но ничего не говорит о том, в каком порядке это делали. Одна и та же модель часто складывается разными последовательностями шагов, а схема у всех одна. Поэтому авторы современных моделей нередко публикуют только схему сгибов: по ней опытный складыватель сам найдёт путь к модели, а для курса узор становится способом рассуждать о модели целиком, без шагов.',
      'The grid left on an unfolded model is called its [[origami.crease-pattern|crease pattern]]. Each line of the pattern is the trace of a fold, and in the finished model each such line is folded one of two ways. The pattern shows it with the signs of the module 1 diagrams: a valley is drawn with dashes, a mountain with dashes and dots. Precreases, folded and unfolded to make reference points, do no work in the finished model, so the pattern usually leaves them out.\n\nA crease pattern answers the question “what is folded” but says nothing about the order. The same model often folds by different sequences of steps, while its pattern is one. That is why modern designers often publish only the pattern: an experienced folder finds a way to the model from it, and for this course the pattern becomes a way to reason about a model as a whole, without steps.',
      ['Что такое схема сгибов', 'What a crease pattern is'],
    ),
    text(
      'look-intro',
      'look',
      'Ниже тот самый журавль, сложенный движком курса. Ползунок под ним задаёт, насколько сложен каждый сгиб: справа журавль готов, слева он развёрнут в плоский квадрат. Двигая ползунок, вы увидите, что все сгибы журавля работают одновременно, а не по очереди, как в схеме: лист сходится к журавлю целиком, и каждая линия узора поворачивается в свою сторону.',
      'Below is the same crane, folded by the course engine. The slider under it sets how far each crease is folded: at the right the crane is finished, at the left it is unfolded into a flat square. Moving the slider, you will see that all creases of the crane work at once, not one after another as in the diagram: the sheet closes into the crane as a whole, and each line of the pattern turns its own way.',
    ),
    howto(
      'look-howto',
      'Ползунок «Насколько сложено» под моделью разворачивает журавля в квадрат и складывает обратно. Модель можно вращать мышью или пальцем, а колесо мыши или два пальца приближают её.',
      'The “How far folded” slider under the model unfolds the crane into a square and folds it back. The model rotates with the mouse or a finger, and the mouse wheel or two fingers zoom in.',
    ),
    simWidget('look-crane', { model: 'origami.model.crane', slider: true }),
    text(
      'assignment',
      'explain',
      'Чтобы узор превратился в модель, мало знать, где лежат линии. Нужно ещё знать, в какую сторону сложена каждая из них. Решение «гора или долина» для каждой линии называют [[origami.mv-assignment|назначением гор и долин]], и от него зависит всё. Возьмите узор «водяной бомбочки» из второго модуля: в центре сходятся обе диагонали, сложенные долинами, и горизонтальная средняя линия, сложенная горой. Если сделать среднюю линию тоже долиной, линии на листе останутся прежними, но лист перестанет складываться плоско, и почему так выходит, вы узнаете в следующем уроке. А у предварительной базовой формы в центре сходятся обе средние линии и одна диагональ. Если повернуть её узор на 45°, линии вместе с назначением совпадут с узором «водяной бомбочки» вокруг центра, и всё же одна форма выходит треугольником, а другая квадратом. Разницу создаёт край листа: диагонали длиннее средних линий, поэтому одна и та же вершина на квадратном листе даёт разные формы.\n\nГора, если посмотреть на лист с обратной стороны, выглядит долиной. Поэтому, если поменять местами все горы и долины сразу, модель не изменится: вы увидите её с другой стороны листа. А если поменять только часть линий, как в примере со средней линией, лист может вовсе не сложиться.',
      'For a pattern to become a model, knowing where the lines lie is not enough. You also need to know which way each one is folded. The choice of mountain or valley for each line is called the [[origami.mv-assignment|mountain–valley assignment]], and everything depends on it. Take the waterbomb pattern of module 2: both diagonals, folded as valleys, and the horizontal midline, folded as a mountain, meet at the centre. Make the midline a valley too, and the lines on the sheet stay the same, but the sheet no longer folds flat; the next lesson explains why. In the preliminary base, both midlines and one diagonal meet at the centre. Turn its pattern by 45° and its lines, with their assignment, coincide with the waterbomb pattern round the centre, yet one base comes out as a triangle and the other as a square. The edge of the sheet makes the difference: the diagonals are longer than the midlines, so one and the same vertex gives different shapes on a square sheet.\n\nA mountain seen from the back of the sheet looks like a valley. So swapping every mountain and valley at once does not change the model: you just see it from the other side of the sheet. Swapping only some lines, as in the midline example, can stop the sheet folding at all.',
      ['Гора или долина: назначение', 'Mountain or valley: the assignment'],
    ),
    text(
      'try-intro',
      'try',
      'Теперь прочитайте четыре узора сами. В каждом задании показан узор, а под ним три варианта сложенной формы. Варианты не нарисованы от руки: движок сложил каждый из них по его собственному узору, поэтому сравнивать можно и линии, и силуэты.',
      'Now read four patterns yourself. Each task shows a pattern with three folded shapes under it. The shapes are not drawn by hand: the engine folded each of them from its own pattern, so you can compare both the lines and the silhouettes.',
    ),
    howto(
      'try-howto',
      'Выберите форму, в которую сложится узор, и нажмите «Проверить». Кнопка «Подсказка» открывает подсказки по одной. После верного ответа появляется объяснение и кнопка «Дальше» к следующему узору.',
      'Choose the shape the pattern folds into and press “Check”. The “Hint” button opens the hints one by one. After a right answer an explanation appears with a “Next” button to the following pattern.',
    ),
    cpWidget('try-read', READ_TASKS),
    text(
      'after',
      'practice',
      'Все четыре узора были простыми: в каждом не больше одной вершины внутри листа, и сгибы в ней хорошо знакомы. В следующих уроках появятся узоры, которые вы видите впервые, и вопрос станет строже: не «что это за форма», а «сложится ли это». Ответ начинается с подсчёта гор и долин в одной вершине.',
      'All four patterns were simple: each has at most one vertex inside the sheet, with well-known creases. The next lessons bring patterns you see for the first time, and the question gets stricter: not “which shape is this” but “will it fold at all”. The answer starts with counting mountains and valleys at one vertex.',
    ),
    quiz('exit', CP_READING_QUIZ, ['Проверьте себя', 'Check yourself']),
    pick('exit-read-base', {
      prompt: bi('На схеме нарисованы горы и долины развёрнутого листа, а стрелки показывают, как лист сводят по ним. Какая базовая форма получится?', 'The diagram shows the mountains and valleys of the unfolded sheet, and arrows show how the sheet is gathered along them. Which base comes out?'),
      figure: dia('origami.base.waterbomb', 4),
      options: [
        yes({ pic: after('origami.base.waterbomb', 5) }, bi('По этой схеме левую и правую стороны сводят внутрь по готовым сгибам и прижимают верх, и лист складывается в треугольник: это «водяная бомбочка».', 'With this diagram the left and right sides are brought inside along the creases and the top is pressed down, so the sheet folds into a triangle: the waterbomb base.')),
        no({ pic: after('origami.base.preliminary', 6) }, bi('Это предварительная базовая форма: для неё три угла сводят к четвёртому, и лист складывается в квадрат. На схеме внутрь уходят стороны, а не углы.', 'This is the preliminary base: for it three corners are brought to the fourth, and the sheet folds into a square. In the diagram the sides go inside, not the corners.')),
        no({ pic: after('origami.base.blintz', 'last') }, bi('Это «блинчик»: в нём углы загибают к центру, а по диагоналям и средним линиям лист не сводят, поэтому получается квадрат с четырьмя треугольниками сверху.', 'This is the blintz base: its corners are folded to the centre, and the sheet is not gathered along the diagonals and middle lines, so it becomes a square with four triangles on top.')),
      ],
    }),
  ],
};
