// Module 11, lesson 1 «Гиперболический параболоид»: the square with concentric
// squares and both diagonals that twists into a saddle by itself. The living
// model is fold.sim on the catalogue model origami.model.hypar with the
// fold-percent slider. History (Albers' preliminary course at the Bauhaus,
// 1927–1928) and the 2011 result that the model cannot fold with exactly its
// creases are told with their sources. Rulings and developable surfaces are
// not named here: the next lesson introduces them.

import type { Lesson, QuizItem } from '../../../core/types';
import { M11, src } from './sources';
import { bi, mcq, note, options, text, howto, widget } from './shared';

export const HYPAR_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m11-hypar-pattern',
    bi('Из каких складок состоит узор гиперпараболоида?', 'What creases make up the pattern of the hypar?'),
    options(
      bi('Из концентрических квадратов, которые чередуются горой и долиной, и двух диагоналей листа.', 'Concentric squares that alternate mountain and valley, and the two diagonals of the sheet.'),
      [
        bi('Из концентрических квадратов, сложенных одними долинами, без диагоналей.', 'Concentric squares folded as valleys only, without diagonals.'),
        bi('Если все кольца сложить долиной, складки не образуют гармошку: соседние кольца должны чередоваться, а диагонали нужны, чтобы складки колец могли повернуть в углах.', 'If every ring is a valley, the creases do not form an accordion: neighbouring rings have to alternate, and the diagonals let the ring creases turn at the corners.'),
      ],
      [
        bi('Из сетки 8 на 8 клеток, сложенной гармошкой в обе стороны.', 'An 8 by 8 grid folded as an accordion both ways.'),
        bi('Сетку вы складывали в модуле о тесселяциях, а у гиперпараболоида складки идут только по сторонам вложенных квадратов и по диагоналям.', 'You folded grids in the tessellation module, while the hypar has creases only along the sides of the nested squares and along the diagonals.'),
      ],
    ),
    ['origami.hypar'],
    bi(
      'Узор гиперпараболоида записывается в одну строку: квадраты, вложенные друг в друга, и обе диагонали. Каждое кольцо между соседними квадратами вместе с соседним образует складку-гармошку, а диагонали позволяют этим складкам повернуть на углах квадрата.',
      'The pattern of the hypar fits on one line: squares nested inside each other and both diagonals. Each ring between neighbouring squares makes a pleat together with the next one, and the diagonals let these pleats turn at the corners of the square.',
    ),
  ),
  mcq(
    'origami.q.m11-hypar-shape',
    bi('Вы сложили все складки гиперпараболоида и отпустили модель. Как она выглядит?', 'You have put in all the creases of the hypar and let the model go. What does it look like?'),
    options(
      bi('Как седло: два противоположных угла квадрата поднялись, а два других опустились.', 'Like a saddle: two opposite corners of the square have gone up and the other two down.'),
      [
        bi('Как пирамида: все четыре угла опустились, а центр поднялся.', 'Like a pyramid: all four corners have gone down and the centre has risen.'),
        bi('Пирамида получилась бы, если бы углы вели себя одинаково. У гиперпараболоида соседние углы уходят в разные стороны, поэтому выходит седло.', 'A pyramid would appear if all corners behaved alike. In the hypar, neighbouring corners go opposite ways, which makes a saddle.'),
      ],
      [
        bi('Как плоский квадрат меньшего размера: все кольца легли друг на друга ровной стопкой.', 'Like a smaller flat square: all the rings have stacked neatly on top of each other in one pile.'),
        bi('Кольца сложились бы плоско только в гармошку на каждой стороне по отдельности; в углах складки колец сходятся на диагоналях, и плоско сложить всё сразу не получается.', 'The rings would fold flat only as a separate accordion on each side; at the corners the ring creases meet on the diagonals, and everything cannot be folded flat at once.'),
      ],
    ),
    ['origami.hypar'],
    bi(
      'Бумага между складками стремится остаться ровной, а складки — остаться сложенными. Модель останавливается там, где эти стремления уравновесились, и это положение — седло с двумя поднятыми и двумя опущенными углами.',
      'The paper between creases tends to stay flat, and the creases tend to stay folded. The model settles where these tendencies balance, and that position is a saddle with two raised and two lowered corners.',
    ),
  ),
  mcq(
    'origami.q.m11-hypar-extra',
    bi(
      'Что доказали в 2011 году Эрик и Мартин Демейны, Ви Харт, Грегори Прайс и Томохиро Тати о гиперпараболоиде?',
      'What did Erik and Martin Demaine, Vi Hart, Gregory Price and Tomohiro Tachi prove about the hypar in 2011?',
    ),
    options(
      bi(
        'Бумага нулевой толщины не может сложиться в эту модель только по её складкам; с дополнительными складками может, и настоящая бумага, видимо, добавляет их сама, мелкие, почти незаметные.',
        'Zero-thickness paper cannot fold into this model along its creases alone; with additional creases it can, and real paper apparently adds them by itself, very small ones.',
      ),
      [
        bi('Модель складывается в точный гиперболический параболоид.', 'The model folds into an exact hyperbolic paraboloid.'),
        bi('Это давнее предположение так и не доказано, и авторы прямо пишут об этом; доказали они обратное утверждение о самих складках.', 'This old assumption has never been proved, and the authors say so; what they proved concerns the creases themselves.'),
      ],
      [
        bi('Модель впервые сложили в их лаборатории.', 'The model was first folded in their laboratory.'),
        bi('Модель известна с 1927–1928 годов, с подготовительного курса Йозефа Альберса в Баухаусе.', 'The model has been known since 1927–1928, from Josef Albers’ preliminary course at the Bauhaus.'),
      ],
    ),
    ['origami.hypar'],
    bi(
      'Статья называется «(Non)existence of Pleated Folds». В строгой модели бумаги без толщины узор из квадратов и диагоналей не складывается, а если добавить складки, разбивающие кольца на треугольники, складывается. Отсюда вывод: настоящий лист складывается в гиперпараболоид благодаря мелким складкам, которых нет в узоре.',
      'The paper is called “(Non)existence of Pleated Folds”. In the strict model of paper without thickness the pattern of squares and diagonals does not fold, and if creases that split the rings into triangles are added, it does. Hence the conclusion: a real sheet folds into the hypar thanks to small creases that are not in the pattern.',
    ),
  ),
  mcq(
    'origami.q.m11-hypar-flat',
    bi(
      'Ученик наметил восемь колец и обе диагонали, но все кольца сложил долиной. Модель не закручивается и топорщится. Что исправить?',
      'A learner has marked eight rings and both diagonals but folded every ring as a valley. The model does not twist and sticks out at odd angles. What should be fixed?',
    ),
    options(
      bi('Перегнуть каждое второе кольцо горой, чтобы горы и долины чередовались.', 'Refold every second ring as a mountain so that mountains and valleys alternate.'),
      [
        bi('Добавить ещё восемь колец, чтобы складок стало больше и каждая ступенька стала уже.', 'Add eight more rings so that there are more creases and every step becomes narrower.'),
        bi('Число колец меняет только размер ступенек; если направления не чередуются, гармошки не будет при любом числе колец.', 'The number of rings changes only the size of the steps; if the directions do not alternate, there is no accordion with any number of rings.'),
      ],
      [
        bi('Убрать диагонали, они мешают кольцам.', 'Remove the diagonals, they get in the way of the rings.'),
        bi('Без диагоналей складки колец не могут повернуть в углах квадрата, и модель не сложится вовсе.', 'Without the diagonals the ring creases cannot turn at the corners of the square, and the model will not fold at all.'),
      ],
    ),
    ['origami.hypar', 'origami.pleat'],
    bi(
      'Гиперпараболоид — это гармошка, свёрнутая в квадратное кольцо, а гармошка, как вы помните по складке-гармошке из модуля о технике, состоит из чередующихся гор и долин.',
      'The hypar is an accordion wrapped into a square ring, and an accordion, as you remember from the pleat in the technique module, consists of alternating mountains and valleys.',
    ),
  ),
];

