// The exam of module 18 «История и мастера»: quiz tasks only, since the
// module is about history. Cause and effect is the critical task; the order
// of events and the cause each have two variants (pools), so a retake after
// a day gets another variant. The task beyond the course asks for a detail
// that is on the museum page of the 1797 book but not in the lessons.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { mcq } from './shared';

const TASKS: ExamTask[] = [
  {
    id: 'cause-kindergarten',
    weight: 20,
    critical: true,
    pool: 'cause',
    kind: 'quiz',
    item: mcq('origami.q.m18-exam-cause-a',
      bi('Почему в японских детских садах конца XIX века складывали не только японские, но и европейские модели?', 'Why did Japanese kindergartens of the late 19th century fold European models as well as Japanese ones?'),
      bi('Детские сады работали по методу Фрёбеля, и складывание пришло в них вместе с методом', 'The kindergartens followed Fröbel’s method, and folding came into them together with the method'),
      [
        [bi('Японские мастера к тому времени забыли собственные модели', 'Japanese folders had forgotten their own models by then'), bi('Рукопись «Кан-но мадо» около 1845 года собрала 48 японских моделей, так что традиция не прерывалась.', 'The manuscript “Kan no mado” of about 1845 collected 48 Japanese models, so the tradition was not broken.')],
        [bi('Ёсидзава перевёл европейские схемы своей системой значков', 'Yoshizawa translated European diagrams into his system of symbols'), bi('Система Ёсидзавы появилась в 1954 году, а первый детский сад в Токио открылся в 1876 году.', 'Yoshizawa’s system appeared in 1954, while the first kindergarten in Tokyo opened in 1876.')],
      ],
      bi('Детский сад при Токийском женском педагогическом училище открылся 16 ноября 1876 года и работал по методу Фрёбеля, в котором складывание было отдельным занятием.', 'The kindergarten at the Tokyo Women’s Normal School opened on 16 November 1876 and followed Fröbel’s method, in which folding was an occupation of its own.'),
      ['origami.froebel-gifts']),
  },
  {
    id: 'cause-standard',
    weight: 20,
    critical: true,
    pool: 'cause',
    kind: 'quiz',
    item: mcq('origami.q.m18-exam-cause-b',
      bi('Почему схему, нарисованную в Токио, сегодня можно сложить в Лондоне, не зная японского?', 'Why can a diagram drawn in Tokyo be folded in London today without knowing Japanese?'),
      bi('Система значков Ёсидзавы, дополненная Рэндлеттом и Харбином, стала общим стандартом, которым пользуются общества оригами', 'Yoshizawa’s system of symbols, extended by Randlett and Harbin, became a common standard used by origami societies'),
      [
        [bi('Японские издательства печатают схемы с английскими подписями', 'Japanese publishers print diagrams with English captions'), bi('Подписи помогают, но схему понимают по значкам, а не по подписям.', 'Captions help, but a diagram is understood by its symbols, not its captions.')],
        [bi('Все модели складывают по одной базовой форме', 'All models are folded from one base'), bi('Базовых форм много, и это не объясняет, как читатель понимает шаги схемы.', 'There are many bases, and this does not explain how a reader understands the steps of a diagram.')],
      ],
      bi('Ёсидзава ввёл значки в 1954 году, Рэндлетт описал систему по-английски в 1961 году, а Рэндлетт и Харбин дополнили её и приняли как стандарт.', 'Yoshizawa introduced the symbols in 1954, Randlett described the system in English in 1961, and Randlett and Harbin extended it and adopted it as the standard.'),
      ['origami.yoshizawa-randlett']),
  },
  {
    id: 'order-japan',
    weight: 20,
    pool: 'order',
    kind: 'quiz',
    item: {
      id: 'origami.q.m18-exam-chain-a',
      kind: 'order',
      prompt: bi('Расставьте события так, чтобы каждое следующее опиралось на предыдущее.', 'Put the events in an order in which each one rests on the one before it.'),
      steps: [
        { id: 'paper', text: bi('Бумажное ремесло приходит в Японию из Кореи', 'Papermaking reaches Japan from Korea'), why: bi('Летопись относит приезд монаха Донтё, умевшего делать бумагу, к 610 году; без бумаги складывать нечего.', 'The chronicle dates the arrival of the monk Donchō, who could make paper, to 610; without paper there is nothing to fold.') },
        { id: 'ranma', text: bi('Журавль уже настолько известен, что его рисуют в книге «Ранма дзусики»', 'The crane is so well known that it is drawn in the book “Ranma zushiki”'), why: bi('Это 1747 год: модель рисуют, когда её уже складывают.', 'This is 1747: a model is drawn once it is already folded.') },
        { id: 'senbazuru', text: bi('Выходит целая книга о том, как складывать связанных журавлей', 'A whole book on folding connected cranes comes out'), why: bi('Это 1797 год: книга о связанных журавлях опирается на уже известного журавля.', 'This is 1797: a book of connected cranes rests on the crane already being known.') },
        { id: 'kanno', text: bi('Рукопись «Кан-но мадо» собирает схемы 48 разных моделей', 'The manuscript “Kan no mado” collects diagrams of 48 different models'), why: bi('Это около 1845 года: за полвека после книги складывание разрослось до десятков фигур.', 'This is about 1845: in the half century after the book folding grew to dozens of figures.') },
      ],
      explain: bi('Бумага пришла в Японию задолго до складывания для развлечения, журавль появился раньше книги о нём, а рукопись «Кан-но мадо» показывает, как разрослось складывание за полвека после книги.', 'Paper reached Japan long before folding for fun, the crane appeared before the book about it, and the manuscript “Kan no mado” shows how folding grew in the half century after the book.'),
      concepts: ['origami.senbazuru'],
    },
  },
  {
    id: 'order-math',
    weight: 20,
    pool: 'order',
    kind: 'quiz',
    item: {
      id: 'origami.q.m18-exam-chain-b',
      kind: 'order',
      prompt: bi('Расставьте события так, чтобы каждое следующее опиралось на предыдущее.', 'Put the events in an order in which each one rests on the one before it.'),
      steps: [
        { id: 'symbols', text: bi('Ёсидзава вводит значки для долины, горы и движений бумаги', 'Yoshizawa introduces symbols for the valley, the mountain and the movements of paper'), why: bi('Это 1954 год.', 'This is 1954.') },
        { id: 'randlett', text: bi('Рэндлетт описывает систему значков по-английски', 'Randlett describes the system of symbols in English'), why: bi('Это 1961 год: описать можно только систему, которая уже есть.', 'This is 1961: only a system that already exists can be described.') },
        { id: 'bos', text: bi('В Лондоне основано Британское общество оригами, и его члены обмениваются схемами', 'The British Origami Society is founded in London, and its members exchange diagrams'), why: bi('Это 1967 год: обществу нужен общий язык схем, а он к тому времени уже был описан по-английски.', 'This is 1967: a society needs a common language of diagrams, and by then it had been described in English.') },
        { id: 'treemaker', text: bi('Ланг пишет TreeMaker, и базу рассчитывают по дереву модели', 'Lang writes TreeMaker, and a base is computed from the model’s tree'), why: bi('Это 1990 год: метод вырос в сообществе авторов, которое собрали общества и обмен схемами.', 'This is 1990: the method grew in the community of designers that the societies and the exchange of diagrams brought together.') },
      ],
      explain: bi('Значки дали складыванию общий язык, английское описание открыло его Западу, общества сделали обмен схемами постоянным, а из сообщества авторов выросла математика проектирования.', 'The symbols gave folding a common language, the English description opened it to the West, the societies made the exchange of diagrams constant, and the mathematics of design grew out of the community of designers.'),
      concepts: ['origami.yoshizawa-randlett', 'origami.design-revolution'],
    },
  },
  {
    id: 'notation',
    weight: 15,
    kind: 'quiz',
    item: {
      id: 'origami.q.m18-exam-notation',
      kind: 'multi',
      prompt: bi('Что изменила в складывании система значков Ёсидзавы — Рэндлетта? Выберите все верные ответы.', 'What did the Yoshizawa–Randlett system of symbols change in folding? Choose all correct answers.'),
      options: [
        { id: 'lang', text: bi('Схему можно прочитать, не зная языка, на котором она напечатана', 'A diagram can be read without knowing the language it is printed in'), correct: true, why: bi('Значки долины, горы и стрелки одинаковы во всех схемах.', 'The valley, mountain and arrow symbols are the same in every diagram.') },
        { id: 'share', text: bi('Общества и журналы получили общий язык для обмена схемами', 'Societies and magazines got a common language for sharing diagrams'), correct: true, why: bi('Рэндлетт и Харбин приняли систему как стандарт, и ею пользуются общества оригами.', 'Randlett and Harbin adopted the system as the standard, and origami societies use it.') },
        { id: 'theorem', text: bi('Стало можно доказать, что узор складывается плоско', 'It became possible to prove that a pattern folds flat'), why: bi('Это делают теоремы Маэкавы и Кавасаки, а значки только записывают шаги.', 'That is done by the Maekawa and Kawasaki theorems; the symbols only record the steps.') },
        { id: 'cuts', text: bi('Модели перестали складывать с надрезами', 'Models stopped being folded with cuts'), why: bi('Правило одного квадрата без надрезов связано с Джоном Монтроллом, а не с системой значков.', 'The rule of one square without cuts is linked to John Montroll, not to the system of symbols.') },
      ],
      explain: bi('Система значков сделала схему языком, понятным без слов, и этим языком стали пользоваться все общества оригами.', 'The system of symbols made the diagram a language understood without words, and all origami societies came to use it.'),
      concepts: ['origami.yoshizawa-randlett'],
    },
  },
  {
    id: 'records',
    weight: 15,
    kind: 'quiz',
    item: mcq('origami.q.m18-exam-records-reason',
      bi('Самая ранняя известная запись о коробке масу — немецкий источник 1874 года. Друг делает вывод: «Значит, масу придумали в Германии». Что не так с этим выводом?', 'The earliest known record of the masu box is a German source of 1874. A friend concludes: “So the masu was invented in Germany.” What is wrong with this conclusion?'),
      bi('Запись показывает, где модель увидели и записали впервые, а не где её придумали; новая находка может сдвинуть и место, и дату', 'A record shows where a model was first seen and written down, not where it was invented; a new find can move both the place and the date'),
      [
        [bi('Ничего, вывод верен: где запись, там и родина модели', 'Nothing, the conclusion is right: where the record is, there the model comes from'), bi('Модель могли складывать и раньше, в другом месте, не оставив записей. Так, журавля рисовали за полвека до первой книги о нём.', 'The model may have been folded earlier, elsewhere, without leaving records. The crane, for instance, was drawn half a century before the first book about it.')],
        [bi('Вывод неверен, потому что все традиционные модели японские', 'The conclusion is wrong because all traditional models are Japanese'), bi('Это тоже вывод без оснований: самые ранние записи о бомбочке и пахарите европейские.', 'That is also a conclusion without grounds: the earliest records of the waterbomb and the pajarita are European.')],
      ],
      bi('Запись ограничивает возраст модели снизу и называет место, где её видели первой, но происхождения не доказывает.', 'A record limits a model’s age from below and names the place where it was first seen, but it does not prove its origin.'),
      ['origami.froebel-gifts']),
  },
  {
    id: 'rights',
    weight: 15,
    kind: 'quiz',
    item: mcq('origami.q.m18-exam-rights',
      bi('Вы разобрали готовую модель известного современного автора, восстановили по ней узор складок и хотите продавать его как свою схему. Можно ли так сделать по правилам, которые описывает Роберт Ланг?', 'You took apart a finished model by a well-known contemporary author, recovered its crease pattern and want to sell it as your own diagram. Is that allowed by the rules Robert Lang describes?'),
      bi('Нельзя: восстановленная модель считается производным произведением, и права остаются у автора', 'No: a recovered model is a derivative work, and the rights stay with the author'),
      [
        [bi('Можно, ведь схему вы нарисовали сами', 'Yes, because you drew the diagram yourself'), bi('Ланг пишет, что воспроизведение творческой работы считается производным, каким бы способом его ни получили.', 'Lang writes that a reproduction of a creative work is a derivative work no matter how it was derived.')],
        [bi('Можно, если поменять цвета на узоре складок', 'Yes, if you change the colours on the crease pattern'), bi('Ланг прямо называет запрещённым перекрашивание и переименование чужих узоров складок для продажи.', 'Lang explicitly prohibits recolouring and renaming other people’s crease patterns to sell them.')],
      ],
      bi('Обратная разработка не создаёт новых прав: модель остаётся работой автора, и для публикации и продажи нужно его разрешение.', 'Reverse engineering creates no new rights: the model remains the author’s work, and publishing or selling it needs the author’s permission.'),
      ['origami.creative-origami']),
  },
  {
    id: 'beyond-met',
    weight: 15,
    beyond: true,
    kind: 'quiz',
    item: mcq('origami.q.m18-exam-beyond',
      bi('Откройте страницу книги «Хидэн сэмбадзуру ориката» на сайте Метрополитен-музея (metmuseum.org, объект 78714). Какому художнику музей приписывает её иллюстрации?', 'Open the page of “Hiden Senbazuru Orikata” on the Metropolitan Museum of Art site (metmuseum.org, object 78714). To which artist does the museum attribute its illustrations?'),
      bi('Симокобэ Сюсую', 'Shimokōbe Shūsui'),
      [
        [bi('Акисато Рито', 'Akisato Ritō'), bi('Акисато Рито составил текст книги, а иллюстрации музей приписывает другому человеку.', 'Akisato Ritō compiled the text of the book; the museum attributes the illustrations to someone else.')],
        [bi('Гидо Итиэну', 'Gidō Ichien'), bi('Гидо Итиэн придумал модели книги, а иллюстрации музей приписывает другому человеку.', 'Gidō Ichien designed the models of the book; the museum attributes the illustrations to someone else.')],
      ],
      bi('На странице объекта 78714 автором иллюстраций назван Симокобэ Сюсуй.', 'The page of object 78714 names Shimokōbe Shūsui as the illustrator.'),
      ['origami.senbazuru']),
  },
];

