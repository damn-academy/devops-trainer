// origami.notation-history — «Как схема стала языком: система Ёсидзавы —
// Рэндлетта» (module 18, lesson 5). The notation crosses to the West through
// Randlett and Harbin, and societies give folders magazines and meetings.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, mcq } from './shared';

const T = new LessonText();

export const NOTATION_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m18-notation-order',
    kind: 'order',
    prompt: bi('Расставьте события по порядку, от самого раннего к самому позднему.', 'Put the events in order, from the earliest to the latest.'),
    steps: [
      { id: 'book', text: bi('Ёсидзава вводит систему значков в книге «Новое искусство оригами»', 'Yoshizawa introduces his system of symbols in “New Origami Art”'), why: bi('Первая книга Ёсидзавы вышла в 1954 году.', 'The book came out in 1954.') },
      { id: 'amsterdam', text: bi('Первая зарубежная выставка Ёсидзавы в Амстердаме', 'Yoshizawa’s first exhibition abroad, in Amsterdam'), why: bi('Выставку устроил Гершон Легман в октябре 1955 года.', 'Gershon Legman organised it in October 1955.') },
      { id: 'randlett', text: bi('Рэндлетт описывает систему в «Искусстве оригами»', 'Randlett describes the system in “The Art of Origami”'), why: bi('Книга Рэндлетта «Искусство оригами» вышла в 1961 году.', 'The book came out in 1961.') },
      { id: 'bos', text: bi('В Лондоне основано Британское общество оригами', 'The British Origami Society is founded in London'), why: bi('Учредительное собрание прошло 28 октября 1967 года.', 'The inaugural meeting was held on 28 October 1967.') },
    ],
    explain: bi('Система Ёсидзавы появилась раньше, чем её узнал Запад: сначала книга 1954 года, потом выставка, потом английское описание и только после него общества, которые сделали систему общим стандартом.', 'Yoshizawa’s system existed before the West knew it: first the 1954 book, then the exhibition, then the English description, and only after that the societies that made the system a common standard.'),
    concepts: ['origami.yoshizawa-randlett'],
  },
  mcq('origami.q.m18-notation-added',
    bi('Что добавили к системе Ёсидзавы Сэмюэл Рэндлетт и Роберт Харбин?', 'What did Samuel Randlett and Robert Harbin add to Yoshizawa’s system?'),
    bi('Несколько значков, например «повернуть» и «увеличить»', 'A few symbols, such as “rotate” and “zoom in”'),
    [
      [bi('Пунктирную линию для складки долиной', 'The dashed line for a valley fold'), bi('Пунктир для долины и линия из точек и чёрточек для горы есть уже в системе Ёсидзавы.', 'The dashed line for a valley and the dot-and-dash line for a mountain were already in Yoshizawa’s system.')],
      [bi('Подписи к каждому шагу на английском языке для западных читателей', 'English captions to every step for Western readers'), bi('Смысл системы как раз в том, что значки понятны без подписей на каком-либо языке.', 'The point of the system is that the symbols are understood without captions in any language.')],
    ],
    bi('Википедия пишет, что Рэндлетт и Харбин добавили несколько значков, таких как «повернуть» и «увеличить», и приняли систему как стандарт.', 'Wikipedia says that Randlett and Harbin added a few symbols such as “rotate” and “zoom in” and adopted the system as the standard.'),
    ['origami.yoshizawa-randlett']),
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Вы открываете схему, напечатанную на языке, которого не знаете, и всё равно её понимаете: пунктир, линия из точек и чёрточек, изогнутые стрелки говорят сами за себя. Этот урок рассказывает, как значки одного японского мастера стали языком, на котором рисуют схемы во всём мире.', 'You open a diagram printed in a language you do not know and still understand it: the dashed line, the dot-and-dash line and the curved arrows speak for themselves. This lesson tells how the symbols of one Japanese master became the language diagrams are drawn in all over the world.'),
  ),
  T.text('system', bi('Что такое система Ёсидзавы — Рэндлетта', 'What the Yoshizawa–Randlett system is'), 'explain',
    T.p('[[origami.yoshizawa-randlett|Системой Ёсидзавы — Рэндлетта]] называют набор значков, которым рисуют схемы оригами. Вы пользуетесь им с первого модуля курса, где он был введён как [[origami.notation|нотация]].', 'The [[origami.yoshizawa-randlett|Yoshizawa–Randlett system]] is the set of symbols in which origami diagrams are drawn. You have used it since the first module of the course, where it was introduced as the [[origami.notation|notation]].'),
    T.f('Пунктирная линия показывает складку долиной, а линия из точек и чёрточек — складку горой. Стрелки показывают, как сгибается или двигается бумага, толстые линии обозначают края листа, а тонкие — уже сделанные складки.', 'A dashed line shows a valley fold, and a dot-and-dash line a mountain fold. Arrows show how the paper is bent or moved, thick lines mark the edges of the sheet, and thin lines the creases already made.', 'en-yr'),
    T.f('Ёсидзава ввёл эти значки в своей первой книге в 1954 году. По-английски систему впервые описал Сэмюэл Рэндлетт в книге «Искусство оригами» в 1961 году, а Рэндлетт и Роберт Харбин добавили несколько значков, таких как «повернуть» и «увеличить», и приняли систему как стандарт.', 'Yoshizawa introduced these symbols in his first book in 1954. In English the system was first described by Samuel Randlett in “The Art of Origami” in 1961, and Randlett and Robert Harbin added a few symbols such as “rotate” and “zoom in” and adopted the system as the standard.', 'en-yr', 'en-randlett'),
  ),
  T.text('harbin', bi('Фокусник, который собрал любителей складывания', 'The magician who gathered folders'), 'explain',
    T.f('Роберт Харбин (1908–1978) был фокусником и писал книги о складывании: в 1956 году вышла его «Бумажная магия», а в 1963 году вышли «Секреты оригами».', 'Robert Harbin (1908–1978) was a magician who wrote books on folding: “Paper Magic” came out in 1956, and “Secrets of Origami” in 1963.', 'en-harbin'),
    T.f('Позже он вёл передачи об оригами на британском телевидении, например «Have Fun with Origami» в 1975 году.', 'Later he presented origami programmes on British television, such as “Have Fun with Origami” in 1975.', 'en-harbin'),
    T.f('Британское общество оригами основали на учредительном собрании в лондонском отеле «Рассел» 28 октября 1967 года, и Харбин стал его первым президентом.', 'The British Origami Society was founded at its inaugural meeting at the Russell Hotel in London on 28 October 1967, and Harbin became its first President.', 'en-bos', 'en-harbin'),
  ),
  T.text('societies', bi('Общества и журналы', 'Societies and magazines'), 'explain',
    T.f('В Нью-Йорке Лиллиан Оппенгеймер (1898–1992) с 6 октября 1958 года вела регулярные занятия и называла свой кружок «Центром оригами».', 'In New York Lillian Oppenheimer (1898–1992) held regular lessons from 6 October 1958 and called her group “the Origami Center”.', 'en-oppenheimer'),
    T.f('Она же с середины 1950-х годов стала употреблять на Западе само слово «оригами».', 'She also began to use the word “origami” itself in the West from the mid-1950s.', 'bos-word'),
    T.f('В 1980 году Оппенгеймер и её коллеги основали общество друзей Центра оригами Америки, которое 1 июля 1994 года переименовали в OrigamiUSA.', 'In 1980 Oppenheimer and her colleagues established the Friends of the Origami Center of America, renamed OrigamiUSA on 1 July 1994.', 'en-oppenheimer'),
    null,
    T.f('В Японии 23 октября 1973 года основали Японскую ассоциацию оригами, а в апреле 1999 года — Японское академическое общество оригами, выросшее из кружка «Оригами тантэйдан», который собрался в 1990 году.', 'In Japan the Nippon Origami Association was founded on 23 October 1973, and in April 1999 the Japan Origami Academic Society, which grew out of the group “Origami Tanteidan” formed in 1990.', 'noa-about', 'ja-joas'),
    T.p('Общества выпускали журналы, собирали встречи и печатали схемы, и всем им нужен был общий язык. Таким языком стала система Ёсидзавы — Рэндлетта, поэтому схему, нарисованную в Токио, складывают в Лондоне.', 'The societies published magazines, held meetings and printed diagrams, and they all needed a common language. The Yoshizawa–Randlett system became that language, so a diagram drawn in Tokyo is folded in London.'),
  ),
  T.text('map-intro', bi('Карта влияний', 'The map of influence'), 'look',
    T.p('Карта ниже показывает историю складывания как цепочку событий, где каждое опирается на предыдущие. Сейчас она открыта на 1961 годе, когда Рэндлетт описал систему по-английски. Нажмите «Шаг вперёд» и посмотрите, к чему эта книга привела дальше.', 'The map below shows the history of folding as a chain of events, each resting on earlier ones. It now opens at 1961, when Randlett described the system in English. Press “Step forward” and see what the book led to next.'),
  ),
  {
    kind: 'explainer' as const,
    id: 'map',
    step: 'try' as const,
    explainer: 'origami.x.influence-map',
    params: { era: 8, trace: 'yoshizawa' },
    howto: bi('Двигайте ползунок «Эпоха, до которой показать карту» или перетаскивайте вертикальную линию «сейчас», чтобы открыть карту до нужного года. В списке «Подсветить цепочку влияний события» выберите событие, и карта выделит всё, на что оно опиралось и к чему привело. Щелчок по событию или по линии между событиями открывает карточку с объяснением и ссылками.', 'Move the “The epoch the map shows up to” slider or drag the vertical “now” line to open the map up to the year you need. In the “Highlight the chain of influence of an event” list pick an event, and the map marks everything it rested on and led to. A click on an event or on a line between events opens a card with an explanation and links.'),
  },
  T.card('origami.history.jumping-frog'),
  T.text('practice', bi('Прочитайте схему без слов', 'Read a diagram without words'), 'practice',
    T.p('Откройте в каталоге модель, которую ещё не складывали, закройте рукой подписи под шагами схемы и попробуйте сложить первые пять шагов, глядя только на значки. Если застрянете, откройте панель «Знаки» рядом со схемой: каждый значок в ней открывает карточку с объяснением. Потом прочитайте подписи и сверьте, правильно ли вы поняли значки.', 'Open a model you have not folded yet in the catalogue, cover the captions under the steps with your hand and try to fold the first five steps looking only at the symbols. If you get stuck, open the “Symbols” panel next to the diagram: every symbol in it opens a card with an explanation. Then read the captions and check whether you understood the symbols correctly.'),
  ),
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, items: NOTATION_QUIZ.map((q) => q.id) },
];

export const notationHistory: Lesson = {
  id: 'origami.notation-history',
  block: 'origami',
  title: bi('Как схема стала языком: система Ёсидзавы — Рэндлетта', 'How the diagram became a language: the Yoshizawa–Randlett system'),
  summary: bi('Как значки Ёсидзавы пришли на Запад, кто их дополнил и как общества оригами сделали их общим стандартом.', 'How Yoshizawa’s symbols reached the West, who extended them and how origami societies made them a common standard.'),
  introduces: ['origami.yoshizawa-randlett'],
  uses: ['origami.creative-origami', 'origami.notation', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 20,
  sections,
  sources: T.sources(),
};
