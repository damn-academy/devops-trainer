// Lesson 2 of module 1 «Как читать схему» (plan §7, module 1, lesson 2).
// The Yoshizawa–Randlett notation: lines, arrows, turn over, rotate, the
// anatomy of a step (before, action, after). The live model «Знак и
// движение» is the player of the cup in learn mode: the symbol on the 2D
// step and the motion in 3D side by side. The «Знаки» panel is introduced
// here and stays next to every player.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, learn, match, mcq, options, predict, quiz, text } from './kit';
import { S1, src } from './sources';

export const NOTATION_QUIZ: QuizItem[] = [
  match(
    'origami.q.symbols',
    bi('Сопоставьте значок на схеме с тем, что он просит сделать.', 'Match each diagram symbol with what it asks you to do.'),
    [
      [bi('Пунктир из одинаковых штрихов', 'A line of equal dashes'), bi('Сложить долиной по этой линии', 'Valley fold along this line')],
      [bi('Штрих, две точки, штрих', 'Dash, dot, dot, dash'), bi('Сложить горой по этой линии', 'Mountain fold along this line')],
      [bi('Тонкая сплошная линия внутри листа', 'A thin solid line inside the sheet'), bi('Здесь уже есть линия складки от прошлого шага', 'A crease from an earlier step is already here')],
      [bi('Петля со стрелкой', 'A looped arrow'), bi('Перевернуть модель на другую сторону', 'Turn the model over')],
      [bi('Стрелка, которая сгибается и возвращается назад', 'An arrow that bends and comes back'), bi('Сложить и развернуть, оставив след', 'Fold and unfold, leaving a trace')],
    ],
    ['origami.notation', 'origami.turn-over', 'origami.precrease'],
  ),
  mcq(
    'origami.q.arrow-head',
    bi(
      'У стрелки на схеме полый наконечник в виде половинки, и сама стрелка уходит за край модели. Что она показывает?',
      'An arrow in a diagram has a hollow half head, and the arrow itself passes behind the edge of the model. What does it show?',
    ),
    options(
      [bi('Складку горой: бумага уходит назад, за модель.', 'A mountain fold: the paper goes back, behind the model.'), bi('Полый половинчатый наконечник и путь за моделью — знак движения назад, то есть горы.', 'The hollow half head and the path behind the model mark a movement backwards, that is, a mountain fold.')],
      [bi('Складку долиной, нарисованную бледнее, потому что она второстепенная.', 'A valley fold drawn paler because it is less important.'), bi('Долину показывают стрелкой с залитым треугольным наконечником, которая идёт перед моделью. Полый наконечник означает движение назад.', 'A valley is shown by an arrow with a filled triangular head that passes in front of the model. A hollow head means a movement backwards.')],
      [bi('Переворот модели.', 'Turning the model over.'), bi('Переворот рисуют отдельным знаком, петлёй со стрелкой, и он не связан с линией складки.', 'Turning over has its own symbol, a looped arrow, and it is not tied to a fold line.')],
    ),
    ['origami.arrow-mountain', 'origami.arrow-valley'],
  ),
  mcq(
    'origami.q.step-anatomy',
    bi(
      'На шаге 4 схемы нарисована линия и стрелка, а на шаге 5 — модель без линий. Откуда известно, правильно ли вы сделали шаг 4?',
      'Step 4 of a diagram shows a line and an arrow, and step 5 shows the model without lines. How do you know whether you did step 4 correctly?',
    ),
    options(
      [bi('Нужно сравнить свою модель с рисунком шага 5: он показывает результат шага 4.', 'Compare your model with the drawing of step 5: it shows the result of step 4.'), bi('Каждый рисунок схемы показывает состояние до действия, и следующий рисунок тем самым показывает результат предыдущего шага.', 'Every drawing of a diagram shows the state before an action, so the next drawing shows the result of the previous step.')],
      [bi('Никак: схема показывает только действия, а результат приходится угадывать.', 'There is no way: a diagram shows only actions, and the result has to be guessed.'), bi('Результат каждого шага нарисован на следующем шаге, поэтому угадывать не нужно.', 'The result of each step is drawn in the next step, so there is nothing to guess.')],
      [bi('Нужно развернуть модель и посмотреть, есть ли на листе нужная линия.', 'Unfold the model and see whether the right crease is on the sheet.'), bi('Разворачивать модель незачем и вредно: схема показывает результат на следующем рисунке.', 'There is no need to unfold the model, and it does harm: the diagram shows the result in the next drawing.')],
    ),
    ['origami.diagram-step'],
  ),
];

