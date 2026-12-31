// Module 17, lesson 6 «ДНК-оригами». Paul Rothemund (Nature, 2006): a long
// single DNA strand routed through a shape and pinned by hundreds of short
// staples in one annealing step; shapes about 100 nm across, 6 nm pixels from
// hairpin staples, the smiley among the shapes. Living model:
// origami.x.eng-dna.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, more, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const DNA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-dna-letter',
    bi(
      'Нужно, чтобы на прямоугольнике из ДНК-оригами в микроскопе была видна буква. Что изменить в смеси?',
      'A letter has to show in the microscope on a rectangle of DNA origami. What should be changed in the mix?',
    ),
    options(
      [bi('Заменить скрепки в клетках буквы на такие же скрепки со шпильками.', 'Replace the staples in the letter’s cells with the same staples carrying hairpins.'), bi('Каждая скрепка занимает своё место на фигуре. Шпилька торчит над поверхностью и видна в атомно-силовом микроскопе как точка, поэтому рисунок задают выбором скрепок со шпильками.', 'Every staple takes its own place on the shape. A hairpin sticks up from the surface and shows in an atomic force microscope as a dot, so the picture is set by choosing which staples carry hairpins.')],
      [bi('Взять другую длинную нить, в последовательности которой уже записана нужная буква.', 'Take a different long strand that already has the letter written in its sequence.'), bi('Длинная нить у Ротмунда одна для всех фигур, геном вируса M13mp18. Форму и рисунок задают скрепки.', 'Rothemund used one long strand for all shapes, the genome of the virus M13mp18. The shape and the picture are set by the staples.')],
      [bi('Остудить смесь быстрее в клетках буквы.', 'Cool the mix faster in the letter’s cells.'), bi('Смесь остывает целиком, и охлаждение лишь позволяет скрепкам связаться. Где какая скрепка сядет, задаёт её последовательность.', 'The whole mix cools at once, and cooling only lets the staples bind. Where each staple binds is set by its sequence.')],
    ),
    ['origami.dna-origami'],
  ),
];

