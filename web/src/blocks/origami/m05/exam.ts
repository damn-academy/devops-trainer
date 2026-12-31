// The exam of module 5 «Техника: точность, утапливание, сложные приёмы».
// Quiz tasks only: a virtual fold task cannot be an exam task yet
// (requests.md, P3 item 5). The open sink question is critical; the sink,
// error-chain, thirds and pleat questions have two variants each (pools), so
// a retake after 24 hours gets another variant. A pool counts once, and the
// weights sum to 100; the pass mark is 70 and the critical task.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { options } from './shared';

const item = (id: string, prompt: Bi, opts: ReturnType<typeof options>, concepts: string[]): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, concepts });

// ── the open sink (critical) ──

const sinkA: ExamTask = {
  id: 'sink-a',
  weight: 25,
  critical: true,
  pool: 'sink',
  kind: 'quiz',
  item: item(
    'origami.x.m05-sink-a',
    bi(
      'Вы утапливаете верхушку предварительной формы открытым утапливанием. Опорная складка уже сделана, и форма раскрыта почти до плоского листа. Что делать дальше?',
      'You are sinking the tip of a preliminary base with an open sink. The reference crease is made, and the form is opened almost to a flat sheet. What next?',
    ),
    options(
      [bi('Переделать квадратную рамку вокруг центра в гору, надавить на центр и сложить форму обратно.', 'Turn the square frame around the centre into a mountain, press on the centre and fold the form back.'), bi('Рамка-гора задаёт край, по которому центр уходит внутрь, а складки внутри рамки меняют направление, и слои ложатся плоско.', 'The mountain frame sets the edge along which the centre goes inside, the creases inside the frame change direction, and the layers lie flat.')],
      [bi('Сложить форму обратно и загнуть верхушку долиной вниз.', 'Fold the form back and valley-fold the tip down.'), bi('Так получится обычная долина: верхушка ляжет поверх передних слоёв и останется снаружи.', 'That gives an ordinary valley: the tip lies over the front layers and stays outside.')],
      [bi('Вдавить вершину внутрь, не меняя направления ни одной складки.', 'Push the tip inside without changing the direction of any crease.'), bi('Без рамки-горы бумаге некуда уйти внутрь: форма сомнётся, а вершина не ляжет между слоями.', 'Without the mountain frame the paper has nowhere to go inside: the form crumples, and the tip does not lie between the layers.')],
    ),
    ['origami.open-sink'],
  ),
};

const sinkB: ExamTask = {
  id: 'sink-b',
  weight: 25,
  critical: true,
  pool: 'sink',
  kind: 'quiz',
  item: item(
    'origami.x.m05-sink-b',
    bi(
      'В схеме сказано утопить верхушку формы. Слои под ней ничем не заперты, и форму можно раскрыть. Какой вид утапливания выбрать и почему?',
      'The diagram says to sink the tip of the form. The layers under it are not locked by anything, and the form can be opened. Which kind of sink do you choose and why?',
    ),
    options(
      [bi('Открытое: форму можно раскрыть, переделать складки и сложить обратно, не изгибая граней.', 'Open: the form can be opened, the creases reworked and the form folded back without bending the faces.'), bi('Закрытое утапливание нужно только тогда, когда раскрыть форму нельзя: оно труднее и требует на время изгибать бумагу.', 'A closed sink is needed only when the form cannot be opened: it is harder and needs the paper to bend for a while.')],
      [bi('Закрытое, потому что оно аккуратнее снаружи.', 'Closed, because it looks neater from outside.'), bi('Снаружи оба вида выглядят одинаково, различаются слои внутри. Закрытое выбирают, только когда раскрыть форму нельзя.', 'From outside both kinds look the same; the layers inside differ. The closed kind is chosen only when the form cannot be opened.')],
      [bi('Любое: результат одинаковый внутри и снаружи.', 'Either: the result is the same inside and out.'), bi('Внутри они различаются: в закрытом утапливании вершина выворачивается, и слои лежат иначе.', 'Inside they differ: in a closed sink the tip turns inside out, and the layers lie differently.')],
    ),
    ['origami.open-sink', 'origami.closed-sink'],
  ),
};

