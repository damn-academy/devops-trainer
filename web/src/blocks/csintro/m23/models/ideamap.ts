// csintro.ideamap — «Карта идей» (plan, module 23, lesson 23.1). A vertical
// line of time from Leibniz (1679) to the proof of BB(5) (2024): 28 ideas,
// each a dot coloured by its line (information, computability, machines,
// algorithms, languages), and twelve arrows, each a documented connection
// between two ideas with a sentence about what passed along it. The knob
// «Линия» chooses one line; the run lights its ideas one by one in the order
// of time, and with each idea it lights the earlier ideas of other lines
// that it is connected to, so the arrow and its sentence appear in the
// caption of the same step. The scene opens on the first step of the line
// of machines, and before the Baby it asks which machine will be the first
// to run a program kept in its own memory. Every dot and arrow opens a card
// with the lesson where the idea was studied.
//
// Only connections with a primary source are drawn (log-w4.md): an idea
// without a documented connection stays a dot without arrows.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m23.css';
import { el, path, text, type Card, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { s } from '../../../../core/dom';

export type Lane = 'info' | 'comp' | 'mach' | 'alg' | 'lang';

export interface Idea {
  id: string;
  lane: Lane;
  year: number;
  /** The short label next to the dot. */
  label: Bi;
  /** The caption of the step that lights the idea: what happened and why it matters. */
  caption: Bi;
  /** Where the course studies it. */
  lesson: Bi;
}

export interface Link {
  from: string;
  to: string;
  /** What passed from one idea to the other, one sentence. */
  what: Bi;
  /** The same in a few words, written next to the arrow on a wide screen. */
  short: Bi;
}

const L = (n: string, ru: string, en: string): Bi => bi(`Урок ${n} «${ru}»`, `Lesson ${n} “${en}”`);

export const IDEAS: Idea[] = [
  { id: 'leibniz', lane: 'info', year: 1679, label: bi('Лейбниц: двоичная запись', 'Leibniz: binary notation'),
    caption: bi('В 1679 году Готфрид Вильгельм Лейбниц описал двоичную запись чисел в рукописи «De progressione dyadica», а в 1703 году опубликовал её. Двоичной записью машина хранит любые данные, как вы видели в модуле 2.', 'In 1679 Gottfried Wilhelm Leibniz described binary notation in the manuscript “De progressione dyadica”, and in 1703 he published it. A machine keeps any data in binary notation, as you saw in module 2.'),
    lesson: L('2.2', 'Позиционная запись и двоичные числа', 'Positional notation and binary numbers') },
  { id: 'babbage', lane: 'mach', year: 1821, label: bi('Бэббидж: машины из шестерён', 'Babbage: engines of gears'),
    caption: bi('В 1821 году Чарльз Бэббидж начал разностную машину № 1, которая должна была вычислять и печатать таблицы многочленов. В 1834 году он задумал аналитическую машину: «склад» хранил числа, «мельница» выполняла арифметику, а программу задавали перфокарты, взятые у ткацкого станка Жаккара.', 'In 1821 Charles Babbage began Difference Engine No. 1, which was to compute and print tables of polynomials. In 1834 he conceived the Analytical Engine: the “store” kept numbers, the “mill” did the arithmetic, and the program was given by punched cards borrowed from the Jacquard loom.'),
    lesson: L('6.5', 'Откуда это взялось: Бэббидж и Лавлейс', 'Where it came from: Babbage and Lovelace') },
  { id: 'lovelace', lane: 'lang', year: 1843, label: bi('Лавлейс: программа в примечаниях', 'Lovelace: a program in the notes'),
    caption: bi('В 1843 году Ада Лавлейс перевела статью Луиджи Менабреа об аналитической машине и добавила к ней примечания втрое длиннее самой статьи. В примечании G стоит таблица вычисления числа Бернулли, первая опубликованная подробная программа для машины общего назначения.', 'In 1843 Ada Lovelace translated Luigi Menabrea’s paper on the Analytical Engine and added notes three times longer than the paper itself. Note G holds a table that computes a Bernoulli number, the first published detailed program for a general-purpose machine.'),
    lesson: L('6.5', 'Откуда это взялось: Бэббидж и Лавлейс', 'Where it came from: Babbage and Lovelace') },
  { id: 'boole', lane: 'info', year: 1854, label: bi('Буль: алгебра логики', 'Boole: the algebra of logic'),
    caption: bi('В 1854 году Джордж Буль в книге «Законы мышления» записал логику как алгебру, в которой переменные принимают только значения 0 и 1.', 'In 1854 George Boole, in the book “The Laws of Thought”, wrote logic down as an algebra whose variables take only the values 0 and 1.'),
    lesson: L('4.2', 'Алгебра Буля', 'Boole’s algebra') },
  { id: 'hollerith', lane: 'mach', year: 1890, label: bi('Холлерит: перепись на перфокартах', 'Hollerith: a census on punched cards'),
    caption: bi('Данные переписи населения США 1890 года обработали табуляторы Германа Холлерита. Сведения о людях пробивали дырками в картах, а машина читала дырки электрическими контактами и сама вела счёт; на испытании 1888 года табулятор Холлерита справился с подсчётом за 5,5 часа.', 'The data of the 1890 United States census were processed by Herman Hollerith’s tabulators. Facts about people were punched as holes in cards, and the machine read the holes with electrical contacts and kept the count itself; in the trial of 1888 Hollerith’s tabulator finished the count in 5.5 hours.'),
    lesson: bi('Отдельного урока в курсе нет: это история о том, как данные стали дырками в картах.', 'The course has no lesson of its own on it: this is the story of how data became holes in cards.') },
  { id: 'hilbert', lane: 'comp', year: 1928, label: bi('Гильберт: проблема разрешения', 'Hilbert: the decision problem'),
    caption: bi('В 1928 году Давид Гильберт и Вильгельм Аккерман назвали главной проблемой математической логики вопрос, есть ли способ по любой формуле узнать, верна ли она всегда.', 'In 1928 David Hilbert and Wilhelm Ackermann called the main problem of mathematical logic the question whether there is a method that tells for any formula whether it is always true.'),
    lesson: L('14.2', 'Машина Тьюринга', 'The Turing machine') },
  { id: 'godel', lane: 'comp', year: 1931, label: bi('Гёдель: неполнота', 'Gödel: incompleteness'),
    caption: bi('В 1931 году Курт Гёдель доказал, что в достаточно богатой формальной системе есть утверждения, которые в ней нельзя ни доказать, ни опровергнуть.', 'In 1931 Kurt Gödel proved that a rich enough formal system contains statements that can be neither proved nor disproved in it.'),
    lesson: L('15.3', 'Диагональ', 'The diagonal') },
  { id: 'church', lane: 'comp', year: 1936, label: bi('Чёрч: лямбда-исчисление', 'Church: the lambda calculus'),
    caption: bi('В 1936 году Алонзо Чёрч доказал, что у проблемы разрешения нет решения. Он рассуждал на языке лямбда-исчисления, где всё вычисление сводится к подстановке аргументов в функции.', 'In 1936 Alonzo Church proved that the decision problem has no solution. He argued in the language of the lambda calculus, where all computation comes down to substituting arguments into functions.'),
    lesson: L('16.1', 'Функции без имён', 'Functions without names') },
  { id: 'turing', lane: 'comp', year: 1936, label: bi('Тьюринг: машина и неразрешимость', 'Turing: the machine and undecidability'),
    caption: bi('В том же 1936 году Алан Тьюринг описал машину, которая читает и пишет символы на ленте по таблице правил, построил универсальную машину и независимо от Чёрча доказал, что проблема разрешения не имеет решения.', 'In the same year 1936 Alan Turing described a machine that reads and writes symbols on a tape by a table of rules, built the universal machine and, independently of Church, proved that the decision problem has no solution.'),
    lesson: L('14.2', 'Машина Тьюринга', 'The Turing machine') },
  { id: 'shannon37', lane: 'info', year: 1937, label: bi('Шеннон: логика в реле', 'Shannon: logic in relays'),
    caption: bi('В 1937 году Клод Шеннон в магистерской работе показал, что схемы из реле можно описывать и упрощать булевой алгеброй.', 'In 1937 Claude Shannon showed in his master’s thesis that circuits of relays can be described and simplified with Boolean algebra.'),
    lesson: L('4.3', 'От реле к вентилям', 'From relays to gates') },
  { id: 'z3', lane: 'mach', year: 1941, label: bi('Цузе: Z3', 'Zuse: the Z3'),
    caption: bi('12 мая 1941 года Конрад Цузе показал в Берлине машину Z3 из реле. Она считала в двоичной системе с плавающей точкой и выполняла программу, которую читала с перфорированной ленты. Музей компьютерной истории подчёркивает, что Цузе работал в полной изоляции от разработок в других странах.', 'On 12 May 1941 Konrad Zuse showed his relay machine Z3 in Berlin. It computed in binary floating point and ran a program that it read from a punched tape. The Computer History Museum stresses that Zuse worked in complete isolation from developments elsewhere.'),
    lesson: L('23.1', 'Карта идей', 'The map of ideas') },
  { id: 'colossus', lane: 'mach', year: 1944, label: bi('Colossus', 'Colossus'),
    caption: bi('В начале февраля 1944 года в Блетчли-парке заработал Colossus инженера Томми Флауэрса, электронная машина, которая помогала взламывать шифр «Лоренц». Сведения о нём держали в секрете много лет после войны и впервые рассекретили в 1975 году.', 'In early February 1944 the Colossus of the engineer Tommy Flowers started working at Bletchley Park, an electronic machine that helped to break the Lorenz cipher. It was kept secret for many years after the war and first declassified in 1975.'),
    lesson: L('23.1', 'Карта идей', 'The map of ideas') },
  { id: 'edvac', lane: 'mach', year: 1945, label: bi('Отчёт об EDVAC', 'The EDVAC report'),
    caption: bi('30 июня 1945 года Джон фон Нейман написал «Первый черновик отчёта об EDVAC», где программа хранится в памяти вместе с данными. Идея выросла в команде, которая строила ENIAC, а архитектуру по имени автора отчёта называют фон-неймановской.', 'On 30 June 1945 John von Neumann wrote the “First Draft of a Report on the EDVAC”, in which the program is kept in memory together with the data. The idea grew in the team that was building ENIAC, and the design is called the von Neumann architecture after the author of the report.'),
    lesson: L('17.1', 'Программа в памяти', 'The program in memory') },
  { id: 'eniac', lane: 'mach', year: 1945, label: bi('ENIAC', 'ENIAC'),
    caption: bi('Электронную машину ENIAC Джон Мокли и Джон Преспер Эккерт строили с 1943 по 1945 год, а публике её показали 15 февраля 1946 года. Электроника сделала её более чем в тысячу раз быстрее прежних машин, но программу для каждой новой задачи задавали проводами и переключателями, и такая перенастройка занимала много дней.', 'The electronic machine ENIAC was built by John Mauchly and J. Presper Eckert from 1943 to 1945 and shown to the public on 15 February 1946. Electronics made it more than a thousand times faster than earlier machines, but the program for each new problem was set up with wires and switches, and such a setup took many days.'),
    lesson: L('17.1', 'Программа в памяти', 'The program in memory') },
  { id: 'baby', lane: 'mach', year: 1948, label: bi('«Бэби»: первая хранимая программа', 'The Baby: the first stored program'),
    caption: bi('21 июня 1948 года в Манчестере машина «Бэби» Фредерика Уильямса, Тома Килберна и Джеффа Тутилла выполнила программу Килберна, записанную в той же памяти, что и данные. Это первая программа, которую машина выполнила из собственной памяти.', 'On 21 June 1948 in Manchester the Baby of Frederic Williams, Tom Kilburn and Geoff Tootill ran Kilburn’s program, kept in the same memory as the data. This is the first program a machine ran from its own memory.'),
    lesson: L('17.1', 'Программа в памяти', 'The program in memory') },
  { id: 'shannon48', lane: 'info', year: 1948, label: bi('Шеннон: теория информации', 'Shannon: information theory'),
    caption: bi('В 1948 году Шеннон опубликовал «Математическую теорию связи»: количество информации измеряется в битах, а у каждого канала есть предел скорости, с которой по нему можно передавать сообщения без ошибок.', 'In 1948 Shannon published “A Mathematical Theory of Communication”: the amount of information is measured in bits, and every channel has a limit on the rate at which messages can be sent over it without errors.'),
    lesson: L('3.7', 'Сколько информации в сообщении', 'How much information a message holds') },
  { id: 'hamming', lane: 'info', year: 1950, label: bi('Хэмминг: исправление ошибок', 'Hamming: correcting errors'),
    caption: bi('В 1950 году Ричард Хэмминг опубликовал коды, которые не только замечают ошибку при передаче, но и исправляют её.', 'In 1950 Richard Hamming published codes that not only notice an error in transmission but also correct it.'),
    lesson: L('3.6', 'Ошибки при передаче', 'Errors in transmission') },
  { id: 'huffman', lane: 'info', year: 1952, label: bi('Хаффман: оптимальный код', 'Huffman: the optimal code'),
    caption: bi('В 1952 году Дэвид Хаффман опубликовал способ строить префиксный код наименьшей средней длины, тот самый, которым вы сжимали тексты в модуле 3.', 'In 1952 David Huffman published a method for building a prefix code of the smallest average length, the one you used to compress texts in module 3.'),
    lesson: L('3.5', 'Сжатие', 'Compression') },
  { id: 'a0', lane: 'lang', year: 1952, label: bi('Хоппер: A-0', 'Hopper: A-0'),
    caption: bi('В 1952 году Грейс Хоппер создала для машины UNIVAC I программу A-0. Она позволяла давать машине команды словами, похожими на английские, а не числами, и уже имела черты нынешних компиляторов.', 'In 1952 Grace Hopper created the program A-0 for the UNIVAC I. It let users give the machine instructions in English-like words instead of numbers and already had features of today’s compilers.'),
    lesson: L('20.3', 'Компилятор и интерпретатор', 'Compiler and interpreter') },
  { id: 'dartmouth', lane: 'alg', year: 1955, label: bi('Дартмут: искусственный интеллект', 'Dartmouth: artificial intelligence'),
    caption: bi('31 августа 1955 года Джон Маккарти, Марвин Мински, Натаниэль Рочестер и Клод Шеннон подписали заявку на двухмесячное исследование искусственного интеллекта, которое десять учёных должны были провести в Дартмуте летом 1956 года.', 'On 31 August 1955 John McCarthy, Marvin Minsky, Nathaniel Rochester and Claude Shannon signed a proposal for a two-month study of artificial intelligence that ten scientists were to carry out at Dartmouth in the summer of 1956.'),
    lesson: L('21.1', 'ИИ как поиск', 'AI as search') },
  { id: 'fortran', lane: 'lang', year: 1957, label: bi('Бэкус: Фортран', 'Backus: Fortran'),
    caption: bi('В 1957 году IBM выпустила Фортран, главным автором которого был Джон Бэкус. Программу записывали формулами, а компилятор переводил её в машинный код, который работал почти так же быстро, как написанный вручную.', 'In 1957 IBM released Fortran, whose primary author was John Backus. A program was written as formulas, and the compiler translated it into machine code that ran nearly as fast as code written by hand.'),
    lesson: L('20.3', 'Компилятор и интерпретатор', 'Compiler and interpreter') },
  { id: 'dijkstra', lane: 'alg', year: 1959, label: bi('Дейкстра: кратчайший путь', 'Dijkstra: the shortest path'),
    caption: bi('В 1959 году Эдсгер Дейкстра опубликовал заметку о двух задачах на графах; решение второй из них, поиск кратчайшего пути, теперь называют алгоритмом Дейкстры.', 'In 1959 Edsger Dijkstra published a note on two problems on graphs; the solution of the second, finding the shortest path, is now called Dijkstra’s algorithm.'),
    lesson: L('12.4', 'Алгоритм Дейкстры', 'Dijkstra’s algorithm') },
  { id: 'lisp', lane: 'lang', year: 1960, label: bi('Маккарти: Лисп', 'McCarthy: Lisp'),
    caption: bi('В 1960 году Джон Маккарти описал Лисп. Программа на нём записывается теми же списками, что и данные, а функции записываются в лямбда-нотации Чёрча.', 'In 1960 John McCarthy described Lisp. A program in it is written as the same lists as the data, and functions are written in Church’s lambda notation.'),
    lesson: L('20.3', 'Компилятор и интерпретатор', 'Compiler and interpreter') },
  { id: 'quicksort', lane: 'alg', year: 1961, label: bi('Хоар: быстрая сортировка', 'Hoare: quicksort'),
    caption: bi('В 1961 году Тони Хоар опубликовал быструю сортировку: опорный элемент делит ряд на две части, и каждая часть сортируется тем же способом.', 'In 1961 Tony Hoare published quicksort: a pivot splits the row into two parts, and each part is sorted the same way.'),
    lesson: L('10.3', 'Быстрая сортировка', 'Quicksort') },
  { id: 'np', lane: 'alg', year: 1971, label: bi('Кук: NP-полнота', 'Cook: NP-completeness'),
    caption: bi('В 1971 году Стивен Кук доказал, что к задаче о выполнимости логической формулы сводится любая задача, решение которой легко проверить. С этого начинается понятие NP-полноты.', 'In 1971 Stephen Cook proved that every problem whose solution is easy to check reduces to the satisfiability of a logical formula. The notion of NP-completeness begins with this.'),
    lesson: L('13.4', 'P, NP и NP-полнота', 'P, NP and NP-completeness') },
  { id: 'publickey', lane: 'alg', year: 1976, label: bi('Диффи и Хеллман: открытый ключ', 'Diffie and Hellman: the public key'),
    caption: bi('В 1976 году Уитфилд Диффи и Мартин Хеллман в статье «Новые направления в криптографии» показали, как двум людям договориться о секретном ключе, переписываясь по открытому каналу.', 'In 1976 Whitfield Diffie and Martin Hellman showed in the paper “New Directions in Cryptography” how two people can agree on a secret key by writing to each other over an open channel.'),
    lesson: L('22.3', 'Шифры и открытый ключ', 'Ciphers and the public key') },
  { id: 'unicode', lane: 'info', year: 1991, label: bi('Unicode 1.0', 'Unicode 1.0'),
    caption: bi('В октябре 1991 года вышел первый том версии 1.0 стандарта Unicode, общей таблицы символов для письменностей мира. Проект начали инженеры Apple и Xerox в конце 1987 года.', 'In October 1991 the first volume of version 1.0 of the Unicode Standard appeared, a common table of characters for the world’s scripts. Engineers of Apple and Xerox started the project at the end of 1987.'),
    lesson: L('3.1', 'Текст: от ASCII к Unicode', 'Text: from ASCII to Unicode') },
  { id: 'bb5', lane: 'comp', year: 2024, label: bi('bbchallenge: BB(5)', 'bbchallenge: BB(5)'),
    caption: bi('2 июля 2024 года участники проекта bbchallenge объявили, что BB(5) = 47 176 870, и их доказательство проверено на компьютере в системе Coq.', 'On 2 July 2024 the participants of the bbchallenge project announced that BB(5) = 47,176,870, and their proof is checked by computer in the Coq system.'),
    lesson: L('15.5', 'Бобёр-трудяга', 'The busy beaver') },
];

export const LINKS: Link[] = [
  { from: 'babbage', to: 'lovelace', what: bi('Лавлейс описала в примечаниях, как программировать аналитическую машину Бэббиджа.', 'Lovelace described in her notes how to program Babbage’s Analytical Engine.'), short: bi('программа для аналитической машины', 'a program for the Analytical Engine') },
  { from: 'hilbert', to: 'church', what: bi('Чёрч ответил на вопрос Гильберта в заметке «A Note on the Entscheidungsproblem».', 'Church answered Hilbert’s question in the note “A Note on the Entscheidungsproblem”.'), short: bi('вопрос Гильберта получил ответ', 'Hilbert’s question got an answer') },
  { from: 'hilbert', to: 'turing', what: bi('Тьюринг вынес вопрос Гильберта в название статьи: «On Computable Numbers, with an Application to the Entscheidungsproblem».', 'Turing put Hilbert’s question into the title of his paper: “On Computable Numbers, with an Application to the Entscheidungsproblem”.'), short: bi('вопрос Гильберта в названии статьи', 'Hilbert’s question in the title') },
  { from: 'godel', to: 'turing', what: bi('Тьюринг подчеркнул, что доказывает не то же, что Гёдель, и показал связь: если бы теорема Гёделя была неверна, проблему разрешения решал бы простой перебор доказательств.', 'Turing stressed that he proves something other than Gödel did and showed the connection: if Gödel’s theorem were false, the decision problem would be solved by simply listing proofs.'), short: bi('сравнение с неполнотой Гёделя', 'a comparison with Gödel’s incompleteness') },
  { from: 'church', to: 'turing', what: bi('В приложении, добавленном 28 августа 1936 года, Тьюринг доказал, что вычислимость по его определению совпадает с лямбда-определимостью Чёрча.', 'In an appendix added on 28 August 1936 Turing proved that computability by his definition coincides with Church’s lambda-definability.'), short: bi('две модели вычисления равносильны', 'two models of computation are equivalent') },
  { from: 'boole', to: 'shannon37', what: bi('Шеннон записал релейные схемы булевой алгеброй, и алгебра логики стала языком проектирования схем.', 'Shannon wrote relay circuits in Boolean algebra, and the algebra of logic became the language of circuit design.'), short: bi('алгебра логики стала языком схем', 'logic became the language of circuits') },
  { from: 'hamming', to: 'shannon48', what: bi('Шеннон привёл в статье 1948 года код из семи символов, найденный методом Хэмминга, за два года до статьи самого Хэмминга.', 'Shannon gave in his 1948 paper a code of seven symbols found by Hamming’s method, two years before Hamming’s own paper.'), short: bi('код Хэмминга в статье Шеннона', 'Hamming’s code in Shannon’s paper') },
  { from: 'eniac', to: 'edvac', what: bi('Отчёт об EDVAC описал следующую машину команды ENIAC, которая хранит программу в памяти, а не в проводах.', 'The EDVAC report described the next machine of the ENIAC team, which keeps the program in memory rather than in wires.'), short: bi('следующая машина команды ENIAC', 'the next machine of the ENIAC team') },
  { from: 'edvac', to: 'baby', what: bi('Хранить программу в памяти вместе с данными предлагал отчёт об EDVAC, а первой так выполнила программу «Бэби».', 'Keeping the program in memory together with the data was proposed by the EDVAC report, and the Baby was the first to run a program that way.'), short: bi('программа в памяти вместе с данными', 'the program in memory with the data') },
  { from: 'church', to: 'lisp', what: bi('Маккарти взял для записи функций в Лиспе лямбда-нотацию Чёрча.', 'McCarthy took Church’s lambda notation for writing functions in Lisp.'), short: bi('лямбда-нотация для функций', 'lambda notation for functions') },
  { from: 'turing', to: 'bb5', what: bi('Бобры-трудяги — это машины Тьюринга: BB(n) — наибольшее число шагов остановившейся машины Тьюринга с n состояниями.', 'Busy beavers are Turing machines: BB(n) is the largest number of steps of a halting Turing machine with n states.'), short: bi('бобры — это машины Тьюринга', 'busy beavers are Turing machines') },
  { from: 'shannon48', to: 'dartmouth', what: bi('Шеннон был одним из четырёх авторов заявки на Дартмутский семинар.', 'Shannon was one of the four authors of the Dartmouth proposal.'), short: bi('Шеннон среди авторов заявки', 'Shannon among the authors') },
];

export const LANES: { id: Lane | 'all'; label: Bi }[] = [
  { id: 'mach', label: bi('машины', 'machines') },
  { id: 'info', label: bi('информация', 'information') },
  { id: 'comp', label: bi('вычислимость', 'computability') },
  { id: 'alg', label: bi('алгоритмы', 'algorithms') },
  { id: 'lang', label: bi('языки', 'languages') },
  { id: 'all', label: bi('все линии', 'all lines') },
];

const OUTRO: Record<Lane | 'all', Bi> = {
  mach: bi('Линия машин показывает, что у вопроса о первом компьютере нет одного ответа. Z3 был программируемым, но релейным; Colossus был электронным, но служил одной задаче и долго оставался секретом; ENIAC был электронным и гораздо более гибким, но программу в него вводили проводами; первую программу из собственной памяти выполнила «Бэби».', 'The line of machines shows that the question of the first computer has no single answer. The Z3 was programmable but built of relays; Colossus was electronic but served one task and long stayed secret; ENIAC was electronic and far more flexible, but its program was entered with wires; the first program run from a machine’s own memory was run by the Baby.'),
  info: bi('Линия информации ведёт от двоичной записи Лейбница через алгебру Буля к схемам Шеннона, а от теории информации к кодам, которые сжимают данные и исправляют ошибки, и к общей таблице символов.', 'The line of information leads from Leibniz’s binary notation through Boole’s algebra to Shannon’s circuits, and from information theory to codes that compress data and correct errors, and to a common table of characters.'),
  comp: bi('Линия вычислимости начинается с вопроса Гильберта. Гёдель, Чёрч и Тьюринг ответили на него пределами формальных систем и вычислений, а доказательство BB(5) показывает, как далеко за эти пределы удаётся заглянуть сегодня.', 'The line of computability starts with Hilbert’s question. Gödel, Church and Turing answered it with the limits of formal systems and of computation, and the proof of BB(5) shows how far beyond those limits one can look today.'),
  alg: bi('Линия алгоритмов собирает приёмы и классы задач, которые вы писали и сравнивали в модулях 10–13, 21 и 22: от кратчайшего пути и быстрой сортировки до NP-полноты и открытого ключа.', 'The line of algorithms gathers the techniques and classes of problems you wrote and compared in modules 10–13, 21 and 22: from the shortest path and quicksort to NP-completeness and the public key.'),
  lang: bi('Линия языков показывает, как программа становилась текстом для человека: от таблицы Лавлейс через A-0 и Фортран к Лиспу, где программа записана как данные.', 'The line of languages shows how a program became a text for people: from Lovelace’s table through A-0 and Fortran to Lisp, where the program is written as data.'),
  all: bi('Все пять линий вместе показывают, что идеи курса росли не по одной: двоичная запись, логика, машины и языки встретились в середине XX века, и с тех пор каждая новая область опирается на несколько старых.', 'All five lines together show that the ideas of the course did not grow one at a time: binary notation, logic, machines and languages met in the middle of the 20th century, and since then each new field has rested on several older ones.'),
};

export interface MapState {
  line: Lane | 'all';
  lit: string[];
  now: string | null;
  /** Links that appear in this step. */
  fresh: string[];
  end: boolean;
}

export const linkId = (l: Link) => `e:${l.from}>${l.to}`;
const byId = new Map(IDEAS.map((i) => [i.id, i]));
/** The order of the dots on the line of time. */
export const ORDER = IDEAS.map((i) => i.id);

/** The links of `id` to ideas that are already lit (also used by the test). */
export function linksTo(id: string, lit: Set<string>): Link[] {
  return LINKS.filter((l) => (l.to === id && lit.has(l.from)) || (l.from === id && lit.has(l.to)));
}

export function mapRun(p: Params): Frame<MapState>[] {
  const line = (String(p.line ?? 'mach') as Lane | 'all');
  const own = IDEAS.filter((i) => line === 'all' || i.lane === line);
  const lit = new Set<string>();
  const frames: Frame<MapState>[] = [];
  own.forEach((idea) => {
    // Earlier ideas of other lines that this idea is connected to light up with it.
    const ctx = LINKS.flatMap((l) => (l.to === idea.id ? [l.from] : l.from === idea.id ? [l.to] : []))
      .filter((o) => !lit.has(o) && ORDER.indexOf(o) < ORDER.indexOf(idea.id));
    ctx.forEach((o) => lit.add(o));
    lit.add(idea.id);
    const fresh = linksTo(idea.id, lit);
    const caption = fresh.length
      ? bi(`${idea.caption.ru} ${fresh.map((l) => `Стрелка: ${l.what.ru}`).join(' ')}`, `${idea.caption.en} ${fresh.map((l) => `Arrow: ${l.what.en}`).join(' ')}`)
      : idea.caption;
    frames.push({ id: `n-${idea.id}`, focus: idea.id, caption, state: { line, lit: [...lit], now: idea.id, fresh: fresh.map(linkId), end: false } });
  });
  frames.push({ id: `end-${line}`, caption: OUTRO[line], state: { line, lit: [...lit], now: null, fresh: [], end: true } });
  return frames;
}

const LANE_NAME: Record<Lane, Bi> = { info: bi('информация', 'information'), comp: bi('вычислимость', 'computability'), mach: bi('машины', 'machines'), alg: bi('алгоритмы', 'algorithms'), lang: bi('языки', 'languages') };

const cards: Record<string, Card> = {};
for (const i of IDEAS) cards[i.id] = { title: bi(`${i.year}. ${i.label.ru}`, `${i.year}. ${i.label.en}`), what: i.caption, who: bi(`${i.lesson.ru} Линия: ${LANE_NAME[i.lane].ru}.`, `${i.lesson.en} Line: ${LANE_NAME[i.lane].en}.`), whoLabel: bi('Где в курсе', 'Where in the course') };
for (const l of LINKS) {
  const a = byId.get(l.from)!, b = byId.get(l.to)!;
  cards[linkId(l)] = { title: bi(`${a.label.ru} → ${b.label.ru}`, `${a.label.en} → ${b.label.en}`), what: l.what, who: bi(`${a.lesson.ru} ${b.lesson.ru}`, `${a.lesson.en} ${b.lesson.en}`), whoLabel: bi('Где в курсе', 'Where in the course') };
}

interface Geo { w: number; dotX: number; labX: number; y0: number; dy: number; arcMax: number }
const geo = (narrow: boolean): Geo => (narrow ? { w: 380, dotX: 86, labX: 98, y0: 22, dy: 25, arcMax: 74 } : { w: 900, dotX: 196, labX: 212, y0: 24, dy: 26, arcMax: 180 });

export const ideaMapScene: Scene<MapState> = {
  id: 'csintro.ideamap',
  title: bi('Карта идей', 'The map of ideas'),
  summary: bi('Ось времени от Лейбница до доказательства BB(5): двадцать восемь идей курса, раскрашенных по пяти линиям, и стрелки, по которым одна идея перешла в другую. Линия загорается по шагам, а каждая точка и стрелка открывает карточку с уроком курса.', 'A line of time from Leibniz to the proof of BB(5): twenty-eight ideas of the course coloured by five lines, and arrows along which one idea passed into another. A line lights up step by step, and every dot and arrow opens a card with the lesson of the course.'),
  legend: [
    { cls: 'sw-m23-mach', text: bi('машины', 'machines') },
    { cls: 'sw-m23-info', text: bi('информация', 'information') },
    { cls: 'sw-m23-comp', text: bi('вычислимость', 'computability') },
    { cls: 'sw-m23-alg', text: bi('алгоритмы', 'algorithms') },
    { cls: 'sw-m23-lang', text: bi('языки', 'languages') },
  ],
  knobs: [{ id: 'line', label: bi('Какую линию идей показать', 'Which line of ideas to show'), kind: 'choice', default: 'mach', options: LANES.map((l) => ({ id: l.id, label: l.label })) }],
  asks: [{
    id: 'first-stored',
    prompt: bi('На карте уже Z3, Colossus, ENIAC и отчёт об EDVAC. Какая машина первой выполнит программу, записанную в её собственной памяти?', 'The map already shows the Z3, Colossus, ENIAC and the EDVAC report. Which machine will be the first to run a program kept in its own memory?'),
    options: [
      { id: 'next', text: bi('ни одна из них: это сделает следующая машина на линии', 'none of them: the next machine on the line will') },
      { id: 'z3', text: bi('Z3', 'the Z3') },
      { id: 'eniac', text: bi('ENIAC', 'ENIAC') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 'n-baby',
    resolve: () => 'next',
    why: bi('Z3 читал программу с ленты, Colossus служил одной задаче, ENIAC настраивали проводами, а отчёт об EDVAC машиной не был. Первой программу из собственной памяти выполнила «Бэби» в 1948 году.', 'The Z3 read its program from a tape, Colossus served one task, ENIAC was set up with wires, and the EDVAC report was not a machine. The first program run from a machine’s own memory was run by the Baby in 1948.'),
  }],
  cards,
  size: (narrow) => ({ w: geo(narrow).w, h: geo(narrow).y0 * 2 + (IDEAS.length - 1) * geo(narrow).dy }),
  run: (p) => mapRun(p),
  draw(g, f, v) {
    const G = geo(v.narrow);
    const st = f.state;
    const lit = new Set(st.lit);
    const yOf = (id: string) => G.y0 + ORDER.indexOf(id) * G.dy;
    // The axis of time.
    g.append(s('line', { x1: G.dotX, y1: G.y0 - 10, x2: G.dotX, y2: G.y0 + (IDEAS.length - 1) * G.dy + 10, class: 'm23-tick' }));
    // Arrows: an arc on the left of the axis from one dot to the other, with a head at the target.
    for (const l of LINKS) {
      if (!lit.has(l.from) || !lit.has(l.to)) continue;
      const y1 = yOf(l.from), y2 = yOf(l.to);
      const k = Math.min(G.arcMax, 16 + Math.abs(y2 - y1) * 0.42);
      const x = G.dotX - 9;
      const isNew = st.fresh.includes(linkId(l));
      const dir = y2 > y1 ? -1 : 1;
      g.append(el(linkId(l), ideaMapScene, '',
        path(`M${x} ${y1} C${x - k} ${y1} ${x - k} ${y2} ${x} ${y2}`, isNew ? 'beam' : 'wire-thin'),
        path(`M${x} ${y2} l-7 ${dir * 4} l1 ${-dir * 6} Z`, isNew ? 'm23-arrow-new' : 'm23-arrow')));
    }
    for (const i of IDEAS) {
      const y = yOf(i.id);
      const on = lit.has(i.id);
      const label = `${i.year} · ${t(i.label)}`;
      g.append(el(i.id, ideaMapScene, '',
        st.now === i.id ? s('circle', { cx: G.dotX, cy: y, r: 11, class: 'm23-now' }) : null,
        s('circle', { cx: G.dotX, cy: y, r: 6.5, class: `m23-dot ${on ? `m23-${i.lane}` : 'm23-off'}` }),
        text(G.labX, y + 4, label, `${v.narrow ? 'dx-small ' : ''}${on ? '' : 'dx-muted'}${st.now === i.id && !v.narrow ? ' dx-big' : ''}`)));
    }
    // On a wide screen the arrows of this step say in a few words what passed along them, next to the idea that received it.
    if (!v.narrow && st.now) {
      const fresh = LINKS.filter((l) => st.fresh.includes(linkId(l)));
      fresh.forEach((l, k) => {
        const at = yOf(l.to === st.now ? l.to : l.from);
        g.append(el(linkId(l), ideaMapScene, '', text(G.labX + 380, at + 4 + k * 15, `← ${t(byId.get(l.from)!.label).split(':')[0]}: ${t(l.short)}`, 'dx-small m23-note')));
      });
    }
  },
  delta: (_a, _n, c) => (c.kind === 'param' ? bi('Показана другая линия: её идеи загораются по порядку времени, а вместе с ними загораются идеи других линий, с которыми они связаны стрелками.', 'Another line is shown: its ideas light up in the order of time, and with them light up the ideas of other lines they are connected to by arrows.') : null),
  done: bi('Выберите другую линию идей и пройдите её: стрелки между линиями показывают, где одна область взяла идею у другой. Щелчок по точке или стрелке открывает карточку с уроком курса.', 'Choose another line of ideas and walk through it: the arrows between lines show where one field took an idea from another. A click on a dot or an arrow opens a card with the lesson of the course.'),
};
