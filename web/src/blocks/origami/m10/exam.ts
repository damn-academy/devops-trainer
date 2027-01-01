// The exam of module 10 «Тесселяции» (plan §7, module 10, item 8): continue
// a tessellation in fold.cp (critical), predict a step of
// origami.model.square-twist-2x2 (fold.predict), assign the mountains and
// valleys of a square twist (fold.cp, assign), and quiz items on the grid and
// the Miura fold. Every task has variants by `pool` where variants make sense.
//
// Fold tasks go through P14's exam board (R-P14-2, blocks/origami/exams in
// package P14): Exam.inTab mounts the widget `origami.exam-board` with the
// items below (its BoardItem shape: id, title, prompt, fold), the board
// mounts the engine widget of each drawn task in exam mode, and reports the
// facts of one «machine» `paper`: facts.fold[<taskId>] = { solved, score }.
// Each fold task is a task of kind `real` whose one goal reads that fact,
// the same adapter P14 uses (exams/adapter.ts). The fold tasks are kept as the
// typed constant M10_EXAM_FOLD_TASKS as well, so P14 can feed them through its
// own adapter if it prefers.
//
// fold.predict: square-twist-2x2 has five steps (three grid levels, the
// centre diamonds, the collapse); `step: 4` shows the state after the
// diamonds and asks for the result of the collapse.

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId, Exam, ExamTask, Facts } from '../../../core/types';
import { EXAM_ASSIGN, EXAM_COMPLETE, type M10CpTask } from './cp';
import { NB, mcq, model, options } from './kit';
import { dia, pickTask, yes, no } from '../pick-kit';

export const BOARD_WIDGET = 'origami.exam-board';

/** What the learner works on, in the shape of P14's FoldItem for the widgets this exam uses. */
export type M10FoldItem =
  | { widget: 'fold.cp'; task: M10CpTask }
  | { widget: 'fold.predict'; model: string; step: number; count: 1 | 3 }
  | { widget: 'fold.widget'; mount: 'fold.pick'; props: Record<string, unknown> };

export interface M10FoldTask {
  id: string;
  weight: number;
  critical?: boolean;
  pool?: string;
  title: Bi;
  prompt: Bi;
  goal: Bi;
  concepts: ConceptId[];
  fold: M10FoldItem;
}

const completeTask = (t: M10CpTask, n: number): M10FoldTask => ({
  id: `m10-complete-${n}`,
  weight: 35,
  critical: true,
  pool: 'complete',
  title: bi('Продолжить сетку поворотов', 'Continue the grid of twists'),
  prompt: t.prompt,
  goal: bi('Недостающие складки проведены, и угол складывается вместе с остальной сеткой.', 'The missing creases are drawn, and the corner folds together with the rest of the grid.'),
  concepts: ['origami.tessellation', 'origami.square-twist'],
  fold: { widget: 'fold.cp', task: t },
});

export const M10_EXAM_FOLD_TASKS: M10FoldTask[] = [
  ...EXAM_COMPLETE.map(completeTask),
  {
    id: 'm10-assign',
    weight: 15,
    title: bi('Горы и долины квадратного поворота', 'Mountains and valleys of a square twist'),
    prompt: EXAM_ASSIGN.prompt,
    goal: bi('Каждой складке назначена гора или долина, и поворот складывается плоско.', 'Every crease is a mountain or a valley, and the twist folds flat.'),
    concepts: ['origami.square-twist', 'origami.twist-fold'],
    fold: { widget: 'fold.cp', task: EXAM_ASSIGN },
  },
  {
    id: 'm10-predict',
    weight: 20,
    title: bi('Шаг сборки сетки из четырёх поворотов', 'A step in folding the grid of four twists'),
    prompt: bi(
      'На экране лист сетки из четырёх поворотов: сетка 8×8 сложена, и в центре каждого квадрата из четырёх клеток проведён ромб. Следующий шаг складывает лист по всем заготовленным складкам сразу. Выберите, как будет выглядеть лист после этого шага.',
      'The screen shows the sheet of the grid of four twists: the 8×8 grid is folded, and a diamond is drawn at the centre of every four-cell square. The next step collapses the sheet along all the prepared creases at once. Choose what the sheet will look like after this step.',
    ),
    goal: bi('Выбран лист, который получается после шага.', 'The sheet that comes out of the step is chosen.'),
    concepts: ['origami.tessellation', 'origami.square-twist'],
    fold: { widget: 'fold.predict', model: model('square-twist-2x2'), step: 4, count: 1 },
  },
  pickTask('m10-pick-miura', {
    weight: 10,
    pool: 'q-miura',
    title: bi('Какой узор размечен на листе', 'Which pattern the sheet is marked for'),
    goal: bi('Узор на листе узнан верно.', 'The pattern on the sheet is recognised.'),
    concepts: ['origami.miura-ori'],
    prompt: bi('Перед вами размеченный лист, ещё не сложенный. Что из него получится, если сложить его по этим складкам?', 'Here is a marked sheet, not folded yet. What will it become when folded along these creases?'),
    figure: dia(model('miura-map'), 3),
    options: [
      yes({ text: bi('Складка Миуры: лист сложится в пачку и раскроется одним движением, если потянуть за противоположные углы.', 'A Miura fold: the sheet folds into a pack and opens in one motion when you pull opposite corners.') }, bi('Складки одного направления прямые, а другого идут зигзагом и делят лист на одинаковые параллелограммы. Так размечают складку Миуры.', 'The creases of one direction are straight and those of the other zig-zag, dividing the sheet into identical parallelograms. That is how a Miura fold is marked.')),
      no({ text: bi('Сетка квадратных поворотов, которая ляжет плоско.', 'A grid of square twists that lies flat.') }, bi('Для поворотов лист делят на квадратные клетки и добавляют короткие складки вокруг центральных квадратов, а здесь клетки — параллелограммы.', 'For twists the sheet is divided into square cells with short creases round the central squares, while the cells here are parallelograms.')),
      no({ text: bi('Бомбочковая тесселяция с выпуклыми клетками.', 'A waterbomb tessellation with raised cells.') }, bi('В разметке бомбочки у каждой клетки есть диагонали под 45°, а здесь вторая система складок идёт зигзагом.', 'In a waterbomb marking every cell has 45° diagonals, while here the second set of creases zig-zags.')),
    ],
  }) as M10FoldTask,
];

