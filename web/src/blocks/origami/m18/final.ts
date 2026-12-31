// The last lesson of module 18: the module quiz (4–6 items, at least two
// types, an application item), the full influence map, and the way to the
// module exam origami.exam.m18.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, examLink, mcq } from './shared';

const T = new LessonText();

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m18-final-order',
    kind: 'order',
    prompt: bi('Расставьте события истории складывания по порядку, от самого раннего к самому позднему.', 'Put the events of the history of folding in order, from the earliest to the latest.'),
    steps: [
      { id: 'ranma', text: bi('Бумажные журавли нарисованы в книге «Ранма дзусики»', 'Paper cranes are drawn in the book “Ranma zushiki”'), why: bi('Это 1747 год.', 'This is 1747.') },
      { id: 'senbazuru', text: bi('В Киото выходит «Хидэн сэмбадзуру ориката»', '“Hiden Senbazuru Orikata” comes out in Kyoto'), why: bi('Это 1797 год.', 'This is 1797.') },
      { id: 'kindergarten', text: bi('В Токио открывается детский сад по методу Фрёбеля', 'A kindergarten following Fröbel’s method opens in Tokyo'), why: bi('Это 1876 год.', 'This is 1876.') },
      { id: 'yoshizawa', text: bi('Ёсидзава вводит систему значков для схем', 'Yoshizawa introduces his system of diagram symbols'), why: bi('Это 1954 год.', 'This is 1954.') },
      { id: 'treemaker', text: bi('Ланг пишет первую версию TreeMaker', 'Lang writes the first version of TreeMaker'), why: bi('Это 1990 год.', 'This is 1990.') },
    ],
    explain: bi('Журавль старше книги 1797 года, детский сад вернул складывание в японские школы, значки Ёсидзавы дали складыванию общий язык, а программа Ланга превратила придумывание модели в расчёт.', 'The crane is older than the 1797 book, the kindergarten brought folding back into Japanese schools, Yoshizawa’s symbols gave folding a common language, and Lang’s program turned inventing a model into calculation.'),
    concepts: ['origami.senbazuru', 'origami.froebel-gifts', 'origami.yoshizawa-randlett', 'origami.design-revolution'],
  },
  mcq('origami.q.m18-final-cause',
    bi('Почему, по оценке Дэвида Листера, слово «оригами» закрепилось именно в японских школах?', 'Why, according to David Lister, did the word “origami” take hold in Japanese schools?'),
    bi('Его приняли как слово, которое детям легко произнести, когда складывание пришло в детские сады вместе с методом Фрёбеля', 'It was adopted as a word children could use without difficulty once folding came into kindergartens with Fröbel’s method'),
    [
      [bi('Так называлась книга 1797 года', 'It was the title of the 1797 book'), bi('Книга 1797 года называется «Хидэн сэмбадзуру ориката», и в эпоху Эдо складывание обычно называли ориката или орисуэ.', 'The 1797 book is called “Hiden Senbazuru Orikata”, and in the Edo period folding was usually called orikata or orisue.')],
      [bi('Его ввёл Ёсидзава в книге 1954 года', 'Yoshizawa introduced it in his 1954 book'), bi('По Листеру, слово употребляется в Японии около ста лет, то есть появилось до книги Ёсидзавы.', 'According to Lister, the word has been used in Japan for about a hundred years, so it predates Yoshizawa’s book.')],
    ],
    bi('Само слово моложе многих моделей, которые им называют, и связано со школой, куда складывание пришло из Европы.', 'The word itself is younger than many of the models it names and is tied to the school, where folding came from Europe.'),
    ['origami.froebel-gifts']),
  {
    id: 'origami.q.m18-final-match',
    kind: 'match',
    prompt: bi('Сопоставьте модель с самой ранней известной записью о ней.', 'Match each model with the earliest known record of it.'),
    pairs: [
      { id: 'waterbomb', left: bi('надувная бомбочка', 'the waterbomb'), right: bi('нидерландская книга 1863 года', 'a Dutch book of 1863') },
      { id: 'flapping', left: bi('машущая птица', 'the flapping bird'), right: bi('испанский рисунок 1883 года', 'a Spanish drawing of 1883') },
      { id: 'frog', left: bi('надувная лягушка', 'the blow-up frog'), right: bi('японская рукопись «Кан-но мадо» около 1845 года', 'the Japanese manuscript “Kan no mado” of about 1845') },
      { id: 'imoseyama', left: bi('два журавля с общим крылом', 'two cranes sharing a wing'), right: bi('японская книга 1797 года', 'the Japanese book of 1797') },
    ],
    explain: bi('Запись не доказывает, где модель придумали, но показывает, где её увидели впервые, и у нескольких «японских» моделей это Европа.', 'A record does not prove where a model was invented, but it shows where it was first seen, and for several “Japanese” models that place is Europe.'),
    concepts: ['origami.senbazuru', 'origami.froebel-gifts'],
  },
  mcq('origami.q.m18-final-apply',
    bi('Друг хочет напечатать для школьного кружка книжку со схемами и спрашивает, какие модели можно взять без разрешения. Что ему посоветовать?', 'A friend wants to print a booklet of diagrams for a school club and asks which models can be used without permission. What do you advise?'),
    bi('Традиционные модели без известного автора, например журавля и надувную бомбочку, нарисовав схемы самому', 'Traditional models without a known author, such as the crane and the waterbomb, drawing the diagrams himself'),
    [
      [bi('Любые модели, если перерисовать схемы своими значками', 'Any models, as long as he redraws the diagrams in his own symbols'), bi('Роберт Ланг пишет, что воспроизведение творческой работы считается производным, каким бы способом его ни получили, поэтому для моделей современных авторов нужно их разрешение.', 'Robert Lang writes that a reproduction of a creative work is a derivative work no matter how it was derived, so contemporary authors’ models need their permission.')],
      [bi('Только модели из книги 1797 года', 'Only the models from the 1797 book'), bi('Книга 1797 года в общественном достоянии, но традиционных моделей без автора гораздо больше: кораблик, шляпа, бомбочка и другие.', 'The 1797 book is in the public domain, but there are many more traditional models without an author: the boat, the hat, the waterbomb and others.')],
    ],
    bi('У традиционной модели нет автора, права которого нужно уважать, а схему, нарисованную самостоятельно, можно печатать. Для моделей современных мастеров нужно разрешение автора.', 'A traditional model has no author whose rights must be respected, and a diagram you drew yourself can be printed. Models by contemporary masters need the author’s permission.'),
    ['origami.creative-origami']),
];

