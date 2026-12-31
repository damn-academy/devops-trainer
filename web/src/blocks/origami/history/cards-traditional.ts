// «Откуда она» cards of the traditional models. Each fact cites the pages it
// was checked against (sources.ts). Where the oldest record is uncertain, the
// card says how certain the source is rather than repeating a legend.

import { bi } from '../../../core/i18n';
import type { HistoryCard } from './types';

const M = 'media/origami/history/';

export const CRANE: HistoryCard = {
  id: 'origami.history.crane',
  title: bi('Журавль', 'Crane'),
  kind: 'traditional',
  models: ['crane', 'traditional-crane', 'orizuru', 'flapping-crane'],
  year: 1747,
  when: bi('не позже 1747 года', 'by 1747'),
  mapNode: 'senbazuru',
  lesson: 'origami.senbazuru-1797',
  facts: [
    { text: bi(
      'Бумажные журавли нарисованы уже в японской книге «Ранма дзусики» 1747 года.',
      'Paper cranes already appear in the Japanese book “Ranma zushiki” of 1747.',
    ), src: ['en-history'] },
    { text: bi(
      'Через полвека журавль стал главной моделью одной из самых старых известных книг о складывании для удовольствия, «Хидэн сэмбадзуру ориката», которую издали в Киото в 1797 году. Метрополитен-музей переводит её название как «Тысяча журавлей и как их складывать».',
      'Half a century later the crane became the main model of one of the oldest known books about folding for pleasure, “Hiden Senbazuru Orikata”, published in Kyoto in 1797. The Metropolitan Museum of Art translates its title as “A Thousand Cranes and How to Fold Them”.',
    ), src: ['en-paper-crane', 'ja-senbazuru', 'met-senbazuru'] },
    { text: bi(
      'Экземпляр этой книги хранится в Метрополитен-музее, и все её страницы открыты для свободного использования, поэтому книгу можно пролистать целиком.',
      'A copy of the book is in the Metropolitan Museum of Art, and all its pages are open for free use, so the whole book can be leafed through.',
    ), src: ['met-senbazuru', 'met-open-access'] },
    { text: bi(
      'В Японии говорят, что тот, кто сложит тысячу журавлей, получит исполнение одного желания.',
      'In Japan it is said that whoever folds a thousand cranes is granted one wish.',
    ), src: ['en-paper-crane'] },
  ],
  result: { text: bi(
    'После Второй мировой войны журавль стал знаком мира. Садако Сасаки, девочка из Хиросимы, заболевшая лейкемией, складывала журавлей до своей смерти в 1955 году, а в 1958 году в Хиросиме открыли Детский памятник мира, где её фигура держит над головой журавля.',
    'After the war the crane became a sign of peace. Sadako Sasaki, a girl from Hiroshima who fell ill with leukaemia, folded cranes until her death in 1955, and in 1958 Hiroshima unveiled the Children’s Peace Monument, whose figure holds a crane above her head.',
  ), src: ['en-sadako', 'en-peace-monument', 'en-paper-crane'] },
  image: {
    file: `${M}senbazuru-1797-crane.jpg`,
    alt: bi('Разворот книги 1797 года: слева оглавление, справа квадрат, расчерченный пунктирными линиями', 'A spread of the 1797 book: the table of contents on the left, a square ruled with dashed lines on the right'),
    caption: bi('«Хидэн сэмбадзуру ориката», 1797. Слева оглавление с названиями моделей, справа квадратный лист, расчерченный пунктиром', '“Hiden Senbazuru Orikata”, 1797. The table of contents with the names of the models on the left, a square sheet ruled with dashed lines on the right'),
    src: 'met-senbazuru',
  },
};