export const dnaLesson: Lesson = {
  id: 'origami.dna',
  block: 'origami',
  title: bi('ДНК-оригами', 'DNA origami'),
  summary: bi(
    'В 2006 году Пол Ротмунд показал, как сложить из одной длинной молекулы ДНК фигуры размером около ста нанометров: квадрат, звезду и диск с тремя отверстиями, похожий на улыбку. Урок объясняет, как короткие нити-скрепки укладывают длинную нить змейкой и почему фигура собирается сама, пока смесь остывает.',
    'In 2006 Paul Rothemund showed how to fold shapes about a hundred nanometres across from one long DNA molecule: a square, a star and a disk with three holes that looks like a smiley. The lesson explains how short staple strands lay the long strand out as a snake and why the shape assembles itself while the mix cools.',
  ),
  introduces: ['origami.dna-origami'],
  uses: ['origami.deployable-structure', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 30,
  sources: src([S.rothemund, S.rothemundPdf]),
  sections: [
    text(
      'hook',
      'До сих пор в модуле складывали панели и трубки размером от сантиметров до десятков метров. Теперь спустимся в миллион раз ниже, к фигурам размером около ста нанометров, в сотни раз меньше толщины волоса. Сложить их руками или инструментом невозможно, и всё же в 2006 году Пол Ротмунд из Калифорнийского технологического института сложил из одной молекулы ДНК улыбающееся лицо. В этом уроке вы увидите, как фигура складывается сама.',
      'So far the module has folded panels and tubes from centimetres to tens of metres. Now let us go a million times smaller, to shapes about a hundred nanometres across, hundreds of times smaller than the thickness of a hair. They cannot be folded by hand or with a tool, and yet in 2006 Paul Rothemund of the California Institute of Technology folded a smiling face from a single DNA molecule. In this lesson you will see how the shape folds itself.',
      'hook',
    ),
    text(
      'idea',
      'ДНК состоит из двух нитей, и каждая нить — цепочка из четырёх видов звеньев, нуклеотидов. Две нити соединяются, если их последовательности комплементарны, то есть звенья подходят друг к другу попарно. На этом и построено [[origami.dna-origami|ДНК-оригами]]. Ротмунд взял длинную одиночную нить, геном вируса M13mp18 длиной 7249 нуклеотидов, и мысленно провёл её через нужную фигуру змейкой, ряд за рядом. Затем он подобрал больше двухсот коротких нитей-скрепок. Половинки каждой скрепки комплементарны двум участкам длинной нити, которые в проекте лежат в соседних рядах, поэтому скрепка, садясь на место, стягивает эти ряды.\n\nДальше всё делает химия. Длинную нить смешивают со скрепками, взятыми в стократном избытке, нагревают до 95\u00a0°C и меньше чем за два часа остужают до 20\u00a0°C. При охлаждении скрепки находят свои места, и нить складывается в фигуру одной стадией. Фигуры Ротмунда имели около 100\u00a0нм в поперечнике, а разрешение рисунка на них составляло около 6\u00a0нм.',
      'DNA is made of two strands, and each strand is a chain of four kinds of units, nucleotides. Two strands join if their sequences are complementary, that is, their units match in pairs. [[origami.dna-origami|DNA origami]] is built on this. Rothemund took a long single strand, the genome of the virus M13mp18, 7,249 nucleotides long, and in the design routed it through the desired shape as a snake, row after row. Then he chose more than two hundred short staple strands. The halves of each staple match two pieces of the long strand that lie in neighbouring rows of the design, so a staple pulls those rows together as it binds.\n\nChemistry does the rest. The long strand is mixed with the staples, taken in a hundredfold excess, heated to 95\u00a0°C and cooled to 20\u00a0°C in under two hours. As the mix cools, the staples find their places, and the strand folds into the shape in one step. Rothemund’s shapes were about 100\u00a0nm across, and the resolution of the pictures on them was about 6\u00a0nm.',
    ),
    ...look(
      'dna',
      'origami.x.eng-dna',
      bi(
        'На модели длинная нить, скрепки и пунктир заданной формы. Сначала нить свёрнута клубком, а скрепки плавают отдельно. Пройдите шаги и следите за температурой и счётчиком скрепок справа: по мере остывания скрепки садятся на места, и нить ряд за рядом укладывается змейкой.',
        'The model shows the long strand, the staples and the dotted outline of the planned shape. At first the strand is a coil, and the staples float apart. Step through and watch the temperature and the staple counter on the right: as the mix cools, the staples bind, and the strand settles as a snake row after row.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги, часы внизу справа показывают минуты с начала охлаждения. Ручка «Форма» переключает диск и прямоугольник. В разделе «Сломать» можно забыть скрепки одного участка. В модели скрепок меньше, чем в настоящей фигуре, а складываются ряды по порядку сверху вниз, чтобы рисунок оставался читаемым.',
        'The buttons above the drawing switch steps, and the clock at the bottom right shows minutes since cooling began. The «Shape» knob switches between a disk and a rectangle. In the «Break» section you can leave out the staples of one region. The model has fewer staples than a real shape, and the rows fold in order from top to bottom, so the drawing stays readable.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает главное свойство способа, которое состоит в том, что форму держат только скрепки. Если скрепок одного участка нет, длинная нить там ничем не закреплена и висит петлями, и в фигуре остаётся дыра. Ротмунд пишет, что на снимках видел такие дыры там, где не хватало нитей, а способ позволяет нарочно делать фигуры с отверстиями любой формы; улыбка в его статье описана как диск с тремя отверстиями. На последнем шаге модели видны точки, из которых состоит лицо: часть скрепок несёт шпильки, короткие петли, которые торчат над поверхностью и видны в атомно-силовом микроскопе. Так каждая скрепка становится пикселем.',
      'The model shows the key property of the method: only the staples hold the shape. If the staples of one region are missing, the long strand there is held by nothing and hangs in loops, and the shape has a hole. Rothemund writes that in his images he saw such holes where strands were missing, and the method lets one make shapes with holes of any form on purpose; the smiley in his paper is described as a disk with three holes. The model’s last step shows the dots that make up the face: some staples carry hairpins, short loops that stick up from the surface and show in an atomic force microscope. This way every staple becomes a pixel.',
    ),
    quiz('quiz-1', 'origami.q.m17-dna-letter'),
    ...more(
      text(
        'why-origami',
        'Почему этот способ называют оригами, если бумаги нет? Как и в оригами, фигура получается из одного длинного куска материала без разрезов, а проект задаёт, какие участки должны сойтись друг с другом. Разница в том, что в бумажном оригами складки делают руки, а в ДНК-оригами участки находят друг друга сами, потому что их последовательности комплементарны.',
        'Why is this method called origami if there is no paper? As in origami, the shape comes from one long piece of material without cuts, and the design sets which parts must meet each other. The difference is that in paper origami hands make the folds, while in DNA origami the parts find each other by themselves, because their sequences are complementary.',
      ),
    ),
    note(
      'summary',
      'В ДНК-оригами длинную одиночную нить проводят по фигуре змейкой, а сотни коротких скрепок, каждая из которых комплементарна двум её участкам, стягивают ряды. Смесь нагревают и медленно остужают, и фигура размером около 100\u00a0нм собирается сама за одну стадию. Скрепки со шпильками служат пикселями рисунка, а без скрепок в фигуре остаётся дыра.',
      'In DNA origami a long single strand is routed through the shape as a snake, and hundreds of short staples, each matching two of its pieces, pull the rows together. The mix is heated and slowly cooled, and a shape about 100\u00a0nm across assembles itself in one step. Staples with hairpins serve as the pixels of a picture, and without staples the shape has a hole.',
    ),
  ],
};
