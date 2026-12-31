// Module 11, lesson 3 «Концентрические круги»: the Bauhaus model of concentric
// circles (origami.model.concentric-circles) on fold.sim, why a folded circle
// cannot stay a flat circle, and the curved-crease work of David Huffman and
// of Erik and Martin Demaine, described in words with links (plan §11: their
// patterns and sculptures are never reproduced).

import type { Lesson, QuizItem } from '../../../core/types';
import { M11, src } from './sources';
import { bi, howto, match, mcq, options, text, widget } from './shared';

export const CIRCLES_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m11-circles-wave',
    bi(
      'Почему кольцо с концентрическими складками не складывается в плоскую гармошку, а выгибается волной?',
      'Why does a ring with concentric creases not fold into a flat accordion but curve into a wave?',
    ),
    options(
      bi('Сложенная складка-окружность не может остаться плоской окружностью и уходит из плоскости вверх и вниз.', 'A folded circular crease cannot stay a flat circle and leaves the plane, going up and down.'),
      [
        bi('Бумага в кольцах растягивается и ищет место.', 'The paper in the rings stretches and looks for room.'),
        bi('Бумага не растягивается; кольца между складками изгибаются, как любая развёртывающаяся поверхность.', 'Paper does not stretch; the rings between the creases bend like any developable surface.'),
      ],
      [
        bi('В центре вырезано отверстие, и кольцо теряет жёсткость.', 'A hole is cut in the centre, and the ring loses its stiffness.'),
        bi('Отверстие облегчает складывание у центра, но волна появляется и у модели без него: дело в самих круговых складках.', 'The hole makes folding near the centre easier, but the wave appears in models without it as well: the cause is the circular creases themselves.'),
      ],
    ),
    ['origami.curved-crease'],
    bi(
      'Дмитрий Фукс и Сергей Табачников показали, что замкнутая выпуклая кривая, например окружность, после складывания становится кривой, которая не лежит в одной плоскости. Поэтому каждое кольцо модели обязано пойти волной, а все кольца вместе выгибают лист в седло.',
      'Dmitry Fuchs and Serge Tabachnikov showed that a closed convex curve, such as a circle, becomes a curve that does not lie in one plane once it is folded. So every ring of the model has to go into a wave, and all the rings together bend the sheet into a saddle.',
    ),
  ),
  mcq(
    'origami.q.m11-circles-proof',
    bi('Что известно о том, складывается ли модель из концентрических кругов в точности по своим складкам?', 'What is known about whether the concentric-circles model folds exactly along its creases?'),
    options(
      bi('Это предположение: авторы статьи 2011 года считают, что складывается, но не доказали этого.', 'It is a conjecture: the authors of the 2011 paper believe it does but have not proved it.'),
      [
        bi('Доказано, что не складывается, как и гиперпараболоид.', 'It has been proved that it does not fold, like the hypar.'),
        bi('Невозможность доказана для гиперпараболоида из квадратов; для кругов авторы предполагают обратное.', 'The impossibility was proved for the hypar of squares; for circles the authors conjecture the opposite.'),
      ],
      [
        bi('Доказано, что складывается в точный гиперболический параболоид.', 'It has been proved that it folds into an exact hyperbolic paraboloid.'),
        bi('Даже для квадратного гипара сходство с гиперболическим параболоидом не доказано, а про круги такого утверждения нет вовсе.', 'Even for the square hypar the likeness to a hyperbolic paraboloid has not been proved, and there is no such claim for circles at all.'),
      ],
    ),
    ['origami.hypar', 'origami.curved-crease'],
    bi(
      'Статья «(Non)existence of Pleated Folds» доказывает, что квадратный гипар без лишних складок не складывается, и предполагает, что круговой вариант, состоящий из одних концентрических окружностей, складывается без них. Доказательства этого предположения пока нет.',
      'The paper “(Non)existence of Pleated Folds” proves that the square hypar does not fold without extra creases and conjectures that the circular version, made of concentric circles alone, folds without them. There is no proof of this conjecture yet.',
    ),
  ),
  match(
    'origami.q.m11-circles-people',
    bi('Сопоставьте людей с тем, что они сделали для кривых складок', 'Match the people with what they did for curved creases'),
    [
      ['albers', bi('Йозеф Альберс', 'Josef Albers'), bi('вёл в Баухаусе курс, где в 1927–1928 годах появились гипар и концентрические круги', 'taught the Bauhaus course where the hypar and the concentric circles appeared in 1927–1928')],
      ['huffman', bi('Дэвид Хаффман', 'David Huffman'), bi('с 1970-х складывал модели на кривых складках по коническим сечениям и в 1976 году описал, как ведёт себя бумага у складки', 'folded models on curved creases following conic sections from the 1970s and in 1976 described how paper behaves at a crease')],
      ['demaines', bi('Эрик и Мартин Демейны', 'Erik and Martin Demaine'), bi('соединили несколько кругов с концентрическими складками в одну спираль; эти скульптуры хранятся в Музее современного искусства в Нью-Йорке', 'joined several circles with concentric creases into one spiral; these sculptures are in the Museum of Modern Art in New York')],
    ],
    ['origami.curved-crease'],
    bi(
      'Альберс дал модели начало, Хаффман первым подошёл к кривым складкам как исследователь, а Демейны продолжили модель Баухауса и вместе с коллегами восстанавливают работы Хаффмана по его моделям и записям.',
      'Albers gave the model its start, Huffman was the first to approach curved creases as a researcher, and the Demaines continued the Bauhaus model and, with colleagues, are reconstructing Huffman’s work from his models and notes.',
    ),
  ),
];