export const IMOSEYAMA: HistoryCard = {
  id: 'origami.history.imoseyama',
  title: bi('Связанные журавли «Имосеяма»', 'Imoseyama, the linked cranes'),
  proper: true,
  kind: 'traditional',
  models: ['imoseyama', 'linked-cranes-imoseyama', 'senbazuru-imoseyama', 'linked-cranes', 'hanamiguruma', 'ehiroi', 'inazuma'],
  year: 1797,
  when: bi('1797', '1797'),
  mapNode: 'senbazuru',
  lesson: 'origami.senbazuru-1797',
  facts: [
    { text: bi(
      'Книга «Хидэн сэмбадзуру ориката» 1797 года описывает 49 способов сложить из одного листа с надрезами несколько журавлей, которые остаются соединены друг с другом.',
      'The 1797 book “Hiden Senbazuru Orikata” describes 49 ways to fold several cranes from one sheet with cuts, so that the cranes stay joined to each other.',
    ), src: ['ja-senbazuru'] },
    { text: bi(
      'Модели придумал Гидо Итиэн, настоятель храма Тёэн-дзи в городе Кувана, который подписывал стихи именем Рокоан, а текст книги составил Акисато Рито.',
      'The models were designed by Gidō Ichien, abbot of the Chōen-ji temple in Kuwana, who signed his poems Rokōan, and the text was compiled by Akisato Ritō.',
    ), src: ['ja-senbazuru', 'ja-kuwana', 'oh-senbazuru'] },
    { text: bi(
      'Имосеяма — самая простая из этих моделей: лист вдвое длиннее своей ширины надрезают до середины с длинной стороны, и получаются два журавля с одним общим крылом.',
      'Imoseyama is the simplest of these models: a sheet twice as long as it is wide is cut halfway in from a long side, and the result is two cranes that share one wing.',
    ), src: ['en-paper-crane'] },
  ],
  result: { text: bi(
    'Связанные журавли показали, что из одного листа можно сложить сложную композицию, если заранее рассчитать, где резать и где складывать. Город Кувана объявил 49 моделей книги своим нематериальным культурным достоянием.',
    'The linked cranes showed that a complex group can be folded from one sheet if one works out in advance where to cut and where to fold. The city of Kuwana declared the 49 models of the book its intangible cultural property.',
  ), src: ['ja-kuwana'] },
  image: {
    file: `${M}senbazuru-1797-imoseyama.jpg`,
    alt: bi('Страница книги 1797 года с двумя соединёнными журавлями и схемой надреза на прямоугольном листе', 'A page of the 1797 book with two joined cranes and the cutting plan on a rectangular sheet'),
    caption: bi('Слева модель «Имосеяма»: два журавля и прямоугольник с линией надреза. Справа модель «Инадзума», цепочка журавлей', 'Left, the Imoseyama model: two cranes and a rectangle with the line of the cut. Right, the Inazuma model, a chain of cranes'),
    src: 'met-senbazuru',
  },
};

export const NOSHI: HistoryCard = {
  id: 'origami.history.noshi',
  title: bi('Носи', 'Noshi'),
  proper: true,
  kind: 'traditional',
  models: ['noshi', 'noshi-wrapper', 'tsutsumi'],
  year: 1400,
  when: bi('эпоха Муромати', 'the Muromachi period'),
  mapNode: 'orikata',
  lesson: 'origami.ritual-paper',
  facts: [
    { text: bi(
      'Носи называют сложенный знак, который прикрепляют к подарку. Первоначально это было вытянутое и высушенное мясо морского ушка, моллюска абалона, завёрнутое в бумагу.',
      'Noshi is a folded token attached to a gift. Originally it was stretched and dried abalone, wrapped in paper.',
    ), src: ['ja-noshi'] },
    { text: bi(
      'Правила такого церемониального складывания, ориката, разрабатывали в эпоху Муромати дома Огасавара и Исэ, которые ведали этикетом.',
      'The rules of this ceremonial folding, orikata, were developed in the Muromachi period by the Ogasawara and Ise houses, which were in charge of etiquette.',
    ), src: ['en-history', 'ja-orikata'] },
    { text: bi(
      'В XVIII веке Исэ Садатакэ (1718–1784) записал правила обёрток в книге «Хокэцу дзусэцу».',
      'In the 18th century Ise Sadatake (1718–1784) set down the rules of wrapping in his book “Hōketsu zusetsu”.',
    ), src: ['ja-ise-sadatake'] },
  ],
  result: { text: bi(
    'Сегодня носи складывают из красно-белой бумаги, а в середину вкладывают жёлтую бумажную полоску, которая заменяет морское ушко. Обычай складывать обёртку пережил то, ради чего он появился.',
    'Today noshi are folded from red and white paper, with a yellow paper strip in the middle that stands in for the abalone. The custom of folding the wrapper has outlived the thing it was made for.',
  ), src: ['ja-noshi'] },
};