export const M18_EXAM: Exam = {
  id: 'origami.exam.m18',
  block: 'origami',
  title: bi('Экзамен модуля 18: история и мастера', 'Module 18 exam: history and masters'),
  intro: bi(
    'Экзамен проверяет, понимаете ли вы, как события истории складывания связаны друг с другом. В нём шесть заданий: причина события, цепочка событий, что изменила система значков, что можно заключить по ранней записи о модели, права на схему и одна деталь, которую нужно найти на странице музея. Экзамен засчитан, если набрано 70 баллов из 100 и выполнено задание о причине события.',
    'The exam checks whether you understand how the events of the history of folding are connected. It has six tasks: the cause of an event, a chain of events, what the system of symbols changed, what can be concluded from an early record of a model, the rights to a diagram and one detail to find on a museum page. It passes with 70 points of 100 and the task on the cause of an event done.',
  ),
  minutes: 25,
  pass: 0.7,
  allowedDocs: [],
  tasks: TASKS,
  retakeHours: 24,
  explain: [
    {
      id: 'notation',
      prompt: bi('Друг спрашивает: «Зачем вообще нужны эти пунктиры и стрелки, если можно написать словами?» Объясните, что изменила система Ёсидзавы — Рэндлетта.', 'A friend asks: “Why bother with these dashes and arrows if you can write it in words?” Explain what the Yoshizawa–Randlett system changed.'),
      keyPoints: [
        bi('значки одинаковы во всех схемах и понятны без знания языка', 'the symbols are the same in every diagram and understood without knowing the language'),
        bi('Ёсидзава ввёл их в 1954 году, а Рэндлетт и Харбин дополнили и сделали стандартом', 'Yoshizawa introduced them in 1954, and Randlett and Harbin extended them and made them the standard'),
        bi('общий язык позволил обществам и журналам обмениваться схемами по всему миру', 'a common language let societies and magazines share diagrams worldwide'),
      ],
    },
    {
      id: 'records',
      prompt: bi('«Надувная бомбочка ведь японская модель?» Объясните, что можно и чего нельзя сказать о происхождении модели по самой ранней записи.', '“The waterbomb is a Japanese model, isn’t it?” Explain what can and cannot be said about a model’s origin from its earliest record.'),
      keyPoints: [
        bi('самая ранняя известная запись о бомбочке — нидерландская книга 1863 года, а в Японии она записана в 1894 году', 'the earliest known record of the waterbomb is a Dutch book of 1863, and in Japan it is recorded in 1894'),
        bi('запись показывает, где модель увидели впервые, но не доказывает, где её придумали', 'a record shows where a model was first seen but does not prove where it was invented'),
        bi('новая находка может сдвинуть дату и место', 'a new find can move the date and the place'),
      ],
    },
  ],
};