export const notation: Lesson = {
  id: 'origami.notation',
  block: BLOCK,
  title: bi('Как читать схему', 'How to read a diagram'),
  summary: bi(
    'Схемы оригами по всему миру рисуют одними и теми же знаками, которые предложил Акира Ёсидзава в 1954 году и описал Сэмюэл Рэндлетт в 1961 году. Пунктир показывает долину, штрих с точками — гору, наконечник стрелки — направление движения, а каждый следующий рисунок показывает результат предыдущего шага.',
    'Origami diagrams all over the world are drawn with the same symbols, proposed by Akira Yoshizawa in 1954 and described by Samuel Randlett in 1961. A dashed line shows a valley, a dash-dot line a mountain, the arrowhead the direction of the movement, and each drawing shows the result of the step before it.',
  ),
  introduces: ['origami.notation', 'origami.arrow-valley', 'origami.arrow-mountain', 'origami.turn-over', 'origami.rotate', 'origami.diagram-step', 'origami.precrease'],
  uses: ['origami.valley', 'origami.mountain', 'origami.crease'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.yrSystem, S1.yoshizawa], [S1.ruYoshizawa, S1.yrSystem, S1.yoshizawa]),
  sections: [
    text(
      'hook',
      'Японский мастер, американский автор и школьник из Бразилии рисуют схему журавля одними и теми же значками, и каждый из них поймёт схему другого, не зная его языка. Так получилось потому, что в 1954 году Акира Ёсидзава опубликовал книгу «Новое искусство оригами» с системой знаков: пунктир для одной складки, пунктир с точками для другой, стрелки для движения. Сэмюэл Рэндлетт и Роберт Харбин добавили к ней несколько знаков, например поворот и увеличение, и в 1961 году Рэндлетт описал систему в книге «Искусство оригами». С тех пор её называют системой Ёсидзавы — Рэндлетта, и почти все схемы мира, включая схемы этого курса, нарисованы по ней.\n\nДо неё схемы были загадкой. В первой книге об оригами, «Сэмбадзуру ориката» 1797 года, рисунки часто показывали только готовую модель, и читатель сам догадывался, как к ней прийти. В этом уроке вы выучите знаки, которые понадобятся в первых модулях, и проверите себя: по значку на схеме выберете, какой станет бумага.',
      'A Japanese master, an American author and a schoolchild in Brazil draw a crane diagram with the same symbols, and each of them can read the others’ diagrams without knowing their language. It came about because in 1954 Akira Yoshizawa published the book *New Origami Art* with a system of symbols: a dashed line for one fold, a dashed line with dots for the other, arrows for movement. Samuel Randlett and Robert Harbin added several symbols to it, rotate and zoom among them, and in 1961 Randlett described the system in his book *The Art of Origami*. Since then it has been called the Yoshizawa–Randlett system, and almost every diagram in the world, including those of this course, is drawn in it.\n\nBefore it, diagrams were puzzles. In the first origami book, *Senbazuru Orikata* of 1797, the drawings often showed only the finished model, and readers had to guess how to get there. In this lesson you will learn the symbols you need in the first modules and test yourself: from a symbol in a diagram you will pick what the paper becomes.',
      'hook',
    ),
    text(
      'lines',
      'Систему знаков, которой рисуют схемы, называют [[origami.notation|нотацией Ёсидзавы — Рэндлетта]]. В ней всего несколько видов линий. Толстой сплошной линией на схемах рисуют край бумаги. Линия из одинаковых штрихов обозначает складку долиной, которую нужно сделать на этом шаге. Линия, где после каждого штриха стоят две точки, обозначает складку горой. Тонкая сплошная линия внутри листа — след складки, сделанной раньше: её не нужно складывать, она подсказывает, где лист уже сгибался. Точками рисуют то, что скрыто за слоями бумаги, но об этом знаке речь пойдёт в следующем модуле.\n\nЧтобы не перепутать долину и гору, удобно запомнить, что у горы на линии есть «вершинки», точки, а у долины их нет.',
      'The system of symbols diagrams are drawn in is called the [[origami.notation|Yoshizawa–Randlett notation]]. It has only a few kinds of line. A thick solid line is the edge of the paper. A line of equal dashes marks a valley fold to be made in this step. A line where every dash is followed by two dots marks a mountain fold. A thin solid line inside the sheet is the crease of an earlier fold: you do not fold it, it tells you where the sheet has already bent. Dotted lines show what is hidden behind layers of paper, but that symbol comes in the next module.\n\nTo tell a valley from a mountain, remember that the mountain line has “peaks”, the dots, and the valley line has none.',
    ),
    text(
      'arrows',
      'Линия говорит, где сгибать, а стрелка говорит, что куда двигать. [[origami.arrow-valley|Стрелка долины]] — дуга с залитым треугольным наконечником: она идёт перед моделью от части, которая движется, к месту, куда эта часть ляжет. [[origami.arrow-mountain|Стрелка горы]] заканчивается полым наконечником в виде половинки треугольника и уходит за модель: часть листа нужно увести назад. Стрелка, которая доходит до места, сгибается и возвращается обратно, просит сложить и сразу развернуть, оставив на листе только след. Такую складку называют [[origami.precrease|предварительной]]: она ничего не меняет в форме модели, но размечает лист для следующих шагов.\n\nДва знака не связаны со складками вовсе. [[origami.turn-over|Переворот]] рисуют петлёй со стрелкой: модель нужно перевернуть на другую сторону, как страницу книги. [[origami.rotate|Поворот]] рисуют двумя дугами по кругу, часто с числом градусов внутри: модель остаётся той же стороной вверх, но поворачивается на столе, обычно на 90 или 180 градусов, чтобы следующий шаг было удобно делать.',
      'The line says where to fold, and the arrow says what moves where. A [[origami.arrow-valley|valley arrow]] is an arc with a filled triangular head: it passes in front of the model from the part that moves to the place where that part will lie. A [[origami.arrow-mountain|mountain arrow]] ends in a hollow half-triangle head and passes behind the model: part of the sheet goes back. An arrow that reaches its target, bends and comes back asks you to fold and unfold straight away, leaving only a trace on the sheet. Such a fold is called a [[origami.precrease|precrease]]: it changes nothing in the shape of the model but marks the sheet for the steps that follow.\n\nTwo symbols have nothing to do with folds. [[origami.turn-over|Turning over]] is drawn as a looped arrow: turn the model to its other side, like the page of a book. [[origami.rotate|Rotation]] is drawn as two arcs round a circle, often with a number of degrees inside: the model keeps the same side up but turns on the table, usually by 90 or 180 degrees, so that the next step is easier to make.',
    ),
    text(
      'step',
      'Каждый рисунок схемы — это [[origami.diagram-step|шаг]], и читают его в одном и том же порядке. Сначала посмотрите на саму модель: она показывает состояние бумаги до действия, и ваша модель должна выглядеть так же. Потом найдите линию и стрелку, которые говорят, что нужно сделать. Потом посмотрите на следующий рисунок: он показывает результат, и по нему вы проверяете себя. Если ваша модель не похожа на следующий рисунок, ошибка почти всегда в только что сделанном шаге, а не где-то раньше.\n\nПод рисунком обычно есть короткая подпись словами. Она помогает, но главное на схеме — рисунок: подписи часто опускают, а значки понятны на любом языке.',
      'Each drawing of a diagram is a [[origami.diagram-step|step]], and you read it in the same order every time. First look at the model itself: it shows the state of the paper before the action, and your model should look the same. Then find the line and the arrow: they say what to do. Then look at the next drawing: it shows the result, and you check yourself against it. If your model does not look like the next drawing, the mistake is almost always in the step you have just made, not somewhere earlier.\n\nUnder the drawing there is usually a short caption in words. It helps, but the drawing is what matters in a diagram: captions are often left out, while the symbols read the same in any language.',
    ),
    text(
      'look-intro',
      'Ниже стаканчик, первая модель этого модуля, в режиме обучения. Слева нарисован шаг схемы, справа та же бумага в трёх измерениях. Когда вы нажимаете «Дальше», значок шага превращается в движение: подсвечивается линия складки, часть листа поворачивается вокруг неё и ложится на место, а под сценой появляется подпись шага. Смотрите на два вида вместе: так значок и движение свяжутся в голове, и потом вы будете видеть движение, глядя на одну двумерную схему.',
      'Below is the cup, the first model of this module, in learn mode. On the left is the diagram step, on the right the same paper in three dimensions. When you press “Next”, the symbol of the step turns into motion: the fold line lights up, part of the sheet turns about it and settles, and the step caption appears under the stage. Watch both views together: that way symbol and motion connect in your mind, and later you will see the motion when you look at the flat diagram alone.',
      'look',
    ),
    howto(
      'look-howto',
      'Кнопки «Дальше» и «Назад» проигрывают шаг вперёд или назад, клавиши со стрелками вправо и влево делают то же. Перетаскивание сцены поворачивает модель, колесо мыши или два пальца её приближают, клавиша T переворачивает модель, клавиша 0 возвращает исходный вид. Щёлкните по любому значку на двумерном шаге, и откроется карточка с тем, что этот значок означает. Панель «Знаки» справа от плеера собирает все значки с объяснениями, она будет рядом с каждой схемой курса.',
      'The “Next” and “Back” buttons play a step forward or back; the right and left arrow keys do the same. Dragging the stage turns the model, the mouse wheel or two fingers zoom in, the T key turns the model over, and the 0 key resets the view. Click any symbol in the flat step to open a card that explains it. The “Symbols” panel next to the player lists every symbol with its explanation, and it will sit beside every diagram of the course.',
    ),
    learn('look-cup', 'origami.model.cup'),
    text(
      'predict-intro',
      'Теперь проверьте, как вы читаете значки. На следующем задании показан шаг схемы, а вам нужно выбрать, какой станет бумага после него. Неверные варианты нарисованы тем же движком и показывают ошибки, которые делают чаще всего: гору вместо долины, движение не той части или зеркальный результат.',
      'Now check how you read the symbols. The next task shows a diagram step, and you pick what the paper becomes after it. The wrong options are drawn by the same engine and show the most common mistakes: a mountain instead of a valley, the wrong part moving, or a mirrored result.',
      'try',
    ),
    predict('predict-cup', 'origami.model.cup', 3, bi('Какой станет модель после этого шага?', 'What will the model look like after this step?')),
    text(
      'exit-intro',
      'Теперь вы знаете почти все значки, которые встретятся в первом модуле: две линии складок, след, две стрелки, переворот и поворот, и умеете читать шаг в порядке «до, действие, после». Следующий урок объясняет, как складывать точно: от каких точек листа отсчитывать складку и зачем заранее делать складки, которые сразу разворачивают.',
      'You now know almost every symbol of the first module: two fold lines, the crease, two arrows, turning over and rotation, and you can read a step in the order “before, action, after”. The next lesson explains how to fold accurately: which points of the sheet to measure a fold from, and why you make folds in advance that you unfold straight away.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.symbols', 'origami.q.arrow-head', 'origami.q.step-anatomy'),
  ],
};
