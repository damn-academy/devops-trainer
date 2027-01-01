// Module 10, lesson 1 «Сетка» (plan §7, module 10, item 1): 16, 32 and 64
// divisions, two ways to fold them, and the living model
// origami.m10.grid-error, which shows how the error of one fold spreads.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, howto, learn, mcq, multi, options, quiz, text, widget } from './kit';
import { after, no, pick, yes } from '../pick-kit';
import { M10S, src } from './sources';

export const GRID_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-grid-why-halving',
    bi(
      'Вы складываете сетку 32×32 на квадрате со стороной 25' + NB + 'см и каждый раз ошибаетесь примерно на полмиллиметра. Какой порядок складок даст сетку, у которой ни одна линия не уедет далеко от своего места?',
      'You are folding a 32×32 grid on a 25' + NB + 'cm square, and each fold is off by about half a millimetre. Which order of folds gives a grid in which no line drifts far from its place?',
    ),
    options(
      [
        bi('Сначала лист пополам, потом края к средней складке, потом каждую полосу снова пополам, и так пять раз.', 'First the sheet in half, then the edges to the middle crease, then every strip in half again, five times over.'),
        bi('Каждая новая складка ложится посередине между двумя готовыми, поэтому ошибки соседних складок не складываются в длинную цепочку.', 'Every new crease lands midway between two finished ones, so the errors of neighbouring creases do not add up into a long chain.'),
      ],
      [
        bi('Отложить ширину одной клетки от края, а затем каждую следующую складку отмерять от предыдущей.', 'Measure the width of one cell from the edge, then measure every next crease from the previous one.'),
        bi('Так каждая складка наследует ошибку всех предыдущих, и к дальнему краю набегает несколько миллиметров, а последняя полоса выходит заметно шире или уже остальных.', 'This way every crease inherits the error of all the previous ones, several millimetres build up towards the far edge, and the last strip comes out noticeably wider or narrower than the rest.'),
      ],
      [
        bi('Порядок не важен: если каждая складка ошибается на полмиллиметра, вся сетка тоже ошибается на полмиллиметра.', 'The order does not matter: if every fold is off by half a millimetre, the whole grid is off by half a millimetre too.'),
        bi('Ошибка складки ложится на место, от которого отмеряют следующую складку, поэтому порядок решает, будут ли ошибки накапливаться.', 'A fold’s error shifts the place from which the next crease is measured, so the order decides whether the errors build up.'),
      ],
    ),
    ['origami.grid', 'origami.accuracy'],
    bi(
      'При делении пополам у каждой новой складки две опоры, и обе лежат недалеко: ошибка остаётся порядка ошибки нескольких складок. При отмеривании от предыдущей складки опора одна и она уже сдвинута, поэтому ошибка растёт с каждой линией.',
      'When halving, every new crease has two references, both close by, so the error stays of the order of a few folds. When measuring from the previous crease, there is one reference and it has already moved, so the error grows with every line.',
    ),
  ),
  mcq(
    'origami.q.m10-grid-cell',
    bi(
      'Лист со стороной 25' + NB + 'см разделили на 32 части. Какой ширины получилась одна клетка сетки?',
      'A sheet with a 25' + NB + 'cm side has been divided into 32 parts. How wide is one cell of the grid?',
    ),
    options(
      [bi('Около 7,8' + NB + 'мм.', 'About 7.8' + NB + 'mm.'), bi('250' + NB + 'мм делить на 32 — это 7,8' + NB + 'мм.', '250' + NB + 'mm divided by 32 is 7.8' + NB + 'mm.')],
      [bi('Около 3,9' + NB + 'мм.', 'About 3.9' + NB + 'mm.'), bi('Такая клетка получится при 64 делениях, а не при 32.', 'A cell this size comes from 64 divisions, not 32.')],
      [bi('Около 15,6' + NB + 'мм.', 'About 15.6' + NB + 'mm.'), bi('Такая клетка получится при 16 делениях, а не при 32.', 'A cell this size comes from 16 divisions, not 32.')],
    ),
    ['origami.grid'],
    bi(
      'Ширина клетки равна стороне листа, делённой на число делений. Чем меньше клетка, тем толще пачка слоёв в каждой ступеньке и тем заметнее ошибка в полмиллиметра.',
      'The width of a cell is the side of the sheet divided by the number of divisions. The smaller the cell, the thicker the stack of layers in each pleat and the more a half-millimetre error shows.',
    ),
  ),
  multi(
    'origami.q.m10-grid-tips',
    bi('Какие приёмы делают сетку точнее? Отметьте все верные.', 'Which habits make a grid more accurate? Mark every right one.'),
    [
      {
        text: bi('Подводить край листа или складку к готовой складке, а не на глаз к середине.', 'Bring an edge or a crease to a finished crease, not to a middle judged by eye.'),
        correct: true,
        why: bi('Готовая складка — опорная линия, и край, подведённый к ней, ложится точно на неё.', 'A finished crease is a reference line, and an edge brought to it lands right on it.'),
      },
      {
        text: bi('Брать тонкую плотную бумагу и лист побольше, если клеток много.', 'Use thin, crisp paper and a bigger sheet when there are many cells.'),
        correct: true,
        why: bi('На тонкой бумаге слои ступенек тоньше, а на большом листе клетка шире, и та же ошибка составляет меньшую долю клетки.', 'On thin paper the layers of the pleats are thinner, and on a bigger sheet the cell is wider, so the same error is a smaller share of the cell.'),
      },
      {
        text: bi('Сначала разгладить складку ногтем, а уже потом совмещать край с линией.', 'Sharpen the crease with a fingernail first and only then line up the edge.'),
        why: bi('Порядок обратный: сначала край точно совмещают с линией и держат, и только потом проглаживают складку. Проглаженная складка уже не сдвинется.', 'The order is the other way round: first the edge is lined up exactly and held, and only then the crease is sharpened. A sharpened crease will not move any more.'),
      },
      {
        text: bi('Чтобы не тратить время, складывать сразу несколько слоёв листа, сложенного гармошкой.', 'To save time, fold several layers of a sheet folded like an accordion at once.'),
        why: bi('В пачке слоёв внутренние слои ложатся не там, где наружные, и складки на разных слоях расходятся.', 'In a stack of layers the inner layers land elsewhere than the outer ones, and the creases on different layers part ways.'),
      },
    ],
    ['origami.grid', 'origami.accuracy'],
    bi(
      'Точность сетки держится на опорных линиях и на материале: край подводят к готовой складке, проглаживают только после того, как совместили, и складывают по одному слою.',
      'A grid’s accuracy rests on reference lines and on the material: an edge is brought to a finished crease, sharpened only after it is lined up, and folded one layer at a time.',
    ),
  ),
];

