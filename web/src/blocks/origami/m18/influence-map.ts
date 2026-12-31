// origami.x.influence-map — «Карта влияний», the living timeline of module 18.
//
// The model: the history of folding as a set of events in three regions
// (Japan, Europe and America, science and engineering), each placed in its
// epoch, and lines of influence between them. A line is drawn only when the
// sources name the link (Fröbel's method reached the kindergartens of Meiji
// Japan; Randlett and Harbin took Yoshizawa's symbols; Justin's work appeared
// in the magazine of the British Origami Society; Lang applied the tree method
// to telescopes and airbags). The learner moves the «сейчас» marker along the
// timeline (drag or the «Эпоха» slider); events up to that epoch stand on the
// map, later ones wait as dashed outlines, and the lines of the epoch that has
// just come light up. The «Подсветить» knob picks one event and lights the
// whole chain that led to it and grew from it, so the learner sees which
// events depend on which, and which (like Yoshizawa's notation) started a
// branch of their own.
//
// Every statement on a card is in the lesson's sources (m18/sources.ts).

import { bi, t, type Bi } from '../../../core/i18n';
import type { ExplainerReg } from '../../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene, type Card } from '../../deep/explainers/kit';
import type { Obj } from '../../../engine/scene';
import '../../deep/explainers/explainers.css';

export type Region = 'japan' | 'west' | 'science';

export interface MapNode {
  id: string;
  era: number;
  region: Region;
  label: Bi;
  /** The date shown under the label. */
  date: Bi;
  card: Card;
}

export interface MapEdge {
  from: string;
  to: string;
  label: Bi;
  card: Card;
}

const OUTCOME = bi('Что из этого вышло', 'What came of it');
const LINK = bi('Почему здесь линия', 'Why there is a line');

const node = (id: string, era: number, region: Region, label: Bi, date: Bi, what: Bi, who: Bi): MapNode =>
  ({ id, era, region, label, date, card: { title: label, what, who, whoLabel: OUTCOME } });

