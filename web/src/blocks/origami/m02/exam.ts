// The exam of module 2 (plan §7, module 2, lesson 9): six tasks, weights sum
// to 100, the petal fold task critical, pass mark 70%, two variants per task
// (pools) for the retake after 24 hours.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, order } from '../m01/kit';

const q = (id: string, weight: number, pool: string, item: QuizItem, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', item, ...(critical ? { critical: true } : {}), ...(pool === 'wrong' ? { beyond: true } : {}) });

const B = (ru: string, en: string) => bi(ru, en);

export const M02_EXAM: Exam = {
  id: 'origami.exam.m02',
  block: BLOCK,
  title: bi('Экзамен модуля 2: базовые формы и журавль', 'Module 2 exam: bases and the crane'),
  intro: bi(
    'Шесть заданий проверяют, узнаёте ли вы базовые формы, понимаете ли, как работают обратные складки, расплющивание и лепесток, и читаете ли схему журавля. Бумага не нужна, но можно держать её под рукой. Чтобы сдать экзамен, нужно набрать 70\u00a0% и решить задание о лепестке.',
    'Six tasks check whether you recognise the bases, understand how reverse folds, squash folds and petal folds work, and can read the crane’s diagram. You need no paper, but you may keep some at hand. To pass you need 70\u00a0% and the petal fold task solved.',
  ),
  minutes: 25,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    q('base-a', 15, 'base', mcq('origami.x.m02-base-a',
      B('Развёрнутая база показывает четыре следа: обе диагонали — долины, обе средние линии — горы, если смотреть на цветную сторону. Какая это база?', 'An unfolded base shows four creases: seen from the coloured side, both diagonals are valleys and both middle lines are mountains. Which base is it?'),
      options(
        [B('Предварительная форма.', 'The preliminary base.'), B('Диагонали-долины и средние линии-горы собирают лист в квадрат с четырьмя клапанами: это предварительная форма.', 'Valley diagonals and mountain middle lines collapse the sheet into a square with four flaps: this is the preliminary base.')],
        [B('Бомбочка.', 'The waterbomb base.'), B('С цветной стороны бомбочка выглядит наоборот: средние линии долины, диагонали горы. Это та же предварительная форма, вывернутая наизнанку, поэтому важно, с какой стороны смотреть.', 'Seen from the coloured side, the waterbomb base looks the other way round: middle lines valleys, diagonals mountains. It is the same preliminary base turned inside out, so the side you look from matters.')],
        [B('Воздушный змей, у которого две стороны легли на диагональ.', 'The kite base, with two sides laid on the diagonal.'), B('У змея нет следов средних линий: две стороны кладут на одну диагональ.', 'The kite has no middle-line creases: two sides are laid on one diagonal.')],
      ), ['origami.preliminary-base', 'origami.waterbomb-base'])),
    q('base-b', 15, 'base', mcq('origami.x.m02-base-b',
      B('Развёрнутая база показывает след одной диагонали и два следа, которые идут от одного её конца и делят пополам углы между диагональю и сторонами. Какая это база?', 'An unfolded base shows the crease of one diagonal and two creases that run from one of its ends and halve the angles between the diagonal and the sides. Which base is it?'),
      options(
        [B('Воздушный змей.', 'The kite base.'), B('Две стороны, положенные на диагональ, оставляют следы, которые делят пополам углы у одного конца диагонали.', 'Two sides laid on the diagonal leave creases that halve the angles at one end of the diagonal.')],
        [B('Рыба.', 'The fish base.'), B('У рыбы такие следы идут от обоих концов диагонали, и между ними ещё складки клапанов.', 'The fish has such creases from both ends of the diagonal, with the flap folds between them.')],
        [B('Птица.', 'The bird base.'), B('Птица начинается с предварительной формы, у которой следы обеих диагоналей и средних линий.', 'The bird base starts from the preliminary base, with the creases of both diagonals and middle lines.')],
      ), ['origami.kite-base', 'origami.fish-base'])),
    q('collapse-a', 15, 'collapse', order('origami.x.m02-collapse-a',
      B('Расставьте по порядку действия, которые собирают предварительную форму.', 'Put in order the actions that collapse the preliminary base.'),
      [
        B('Положить квадрат цветной стороной вверх и сделать долинами следы обеих диагоналей.', 'Lay the square coloured side up and crease both diagonals as valleys.'),
        B('Перевернуть лист и сделать долинами следы обеих средних линий.', 'Turn the sheet over and crease both middle lines as valleys.'),
        B('Перевернуть лист обратно цветной стороной вверх.', 'Turn the sheet back, coloured side up.'),
        B('Свести два противоположных угла вниз, давая средним линиям сложиться внутрь.', 'Bring two opposite corners down, letting the middle lines fold inwards.'),
        B('Прижать модель плоско: квадрат с двумя клапанами спереди и двумя сзади.', 'Press the model flat: a square with two flaps in front and two behind.'),
      ], ['origami.preliminary-base'])),
    q('collapse-b', 15, 'collapse', mcq('origami.x.m02-collapse-b',
      B('Вы собираете лист по следам обеих диагоналей и средних линий, и он складывается в треугольник, а не в квадрат. Что вы сделали не так, если хотели предварительную форму?', 'You collapse a sheet along the creases of both diagonals and middle lines, and it folds into a triangle instead of a square. What went wrong if you wanted the preliminary base?'),
      options(
        [B('Лист собран наизнанку: если смотреть на цветную сторону, средние линии согнуты долинами, а диагонали горами.', 'The sheet was collapsed inside out: seen from the coloured side, the middle lines were bent as valleys and the diagonals as mountains.'), B('Так собирается бомбочка, то есть та же база, вывернутая наизнанку: в центре основания сходятся середины сторон, а углы расходятся к концам. Для предварительной формы диагонали должны быть долинами, а средние линии горами, если смотреть на цветную сторону.', 'That collapses the waterbomb base, the same base turned inside out: the middles of the sides meet in the middle of the base, and the corners spread to its ends. For the preliminary base the diagonals must be valleys and the middle lines mountains, seen from the coloured side.')],
        [B('Не хватает следа одной диагонали, поэтому лист не может собраться: каждая из четырёх половинок диагоналей должна быть намечена заранее.', 'The crease of one diagonal is missing, so the sheet cannot collapse: each of the four halves of the diagonals has to be creased in advance, before the collapse begins.'), B('Без одного следа лист не соберётся вовсе. Треугольник получается из полного узора, собранного наизнанку.', 'Without one crease the sheet does not collapse at all. A triangle comes from the full pattern collapsed inside out.')],
        [B('Лист был прямоугольным.', 'The sheet was rectangular.'), B('Из прямоугольника не получилось бы ни ровного треугольника, ни квадрата. Причина в направлении складок.', 'A rectangle would give neither a neat triangle nor a square. The cause is the direction of the folds.')],
      ), ['origami.preliminary-base', 'origami.waterbomb-base'])),
    q('reverse-a', 15, 'reverse', mcq('origami.x.m02-reverse-a',
      B('Узкий клапан из двух половин смотрит вниз. Его нужно направить вверх так, чтобы кончик оказался между половинами тела и был виден с обеих сторон. Какой приём выбрать?', 'A narrow flap of two halves points down. It must point up so that its tip lies between the halves of the body and shows from both sides. Which move do you choose?'),
      options(
        [B('Внутреннюю обратную складку.', 'An inside reverse fold.'), B('Внутренняя обратная складка выворачивает клапан между его половинами и сохраняет симметрию.', 'An inside reverse fold turns the flap between its halves and keeps the symmetry.')],
        [B('Складку долиной через все слои.', 'A valley fold through all layers.'), B('Долина положит клапан на одну сторону модели, и с другой стороны его не будет видно.', 'A valley lays the flap on one side of the model, and it will not show from the other side.')],
        [B('Расплющивание.', 'A squash fold.'), B('Расплющивание раскрывает клапан и кладёт его плоско, а не меняет его направление.', 'A squash fold opens the flap and lays it flat rather than changing its direction.')],
      ), ['origami.inside-reverse'])),
    q('reverse-b', 15, 'reverse', mcq('origami.x.m02-reverse-b',
      B('На шее птицы нужно сделать голову так, чтобы слои шеи охватили её снаружи, как капюшон. Какой приём выбрать?', 'A head must be made on a bird’s neck so that the layers of the neck wrap round it from outside like a hood. Which move do you choose?'),
      options(
        [B('Внешнюю обратную складку.', 'An outside reverse fold.'), B('Внешняя обратная складка выворачивает слои клапана наружу, и они охватывают кончик.', 'An outside reverse fold turns the layers of the flap outwards, and they wrap round the tip.')],
        [B('Внутреннюю обратную складку.', 'An inside reverse fold.'), B('Внутренняя прячет кончик между слоями, а здесь слои должны оказаться снаружи.', 'An inside fold hides the tip between the layers, while here the layers must end up outside.')],
        [B('Лепесток.', 'A petal fold.'), B('Лепесток делает из широкого клапана узкий и не меняет направления кончика.', 'A petal fold makes a wide flap narrow and does not change the direction of the tip.')],
      ), ['origami.outside-reverse'])),
    q('petal-a', 25, 'petal', mcq('origami.x.m02-petal-a',
      B('Предварительная форма лежит открытым концом к вам, на верхнем слое три следа лепестка. Вы поднимаете нижний угол верхнего слоя вверх и прижимаете края к середине. Какой станет модель спереди?', 'The preliminary base lies open end towards you, with three petal creases on the top layer. You lift the bottom corner of the top layer and press the edges to the middle. What does the model look like from the front?'),
      options(
        [B('Длинный узкий ромб, заметно выше прежнего квадрата, с поднятым клапаном спереди.', 'A long narrow diamond, clearly taller than the square was, with the raised flap in front.'), B('Нижний угол уходит вверх и становится новой верхней вершиной, а края сходятся к середине, поэтому модель вытягивается в ромб.', 'The bottom corner goes up and becomes the new top point, and the edges meet in the middle, so the model stretches into a diamond.')],
        [B('Тот же квадрат, только с отогнутым вниз верхним треугольником, потому что лепесток складывается по горизонтальному следу вниз.', 'The same square, only with the top triangle folded down, because the petal folds downwards along the level crease.'), B('Так выглядит модель после одной поперечной складки, без подъёма слоя. Лепесток поднимает нижний угол вверх.', 'That is the model after just the cross fold, without lifting the layer. A petal fold lifts the bottom corner up.')],
        [B('Треугольник.', 'A triangle.'), B('Треугольник даёт бомбочка. Лепесток вытягивает квадрат в ромб.', 'A triangle is the waterbomb base. A petal fold stretches the square into a diamond.')],
      ), ['origami.petal-fold'], ), true),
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
        [B('В расплющивании этого клапана: корешок лёг не на среднюю линию.', 'In the squash fold of that flap: the spine did not land on the middle line.'), B('Каждый клапан проходит одинаковые шаги, и отличие одного значит, что один из его шагов, обычно расплющивание, сделан неровно.', 'Each flap goes through the same steps, and when one differs, one of its steps, usually the squash, was made unevenly.')],
        [B('В предварительной форме.', 'In the preliminary base.'), B('Ошибка в предварительной форме испортила бы все четыре клапана, а не один.', 'A mistake in the preliminary base would have spoilt all four flaps, not one.')],
        [B('Ошибки нет: клапаны лягушки всегда разные, потому что два из них станут передними лапами, а два задними.', 'There is no mistake: frog flaps always differ, because two of them become the front legs and two the back legs.'), B('Все четыре клапана базы «лягушка» одинаковы, потому что складываются одинаковыми шагами.', 'All four flaps of the frog base are the same, because they are folded by the same steps.')],
      ), ['origami.frog-base', 'origami.squash'])),
    q('wrong-b', 15, 'wrong', mcq('origami.x.m02-wrong-b',
      B('После шага «поднимите шею внутренней обратной складкой» рисунок показывает шею между крыльями, а у вас шея лежит поверх переднего крыла. Что произошло?', 'After the step “raise the neck with an inside reverse fold” the drawing shows the neck between the wings, but yours lies over the front wing. What happened?'),
      options(
        [B('Вместо обратной складки сделана долина через все слои.', 'A valley through all layers was made instead of a reverse fold.'), B('Долина кладёт клапан поверх модели. Обратная складка выворачивает его между крыльями.', 'A valley lays the flap over the model. A reverse fold turns it between the wings.')],
        [B('Шею не сузили.', 'The neck was not narrowed.'), B('Несуженная шея выйдет широкой, но всё равно встанет между крыльями, если сделать обратную складку.', 'An unnarrowed neck comes out wide but still stands between the wings if a reverse fold is made.')],
        [B('Крылья опущены слишком рано.', 'The wings were lowered too early.'), B('Положение крыльев не меняет того, куда ложится шея: это решает вид складки.', 'The position of the wings does not change where the neck lies: the kind of fold decides that.')],
      ), ['origami.inside-reverse'])),
  ],
};
