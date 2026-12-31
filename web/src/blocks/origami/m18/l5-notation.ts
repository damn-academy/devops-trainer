// origami.notation-history — «Как схема стала языком: система Ёсидзавы —
// Рэндлетта» (module 18, lesson 5). The notation crosses to the West through
// Randlett and Harbin, and societies give folders magazines and meetings.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { dia, no, pick, yes } from '../pick-kit';
import { LessonText } from './shared';

const T = new LessonText();

export const NOTATION_QUIZ: QuizItem[] = [
];

const sections = [
  T.text('hook', null, 'hook',
    T.p('Вы открываете схему, напечатанную на языке, которого не знаете, и всё равно её понимаете: пунктир, линия из точек и чёрточек, изогнутые стрелки говорят сами за себя. Этот урок рассказывает, как значки одного японского мастера стали языком, на котором рисуют схемы во всём мире.', 'You open a diagram printed in a language you do not know and still understand it: the dashed line, the dot-and-dash line and the curved arrows speak for themselves. This lesson tells how the symbols of one Japanese master became the language diagrams are drawn in all over the world.'),
  ),
  T.text('system', bi('Что такое система Ёсидзавы — Рэндлетта', 'What the Yoshizawa–Randlett system is'), 'explain',
    T.p('[[origami.yoshizawa-randlett|Системой Ёсидзавы — Рэндлетта]] называют набор значков, которым рисуют схемы оригами. Вы пользуетесь им с первого модуля курса, где он был введён как [[origami.notation|нотация]].', 'The [[origami.yoshizawa-randlett|Yoshizawa–Randlett system]] is the set of symbols in which origami diagrams are drawn. You have used it since the first module of the course, where it was introduced as the [[origami.notation|notation]].'),
    T.f('Пунктирная линия показывает сгиб долиной, а линия из точек и чёрточек показывает сгиб горой. Стрелки показывают, как сгибается или двигается бумага, толстые линии обозначают края листа, а тонкие — уже сделанные складки.', 'A dashed line shows a valley fold, and a dot-and-dash line a mountain fold. Arrows show how the paper is bent or moved, thick lines mark the edges of the sheet, and thin lines the creases already made.', 'en-yr'),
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
  pick('pick-kabuto', {
    prompt: bi('Подпись под этим шагом схемы японского шлема закрыта. Что просит сделать шаг?', 'The caption under this step of the Japanese helmet diagram is covered. What does the step ask you to do?'),
    figure: dia('origami.model.kabuto', 9),
    options: [
      yes({ text: bi('Сложить оставшийся нижний угол назад, горой', 'Fold the remaining bottom corner back, as a mountain') }, bi('Линия сгиба нарисована точками и чёрточками: так значки Ёсидзавы обозначают сгиб горой, при котором бумага уходит за модель.', 'The fold line is drawn with dots and dashes: that is how Yoshizawa’s symbols mark a mountain fold, in which the paper goes behind the model.')),
      no({ text: bi('Сложить нижний угол вперёд, долиной', 'Fold the bottom corner forward, as a valley') }, bi('Долину рисуют пунктиром из одних чёрточек, а здесь между чёрточками стоят точки.', 'A valley is drawn as a line of dashes only, while here there are dots between the dashes.')),
      no({ text: bi('Перевернуть модель', 'Turn the model over') }, bi('Переворот обозначают петлёй со стрелкой, и линии сгиба на таком шаге нет.', 'Turning over is marked by a looped arrow, and such a step has no fold line.')),
    ],
  }),
  pick('pick-crane', {
    prompt: bi('А этот шаг из начала журавля, тоже без подписи. Что нужно сделать?', 'And this step from the start of the crane, also without a caption. What do you have to do?'),
    figure: dia('origami.model.crane', 2),
    options: [
      yes({ text: bi('Перевернуть лист на другую сторону', 'Turn the sheet over') }, bi('Петля со стрелкой под листом — значок переворота, а новой линии сгиба на шаге нет.', 'The looped arrow under the sheet is the turn-over symbol, and the step has no new fold line.')),
      no({ text: bi('Повернуть лист на четверть оборота, не переворачивая', 'Rotate the sheet a quarter turn without turning it over') }, bi('Поворот рисуют круговой стрелкой рядом с моделью, а петля, которая уходит под лист, означает переворот.', 'A rotation is drawn as a circular arrow beside the model, while a loop that goes under the sheet means turning over.')),
      no({ text: bi('Сложить лист пополам по средней линии', 'Fold the sheet in half along the middle line') }, bi('Средние линии уже намечены на прошлом шаге, а у складки пополам была бы стрелка поверх листа с одного края на другой.', 'The middle lines were creased in the previous step, and a fold in half would have an arrow over the sheet from one edge to the other.')),
    ],
  }),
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