export const NODES: MapNode[] = [
  node('paper', 0, 'japan', bi('Бумага в Японии', 'Paper in Japan'), bi('610', '610'),
    bi('По летописи «Нихон сёки», в 610 году правитель корейского царства Когурё прислал в Японию монаха Донтё, который умел делать краски, бумагу и тушь. К VII веку бумага пришла в Японию из Китая через Корею.', 'According to the chronicle Nihon Shoki, in 610 the king of the Korean kingdom of Goguryeo sent Japan the monk Donchō, who made colours, paper and ink well. By the 7th century paper had reached Japan from China through Korea.'),
    bi('Когда японские мастера в эпоху Хэйан научились делать бумагу лучше, сложенную бумагу стали использовать для украшений и предметов религиозных обрядов.', 'When Japanese papermaking improved in the Heian period, folded paper began to be used for decorations and tools of religious ceremonies.')),
  node('orikata', 1, 'japan', bi('Ориката', 'Orikata'), bi('эпоха Муромати', 'Muromachi period'),
    bi('Дома Огасавара и Исэ, ведавшие этикетом, разработали правила церемониального складывания: обёртки для подарков, знак носи, свадебные бабочки.', 'The Ogasawara and Ise houses, in charge of etiquette, developed the rules of ceremonial folding: gift wrappers, the noshi token, the wedding butterflies.'),
    bi('Правила обёрток стали частью этикета, который передавали эти дома, а свадебные бабочки упомянуты уже в стихах Сайкаку 1680 года.', 'The rules of wrapping became part of the etiquette these houses passed on, and the wedding butterflies are mentioned as early as Saikaku’s poem of 1680.')),
  node('europe', 2, 'west', bi('Складки Европы', 'Europe folds'), bi('1498–1630', '1498–1630'),
    bi('В парижском издании 1498 года, вероятно, нарисованы бумажные лодочки. В 1629 году в Падуе вышел трактат Маттиа Гигера о складывании салфеток, а в 1630 году художник Пьер Бребьет нарисовал торговца бумажными шляпами.', 'A Paris edition of 1498 probably shows paper boats. In 1629 Mattia Giegher’s treatise on napkin folding came out in Padua, and in 1630 the artist Pierre Brebiette drew a seller of paper hats.'),
    bi('В Европе сложилась своя традиция: салфетки для придворных столов, шляпы, кораблики. Переняла ли Европа складывание с Востока или пришла к нему сама, историки не знают.', 'Europe had a tradition of its own: napkins for court tables, hats, boats. Historians do not know whether Europe learned folding from the East or found it by itself.')),
  node('senbazuru', 3, 'japan', bi('Тысяча журавлей', 'A thousand cranes'), bi('1797', '1797'),
    bi('В Киото вышла «Хидэн сэмбадзуру ориката», одна из самых старых известных книг о складывании для удовольствия: 49 способов сложить связанных журавлей, придуманных монахом Гидо из Куваны.', 'Kyoto saw the publication of “Hiden Senbazuru Orikata”, one of the oldest known books about folding for pleasure: 49 ways of folding linked cranes, designed by the monk Gidō of Kuwana.'),
    bi('Складывание стало развлечением, о котором печатают книги, а журавль — его главным образом.', 'Folding became a pastime with printed books of its own, and the crane its main image.')),
  node('kan-no-mado', 4, 'japan', bi('«Кан-но мадо»', 'Kan no mado'), bi('около 1845', 'c. 1845'),
    bi('Адати Кацуюки собрал в рукописи «Кан-но мадо» схемы 48 моделей, среди них лилию и надувную лягушку.', 'Adachi Katsuyuki collected the diagrams of 48 models in the manuscript “Kan no mado”, the lily and the blow-up frog among them.'),
    bi('Рукопись напечатали только в 1961 году, и тогда стало видно, как много японских фигурок складывали уже в середине XIX века.', 'The manuscript was not printed until 1961, and then it became clear how many Japanese figures were already folded in the mid-19th century.')),
  node('froebel', 4, 'west', bi('Детский сад Фрёбеля', 'Fröbel’s kindergarten'), bi('1837–1840', '1837–1840'),
    bi('Фридрих Фрёбель в 1837 году открыл в Бад-Бланкенбурге заведение для маленьких детей, а в 1840 году назвал его детским садом. Складывание бумаги было в нём отдельным занятием.', 'Friedrich Fröbel opened an institute for small children in Bad Blankenburg in 1837 and named it a kindergarten in 1840. Paperfolding was an occupation of its own there.'),
    bi('Фрёбель делил складные фигуры на формы жизни, формы красоты и формы познания, и складывание стало учебным предметом.', 'Fröbel divided folded figures into forms of life, forms of beauty and forms of knowledge, and folding became a school subject.')),
  node('meiji', 5, 'japan', bi('Детские сады Японии', 'Kindergartens in Japan'), bi('1876', '1876'),
    bi('16 ноября 1876 года при Токийском женском педагогическом училище открылся старейший детский сад Японии, работавший по методу Фрёбеля.', 'On 16 November 1876 the oldest kindergarten in Japan opened at the Tokyo Women’s Normal School, working by Fröbel’s method.'),
    bi('Европейское складывание вернулось в Японию через метод Фрёбеля, а слово «оригами» закрепилось в японских школах как понятное детям.', 'European folding came to Japan through Fröbel’s method, and the word “origami” took hold in Japanese schools as a word children could use.')),
  node('yoshizawa', 6, 'japan', bi('Акира Ёсидзава', 'Akira Yoshizawa'), bi('1954', '1954'),
    bi('Чертёжник Акира Ёсидзава, учивший молодых рабочих геометрии на складках, в 1954 году выпустил книгу «Атарасий оригами гэйдзюцу» с системой значков для схем и основал в Токио Международный центр оригами.', 'Akira Yoshizawa, a draughtsman who taught young workers geometry by folding, published the book “Atarashii Origami Geijutsu” with a system of diagram symbols in 1954 and founded the International Origami Centre in Tokyo.'),
    bi('Схема получила систему значков: линии и стрелки показывают, какую складку сделать, и пояснительного текста нужно гораздо меньше. На основе этой системы потом сложился международный стандарт.', 'Diagrams got a system of symbols: lines and arrows show which fold to make, and far less explanatory text is needed. An international standard later grew out of this system.')),
  node('legman', 6, 'west', bi('Выставка в Амстердаме', 'Amsterdam exhibition'), bi('1955', '1955'),
    bi('В октябре 1955 года Гершон Легман устроил первую зарубежную выставку Ёсидзавы в музее Стеделейк в Амстердаме.', 'In October 1955 Gershon Legman organised Yoshizawa’s first exhibition abroad, at the Stedelijk Museum in Amsterdam.'),
    bi('Это была первая выставка Ёсидзавы за пределами Японии, и его работы впервые показали в художественном музее Европы.', 'It was Yoshizawa’s first exhibition outside Japan, and his work was shown for the first time in a European art museum.')),
  node('harbin', 7, 'west', bi('Роберт Харбин', 'Robert Harbin'), bi('1956', '1956'),
    bi('Фокусник Роберт Харбин выпустил в 1956 году книгу «Бумажная магия», а в 1963 году — «Секреты оригами».', 'The magician Robert Harbin published “Paper Magic” in 1956 and “Secrets of Origami” in 1963.'),
    bi('Харбин вёл передачи об оригами на британском телевидении и стал первым президентом Британского общества оригами.', 'Harbin presented origami programmes on British television and became the first President of the British Origami Society.')),
  node('randlett', 8, 'west', bi('Сэмюэл Рэндлетт', 'Samuel Randlett'), bi('1961', '1961'),
    bi('В 1961 году Сэмюэл Рэндлетт описал систему значков в книге «Искусство оригами». Вместе с Харбином он развил нотацию Ёсидзавы и добавил к ней новые значки.', 'In 1961 Samuel Randlett described the system of symbols in “The Art of Origami”. Together with Harbin he developed the notation introduced by Yoshizawa and added new symbols.'),
    bi('Система стала стандартом и с тех пор называется системой Ёсидзавы — Рэндлетта. Этой системой значков нарисованы и все схемы курса.', 'The system became the standard and has been called the Yoshizawa–Randlett system ever since. The diagrams of this course use it.')),
  node('societies', 9, 'west', bi('Общества оригами', 'Origami societies'), bi('1958–1967', '1958–1967'),
    bi('С 1958 года Лиллиан Оппенгеймер вела в Нью-Йорке регулярные занятия и назвала свой кружок «Центром оригами». 28 октября 1967 года в Лондоне основали Британское общество оригами.', 'From 1958 Lillian Oppenheimer held regular lessons in New York and called her group “the Origami Center”. On 28 October 1967 the British Origami Society was founded in London.'),
    bi('Общества стали выпускать журналы и собирать встречи. В 1973 году появилась Японская ассоциация оригами, а американский кружок вырос в общество, которое с 1994 года называется OrigamiUSA.', 'The societies began to publish magazines and hold meetings. The Nippon Origami Association appeared in 1973, and the American group grew into a society called OrigamiUSA since 1994.')),
  node('math', 10, 'science', bi('Математика складок', 'Mathematics of folds'), bi('1980-е', '1980s'),
    bi('Дзюн Маэкава и Тосикадзу Кавасаки нашли правила, по которым вершина узора складывается плоско, а Жак Жюстин в 1986 году опубликовал их в журнале British Origami вместе с операциями складывания. В 1989 году в Ферраре прошла первая международная встреча по науке и технике оригами.', 'Jun Maekawa and Toshikazu Kawasaki found the rules by which a vertex of a pattern folds flat, and in 1986 Jacques Justin published them in British Origami together with the folding operations. In 1989 Ferrara hosted the first international meeting on origami science and technology.'),
    bi('Складывание стало предметом математики: появились теоремы, которые можно проверить, не беря в руки бумагу.', 'Folding became a subject of mathematics: there were theorems that can be checked without picking up paper.')),
  node('lang', 11, 'science', bi('Метод дерева', 'The tree method'), bi('1990', '1990'),
    bi('Физик Роберт Ланг в 1990 году написал первую версию программы TreeMaker. Метод проектирования по упаковке кругов разработали Ланг, Тосиюки Мэгуро и другие.', 'The physicist Robert Lang wrote the first version of his program TreeMaker in 1990. The circle-packing design method was developed by Lang, Toshiyuki Meguro and others.'),
    bi('Модель стало можно спроектировать, а не искать перебором: метод упаковки кругов строит узор складок по схеме будущей фигуры. В 2001 году Ланг оставил инженерную работу и занялся оригами целиком.', 'A model could now be designed rather than found by trial: the circle-packing method builds the crease pattern from a plan of the future figure. In 2001 Lang left engineering to work on origami full time.')),
  node('engineering', 12, 'science', bi('Инженерия', 'Engineering'), bi('1985–2014', '1985–2014'),
    bi('Корё Миура описал свой узор для раскрытия плёнок в космосе (1985), Ланг рассчитал складки линзы телескопа Eyeglass и укладку подушек безопасности, появились оригами-стент (2006), ДНК-оригами (2006) и робот, который складывается сам (2014).', 'Kōryō Miura described his pattern for deploying membranes in space (1985), Lang worked out the folding of the Eyeglass telescope lens and of airbags, and the origami stent (2006), DNA origami (2006) and a self-folding robot (2014) appeared.'),
    bi('Узоры складок стали инструментом инженера, который должен уложить большое в маленькое и раскрыть одним движением.', 'Crease patterns became an engineer’s tool for packing something large into something small and opening it in one motion.')),
  node('today', 13, 'science', bi('Наши дни', 'Today'), bi('2006–2024', '2006–2024'),
    bi('Сатоси Камия сложил дракона «Рюдзин 3.5» (2006), работы Эрика и Мартина Демейнов показали в Музее современного искусства в Нью-Йорке (2008), а восьмая конференция OSME прошла в Мельбурне в 2024 году.', 'Satoshi Kamiya folded the dragon Ryujin 3.5 (2006), the work of Erik and Martin Demaine was shown at the Museum of Modern Art in New York (2008), and the eighth OSME conference was held in Melbourne in 2024.'),
    bi('Искусство, математика и инженерия складок развиваются вместе, и программы вроде Origami Simulator позволяют сложить узор на экране раньше, чем на бумаге.', 'The art, mathematics and engineering of folding develop together, and programs such as Origami Simulator let one fold a pattern on screen before folding it on paper.')),
];