/** The paper's facts as the exam page passes them to a goal without `on`: `{ machines: { paper } }` (the same reading as P14's adapter). */
export function solvedIn(f: Facts, id: string): boolean {
  type Fold = { fold?: Record<string, { solved?: boolean } | undefined> };
  const all = f as unknown as { machines?: Record<string, Fold | undefined> } & Fold;
  const paper = all.machines?.paper ?? (all.fold ? all : undefined);
  return !!paper?.fold?.[id]?.solved;
}

const realTask = (t: M10FoldTask): ExamTask => ({
  id: t.id,
  weight: t.weight,
  ...(t.critical ? { critical: true } : {}),
  ...(t.pool ? { pool: t.pool } : {}),
  kind: 'real',
  real: {
    prompt: bi(`«${t.title.ru}». Это задание выполняется на доске заданий выше, в карточке с тем же названием.`, `“${t.title.en}”. This task is done on the task board above, in the card of the same name.`),
    concepts: t.concepts,
    goals: [{ id: 'solved', label: t.goal, check: { when: (f: Facts) => solvedIn(f, t.id) } }],
  },
});

// ── quiz items of the exam ─────────────────────────────────────────────────

const QUIZ_TASKS: ExamTask[] = [
  {
    id: 'm10-q-grid-a',
    weight: 10,
    pool: 'q-grid',
    kind: 'quiz',
    item: mcq(
      'origami.q.m10-exam-grid-a',
      bi(
        'Сетку на 64 деления складывают на листе со стороной 25' + NB + 'см. Каждая складка ошибается не больше чем на полмиллиметра. При каком способе последняя полоса скорее всего выйдет заметно шире или уже остальных?',
        'A 64-division grid is folded on a sheet with a 25' + NB + 'cm side. Each fold is off by no more than half a millimetre. With which method is the last strip most likely to come out noticeably wider or narrower than the rest?',
      ),
      options(
        [bi('Если каждую складку отмерять от предыдущей.', 'If every crease is measured from the previous one.'), bi('Ошибки 63 складок складываются, и всё накопленное достаётся последней полосе.', 'The errors of 63 creases add up, and everything accumulated lands on the last strip.')],
        [bi('Если делить лист пополам уровень за уровнем.', 'If the sheet is halved level by level.'), bi('При делении пополам каждая складка опирается на две готовые, и ошибка не накапливается к краю.', 'When halving, every crease rests on two finished ones, and the error does not pile up towards the edge.')],
        [bi('Одинаково при обоих способах.', 'Equally with both methods.'), bi('Ошибка одной складки одинакова, но при отмеривании она переходит на все следующие складки, а при делении пополам нет.', 'The error of one fold is the same, but when measuring it passes on to all later creases, and when halving it does not.')],
      ),
      ['origami.grid'],
      bi('Отмеривание складывает ошибки, деление пополам держит их у каждой складки на уровне ошибки нескольких складок.', 'Measuring adds the errors up; halving keeps each crease’s error at the level of a few folds.'),
    ),
  },
  {
    id: 'm10-q-grid-b',
    weight: 10,
    pool: 'q-grid',
    kind: 'quiz',
    item: mcq(
      'origami.q.m10-exam-grid-b',
      bi(
        'Схема просит сетку 24×24. Как сложить её, не измеряя ничего линейкой?',
        'A diagram asks for a 24×24 grid. How do you fold it without measuring anything with a ruler?',
      ),
      options(
        [bi('Разделить сторону на трети способом Хаги, а потом трижды делить пополам.', 'Divide the side into thirds by the Haga method, then halve three times.'), bi('3 × 2 × 2 × 2 = 24, и каждое деление пополам опирается на готовые складки.', '3 × 2 × 2 × 2 = 24, and every halving rests on finished creases.')],
        [bi('Делить пополам, пока не получится 24.', 'Keep halving until you reach 24.'), bi('Деление пополам даёт только степени двойки, 16 или 32, а 24 среди них нет.', 'Halving gives only powers of two, 16 or 32, and 24 is not among them.')],
        [bi('Отмерить на глаз одну двадцать четвёртую и откладывать её от края раз за разом.', 'Judge one twenty-fourth by eye and lay it off from the edge again and again.'), bi('Ошибка глазомера перейдёт на все 23 складки и накопится к дальнему краю.', 'The error of the eye passes on to all 23 creases and piles up towards the far edge.')],
      ),
      ['origami.grid', 'origami.haga-thirds'],
      bi('Сетки, не равные степени двойки, начинают с третей Хаги, а дальше делят пополам.', 'Grids that are not powers of two start from Haga thirds and are then halved.'),
    ),
  },
  {
    id: 'm10-q-miura-b',
    weight: 10,
    pool: 'q-miura',
    kind: 'quiz',
    item: mcq(
      'origami.q.m10-exam-miura-b',
      bi('На чертеже складки Миуры одна зигзагообразная складка — гора. Чем будет соседняя зигзагообразная складка?', 'On a drawing of the Miura fold, one zigzag crease is a mountain. What will the neighbouring zigzag crease be?'),
      options(
        [bi('Целиком долиной.', 'All valley.'), bi('Каждый зигзаг целиком гора или целиком долина, и зигзаги чередуются.', 'Each zigzag is all mountain or all valley, and the zigzags alternate.')],
        [bi('Тоже целиком горой.', 'All mountain too.'), bi('Два соседних зигзага-горы не дали бы листу сложиться гармошкой между ними.', 'Two neighbouring mountain zigzags would not let the sheet fold like an accordion between them.')],
        [bi('Горой и долиной по очереди вдоль своей длины.', 'Mountain and valley in turn along its length.'), bi('Так чередуются прямые складки, а зигзагообразные одинаковы по всей длине.', 'That is how the straight creases alternate, while the zigzag ones stay the same along their length.')],
      ),
      ['origami.miura-ori'],
      bi('Зигзаги чередуют гору и долину от складки к складке, а прямые складки чередуют их по длине.', 'Zigzags alternate mountain and valley from crease to crease, while straight creases alternate them along their length.'),
    ),
  },

  // Beyond the course: the corner of a twist read with Maekawa's theorem, which module 12 teaches.
  {
    id: 'm10-q-beyond-a',
    weight: 10,
    pool: 'q-beyond',
    beyond: true,
    kind: 'quiz',
    item: mcq(
      'origami.q.m10-exam-beyond-a',
      bi(
        'Вы развернули сложенный квадратный поворот. В каждом углу центрального ромба сходятся четыре складки: две стороны ромба и две линии ступеньки, и обе стороны ромба — долины. Какими должны быть две линии ступеньки, чтобы этот угол лежал плоско?',
        'You have unfolded a folded square twist. Four creases meet at each corner of the central diamond: two sides of the diamond and the two lines of a pleat, and both sides of the diamond are valleys. What must the two lines of the pleat be for this corner to lie flat?',
      ),
      options(
        [bi('Одна гора и одна долина.', 'One mountain and one valley.'), bi('Тогда в углу три долины и одна гора: число гор и долин в плоской вершине различается на два.', 'Then the corner has three valleys and one mountain: in a flat vertex the numbers of mountains and valleys differ by two.')],
        [bi('Обе горы, чтобы уравновесить две долины.', 'Both mountains, to balance the two valleys.'), bi('Две горы и две долины не складываются плоско: в плоской вершине гор и долин не может быть поровну.', 'Two mountains and two valleys do not fold flat: a flat vertex cannot have equal numbers of mountains and valleys.')],
        [bi('Обе долины.', 'Both valleys.'), bi('Четыре долины свернули бы угол в конус, а не уложили бы его плоско.', 'Four valleys would roll the corner into a cone instead of laying it flat.')],
      ),
      ['origami.square-twist'],
      bi(
        'Теорема Маэкавы, которую разбирает модуль 12, говорит, что в каждой вершине, которая складывается плоско, число гор и число долин различаются на два. В углу поворота четыре складки, поэтому их три одного вида и одна другого.',
        'Maekawa’s theorem, which module 12 covers, says that at every vertex that folds flat the numbers of mountains and valleys differ by exactly two. A corner of a twist has four creases, so three are of one kind and one of the other.',
      ),
    ),
  },
  {
    id: 'm10-q-beyond-b',
    weight: 10,
    pool: 'q-beyond',
    beyond: true,
    kind: 'quiz',
    item: mcq(
      'origami.q.m10-exam-beyond-b',
      bi(
        'Вы развернули сложенный шестиугольный поворот и смотрите на один угол центрального шестиугольника. В нём сходятся две стороны шестиугольника и две линии ступеньки, всего четыре складки. Сколько среди них гор, если сторон-гор нет?',
        'You have unfolded a folded hexagon twist and look at one corner of the central hexagon. Two sides of the hexagon and the two lines of a pleat meet there, four creases in all. How many of them are mountains if neither side is a mountain?',
      ),
      options(
        [bi('Одна.', 'One.'), bi('Одна гора и три долины: в плоской вершине гор и долин всегда на два больше одних, чем других.', 'One mountain and three valleys: in a flat vertex one kind always outnumbers the other by two.')],
        [bi('Две.', 'Two.'), bi('Тогда гор и долин было бы поровну, и угол не лёг бы плоско.', 'Then mountains and valleys would be equal in number, and the corner would not lie flat.')],
        [bi('Ни одной.', 'None.'), bi('Четыре долины в одной точке не складываются плоско.', 'Four valleys at one point do not fold flat.')],
      ),
      ['origami.twist-fold'],
      bi(
        'Это та же теорема Маэкавы из модуля 12: у вершины, которая складывается плоско, гор и долин на два больше одних, чем других, и форма центральной фигуры поворота на это не влияет.',
        'This is again Maekawa’s theorem from module 12: at a vertex that folds flat one kind outnumbers the other by two, and the shape of the twist’s centre does not change that.',
      ),
    ),
  },
];

