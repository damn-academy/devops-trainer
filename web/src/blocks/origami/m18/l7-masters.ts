// origami.masters — «Мастера современного оригами» (module 18, lesson 7).
// Each master: what changed with them, with links to their official sites
// and books. No diagram of a living author is reproduced: the course
// describes their work in words and links to the authors.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq, model } from './shared';

const T = new LessonText();

export const MASTERS_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m18-masters-goal',
    kind: 'match',
    prompt: bi('Сопоставьте вашу цель с мастером, чьи работы стоит изучить первыми.', 'Match your goal with the master whose work you should study first.'),
    pairs: [
      { id: 'montroll', left: bi('сложить сложного зверя из одного квадрата без надрезов и клея', 'fold a complex animal from one square without cuts or glue'), right: bi('Джон Монтролл', 'John Montroll') },
      { id: 'fuse', left: bi('собрать многогранник из одинаковых модулей', 'assemble a polyhedron from identical units'), right: bi('Томоко Фусэ', 'Tomoko Fuse') },
      { id: 'kamiya', left: bi('сложить дракона с тысячами отдельно сложенных чешуек', 'fold a dragon with thousands of individually folded scales'), right: bi('Сатоси Камия', 'Satoshi Kamiya') },
      { id: 'joisel', left: bi('вылепить из мокрой бумаги выразительную фигуру, как скульптуру', 'shape an expressive figure from wet paper, like a sculpture'), right: bi('Эрик Жуазель', 'Eric Joisel') },
    ],
    explain: bi('Каждый из четырёх мастеров изменил своё: правило одного квадрата, модульное оригами, предел сложности и выразительность мокрой лепки. Поэтому учиться каждому приёму лучше у того, кто его развил.', 'Each of the four masters changed something different: the one-square rule, modular origami, the limit of complexity and the expressiveness of wet shaping. So each technique is best learnt from the one who developed it.'),
    concepts: ['origami.design-revolution', 'origami.creative-origami'],
  },
  mcq('origami.q.m18-copyright',
    bi('Вы сложили модель современного автора по его опубликованной схеме и хотите выложить свою схему этой же модели в интернет. Что говорит об этом Роберт Ланг?', 'You folded a contemporary author’s model from their published diagram and want to post your own diagram of the same model online. What does Robert Lang say about this?'),
    bi('Нужно разрешение автора модели: даже перерисованная заново схема считается производным произведением', 'You need the permission of the model’s author: even a newly redrawn diagram counts as a derivative work'),
    [
      [bi('Можно без разрешения, если нарисовать схему своими значками', 'You may do so without permission if you draw the diagram in your own symbols'), bi('Ланг пишет, что воспроизведение творческой работы считается производным, каким бы способом его ни получили.', 'Lang writes that a reproduction of a creative work is considered a derivative work no matter how it was derived.')],
      [bi('Нельзя даже складывать модель для себя', 'You may not even fold the model for yourself'), bi('Складывать для себя по схеме можно, разрешение нужно для коммерческого использования и публикации.', 'Folding from a diagram for yourself is allowed; permission is needed for commercial use and republication.')],
    ],
    bi('Поэтому этот курс описывает работы современных авторов словами и ведёт к их собственным книгам и сайтам, а схемы рисует только для традиционных моделей и для моделей, придуманных для курса.', 'This is why the course describes the work of contemporary authors in words and points to their own books and sites, and draws diagrams only for traditional models and models designed for the course.'),
    ['origami.creative-origami']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Любая модель из каталога кем-то придумана, и у современных моделей есть авторы, которых можно назвать по имени. Этот урок знакомит с несколькими мастерами, после которых складывание стало другим, и объясняет, что изменилось благодаря каждому из них.', 'Every model in the catalogue was invented by someone, and contemporary models have authors you can name. This lesson introduces several masters after whom folding was different and explains what changed thanks to each of them.'),
    T.p('Схем этих мастеров в курсе нет, и ниже объяснено, почему так сделано и где найти их собственные книги и сайты.', 'The course contains no diagrams by these masters. Below you will find why, and where to find their own books and sites.'),
  ),
  T.text('rights', bi('Почему здесь нет чужих схем', 'Why there are no other people’s diagrams here'), 'explain',
    T.f('Роберт Ланг объясняет на своём сайте, что все права на фигуру принадлежат её автору, а на опубликованную схему — ещё и тому, кто её нарисовал.', 'Robert Lang explains on his site that all rights in a figure belong to its composer, and in a published diagram also to its diagrammer.', 'lang-copyright'),
    T.f('Складывать по схеме для себя можно, а публикация и коммерческое использование требуют разрешения автора. Изменённая модель считается производным произведением, и права на неё остаются у автора исходной, а воспроизведение модели считается производным, каким бы способом его ни получили.', 'Folding from a diagram for personal use is permitted, while republication and commercial use require the composer’s permission. A modified model is a derivative work, and the original composer keeps the rights, and a reproduction of a model is a derivative work no matter how it was derived.', 'lang-copyright'),
    T.p('Поэтому курс рисует схемы только для традиционных моделей, у которых нет известного автора, и для моделей, которые придуманы для курса. Работы современных мастеров мы описываем словами и ведём к их книгам.', 'This is why the course draws diagrams only for traditional models, which have no known author, and for models designed for the course. The work of contemporary masters is described in words, with links to their books.'),
  ),
  T.text('lang', bi('Роберт Ланг: модель как инженерная задача', 'Robert Lang: the model as an engineering problem'), 'explain',
    T.f('Роберт Ланг получил степень магистра электротехники в Стэнфорде в 1983 году, затем докторскую степень по прикладной физике в Калтехе, с 1988 года работал в Лаборатории реактивного движения NASA, а в 2001 году оставил инженерную работу, чтобы заниматься оригами целиком.', 'Robert Lang earned a master’s degree in electrical engineering at Stanford in 1983 and later a PhD in applied physics at Caltech; he worked at NASA’s Jet Propulsion Laboratory from 1988 and left engineering in 2001 to work on origami full time.', 'en-lang'),
    T.p('С ним изменилось то, как придумывают модель. Его метод и программа TreeMaker, о которых шла речь в прошлом уроке, превращают замысел фигуры в задачу, которую можно решить расчётом, а книга «Origami Design Secrets» объясняет этот метод всем, кто хочет проектировать сам.', 'With him the way a model is invented changed. His method and the TreeMaker program, discussed in the previous lesson, turn the idea of a figure into a problem that can be solved by calculation, and his book “Origami Design Secrets” explains the method to anyone who wants to design on their own.'),
    T.f('Его модели, книги и статьи собраны на его сайте.', 'His models, books and articles are collected on his site.', 'lang-site'),
  ),
  T.text('montroll', bi('Джон Монтролл: один квадрат без надрезов', 'John Montroll: one square without cuts'), 'explain',
    T.f('Джон Монтролл родился в 1960 году, преподавал математику в школе в Вашингтоне с 1990 по 2021 год, а первую книгу, «Origami for the Enthusiast», выпустил в 1979 году.', 'John Montroll was born in 1960, taught mathematics at a school in Washington, D.C., from 1990 to 2021, and published his first book, “Origami for the Enthusiast”, in 1979.', 'en-montroll'),
    T.f('С ним стало правилом складывание из одного квадрата без надрезов и клея. Ему приписывают базовые формы «собака» и «насекомое».', 'With him folding from a single square without cuts or glue became the rule. He is credited with the dog base and the insect base.', 'en-montroll', 'montroll-site'),
    T.f('Все его книги перечислены на его официальном сайте.', 'His books are listed on his site.', 'montroll-site'),
  ),
  T.text('fuse', bi('Томоко Фусэ: модули', 'Tomoko Fuse: units'), 'explain',
    T.f('Томоко Фусэ родилась в 1951 году в Ниигате, впервые сложила бумагу в больнице ещё ребёнком, а в девятнадцать лет два с половиной года училась у мастера Тоёаки Каваи.', 'Tomoko Fuse was born in Niigata in 1951, first learned origami in hospital as a child and at nineteen studied for about two and a half years with the master Toyoaki Kawai.', 'en-fuse'),
    T.f('Книги она начала выпускать в 1981 году, к 2006 году их было больше шестидесяти, а английское издание её книги «Unit Origami» считается классическим учебником модульного оригами.', 'She began publishing books in 1981, had more than sixty by 2006, and the English edition of her “Unit Origami” is considered a classic text on modular origami.', 'en-fuse'),
    T.p('Благодаря ей модульное оригами, где фигуру собирают из многих одинаковых деталей, стало отдельным большим направлением. Модуль Сонобе, история которого рассказана в карточке ниже, относится к тому же направлению.', 'Thanks to her, modular origami, where a figure is assembled from many identical pieces, became a large field of its own. The Sonobe unit, whose history is told in the card below, belongs to the same field.'),
  ),
  T.card('origami.history.sonobe', true),
  T.text('kamiya', bi('Сатоси Камия: сверхсложное оригами', 'Satoshi Kamiya: super-complex origami'), 'explain',
    T.f('Сатоси Камия родился в 1981 году в Нагое и уже к середине 1990-х годов придумывал собственные модели.', 'Satoshi Kamiya was born in Nagoya in 1981 and by the mid-1990s was creating his own designs.', 'en-kamiya'),
    T.f('Его считают одной из главных фигур сверхсложного оригами, известного моделями в несколько сотен шагов. Его дракон «Рюдзин 3.5», впервые сложенный в 2006 году, покрыт тысячами отдельно сложенных чешуек, и складывать его нужно больше сорока часов.', 'He is considered a leading figure of super-complex origami, known for multi-hundred-step models. His dragon Ryūjin 3.5, first completed in 2006, is covered with thousands of individually folded scales and takes more than forty hours to fold.', 'en-kamiya'),
    T.f('Сборники его работ, «Works of Satoshi Kamiya», выпускает японское издательство Origami House.', 'His collected works, “Works of Satoshi Kamiya”, are published by the Japanese publisher Origami House.', 'en-kamiya', 'origami-house'),
  ),
  T.text('joisel', bi('Эрик Жуазель: скульптура из бумаги', 'Eric Joisel: sculpture in paper'), 'explain',
    T.f('Француз Эрик Жуазель (1956–2010) сначала был скульптором и работал с глиной и камнем, а в бумаге развил собственный вариант мокрого складывания, которое придумал Ёсидзава.', 'The Frenchman Eric Joisel (1956–2010) first worked as a sculptor in clay and stone, and in paper he developed his own self-taught variation of Yoshizawa’s wet-folding.', 'en-joisel'),
    T.f('Он складывал гномов, персонажей комедии дель арте и музыкантов высотой около тридцати сантиметров, у каждого из которых в руках подробно сложенный инструмент, и делал это без надрезов и клея, а его работы выставляли в Лувре.', 'He folded dwarfs, commedia dell’arte figures and foot-high musicians, each holding a finely detailed instrument, all without cuts or glue. His work was displayed at the Louvre.', 'en-joisel'),
    T.p('Жуазель показал, что сложенная фигура может передавать характер и настроение так же, как скульптура.', 'Joisel showed that a folded figure can convey character and mood the way a sculpture does.'),
  ),
  T.text('demaine', bi('Эрик и Мартин Демейны: складывание как наука и как искусство', 'Erik and Martin Demaine: the fold as science and as art'), 'explain',
    T.f('Эрик Демейн родился в 1981 году и в 2001 году, в двадцать лет, стал преподавать в Массачусетском технологическом институте, по сообщениям самым молодым профессором в его истории. Его диссертация была посвящена вычислительному оригами, а в 2007 году он вместе с Джозефом О’Рурком выпустил книгу «Geometric Folding Algorithms».', 'Erik Demaine was born in 1981 and in 2001, at twenty, joined the faculty of the Massachusetts Institute of Technology, reportedly the youngest professor in its history. His dissertation was on computational origami, and in 2007 he and Joseph O’Rourke published “Geometric Folding Algorithms”.', 'en-demaine'),
    T.f('Вместе с отцом, Мартином Демейном, он складывает скульптуры по кривым линиям. Их работы есть в постоянных собраниях Музея современного искусства в Нью-Йорке и галереи Ренвик.', 'Together with his father, Martin Demaine, he folds curved-crease sculptures. Their work is in the permanent collections of the Museum of Modern Art in New York and the Renwick Gallery.', 'en-demaine', 'demaine-curved'),
    T.p('Демейны соединили две линии этого модуля, математику и искусство: одни и те же сгибы у них становятся и теоремой, и скульптурой.', 'The Demaines joined the two lines of this module, mathematics and art: the same creases become both a theorem and a sculpture.'),
  ),
  T.text('japan', bi('Японские авторы и теоретики', 'Japanese authors and theorists'), 'explain',
    T.f('Дзюн Маэкава, японский программист и автор модели «Дьявол», и Тосикадзу Кавасаки, преподаватель математики и автор «розы Кавасаки», дали имена теоремам, с которых начался прошлый урок.', 'Jun Maekawa, a Japanese software engineer and the author of the Devil, and Toshikazu Kawasaki, a mathematics teacher and the author of the Kawasaki rose, gave their names to the theorems the previous lesson began with.', 'en-maekawa', 'en-kawasaki', 'demaine-angular'),
    T.f('Кунихико Касахара, родившийся в 1941 году, написал множество книг и придумал больше сотни моделей.', 'Kunihiko Kasahara, born in 1941, wrote many books and created more than a hundred models.', 'en-kasahara'),
  ),
  T.text('practice', bi('Найдите автора', 'Find the author'), 'practice',
    T.p(`Откройте в каталоге традиционную [звезду Фрёбеля](${model('froebel-star')}) и любую модель из раздела «Персонажи» и прочитайте на их страницах, откуда каждая взялась: у первой автора нет, а вторая придумана для курса. Потом откройте сайт одного из мастеров этого урока, найдите в списке его книг модель на ту же тему, что и ваш персонаж, и прочитайте её описание. Подумайте, что в описании говорит о подходе мастера: число шагов, лист, из которого складывают, мокрое складывание или модули.`, `Open the traditional [Fröbel star](${model('froebel-star')}) and any model from the Characters section in the catalogue and read on their pages where each comes from: the first has no author, and the second was designed for the course. Then open the site of one of the masters of this lesson, find in the list of their books a model on the same subject as your character, and read its description. Think about what the description says about the master’s approach: the number of steps, the sheet it is folded from, wet-folding or units.`),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: MASTERS_QUIZ.map((q) => q.id) },
];

export const masters: Lesson = {
  id: 'origami.masters',
  block: 'origami',
  title: bi('Мастера современного оригами', 'Masters of modern origami'),
  summary: bi('Что изменили в складывании Ланг, Монтролл, Фусэ, Камия, Жуазель, Демейны и японские теоретики и где найти их книги.', 'What Lang, Montroll, Fuse, Kamiya, Joisel, the Demaines and the Japanese theorists changed in folding and where to find their books.'),
  introduces: [],
  uses: ['origami.creative-origami', 'origami.design-revolution', 'origami.wet-folding', 'origami.sonobe-unit'],
  tier: 'core',
  minutes: 35,
  sections,
  sources: T.sources(),
};
