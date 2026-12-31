// Exam of part 3 «Геометрия бумаги» (modules 10–11). The critical task is to
// collapse a square twist from its precreases; then assigning mountains and
// valleys on a tessellation pattern the course has not shown, the Miura fold
// and the hypar as picture questions on the board, flat and 3D tessellations,
// curved paper, and a task beyond the course in the FOLD specification.
//
// Sources: Miura fold, https://en.wikipedia.org/wiki/Miura_fold; Developable
// surface, https://en.wikipedia.org/wiki/Developable_surface («Any surface
// producible from origami without tearing is a developable surface»; «All
// developable surfaces embedded in 3D-space are ruled surfaces»); Demaine &
// O'Rourke, «Geometric Folding Algorithms», 2007 (the hypar); FOLD format 1.2,
// https://github.com/edemaine/fold/blob/main/doc/spec.md (frame_classes:
// creasePattern, foldedForm, graph, linkage).

import { bi } from '../../../core/i18n';
import type { CpAssignTask } from '../../../engine/fold/check/types';
import { letters, miuraBlock, squareTwist, unassigned } from './patterns';
import { foldTask, mcq, technique } from './shared';
import type { FoldTask, OrigamiExamDef } from './types';
import { after, dia, no, pickTask, yes } from '../pick-kit';

const TESS = ['origami.tessellation', 'origami.miura-ori', 'origami.square-twist', 'origami.grid'];

function assignTask(id: string, title: { ru: string; en: string }, cp: ReturnType<typeof miuraBlock>, prompt: ReturnType<typeof bi>, explain: ReturnType<typeof bi>): CpAssignTask {
  return { id, kind: 'assign', scope: 'vertex', level: 3, title: bi(title.ru, title.en), prompt, explain, concepts: TESS, cp: unassigned(cp), reference: letters(cp) as CpAssignTask['reference'] };
}

const miura = assignTask(
  'p3-cp-miura',
  { ru: 'Узор Миуры: горы и долины', en: 'A Miura pattern: mountains and valleys' },
  miuraBlock(),
  bi('На листе начерчен кусок узора Миуры: две горизонтальные складки и две складки зигзагом. Назначения у складок ещё нет. Расставьте горы и долины так, чтобы узор сложился плоско, как складывается настоящая складка Миуры. Подходит любое назначение, при котором узор складывается.', 'The sheet carries a piece of a Miura pattern: two horizontal creases and two zig-zag creases. The creases have no assignment yet. Assign mountains and valleys so that the pattern folds flat, as a real Miura fold does. Any assignment that folds is accepted.'),
  bi('В складке Миуры каждая линия зигзага согнута одним способом по всей длине, соседние зигзаги согнуты противоположно, а горизонтальные складки меняют назначение на каждом пересечении с зигзагом.', 'In a Miura fold each zig-zag line is folded one way along its whole length, neighbouring zig-zags the opposite way, and the horizontal creases change their assignment at every crossing with a zig-zag.'),
);

const twist = assignTask(
  'p3-cp-twist',
  { ru: 'Квадратный поворот: горы и долины', en: 'A square twist: mountains and valleys' },
  squareTwist(),
  bi('На листе начерчен квадратный поворот, повёрнутый не так, как в уроке: центральный квадрат и по две складки-ступеньки от каждого его угла. Назначения у складок ещё нет. Расставьте горы и долины так, чтобы узор сложился плоско. Подходит любое назначение, при котором узор складывается.', 'The sheet carries a square twist turned differently from the lesson: the central square and two pleat creases from each of its corners. The creases have no assignment yet. Assign mountains and valleys so that the pattern folds flat. Any assignment that folds is accepted.'),
  bi('Стороны центрального квадрата согнуты одинаково, а в каждой паре складок-ступенек одна гора и одна долина: так квадрат поворачивается, а ступеньки ложатся вокруг него.', 'The sides of the central square are folded the same way, and each pair of pleat creases is one mountain and one valley: so the square turns and the pleats lie round it.'),
);

const cpTask = (t: CpAssignTask): FoldTask => ({
  id: t.id,
  weight: 25,
  pool: 'cp',
  title: t.title,
  prompt: t.prompt,
  goal: bi('Узор с вашими горами и долинами складывается плоско', 'The pattern with your mountains and valleys folds flat'),
  concepts: t.concepts,
  fold: { widget: 'fold.cp', task: t },
});