// ── the error chain ──

const chainTask = (id: string, parts: number, mm: string, total: string, wrong1: string): ExamTask => ({
  id,
  weight: 20,
  pool: 'chain',
  kind: 'quiz',
  item: item(
    `origami.x.m05-${id}`,
    bi(
      `Полоску делят на ${parts} равных частей: первую часть отмерили на ${mm}\u00a0мм шире, а каждую следующую складку клали на предыдущую. Насколько короче остальных выйдет последняя часть?`,
      `A strip is divided into ${parts} equal parts: the first part was measured ${mm.replace(',', '.')}\u00a0mm too wide, and each next fold was laid onto the previous one. How much shorter than the others will the last part be?`,
    ),
    options(
      [bi(`На ${total}\u00a0мм.`, `By ${total.replace(',', '.')}\u00a0mm.`), bi(`Все части, кроме последней, повторили лишние ${mm}\u00a0мм, и эта ширина отнята у последней: ${parts - 1} × ${mm} = ${total}\u00a0мм.`, `Every part but the last repeated the extra ${mm.replace(',', '.')}\u00a0mm, and that width is taken from the last one: ${parts - 1} × ${mm.replace(',', '.')} = ${total.replace(',', '.')}\u00a0mm.`)],
      [bi(`На ${mm}\u00a0мм.`, `By ${mm.replace(',', '.')}\u00a0mm.`), bi('Так было бы, если бы ошибся только первый отрезок, но в цепочке каждая складка копирует ширину предыдущей.', 'That would be so if only the first part were wrong, but in a chain each fold copies the width of the previous one.')],
      [bi(`На ${wrong1}\u00a0мм.`, `By ${wrong1.replace(',', '.')}\u00a0mm.`), bi('Лишнюю ширину повторили все части, кроме последней, поэтому множитель на единицу меньше числа частей.', 'All the parts but the last repeated the extra width, so the factor is one less than the number of parts.')],
    ),
    ['origami.accuracy'],
  ),
});

// ── Haga thirds ──

const thirdsA: ExamTask = {
  id: 'thirds-a',
  weight: 15,
  pool: 'thirds',
  kind: 'quiz',
  item: item(
    'origami.x.m05-thirds-a',
    bi(
      'Нужно разделить сторону квадрата со стороной 21\u00a0см на три полосы без линейки. Какую складку сделать первой?',
      'You need to divide the side of a 21\u00a0cm square into three strips without a ruler. Which fold do you make first?',
    ),
    options(
      [bi('Положить нижний угол на середину верхней стороны: загнутый край отметит треть на соседней стороне.', 'Lay a bottom corner on the midpoint of the top side: the folded edge marks a third on the neighbouring side.'), bi('Это способ Хаги, и он точен для любого размера листа, в том числе для 21\u00a0см.', 'This is Haga’s way, and it is exact for any size of sheet, 21\u00a0cm included.')],
      [bi('Сложить лист пополам, а потом половину ещё раз пополам.', 'Fold the sheet in half, then the half in half again.'), bi('Деление пополам даёт половины и четверти, а треть так не получить.', 'Halving gives halves and quarters, and a third cannot be reached that way.')],
      [bi('Свернуть лист в трубочку из трёх слоёв и подровнять на глаз.', 'Roll the sheet into a tube of three layers and adjust by eye.'), bi('Так можно получить приблизительную треть, но ошибка зависит от руки, а складка по Хаге опирается на точки листа.', 'This gives an approximate third, but the error depends on the hand, while Haga’s fold rests on points of the sheet.')],
    ),
    ['origami.haga-thirds'],
  ),
};

