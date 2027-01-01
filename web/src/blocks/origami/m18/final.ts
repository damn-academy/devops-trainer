// The last lesson of module 18: the module quiz (4–6 items, at least two
// types, an application item), the full influence map, and the way to the
// module exam origami.exam.m18.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LessonText, examLink, mcq } from './shared';

const T = new LessonText();

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m18-final-chain',
    kind: 'order',
    prompt: bi('Расставьте события так, чтобы каждое следующее опиралось на предыдущее.', 'Put the events in an order in which each one rests on the one before it.'),
    steps: [
      { id: 'paper', text: bi('Бумага приходит в Японию из Китая через Корею', 'Paper reaches Japan from China through Korea'), why: bi('Это случилось не позже VII века; без бумаги складывать нечего.', 'This happened no later than the 7th century; without paper there is nothing to fold.') },
      { id: 'orikata', text: bi('Складывание служит обряду: дома этикета дают правила ориката', 'Folding serves ceremony: the houses of etiquette set the rules of orikata'), why: bi('Первые японские складки сопровождали обряд, и только потом складывание стало игрой.', 'The first Japanese folds accompanied ceremony, and only later did folding become play.') },
      { id: 'senbazuru', text: bi('В Киото выходит книга о связанных журавлях, сложенных для удовольствия', 'A book of connected cranes folded for pleasure comes out in Kyoto'), why: bi('Это 1797 год: складывание для развлечения уже стало отдельным занятием.', 'This is 1797: folding for fun had already become a pastime of its own.') },
      { id: 'symbols', text: bi('Ёсидзава вводит значки, и схему можно прочитать без автора', 'Yoshizawa introduces his symbols, and a diagram can be read without its author'), why: bi('Это 1954 год. Значки записывают модели, которых к тому времени стало много.', 'This is 1954. The symbols record models, of which there were many by then.') },
      { id: 'treemaker', text: bi('Ланг пишет TreeMaker, и базу рассчитывают по дереву модели', 'Lang writes TreeMaker, and a base is computed from the model’s tree'), why: bi('Это 1990 год. Метод вырос в мировом сообществе авторов, которое собрал обмен схемами.', 'This is 1990. The method grew in the worldwide community of designers that the exchange of diagrams brought together.') },
    ],
    explain: bi('Каждое событие опирается на предыдущее: бумага нужна для складывания, обряд старше игры, игра дала множество моделей, значки позволили обмениваться ими, а обмен вырастил сообщество, из которого вышла математика проектирования.', 'Each event rests on the one before: folding needs paper, ceremony is older than play, play produced many models, the symbols let people exchange them, and the exchange grew the community from which the mathematics of design came.'),
    concepts: ['origami.orikata', 'origami.senbazuru', 'origami.yoshizawa-randlett', 'origami.design-revolution'],
  },
  mcq('origami.q.m18-final-newfind',
    bi('Самая ранняя известная запись о пахарите — французское упоминание 1801 года. Допустим, в архиве нашли японский рисунок пахариты 1700 года. Что изменится?', 'The earliest known record of the pajarita is a French mention of 1801. Suppose a Japanese drawing of the pajarita from 1700 is found in an archive. What changes?'),
    bi('Самой ранней известной записью станет японский рисунок, но и он не докажет, что пахариту придумали в Японии', 'The Japanese drawing becomes the earliest known record, but it does not prove that the pajarita was invented in Japan either'),
    [
      [bi('Ничего: первой всё равно считается французская запись', 'Nothing: the French record still counts as the first'), bi('Самая ранняя запись — та, что старше всех известных. Находка 1700 года старше упоминания 1801 года.', 'The earliest record is the one older than all known ones. A find from 1700 is older than the mention of 1801.')],
      [bi('Будет доказано, что пахариту придумали в Японии в 1700 году', 'It will be proved that the pajarita was invented in Japan in 1700'), bi('Запись показывает, где и когда модель уже знали, но не где и когда её придумали.', 'A record shows where and when the model was already known, not where and when it was invented.')],
    ],
    bi('Ранняя запись сдвигает нижнюю границу возраста модели и место, где её видели первой. Происхождение модели она не доказывает.', 'An early record moves the lower bound of a model’s age and the place where it was first seen. It does not prove the model’s origin.'),
    ['origami.froebel-gifts']),
  mcq('origami.q.m18-final-symbols',
    bi('Вы рисуете схему своей модели для кружка в другой стране, языка которой не знаете. Что сделает схему понятной без перевода?', 'You are drawing a diagram of your model for a club in another country whose language you do not know. What will make the diagram understandable without translation?'),
    bi('Значки Ёсидзавы — Рэндлетта: пунктир для долины, линия из точек и чёрточек для горы и стрелки движения бумаги', 'The Yoshizawa–Randlett symbols: a dashed line for a valley, a line of dots and dashes for a mountain, and arrows for the movement of the paper'),
    [
      [bi('Подробные подписи под каждым шагом на вашем языке, которые словами объясняют, где пройдёт каждая складка, в какую сторону сгибать бумагу и когда её перевернуть', 'Detailed captions under every step in your own language, which explain in words where each fold goes, which way to bend the paper and when to turn it over'), bi('Подписи на незнакомом языке читатель не поймёт, а значки одинаковы во всех схемах.', 'The reader will not understand captions in an unfamiliar language, while the symbols are the same in every diagram.')],
      [bi('Фотографии каждого шага вместо рисунков', 'Photographs of every step instead of drawings'), bi('На фотографии плохо видно, по какой линии и в какую сторону сгибать; значки показывают это прямо.', 'A photograph hardly shows along which line and which way to fold; the symbols show it directly.')],
    ],
    bi('Общая система значков сделала схему языком, понятным без слов, поэтому модели и обмениваются по всему миру.', 'The common system of symbols made the diagram a language understood without words, which is why models are exchanged all over the world.'),
    ['origami.yoshizawa-randlett']),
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