const edge = (from: string, to: string, label: Bi, what: Bi): MapEdge => ({ from, to, label, card: { title: label, what, who: bi('Карточки обоих событий и урок модуля, где об этом рассказано подробно.', 'The cards of both events and the module lesson that tells it in detail.'), whoLabel: LINK } });

export const EDGES: MapEdge[] = [
  edge('paper', 'orikata', bi('бумага для обряда', 'paper for ceremony'), bi('Церемониальное складывание требует бумаги, а бумага пришла в Японию к VII веку и стала лучше в эпоху Хэйан.', 'Ceremonial folding needs paper, and paper reached Japan by the 7th century and improved in the Heian period.')),
  edge('orikata', 'senbazuru', bi('от обряда к игре', 'from ceremony to play'), bi('Сначала бумагу складывали для обряда, а к эпохе Эдо складывание стало и развлечением: бумажные журавли есть уже в книге 1747 года, а в 1797 году вышла целая книга о складывании журавлей.', 'Paper was first folded for ceremony, and by the Edo period folding had also become a pastime: paper cranes appear in a book of 1747, and in 1797 a whole book on folding cranes came out.')),
  edge('senbazuru', 'kan-no-mado', bi('собрание растёт', 'the collection grows'), bi('Через полвека после книги о журавлях рукопись «Кан-но мадо» собрала уже 48 разных моделей.', 'Half a century after the book of cranes, the “Kan no mado” manuscript collected 48 different models.')),
  edge('europe', 'froebel', bi('складывание в детском саду', 'folding in the kindergarten'), bi('Европейская привычка складывать бумагу вошла в детский сад Фрёбеля как отдельное занятие.', 'The European habit of folding paper entered Fröbel’s kindergarten as an occupation of its own.')),
  edge('froebel', 'meiji', bi('метод Фрёбеля в Японии', 'Fröbel’s method in Japan'), bi('Японские детские сады эпохи Мэйдзи работали по методу Фрёбеля, и европейское складывание пришло вместе с ним.', 'The kindergartens of Meiji Japan worked by Fröbel’s method, and European folding came with it.')),
  edge('yoshizawa', 'legman', bi('выставка Ёсидзавы', 'Yoshizawa’s exhibition'), bi('Легман устроил выставку работ Ёсидзавы в Амстердаме в 1955 году.', 'Legman organised the exhibition of Yoshizawa’s work in Amsterdam in 1955.')),
  edge('yoshizawa', 'randlett', bi('значки Ёсидзавы', 'Yoshizawa’s symbols'), bi('Рэндлетт и Харбин взяли систему значков, которую ввёл Ёсидзава, и развили её.', 'Randlett and Harbin took the system of symbols introduced by Yoshizawa and developed it.')),
  edge('harbin', 'randlett', bi('общая нотация', 'a shared notation'), bi('Харбин вместе с Рэндлеттом дополнил систему значков новыми знаками.', 'Harbin and Randlett together added new symbols to the system.')),
  edge('harbin', 'societies', bi('первый президент', 'the first President'), bi('Харбин стал первым президентом Британского общества оригами.', 'Harbin became the first President of the British Origami Society.')),
  edge('societies', 'math', bi('журнал общества', 'the society’s magazine'), bi('Жак Жюстин опубликовал свою работу о плоском складывании в 1986 году в журнале British Origami, который выпускает Британское общество оригами.', 'Jacques Justin published his work on flat folding in 1986 in British Origami, the magazine of the British Origami Society.')),
  edge('math', 'lang', bi('от теорем к проекту', 'from theorems to design'), bi('Правила плоской складываемости позволили не искать модель перебором, а вычислять её узор, и на этом построен метод дерева.', 'The rules of flat foldability made it possible to compute a model’s pattern instead of searching by trial, and the tree method is built on that.')),
  edge('lang', 'engineering', bi('расчёт для инженеров', 'calculations for engineers'), bi('Ланг применил свои методы к линзе телескопа Eyeglass и к укладке подушек безопасности для симуляций компании EASi.', 'Lang applied his methods to the lens of the Eyeglass telescope and to airbag folding for EASi’s simulations.')),
  edge('math', 'today', bi('наука о складках', 'a science of folding'), bi('С первой встречи 1989 года конференции по науке и математике оригами проходят регулярно, восьмая прошла в 2024 году.', 'Since the first meeting of 1989 the conferences on origami science and mathematics have been held regularly; the eighth took place in 2024.')),
];