export const gridLesson: Lesson = {
  id: 'origami.grid',
  block: BLOCK,
  title: bi('Сетка', 'The grid'),
  summary: bi(
    'Почти каждый узор из повторяющихся складок начинается с сетки предварительных складок. Урок показывает, как сложить сетку на 16, 32 и 64 деления так, чтобы ошибки отдельных складок не накапливались, и почему для этого лист делят пополам, а не отмеривают полосу за полосой.',
    'Almost every pattern of repeating folds starts with a grid of precreases. The lesson shows how to fold a grid of 16, 32 and 64 divisions so that the errors of single folds do not build up, and why the sheet is halved for it rather than measured strip by strip.',
  ),
  introduces: ['origami.grid'],
  uses: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.reference-point', 'origami.accuracy', 'origami.pleat', 'origami.haga-thirds'],
  tier: 'core',
  minutes: 25,
  sources: src([M10S.langTwists, M10S.huffmanTess]),
  sections: [
    text(
      'hook',
      'hook',
      'Вы открыли в каталоге мозаику из четырёх поворотов, сложенную из одного листа, и её первый шаг говорит: «Сложите сетку 8×8». Для сетки побольше, 32×32, это 62 складки, по 31 в каждом направлении, и от каждой зависит, сойдутся ли потом повороты. Если линии сетки разъедутся хотя бы на миллиметр, ступеньки соседних поворотов не совпадут, бумага вздуется, и мозаика не ляжет. Поэтому сетку складывают по правилам, которые не дают ошибкам копиться.\n\nВ этом уроке вы увидите на живой модели, как ошибки накапливаются при двух способах складывания, и сложите на бумаге гармошку — полосу, разделённую на равные части. К концу урока вы будете знать, каким способом складывать сетку на 16, 32 и 64 деления и как проверить, что она получилась ровной.',
      'You have opened a mosaic of four twists folded from one sheet in the catalogue, and its first step says: “Fold an 8×8 grid.” For a bigger grid, 32×32, that is 62 creases, 31 in each direction, and each one decides whether the twists will meet later. If the grid lines drift by even a millimetre, the pleats of neighbouring twists will not coincide, the paper will bulge, and the mosaic will not lie flat. That is why a grid is folded by rules that keep errors from piling up.\n\nIn this lesson you will see on a living model how errors build up with two ways of folding, and you will fold an accordion on paper: a strip divided into equal parts. By the end of the lesson you will know how to fold a grid of 16, 32 and 64 divisions and how to check that it came out even.',
    ),
    text(
      'what',
      'explain',
      'В пятом модуле вы делали предварительные складки: складывали лист и разворачивали его, чтобы след складки остался на бумаге и пригодился позже. Если такие складки делят лист на равные полосы и в одном, и в другом направлении, получается [[origami.grid|сетка]]: лист расчерчен складками на одинаковые квадратные клетки. По линиям сетки потом складывают ступеньки и повороты, а точки пересечения линий служат опорными точками для всех следующих шагов.\n\nЧисло делений почти всегда равно степени двойки: 8, 16, 32 или 64. Так получается потому, что сетку складывают делением пополам, а пополам можно делить сколько угодно раз, не измеряя ничего линейкой. Если в схеме нужна сетка на 12 или 24 деления, первым делом лист делят на трети способом Хаги из пятого модуля, а дальше снова делят пополам.\n\nСначала все линии сетки обычно складывают долинами с одной стороны листа. Гору или долину каждой линии назначают уже тогда, когда складывают сам узор: предварительную складку можно перегнуть в обратную сторону, и бумага послушно сложится по уже намеченной линии.',
      'In module 5 you made precreases: you folded the sheet and unfolded it so that the trace of the fold stayed on the paper for later. When such creases divide the sheet into equal strips in both directions, the result is a [[origami.grid|grid]]: the sheet is ruled by creases into identical square cells. Pleats and twists are later folded along the grid lines, and the points where the lines cross serve as reference points for every later step.\n\nThe number of divisions is almost always a power of two: 8, 16, 32 or 64. That is because a grid is folded by halving, and you can halve as many times as you like without measuring anything with a ruler. When a diagram needs a grid of 12 or 24 divisions, the sheet is first divided into thirds with the Haga method from module 5 and then halved again.\n\nAll grid lines are usually folded first as valleys from one side of the sheet. Whether each line becomes a mountain or a valley is decided later, when the pattern itself is folded: a precrease can be bent the other way, and the paper folds along the line it already has.',
    ),
    text(
      'look-intro',
      'look',
      'Ниже живая модель того, как складывают сетку. На ней полоса длиной 25' + NB + 'см, то есть сторона обычного листа для узоров из повторяющихся складок, делится на 16, 32 или 64 части двумя способами. Верхняя полоса сложена делением пополам: сначала одна складка посередине, потом по одной посередине каждой половины, и так далее, так что каждая новая складка ложится между двумя готовыми. Нижняя полоса сложена отмериванием: от края отложена ширина одной клетки, а каждая следующая складка отложена на ту же ширину от предыдущей.\n\nНастоящая рука никогда не кладёт складку точно, и модель добавляет к каждой складке маленькую случайную ошибку, не больше заданной вами. Над каждой полосой короткими серыми рисками отмечены места, где складки должны быть, а сами складки нарисованы цветными линиями: зелёная лежит не дальше 0,5' + NB + 'мм от своей риски, жёлтая дальше, красная дальше 1,5' + NB + 'мм. Под полосой столбик у каждой складки показывает, куда и насколько она уехала, причём сдвиг увеличен в пять раз, иначе его не разглядеть. Внизу модель пишет самую большую ошибку каждого способа.',
      'Below is a living model of folding a grid. A strip 25' + NB + 'cm long, the side of a usual sheet for patterns of repeating folds, is divided into 16, 32 or 64 parts in two ways. The upper strip is folded by halving: first one crease in the middle, then one in the middle of each half, and so on, so every new crease lands between two finished ones. The lower strip is folded by measuring: the width of one cell is laid off from the edge, and every next crease is laid off the same width from the previous one.\n\nA real hand never places a crease exactly, so the model adds a small random error to every crease, no larger than the bound you set. Above each strip, short grey ticks mark where the creases should be, and the creases themselves are coloured lines: a green one lies within 0.5' + NB + 'mm of its tick, a yellow one farther, a red one more than 1.5' + NB + 'mm away. Under the strip, a bar at each crease shows which way and how far it drifted, magnified five times, because otherwise you could not see it. At the bottom the model gives the worst error of each method.',
    ),
    howto(
      'howto',
      'Начните с 32 делений и неточности 0,4' + NB + 'мм: столько ошибается аккуратная, но не идеальная рука. Сравните две полосы и два числа внизу, а потом нажмите «Сложить заново» несколько раз: ошибки каждый раз новые, но картина повторяется. Затем переключитесь на 64 деления и посмотрите, какой способ испортился сильнее, а напоследок сдвиньте ползунок «Неточность одной складки» к 1' + NB + 'мм. Обратите внимание на последнюю полосу нижнего способа: модель пишет её ширину под вторым числом.',
      'Start with 32 divisions and an error of 0.4' + NB + 'mm: that is how far off a careful but imperfect hand is. Compare the two strips and the two numbers at the bottom, then press “Fold again” a few times: the errors are new each time, but the picture repeats. Then switch to 64 divisions and see which method got worse, and finally move the “Error of one fold” slider towards 1' + NB + 'mm. Watch the last strip of the lower method: the model gives its width under the second number.',
    ),
    widget('grid-error', 'look', 'origami.m10.grid-error', {}),
    text(
      'look-after',
      'explain',
      'На верхней полосе столбики короткие и разбросаны в обе стороны без системы: каждая складка ошиблась сама по себе, а её соседи не унаследовали эту ошибку целиком, потому что опираются ещё и на другую складку. На нижней полосе столбики растут к дальнему краю: каждая складка сдвинута вместе со всеми предыдущими, и сдвиги складываются. В среднем при 32 делениях и неточности 0,4' + NB + 'мм деление пополам даёт около 0,7' + NB + 'мм самой большой ошибки, а отмеривание около 1,5' + NB + 'мм; при 64 делениях разница становится почти втрое больше, и вся накопленная ошибка достаётся последней полосе.\n\nИз этого следует правило, которое пригодится в каждом уроке модуля: сетку складывают уровнями, каждый уровень делит пополам полосы предыдущего, а край или складку подводят к готовой складке, а не к месту, найденному на глаз.',
      'On the upper strip the bars are short and scattered both ways without a pattern: each crease erred on its own, and its neighbours did not inherit that error in full, because they also rest on another crease. On the lower strip the bars grow towards the far edge: every crease is shifted together with all the previous ones, and the shifts add up. On average, with 32 divisions and an error of 0.4' + NB + 'mm, halving gives a worst error of about 0.7' + NB + 'mm and measuring about 1.5' + NB + 'mm; with 64 divisions the gap grows to almost three times, and all the accumulated error lands on the last strip.\n\nThis gives a rule you will need in every lesson of the module: a grid is folded in levels, each level halves the strips of the one before, and an edge or a crease is brought to a finished crease, never to a place judged by eye.',
    ),
    text(
      'try-intro',
      'try',
      'Теперь сложите полосу на бумаге. Гармошка — это лист, разделённый складками на равные полосы, которые складываются поочерёдно горой и долиной, как мехи. Это половина сетки: те же линии, но только в одном направлении. Возьмите квадрат со стороной 15–25' + NB + 'см и пройдите шаги в плеере. После каждого шага плеер спросит, похожа ли ваша бумага на эталон, а если нет, покажет ошибки, которые на этом шаге делают чаще всего.',
      'Now fold a strip on paper. An accordion is a sheet divided by creases into equal strips that fold alternately as mountains and valleys, like bellows. It is half a grid: the same lines, in one direction only. Take a square with a 15–25' + NB + 'cm side and go through the steps in the player. After each step the player asks whether your paper looks like the reference and, if not, shows the mistakes most often made at that step.',
    ),
    learn('accordion', 'accordion'),
    text(
      'check',
      'practice',
      'Проверить готовую сетку можно без линейки. Сложите гармошку стопкой и посмотрите на неё с торца: если все полосы одинаковые, края слоёв лежат один над другим, а если одна полоса шире, её край выступает. Второй способ подходит для сетки в двух направлениях: посмотрите на лист против света, и линии должны образовать ровные клетки, без клина у дальнего края.\n\nДля сетки на 32 деления берут бумагу тоньше обычной и лист не меньше 25' + NB + 'см. На листе со стороной 25' + NB + 'см клетка выходит шириной около 7,8' + NB + 'мм, и в каждой ступеньке ляжет по три слоя бумаги, поэтому толстая бумага не даст ступенькам лечь плотно. Край к линии сначала точно совмещают и прижимают пальцем и только потом проглаживают складку ногтем: проглаженную складку уже не сдвинуть.',
      'You can check a finished grid without a ruler. Fold the accordion into a stack and look at it end on: if all strips are equal, the edges of the layers lie one above the other, and if one strip is wider, its edge sticks out. A second check suits a grid in both directions: hold the sheet against the light, and the lines should form even cells without a wedge at the far edge.\n\nA 32-division grid calls for paper thinner than usual and a sheet of at least 25' + NB + 'cm. On a sheet with a 25' + NB + 'cm side a cell is about 7.8' + NB + 'mm wide, and every pleat will hold three layers of paper, so thick paper will not let the pleats lie tight. An edge is first lined up exactly with the line and held down with a finger, and only then is the crease sharpened with a fingernail: a sharpened crease cannot be moved.',
    ),
    quiz('quiz', GRID_QUIZ),
    pick('exit-accordion-eighths', {
      prompt: bi('Гармошку на восемь полос складывают в три уровня. Какая картинка показывает лист, на котором закончен третий уровень?', 'An eight-strip accordion is folded in three levels. Which picture shows the sheet with the third level finished?'),
      options: [
        yes({ pic: after('origami.model.accordion', 3) }, bi('Семь складок делят лист на восемь равных полос: третий уровень разделил пополам каждую из четырёх полос второго уровня. Теперь складки перекладывают горами и долинами.', 'Seven creases divide the sheet into eight equal strips: the third level halved each of the four strips of the second. Now the creases are rearranged into mountains and valleys.')),
        no({ pic: after('origami.model.accordion', 2) }, bi('Здесь три складки и четыре полосы: это второй уровень. Каждую полосу нужно разделить пополам ещё раз.', 'There are three creases and four strips here: this is the second level. Each strip has to be halved once more.')),
        no({ pic: after('origami.model.accordion', 1) }, bi('Здесь одна средняя складка: это первый уровень, от которого отсчитывают все остальные складки.', 'There is one middle crease here: this is the first level, from which all the other creases are measured.')),
      ],
    }),
    text(
      'exit',
      'exit',
      'Сетка готова, и следующий урок использует её по назначению. Четыре ступеньки, сложенные вокруг квадрата в центре сетки, заставляют этот квадрат повернуться, и с этого поворота начинаются почти все мозаики из складок, которые после складывания ложатся плоско.',
      'The grid is ready, and the next lesson puts it to use. Four pleats folded round a square at the centre of the grid make that square turn, and almost every fold mosaic that lies flat once folded starts from this twist.',
    ),
  ],
};