const thirdsB: ExamTask = {
  id: 'thirds-b',
  weight: 15,
  pool: 'thirds',
  kind: 'quiz',
  item: item(
    'origami.x.m05-thirds-b',
    bi(
      'У квадрата со стороной 15\u00a0см левый нижний угол положили на середину верхней стороны. На какой высоте от нижнего края загнутый край пересечёт правую сторону?',
      'The bottom left corner of a 15\u00a0cm square was laid on the midpoint of the top side. At what height above the bottom edge does the folded edge cross the right side?',
    ),
    options(
      [bi('5\u00a0см.', '5\u00a0cm.'), bi('По первой теореме Хаги точка лежит на трети стороны: 15 / 3 = 5\u00a0см.', 'By Haga’s first theorem the point lies at a third of the side: 15 / 3 = 5\u00a0cm.')],
      [bi('7,5\u00a0см.', '7.5\u00a0cm.'), bi('Это середина стороны, а загнутый край пересекает её ниже, на трети.', 'This is the middle of the side, but the folded edge crosses lower, at a third.')],
      [bi('3,75\u00a0см.', '3.75\u00a0cm.'), bi('Это четверть стороны, а точка Хаги лежит выше, на трети.', 'This is a quarter of the side, while Haga’s point lies higher, at a third.')],
    ),
    ['origami.haga-thirds'],
  ),
};

// ── single questions ──

const closed: ExamTask = {
  id: 'closed',
  weight: 15,
  kind: 'quiz',
  item: item(
    'origami.x.m05-closed',
    bi(
      'Верхушку формы нужно утопить, но слои под ней уже заперты другими складками, и раскрыть форму нельзя. Что произойдёт с бумагой при закрытом утапливании?',
      'The tip of a form must be sunk, but the layers under it are already locked by other folds, and the form cannot be opened. What happens to the paper in a closed sink?',
    ),
    options(
      [bi('Вершина уйдёт внутрь и вывернется в кармане, а грани придётся на время слегка изогнуть.', 'The tip goes inside and turns inside out in its pocket, and the faces have to bend slightly for a while.'), bi('Поэтому плеер показывает этот шаг переходом кадров: непрерывной анимации с плоскими гранями для него нет.', 'That is why the player shows this step as a crossfade of frames: no continuous animation with flat faces exists for it.')],
      [bi('Вершина ляжет поверх передних слоёв, как при долине.', 'The tip lies over the front layers, as with a valley.'), bi('Так ведёт себя долина, а утапливание прячет вершину внутрь.', 'That is how a valley behaves, while a sink hides the tip inside.')],
      [bi('Без раскрытия формы утопить вершину невозможно.', 'Sinking without opening the form is impossible.'), bi('Возможно: так и устроено закрытое утапливание, только бумагу приходится изгибать.', 'It is possible: this is what a closed sink is, only the paper has to bend.')],
    ),
    ['origami.closed-sink'],
  ),
};

const rabbit: ExamTask = {
  id: 'rabbit',
  weight: 15,
  kind: 'quiz',
  item: item(
    'origami.x.m05-rabbit',
    bi(
      'Вы складываете заячье ухо на остроугольном клапане, и три складки не сходятся в одной точке: между ними маленький треугольник. В чём ошибка?',
      'You fold a rabbit ear on an acute flap, and the three folds do not meet at one point: a small triangle lies between them. What is the mistake?',
    ),
    options(
      [bi('Складки легли не по биссектрисам: сторону угла положили на соседнюю неточно.', 'The folds did not follow the bisectors: a side of an angle was laid on its neighbour inaccurately.'), bi('Биссектрисы любого треугольника пересекаются в одной точке, поэтому зазор означает, что хотя бы одна складка ушла с биссектрисы.', 'The bisectors of any triangle cross at one point, so a gap means at least one fold went off its bisector.')],
      [bi('Заячье ухо сходится только на прямоугольном треугольнике.', 'A rabbit ear only meets on a right triangle.'), bi('Биссектрисы пересекаются в одной точке у любого треугольника, и форма клапана здесь ни при чём.', 'Bisectors meet at one point in any triangle, and the shape of the flap has nothing to do with it.')],
      [bi('Бумага слишком тонкая.', 'The paper is too thin.'), bi('Толщина бумаги даёт доли миллиметра, а заметный треугольник получается из неточной складки.', 'Paper thickness gives fractions of a millimetre, while a visible triangle comes from an inaccurate fold.')],
    ),
    ['origami.rabbit-ear'],
  ),
};