export const ERAS: Bi[] = [
  bi('610', '610'), bi('Муромати', 'Muromachi'), bi('1498–1630', '1498–1630'), bi('1797', '1797'), bi('1837–1845', '1837–1845'),
  bi('1876', '1876'), bi('1954–1955', '1954–1955'), bi('1956', '1956'), bi('1961', '1961'), bi('1958–1967', '1958–1967'),
  bi('1980-е', '1980s'), bi('1990', '1990'), bi('1985–2014', '1985–2014'), bi('сегодня', 'today'),
];

const CAPTIONS: Bi[] = [
  bi('Карта начинается с того, как бумага попала в Японию. В 610 году, по японской летописи, в страну прислали монаха, который умел делать бумагу, хотя историки сомневаются, что бумажное ремесло впервые привёз он. Пунктиром отмечены события, до которых линия времени ещё не дошла.', 'The map begins with how paper reached Japan. In 610, according to a Japanese chronicle, a monk who could make paper was sent to the country, although historians doubt that he was the first to bring papermaking. Dashed outlines mark the events the timeline has not reached yet.'),
  bi('В эпоху Муромати дома Огасавара и Исэ составляют правила церемониального складывания, поэтому загорается первая линия: бумага пошла на обряд.', 'In the Muromachi period the Ogasawara and Ise houses lay down the rules of ceremonial folding, so the first line lights up: paper went to ceremony.'),
  bi('В Европе складывают кораблики, шляпы и салфетки для придворных столов. Линии к японским событиям нет, потому что источники не знают, связаны ли две традиции.', 'Europe folds boats, hats and napkins for court tables. There is no line to the Japanese events, because the sources do not know whether the two traditions are linked.'),
  bi('В 1797 году в Киото выходит книга о тысяче журавлей. Складывание стало развлечением, поэтому загорается линия от обрядовой ориката к книге.', 'In 1797 Kyoto sees the book of a thousand cranes. Folding has become a pastime, so a line lights up from ceremonial orikata to the book.'),
  bi('Почти одновременно в двух традициях происходят важные события. В Германии Фрёбель делает складывание занятием детского сада, а в Японии рукопись «Кан-но мадо» собирает 48 моделей. Загораются две линии, по одной в каждой традиции.', 'Two events happen at almost the same time. In Germany Fröbel makes folding an occupation of the kindergarten, and in Japan the “Kan no mado” manuscript collects 48 models. Two lines light up, one in each tradition.'),
  bi('В 1876 году в Токио открывается детский сад по методу Фрёбеля. Здесь две традиции впервые встречаются, потому что линия идёт из Европы в Японию.', 'In 1876 a kindergarten working by Fröbel’s method opens in Tokyo. Here the two traditions meet for the first time: the line runs from Europe to Japan.'),
  bi('В 1954 году Ёсидзава публикует книгу со своей системой значков, а через год его работы выставляют в Амстердаме. От Ёсидзавы начинается новая ветвь: линий к нему нет, потому что источники не выводят его искусство из детского сада.', 'In 1954 Yoshizawa publishes a book with his system of symbols, and a year later his work is shown in Amsterdam. A new branch starts with Yoshizawa: no lines lead to him, because the sources do not derive his art from the kindergarten.'),
  bi('В 1956 году фокусник Роберт Харбин выпускает книгу «Бумажная магия», а позже ведёт передачи об оригами на британском телевидении.', 'In 1956 the magician Robert Harbin publishes “Paper Magic”, and later he presents origami programmes on British television.'),
  bi('В 1961 году Рэндлетт описывает систему значков по-английски. К нему сходятся две линии, от Ёсидзавы и от Харбина: так нотация Ёсидзавы стала общим языком схем.', 'In 1961 Randlett describes the system of symbols in English. Two lines meet at him, from Yoshizawa and from Harbin: this is how Yoshizawa’s notation became the common language of diagrams.'),
  bi('Появляются общества оригами в Нью-Йорке и Лондоне, и Харбин становится первым президентом британского общества. У любителей складывания теперь есть журналы и встречи.', 'Origami societies appear in New York and London, and Harbin becomes the first President of the British society. Folders now have magazines and meetings.'),
  bi('В 1980-е годы складывание становится математикой: Маэкава, Кавасаки и Жюстин находят правила плоского складывания. Линия от обществ показывает, что работа Жюстина вышла в журнале British Origami, который издаёт Британское общество оригами.', 'In the 1980s folding becomes mathematics: Maekawa, Kawasaki and Justin find the rules of flat folding. The line from the societies shows that Justin’s work came out in British Origami, the magazine of the British Origami Society.'),
  bi('В 1990 году Ланг пишет программу TreeMaker. Из теорем вырастает метод проектирования, в котором узор складок вычисляют по дереву будущей фигуры.', 'In 1990 Lang writes TreeMaker. A design method grows out of the theorems, in which the crease pattern is computed from the tree of the future figure.'),
  bi('Узоры складок уходят в инженерию: раскрытие плёнок в космосе, линза телескопа, подушки безопасности, стент, ДНК-оригами, складной робот. Линия от Ланга показывает его работу для инженеров.', 'Crease patterns move into engineering: membranes deployed in space, a telescope lens, airbags, a stent, DNA origami, a self-folding robot. The line from Lang shows his work for engineers.'),
  bi('Сегодня искусство, математика и инженерия складок идут рядом. Линия от математики ведёт к регулярным научным конференциям, восьмая из которых прошла в 2024 году. Теперь выберите событие в поле «Подсветить» и посмотрите, какая цепочка привела к нему и что выросло из него.', 'Today the art, mathematics and engineering of folding go side by side. The line from mathematics leads to regular scientific conferences, the eighth of which was held in 2024. Now choose an event in the “Highlight” field and see which chain led to it and what grew from it.'),
];

