// Lesson origami.paper «Из чего сделана бумага» (module 9, lesson 1): fibres
// and the grain, the weight of a sheet, sizing. The living model shows the
// fibres a fold has to bend along and across the grain.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, explainer, howto, mcq, options, order, quiz, text, titled } from './kit';
import { S9, src } from './sources';

export const PAPER_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.paper-grain',
    bi('Вы складываете модель из листа офисной бумаги и замечаете, что одна складка легла ровно, а перпендикулярная ей получилась рыхлой. В чём причина?', 'You fold a model from a sheet of office paper and notice that one fold lay cleanly, while the fold at right angles to it came out ragged. What is the reason?'),
    options(
      [bi('Первая складка шла вдоль волокон, а вторая поперёк.', 'The first fold ran along the grain, the second across it.'), bi('Вдоль волокон линию пересекают немногие волокна, и складка выходит ровной. Поперёк волокон линия встречает почти каждое волокно, и сгиб получается рыхлым.', 'Along the grain few fibres cross the line, and the fold comes out clean. Across the grain the line meets almost every fibre, and the fold comes out ragged.')],
      [bi('Вторую складку сделали горой, а первую долиной, как на схеме.', 'The second fold was made as a mountain, while the first was a valley.'), bi('Гора — это та же долина с другой стороны листа: бумаге всё равно, с какой стороны на неё смотрят.', 'A mountain is the same valley seen from the other side of the sheet: the paper does not care which side it is looked at from.')],
      [bi('Офисная бумага слишком тонкая для оригами.', 'Office paper is too thin for origami.'), bi('Офисная бумага весит около 80 г/м², она толще ками. Толщина одинакова для обеих складок и не объясняет разницы между ними.', 'Office paper weighs about 80 gsm, thicker than kami. The thickness is the same for both folds and does not explain the difference between them.')],
    ),
    ['origami.paper-grain'],
  ),
  order(
    'origami.q.paper-roll-test',
    bi('Расставьте по порядку шаги, которыми находят направление волокон листа без инструментов.', 'Put in order the steps that find the grain of a sheet without tools.'),
    [
      bi('Слегка сверните лист в трубку, не сминая его, и запомните, насколько легко он гнётся.', 'Roll the sheet loosely into a tube without creasing it, and note how easily it bends.'),
      bi('Поверните лист на четверть оборота и сверните его в другую сторону.', 'Turn the sheet a quarter turn and roll it the other way.'),
      bi('Сравните: в одну сторону лист сворачивается мягче.', 'Compare: one way the sheet rolls more softly.'),
      bi('Волокна идут вдоль оси той трубки, которая свернулась легче.', 'The grain runs along the axis of the tube that rolled more easily.'),
    ],
    ['origami.paper-grain'],
  ),
];

