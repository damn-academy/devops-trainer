// origami.senbazuru-1797 — «Тысяча журавлей: книга 1797 года» (module 18,
// lesson 2). Facsimiles from the Metropolitan Museum's open-access copy
// (object 78714, public domain).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, lessonLink, mcq, model } from './shared';

const T = new LessonText();
const M = 'media/origami/history/';

export const SENBAZURU_QUIZ: QuizItem[] = [
  mcq('origami.q.m18-crane-age',
    bi('Самая старая сохранившаяся книга о складывании для развлечения вышла в 1797 году, а бумажные журавли нарисованы уже в книге 1747 года. Что из этого можно заключить о возрасте журавля?', 'The oldest surviving book on folding for pleasure came out in 1797, while paper cranes are already drawn in a book of 1747. What can be concluded about the age of the crane?'),
    bi('Журавль старше 1747 года или ровесник этой книги, а точная дата его появления неизвестна', 'The crane is at least as old as 1747, and the exact date of its appearance is unknown'),
    [
      [bi('Журавля придумали в 1797 году, вместе с книгой', 'The crane was invented in 1797, together with the book'), bi('Рисунок 1747 года показывает, что журавля складывали уже за полвека до книги.', 'The drawing of 1747 shows that the crane was folded half a century before the book.')],
      [bi('Журавля придумали в 1747 году, когда его нарисовали', 'The crane was invented in 1747, when it was drawn'), bi('Рисунок показывает, что журавль уже был известен художнику, но не доказывает, что его придумали в тот же год: модель могла существовать и раньше.', 'The drawing shows that the artist already knew the crane, but it does not prove the crane was invented that year: the model may have existed earlier.')],
    ],
    bi('Ранняя запись ограничивает возраст модели снизу: модель не моложе записи. Сколько ей лет на самом деле, запись не говорит, и новая находка может сдвинуть дату ещё дальше в прошлое.', 'An early record limits a model’s age from below: the model is not younger than the record. How old it really is the record does not say, and a new find can move the date further into the past.'),
    ['origami.senbazuru']),
  mcq('origami.q.m18-imoseyama',
    bi('Из какого листа складывают «Имосеяму», два журавля с общим крылом?', 'From what sheet is Imoseyama, two cranes sharing a wing, folded?'),
    bi('Из прямоугольника вдвое длиннее ширины, надрезанного до середины', 'From a rectangle twice as long as it is wide, cut halfway'),
    [
      [bi('Из двух квадратов, склеенных краями', 'From two squares glued at the edges'), bi('Модели книги складывают из одного листа, клей им не нужен.', 'The models of the book are folded from one sheet; they need no glue.')],
      [bi('Из квадрата без надрезов', 'From a square without cuts'), bi('Без надреза два журавля из одного листа не получатся: надрез разделяет лист на две части, которые остаются связаны общим крылом.', 'Without a cut one sheet does not give two cranes: the cut divides the sheet into two parts that stay joined by a shared wing.')],
    ],
    bi('Лист вдвое длиннее ширины надрезают до середины с длинной стороны, и каждая половина становится журавлём.', 'A sheet twice as long as it is wide is cut halfway in from a long side, and each half becomes a crane.'),
    ['origami.senbazuru']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Перед вами книга, которой больше двухсот лет. Её можно пролистать целиком прямо сейчас, потому что музей, где она хранится, открыл все её страницы для свободного использования.', 'Here is a book more than two hundred years old. You can leaf through all of it right now, because the museum that keeps it has opened every page for free use.'),
    T.f('В этой книге 49 способов сложить из одного листа с надрезами несколько журавлей, которые остаются соединены друг с другом.', 'The book gives 49 ways to fold, from one sheet with cuts, several cranes that stay joined to each other.', 'ja-senbazuru'),
    T.p('В конце урока вы сложите самую простую из этих моделей, двух журавлей с общим крылом, по нашей схеме.', 'At the end of the lesson you will fold the simplest of these models, two cranes sharing a wing, from our diagram.'),
  ),
  T.image('cover', `${M}senbazuru-1797-cover.jpg`,
    bi('Обложка книги «Хидэн сэмбадзуру ориката» с наклейкой-заголовком', 'The cover of “Hiden Senbazuru Orikata” with its title label'),
    bi('Обложка «Хидэн сэмбадзуру ориката», 1797. Экземпляр Метрополитен-музея', 'The cover of “Hiden Senbazuru Orikata”, 1797. The Metropolitan Museum of Art copy'),
    'met-senbazuru'),
  T.text('book', bi('Что это за книга', 'What the book is'), 'explain',
    T.f('Книга «Хидэн сэмбадзуру ориката» вышла в Киото в 1797 году у издателя Ёсинои Тамэхати.', '“Hiden Senbazuru Orikata” came out in Kyoto in 1797 from the publisher Yoshinoya Tamehachi.', 'ja-senbazuru'),
    T.f('Текст составил Акисато Рито, известный путеводителями по знаменитым местам, а модели придумал Гидо Итиэн (1762–1834), одиннадцатый настоятель храма Тёэн-дзи в городе Кувана, подписывавший свои стихи именем Рокоан.', 'The text was compiled by Akisato Ritō, known for his guides to famous places, and the models were designed by Gidō Ichien (1762–1834), the eleventh abbot of the Chōen-ji temple in Kuwana, who signed his poems Rokōan.', 'ja-senbazuru', 'ja-kuwana', 'oh-senbazuru'),
    null,
    T.f('Японская Википедия называет её самой старой из сохранившихся в мире книг о складывании для развлечения.', 'The Japanese Wikipedia calls it the oldest surviving book in the world about folding for fun.', 'ja-senbazuru'),
    T.f('Бумажные журавли при этом нарисованы уже в японской книге «Ранма дзусики» 1747 года, так что сам журавль старше книги 1797 года.', 'Paper cranes, however, already appear in the Japanese book “Ranma zushiki” of 1747, so the crane itself is older than the 1797 book.', 'en-history'),
    T.p('Разница между двумя книгами в назначении: «Ранма дзусики» показывает журавля среди других рисунков, а книга 1797 года целиком посвящена тому, как складывать.', 'The difference between the two books is their purpose: “Ranma zushiki” shows the crane among other designs, while the 1797 book is entirely about how to fold.'),
  ),
  T.image('folding', `${M}senbazuru-1797-folding.jpg`,
    bi('Гравюра из книги: женщины и ребёнок в комнате складывают бумагу', 'A print from the book: women and a child in a room folding paper'),
    bi('Разворот книги 1797 года: женщины и ребёнок складывают бумагу у себя дома', 'A spread of the 1797 book: women and a child folding paper at home'),
    'met-senbazuru'),
  T.text('senbazuru', bi('Сэмбадзуру: тысяча журавлей', 'Senbazuru: a thousand cranes'), 'explain',
    T.p('Название книги начинается со слова [[origami.senbazuru|сэмбадзуру]], то есть «тысяча журавлей».', 'The title of the book begins with the word [[origami.senbazuru|senbazuru]], “a thousand cranes”.'),
    T.f('Сегодня этим словом называют связку из тысячи сложенных журавлей. В Японии говорят, что тот, кто сложит тысячу журавлей, получит исполнение одного желания, и такую связку стали понимать как пожелание выздоровления или мира.', 'Today the word names a string of a thousand folded cranes. In Japan it is said that whoever folds a thousand cranes is granted one wish, and such a string came to mean a wish for recovery or for peace.', 'en-paper-crane'),
    T.f('В книге 1797 года слово значит другое: это журавли, которые остаются связаны друг с другом, потому что сложены из одного листа.', 'In the 1797 book the word means something else: cranes that stay joined to each other because they are folded from one sheet.', 'ja-senbazuru'),
  ),
  T.card('origami.history.crane'),
  T.card('origami.history.imoseyama'),
  T.image('hyakkaku', `${M}senbazuru-1797-hyakkaku.jpg`,
    bi('Разворот книги: слева текст и квадрат, разделённый сеткой надрезов, справа множество сцепленных журавлей', 'A spread of the book: text and a square divided by a grid of cuts on the left, a crowd of joined cranes on the right'),
    bi('Одна из самых сложных моделей книги: слева лист, расчерченный сеткой надрезов, справа то, что из него получается, — множество сцепленных журавлей', 'One of the most complex models of the book: on the left the sheet ruled with a grid of cuts, on the right what it becomes, a crowd of joined cranes'),
    'met-senbazuru'),
  T.text('kan-no-mado', bi('Полвека спустя: рукопись «Кан-но мадо»', 'Half a century later: the Kan no mado manuscript'), 'explain',
    T.f('В том же 1797 году появилась и другая рукопись, «Ориката тэхон Тюсингура»: на двух страницах она показывает, как сложить и расставить героев знаменитой японской истории «Тюсингура».', 'In the same year, 1797, another manuscript appeared, “Orikata Tehon Chūshingura”: on two pages it shows how to fold and display the characters of the famous Japanese story called the Chūshingura.', 'oh-chushingura'),
    T.f('К 1845 году Адати Кацуюки собрал схемы 48 разных моделей в рукописи «Кан-но мадо», части большой энциклопедии «Каярагуса», а опубликовали эту рукопись только в 1961 году.', 'By 1845 Adachi Katsuyuki had collected the diagrams of 48 different models in the manuscript “Kan no mado”, part of the much larger encyclopaedia “Kayaragusa”. It was not published until 1961.', 'oh-japan'),
    T.p('Две рукописи показывают, что к середине XIX века в Японии складывали уже не одних журавлей, а десятки разных фигур.', 'The two manuscripts show that by the middle of the 19th century Japan was folding not only cranes but dozens of different figures.'),
  ),
  T.card('origami.history.blowup-frog'),
  T.card('origami.history.lily'),
  T.text('practice', bi('Сложите связанных журавлей', 'Fold the connected cranes'), 'practice',
    T.p(`Возьмите лист вдвое длиннее своей ширины, например половину квадрата со стороной 15 см, и откройте [модель «Имосеяма»](${model('imoseyama')}) в каталоге. Сначала надрежьте лист до середины, как показывает первый шаг, а потом сложите из каждой половины журавля, не отрывая их друг от друга. Труднее всего сохранить общее крыло, потому что журавли разойдутся, если надрез окажется длиннее середины. Если вы ещё не складывали журавля, сначала пройдите [урок о базовой форме «птица»](${lessonLink('origami.bird-base')}).\n\nЕсли пара получилась, попробуйте [модель «Эхирои»](${model('ehiroi')}) из той же книги. В ней лист в полтора раза выше своей ширины, а маленький журавль соединён с большим только узкой перемычкой у края листа. Поэтому большой журавль лежит рядом с маленьким и держит его клювом за хвост.\n\nЕщё две модели той же книги есть в каталоге. В [«Ханамигуруме»](${model('hanamiguruma')}), «повозке для любования цветами», большой журавль несёт на концах крыльев двух журавлят: лист — прямоугольник 5 × 3, от которого отрезаны два угла 1 × 2, и маленькие квадраты держатся за большой только уголком, который станет клювом журавлёнка. В [«Инадзуме»](${model('inazuma')}), то есть «молнии», три журавля складываются из полоски втрое длиннее своей ширины. Два надреза в ней не доходят до краёв, поэтому каждая пара соседей держится за два угла, и журавли ложатся друг на друга.`, `Take a sheet twice as long as it is wide, for example half of a 15 cm square, and open [the Imoseyama model](${model('imoseyama')}) in the catalogue. First cut the sheet halfway, as the first step shows, then fold a crane from each half without separating them. The hardest part is keeping the shared wing, because the cranes come apart if the cut goes past the middle. If you have not folded a crane yet, first take [the lesson on the bird base](${lessonLink('origami.bird-base')}).\n\nIf the pair works out, try [the Ehiroi model](${model('ehiroi')}) from the same book. In it the sheet is one and a half times as tall as it is wide, and the small crane is joined to the big one only by a narrow bridge at the edge of the sheet. Because of that the big crane lies beside the small one and holds it by the tail in its beak.\n\nTwo more models of the same book are in the catalogue. In [Hanamiguruma](${model('hanamiguruma')}), “the flower-viewing carriage”, a big crane carries two young cranes at the tips of its wings: the sheet is a 5 × 3 rectangle with two 1 × 2 corners cut away, and the small squares hold on to the big one only by a corner, which becomes the young crane’s beak. In [Inazuma](${model('inazuma')}), “lightning”, three cranes are folded from a strip three times as long as it is wide. Its two cuts stop short of the edges, so each pair of neighbours holds on at two corners, and the cranes lie on top of each other.`),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: SENBAZURU_QUIZ.map((q) => q.id) },
];

T.use('met-open-access', 'commons-senbazuru');

export const senbazuru1797: Lesson = {
  id: 'origami.senbazuru-1797',
  block: 'origami',
  title: bi('Тысяча журавлей: книга 1797 года', 'A thousand cranes: the book of 1797'),
  summary: bi('Самая старая известная книга о складывании для удовольствия, её связанные журавли и рукописи, которые появились после неё.', 'The oldest known book about folding for pleasure, its linked cranes and the manuscripts that came after it.'),
  introduces: ['origami.senbazuru'],
  uses: ['origami.orikata', 'origami.bird-base'],
  tier: 'core',
  minutes: 30,
  sections,
  sources: T.sources(),
};
