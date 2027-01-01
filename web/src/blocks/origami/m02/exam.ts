// The exam of module 2 (plan §7, module 2, lesson 9): six tasks, weights sum
// to 100, the petal fold task critical, pass mark 70%, two variants per task
// (pools) for the retake after 24 hours.

import { bi } from '../../../core/i18n';
import type { ConceptId, Exam, ExamTask, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, order } from '../m01/kit';
import { toExam } from '../exams/adapter';
import type { FoldTask } from '../exams/types';
import { after, dia, no, pickTask, yes } from '../pick-kit';

const q = (id: string, weight: number, pool: string, item: QuizItem, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', item, ...(critical ? { critical: true } : {}), ...(pool === 'wrong' ? { beyond: true } : {}) });

const B = (ru: string, en: string) => bi(ru, en);

/** «Predict the result of the step»: the step of `model` after `done` steps, judged by fold.predict on the exam board. */
const predictTask = (id: string, weight: number, pool: string, model: string, done: number, title: [string, string], prompt: [string, string], concepts: ConceptId[], critical = false): FoldTask => ({
  id,
  weight,
  pool,
  ...(critical ? { critical: true } : {}),
  title: B(...title),
  prompt: B(...prompt),
  goal: B('Выбран рисунок, который показывает модель после этого шага.', 'The picture of the model after this step is chosen.'),
  concepts,
  fold: { widget: 'fold.predict', model, step: done, count: 1 },
});

export const M02_EXAM: Exam = toExam({
  id: 'origami.exam.m02',
  block: BLOCK,
  title: bi('Экзамен модуля 2: базовые формы и журавль', 'Module 2 exam: bases and the crane'),
  intro: bi(
    'Шесть заданий проверяют, узнаёте ли вы базовые формы по разметке листа, понимаете ли, как работают обратные складки, приём «раскрыть и расплющить» и лепесток, и читаете ли схему журавля. Задания с рисунками собраны на доске заданий. Бумага не нужна, но можно держать её под рукой. Чтобы сдать экзамен, нужно набрать 70\u00a0% и решить задание о лепестке.',
    'Six tasks check whether you recognise the bases from the creases on the sheet, understand how reverse folds, squash folds and petal folds work, and can read the crane’s diagram. The picture tasks are on the task board. You need no paper, but you may keep some at hand. To pass you need 70\u00a0% and the petal fold task solved.',
  ),
  minutes: 25,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    pickTask('base-a', {
      weight: 15,
      pool: 'base',
      title: B('База по разметке', 'A base from its creases'),
      goal: B('Выбрана форма, которая собирается из этой разметки.', 'The base this sheet collapses into is chosen.'),
      concepts: ['origami.preliminary-base', 'origami.waterbomb-base'],
      prompt: B('На схеме шаг сборки: лист лежит белой стороной вверх, долины и горы показаны линиями, а стрелки показывают, куда идут углы. Какая форма получится после этого шага?', 'The diagram shows a collapse step: the sheet lies white side up, the valleys and mountains are drawn as lines, and the arrows show where the corners go. Which base do you get after this step?'),
      figure: dia('origami.base.preliminary', 5),
      options: [
        yes({ pic: after('origami.base.preliminary', 'last') }, B('С белой стороны средние линии прогнуты впадинами, а диагонали гребнями, поэтому углы листа сходятся вниз и получается предварительная базовая форма, цветной стороной наружу.', 'Seen from the white side, the middle lines are troughs and the diagonals ridges, so the corners of the sheet meet below and the preliminary base comes out, coloured side outside.')),
        no({ pic: after('origami.base.waterbomb', 'last') }, B('Бомбочка получилась бы из той же разметки, если бы вверх смотрела цветная сторона: тогда наружу выходят середины сторон.', 'The waterbomb base would come from the same creases with the coloured side up: then the middles of the sides come out.')),
        no({ pic: after('origami.base.fish', 'last') }, B('Для «рыбы» нужны сгибы «воздушного змея» у диагонали, а здесь только диагонали и средние линии.', 'The fish base needs the kite creases along a diagonal, and here there are only the diagonals and the middle lines.')),
      ],
    }),
    pickTask('base-b', {
      weight: 15,
      pool: 'base',
      title: B('База по разметке', 'A base from its creases'),
      goal: B('Выбрана форма, которая собирается из этой разметки.', 'The base this sheet collapses into is chosen.'),
      concepts: ['origami.kite-base', 'origami.fish-base'],
      prompt: B('На схеме шаг, где по сгибам «воздушного змея» с обеих сторон диагонали все четыре края сводят к диагонали. Какая форма получится после него?', 'The diagram shows the step where all four edges are brought to the diagonal along the kite creases on both sides of it. Which base do you get after it?'),
      figure: dia('origami.base.fish', 4),
      options: [
        yes({ pic: after('origami.base.fish', 'last') }, B('Это «рыба»: четыре края сходятся на диагонали, а лишняя бумага у двух углов ложится двумя клапанами.', 'This is the fish base: four edges meet on the diagonal, and the spare paper at two corners lies down as two flaps.')),
        no({ pic: after('origami.base.kite', 'last') }, B('«Воздушный змей» складывают только по двум сгибам у одного конца диагонали, а здесь их четыре.', 'The kite is folded along only two creases at one end of the diagonal, and here there are four.')),
        no({ pic: after('origami.base.bird', 'last') }, B('«Птица» начинается с предварительной базовой формы, разметки по диагоналям и средним линиям.', 'The bird base starts from the preliminary base, creased along the diagonals and the middle lines.')),
      ],
    }),
    q('collapse-a', 15, 'collapse', order('origami.x.m02-collapse-a',
      B('Расставьте по порядку действия, которые собирают предварительную базовую форму.', 'Put in order the actions that collapse the preliminary base.'),
      [
        B('Положить квадрат цветной стороной вверх и сделать долинами следы обеих диагоналей.', 'Lay the square coloured side up and crease both diagonals as valleys.'),
        B('Перевернуть лист и сделать долинами следы обеих средних линий.', 'Turn the sheet over and crease both middle lines as valleys.'),
        B('Перевернуть лист обратно цветной стороной вверх.', 'Turn the sheet back, coloured side up.'),
        B('Свести два противоположных угла вниз, давая средним линиям сложиться внутрь.', 'Bring two opposite corners down, letting the middle lines fold inwards.'),
        B('Прижать модель плоско: квадрат с двумя клапанами спереди и двумя сзади.', 'Press the model flat: a square with two flaps in front and two behind.'),
      ], ['origami.preliminary-base'])),
    q('collapse-b', 15, 'collapse', mcq('origami.x.m02-collapse-b',
      B('Вы собираете лист по следам обеих диагоналей и средних линий, и он складывается в треугольник, а не в квадрат. Что вы сделали не так, если хотели предварительную базовую форму?', 'You collapse a sheet along the creases of both diagonals and middle lines, and it folds into a triangle instead of a square. What went wrong if you wanted the preliminary base?'),
      options(
        [B('Лист собран наизнанку: если смотреть на цветную сторону, средние линии согнуты долинами, а диагонали горами.', 'The sheet was collapsed inside out: seen from the coloured side, the middle lines were bent as valleys and the diagonals as mountains.'), B('Так собирается бомбочка, то есть та же база, вывернутая наизнанку: в центре основания сходятся середины сторон, а углы расходятся к концам. Для предварительной базовой формы диагонали должны быть долинами, а средние линии горами, если смотреть на цветную сторону.', 'That collapses the waterbomb base, the same base turned inside out: the middles of the sides meet in the middle of the base, and the corners spread to its ends. For the preliminary base the diagonals must be valleys and the middle lines mountains, seen from the coloured side.')],
        [B('Не хватает следа одной диагонали, поэтому лист не может собраться: каждая из четырёх половинок диагоналей должна быть намечена заранее.', 'The crease of one diagonal is missing, so the sheet cannot collapse: each of the four halves of the diagonals has to be creased in advance, before the collapse begins.'), B('Без одного следа лист не соберётся вовсе. Треугольник получается из полного узора, собранного наизнанку.', 'Without one crease the sheet does not collapse at all. A triangle comes from the full pattern collapsed inside out.')],
        [B('Лист был прямоугольным.', 'The sheet was rectangular.'), B('Из прямоугольника не получилось бы ни ровного треугольника, ни квадрата. Причина в направлении сгибов.', 'A rectangle would give neither a neat triangle nor a square. The cause is the direction of the folds.')],
      ), ['origami.preliminary-base', 'origami.waterbomb-base'])),
    predictTask('reverse-a', 15, 'reverse', 'origami.model.flapping-bird', 14,
      ['Шея машущей птицы', 'The flapping bird’s neck'],
      ['Шаг схемы машущей птицы поднимает шею внутренней обратной складкой. Выберите рисунок модели после этого шага.', 'A step of the flapping bird’s diagram raises the neck with an inside reverse fold. Choose the picture of the model after this step.'],
      ['origami.inside-reverse']),
    q('reverse-b', 15, 'reverse', mcq('origami.x.m02-reverse-b',
      B('На шее птицы нужно сделать голову так, чтобы слои шеи охватили её снаружи, как капюшон. Какой приём выбрать?', 'A head must be made on a bird’s neck so that the layers of the neck wrap round it from outside like a hood. Which move do you choose?'),
      options(
        [B('Наружную обратную складку.', 'An outside reverse fold.'), B('Наружная обратная складка выворачивает слои клапана наружу, и они охватывают кончик.', 'An outside reverse fold turns the layers of the flap outwards, and they wrap round the tip.')],
        [B('Внутреннюю обратную складку.', 'An inside reverse fold.'), B('Внутренняя прячет кончик между слоями, а здесь слои должны оказаться снаружи.', 'An inside fold hides the tip between the layers, while here the layers must end up outside.')],
        [B('Лепесток.', 'A petal fold.'), B('Лепесток делает из широкого клапана узкий и не меняет направления кончика.', 'A petal fold makes a wide flap narrow and does not change the direction of the tip.')],
      ), ['origami.outside-reverse'])),
    pickTask('petal-a', {
      weight: 25,
      pool: 'petal',
      critical: true,
      title: B('Лепесток на ромбе лягушки', 'A petal fold on the frog’s diamond'),
      goal: B('Выбран рисунок модели после этого шага.', 'The picture of the model after this step is chosen.'),
      concepts: ['origami.petal-fold'],
      prompt: B('На ромбе базы «лягушка» намечены три сгиба, и шаг схемы складывает его лепестком. Какой станет модель после этого шага?', 'Three creases are made on a diamond of the frog base, and the diagram step petal-folds it. What will the model look like after this step?'),
      figure: dia('origami.base.frog', 18),
      options: [
        yes({ pic: after('origami.base.frog', 18) }, B('Нижний угол верхнего слоя поднят вверх, бока легли к середине, и ромб вытянулся в длинный узкий клапан.', 'The bottom corner of the top layer is lifted, the sides lie in the middle, and the diamond has stretched into a long narrow flap.')),
        no({ pic: after('origami.base.frog', 17) }, B('Это модель до шага: сгибы намечены, но нижний угол ещё не поднят.', 'This is the model before the step: the creases are made, but the bottom corner has not been lifted yet.')),
        no({ pic: after('origami.base.frog', 7) }, B('Это модель после того, как первый клапан раскрыли и расплющили: клапан стал ромбом, но лепестком его ещё не складывали.', 'This is the model after the first squash: the flap has become a diamond, but it has not been petal-folded yet.')),
      ],
    }),
    q('petal-b', 25, 'petal', mcq('origami.x.m02-petal-b',
      B('Вы делаете лепесток, но поднимаете не один верхний слой, а сразу все слои спереди. Что получится?', 'You make a petal fold but lift all the front layers at once instead of the top layer alone. What happens?'),
      options(
        [B('Слои не лягут плоско: края не сойдутся к середине по следам, и модель вздуется или порвётся.', 'The layers will not lie flat: the edges cannot meet in the middle along the creases, and the model bulges or tears.'), B('Следы лепестка сделаны на одном слое, и только этот слой может по ним сложиться. Остальные слои удерживают его.', 'The petal creases are on one layer, and only that layer can fold along them. The other layers hold it back.')],
        [B('Получится такой же лепесток, только толще и менее аккуратный, потому что следы лишь помогают, а слои всё равно лягут по средней линии сами.', 'The same petal, only thicker and less neat, because the creases merely help and the layers lie along the middle line by themselves anyway.'), B('Слои под верхним соединены с задней частью модели, и поднять их вместе с верхним нельзя без разрыва.', 'The layers under the top one are joined to the back of the model, and they cannot be lifted with the top one without tearing.')],
        [B('Получится базовая форма «лягушка».', 'The frog base.'), B('«Лягушка» требует расплющить все четыре клапана до лепестков. Подъём лишних слоёв к ней не ведёт.', 'The frog base needs all four flaps squashed before the petal folds. Lifting extra layers does not lead to it.')],
      ), ['origami.petal-fold', 'origami.layer']), true),
    q('crane-a', 15, 'crane', order('origami.x.m02-crane-a',
      B('Расставьте по порядку шаги журавля после базы «птица».', 'Put in order the crane’s steps after the bird base.'),
      [
        B('Сузить нижние клапаны спереди: края на среднюю линию.', 'Narrow the lower flaps in front: edges to the middle line.'),
        B('Повторить сужение сзади.', 'Repeat the narrowing behind.'),
        B('Поднять оба узких клапана внутренними обратными складками.', 'Raise both narrow flaps with inside reverse folds.'),
        B('Сделать голову обратной складкой на одном из них.', 'Make the head with a reverse fold on one of them.'),
        B('Опустить крылья.', 'Lower the wings.'),
      ], ['origami.bird-base'])),
    q('crane-b', 15, 'crane', mcq('origami.x.m02-crane-b',
      B('Вы складываете журавля. После шага сужения нижних клапанов рисунок показывает узкий ромб, а у вас одна сторона нижнего клапана шире другой. На каком шаге ошибка?', 'You are folding the crane. After the step that narrows the lower flaps the drawing shows a narrow diamond, but one side of your lower flap is wider than the other. In which step is the mistake?'),
      options(
        [B('На шаге сужения: один край не дошёл до средней линии.', 'In the narrowing step: one edge did not reach the middle line.'), B('Расхождение появилось сразу после этого шага, значит, ошибка в нём: край нужно положить точно на среднюю линию.', 'The difference appeared right after this step, so the mistake is in it: the edge must lie exactly on the middle line.')],
        [B('На первом шаге: квадрат был неровным.', 'In the first step: the square was uneven.'), B('Неровный квадрат испортил бы и предыдущие шаги. Ошибку ищут там, где модель впервые разошлась с рисунком.', 'An uneven square would have spoilt the earlier steps too. The mistake is sought where the model first differed from the drawing.')],
        [B('На последнем шаге: крылья опущены неровно, и клапан перекосился.', 'In the last step: the wings were lowered unevenly and pulled the flap askew.'), B('Крылья ещё не опускали: ошибка видна раньше, сразу после сужения.', 'The wings have not been lowered yet: the mistake shows earlier, right after the narrowing.')],
      ), ['origami.diagram-step'])),
    q('wrong-a', 15, 'wrong', mcq('origami.x.m02-wrong-a',
      B('На базе «лягушка» три длинных клапана одинаковые, а четвёртый толще и короче. Где, скорее всего, ошибка?', 'On the frog base three long flaps match, but the fourth is thicker and shorter. Where is the mistake most likely?'),
      options(
        [B('Этот клапан неровно раскрыли и расплющили: корешок лёг не на среднюю линию.', 'In the squash fold of that flap: the spine did not land on the middle line.'), B('Каждый клапан проходит одинаковые шаги, и отличие одного значит, что один из его шагов сделан неровно; обычно это шаг, где клапан раскрывают и расплющивают.', 'Each flap goes through the same steps, and when one differs, one of its steps, usually the squash, was made unevenly.')],
        [B('В предварительной базовой форме.', 'In the preliminary base.'), B('Ошибка в предварительной базовой форме испортила бы все четыре клапана, а не один.', 'A mistake in the preliminary base would have spoilt all four flaps, not one.')],
        [B('Ошибки нет: клапаны лягушки всегда разные, потому что два из них станут передними лапами, а два задними.', 'There is no mistake: frog flaps always differ, because two of them become the front legs and two the back legs.'), B('Все четыре клапана базы «лягушка» одинаковы, потому что складываются одинаковыми шагами.', 'All four flaps of the frog base are the same, because they are folded by the same steps.')],
      ), ['origami.frog-base', 'origami.squash'])),
    q('wrong-b', 15, 'wrong', mcq('origami.x.m02-wrong-b',
      B('После шага «поднимите шею внутренней обратной складкой» рисунок показывает шею между крыльями, а у вас шея лежит поверх переднего крыла. Что произошло?', 'After the step “raise the neck with an inside reverse fold” the drawing shows the neck between the wings, but yours lies over the front wing. What happened?'),
      options(
        [B('Вместо обратной складки сделана долина через все слои.', 'A valley through all layers was made instead of a reverse fold.'), B('Долина кладёт клапан поверх модели. Обратная складка выворачивает его между крыльями.', 'A valley lays the flap over the model. A reverse fold turns it between the wings.')],
        [B('Шею не сузили.', 'The neck was not narrowed.'), B('Несуженная шея выйдет широкой, но всё равно встанет между крыльями, если сделать обратную складку.', 'An unnarrowed neck comes out wide but still stands between the wings if a reverse fold is made.')],
        [B('Крылья опущены слишком рано.', 'The wings were lowered too early.'), B('Положение крыльев не меняет того, куда ложится шея: это решает вид сгиба.', 'The position of the wings does not change where the neck lies: the kind of fold decides that.')],
      ), ['origami.inside-reverse'])),
  ],
});