export const BUTTERFLIES: HistoryCard = {
  id: 'origami.history.butterflies',
  title: bi('Бабочки о-тё и мэ-тё', 'The butterflies o-chō and me-chō'),
  kind: 'traditional',
  models: ['ocho-mecho', 'wedding-butterflies', 'male-female-butterflies'],
  year: 1680,
  when: bi('не позже 1680 года', 'by 1680'),
  mapNode: 'orikata',
  lesson: 'origami.ritual-paper',
  facts: [
    { text: bi(
      'Две бумажные бабочки, мужская о-тё и женская мэ-тё, изображают жениха и невесту на синтоистской свадьбе.',
      'Two paper butterflies, the male o-chō and the female me-chō, stand for the groom and the bride at a Shinto wedding.',
    ), src: ['en-origami', 'ja-origami'] },
    { text: bi(
      'О бумажных бабочках говорится в стихотворении Ихары Сайкаку 1680 года, и это одно из самых ранних упоминаний сложенной бумаги в Японии.',
      'Paper butterflies are mentioned in a poem by Ihara Saikaku from 1680, one of the earliest mentions of folded paper in Japan.',
    ), src: ['en-origami'] },
  ],
  result: { text: bi(
    'Бабочек складывают на свадьбы и праздники до сих пор, и они остаются примером того, как ориката служила обряду, а не игре.',
    'The butterflies are still folded for weddings and celebrations, and they remain an example of orikata serving a ceremony rather than play.',
  ), src: ['en-origami'] },
};

export const BLOWUP_FROG: HistoryCard = {
  id: 'origami.history.blowup-frog',
  title: bi('Надувная лягушка', 'Blow-up frog'),
  kind: 'traditional',
  models: ['blow-up-frog', 'inflatable-frog', 'frog-inflatable'],
  year: 1845,
  when: bi('около 1845 года', 'around 1845'),
  mapNode: 'kan-no-mado',
  lesson: 'origami.senbazuru-1797',
  facts: [
    { text: bi(
      'К 1845 году Адати Кацуюки собрал схемы 48 разных моделей в рукописи «Кан-но мадо», которая входила в большую энциклопедию «Каярагуса».',
      'By 1845 Adachi Katsuyuki had collected the diagrams of 48 different models in the manuscript “Kan no mado”, part of a much larger encyclopaedia, the “Kayaragusa”.',
    ), src: ['oh-japan'] },
    { text: bi(
      'Среди этих моделей есть лягушка, которую надувают, как бомбочку.',
      'Among these models is a frog that is blown up like a waterbomb.',
    ), src: ['oh-japan'] },
  ],
  result: { text: bi(
    'Рукопись опубликовали только в 1961 году, и она показала, что к середине XIX века в Японии уже складывали множество фигурок для развлечения, а не только обёртки.',
    'The manuscript was not published until 1961, and it showed that by the middle of the 19th century many figures were folded in Japan for fun, not only wrappers.',
  ), src: ['oh-japan'] },
};

export const LILY: HistoryCard = {
  id: 'origami.history.lily',
  title: bi('Лилия и ирис', 'Lily and iris'),
  kind: 'traditional',
  models: ['lily', 'iris', 'traditional-lily'],
  year: 1845,
  when: bi('около 1845 года', 'around 1845'),
  mapNode: 'kan-no-mado',
  lesson: 'origami.senbazuru-1797',
  facts: [
    { text: bi(
      'Самые ранние известные схемы лилии находятся в рукописи «Кан-но мадо», которую обычно датируют 1845 годом.',
      'The earliest known diagrams of the lily are in the manuscript “Kan no mado”, usually dated to 1845.',
    ), src: ['oh-lily'] },
  ],
  result: { text: bi(
    'Поэтому лилия — одна из немногих традиционных моделей, у которых есть не легенда, а дата и рукопись, в которой она записана.',
    'So the lily is one of the few traditional models that have not a legend but a date and a manuscript in which it is recorded.',
  ), src: ['oh-lily'] },
};

