// origami.math-revolution — «Математическая революция: от теорем к
// проектированию» (module 18, lesson 6). Flat-folding theorems, folding
// operations, the first scientific meetings, the tree method, and where the
// patterns went next.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq, lessonLink } from './shared';

const T = new LessonText();

export const MATH_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m18-math-match',
    kind: 'match',
    prompt: bi('Сопоставьте человека с тем, что он сделал.', 'Match each person with what they did.'),
    pairs: [
      { id: 'maekawa', left: bi('Дзюн Маэкава', 'Jun Maekawa'), right: bi('нашёл, что в плоской вершине число гор и долин различается на два', 'found that at a flat vertex the numbers of mountains and valleys differ by two') },
      { id: 'kawasaki', left: bi('Тосикадзу Кавасаки', 'Toshikazu Kawasaki'), right: bi('нашёл, что чередующиеся углы плоской вершины дают в сумме 180°', 'found that the alternating angles of a flat vertex add up to 180°') },
      { id: 'justin', left: bi('Жак Жюстин', 'Jacques Justin'), right: bi('первым описал семь операций складывания', 'first described the seven folding operations') },
      { id: 'lang', left: bi('Роберт Ланг', 'Robert Lang'), right: bi('написал программу TreeMaker', 'wrote the TreeMaker program') },
    ],
    explain: bi('Теоремы Маэкавы и Кавасаки говорят, когда узор складывается плоско, операции Жюстина — что можно построить складыванием, а TreeMaker превращает эти знания в инструмент проектирования.', 'The Maekawa and Kawasaki theorems say when a pattern folds flat, Justin’s operations what can be constructed by folding, and TreeMaker turns this knowledge into a design tool.'),
    concepts: ['origami.design-revolution'],
  },
  mcq('origami.q.m18-revolution',
    bi('Что изменилось в том, как придумывают модели, когда появился метод упаковки кругов?', 'What changed in how models are invented once the circle-packing method appeared?'),
    bi('Узор складок стали вычислять по схеме будущей фигуры, а не искать перебором', 'The crease pattern began to be computed from a plan of the future figure rather than searched for by trial'),
    [
      [bi('Модели стали складывать только на компьютере', 'Models began to be folded only on a computer'), bi('Программа рассчитывает узор, а складывают модель по-прежнему руками из бумаги.', 'The program computes the pattern, but the model is still folded by hand from paper.')],
      [bi('Исчезла нужда в системе значков', 'The system of symbols was no longer needed'), bi('Схемы спроектированных моделей рисуют той же системой Ёсидзавы — Рэндлетта.', 'Diagrams of designed models are drawn in the same Yoshizawa–Randlett system.')],
    ],
    bi('Метод, который разработали Ланг, Мэгуро и другие, позволяет спроектировать модель с нужным числом клапанов нужной длины.', 'The method developed by Lang, Meguro and others makes it possible to design a model with the required number of flaps of the required length.'),
    ['origami.design-revolution']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Ещё в середине XX века новую модель находили так же, как находят мелодию: пробовали, ошибались и пробовали снова. К концу века узор складок для жука с шестью ногами, усиками и крыльями уже можно было рассчитать заранее. Этот урок рассказывает, как математики и складывающие инженеры совершили этот переход.', 'Even in the mid-20th century a new model was found the way a melody is found: by trying, failing and trying again. By the end of the century the crease pattern for a beetle with six legs, antennae and wings could be calculated in advance. This lesson tells how mathematicians and folding engineers made that transition.'),
  ),
  T.text('theorems', bi('Теоремы о плоской вершине', 'Theorems about a flat vertex'), 'explain',
    T.p(`Вы уже знаете эти теоремы по [уроку о плоской складываемости](${lessonLink('origami.maekawa-kawasaki')}). Здесь важно, кто и когда их нашёл.`, `You already know these theorems from [the lesson on flat foldability](${lessonLink('origami.maekawa-kawasaki')}). What matters here is who found them and when.`),
    T.f('[[origami.maekawa|Теорема Маэкавы]] говорит, что в вершине, которая складывается плоско, число складок горой и долиной различается на два. Её назвали в честь японского мастера Дзюна Маэкавы, родившегося в 1958 году, но Жак Жюстин независимо опубликовал её в 1986 году, а С. Мурата сообщал о ней ещё в 1966 году.', '[[origami.maekawa|Maekawa’s theorem]] says that at a vertex that folds flat the numbers of mountain and valley folds differ by two. It is named after the Japanese folder Jun Maekawa, born in 1958, but Jacques Justin published it independently in 1986, and S. Murata reported it as early as 1966.', 'en-maekawa', 'en-maekawa-thm', 'ru-maekawa-thm'),
    T.f('Модель «Дьявол», которую Маэкава придумал в 1980 году, построена на сетке углов по 22,5°, и Тосикадзу Кавасаки называет такую сетку «Маэкава-гами».', 'The Devil, which Maekawa designed in 1980, is built on a grid of 22.5° angles, a grid system that Kawasaki calls “Maekawa-gami”.', 'demaine-angular'),
    null,
    T.f('[[origami.kawasaki|Теорема Кавасаки]] говорит, что в такой вершине сумма углов через один равна 180°. Её назвали по имени японского математика Тосикадзу Кавасаки, родившегося в 1955 году, который придумал и знаменитую «розу Кавасаки».', '[[origami.kawasaki|Kawasaki’s theorem]] says that at such a vertex the sum of alternating angles is 180°. It is named after the Japanese mathematician Toshikazu Kawasaki, born in 1955, who also designed the famous Kawasaki rose.', 'en-kawasaki', 'ru-kawasaki-thm'),
    T.f('Позже выяснилось, что проверить, сложится ли плоско целый узор, гораздо труднее, чем одну вершину: назначить горы и долины так, чтобы узор сложился, — NP-полная задача.', 'It later turned out that checking whether a whole pattern folds flat is far harder than checking one vertex: assigning mountains and valleys so that a pattern folds flat is an NP-complete problem.', 'en-math'),
  ),
  T.text('axioms', bi('Операции складывания', 'Folding operations'), 'explain',
    T.f('Семь операций, которыми складыванием строят точки и линии, первым описал французский математик Жак Жюстин в 1986 году. Шесть из них заново открыл Хумиаки Хузита и представил на первой международной конференции по оригами в образовании и терапии в 1991 году, а седьмую заново нашёл Коширо Хатори в 2001 году. Роберт Ланг доказал, что этот список полон.', 'The seven operations by which folding constructs points and lines were first described by the French mathematician Jacques Justin in 1986. Six of them were rediscovered by Humiaki Huzita and reported at the First International Conference on Origami in Education and Therapy in 1991, and the seventh was rediscovered by Koshiro Hatori in 2001. Robert Lang proved that the list is complete.', 'en-axioms', 'ru-axioms'),
    T.f('Задолго до них, в 1936 году, Маргерита Пьяццолла Белох показала, что складыванием можно решать кубические уравнения, а в 1980 году было опубликовано построение, которое делит угол на три равные части.', 'Long before them, in 1936, Margherita Piazzolla Beloch showed that folding can solve cubic equations, and in 1980 a construction was reported that trisects an angle.', 'en-axioms', 'en-math'),
    T.f('Японский автор Кадзуо Хага описал в книге «Оригамика» способы разделить сторону квадрата складыванием в любой рациональной пропорции.', 'The Japanese author Kazuo Haga described in his book “Origamics” constructions that divide the side of a square by folding at any rational fraction.', 'en-haga'),
    T.p(`Всё это вы разбирали в [модуле о построениях складыванием](${lessonLink('origami.huzita-justin')}), где операции названы [[origami.huzita-justin|аксиомами Хузиты — Жюстина]].`, `You worked through all of this in [the module on folding constructions](${lessonLink('origami.huzita-justin')}), where the operations are called the [[origami.huzita-justin|Huzita–Justin axioms]].`),
  ),
  T.text('meetings', bi('Наука о складках', 'A science of folds'), 'explain',
    T.f('В 1989 году в итальянской Ферраре прошла первая международная встреча по науке и технике оригами.', 'In 1989 Ferrara in Italy hosted the first international meeting on origami science and technology.', 'en-math'),
    T.f('Из неё выросла серия конференций OSME: восьмая прошла в Мельбурне в июле 2024 года, а девятую объявили в Сиане в августе 2027 года.', 'It grew into the OSME series of conferences: the eighth was held in Melbourne in July 2024, and the ninth is announced for Xi’an in August 2027.', 'osme'),
  ),
  T.text('design', bi('От перебора к проектированию', 'From trial to design'), 'explain',
    T.p('Самое большое изменение этих десятилетий называют [[origami.design-revolution|революцией проектирования]]: модель перестали искать перебором и стали проектировать. Автор сначала решает, сколько у фигуры будет ног, усиков и крыльев и какой длины, а потом вычисляет узор складок, который даст такие клапаны.', 'The biggest change of these decades is called the [[origami.design-revolution|design revolution]]: models stopped being found by trial and began to be designed. The author first decides how many legs, antennae and wings the figure will have and how long they will be, and then computes the crease pattern that gives such flaps.'),
    T.f('Метод проектирования по упаковке кругов разработали Роберт Ланг, Тосиюки Мэгуро и другие.', 'The circle-packing design method was developed by Robert Lang, Toshiyuki Meguro and others.', 'en-origami'),
    T.f('Ланг, физик по образованию, с 1988 года работал в Лаборатории реактивного движения NASA, в 1990 году написал первую версию программы TreeMaker, в 2003 году выпустил книгу «Origami Design Secrets», а в 2001 году оставил инженерную работу, чтобы заниматься оригами целиком.', 'Lang, a physicist by training, worked at NASA’s Jet Propulsion Laboratory from 1988, wrote the first version of TreeMaker in 1990, left engineering in 2001 to work on origami full time, and published “Origami Design Secrets” in 2003.', 'en-lang', 'ru-lang'),
    T.p(`Как устроен этот метод, вы разбирали в [модуле о проектировании по дереву](${lessonLink('origami.tree')}), где он назван [[origami.circle-packing|упаковкой кругов]].`, `How the method works you studied in [the module on tree design](${lessonLink('origami.tree')}), where it is called [[origami.circle-packing|circle packing]].`),
  ),
  T.card('origami.history.flexagon', true),
  T.card('origami.history.fold-and-cut', true),
  T.card('origami.history.twist-tessellation', true),
  T.card('origami.history.curved-crease', true),
  T.text('engineering', bi('Узоры уходят в инженерию', 'Patterns move into engineering'), 'explain',
    T.p('Как только узор складок можно рассчитать, им могут пользоваться инженеры, которым нужно уложить большое в маленькое. Карточки ниже рассказывают, откуда взялись инженерные узоры курса: складка Миуры, узоры Ёсимуры и Кресслинг, стент, ДНК-оригами и складной робот. Подробно о них рассказывает модуль об оригами в инженерии.', 'As soon as a crease pattern can be calculated, engineers who need to pack something large into something small can use it. The cards below tell where the engineering patterns of the course came from: the Miura fold, the Yoshimura and Kresling patterns, the stent, DNA origami and the self-folding robot. The module on origami in engineering covers them in detail.'),
    T.f('Сам Ланг рассчитывал складки линзы телескопа Eyeglass диаметром 100 метров, а компания EASi встроила его алгоритм в программу, которая симулирует раскрытие подушек безопасности.', 'Lang himself worked out the folding of the 100-metre Eyeglass telescope lens, and the company EASi built his algorithm into its airbag-deployment simulation code.', 'lang-eyeglass', 'lang-airbag'),
  ),
  T.card('origami.history.miura-ori', true),
  T.card('origami.history.yoshimura', true),
  T.card('origami.history.kresling', true),
  T.card('origami.history.stent', true),
  T.card('origami.history.dna-origami', true),
  T.card('origami.history.self-folding-robot', true),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: MATH_QUIZ.map((q) => q.id) },
];

export const mathRevolution: Lesson = {
  id: 'origami.math-revolution',
  block: 'origami',
  title: bi('Математическая революция: от теорем к проектированию', 'The mathematical revolution: from theorems to design'),
  summary: bi('Кто нашёл теоремы плоского складывания и операции построения, как появилась наука о складках и как модели стали проектировать.', 'Who found the flat-folding theorems and the construction operations, how a science of folding appeared and how models came to be designed.'),
  introduces: ['origami.design-revolution'],
  uses: ['origami.yoshizawa-randlett', 'origami.maekawa', 'origami.kawasaki', 'origami.huzita-justin', 'origami.circle-packing', 'origami.tree'],
  tier: 'core',
  minutes: 30,
  sections,
  sources: T.sources(),
};