const HOW: Bi[] = [
  bi(
    'Каждое задание со складками находится на доске заданий над списком: там его условие, лист и кнопки движка. Проводите складки, отменяйте и начинайте заново сколько угодно раз.',
    'Every crease task is on the task board above the list: its statement, the sheet and the engine’s controls. Draw creases, undo and start again as often as you like.',
  ),
  bi(
    'Засчитывается состояние бумаги, а не последовательность действий: любое решение, при котором лист складывается, засчитано. Как только оно найдено, в карточке задания ниже появляется отметка.',
    'The state of the paper counts, not the sequence of moves: any solution with which the sheet folds is accepted. As soon as one is found, the task’s card below is marked.',
  ),
  bi('В задании «шаг сборки» засчитывается первый выбранный ответ, поэтому выбирайте, когда уверены.', 'In the folding-step task the first answer chosen counts, so choose when you are sure.'),
];

export const M10_EXAM: Exam = {
  id: 'origami.exam.m10',
  block: 'origami',
  title: bi('Экзамен модуля 10: тесселяции', 'Module 10 exam: tessellations'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы продолжить тесселяцию из квадратных поворотов, расставить горы и долины поворота и предсказать, что получится на шаге сборки, а также задаёт два вопроса о сетке и складке Миуры и один вопрос за пределами модуля, об угле поворота. Главное задание — продолжить сетку поворотов: без него экзамен не засчитывается. Экзамен засчитан при 70 баллах из 100, подсказок нет, а пересдача с другим вариантом открывается через сутки.',
    'The exam checks that you can continue a tessellation of square twists, assign the mountains and valleys of a twist and predict what comes out of a folding step, and asks two questions about the grid and the Miura fold and one question beyond the module, about the corner of a twist. The main task is to continue the grid of twists: the exam does not pass without it. The exam passes with 70 points of 100, there are no hints, and a retake with another variant opens after a day.',
  ),
  minutes: 30,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: [],
  tasks: [...M10_EXAM_FOLD_TASKS.map(realTask), ...QUIZ_TASKS],
  inTab: {
    widget: BOARD_WIDGET,
    props: { items: M10_EXAM_FOLD_TASKS.map(({ id, title, prompt, fold }) => ({ id, title, prompt, fold })) },
    how: HOW,
  },
};