export const KABUTO: HistoryCard = {
  id: 'origami.history.kabuto',
  title: bi('Самурайский шлем кабуто', 'Kabuto, the samurai helmet'),
  kind: 'traditional',
  models: ['kabuto', 'samurai-helmet'],
  year: 1804,
  when: bi('1804–1829', '1804–1829'),
  mapNode: 'kan-no-mado',
  lesson: 'origami.ritual-paper',
  facts: [
    { text: bi(
      'На гравюре японского художника Кикугавы, датируемой 1804–1829 годами, дети складывают бумагу, и одна из фигур похожа на усложнённый кабуто.',
      'A print by the Japanese artist Kikugawa dated 1804–1829 shows children folding paper, and one of the figures looks like a more complex kabuto.',
    ), src: ['oh-kabuto'] },
    { text: bi(
      'Пятого мая в Японии отмечают День детей, который раньше назывался Танго-но сэкку, и в этот день в домах выставляют маленькие шлемы кабуто. Ещё в эпоху Эдо обычные семьи выставляли бумажные шлемы.',
      'On 5 May Japan celebrates Children’s Day, formerly called Tango no sekku, and homes display small kabuto helmets on that day. Already in the Edo period ordinary households displayed paper helmets.',
    ), src: ['en-childrens-day'] },
  ],
  result: { text: bi(
    'Кабуто складывают к Дню детей и сегодня, а исследователи насчитывают несколько вариантов бумажного шлема, появлявшихся с середины XIX века.',
    'The kabuto is still folded for Children’s Day, and researchers list several variants of the paper helmet that appeared from the middle of the 19th century on.',
  ), src: ['en-childrens-day', 'oh-hats'] },
};

export const WATERBOMB: HistoryCard = {
  id: 'origami.history.waterbomb',
  title: bi('Надувная бомбочка', 'Waterbomb'),
  kind: 'traditional',
  models: ['waterbomb', 'water-balloon', 'balloon'],
  year: 1863,
  when: bi('не позже 1863 года', 'by 1863'),
  mapNode: 'froebel',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Самое раннее достоверное описание бомбочки найдено в нидерландской книге Элизы ван Калкар «Маленькие работники с бумагой» (Амстердам, 1863), где модель называется «кубик».',
      'The earliest definite record of the waterbomb is in Elise van Calcar’s Dutch book “De Kleine Papierwerkers” (Amsterdam, 1863), where the model is called “the die”.',
    ), src: ['oh-waterbomb'] },
    { text: bi(
      'В Японии бомбочка впервые записана только в 1894 году в журнале «Сёкокумин» под названием «тэмари», то есть мячик.',
      'In Japan the waterbomb is first recorded only in 1894, in the magazine “Shōkokumin”, under the name “temari”, a ball.',
    ), src: ['oh-waterbomb'] },
  ],
  result: { text: bi(
    'Японский исследователь Коширо Хатори считает, что бомбочка пришла в Японию из Европы вместе с детскими садами. Если он прав, то модель, которую считают японской, на самом деле европейская.',
    'The Japanese researcher Koshiro Hatori thinks the waterbomb came to Japan from Europe together with the kindergarten. If he is right, a model thought of as Japanese is in fact European.',
  ), src: ['oh-waterbomb'] },
};

export const PAJARITA: HistoryCard = {
  id: 'origami.history.pajarita',
  title: bi('Пахарита', 'Pajarita'),
  proper: true,
  kind: 'traditional',
  models: ['pajarita', 'spanish-bird'],
  year: 1801,
  when: bi('не позже 1801 года', 'by 1801'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Пахаритой, то есть «птичкой», называют испанскую бумажную птицу. Достоверно она известна во Франции с 1801 года, а в Испании с 1847 года.',
      'The pajarita, “little bird”, is the Spanish paper bird. It is definitely recorded in France from 1801 and in Spain from 1847.',
    ), src: ['oh-birds'] },
    { text: bi(
      'Писатель Мигель де Унамуно складывал пахариты и в 1902 году приложил к роману «Любовь и педагогика» шуточные «Заметки к трактату о кокотологии». Слово он образовал от французского cocotte, бумажной птички.',
      'The writer Miguel de Unamuno folded pajaritas, and in 1902 he added to his novel “Amor y pedagogía” the mock “Notes towards a treatise on cocotology”. He made the word from the French cocotte, a paper bird.',
    ), src: ['es-amor', 'es-papiroflexia'] },
  ],
  result: { text: bi(
    'Благодаря Унамуно складывание в Испании получило литературную славу, а слово «кокотология» до сих пор шутливо обозначает искусство складывать пахариты.',
    'Thanks to Unamuno, folding gained literary fame in Spain, and the word “cocotology” still jokingly names the art of folding pajaritas.',
  ), src: ['es-papiroflexia'] },
};