export interface MState { era: number }

export const ERA_COUNT = ERAS.length;

export function run(_p: Params, _b: Set<string>): Frame<MState>[] {
  return CAPTIONS.map((caption, era) => {
    const fresh = NODES.filter((n) => n.era === era);
    return { id: `era-${era}`, caption, focus: fresh[0]?.id, state: { era } };
  });
}

/** Events that led to `id` and events that grew from it, along the lines of the map. */
export function chainOf(id: string): Set<string> {
  const out = new Set<string>([id]);
  const walk = (k: string, dir: 'up' | 'down') => {
    for (const e of EDGES) {
      const [a, b] = dir === 'up' ? [e.to, e.from] : [e.from, e.to];
      if (a === k && !out.has(b)) { out.add(b); walk(b, dir); }
    }
  };
  walk(id, 'up');
  walk(id, 'down');
  return out;
}

const eraOf = (id: string) => NODES.find((n) => n.id === id)!.era;
/** A line is drawn once both of its events are on the map. */
export const edgeShown = (e: MapEdge, era: number) => eraOf(e.from) <= era && eraOf(e.to) <= era;

const TRACE = ['none', 'froebel', 'yoshizawa', 'math'] as const;

const knobs: Knob[] = [
  { id: 'era', label: bi('Эпоха, до которой показать карту', 'The epoch the map shows up to'), kind: 'range', default: 0, min: 0, max: ERA_COUNT - 1, step: 1, format: (v) => t(ERAS[Math.round(v)] ?? ERAS[0]) },
  { id: 'trace', label: bi('Подсветить цепочку влияний события', 'Highlight the chain of influence of an event'), kind: 'choice', default: 'none', options: [
    { id: 'none', label: bi('ничего', 'nothing') },
    { id: 'froebel', label: bi('детский сад Фрёбеля', 'Fröbel’s kindergarten') },
    { id: 'yoshizawa', label: bi('Ёсидзава', 'Yoshizawa') },
    { id: 'math', label: bi('математика складок', 'mathematics of folds') },
  ] },
];

