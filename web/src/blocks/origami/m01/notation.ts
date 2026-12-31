// Lesson 2 of module 1 «Как читать схему» (plan §7, module 1, lesson 2).
// The Yoshizawa–Randlett notation: lines, arrows, turn over, rotate, the
// anatomy of a step (before, action, after). The live model «Знак и
// движение» is the player of the dog face in watch mode: the symbol of the
// step beside the motion in 3D. The questions are engine pictures.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, WidgetSection } from '../../../core/types';
import { foldUnfold, mountain, rotate, turnOver, valley } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';
import { BLOCK, learn, predict, text } from './kit';
import { S1, src } from './sources';

/** Lesson 2 asks with engine pictures (fold.pick, fold.predict) after the learner has watched a model fold. */
export const NOTATION_QUIZ: QuizItem[] = [];

const DOG = 'origami.model.dog-face';
const DIAG = L.through(P.paper(1, 0), P.paper(0, 1));
const CORNER = L.through(P.paper(0.5, 1), P.paper(1, 0.5));
const w = (id: string, widget: string, props: unknown, step: WidgetSection['step']): WidgetSection => ({ id, kind: 'widget', widget, step, props });

export const notation: Lesson = {
  id: 'origami.notation',
  block: BLOCK,
  title: bi('Как читать схему', 'How to read a diagram'),
  summary: bi(
    'Схемы оригами по всему миру рисуют одними и теми же знаками, которые предложил Акира Ёсидзава в 1954 году и описал Сэмюэл Рэндлетт в 1961 году. Пунктир показывает сгиб долиной, штрих с точками обозначает сгиб горой, наконечник стрелки указывает направление движения, а каждый следующий рисунок показывает результат предыдущего шага.',
    'Origami diagrams all over the world are drawn with the same symbols, proposed by Akira Yoshizawa in 1954 and described by Samuel Randlett in 1961. A dashed line shows a valley fold, a dash-dot line shows a mountain fold, the arrowhead shows the direction of the movement, and each drawing shows the result of the step before it.',
  ),
  introduces: ['origami.notation', 'origami.arrow-valley', 'origami.arrow-mountain', 'origami.turn-over', 'origami.rotate', 'origami.diagram-step', 'origami.precrease'],
  uses: ['origami.valley', 'origami.mountain', 'origami.crease'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.yrSystem, S1.yoshizawa], [S1.ruYoshizawa, S1.yrSystem, S1.yoshizawa]),
  sections: [
    text(
      'hook',
      'Японский мастер, американский автор и школьник из Бразилии рисуют схему журавля одними и теми же значками, и каждый из них поймёт схему другого, не зная его языка. Так получилось потому, что в 1954 году Акира Ёсидзава опубликовал книгу «Новое искусство оригами» с системой знаков: пунктир для одного сгиба, пунктир с точками для другого, стрелки для движения. Сэмюэл Рэндлетт и Роберт Харбин добавили к ней несколько знаков, например поворот и увеличение, и в 1961 году Рэндлетт описал систему в книге «Искусство оригами». С тех пор её называют системой Ёсидзавы — Рэндлетта, и почти все схемы мира, включая схемы этого курса, нарисованы по ней.\n\nДо неё схемы были загадкой. В первой книге об оригами, «Сэмбадзуру ориката» 1797 года, рисунки часто показывали только готовую модель, и читатель сам догадывался, как к ней прийти. В этом уроке вы выучите знаки, которые понадобятся в первых модулях, и проверите себя: по значку на схеме выберете, какой станет бумага.',
      'A Japanese master, an American author and a schoolchild in Brazil draw a crane diagram with the same symbols, and each of them can read the others’ diagrams without knowing their language. It came about because in 1954 Akira Yoshizawa published the book *New Origami Art* with a system of symbols: a dashed line for one fold, a dashed line with dots for the other, arrows for movement. Samuel Randlett and Robert Harbin added several symbols to it, rotate and zoom among them, and in 1961 Randlett described the system in his book *The Art of Origami*. Since then it has been called the Yoshizawa–Randlett system, and almost every diagram in the world, including those of this course, is drawn in it.\n\nBefore it, diagrams were puzzles. In the first origami book, *Senbazuru Orikata* of 1797, the drawings often showed only the finished model, and readers had to guess how to get there. In this lesson you will learn the symbols you need in the first modules and test yourself: from a symbol in a diagram you will pick what the paper becomes.',
      'hook',
    ),
    text(
      'lines',
      'Систему знаков, которой рисуют схемы, называют [[origami.notation|нотацией Ёсидзавы — Рэндлетта]]. В ней всего несколько видов линий. Толстой сплошной линией на схемах рисуют край бумаги. Линия из одинаковых штрихов обозначает сгиб долиной, который нужно сделать на этом шаге. Линия, где после каждого штриха стоят две точки, обозначает сгиб горой. Тонкая сплошная линия внутри листа — линия сгиба, сделанного раньше: её не нужно складывать, она подсказывает, где лист уже сгибался. Точками рисуют то, что скрыто за слоями бумаги, но об этом знаке речь пойдёт в следующем модуле.\n\nЧтобы не перепутать сгиб долиной и сгиб горой, удобно запомнить, что у линии сгиба горой есть «вершинки», точки, а у линии сгиба долиной их нет.',
      'The system of symbols diagrams are drawn in is called the [[origami.notation|Yoshizawa–Randlett notation]]. It has only a few kinds of line. A thick solid line is the edge of the paper. A line of equal dashes marks a valley fold to be made in this step. A line where every dash is followed by two dots marks a mountain fold. A thin solid line inside the sheet is the crease of an earlier fold: you do not fold it, it tells you where the sheet has already bent. Dotted lines show what is hidden behind layers of paper, but that symbol comes in the next module.\n\nTo tell a valley fold from a mountain fold, remember that the mountain line has “peaks”, the dots, and the valley line has none.',
    ),
    text(
      'arrows',
      'Линия говорит, где сгибать, а стрелка говорит, что куда двигать. [[origami.arrow-valley|Стрелка сгиба долиной]] — дуга с залитым треугольным наконечником: она идёт перед моделью от части, которая движется, к месту, куда эта часть ляжет. [[origami.arrow-mountain|Стрелка сгиба горой]] заканчивается полым наконечником в виде половинки треугольника и уходит за модель: часть листа нужно увести назад. Стрелка, которая доходит до места, сгибается и возвращается обратно, просит сложить и сразу развернуть, оставив на листе только след. Такой сгиб называют [[origami.precrease|намеченным]]: он ничего не меняет в форме модели, но размечает лист для следующих шагов.\n\nДва знака не связаны со сгибами вовсе. [[origami.turn-over|Переворот]] рисуют петлёй со стрелкой: модель нужно перевернуть на другую сторону, как страницу книги. [[origami.rotate|Поворот]] рисуют двумя дугами по кругу, часто с числом градусов внутри: модель остаётся той же стороной вверх, но поворачивается на столе, обычно на 90 или 180 градусов, чтобы следующий шаг было удобно делать.',
      'The line says where to fold, and the arrow says what moves where. A [[origami.arrow-valley|valley arrow]] is an arc with a filled triangular head: it passes in front of the model from the part that moves to the place where that part will lie. A [[origami.arrow-mountain|mountain arrow]] ends in a hollow half-triangle head and passes behind the model: part of the sheet goes back. An arrow that reaches its target, bends and comes back asks you to fold and unfold straight away, leaving only a crease on the sheet. Such a fold is called a [[origami.precrease|precrease]]: it changes nothing in the shape of the model but marks the sheet for the steps that follow.\n\nTwo symbols have nothing to do with folds. [[origami.turn-over|Turning over]] is drawn as a looped arrow: turn the model to its other side, like the page of a book. [[origami.rotate|Rotation]] is drawn as two arcs round a circle, often with a number of degrees inside: the model keeps the same side up but turns on the table, usually by 90 or 180 degrees, so that the next step is easier to make.',
    ),
    text(
      'step',
      'Каждый рисунок схемы — это [[origami.diagram-step|шаг]], и читают его в одном и том же порядке. Сначала посмотрите на саму модель: она показывает состояние бумаги до действия, и ваша модель должна выглядеть так же. Потом найдите линию и стрелку, которые говорят, что нужно сделать. Потом посмотрите на следующий рисунок: он показывает результат, и по нему вы проверяете себя. Если ваша модель не похожа на следующий рисунок, ошибка почти всегда в только что сделанном шаге, а не где-то раньше.\n\nПод рисунком обычно есть короткая подпись словами. Она помогает, но главное на схеме — рисунок: подписи часто опускают, а значки понятны на любом языке.',
      'Each drawing of a diagram is a [[origami.diagram-step|step]], and you read it in the same order every time. First look at the model itself: it shows the state of the paper before the action, and your model should look the same. Then find the line and the arrow: they say what to do. Then look at the next drawing: it shows the result, and you check yourself against it. If your model does not look like the next drawing, the mistake is almost always in the step you have just made, not somewhere earlier.\n\nUnder the drawing there is usually a short caption in words. It helps, but the drawing is what matters in a diagram: captions are often left out, while the symbols read the same in any language.',
    ),
    text(
      'look-intro',
      'Ниже мордочка собаки, следующая модель после стаканчика. Нажимайте «Дальше»: бумага на сцене складывается по одному шагу, а рядом нарисован тот же шаг на схеме, с линией и стрелкой. Смотрите на оба вида вместе, и значок свяжется с движением. Потом вы будете видеть движение, глядя на одну плоскую схему.',
      'Below is the dog face, the next model after the cup. Press “Next”: the paper on the stage folds one step, and beside it the same step is drawn as a diagram, with its line and arrow. Watch both views together, and the symbol will connect with the movement. Later you will see the movement when you look at the flat diagram alone.',
      'look',
    ),
    learn('look-dog', DOG),
    text(
      'predict-intro',
      'Теперь проверьте, как вы читаете значки. На следующем задании показан шаг схемы, а вам нужно выбрать, какой станет бумага после него. Неверные варианты нарисованы тем же движком и показывают ошибки, которые делают чаще всего: сгиб горой вместо сгиба долиной, движение не той части или зеркальный результат.',
      'Now check how you read the symbols. The next task shows a diagram step, and you pick what the paper becomes after it. The wrong options are drawn by the same engine and show the most common mistakes: a mountain instead of a valley, the wrong part moving, or a mirrored result.',
      'try',
    ),
    predict('predict-dog', DOG, 2, bi('Вот третий шаг мордочки на схеме. Какой станет модель после него?', 'Here is the third step of the dog face in a diagram. What will the model look like after it?')),
    text(
      'exit-intro',
      'Теперь вы знаете почти все значки, которые встретятся в первом модуле: две линии сгибов, след, две стрелки, переворот и поворот, и умеете читать шаг в порядке «до, действие, после». Следующий урок объясняет, как складывать точно: от каких точек листа отсчитывать сгиб и зачем заранее намечать сгибы.',
      'You now know almost every symbol of the first module: two fold lines, the crease, two arrows, turning over and rotation, and you can read a step in the order “before, action, after”. The next lesson explains how to fold accurately: which points of the sheet to measure a fold from, and why you precrease in advance.',
      'exit',
    ),
    w(
      'pick-turn-over',
      'fold.pick',
      {
        id: 'origami.q.nt-turn-over',
        prompt: bi('Какой из этих шагов просит перевернуть модель на другую сторону?', 'Which of these steps asks you to turn the model over?'),
        options: [
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('bl') }), turnOver()], as: 'diagram' }, correct: true, why: bi('Петля со стрелкой означает переворот: модель кладут другой стороной вверх.', 'A looped arrow means turning over: the model is laid the other side up.') },
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('bl') }), rotate({ deg: 90 })], as: 'diagram' }, why: bi('Круговая стрелка с градусами просит повернуть модель на столе, той же стороной вверх.', 'A circular arrow with degrees asks you to rotate the model on the table, the same side up.') },
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('bl') }), mountain({ line: L.through(P.paper(0.5, 1), P.paper(1, 0.5)), moving: P.paper(0.95, 0.95) })], as: 'diagram' }, why: bi('Здесь линия сгиба горой и стрелка с полым наконечником: угол уходит назад, но модель не переворачивают.', 'Here is a mountain-fold line and an arrow with a hollow head: the corner goes behind, but the model is not turned over.') },
        ],
      },
      'exit',
    ),
    w(
      'pick-behind',
      'fold.pick',
      {
        id: 'origami.q.nt-behind',
        prompt: bi('На каком рисунке угол нужно увести назад, за лист?', 'In which drawing must the corner go back, behind the sheet?'),
        options: [
          { pic: { ops: [mountain({ line: CORNER, moving: P.corner('tr') })], as: 'diagram' }, correct: true, why: bi('Штрих с двумя точками и полый наконечник стрелки: угол уходит за лист, это сгиб горой.', 'A dash and two dots and a hollow arrowhead: the corner goes behind the sheet, a mountain fold.') },
          { pic: { ops: [valley({ line: CORNER, moving: P.corner('tr') })], as: 'diagram' }, why: bi('Пунктир и залитый наконечник: угол ложится поверх листа, это сгиб долиной.', 'Dashes and a filled head: the corner is laid over the sheet, a valley fold.') },
          { pic: { ops: [foldUnfold({ line: CORNER, moving: P.corner('tr') })], as: 'diagram' }, why: bi('Стрелка с двумя наконечниками: угол сгибают и сразу возвращают, остаётся только линия сгиба.', 'An arrow with two heads: the corner is folded and brought straight back, leaving only a crease.') },
        ],
      },
      'exit',
    ),
    w(
      'pick-next-drawing',
      'fold.pick',
      {
        id: 'origami.q.nt-next-drawing',
        prompt: bi('Вот четвёртый шаг мордочки собаки. Каким должен быть следующий рисунок схемы, с которым вы сверите свою модель?', 'Here is the fourth step of the dog face. What should the next drawing of the diagram look like, the one you check your model against?'),
        figure: { model: DOG, step: 4, as: 'diagram' },
        options: [
          { pic: { model: DOG, step: 4, as: 'state' }, correct: true, why: bi('Следующий рисунок показывает результат шага: второе ухо опущено, как и первое.', 'The next drawing shows the result of the step: the second ear is down, like the first.') },
          { pic: { model: DOG, step: 3, as: 'state' }, why: bi('Это модель до шага: второе ухо ещё не опущено.', 'This is the model before the step: the second ear is not down yet.') },
          { pic: { model: DOG, step: 'last', as: 'state' }, why: bi('Это готовая мордочка: здесь сделан и следующий шаг.', 'This is the finished face: the step after this one has been made too.') },
        ],
      },
      'exit',
    ),
  ],
};