export const BOAT: HistoryCard = {
  id: 'origami.history.boat',
  title: bi('Бумажный кораблик', 'Paper boat'),
  kind: 'traditional',
  models: ['boat', 'paper-boat'],
  year: 1498,
  when: bi('возможно, 1498 год', 'possibly 1498'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'В парижском издании астрономического трактата Сакробоско «О сфере мира» 1498 года нарисованы две лодочки в море, очень похожие на бумажные, хотя полной уверенности в этом нет.',
      'The 1498 Paris edition of Sacrobosco’s astronomical treatise “Tractatus de Sphaera Mundi” shows two little boats on the sea that look very much like paper boats, although one cannot be completely certain.',
    ), src: ['oh-sphaera', 'en-history'] },
    { text: bi(
      'Слова «бумажный кораблик» встречаются в испанской книге проповедей 1605 года и в английской пьесе, которую в 1606 году сыграли студенты Кембриджа.',
      'The words “paper boat” appear in a Spanish book of sermons of 1605 and in an English play performed by Cambridge students in 1606.',
    ), src: ['oh-boats'] },
  ],
  result: { text: bi(
    'Если картинка 1498 года изображает бумажные лодки, то это самое раннее свидетельство складывания бумаги в Европе.',
    'If the 1498 picture shows paper boats, it is the earliest evidence of paperfolding in Europe.',
  ), src: ['en-history'] },
};

export const HAT: HistoryCard = {
  id: 'origami.history.hat',
  title: bi('Бумажная шляпа', 'Paper hat'),
  kind: 'traditional',
  models: ['hat', 'paper-hat', 'newspaper-hat', 'boat-hat'],
  year: 1630,
  when: bi('не позже 1630 года', 'by 1630'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'В 1630 году французский художник Пьер Бребьет нарисовал торговца с подписью «Тонкие бумажные шляпы на продажу». Этот рисунок хранится в собраниях музеев Парижа.',
      'In 1630 the French artist Pierre Brebiette drew a vendor with the caption “Fine paper hats for sale”. The drawing is in the collection of the Paris museums.',
    ), src: ['oh-hats'] },
    { text: bi(
      'Историки складывания ведут историю газетной шляпы с 1832 года и насчитывают десятки других бумажных шляп: колпак, кабуто, шапку почтальона, пилотку.',
      'Folding historians trace the newspaper hat from 1832 and list dozens of other paper hats: the mitre, the kabuto, the postman’s hat, the air force cap.',
    ), src: ['oh-hats'] },
  ],
  result: { text: bi(
    'Бумажная шляпа выросла в целое семейство моделей: новые виды шляп историки находят почти в каждом десятилетии с XVIII по XX век.',
    'The paper hat grew into a whole family of models: historians find new kinds of hats in almost every decade from the 18th to the 20th century.',
  ), src: ['oh-hats'] },
};

export const FLAPPING_BIRD: HistoryCard = {
  id: 'origami.history.flapping-bird',
  title: bi('Машущая птица', 'Flapping bird'),
  kind: 'traditional',
  models: ['flapping-bird'],
  year: 1883,
  when: bi('не позже 1883 года', 'by 1883'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Самый ранний известный рисунок машущей птицы сделал каталонский художник Апелес Местрес 2 августа 1883 года, хотя о движении крыльев там ничего не сказано.',
      'The earliest known picture of the flapping bird was drawn by the Catalan artist Apeles Mestres on 2 August 1883, although it says nothing about the flapping.',
    ), src: ['oh-flapping'] },
    { text: bi(
      'Первые схемы напечатал французский журнал La Nature 25 апреля 1885 года, приписав птицу японским фокусникам, а в июле того же года её повторил Scientific American.',
      'The first diagrams were printed by the French magazine La Nature on 25 April 1885, which credited the bird to Japanese conjurers, and in July of the same year Scientific American repeated it.',
    ), src: ['oh-flapping'] },
  ],
  result: { text: bi(
    'Свидетельств того, что птицу знали в Японии раньше, нет, поэтому исследователи считают вероятным, что её придумали в Европе. Птицу до сих пор называют традиционной японской, и её история показывает, как легенда заменяет источник.',
    'There is no evidence that the bird was known in Japan earlier, so researchers think it likely that it was invented in Europe. The bird is still called traditional Japanese, and its history shows how a legend replaces a source.',
  ), src: ['oh-flapping', 'en-origami'] },
};

