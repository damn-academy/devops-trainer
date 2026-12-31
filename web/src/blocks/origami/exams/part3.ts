// Exam of part 3 «Геометрия бумаги» (modules 10–11). The critical task is to
// collapse a square twist from its precreases; then assigning mountains and
// valleys on a tessellation pattern the course has not shown, the Miura fold,
// flat and 3D tessellations, curved paper and the hypar, and a task beyond
// the course in the FOLD specification.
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
        'origami.exam.part3.flat3d',
        bi('Две тесселяции сложены из одинаковых квадратов бумаги. Первую можно положить под стекло, а вторую нельзя. Что отличает объёмную тесселяцию от плоской?', 'Two tessellations are folded from the same squares of paper. The first can be put under glass, the second cannot. What tells a 3D tessellation from a flat one?'),
        [bi('Сложенная объёмная тесселяция не ложится плоско: её грани стоят под углом друг к другу, и рельеф держится на складках.', 'A folded 3D tessellation does not lie flat: its faces stand at angles to one another and the relief is held by the creases.'), bi('Плоская тесселяция после складывания лежит плоско, как отдельный слой, а объёмная образует рельеф.', 'A flat tessellation lies flat after folding, like a single layer, while a 3D one forms a relief.')],
        [
          [bi('Объёмную тесселяцию складывают из нескольких листов.', 'A 3D tessellation is folded from several sheets.'), bi('Обе тесселяции складывают из одного листа; рельеф даёт узор складок, а не число листов.', 'Both are folded from one sheet; the relief comes from the crease pattern, not the number of sheets.')],
          [bi('У объёмной тесселяции сетка треугольная, а у плоской квадратная.', 'A 3D tessellation has a triangular grid and a flat one a square grid.'), bi('На обеих сетках бывают и плоские, и объёмные тесселяции; сетка не решает, ляжет ли узор плоско.', 'Both grids give flat and 3D tessellations; the grid does not decide whether a pattern lies flat.')],
          [bi('Объёмную тесселяцию складывают мокрой.', 'A 3D tessellation is folded wet.'), bi('Мокрое складывание помогает лепить форму, но объём тесселяции задают складки, а не влага.', 'Wet folding helps shape, but the relief of a tessellation comes from the creases, not from water.')],
        ],
        ['origami.flat-vs-3d-tessellation', 'origami.tessellation'],
      ),
    },
    {
      id: 'p3-miura',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part3.miura',
        bi('Складка Миуры похожа на гармошку, сложенную в двух направлениях. Чем она отличается от простой гармошки, сложенной сначала вдоль, а потом поперёк?', 'A Miura fold looks like an accordion folded in two directions. How does it differ from a plain accordion folded first lengthwise and then crosswise?'),
        [bi('Складки одного направления идут зигзагом, поэтому весь лист складывается и раскрывается одним движением, если потянуть за противоположные края.', 'The creases of one direction zig-zag, so the whole sheet folds and opens in one motion when you pull opposite edges.'), bi('Зигзаг сцепляет слои: все складки работают вместе, и лист раскрывается целиком, а не по очереди в двух направлениях.', 'The zig-zag links the layers: all creases work together and the sheet opens as a whole, not in two directions in turn.')],
        [
          [bi('В складке Миуры нет гор, только долины.', 'A Miura fold has no mountains, only valleys.'), bi('Плоско сложить лист одними долинами нельзя; в складке Миуры чередуются горы и долины.', 'A sheet cannot fold flat with valleys only; the Miura fold alternates mountains and valleys.')],
          [bi('Складку Миуры нельзя развернуть обратно в плоский лист.', 'A Miura fold cannot be opened back into a flat sheet.'), bi('Её ценят как раз за то, что она легко раскрывается в плоскость и снова складывается.', 'It is valued exactly because it opens flat easily and folds again.')],
          [bi('Складка Миуры складывается только из прямоугольного листа с отношением сторон 1 : 2.', 'A Miura fold works only on a rectangle with sides 1 : 2.'), bi('Узор Миуры строят на листе любой формы: важны параллелограммы узора, а не пропорции листа.', 'The Miura pattern can be drawn on a sheet of any shape: the parallelograms matter, not the proportions of the sheet.')],
        ],
        ['origami.miura-ori'],
      ),
    },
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
    {
      id: 'p3-hypar',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part3.hypar',
        bi('Гиперболический параболоид складывают из квадрата и получают седло, похожее на чипс. Какой узор складок для этого делают?', 'A hyperbolic paraboloid is folded from a square and becomes a saddle like a crisp. Which crease pattern does it use?'),
        [bi('Концентрические квадраты, в которых горы и долины чередуются, и обе диагонали листа.', 'Concentric squares with alternating mountains and valleys, and both diagonals of the sheet.'), bi('Чередующиеся концентрические квадраты складываются гармошкой, а диагонали позволяют гармошке изогнуться в седло.', 'The alternating concentric squares pleat like an accordion, and the diagonals let the accordion bend into a saddle.')],
        [
          [bi('Сетка из одинаковых квадратов, все складки долиной.', 'A grid of equal squares, all valleys.'), bi('Одни долины не складываются в гармошку, а без концентрических квадратов седла не будет.', 'Valleys alone do not pleat, and without concentric squares there is no saddle.')],
          [bi('Концентрические круги без диагоналей.', 'Concentric circles without diagonals.'), bi('Концентрические круги дают другую модель, кольцевое седло; гиперпараболоид складывают по квадратам.', 'Concentric circles give another model, a ring-shaped saddle; the hypar is folded along squares.')],
          [bi('Узор Миуры, сложенный наполовину.', 'A Miura pattern folded halfway.'), bi('Узор Миуры раскрывается плоско и седла не образует.', 'A Miura pattern opens flat and makes no saddle.')],
        ],
        ['origami.hypar', 'origami.curved-crease'],
      ),
    },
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