export const circles: Lesson = {
  id: 'origami.concentric-circles',
  block: 'origami',
  title: bi('Концентрические круги', 'Concentric circles'),
  summary: bi(
    'Круг с концентрическими складками, которые чередуются горой и долиной, сам закручивается в волнистое седло. Вы увидите это на живой модели, поймёте, почему сложенная окружность не может остаться плоской, и узнаете о работах Дэвида Хаффмана и Эрика и Мартина Демейнов.',
    'A circle with concentric creases that alternate mountain and valley twists by itself into a wavy saddle. You will see it on a living model, understand why a folded circle cannot stay flat, and learn about the work of David Huffman and of Erik and Martin Demaine.',
  ),
  introduces: [],
  uses: ['origami.curved-crease', 'origami.ruling', 'origami.developable-surface', 'origami.hypar', 'origami.pleat', 'origami.mountain', 'origami.valley'],
  tier: 'core',
  minutes: 25,
  sources: src(
    [M11.curvedHistory, M11.hyparGC, M11.reviewPdf, M11.fuchsTabachnikov, M11.huffmanPrimer, M11.huffmanLegacy, M11.huffmanNyt, M11.huffmanWiki, M11.moma, M11.curvedHome],
    [M11.curvedHistory, M11.hyparGC, M11.reviewPdf, M11.fuchsTabachnikov, M11.huffmanPrimer, M11.huffmanLegacy, M11.huffmanNyt, M11.moma],
  ),
  sections: [
    text(
      'hook',
      'hook',
      'Вырежьте из бумаги круг, наметьте на нём десяток окружностей с общим центром, сложите их по очереди горой и долиной и отпустите. Круг не ляжет плоской гармошкой: кольца пойдут волной, лист закрутится в седло, а края круга то поднимутся, то опустятся. Эту модель придумали в том же курсе Баухауса, что и гипар, и почти сто лет спустя она остаётся загадкой для математиков. В этом уроке вы посмотрите, как складываются круги, разберётесь, почему они не могут остаться плоскими, и узнаете о двух работах, которые выросли из этой модели: о моделях Дэвида Хаффмана и о скульптурах Эрика и Мартина Демейнов. В практическом уроке модуля вы сложите кольцевую волну сами.',
      'Cut a circle out of paper, mark a dozen circles with a common centre on it, fold them in turn as mountain and valley and let go. The circle will not lie down as a flat accordion: the rings go into a wave, the sheet twists into a saddle, and the rim of the circle rises and falls by turns. This model was invented in the same Bauhaus course as the hypar, and almost a hundred years later it remains a puzzle for mathematicians. In this lesson you will watch the circles fold, work out why they cannot stay flat, and learn about two bodies of work that grew from this model: the models of David Huffman and the sculptures of Erik and Martin Demaine. In the practice lesson of the module you will fold the ring wave yourself.',
    ),
    text(
      'sim-intro',
      'look',
      'Живая модель ниже — модель каталога «Кольцевая волна»: концентрические окружности, которые чередуются горой и долиной, как в гипаре чередовались стороны квадратов. Каждая окружность — [[origami.curved-crease|кривая складка]], а каждое кольцо между двумя складками изгибается как развёртывающаяся поверхность. Поставьте ползунок на ноль и медленно ведите его вправо, следя за краем круга. Сначала кольца приподнимутся ступеньками, как гармошка, свёрнутая в круг. Затем, когда складки сложатся сильнее, ступеньки перестанут помещаться в плоскости: край круга пойдёт волной вверх и вниз, а весь лист изогнётся седлом. Поверните модель и посмотрите на неё сбоку, чтобы увидеть, что ни одна складка не осталась плоской окружностью.',
      'The living model below is the catalogue model “Ring wave”: concentric circles that alternate mountain and valley, as the sides of the squares alternated in the hypar. Every circle is a [[origami.curved-crease|curved crease]], and every ring between two creases bends as a developable surface. Set the slider to zero and move it to the right. First the rings rise in steps, like an accordion wrapped into a circle. Then, as the creases fold further, the steps no longer fit in the plane: the rim of the circle goes into a wave up and down, and the whole sheet bends into a saddle. Turn the model and look at it from the side to see that no crease has stayed a flat circle.',
    ),
    howto(
      'sim-how',
      'Перетащите ползунок под моделью, который задаёт долю сложения, от 0 до 100\u00a0% и обратно, а с клавиатуры двигайте его стрелками. Чтобы посмотреть на модель сбоку, поверните её перетаскиванием.',
      'Drag the slider under the model, which sets how far it is folded, from 0 to 100\u00a0% and back; from the keyboard, move it with the arrow keys. Dragging turns the model.',
    ),
    widget('sim', 'look', 'fold.sim', { model: 'origami.model.concentric-circles', slider: true }),
    text(
      'why',
      'explain',
      'Почему складка по окружности не может остаться плоской окружностью? Ответ дали математики Дмитрий Фукс и Сергей Табачников в статье «More on Paperfolding» 1999 года. Среди прочего они показали, что замкнутая выпуклая кривая, например окружность, после складывания не может лежать в одной плоскости. Окружность нельзя сложить так, чтобы она стала меньшей плоской окружностью, поэтому каждая складка модели уходит из плоскости волной. Соседние кольца связаны между собой, их волны согласуются, и весь круг принимает форму седла, похожую на гипар.\n\nМодель интересна математикам ещё и потому, что про неё неизвестно главное. Авторы статьи 2011 года, которые доказали, что квадратный гипар не складывается без лишних мелких складок, предполагают, что круговой вариант складывается в точности по своим окружностям. Если бы это удалось доказать, концентрические круги стали бы первой моделью из нескольких кривых складок, для которой существование формы доказано строго. Пока же это остаётся предположением авторов, а не доказанным фактом.',
      'Why does a circular crease not stay flat? The answer was given by the mathematicians Dmitry Fuchs and Serge Tabachnikov in their 1999 paper “More on Paperfolding”. Among other things, they showed that a closed convex curve, such as a circle, cannot lie in one plane once it is folded. A circle cannot be folded into a smaller flat circle, so every crease of the model leaves the plane in a wave. Neighbouring rings are joined to each other, their waves agree, and the whole circle takes the shape of a saddle that resembles the hypar.\n\nThe model also interests mathematicians because its main question is open. The authors of the 2011 paper, who proved that the square hypar does not fold without small extra creases, conjecture that the circular version folds exactly along its circles. If this were proved, the concentric circles would become the first model of several curved creases whose shape is proved to exist. For now it remains the authors’ conjecture rather than a proved fact.',
    ),
    text(
      'history',
      'explain',
      'История модели подробно собрана на сайте Эрика Демейна. Самая ранняя известная работа из концентрических кругов, как и самый ранний гипар, сделана студентом подготовительного курса Йозефа Альберса в Баухаусе в 1927–1928 годах. Позже Альберс преподавал ту же модель в колледже Блэк-Маунтин около 1937–1938 годов. Ирен Шавински, жена студента Баухауса Ксанти Шавински, сделала вариант с большим отверстием в центре, и он побывал в Музее современного искусства в Нью-Йорке ещё до 1944 года. В оригами-сообществе модель распространил складыватель Токи Енн, назвавший её «Before the Big Bang», то есть «До Большого взрыва», а Кунихико Касахара узнал её от Енна и опубликовал свои варианты в книге «Extreme Origami».',
      'The history of the model is collected in detail on Erik Demaine’s site. The earliest known work of concentric circles, like the earliest hypar, was made by a student in Josef Albers’ preliminary course at the Bauhaus in 1927–1928. Albers later taught the same model at Black Mountain College around 1937–1938. Irene Schawinsky, wife of the Bauhaus student Xanti Schawinsky, made a version with a large hole in the centre, and it was shown at the Museum of Modern Art in New York before 1944. In the origami community the model was spread by Thoki Yenn, who called it “Before the Big Bang”, and Kunihiko Kasahara learnt it from Yenn and published his own variations in the book “Extreme Origami”.',
    ),
    text(
      'huffman',
      'explain',
      'Дэвид Хаффман известен прежде всего как автор кодов Хаффмана, способа сжатия данных, который он придумал аспирантом Массачусетского технологического института в 1952 году. С 1967 года он преподавал в Калифорнийском университете в Санта-Крузе, а с начала 1970-х годов складывал бумагу как исследователь. Хаффман строил модели на кривых складках, многие из которых, как писала газета The New York Times в 2004 году, напоминают стручки и раковины, а кривые для складок брал из конических сечений: эллипсов, парабол, гипербол. В 1976 году он опубликовал статью «Curvature and Creases: A Primer on Paper», где описал, как бумага ведёт себя возле складки, и эта статья до сих пор остаётся главной ссылкой в работах о кривых складках. Хаффман умер в 1999 году, его модели хранит семья, и Эрик и Мартин Демейны вместе с Дюксом Кошицем и семьёй Хаффмана восстанавливают его узоры по моделям и записям; первые результаты они опубликовали в 2010 году. Узоры Хаффмана — авторские работы, поэтому курс их не воспроизводит: посмотреть на них можно в статье о восстановлении наследия Хаффмана по ссылке в источниках урока.',
      'David Huffman is known above all as the author of Huffman codes, a method of data compression he devised as a doctoral student at the Massachusetts Institute of Technology in 1952. From 1967 he taught at the University of California, Santa Cruz, and from the early 1970s he folded paper as a researcher. Huffman built models on curved creases, many of which, as The New York Times wrote in 2004, call to mind seedpods and seashells, and he took the curves for his creases from conic sections: ellipses, parabolas, hyperbolas. In 1976 he published the paper “Curvature and Creases: A Primer on Paper”, which describes how paper behaves near a crease, and it remains the main reference in work on curved creases. Huffman died in 1999; his family keeps his models, and Erik and Martin Demaine, together with Duks Koschitz and the Huffman family, are reconstructing his patterns from his models and notes; they published the first results in 2010. Huffman’s patterns are works of their author, so the course does not reproduce them: you can see them in the paper on reconstructing Huffman’s legacy, linked in the lesson’s sources.',
    ),
    text(
      'demaines',
      'explain',
      'Эрик и Мартин Демейны много лет складывают вариации модели Баухауса. В их серии «Computational Origami» несколько кругов бумаги с концентрическими складками, от двух до трёх полных кругов, разрезаны и соединены в одну большую спираль, которая поворачивается намного больше чем на 360°. Скульптуры сделаны из плотной бумаги «слоновья кожа», и форму каждой из них находит сама бумага: Демейны называют это самоскладывающимся оригами. Серия из трёх работ входит в постоянную коллекцию Музея современного искусства в Нью-Йорке, а впервые её показали там на выставке «Design and the Elastic Mind» с февраля по май 2008 года. Фотографии скульптур — на сайте Демейнов о кривых складках, а курс описывает их только словами.',
      'Erik and Martin Demaine have folded variations of the Bauhaus model for many years. In their series “Computational Origami”, several paper circles with concentric creases, two to three full circles, are cut and joined into one large spiral that turns by much more than 360°. The sculptures are made of the heavy paper called elephant hide, and the shape of each is found by the paper itself: the Demaines call it self-folding origami. The series of three pieces is in the permanent collection of the Museum of Modern Art in New York, where it was first shown in the exhibition “Design and the Elastic Mind” from February to May 2008. Photographs of the sculptures are on the Demaines’ site about curved creases; the course only describes them in words.',
    ),
    text(
      'connect',
      'practice',
      'Теперь свяжите увиденное с тем, что будет у вас в руках. Модель Баухауса, модели Хаффмана и скульптуры Демейнов держатся на одном и том же: на кривой складке, которая заставляет бумагу изогнуться, и на линейчатых линиях, вдоль которых лист остаётся прямым. Когда в практическом уроке вы будете собирать кольцевую волну, не пытайтесь уложить кольца плоско: складывайте их понемногу по всему кругу, от центра к краю, и дайте листу самому найти седло.',
      'Connect what you have seen with paper. The Bauhaus model, Huffman’s models and the Demaines’ sculptures rest on the same thing: a curved crease that makes the paper bend, and rulings along which the sheet stays straight. When you gather the ring wave in the practice lesson, do not try to lay the rings flat: fold them a little at a time all round the circle, from the centre to the rim, and let the sheet find the saddle by itself.',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по уроку', 'Lesson check'), items: CIRCLES_QUIZ.map((q) => q.id) },
  ],
};