export const FORTUNE_TELLER: HistoryCard = {
  id: 'origami.history.fortune-teller',
  title: bi('Гадалка', 'Fortune teller'),
  kind: 'traditional',
  models: ['fortune-teller', 'cootie-catcher', 'salt-cellar'],
  year: 1876,
  when: bi('не позже 1876 года', 'by 1876'),
  mapNode: 'froebel',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Первое бесспорное изображение гадалки найдено в немецкой детской книге 1876 года, а ещё раньше в XIX веке упоминается бумажная солонка того же устройства.',
      'The first unambiguous picture of the fortune teller is in a German children’s book of 1876, and a paper salt cellar of the same construction is mentioned earlier in the 19th century.',
    ), src: ['en-fortune'] },
    { text: bi(
      'Гадать с её помощью в Англии стали не позже 1950-х годов, а американское название cootie catcher известно с 1960-х годов.',
      'Its use for fortune telling in England is recorded from the 1950s, and the American name “cootie catcher” dates from at least the 1960s.',
    ), src: ['en-fortune'] },
  ],
  result: { text: bi(
    'Одна и та же складка служила солонкой, игрушкой и гадалкой, и каждое новое назначение давало модели новое имя.',
    'One and the same fold served as a salt cellar, a toy and a fortune teller, and each new use gave the model a new name.',
  ), src: ['en-fortune'] },
};

export const JUMPING_FROG: HistoryCard = {
  id: 'origami.history.jumping-frog',
  title: bi('Прыгающая лягушка', 'Jumping frog'),
  kind: 'traditional',
  models: ['jumping-frog'],
  year: 1963,
  when: bi('1963', '1963'),
  mapNode: 'societies',
  lesson: 'origami.notation-history',
  facts: [
    { text: bi(
      'Прыгающая лягушка, которую складывают из прямоугольника, впервые появилась в книге Шари Льюис и Лиллиан Оппенгеймер «Бумажные игрушки» (Нью-Йорк, 1963).',
      'The jumping frog folded from a rectangle first appeared in Shari Lewis and Lillian Oppenheimer’s book “Folding Paper Toys” (New York, 1963).',
    ), src: ['oh-frog'] },
    { text: bi(
      'Возможно, авторы книги и придумали её, но подтверждения этому нет.',
      'The authors may have designed it themselves, but there is no confirmation of that.',
    ), src: ['oh-frog'] },
  ],
  result: { text: bi(
    'Модели шестьдесят с лишним лет, а её уже считают традиционной: так быстро модель без известного автора становится общей.',
    'The model is a little over sixty years old and is already thought of as traditional: this is how fast a model without a known author becomes common property.',
  ), src: ['oh-frog'] },
};

export const MASU: HistoryCard = {
  id: 'origami.history.masu',
  title: bi('Коробка масу', 'Masu box'),
  kind: 'traditional',
  models: ['masu', 'masu-box', 'masu-lid'],
  year: 1874,
  when: bi('не позже 1874 года', 'by 1874'),
  mapNode: 'froebel',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Масу — квадратная деревянная коробка, которой в феодальной Японии отмеряли рис.',
      'A masu is a square wooden box that was used to measure rice in feudal Japan.',
    ), src: ['en-masu'] },
    { text: bi(
      'Сложенная из бумаги коробка такого устройства впервые описана в немецком источнике 1874 года, а в рукописи «Кан-но мадо» около 1845 года есть коробка без названия.',
      'A paper box of this construction is first described in a German source of 1874, while the “Kan no mado” manuscript of about 1845 has an unnamed box.',
    ), src: ['oh-boxes'] },
  ],
  result: { text: bi(
    'Так японское имя закрепилось за бумажной коробкой, которая в записях впервые появляется в Германии.',
    'So a Japanese name stuck to a paper box that first appears in records in Germany.',
  ), src: ['en-masu', 'oh-boxes'] },
};

