// origami.europe-froebel — «Европа и Фрёбель: как складывание стало
// школьным предметом» (module 18, lesson 3). The European tradition (boats,
// hats, napkins, the pajarita), Fröbel's kindergarten, models that turn out
// to be European, the way back to Japan through the Meiji kindergartens, and
// the Bauhaus.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq, model } from './shared';

const T = new LessonText();

export const EUROPE_QUIZ: QuizItem[] = [
  mcq('origami.q.m18-froebel-kind',
    bi('Воспитательница в детском саду Фрёбеля складывает с детьми квадрат по диагонали и показывает, что из двух одинаковых треугольников снова получается квадрат. К какому роду фигур Фрёбеля относится это занятие?', 'A teacher in a Fröbel kindergarten folds a square along its diagonal with the children and shows that two equal triangles make the square again. Which of Fröbel’s kinds of figures does this activity belong to?'),
    bi('К формам познания', 'Forms of knowledge'),
    [
      [bi('К формам жизни', 'Forms of life'), bi('Формы жизни изображают знакомые ребёнку вещи, например домик или лодку, а здесь складка показывает геометрическое свойство квадрата.', 'Forms of life depict things familiar to the child, such as a house or a boat, while here the fold shows a geometric property of the square.')],
      [bi('К формам красоты', 'Forms of beauty'), bi('Формы красоты — плоские симметричные узоры, которыми любуются, а это занятие учит математике.', 'Forms of beauty are flat symmetrical patterns made to be admired, while this activity teaches mathematics.')],
    ],
    bi('Простые геометрические складки, которые учили математике, Фрёбель относил к формам познания.', 'Fröbel counted simple geometric folds that taught mathematics as forms of knowledge.'),
    ['origami.froebel-gifts']),
  mcq('origami.q.m18-waterbomb-record',
    bi('Надувная бомбочка описана в нидерландской книге 1863 года, а в японских источниках её записали только в 1894 году. Что из этого следует?', 'The waterbomb is described in a Dutch book of 1863, while Japanese sources record it only in 1894. What follows from this?'),
    bi('Самая ранняя известная запись о бомбочке европейская, но где модель придумали, записи не доказывают', 'The earliest known record of the waterbomb is European, but the records do not prove where the model was invented'),
    [
      [bi('Бомбочку придумали в Нидерландах', 'The waterbomb was invented in the Netherlands'), bi('Запись показывает, где модель увидели и записали впервые. Её могли складывать и раньше, в другой стране, не оставив записей.', 'A record shows where a model was first seen and written down. It may have been folded earlier, in another country, without leaving records.')],
      [bi('Бомбочка японская, потому что оригами — японское искусство', 'The waterbomb is Japanese, because origami is a Japanese art'), bi('Происхождение модели не выводят из названия искусства. Самая ранняя известная запись о бомбочке сделана в Европе.', 'A model’s origin is not deduced from the name of the art. The earliest known record of the waterbomb was made in Europe.')],
    ],
    bi('Ранние записи говорят, где и когда модель увидели впервые. Новая находка может сдвинуть и дату, и место.', 'Early records say where and when a model was first seen. A new find can move both the date and the place.'),
    ['origami.froebel-gifts']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Почти каждый в детстве складывал кораблик или шляпу из газеты, и никто не учил этому по японской книге. У Европы была своя традиция складывания, и о ней этот урок.', 'Almost everyone folded a boat or a newspaper hat as a child, and nobody learned it from a Japanese book. Europe had its own tradition of folding, and this lesson is about it.'),
    T.p('Вы увидите, как в Европе складывание попало в детский сад, почему несколько «японских» моделей по записям оказываются европейскими и как метод немецкого педагога вернул складывание в Японию.', 'You will see how folding entered the kindergarten in Europe, why several “Japanese” models turn out to be European in the records, and how the method of a German educator brought folding back to Japan.'),
  ),
  T.text('europe', bi('Кораблики, шляпы и салфетки', 'Boats, hats and napkins'), 'explain',
    T.f('Самым ранним свидетельством складывания в Европе считают рисунок маленьких лодочек в парижском издании астрономического трактата Сакробоско 1498 года, хотя полной уверенности, что лодочки бумажные, нет.', 'The earliest evidence of folding in Europe is thought to be a picture of small boats in the 1498 Paris edition of Sacrobosco’s astronomical treatise, although one cannot be completely certain that the boats are paper.', 'en-history', 'oh-sphaera'),
    T.f('Сами слова «бумажный кораблик» встречаются в испанской книге проповедей 1605 года и в английской пьесе, которую сыграли студенты Кембриджа в 1606 году.', 'The words “paper boat” themselves appear in a Spanish book of sermons of 1605 and in an English play performed by Cambridge students in 1606.', 'oh-boats'),
    null,
    T.f('При дворах северо-востока Италии складывали салфетки для праздничных столов, и в 1629 году в Падуе вышел трактат Маттиа Гигера о складывании салфеток, часть книги «Три трактата».', 'At the courts of north-eastern Italy napkins were folded for festive tables, and in 1629 Mattia Giegher’s treatise on napkin folding came out in Padua as part of the book “Li tre trattati”.', 'giegher'),
    T.f('В 1630 году французский художник Пьер Бребьет нарисовал торговца с подписью «Тонкие бумажные шляпы на продажу».', 'In 1630 the French artist Pierre Brebiette drew a vendor with the caption “Fine paper hats for sale”.', 'oh-hats'),
    T.f('Переняла ли Европа складывание с Востока или пришла к нему сама, историки не знают.', 'Historians do not know whether Europe learned folding from the East or discovered it on its own.', 'en-history'),
  ),
  T.card('origami.history.boat'),
  T.card('origami.history.hat', true),
  T.card('origami.history.pajarita'),
  T.text('froebel', bi('Фрёбель: складывание как учебный предмет', 'Fröbel: folding as a school subject'), 'explain',
    T.f('Немецкий педагог Фридрих Фрёбель (1782–1852) в 1837 году открыл в Бад-Бланкенбурге заведение для игр и занятий маленьких детей, а в 1840 году придумал для него слово «детский сад».', 'The German educator Friedrich Fröbel (1782–1852) opened an institute for the play and activity of small children in Bad Blankenburg in 1837, and in 1840 he coined the word kindergarten for it.', 'en-froebel', 'ru-froebel'),
    T.p('Его система состояла из двух частей, которые вместе называют [[origami.froebel-gifts|дарами и занятиями Фрёбеля]]. Дары — это наборы предметов, которые ребёнок получает и изучает, а занятия — работа, которую он делает сам руками.', 'His system had two parts, together called [[origami.froebel-gifts|Fröbel’s gifts and occupations]]. The gifts were sets of objects the child received and explored, and the occupations were work done with his own hands.'),
    T.f('Складывание бумаги было у Фрёбеля отдельным занятием, а фигуры делились на три рода: формы жизни, то есть знакомые ребёнку повседневные предметы, формы красоты, то есть плоские симметричные узоры из квадрата, и формы познания, простые геометрические складки, которые учили математике. Скорее всего, такое деление придумал сам Фрёбель.', 'Paperfolding was an occupation of its own for Fröbel, and the figures were divided into three kinds: forms of life, everyday objects familiar to children, forms of beauty, flat symmetrical patterns folded from squares, and forms of knowledge, simple geometrical folds meant to teach mathematics. Most likely Fröbel devised this division himself.', 'oh-froebel'),
    T.f('Складывание стало важной частью метода детского сада.', 'Folding became a significant part of the kindergarten method.', 'en-origami'),
  ),
  T.card('origami.history.froebel-star'),
  T.text('european-models', bi('Модели, которые оказались европейскими', 'Models that turned out to be European'), 'explain',
    T.p('Историки складывания ищут для каждой модели самую раннюю запись, будь то книга, рисунок или журнал. Результат иногда удивляет, потому что несколько моделей, которые принято считать японскими, впервые записаны в Европе. Карточки ниже показывают, что говорят записи о бомбочке, машущей птице, коробке масу и гадалке.', 'Folding historians look for the earliest record of each model: a book, a picture, a magazine. The result sometimes surprises, because several models usually thought of as Japanese are first recorded in Europe. The cards below show what the records say about the waterbomb, the flapping bird, the masu box and the fortune teller.'),
  ),
  T.card('origami.history.waterbomb'),
  T.card('origami.history.flapping-bird'),
  T.card('origami.history.masu', true),
  T.card('origami.history.fortune-teller', true),
  T.card('origami.history.plane', true),
  T.text('back-to-japan', bi('Как Фрёбель вернул складывание в Японию', 'How Fröbel brought folding back to Japan'), 'explain',
    T.f('Детские сады распространились из Европы по миру. 16 ноября 1876 года при Токийском женском педагогическом училище открылся детский сад, который считают старейшим в Японии, и работал он по методу Фрёбеля.', 'Kindergartens spread from Europe around the world. On 16 November 1876 a kindergarten opened at the Tokyo Women’s Normal School that is considered the oldest in Japan, and it worked by Fröbel’s method.', 'ja-ochanomizu', 'en-history'),
    T.f('Вместе с методом в японские детские сады пришло и европейское складывание.', 'European folding came into Japanese kindergartens together with the method.', 'ja-origami'),
    T.f('Слово «оригами», по оценке историка Дэвида Листера, приняли в школах, как слово, которое детям легко произнести.', 'The word “origami”, according to the historian David Lister, was adopted in schools as a word children could use without difficulty.', 'bos-word'),
    T.p('Так две традиции, японская и европейская, встретились, и современное оригами выросло из обеих.', 'This is how the two traditions, Japanese and European, met, and modern origami grew out of both.'),
  ),
  T.text('bauhaus', bi('Баухаус: складка как упражнение для дизайнера', 'The Bauhaus: the fold as an exercise for designers'), 'explain',
    T.f('В 1920-х годах Йозеф Альберс вёл в школе Баухаус вводный курс, и складывание бумаги входило в его занятия.', 'In the 1920s Josef Albers taught the preliminary course at the Bauhaus school, and paperfolding was part of his classes.', 'en-albers', 'en-history'),
    T.f('Студенты Альберса сложили одни из самых ранних известных фигур из прямых складок, а работа одного из студентов Баухауса — самое раннее известное складывание по кривым линиям.', 'Albers’s students made some of the earliest known straight-crease foldings, and the work of one Bauhaus student is the earliest known curved-crease sculpture.', 'demaine-curved-history'),
  ),
  T.card('origami.history.hypar'),
  T.text('practice', bi('Сложите две европейские модели', 'Fold two European models'), 'practice',
    T.p(`Сложите [пахариту](${model('pajarita')}) и [звезду Фрёбеля](${model('froebel-star')}) из каталога. Пахарита складывается из квадрата на основе блинчика, а звезду сплетают из четырёх бумажных полосок. Пока складываете, подумайте, к какому роду фигур Фрёбеля относится каждая модель: пахарита изображает знакомую ребёнку птичку, а звезда — симметричный узор. Подходит ли звезда под определение формы красоты, если она объёмная, а формы красоты у Фрёбеля плоские?`, `Fold the [pajarita](${model('pajarita')}) and the [Fröbel star](${model('froebel-star')}) from the catalogue. The pajarita is folded from a square on the blintz base, and the star is woven from four paper strips. As you fold, think which of Fröbel’s kinds each model belongs to: the pajarita depicts a bird familiar to children, and the star is a symmetrical pattern. Does the star fit the definition of a form of beauty if it is three-dimensional, while Fröbel’s forms of beauty are flat?`),
  ),
  T.text('house', bi('Домик из детского сада', 'The kindergarten house'), 'practice',
    T.f('Плоский домик с двускатной крышей, насколько известно историкам, впервые записан во второй части «Руководства для детского сада» Марии Краус-Бёльте и Джона Крауса, которое, вероятно, вышло в Нью-Йорке в 1882 году.', 'The flat house with a gabled roof, as far as historians know, is first recorded in part two of The Kindergarten Guide by Maria Kraus-Boelte and John Kraus, probably published in New York in 1882.', 'oh-house'),
    T.f('По словам японского историка Коси Хатори, домик пришёл в Японию вместе с системой детских садов.', 'According to the Japanese historian Koshiro Hatori, the house came to Japan together with the kindergarten system.', 'oh-house'),
    T.f('В американском школьном пособии Эмили Уивер 1893 года из той же разметки листа сначала складывают амбар, а потом, повторив складки с другой стороны, домик.', 'In Emily Weaver’s American school handbook of 1893 the same creased sheet first becomes a barn and then, with the folds repeated on the other side, a house.', 'weaver-1893'),
    T.p(`Сложите [домик](${model('house')}) из каталога: квадрат расчерчивают на шестнадцать клеток, и по дороге к домику у вас получится амбар с крышей на одну сторону. Это форма жизни в смысле Фрёбеля, знакомый ребёнку предмет, и хороший первый пример того, как сетка складок задаёт целую модель.`, `Fold the [house](${model('house')}) from the catalogue: the square is creased into sixteen cells, and on the way to the house you get a barn with its roof on one side. It is a form of life in Fröbel’s sense, an object familiar to a child, and a good first example of how a grid of creases sets a whole model.`),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: EUROPE_QUIZ.map((q) => q.id) },
];

export const europeFroebel: Lesson = {
  id: 'origami.europe-froebel',
  block: 'origami',
  title: bi('Европа и Фрёбель: как складывание стало школьным предметом', 'Europe and Fröbel: how folding became a school subject'),
  summary: bi('Европейская традиция складывания, детский сад Фрёбеля, модели, которые оказались европейскими, и путь складывания обратно в Японию.', 'The European tradition of folding, Fröbel’s kindergarten, models that turned out to be European, and the way folding went back to Japan.'),
  introduces: ['origami.froebel-gifts'],
  uses: ['origami.orikata', 'origami.senbazuru', 'origami.blintz-base'],
  tier: 'core',
  minutes: 30,
  sections,
  sources: T.sources(),
};