export const hypar: Lesson = {
  id: 'origami.hypar',
  block: 'origami',
  title: bi('Гиперболический параболоид', 'The hyperbolic paraboloid'),
  summary: bi(
    'Квадрат с вложенными квадратами и двумя диагоналями сам закручивается в седло, если сложить складки и отпустить его. Вы увидите, как это происходит, на живой модели, узнаете, откуда модель взялась и почему математики спорили о том, как она складывается.',
    'A square with nested squares and two diagonals twists into a saddle by itself once the creases are in and it is let go. You will watch this happen on a living model, learn where the model comes from and why mathematicians argued about how it folds.',
  ),
  introduces: ['origami.hypar'],
  uses: ['origami.valley', 'origami.mountain', 'origami.crease', 'origami.precrease', 'origami.pleat', 'origami.collapse', 'origami.grid', 'origami.tessellation'],
  tier: 'core',
  minutes: 30,
  sources: src([M11.curvedHistory, M11.hyparGC, M11.hyparArxiv, M11.paraboloid], [M11.curvedHistory, M11.hyparGC, M11.ruParaboloid]),
  sections: [
    text(
      'hook',
      'hook',
      'Возьмите квадратный лист, наметьте на нём восемь квадратов, вложенных друг в друга, и обе диагонали, а потом соберите складки и отпустите. Лист не ляжет плоско и не превратится в коробочку: он сам закрутится в седло, у которого два противоположных угла смотрят вверх, а два других вниз. Модель держит форму без клея и опоры, её ставят на стол и подвешивают на нитке, а в руках она пружинит, как живая. В этом уроке вы посмотрите, как складки превращают квадрат в седло, узнаете, откуда эта модель и чем она до сих пор интересна математикам, а в практическом уроке модуля сложите её из настоящей бумаги.',
      'Take a square sheet, mark eight squares nested inside each other and both diagonals on it, then gather the creases and let go. The sheet will not lie flat or turn into a box: it twists by itself into a saddle with two opposite corners pointing up and the other two pointing down. The model holds its shape without glue or support; you can stand it on a table or hang it on a thread, and in your hands it springs like something alive. In this lesson you will watch the creases turn a square into a saddle, learn where the model comes from and why mathematicians still find it interesting, and in the practice lesson of the module you will fold it from real paper.',
    ),
    text(
      'pattern',
      'look',
      'Начнём с узора, по которому складывают модель. Квадраты вложены друг в друга так, что между соседними остаются одинаковые кольца, и складки по сторонам квадратов чередуются: если сторона первого квадрата сложена горой, то сторона второго долиной, третьего снова горой. Вы знаете такое чередование по [[origami.pleat|складке-гармошке]] из модуля о технике: гора и долина рядом укорачивают лист, как мехи гармони. Здесь гармошка свёрнута в квадратное кольцо, и в углах квадратов её складки должны повернуть на 90°. Поворачивать им помогают обе диагонали листа: в углу каждого кольца складка переходит с одной стороны квадрата на соседнюю через диагональ.\n\nТакой лист называют [[origami.hypar|гиперпараболоидом]], или коротко гипаром, по имени поверхности, на которую он похож. Гиперболический параболоид в геометрии — седло: в одну сторону поверхность выгибается вверх, в другую вниз, а через каждую её точку проходят две прямые, целиком лежащие на поверхности. Строители называют гипаром крышу такой формы, и та же поверхность получается у сложенного седлом картофельного чипса.',
      'Let us start with the pattern the model is folded from. The squares are nested so that equal rings remain between neighbours, and the creases along the sides of the squares alternate: if the side of the first square is a mountain, the side of the second is a valley and the third a mountain again. You know this alternation from the [[origami.pleat|pleat]] of the technique module: a mountain and a valley side by side shorten the sheet like the bellows of an accordion. Here the accordion is wrapped into a square ring, and at the corners of the squares its creases have to turn by 90°. Both diagonals of the sheet help them turn: at the corner of each ring the crease passes from one side of the square to the next across the diagonal.\n\nSuch a sheet is called a [[origami.hypar|hypar]], short for hyperbolic paraboloid, after the surface it resembles. In geometry the hyperbolic paraboloid is a saddle: in one direction the surface curves up, in the other down, and through each of its points pass two straight lines lying entirely on the surface. Builders call a roof of this shape a hypar, and a saddle-shaped potato crisp has the same surface.',
    ),
    text(
      'sim-intro',
      'look',
      'Живая модель ниже складывает весь узор гиперпараболоида сразу, как это делают руки, когда собирают заранее намеченные складки. На листе нарисован узор: горы штрихпунктиром, долины штрихом, как на схемах курса. Ползунок под моделью задаёт, насколько сложены складки, от нуля, когда лист плоский, до ста процентов. Начните с нуля и ведите ползунок медленно, следя за углами квадрата и за центром. Сначала кольца приподнимутся ступеньками, как гармошка, а потом, примерно с середины хода, два противоположных угла пойдут вверх, два других вниз, и квадрат перейдёт в седло. Поверните модель и посмотрите на неё сбоку: края квадрата из прямых станут изогнутыми.',
      'The living model below folds the whole hypar pattern at once, the way hands do when they gather creases marked in advance. The pattern is drawn on the sheet: mountains dash-dot and valleys dashed, as in the course’s diagrams. The slider under the model sets how far the creases are folded, from zero, when the sheet is flat, to one hundred percent. Start at zero and move the slider slowly, watching the corners of the square and the centre. First the rings rise in steps like an accordion, and then, roughly from the middle of the range, two opposite corners go up, the other two down, and the square passes into a saddle. Turn the model and look at it from the side: the edges of the square, straight at first, become curved.',
    ),
    howto(
      'sim-how',
      'Перетащите ползунок под моделью, который задаёт долю сложения, от 0 до 100\u00a0% и обратно, а с клавиатуры двигайте его стрелками. Чтобы посмотреть на модель с другой стороны, поверните её перетаскиванием.',
      'Drag the slider under the model, which sets how far it is folded, from 0 to 100\u00a0% and back; from the keyboard, move it with the arrow keys. To look at the model from another side, turn it by dragging.',
    ),
    widget('sim', 'look', 'fold.sim', { model: 'origami.model.hypar', slider: true }),
    text(
      'sim-after',
      'explain',
      'Почему квадрат из всех форм, которые он мог бы принять, выбирает седло? В статье 2011 года Эрик и Мартин Демейны, Ви Харт, Грегори Прайс и Томохиро Тати описывают это так: складывающий наминает все складки и отпускает лист, а дальше физика уравновешивает два стремления. Бумага между складками стремится остаться ровной, а сами складки — остаться сложенными. Если сложить все кольца до конца, гармошки на четырёх сторонах квадрата не сойдутся на диагоналях; если не складывать вовсе, складки распрямятся, хотя бумага помнит сгиб. Седло оказывается положением, где эти силы уравновешены, и живая модель находит его тем же способом: решатель ищет положение, в котором складки сложены на заданную долю, а бумага изогнута как можно меньше.\n\nТа же статья называет ещё одну тонкость, которую видно только на настоящей бумаге. Долго считалось, что модель приближает гиперболический параболоид, но формально это так и не доказали. Зато авторы доказали неожиданное: бумага без толщины, которую рассматривает математика, не может сложиться в эту модель только по её складкам. С дополнительными складками, которые разбивают кольца на треугольники, модель складывается, и авторы делают вывод, что настоящий лист складывается в гипар благодаря мелким складкам, которых в узоре нет. Посмотрите на свой гипар в практическом уроке при боковом свете: между кольцами видны едва заметные изломы. Почему один узор складывается, а другой нет, объясняет модуль о плоской складываемости, а в этом модуле мы держимся наблюдений.',
      'Why does the square choose a saddle? In a 2011 paper Erik and Martin Demaine, Vi Hart, Gregory Price and Tomohiro Tachi put it this way: the folder puts all the creases in and lets the sheet go, and physics then balances two tendencies. The paper between creases tends to stay flat, and the creases tend to stay folded. If all the rings folded completely, the accordions on the four sides of the square would not meet on the diagonals; if they did not fold at all, the creases would straighten although the paper remembers the fold. The saddle is the position where these forces balance, and the living model finds it the same way: the solver looks for the position in which the creases are folded by the given share and the paper is bent as little as possible.\n\nThe same paper names one more subtlety, one that shows only in real paper. It was long believed that the model approximates a hyperbolic paraboloid, but this has never been formally proved. The authors proved something unexpected instead: paper without thickness, the kind mathematics considers, cannot fold into this model along its creases alone. With additional creases that split the rings into triangles, the model folds, and the authors conclude that a real sheet folds into the hypar thanks to small creases that are not in the pattern. Look at your hypar in the practice lesson in side light: faint kinks show between the rings. Why one pattern folds and another does not is the subject of the module on flat foldability; in this module we keep to observation.',
    ),
    text(
      'history',
      'explain',
      'Этой модели почти сто лет, и её начало хорошо известно. Эрик Демейн, который собрал на своём сайте историю объёмных бумажных скульптур, называет самым ранним известным гипаром работу студента подготовительного курса Йозефа Альберса в Баухаусе 1927–1928 годов; снимок этой работы опубликован в книге Ханса Винглера «Bauhaus». Альберс учил проектированию на бумажных моделях: студенты складывали и надрезали лист, не думая о практическом назначении вещи, и узнавали, на что способен сам материал. Гипар вышел из этих упражнений вместе с моделью из концентрических кругов, о которой пойдёт речь в третьем уроке модуля.',
      'The model is almost a hundred years old, and its beginning is well documented. Erik Demaine, who has collected the history of folded paper sculpture on his site, names as the earliest known hypar the work of a student in Josef Albers’ preliminary course at the Bauhaus in 1927–1928; a photograph of that work is published in Hans Wingler’s book “Bauhaus”. Albers taught design through paper models: the students folded and cut sheets without thinking of what the object would be for, and learnt what the material itself could do. The hypar came out of these exercises together with the model of concentric circles that the third lesson of the module is about.',
    ),
    note(
      'practice',
      'practice',
      'В практическом уроке модуля вы сложите гипар из квадрата со стороной 20–25\u00a0см по шагам «Смотреть сборку»: сначала диагонали, затем кольца сгибами к центру и обратно, а в конце сборка всех складок сразу. Если хочется попробовать раньше, откройте модель в каталоге: страница модели покажет те же шаги.',
      'In the practice lesson of the module you will fold the hypar from a 20–25\u00a0cm square by the steps of “Watch the fold”: the diagonals first, then the rings by folding to the centre and back, and at the end gathering all the creases at once. If you want to try earlier, open the model in the catalogue: the model page shows the same steps.',
      bi('Сложить гипар', 'Fold the hypar'),
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по уроку', 'Lesson check'), items: HYPAR_QUIZ.map((q) => q.id) },
  ],
};