export const PART3: OrigamiExamDef = {
  id: 'origami.exam.part3',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 3: геометрия бумаги', 'Part 3 exam: the geometry of paper'),
  intro: bi(
    'Экзамен проверяет десятый и одиннадцатый модули: тесселяции и криволинейные складки. В ключевом задании нужно собрать квадратный поворот по готовым складкам, а в задании с узором расставить горы и долины на узоре, которого в уроках не было. Узоры проверяет движок: засчитывается любое назначение, при котором бумага складывается.',
    'The exam checks modules ten and eleven: tessellations and curved creases. The key task is to collapse a square twist along its precreases, and the pattern task asks you to assign mountains and valleys on a pattern the lessons have not shown. The engine checks the patterns: any assignment with which the paper folds is accepted.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    foldTask(
      { id: 'p3-twist', weight: 25, critical: true },
      'twist-tile',
      technique('twist-tile', 'collapse'),
      bi('Плитка с поворотом: собрать по складкам', 'Twist tile: collapse along the creases'),
      bi('На листе уже сделаны все складки квадратного поворота, но бумага ещё плоская. Справа показано, как выглядит собранный поворот. Соберите бумагу по этим складкам так, чтобы центральный квадрат повернулся, а ступеньки легли вокруг него, как на образце.', 'Every crease of a square twist is already made on the sheet, but the paper is still flat. The reference on the right shows the collapsed twist. Collapse the paper along these creases so that the central square turns and the pleats lie round it as in the reference.'),
      ['origami.twist-fold', 'origami.square-twist', 'origami.collapse'],
    ),
    cpTask(miura),
    cpTask(twist),
    {
      id: 'p3-flat3d',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part3.flat-card',
        bi('Вы хотите вклеить сложенную тесселяцию в открытку так, чтобы открытка закрывалась и тесселяция лежала в ней плоско. Какой из узоров курса для этого подойдёт?', 'You want to glue a folded tessellation into a card so that the card closes and the tessellation lies flat inside it. Which pattern of the course suits this?'),
        [bi('Сетка квадратных поворотов.', 'A grid of square twists.'), bi('Сетка поворотов после складывания ложится плоско: её слои сцеплены и держат форму, поэтому её можно прогладить и вклеить.', 'A grid of twists lies flat once folded: its layers interlock and hold their shape, so it can be pressed and glued in.')],
        [
          [bi('Складка Миуры.', 'A Miura fold.'), bi('Складка Миуры остаётся рельефом и пружинит: в закрытой открытке она будет распирать страницы и раскрываться.', 'A Miura fold stays a relief and springs: in a closed card it pushes the pages apart and opens up.')],
          [bi('Бомбочковая тесселяция.', 'A waterbomb tessellation.'), bi('Клетки бомбочковой тесселяции встают пирамидками, и она остаётся объёмной, поэтому плоско не ляжет.', 'The cells of a waterbomb tessellation rise as pyramids, and it stays three-dimensional, so it will not lie flat.')],
          [bi('Гипар.', 'A hypar.'), bi('Гипар сам закручивается в седло: его форма держится как раз на том, что он не лежит плоско.', 'A hypar twists itself into a saddle: its shape rests on the very fact that it does not lie flat.')],
        ],
        ['origami.flat-vs-3d-tessellation', 'origami.tessellation'],
      ),
    },
    pickTask('p3-miura', {
      weight: 10,
      title: bi('Что сделает лист, сложенный по этой схеме', 'What a sheet folded by this diagram does'),
      goal: bi('Поведение сложенного листа выбрано верно.', 'The behaviour of the folded sheet is chosen correctly.'),
      concepts: ['origami.miura-ori'],
      prompt: bi('Лист сложили по этой схеме в пачку. Что произойдёт, если взять пачку за два противоположных угла и потянуть их в стороны?', 'A sheet was folded by this diagram into a pack. What happens if you take the pack by two opposite corners and pull them apart?'),
      figure: dia('origami.model.miura-map', 4),
      options: [
        yes({ text: bi('Весь лист раскроется сразу, одним движением, и так же одним движением сложится обратно.', 'The whole sheet opens at once, in one motion, and folds back in one motion too.') }, bi('Это складка Миуры: складки одного направления идут зигзагом, зигзаг сцепляет все складки, и они работают вместе.', 'This is a Miura fold: the creases of one direction zig-zag, the zig-zag links all the creases, and they work together.')),
        no({ text: bi('Лист раскроется в два приёма: сначала в одном направлении, потом в другом, как дорожная карта.', 'The sheet opens in two stages, first in one direction and then in the other, like a road map.') }, bi('Так раскрывается гармошка, сложенная сначала вдоль, а потом поперёк. В складке Миуры зигзаг связывает оба направления, и лист раскрывается целиком.', 'That is how an accordion folded first lengthwise and then crosswise opens. In a Miura fold the zig-zag links both directions, and the sheet opens as a whole.')),
        no({ text: bi('Пачка не раскроется: слои сцеплены, и бумагу придётся сгибать вне складок.', 'The pack will not open: the layers interlock, and the paper would have to bend away from the creases.') }, bi('Так заперты плоские тесселяции из поворотов. Складку Миуры ценят как раз за то, что она легко раскрывается и снова складывается.', 'That is how flat tessellations of twists are locked. The Miura fold is valued precisely because it opens and folds again easily.')),
      ],
    }),
    {
      id: 'p3-curved',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part3.curved',
        bi('Лист согнули по кривой складке, и обе его половины изогнулись. Если провести пальцем по изогнутой бумаге, через каждую её точку найдётся прямая, которая целиком лежит на поверхности. Почему так?', 'A sheet was folded along a curved crease and both halves curved. Run a finger over the curved paper: through every point there is a straight line lying wholly on the surface. Why?'),
        [bi('Бумага не растягивается и не сжимается, поэтому изгибается только в развёртывающиеся поверхности, а все они составлены из прямых.', 'Paper neither stretches nor shrinks, so it bends only into developable surfaces, and all of them are made of straight lines.'), bi('Поверхность, которую можно получить из листа без разрывов, развёртывающаяся, а такие поверхности линейчатые: через каждую точку проходит прямая образующая.', 'A surface made from a sheet without tearing is developable, and such surfaces are ruled: a straight ruling passes through every point.')],
        [
          [bi('Прямые остаются от складок, которые делали раньше.', 'The straight lines are left by earlier creases.'), bi('Прямые есть и на изогнутом листе без единой складки, например на свёрнутом в трубку.', 'The lines exist on a curved sheet with no creases at all, a sheet rolled into a tube for one.')],
          [bi('Кривая складка всегда даёт часть шара, а на шаре есть прямые.', 'A curved crease always gives part of a sphere, and a sphere has straight lines on it.'), bi('На шаре прямых нет, и из листа шар без растяжения не сложить.', 'A sphere has no straight lines on it, and a sheet cannot make a sphere without stretching.')],
          [bi('Это верно только для толстой бумаги.', 'This holds only for thick paper.'), bi('Свойство следует из того, что бумага не растягивается, и верно для любой бумаги.', 'The property follows from paper not stretching and holds for any paper.')],
        ],
        ['origami.curved-crease', 'origami.ruling', 'origami.developable-surface'],
      ),
    },
    pickTask('p3-hypar', {
      weight: 10,
      title: bi('Узор гиперболического параболоида', 'The pattern of the hyperbolic paraboloid'),
      goal: bi('Выбран узор, который складывается в седло.', 'The pattern that folds into a saddle is chosen.'),
      concepts: ['origami.hypar', 'origami.curved-crease'],
      prompt: bi('Гиперболический параболоид складывают из квадрата, и он закручивается в седло, похожее на чипс. По какому узору складывают такой лист?', 'A hyperbolic paraboloid is folded from a square and twists into a saddle like a crisp. Which pattern is the sheet folded along?'),
      options: [
        yes({ pic: after('origami.model.hypar', 3) }, bi('Вложенные квадраты, которые чередуются горой и долиной, складываются гармошкой, а обе диагонали переводят эту гармошку со стороны на сторону, и лист изгибается в седло.', 'Nested squares alternating mountain and valley pleat like an accordion, and both diagonals carry the accordion from side to side, so the sheet bends into a saddle.')),
        no({ pic: after('origami.model.square-twist', 3) }, bi('Это сетка из одинаковых квадратов. По ней складывают повороты и ступеньки, но без вложенных квадратов и диагоналей седла не будет.', 'This is a grid of equal squares. Twists and pleats are folded along it, but without nested squares and diagonals there is no saddle.')),
        no({ pic: dia('origami.model.concentric-circles', 1) }, bi('Концентрические окружности дают другую модель, волнистое кольцевое седло; гипар складывают по квадратам.', 'Concentric circles give another model, a wavy ring-shaped saddle; the hypar is folded along squares.')),
        no({ pic: dia('origami.model.miura-map', 4) }, bi('Это складка Миуры: она складывается в пачку и раскрывается плоско, а седла не образует.', 'This is a Miura fold: it folds into a pack and opens flat, but makes no saddle.')),
      ],
    }),
    {
      id: 'p3-beyond-frame',
      weight: 10,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part3.beyond-frame',
        bi('Файл в формате FOLD может хранить и узор складок, и сложенную модель, а поле `frame_classes` говорит, что лежит в кадре. Найдите в спецификации формата (https://github.com/edemaine/fold/blob/main/doc/spec.md), какое значение этого поля означает сложенную форму.', 'A FOLD file can hold both the crease pattern and the folded model, and the field `frame_classes` says what the frame contains. Find in the format specification (https://github.com/edemaine/fold/blob/main/doc/spec.md) which value of this field means the folded form.'),
        ['foldedForm', bi('Спецификация перечисляет для `frame_classes` значения creasePattern, foldedForm, graph и linkage; сложенная форма — foldedForm.', 'The specification lists creasePattern, foldedForm, graph and linkage for `frame_classes`; the folded form is foldedForm.')],
        [
          ['creasePattern', bi('creasePattern означает развёрнутый узор складок, а не сложенную модель.', 'creasePattern is the unfolded crease pattern, not the folded model.')],
          ['animation', bi('animation — значение поля `file_classes` всего файла, а не кадра.', 'animation is a value of `file_classes` for the whole file, not of a frame.')],
          ['singleModel', bi('singleModel тоже относится к `file_classes` и говорит, что в файле одна модель.', 'singleModel also belongs to `file_classes` and says the file holds one model.')],
        ],
        ['origami.tessellation'],
      ),
    },
  ],
};