// ── the pleat ──

const pleatTask = (id: string, length: string, width: string, result: string, wrong: string): ExamTask => ({
  id,
  weight: 10,
  pool: 'pleat',
  kind: 'quiz',
  item: item(
    `origami.x.m05-${id}`,
    bi(
      `На полоске длиной ${length}\u00a0см сложили ступеньку шириной ${width}\u00a0см, то есть долину и гору на этом расстоянии друг от друга. Какой длины стала полоска?`,
      `A ${width.replace(',', '.')}\u00a0cm pleat was folded on a ${length.replace(',', '.')}\u00a0cm strip, that is, a valley and a mountain that far apart. How long is the strip now?`,
    ),
    options(
      [bi(`${result}\u00a0см.`, `${result.replace(',', '.')}\u00a0cm.`), bi('Под верхним слоем ступеньки прячутся две полосы её ширины, поэтому полоска укорачивается на две ширины.', 'Two strips of the pleat’s width hide under its top layer, so the strip gets shorter by two widths.')],
      [bi(`${wrong}\u00a0см.`, `${wrong.replace(',', '.')}\u00a0cm.`), bi('Так было бы, если бы пряталась одна полоса, а ступенька прячет зигзаг из двух.', 'That would be so if one strip were hidden, but a pleat hides a zigzag of two.')],
      [bi(`${length}\u00a0см.`, `${length.replace(',', '.')}\u00a0cm.`), bi('Ступенька не трогает края, но прячет часть бумаги посередине, и концы сближаются.', 'A pleat leaves the edges alone but hides some paper in the middle, and the ends move closer together.')],
    ),
    ['origami.pleat'],
  ),
});

export const M05_EXAM: Exam = {
  id: 'origami.exam.m05',
  block: 'origami',
  title: bi('Экзамен модуля 5: техника', 'Module 5 exam: technique'),
  intro: bi(
    'Шесть вопросов о приёмах модуля и о том, откуда берётся ошибка. Экзамен засчитан, если вы набрали 70\u00a0% баллов и ответили на обязательный вопрос об открытом утапливании. Пересдать можно через 24 часа, и тогда часть вопросов будет в другом варианте.',
    'Six questions on the module’s moves and on where error comes from. The exam passes if you score 70\u00a0% and answer the required question on the open sink. You can retake it after 24 hours, and some questions will then come in another variant.',
  ),
  story: bi(
    'Вы готовите к выставке модели, в которых встречаются все приёмы модуля: лилию, у которой лепестки должны выйти одинаковыми, рака с клешнями и лапами и коробку, разделённую на три отделения. Каждый вопрос экзамена — это место в одной из этих моделей, где легко ошибиться.',
    'You are preparing models for an exhibition that use every move of the module: a lily whose petals must come out equal, a crab with claws and legs, and a box divided into three compartments. Each exam question is a place in one of these models where it is easy to go wrong.',
  ),
  minutes: 15,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: [],
  tasks: [
    sinkA,
    sinkB,
    chainTask('chain-a', 16, '0,5', '7,5', '8'),
    chainTask('chain-b', 6, '1,5', '7,5', '9'),
    thirdsA,
    thirdsB,
    closed,
    rabbit,
    pleatTask('pleat-a', '30', '2,5', '25', '27,5'),
    pleatTask('pleat-b', '24', '1,5', '21', '22,5'),
  ],
};