export const FROEBEL_STAR: HistoryCard = {
  id: 'origami.history.froebel-star',
  title: bi('Звезда Фрёбеля', 'Fröbel star'),
  proper: true,
  kind: 'traditional',
  models: ['froebel-star', 'frobel-star', 'advent-star'],
  year: 1800,
  when: bi('XIX век, возможно раньше', 'the 19th century, possibly earlier'),
  mapNode: 'froebel',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Звезду сплетают из четырёх одинаковых бумажных полосок, и описания того, как её складывать, известны по крайней мере с XIX века.',
      'The star is woven from four identical paper strips, and descriptions of how to fold it date back at least to the 19th century.',
    ), src: ['en-froebel-star'] },
    { text: bi(
      'Звезда названа в честь Фридриха Фрёбеля, но он, скорее всего, её не придумывал. Немецкая Википедия считает, что звезду складывали в Скандинавии ещё до 1800 года, а имя Фрёбеля она получила позже: в 1966 году её ещё называли плетёной звездой, без имени Фрёбеля.',
      'The star is named after Friedrich Fröbel, but he most likely did not invent it. The German Wikipedia thinks it was folded in Scandinavia before 1800 and got Fröbel’s name later: in 1966 it was still called simply a woven star.',
    ), src: ['en-froebel-star', 'de-froebelstern'] },
  ],
  result: { text: bi(
    'Звезда Фрёбеля стала распространённым в Германии рождественским украшением, а её имя напоминает, как прочно Фрёбель связал складывание с детским садом.',
    'The Fröbel star became a Christmas decoration common in Germany, and its name recalls how firmly Fröbel tied folding to the kindergarten.',
  ), src: ['en-froebel-star', 'oh-froebel'] },
};

export const PLANE: HistoryCard = {
  id: 'origami.history.plane',
  title: bi('Бумажный самолётик', 'Paper plane'),
  kind: 'traditional',
  models: ['plane', 'paper-plane', 'dart', 'glider', 'paper-airplane'],
  year: 1864,
  when: bi('середина XIX века', 'the mid-19th century'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'Бумажные самолётики известны по крайней мере с середины XIX века: один описан в американской детской книге 1864 года.',
      'Paper planes are known from at least the middle of the 19th century: one is described in an American children’s book of 1864.',
    ), src: ['en-plane'] },
    { text: bi(
      'Рекорд дальности поставлен в 2012 году: самолёт, сконструированный Джоном Коллинзом, пролетел после броска Джо Аюба 69,14 м.',
      'The distance record was set in 2012: a plane designed by John Collins and thrown by Joe Ayoob flew 69.14 m.',
    ), src: ['en-plane'] },
  ],
  result: { text: bi(
    'Самолётики стали отдельным увлечением со своими рекордами. Кен Блэкберн держал рекорд по времени полёта с 1983 по 1996 год, а в 1998 году вернул его, продержав самолётик в воздухе 27,6 секунды.',
    'Paper planes became a pursuit of their own, with records. Ken Blackburn held the time-aloft record from 1983 to 1996 and regained it in 1998, keeping a plane in the air for 27.6 seconds.',
  ), src: ['en-plane'] },
};

export const SONOBE: HistoryCard = {
  id: 'origami.history.sonobe',
  title: bi('Модуль Сонобе', 'Sonobe unit'),
  proper: true,
  kind: 'traditional',
  models: ['sonobe', 'sonobe-unit', 'sonobe-cube', 'sonobe-octahedron', 'sonobe-icosahedron'],
  year: 1968,
  when: bi('не позже 1968 года', 'by 1968'),
  mapNode: 'societies',
  lesson: 'origami.masters',
  facts: [
    { text: bi(
      'Кто первым придумал модуль Сонобе, историки не знают. Впервые он появился в 1968 году во втором номере журнала группы «Сосаку оригами 67»: куб из таких модулей приписан Мицунобу Сонобе, но журнал не говорит, сам ли он придумал модуль.',
      'Who invented the Sonobe unit is unknown. It first appeared in 1968, in the second issue of the magazine of the Sōsaku Origami Group ’67: a cube made of such units is credited to Mitsunobu Sonobe, but the magazine does not say whether he invented the unit.',
    ), src: ['en-sonobe'] },
  ],
  result: { text: bi(
    'Модуль распространяется свободно и стал основой модульного оригами: из одинаковых модулей собирают куб, октаэдр, икосаэдр и звёздчатые тела.',
    'The unit spreads freely and became the basis of modular origami: identical units assemble into a cube, an octahedron, an icosahedron and stellated solids.',
  ), src: ['en-sonobe'] },
};

export const TRADITIONAL_CARDS: HistoryCard[] = [
  NOSHI, BUTTERFLIES, CRANE, IMOSEYAMA, BLOWUP_FROG, LILY, KABUTO,
  BOAT, HAT, PAJARITA, FLAPPING_BIRD, FORTUNE_TELLER, WATERBOMB, MASU, FROEBEL_STAR, PLANE,
  SONOBE, JUMPING_FROG,
];