const asks: Ask[] = [{
  id: 'whose-symbols',
  prompt: bi('В 1961 году Сэмюэл Рэндлетт описывает по-английски систему значков для схем. Откуда она взялась?', 'In 1961 Samuel Randlett describes a system of diagram symbols in English. Where did it come from?'),
  options: [
    { id: 'yoshizawa', text: bi('Её ввёл Ёсидзава в 1954 году, а Рэндлетт с Харбином развили', 'Yoshizawa introduced it in 1954, and Randlett and Harbin developed it') },
    { id: 'randlett', text: bi('Рэндлетт придумал её сам, не зная японских книг', 'Randlett invented it himself, without knowing the Japanese books') },
    { id: 'edo', text: bi('Её взяли из книги о журавлях 1797 года', 'It was taken from the 1797 book of cranes') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'era-8',
  resolve: () => 'yoshizawa',
  why: bi('Википедия пишет, что Рэндлетт вместе с Харбином развил нотацию, которую ввёл Ёсидзава. Поэтому её и называют системой Ёсидзавы — Рэндлетта.', 'Wikipedia says Randlett, together with Harbin, developed the notation introduced by Yoshizawa. That is why it is called the Yoshizawa–Randlett system.'),
}];

const cards: Record<string, Card> = {
  ...Object.fromEntries(NODES.map((n) => [n.id, n.card])),
  ...Object.fromEntries(EDGES.map((e) => [`${e.from}>${e.to}`, e.card])),
  now: { title: bi('Сейчас на карте', 'Now on the map'), what: bi('Вертикальная линия отмечает эпоху, до которой показана карта. События левее неё уже произошли, правее ещё впереди.', 'The vertical line marks the epoch the map shows up to. Events to its left have happened, events to its right are still ahead.'), who: bi('Её ведёте вы: перетащите линию или двигайте ползунок «Эпоха».', 'You move it: drag the line or move the “Epoch” slider.'), whoLabel: bi('Кто её двигает', 'Who moves it') },
};

const ROW_Y: Record<Region, number> = { japan: 40, west: 160, science: 280 };
const FAM: Record<Region, string> = { japan: 'cp', west: 'node', science: 'store' };
const W_NODE = 104, H_NODE = 44, STEP = 60, X0 = 16;

export const mapScene: Scene<MState> = {
  id: 'origami.x.influence-map',
  title: bi('Карта влияний: история складывания', 'The influence map: a history of folding'),
  summary: bi(
    'На карте три полосы: вверху Япония, в середине Европа и Америка, внизу наука и инженерия. Вертикальная линия «сейчас» отмечает эпоху, до которой показана карта. Сплошной рамкой обведены события, которые уже произошли, пунктиром — те, что впереди. Линии влияния появляются, когда произошли оба события, а линии только что наступившей эпохи и подсвеченной цепочки горят жёлтым.',
    'The map has three bands: Japan at the top, Europe and America in the middle, science and engineering at the bottom. The vertical “now” line marks the epoch the map shows up to. Events that have happened have a solid outline, events ahead a dashed one. Lines of influence appear once both events have happened, and the lines of the epoch that has just come and of a highlighted chain glow yellow.',
  ),
  legend: [
    { cls: 'sc-fam-cp', text: bi('события в Японии', 'events in Japan') },
    { cls: 'sc-fam-node', text: bi('события в Европе и Америке', 'events in Europe and America') },
    { cls: 'sc-fam-store', text: bi('наука и инженерия', 'science and engineering') },
  ],
  knobs,
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 60 + ERA_COUNT * 62 } : { w: 900, h: 440 }),
  run,
  knobsFor: (f) => ({ era: f.state.era }),
  jump: (c, frames) => (c.kind === 'param' && c.id === 'era' ? Math.max(0, Math.min(frames.length - 1, Math.round(Number(c.value)))) : undefined),
  drop: (key, target) => (key === 'now' && /^era-\d+$/.test(target) ? `knob:era=${target.slice(4)}` : null),
  objects(f, v) {
    const era = f.state.era;
    const trace = String(v.p.trace ?? 'none');
    const chain = trace !== 'none' ? chainOf(trace) : null;
    const out: Obj[] = [];
    const pos = (n: MapNode): [number, number] => v.narrow
      ? [n.region === 'japan' ? 6 : n.region === 'west' ? 136 : 266, 34 + n.era * 62]
      : [X0 + n.era * STEP, ROW_Y[n.region] + (n.era % 2 ? 52 : 0)];
    if (!v.narrow) {
      out.push({ key: 'axis', kind: 'line', state: 'axis', props: { pa: [X0, 410], pb: [X0 + (ERA_COUNT - 1) * STEP + W_NODE, 410] } });
      ERAS.forEach((e, i) => out.push({ key: `tick-${i}`, kind: 'text', x: X0 + i * STEP + W_NODE / 2 - 30, y: i % 2 ? 422 : 412, w: 60, label: t(e), state: i <= era ? undefined : 'muted', props: { size: 'small', anchor: 'middle' } }));
      out.push({
        key: 'now', kind: 'marker', x: X0 + era * STEP + W_NODE / 2, y: 22, h: 384, label: t(bi('сейчас', 'now')), card: 'now',
        drag: { alt: 'knob:era', axis: 'x', targets: ERAS.map((_, i) => ({ id: `era-${i}`, x: X0 + i * STEP + W_NODE / 2, y: 200, label: t(ERAS[i]) })) },
      });
    } else {
      (['japan', 'west', 'science'] as Region[]).forEach((r, i) => out.push({ key: `col-${r}`, kind: 'text', x: 6 + i * 130, y: 8, w: 118, label: t(r === 'japan' ? bi('Япония', 'Japan') : r === 'west' ? bi('Европа и Америка', 'Europe and America') : bi('Наука', 'Science')), state: 'muted', props: { size: 'small' } }));
    }
    for (const e of EDGES) {
      if (!edgeShown(e, era)) continue;
      const fresh = Math.max(eraOf(e.from), eraOf(e.to)) === era;
      const lit = chain ? chain.has(e.from) && chain.has(e.to) : fresh;
      out.push({ key: `edge-${e.from}-${e.to}`, kind: 'rope', state: lit ? 'taut' : 'slack', props: { a: e.from, b: e.to, sag: 10 }, card: `${e.from}>${e.to}`, seq: 1 });
      if (fresh && !v.narrow) {
        const [ax, ay] = pos(NODES.find((n) => n.id === e.from)!), [bx, by] = pos(NODES.find((n) => n.id === e.to)!);
        out.push({ key: `edge-label-${e.from}-${e.to}`, kind: 'text', x: (ax + bx) / 2 + W_NODE / 2 - 50, y: (ay + by) / 2 + H_NODE / 2 - 18, w: 100, label: t(e.label), props: { size: 'small', anchor: 'middle' }, seq: 2 });
      }
    }
    for (const n of NODES) {
      const [x, y] = pos(n);
      const shown = n.era <= era;
      const dim = chain && shown && !chain.has(n.id);
      out.push({
        key: n.id, kind: 'box', x, y, w: v.narrow ? 118 : W_NODE, h: H_NODE,
        label: shown ? t(n.label) : '', sub: shown ? t(n.date) : t(n.date),
        state: shown && !dim ? undefined : 'off', props: { fam: FAM[n.region] }, card: shown ? n.id : undefined, seq: 0,
      });
    }
    return out;
  },
  done: bi('Вы прошли карту от начала до конца. Выберите событие в списке «Подсветить цепочку влияний события» и сравните цепочки: от Фрёбеля линия ведёт в японские детские сады, а от Ёсидзавы — к общему языку схем.', 'You have walked the whole map. Choose an event in the “Highlight the chain of influence of an event” list and compare the chains: from Fröbel the line leads to the kindergartens of Japan, and from Yoshizawa to the common language of diagrams.'),
};

export const influenceMap: ExplainerReg = {
  id: mapScene.id,
  title: mapScene.title,
  block: 'origami',
  summary: mapScene.summary,
  mount: (el, ctx) => mountScene(mapScene, el, ctx),
};

export { TRACE };