export const paperLesson: Lesson = {
  id: 'origami.paper',
  block: BLOCK,
  title: bi('Из чего сделана бумага', 'What paper is made of'),
  summary: bi(
    'Почему складка вдоль волокон ложится ровно, а поперёк трескается; что означают граммы на квадратный метр и зачем бумагу проклеивают.',
    'Why a fold along the grain lies cleanly and one across it cracks; what grams per square metre mean and why paper is sized.'),
  introduces: ['origami.paper-grain', 'origami.paper-weight-gsm', 'origami.sizing'],
  uses: ['origami.crease', 'origami.valley'],
  tier: 'core',
  minutes: 25,
  sections: [
    text('hook',
      `Одна и та же модель из одного листа выходит чистой, а из другого, такого же на вид, топорщится и трескается на сгибах. Дело не в руках: у бумаги есть внутреннее устройство, и оно решает, какие складки ей даются легко, какие трудно и какие она вообще не выдержит. В этом уроке мы посмотрим на лист под увеличением и разберём три его свойства, о которых говорят все, кто складывает сложные модели: направление волокон, плотность и проклейку.`,
      `The same model comes out clean from one sheet and puckers and cracks at the folds from another that looks the same. It is not your hands: paper has an inner structure, and that structure decides which folds come easily, which come hard and which the paper will not take at all. In this lesson we look at a sheet under magnification and go through the three properties everyone who folds complex models talks about: the grain, the weight and the sizing.`,
      'hook'),
    titled('fibres', bi('Сетка из волокон', 'A mat of fibres'),
      `Бумага — это тонкий лист из спутанных волокон целлюлозы, которые держатся друг за друга водородными связями. Если размочить бумагу в воде и перемешать, связи рвутся, и волокна снова расходятся: так бумагу перерабатывают.

На бумагоделательной машине мокрая масса движется по бегущей сетке, и от тряски волокна разворачиваются вдоль хода машины. Поэтому у машинной бумаги есть **направление волокон**: большая часть волокон лежит в одну сторону. Переплётчики давно знают, что складка вдоль волокон выходит точной и ложится плоско, а поперёк волокон получается бугристой и норовит раскрыться. Для складывания это означает простую вещь: каждая складка гнёт только те волокна, которые её пересекают, а вдоль волокон таких немного.`,
      `Paper is a thin sheet of matted cellulose fibres held to one another by hydrogen bonds. Soak paper in water and stir it, and the bonds break and the fibres come apart again: this is how paper is recycled.

On a paper machine the wet pulp travels on a moving wire, and the shaking turns the fibres to line up with the travel. That is why machine-made paper has a **grain**: most fibres lie one way. Bookbinders have long known that a fold along the grain comes out accurate and lies flat, while one across the grain is lumpy and tends to spring open. For folding this means one simple thing: every fold bends only the fibres that cross it, and along the grain there are few of them.`),
    howto('microscope-how',
      'Шаги идут кнопкой «Дальше»: сначала участок листа, затем линия складки, затем сам сгиб. Переключите линию на «поперёк волокон» и сравните, сколько волокон её пересекает. Затем выберите слоновью кожу: она толще ками, и её волокна ломаются раньше. Щелчок по любой части схемы открывает карточку с объяснением.',
      'The steps advance with “Next”: first the patch of the sheet, then the fold line, then the fold itself. Switch the line to “across the grain” and compare how many fibres cross it. Then choose elephant hide: it is thicker than kami, and its fibres break sooner. A click on any part of the diagram opens a card with an explanation.'),
    explainer('microscope', 'origami.paper-microscope', bi(
      'Линия «вдоль» и «поперёк» волокон, три бумаги разной толщины. Синие волокна согнулись, красные сломались.',
      'The line “along” and “across” the grain, three papers of different thickness. Blue fibres bent, red ones broke.')),
    titled('find-grain', bi('Как найти направление волокон', 'How to find the grain'),
      `Направление волокон находят руками. Слегка сверните лист в трубку, не сминая его, затем поверните на четверть оборота и сверните в другую сторону: в одну сторону лист свернётся мягче, и волокна идут вдоль оси этой трубки. Второй способ — свесить с края стола два одинаковых листа, повернув один из них на четверть оборота: сильнее провиснет тот, у которого волокна идут вдоль края стола.

У офисной бумаги формата A4 волокна обычно идут вдоль длинной стороны, поэтому складка пополам поперёк листа идёт против волокон. У квадратной бумаги для оригами направление тоже есть, только по квадрату его не видно: проверьте его, прежде чем складывать из толстого листа модель с длинными складками.`,
      `The grain is found by hand. Roll the sheet loosely into a tube without creasing it, then turn it a quarter turn and roll it the other way: one way the sheet rolls more softly, and the grain runs along the axis of that tube. The second way is to hang two identical sheets over the edge of a table, one of them turned a quarter turn: the one whose grain runs along the table edge droops more.

In A4 office paper the grain usually runs along the long side, so folding the sheet in half across its length goes against the grain. Square origami paper has a grain too, the square just does not show it: check it before folding a model with long folds from a thick sheet.`),
    titled('gsm', bi('Граммы на квадратный метр', 'Grams per square metre'),
      `Толщину бумаги указывают через её **плотность**: сколько граммов весит квадратный метр листа. Бумага для принтера весит от 60 до 120${NB}г/м², а всё, что тяжелее 160${NB}г/м², уже считают картоном. Ками, самая распространённая бумага для оригами, весит около 60${NB}г/м², тант — 70–80${NB}г/м², а слоновья кожа выпускается плотностью 110 и 190${NB}г/м².

Чем больше плотность, тем толще и прочнее лист, но тем больше в нём волокон и тем труднее их согнуть. Тонкий лист легче складывать, и он выдерживает много слоёв в одном месте, но рвётся от неосторожного движения. Толстый держит форму и не рвётся, зато в модели с десятком слоёв на одном углу он не сойдётся.`,
      `Paper thickness is given as its **weight**: how many grams a square metre of the sheet weighs. Printer paper weighs 60 to 120${NB}gsm, and anything heavier than 160${NB}gsm counts as card. Kami, the most common origami paper, weighs about 60${NB}gsm, tant 70–80${NB}gsm, and elephant hide comes at 110 and 190${NB}gsm.

The heavier the paper, the thicker and stronger the sheet, but the more fibres it has and the harder they are to bend. A thin sheet is easier to fold and takes many layers in one place, but it tears at a careless movement. A thick one holds its shape and does not tear, but in a model with a dozen layers at one corner it simply will not close.`),
    titled('sizing', bi('Проклейка', 'Sizing'),
      `Чистая целлюлоза впитывает воду, как промокашка. Чтобы чернила и краска оставались на поверхности, в бумагу добавляют **проклейку**: её вводят в массу при изготовлении или наносят на готовый лист. В старых европейских мастерских проклеивали желатином, рано начали пользоваться крахмалом, а на современных фабриках добавляют синтетические вещества.

Для складывания проклейка важна по двум причинам. Она делает лист жёстче, и он лучше держит острые складки. А когда проклеенную бумагу увлажняют, проклейка размягчается, а высохнув, схватывается снова, уже в новой форме. На этом стоит мокрое складывание, о котором пойдёт речь через урок.`,
      `Pure cellulose soaks up water like blotting paper. To keep ink and paint on the surface, paper is given **sizing**: it is added to the pulp during manufacture or applied to the finished sheet. Old European mills sized with gelatin, starch came into use early, and modern mills add synthetic substances.

For folding, sizing matters for two reasons. It makes the sheet stiffer, so it holds sharp folds better. And when sized paper is dampened, the sizing softens, and as it dries it sets again, now in the new shape. Wet folding rests on this, and it is the subject of the lesson after next.`),
    text('try',
      `Возьмите лист офисной бумаги и найдите направление волокон пробой на сворачивание. Затем сложите лист пополам вдоль волокон и, рядом, поперёк, проглаживая обе складки ногтем одинаково. Разверните лист и посмотрите на оба следа против света: след вдоль волокон тоньше и ровнее.`,
      `Take a sheet of office paper and find its grain with the roll test. Then fold the sheet in half along the grain and, next to it, across the grain, creasing both folds with your nail the same way. Open the sheet and look at both creases against the light: the one along the grain is finer and straighter.`,
      'try'),
    quiz('quiz', 'origami.q.paper-grain', 'origami.q.paper-roll-test'),
  ],
  sources: src([S9.paper, S9.grainBrighton, S9.sizing, S9.paperGuide]),
};