const sections = [
  T.text('intro', null, 'hook',
    T.p('Вы прошли модуль об истории складывания, и проверка ниже состоит из четырёх заданий и занимает около десяти минут. Она спрашивает не об одном уроке, а о том, как события связаны друг с другом: что за чем шло, что к чему привело и как этим знанием пользоваться, когда складываешь и печатаешь схемы.', 'The module on the history of folding is done. The quiz below has four items and takes about ten minutes. It asks not about one lesson but about how the events are connected: what came after what, what led to what, and how to use this knowledge when folding and printing diagrams.'),
  ),
  T.text('map-intro', bi('Вся карта влияний', 'The whole map of influence'), 'look',
    T.p('Перед проверкой пройдите карту влияний от начала до конца. Выберите в списке подсветки «математика складок» и посмотрите, на что опирался Роберт Ланг: цепочка уходит через общества оригами к Роберту Харбину, первому президенту Британского общества оригами.', 'Before the quiz, go through the map of influence from start to finish. Pick “mathematics of folds” in the highlight list and see what Robert Lang rested on: the chain runs through the origami societies back to Robert Harbin, the first President of the British Origami Society.'),
  ),
  {
    kind: 'explainer' as const,
    id: 'map',
    step: 'review' as const,
    explainer: 'origami.x.influence-map',
    params: { era: 13, trace: 'math' },
    howto: bi('Двигайте ползунок «Эпоха, до которой показать карту» или перетаскивайте вертикальную линию «сейчас». В списке «Подсветить цепочку влияний события» выберите событие, и карта выделит всё, на что оно опиралось и к чему привело. Щелчок по событию или по линии открывает карточку с объяснением и ссылками.', 'Move the “The epoch the map shows up to” slider or drag the vertical “now” line. In the “Highlight the chain of influence of an event” list pick an event, and the map marks everything it rested on and led to. A click on an event or on a line opens a card with an explanation and links.'),
  },
  { kind: 'quiz' as const, id: 'quiz', step: 'exit' as const, title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
  T.text('exam', bi('Экзамен модуля', 'The module exam'), 'review',
    T.p(`На [экзамене модуля](${examLink('origami.exam.m18')}) шесть заданий. В них нужно объяснить причину события, расставить события по порядку, сказать, что изменила система значков, сопоставить модели с записями о них, решить вопрос о правах на схему и найти одну деталь на странице музея, о которой в уроках не говорилось. Экзамен засчитан, если набрано 70 баллов из 100 и выполнено обязательное задание о причине и следствии. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом заданий.`, `[The module exam](${examLink('origami.exam.m18')}) has six tasks. You explain the cause of an event, put events in order, say what the system of symbols changed, match models with their records, settle a question about the rights to a diagram and find one detail on a museum page that the lessons did not mention. It passes with 70 points of 100 and the required cause-and-effect task done. If you do not pass, a retake with another variant opens after a day.`),
  ),
];

T.use('bos-word', 'en-history', 'lang-copyright', 'en-yr', 'en-lang', 'oh-waterbomb', 'oh-flapping', 'oh-japan', 'ja-senbazuru', 'ja-ochanomizu', 'en-harbin');

export const final: Lesson = {
  id: 'origami.m18.final',
  block: 'origami',
  title: bi('Итоги модуля 18: проверка и экзамен', 'Module 18 wrap-up: quiz and exam'),
  summary: bi('Проверка по истории складывания, вся карта влияний и путь к экзамену модуля.', 'The quiz on the history of folding, the whole map of influence and the way to the module exam.'),
  introduces: [],
  uses: ['origami.orikata', 'origami.senbazuru', 'origami.froebel-gifts', 'origami.creative-origami', 'origami.yoshizawa-randlett', 'origami.design-revolution'],
  tier: 'core',
  minutes: 15,
  sections,
  sources: T.sources(),
};
