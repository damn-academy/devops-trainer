// Lessons of module 2 «Биты и числа» (plan: foundations/intro/COURSE-PLAN.ru.md,
// module 2): the bit, positional and binary notation with Leibniz, the
// hexadecimal notation, addition and overflow with Ariane 5, two's
// complement, bitwise operations (plus), the weather station lab and the
// final lesson.
//
// Facts checked against primary sources (log: foundations/intro/build/log-w1b.md):
// Leibniz's «Explication de l'Arithmétique Binaire», Mémoires de l'Académie
// royale des sciences, année 1703, pp. 85–89 (scan on HAL): the table of
// numbers from 0 to 32, Bouvet's letter of November 1701 with the figure of
// Fohy; the manuscript «De progressione dyadica» of 15 March 1679 (BibNum);
// the Ariane 501 Inquiry Board report of 19 July 1996 (flight on 4 June 1996,
// H0 + 37 s, the conversion of BH from 64-bit floating point to a 16-bit
// signed integer, not protected, the code shared with Ariane 4).

import { bi } from '../../../core/i18n';
import type { Lesson, Section, SourceLink } from '../../../core/types';
import { both, S } from '../sources';
import { code, history, howto, quiz, text } from '../shared';
import { FINAL, Q21, Q22, Q23, Q24, Q25, Q26 } from './quiz';
import { COLOR, HEX_PLAY, LAB, LEIBNIZ, PACK, POW, REG8, TWOS, UNPACK } from './tasks';

const s = (title: string, url: string): SourceLink => ({ title, url });
const SRC = {
  leibniz: s('Leibniz G. W. Explication de l’arithmétique binaire (Mémoires de l’Académie royale des sciences, année 1703, pp. 85–89), scan on HAL', 'https://hal.science/ads-00104781'),
  bibnum: s('Serra Y. Le manuscrit «De progressione dyadica» de Leibniz (BibNum)', 'https://journals.openedition.org/bibnum/553'),
  ariane: s('ARIANE 5 Flight 501 Failure. Report by the Inquiry Board (19 July 1996)', 'https://www-users.cse.umn.edu/~arnold/disasters/ariane5rep.html'),
  numeric: s('Python documentation: Numeric Types — int, float, complex', 'https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex'),
  bitwise: s('Python documentation: Bitwise Operations on Integer Types', 'https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types'),
  bitLength: s('Python documentation: int.bit_length()', 'https://docs.python.org/3/library/stdtypes.html#int.bit_length'),
  hexFn: s('Python documentation: hex(), bin(), int()', 'https://docs.python.org/3/library/functions.html#hex'),
  sedgewickData: s('Sedgewick R., Wayne K. Computer Science: An Interdisciplinary Approach, 6.1 Data Representations', 'https://introcs.cs.princeton.edu/java/61data/'),
};

const ex = (id: string, explainer: string, howtoText: [string, string], params?: Record<string, number | boolean | string>, step: Section['step'] = 'look'): Section =>
  ({ id, kind: 'explainer', step, explainer, howto: bi(...howtoText), ...(params ? { params } : {}) });
const inQuiz = (id: string, items: string[], step: Section['step'] = 'try'): Section => ({ id, kind: 'quiz', step, items });

// ── 2.1 ──

const bit: Lesson = {
  id: 'csintro.bit',
  block: 'csintro',
  title: bi('Бит: два состояния', 'The bit: two states'),
  summary: bi(
    'Сколько разных сообщений можно передать сигналом, который знает только «есть» и «нет»? Урок вводит бит и байт и показывает, почему каждый новый бит удваивает число комбинаций.',
    'How many different messages can a signal that knows only “on” and “off” carry? The lesson introduces the bit and the byte and shows why each new bit doubles the number of combinations.',
  ),
  introduces: ['csintro.bit', 'csintro.byte'],
  uses: ['csintro.program', 'csintro.print', 'csintro.computation'],
  tier: 'core',
  minutes: 25,
  sources: both(SRC.sedgewickData, S.pythonIntro),
  sections: [
    text('situation',
      'Метеостанция на горе над Брегенцем раз в минуту передаёт в город температуру. Радиоканал у неё старый и умеет различать только два состояния: в каждый короткий отрезок времени сигнал либо есть, либо его нет. Инженеру нужно решить, сколько таких отрезков отвести на одно измерение. Если отвести мало, некоторые температуры передать будет нечем; если много, канал будет занят зря.\n\nЧтобы ответить, сначала посчитаем, сколько разных сообщений можно составить из нескольких «есть» и «нет». Для этого не нужна радиостанция: хватит ряда ламп, каждая из которых горит или не горит.',
      'A weather station on the mountain above Bregenz sends the temperature down to the town once a minute. Its radio channel is old and can tell only two states apart: in each short interval of time the signal is either there or not. The engineer has to decide how many such intervals to give to one measurement. Too few, and some temperatures will have no way to be sent; too many, and the channel will be busy for nothing.\n\nTo answer, let us first count how many different messages can be made of a few “on”s and “off”s. No radio is needed for that: a row of lamps, each either lit or dark, is enough.',
      'hook'),
    ex('lamps', 'csintro.lamps', [
      'Щёлкайте выключатели под схемой и следите за счётчиком: он считает, сколько разных комбинаций горящих и погашенных ламп вы уже видели. Найдите все комбинации для одной лампы, потом ручкой «Число ламп в ряду» добавьте вторую и третью и снова найдите все. Таблица справа показывает, сколько комбинаций у ряда любой длины. Перед восьмой лампой схема спросит, сколько комбинаций будет у ряда из восьми ламп.',
      'Flip the switches under the diagram and watch the counter: it counts how many different combinations of lit and dark lamps you have already seen. Find all combinations for one lamp, then use the Number of lamps in the row knob to add a second and a third lamp and find them all again. The table on the right shows how many combinations a row of any length has. Before the eighth lamp the diagram will ask how many combinations a row of eight lamps has.',
    ]),
    text('bit',
      'Одна лампа даёт два варианта, две лампы дают четыре варианта, а три лампы дают восемь. Каждая новая лампа удваивает число комбинаций, потому что любую прежнюю комбинацию можно повторить дважды: с погашенной новой лампой и с горящей. Поэтому у ряда из n ламп 2ⁿ комбинаций: два, умноженное само на себя n раз.\n\nВыбор одного из двух состояний и есть наименьшая порция информации. Её называют **битом**, от английского binary digit, «двоичная цифра». Два состояния бита принято записывать цифрами 0 и 1, и тогда ряд ламп превращается в строку из нулей и единиц: три лампы, из которых горят первая и третья, записываются как 101.\n\nБиты удобно считать группами по восемь. Такая группа называется **байтом**, и у неё 2⁸ = 256 комбинаций. В современных компьютерах байт — наименьшая порция памяти, у которой есть собственный номер, поэтому размеры файлов и памяти измеряют в байтах.',
      'One lamp gives two possibilities, two lamps give four, three give eight. Each new lamp doubles the number of combinations, because any earlier combination can be repeated twice: with the new lamp dark and with it lit. So a row of n lamps has 2ⁿ combinations: two multiplied by itself n times.\n\nA choice of one of two states is the smallest portion of information. It is called a **bit**, from binary digit. The two states of a bit are usually written with the digits 0 and 1, and then a row of lamps turns into a string of zeros and ones: three lamps of which the first and the third are lit are written as 101.\n\nBits are convenient to count in groups of eight. Such a group is called a **byte**, and it has 2⁸ = 256 combinations. In modern computers a byte is the smallest portion of memory that has its own number, so the sizes of files and memory are measured in bytes.'),
    text('why-two',
      'Почему компьютер считает двумя состояниями, а не десятью, как мы? Электрическое напряжение в проводе никогда не бывает точно таким, как задумано: его искажают помехи, нагрев, длина провода. Отличить «высокое» напряжение от «низкого» легко даже при сильных помехах, а различить десять уровней надёжно гораздо труднее. Это упрощение: как на самом деле устроены сигналы в схемах, подробно разбирает курс архитектуры компьютеров. Для нас важен вывод: два состояния выбирают ради надёжности, а любое большее число вариантов набирают из нескольких битов.',
      'Why does a computer count with two states rather than ten, as we do? The voltage in a wire is never exactly what was intended: it is distorted by noise, heat and the length of the wire. Telling a “high” voltage from a “low” one is easy even with strong noise, and telling ten levels apart reliably is much harder. This is a simplification: how signals in circuits really work is covered in detail by the computer architecture course. What matters for us is the conclusion: two states are chosen for reliability, and any larger number of possibilities is made of several bits.'),
    text('how-many',
      'Теперь можно ответить инженеру метеостанции. Чтобы у каждого из N сообщений был свой код, нужно столько битов n, чтобы 2ⁿ было не меньше N. Для 26 букв четырёх битов мало, ведь 2⁴ = 16, а пяти хватает: 2⁵ = 32. Ответьте на три таких вопроса.',
      'Now we can answer the weather station’s engineer. For each of N messages to have its own code, you need a number of bits n such that 2ⁿ is at least N. For 26 letters four bits are too few, since 2⁴ = 16, and five are enough: 2⁵ = 32. Answer three such questions.',
      'practice'),
    inQuiz('count', Q21.map((q) => q.id), 'practice'),
    code('pow', POW, { step: 'practice' }),
  ],
};

// ── 2.2 ──

const LEIBNIZ_HISTORY = history(
  'leibniz',
  bi('Откуда это взялось: Лейбниц', 'Where it came from: Leibniz'),
  bi(
    'Готфрид Вильгельм Лейбниц описал двоичную запись в рукописи 1679 года, а в 1703 году опубликовал её в мемуарах Парижской академии наук вместе с таблицей чисел от 0 до 32. Сходство с гексаграммами «Книги перемен» он увидел позже и считал его подтверждением, а не источником своей системы.',
    'Gottfried Wilhelm Leibniz described binary notation in a manuscript of 1679 and published it in 1703 in the memoirs of the Paris Academy of Sciences, with a table of the numbers from 0 to 32. He saw the likeness to the hexagrams of the Book of Changes later and took it as a confirmation, not as the source of his system.',
  ),
  bi(
    'Немецкий философ и математик Готфрид Вильгельм Лейбниц искал простейшие основания счёта и в рукописи «De progressione dyadica», датированной 15 марта 1679 года, записал числа по основанию два. Он перевёл в эту запись первые сто чисел и умножал их столбиком. Рукопись тогда не напечатали, и она до сих пор хранится в библиотеке Ганновера.\n\nВ 1701 году Лейбниц рассказал о своём способе счёта иезуиту Жоашену Буве, который жил в Пекине и изучал китайскую классику. Буве узнал в двоичных числах ключ к фигурам Фу Си: гексаграммы «Книги перемен» составлены из целых и прерванных черт, и если целую черту прочитать как 1, а прерванную как 0, шестьдесят четыре фигуры встают по порядку чисел от 0 до 63. В письме, отправленном в ноябре 1701 года, Буве прислал Лейбницу схему всех шестидесяти четырёх фигур.\n\nВ 1703 году Лейбниц опубликовал в мемуарах Парижской академии наук статью «Explication de l’Arithmétique Binaire», «Объяснение двоичной арифметики, которая пользуется только знаками 0 и 1, с замечаниями о её пользе и о том, что она открывает смысл древних китайских фигур Фу Си». В статье есть «Таблица чисел» от 0 до 32, примеры сложения, вычитания, умножения и деления, а сам Лейбниц пишет, что пользуется этой записью уже несколько лет. Из этого следует, что фигуры Фу Си были для Лейбница подтверждением, а не источником: его рукопись на двадцать с лишним лет старше письма Буве.\n\nЛейбниц не предлагал заменить десятичный счёт двоичным: он писал, что десятичная запись короче и привычнее. Ценность двоичной он видел в другом: числа сведены к простейшим началам, 0 и 1, и в столбцах таблицы видны правильные повторы. Как раз эти повторы вы и увидите, когда напечатаете его таблицу своей программой. Скан статьи, страницы 85–89 тома за 1703 год, открыт в архиве HAL (ссылка в источниках урока).',
    'The German philosopher and mathematician Gottfried Wilhelm Leibniz was looking for the simplest foundations of counting, and in the manuscript «De progressione dyadica», dated 15 March 1679, he wrote numbers in base two. He converted the first hundred numbers into this notation and multiplied them in columns. The manuscript was not printed at the time, and it is still kept in the library of Hanover.\n\nIn 1701 Leibniz told the Jesuit Joachim Bouvet, who lived in Beijing and studied the Chinese classics, about his way of counting. Bouvet recognised in the binary numbers the key to the figures of Fu Xi: the hexagrams of the Book of Changes are made of whole and broken lines, and if a whole line is read as 1 and a broken one as 0, the sixty-four figures fall into the order of the numbers from 0 to 63. In a letter of November 1701, Bouvet sent Leibniz a diagram of all sixty-four figures.\n\nIn 1703 Leibniz published in the memoirs of the Paris Academy of Sciences the paper «Explication de l’Arithmétique Binaire», “An explanation of binary arithmetic, which uses only the characters 0 and 1, with remarks on its usefulness and on how it gives the meaning of the ancient Chinese figures of Fu Xi”. The paper has a “Table of numbers” from 0 to 32 and examples of addition, subtraction, multiplication and division, and Leibniz himself writes that he has used this notation for several years. It follows that the figures of Fu Xi were a confirmation for Leibniz, not a source: his manuscript is more than twenty years older than Bouvet’s letter.\n\nLeibniz did not propose to replace decimal counting with binary: he wrote that decimal notation is shorter and more familiar. He saw the value of binary elsewhere: numbers are reduced to the simplest beginnings, 0 and 1, and the columns of the table show regular repetitions. You will see these same repetitions when you print his table with your own program. A scan of the paper, pages 85–89 of the volume for 1703, is open in the HAL archive (the link is in the lesson’s sources).',
  ),
);

const binary: Lesson = {
  id: 'csintro.binary',
  block: 'csintro',
  title: bi('Позиционная запись и двоичные числа', 'Positional notation and binary numbers'),
  summary: bi(
    'Почему в записи 101 цифра 1 стоит то сто, то единицу? Урок разбирает позиционную запись на колёсах одометра, переводит числа в двоичную запись и обратно и печатает таблицу Лейбница 1703 года.',
    'Why is the digit 1 in 101 worth a hundred in one place and one in another? The lesson takes positional notation apart on the wheels of an odometer, converts numbers into binary and back, and prints Leibniz’s table of 1703.',
  ),
  introduces: ['csintro.positional-notation', 'csintro.binary', 'csintro.unsigned-range'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.program', 'csintro.print'],
  tier: 'core',
  minutes: 35,
  sources: both(SRC.leibniz, SRC.bibnum, SRC.sedgewickData, SRC.hexFn),
  sections: [
    text('situation',
      'Инженер метеостанции решил передавать температуру несколькими битами, и теперь ему нужно правило, по которому комбинация битов означает число. Можно было бы составить таблицу «комбинация — температура» на все случаи, но с восемью битами в ней было бы 256 строк, и таблицу пришлось бы хранить и на горе, и в городе. Есть способ лучше, и он нам давно знаком: так устроены обычные десятичные числа. Посмотрим на них внимательно, а потом оставим на каждом колесе всего две цифры.',
      'The weather station’s engineer has decided to send the temperature with several bits, and now he needs a rule by which a combination of bits means a number. One could make a table “combination — temperature” for every case, but with eight bits it would have 256 rows, and the table would have to be kept both on the mountain and in the town. There is a better way, and we have long known it: this is how ordinary decimal numbers work. Let us look at them closely and then leave only two digits on each wheel.',
      'hook'),
    ex('odometer', 'csintro.odometer', [
      'Сначала оставьте основание 10 и нажимайте «Прибавить 1», пока младшее колесо не пройдёт 9: шаги покажут, как оно возвращается к нулю и поворачивает соседнее. Потом переключите основание на «2 цифры» и прибавляйте единицу снова: перенос теперь уходит влево после каждой единицы. Под колёсами написаны их веса, а строка внизу складывает цифры, умноженные на веса. Ручка «Число на счётчике» сразу ставит любое число от 0 до 255.',
      'First keep base 10 and press Add 1 until the lowest wheel passes 9: the steps show how it goes back to zero and turns its neighbour. Then switch the base to “2 digits” and add one again: the carry now goes left after every one. The weights of the wheels are written under them, and the line at the bottom adds up the digits multiplied by the weights. The Number on the counter knob sets any number from 0 to 255 at once.',
    ], { base: '10' }),
    text('positional',
      'В десятичной записи 305 тройка означает не три, а три сотни, потому что стоит на третьем месте справа. Вклад цифры зависит от её места, и такую запись называют **позиционной**. У каждого места есть вес, и вес каждого следующего места слева в основание раз больше: для основания 10 это 1, 10, 100, 1000. Значение числа — сумма цифр, умноженных на веса: 3 · 100 + 0 · 10 + 5 · 1 = 305. Когда колесо одометра проходит последнюю цифру, оно возвращается к нулю и прибавляет единицу соседу слева: десять единиц младшего места стоят одну единицу следующего места.\n\nВ основании 2 на колесе только цифры 0 и 1, а веса мест — степени двойки: 1, 2, 4, 8, 16 и так далее. Это и есть **двоичная запись**, и цифры в ней — те самые биты. Запись 1011 означает 1 · 8 + 0 · 4 + 1 · 2 + 1 · 1 = 11. Чтобы перевести число из двоичной записи в десятичную, сложите веса тех мест, где стоит единица.\n\nОбратный перевод делается делением на два. Разделите число на 2: остаток, 0 или 1, — это младшая цифра. Частное снова разделите на 2, и остаток даст следующую цифру. Повторяйте, пока частное не станет нулём, а потом прочитайте остатки снизу вверх. Для 11 получится 11 = 2 · 5 + 1, 5 = 2 · 2 + 1, 2 = 2 · 1 + 0, 1 = 2 · 0 + 1, и снизу вверх это 1011.\n\nИз n битов без знака можно записать числа от 0 до 2ⁿ − 1: комбинаций 2ⁿ, а начинаем мы с нуля. Это **диапазон беззнаковых чисел** n битов. Байт хранит числа от 0 до 255, а шесть битов хранят числа от 0 до 63.',
      'In the decimal 305 the three means not three but three hundred, because it stands in the third place from the right. A digit’s contribution depends on its place, and such notation is called **positional**. Each place has a weight, and each next place to the left weighs the base times more: for base 10 these are 1, 10, 100, 1000. The value of a number is the sum of the digits multiplied by the weights: 3 · 100 + 0 · 10 + 5 · 1 = 305. When a wheel of the odometer passes its last digit, it goes back to zero and adds one to its left neighbour: ten units of the lower place are worth one unit of the next.\n\nIn base 2 a wheel has only the digits 0 and 1, and the weights of the places are powers of two: 1, 2, 4, 8, 16 and so on. This is **binary notation**, and its digits are those very bits. The notation 1011 means 1 · 8 + 0 · 4 + 1 · 2 + 1 · 1 = 11. To convert a number from binary to decimal, add the weights of the places that hold a one.\n\nThe conversion back is done by dividing by two. Divide the number by 2: the remainder, 0 or 1, is the lowest digit. Divide the quotient by 2 again, and the remainder gives the next digit. Repeat until the quotient becomes zero, and then read the remainders from the bottom up. For 11 you get 11 = 2 · 5 + 1, 5 = 2 · 2 + 1, 2 = 2 · 1 + 0, 1 = 2 · 0 + 1, and from the bottom up this is 1011.\n\nWith n bits without a sign you can write the numbers from 0 to 2ⁿ − 1: there are 2ⁿ combinations, and we start from zero. This is the **unsigned range** of n bits. A byte holds the numbers from 0 to 255, and six bits hold the numbers from 0 to 63.'),
    inQuiz('convert', Q22.map((q) => q.id)),
    ...LEIBNIZ_HISTORY,
    code('leibniz-table', LEIBNIZ, { step: 'practice' }),
    text('after-leibniz',
      'Посмотрите на столбцы вашей таблицы сверху вниз. Младший столбец чередует 0 и 1, следующий столбец повторяет 0011, а третий повторяет 00001111, так что каждый столбец повторяет свой рисунок вдвое реже соседа справа. Лейбниц заметил эти повторы и писал, что по ним таблицу можно продолжать без вычислений. Это та же механика, что у одометра: колесо веса 4 поворачивается вдвое реже колеса веса 2.',
      'Look at the columns of your table from top to bottom. The lowest column alternates 0 and 1, the next one repeats 0011 and the third repeats 00001111, so each column repeats its pattern half as often as its right neighbour. Leibniz noticed these repetitions and wrote that they let you continue the table without calculating. It is the same mechanism as the odometer’s: the wheel of weight 4 turns half as often as the wheel of weight 2.',
      'review'),
  ],
};

// ── 2.3 ──

const hex: Lesson = {
  id: 'csintro.hex',
  block: 'csintro',
  title: bi('Шестнадцатеричная запись', 'Hexadecimal notation'),
  summary: bi(
    'Двоичные числа длинные, и люди в них ошибаются. Урок показывает, как основание 16 записывает каждые четыре бита одной цифрой, и учит читать цвет `#1E90FF` как три байта.',
    'Binary numbers are long, and people make mistakes in them. The lesson shows how base 16 writes every four bits as one digit and teaches you to read the colour `#1E90FF` as three bytes.',
  ),
  introduces: ['csintro.hexadecimal'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.positional-notation', 'csintro.binary', 'csintro.unsigned-range', 'csintro.print'],
  tier: 'core',
  minutes: 20,
  sources: both(SRC.hexFn, SRC.numeric, SRC.sedgewickData),
  sections: [
    text('situation',
      'Программист метеостанции записывает в журнал байты, которые пришли по радио. Строка 10110110 11100101 00011110 легко читается машиной, но человек путается уже на третьем байте: пропускает цифру, переставляет две соседние. Ему нужна запись короче двоичной, которая при этом переводится в биты без вычислений, и такую запись дают колёса одометра с шестнадцатью цифрами.',
      'The weather station’s programmer writes into the log the bytes that came over the radio. The line 10110110 11100101 00011110 is easy for a machine, but a person gets lost by the third byte, skipping a digit or swapping two neighbouring ones. The programmer needs a notation shorter than binary that still turns into bits without calculation, and odometer wheels with sixteen digits provide it.',
      'hook'),
    ex('odometer', 'csintro.odometer', [
      'Основание уже стоит на 16, а под каждым колесом горят четыре лампы. Прибавляйте единицу и смотрите, как цифры после 9 продолжаются буквами A, B, C, D, E, F, а лампы под колесом перебирают все свои комбинации. Колесо поворачивает соседа, когда его лампы проходят 1111. Ручка «Число на счётчике» ставит любое число от 0 до 255; переключите основание на 2 и сравните лампы с двоичными колёсами.',
      'The base is already set to 16, and four lamps glow under each wheel. Add one and watch how the digits after 9 go on as the letters A, B, C, D, E, F, while the lamps under the wheel run through all their combinations. A wheel turns its neighbour when its lamps pass 1111. The Number on the counter knob sets any number from 0 to 255; switch the base to 2 and compare the lamps with the binary wheels.',
    ], { base: '16', group: true }),
    text('hex',
      'В **шестнадцатеричной записи** основание 16, веса мест — 1, 16, 256, 4096, а цифр шестнадцать: после 0–9 идут буквы A, B, C, D, E и F, которые означают числа от 10 до 15. Запись C8 означает 12 · 16 + 8 = 200.\n\nГлавное удобство в том, что 16 = 2⁴: шестнадцать цифр — это все комбинации четырёх битов. Поэтому двоичная запись переводится в шестнадцатеричную без вычислений: разбейте биты на группы по четыре справа налево и замените каждую группу её цифрой. 1011 0110 становится B6, а байт всегда записывается двумя шестнадцатеричными цифрами. Обратный перевод так же прост: каждая цифра заменяется четырьмя битами.\n\nШестнадцатеричную запись вы встретите там, где люди читают байты: в номерах ячеек памяти, в содержимом файлов, которое показывают просмотрщики, и в цветах веб-страниц. Цвет `#1E90FF` — это три байта, яркости красного, зелёного и синего: 1E = 30, 90 = 144, FF = 255. В Python шестнадцатеричное число пишут с приставкой `0x`, а двоичное число пишут с приставкой `0b`.',
      'In **hexadecimal notation** the base is 16, the weights of the places are 1, 16, 256, 4096, and there are sixteen digits: after 0–9 come the letters A, B, C, D, E and F, which mean the numbers from 10 to 15. The notation C8 means 12 · 16 + 8 = 200.\n\nThe main convenience is that 16 = 2⁴: sixteen digits are all the combinations of four bits. So binary turns into hexadecimal without calculation: split the bits into groups of four from right to left and replace each group with its digit. 1011 0110 becomes B6, and a byte is always written with two hexadecimal digits. The conversion back is just as simple: each digit is replaced by four bits.\n\nYou will meet hexadecimal wherever people read bytes: in the numbers of memory cells, in the contents of files shown by viewers, and in the colours of web pages. The colour `#1E90FF` is three bytes, the brightnesses of red, green and blue: 1E = 30, 90 = 144, FF = 255. In Python a hexadecimal number is written with the prefix `0x` and a binary one with the prefix `0b`.'),
    inQuiz('read', Q23.map((q) => q.id)),
    code('play', HEX_PLAY, { step: 'try' }),
    code('color', COLOR, { step: 'practice' }),
  ],
};

// ── 2.4 ──

const addition: Lesson = {
  id: 'csintro.binary-addition',
  block: 'csintro',
  title: bi('Сложение и переполнение', 'Addition and overflow'),
  summary: bi(
    'Двоичные числа складываются столбиком, как десятичные, только перенос случается чаще. Урок показывает, что происходит, когда сумма не помещается в отведённые биты, и разбирает, как такая ошибка разрушила ракету Ariane 5.',
    'Binary numbers are added in columns, like decimal ones, only the carry happens more often. The lesson shows what happens when a sum does not fit into the bits set aside for it, and how such an error destroyed the Ariane 5 rocket.',
  ),
  introduces: ['csintro.binary-addition', 'csintro.carry', 'csintro.overflow'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.positional-notation', 'csintro.unsigned-range', 'csintro.bug'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.ariane, SRC.sedgewickData, SRC.numeric),
  sections: [
    text('situation',
      'На метеостанции работает счётчик ударов молний за сезон, и под него отвели один байт. Летом прошла сильная гроза, и утром счётчик показал число меньше вчерашнего. Никто ничего не сбрасывал: счётчик исправно прибавлял по единице. Чтобы понять, куда делись удары, сложим двоичные числа так, как это делает машина.',
      'The weather station has a counter of lightning strikes for the season, and one byte was set aside for it. In summer a strong storm passed, and in the morning the counter showed a number smaller than the day before. Nobody had reset anything: the counter had dutifully added one at a time. To see where the strikes went, let us add binary numbers the way a machine does.',
      'hook'),
    ex('column', 'csintro.column-add', [
      'Нажимайте «Шаг вперёд»: каждый шаг складывает один столбец, справа налево. Фишка над столбцом обозначает перенос из предыдущего разряда. Ручками задайте другие слагаемые от 0 до 255. Сначала пройдите сложение 200 + 100: перед последним шагом схема спросит, что покажут восемь ламп суммы. Потом найдите слагаемые, сумма которых помещается в восемь ламп.',
      'Press Step forward: each step adds one column, from right to left. The chip over a column is the carry from the place before. Use the knobs to set other addends from 0 to 255. First go through the addition 200 + 100: before the last step the diagram will ask what the eight lamps of the sum will show. Then find addends whose sum fits into the eight lamps.',
    ]),
    text('addition',
      '**Двоичное сложение** идёт столбиком, как на бумаге, только таблица сложения короче: 0 + 0 = 0, 0 + 1 = 1, а 1 + 1 = 2, то есть двоичное 10. Ноль остаётся в разряде, а единица уходит в следующий разряд. Эту единицу называют **переносом**: она складывается в следующем столбце вместе с его двумя битами, поэтому в столбце может получиться и 1 + 1 + 1 = 3, двоичное 11, — тогда в разряде остаётся 1 и снова уходит перенос.\n\nУ машины, в отличие от бумаги, число разрядов задано заранее. Если перенос выходит из старшего разряда, записать его некуда, и он пропадает. Это **переполнение**: результат не помещается в отведённые биты, и вместо настоящей суммы машина хранит сумму без пропавшего переноса. В восьми битах этот перенос стоил бы 256, поэтому 200 + 100 = 300 превращается в 300 − 256 = 44. Восемь ламп ведут себя как одометр, который после 255 начинает с нуля: они хранят остаток от деления суммы на 256.\n\nТак и случилось со счётчиком молний: после 255 ударов байт показал 0 и начал считать заново. В Python целые числа растут сколько нужно, и программа на Python такой ошибки не сделает, но байты файлов, сетевых сообщений и датчиков имеют фиксированный размер, и там переполнение — обычное дело.',
      '**Binary addition** goes column by column, as on paper, only the addition table is shorter: 0 + 0 = 0, 0 + 1 = 1, and 1 + 1 = 2, that is binary 10. The zero stays in the place, and the one goes into the next place. This one is called the **carry**: it is added in the next column along with that column’s two bits, so a column can also give 1 + 1 + 1 = 3, binary 11, and then 1 stays in the place and a carry goes on again.\n\nUnlike paper, a machine has a number of places fixed in advance. If a carry leaves the highest place, there is nowhere to write it, and it is lost. This is an **overflow**: the result does not fit into the bits set aside for it, and instead of the real sum the machine keeps the sum without the lost carry. In eight bits that carry would be worth 256, so 200 + 100 = 300 turns into 300 − 256 = 44. Eight lamps behave like an odometer that starts from zero after 255: they keep the remainder of the sum divided by 256.\n\nThis is what happened to the lightning counter: after 255 strikes the byte showed 0 and started counting again. In Python whole numbers grow as large as needed, and a Python program will not make this mistake, but the bytes of files, network messages and sensors have a fixed size, and there overflow is common.'),
    inQuiz('overflow', Q24.map((q) => q.id), 'practice'),
    code('reg8', REG8, { step: 'practice' }),
    text('ariane',
      '4 июня 1996 года первая ракета Ariane 5 через 37 секунд после старта отклонилась от курса и разрушилась. Комиссия по расследованию нашла причину в программе инерциальной системы, которая определяет положение ракеты. Программу почти без изменений взяли у предыдущей ракеты, Ariane 4. Одна из её процедур переводила величину, связанную с горизонтальной скоростью ракеты, из дробного числа длиной 64 бита в целое число со знаком длиной 16 битов. На траектории Ariane 4 эта величина всегда помещалась в 16 битов, а Ariane 5 набирает горизонтальную скорость гораздо быстрее, и число оказалось больше, чем помещается в 16 битов.\n\nОговоримся: это было не то тихое переполнение, которое вы видели на схеме. Перевод числа проверял размер и сообщал об ошибке, но в программе эту ошибку не обработали, потому что для Ariane 4 она считалась невозможной. Система, получив ошибку, остановилась, и через долю секунды так же остановилась запасная, в которой работала та же программа. Бортовой компьютер принял служебные данные остановившейся системы за данные полёта и резко повернул сопла двигателей. Комиссия отметила и горькую подробность: после старта эта процедура уже не была нужна, и её оставили ради совместимости с Ariane 4.\n\nУрок здесь общий для любого числа в битах: прежде чем записать число в отведённые разряды, нужно знать, какие числа туда помещаются, и решить, что делать с остальными.',
      'On 4 June 1996, 37 seconds after lift-off, the first Ariane 5 rocket veered off course and broke up. The Inquiry Board found the cause in the software of the inertial reference system, which works out the rocket’s attitude. The software had been taken almost unchanged from the previous rocket, Ariane 4. One of its procedures converted a value related to the rocket’s horizontal velocity from a 64-bit fractional number into a 16-bit whole number with a sign. On the trajectory of Ariane 4 this value always fitted into 16 bits, but Ariane 5 builds up horizontal velocity much faster, and the number turned out larger than 16 bits can hold.\n\nA reservation: this was not the quiet overflow you saw in the diagram. The conversion checked the size and reported an error, but the software did not handle that error, because for Ariane 4 it was thought impossible. Having got the error, the system shut down, and a fraction of a second later the backup system, which ran the same software, shut down the same way. The on-board computer took the diagnostic data of the stopped system for flight data and swung the engine nozzles hard. The Board also noted a bitter detail: after lift-off this procedure was no longer needed; it had been kept for commonality with Ariane 4.\n\nThe lesson here holds for any number in bits: before writing a number into the places set aside for it, you need to know which numbers fit there and decide what to do with the rest.',
      'explain', bi('Что случилось с Ariane 5', 'What happened to Ariane 5')),
  ],
};

// ── 2.5 ──

const twos: Lesson = {
  id: 'csintro.twos-complement',
  block: 'csintro',
  title: bi('Отрицательные числа и дополнительный код', 'Negative numbers and two’s complement'),
  summary: bi(
    'Метеостанции нужно передавать и температуру ниже нуля. Урок раскладывает шестнадцать четырёхбитных кодов по кругу и показывает, как дополнительный код записывает отрицательные числа так, что вычитание становится сложением.',
    'The weather station has to send temperatures below zero too. The lesson lays the sixteen four-bit codes round a circle and shows how two’s complement writes negative numbers so that subtraction becomes addition.',
  ),
  introduces: ['csintro.twos-complement'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.unsigned-range', 'csintro.binary-addition', 'csintro.carry', 'csintro.overflow'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.sedgewickData, SRC.numeric),
  sections: [
    text('situation',
      'Зимой на горе бывает −30, а байт без знака хранит только числа от 0 до 255. Первое, что приходит в голову, — отдать один бит под знак: 0 будет означать плюс, 1 будет означать минус, а остальные семь битов будут хранить величину числа. У такой записи два неудобства. В ней два нуля, +0 и −0, и машине пришлось бы знать, что это одно число. А складывать отрицательные числа с положительными по правилам столбика уже нельзя: 00000011 + 10000001, то есть 3 + (−1), дают 10000100, то есть −4. Нужна запись, в которой прежнее сложение даёт верный ответ и для отрицательных чисел.',
      'In winter it can be −30 on the mountain, and a byte without a sign holds only the numbers from 0 to 255. The first idea is to give one bit to the sign: 0 for plus, 1 for minus, and the other seven bits for the magnitude. This notation has two drawbacks. It has two zeros, +0 and −0, and the machine would have to know they are one number. And negative numbers can no longer be added to positive ones by the column rules: 00000011 + 10000001, that is 3 + (−1), gives 10000100, that is −4. What is needed is a notation in which the usual addition gives the right answer for negative numbers too.',
      'hook'),
    ex('ring', 'csintro.ring', [
      'На кольце все шестнадцать кодов из четырёх битов. Переключатель «Как читать коды» меняет только подписи внутри кольца, а сами коды остаются на своих местах. Нажимайте «Прибавить 1» и смотрите, где стрелка переходит через красный шов. Затем выберите ручкой, сколько вычитать, и нажмите «Вычесть выбранное число»: дуга покажет, сколько шагов по часовой стрелке прошла стрелка. Когда стрелка дойдёт до 0111 в дополнительном коде, схема спросит, что будет дальше.',
      'The ring holds all sixteen codes of four bits. The How to read the codes switch changes only the labels inside the ring; the codes themselves stay. Press Add 1 and watch where the pointer crosses the red seam. Then choose with the knob how much to subtract and press Subtract the chosen number: the arc shows how many steps clockwise the pointer went. When the pointer reaches 0111 in two’s complement, the diagram will ask what happens next.',
    ], { mode: 'signed', pos: 5, from: 5 }),
    text('twos',
      'Четыре бита всегда идут по кругу: после 1111 прибавление единицы даёт 0000, а перенос пропадает. Значит, 1111 ведёт себя как число, которое на единицу меньше нуля, то есть как −1: 1111 + 0001 = 0000. Так же 1110 ведёт себя как −2, а 1000 ведёт себя как −8. Если читать коды со старшим битом 1 как отрицательные числа, получается **дополнительный код**: четыре бита хранят числа от −8 до 7, а восемь битов хранят числа от −128 до 127. Старший бит по-прежнему показывает знак, но вес у него отрицательный: в четырёх битах это −8, поэтому 1011 = −8 + 2 + 1 = −5.\n\nКод отрицательного числа находят так: записывают код его модуля, инвертируют все биты, то есть меняют 0 на 1 и 1 на 0, и прибавляют единицу. Для −5 в восьми битах модуль 5 записывается как 00000101, после инверсии получается 11111010, а после прибавления единицы получается 11111011. Тот же код получится, если посчитать 256 − 5 = 251 и записать 251 в двоичной записи.\n\nУ дополнительного кода один ноль, а сложение работает как прежде: та же схема, которая складывает числа без знака, складывает и числа со знаком. Вычитание тоже не нужно делать отдельно. Вычесть 3 — значит прибавить −3, а в четырёх битах это код 1101, то есть 13 = 16 − 3. На кольце это видно: стрелка идёт тринадцать шагов по часовой стрелке и останавливается там же, где остановилась бы, пройдя три шага назад.\n\nПереполнение у чисел со знаком тоже бывает, только шов на кольце стоит в другом месте: между 7 и −8. Если сложить 5 и 4 в четырёх битах со знаком, стрелка перейдёт шов, и получится −7 вместо 9.',
      'Four bits always go round in a circle: after 1111, adding one gives 0000, and the carry is lost. So 1111 behaves like a number one less than zero, that is −1: 1111 + 0001 = 0000. In the same way 1110 behaves like −2, and 1000 like −8. If codes with the highest bit 1 are read as negative numbers, you get **two’s complement**: four bits hold the numbers from −8 to 7, and eight bits hold the numbers from −128 to 127. The highest bit still shows the sign, but its weight is negative: in four bits it is −8, so 1011 = −8 + 2 + 1 = −5.\n\nThe code of a negative number is found like this: write the code of its absolute value, invert all the bits, that is turn 0 into 1 and 1 into 0, and add one. For −5 in eight bits, 5 is written as 00000101, inverting gives 11111010, and adding one gives 11111011. You get the same code by computing 256 − 5 = 251 and writing 251 in binary.\n\nTwo’s complement has one zero, and addition works as before: the same circuit that adds numbers without a sign adds numbers with a sign. Subtraction does not need to be done separately either. To subtract 3 is to add −3, and in four bits that is the code 1101, that is 13 = 16 − 3. The ring shows it: the pointer goes thirteen steps clockwise and stops where it would have stopped going three steps back.\n\nNumbers with a sign can overflow too, only the seam on the ring is in another place: between 7 and −8. If you add 5 and 4 in four bits with a sign, the pointer crosses the seam, and you get −7 instead of 9.'),
    inQuiz('codes', Q25.map((q) => q.id), 'practice'),
    code('twos-code', TWOS, { step: 'practice' }),
  ],
};

// ── 2.6 (plus) ──

const bitwise: Lesson = {
  id: 'csintro.bitwise',
  block: 'csintro',
  title: bi('Битовые операции', 'Bitwise operations'),
  summary: bi(
    'Иногда число — это не величина, а набор флагов «включено или выключено». Урок показывает, как упаковать несколько флагов в одно число и достать их маской и сдвигом.',
    'Sometimes a number is not a quantity but a set of “on or off” flags. The lesson shows how to pack several flags into one number and get them out with a mask and a shift.',
  ),
  introduces: ['csintro.bitwise-ops', 'csintro.shift'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.positional-notation', 'csintro.binary-addition'],
  tier: 'plus',
  minutes: 20,
  sources: both(SRC.bitwise, SRC.sedgewickData),
  sections: [
    text('situation',
      'Кроме температуры метеостанция сообщает, в каком режиме она работает: включён ли обогрев датчика, работает ли датчик дождя, работает ли датчик ветра. Для каждого признака хватает одного бита, и тратить на каждый целый байт жалко. Три флага помещаются в одно число, если отвести каждому свой разряд: флаг обогрева займёт разряд веса 1, флаг датчика дождя займёт разряд веса 2, а флаг датчика ветра займёт разряд веса 4. Число 5, двоичное 101, значит: обогрев включён, датчик дождя выключен, датчик ветра включён.',
      'Besides the temperature, the weather station reports which mode it is in: whether the sensor heater is on, whether the rain sensor works, whether the wind sensor works. One bit is enough for each of these indicators, and spending a whole byte on each is wasteful. Three flags fit into one number if each gets its own place: the heater flag takes the place of weight 1, the rain sensor flag the place of weight 2, and the wind sensor flag the place of weight 4. The number 5, binary 101, means: the heater is on, the rain sensor is off, the wind sensor is on.',
      'hook'),
    text('ops',
      '**Битовые операции** работают с числом как с рядом ламп, разряд за разрядом, без переносов. Операция И, в Python `&`, оставляет в разряде 1, только если в этом разряде 1 у обоих чисел: 110 & 011 = 010. Операция ИЛИ, `|`, оставляет 1, если она есть в этом разряде хотя бы у одного из чисел: 110 | 011 = 111.\n\n**Сдвиг** двигает все биты на несколько разрядов. Сдвиг влево, `<<`, дописывает справа нули, и каждый бит попадает в разряд вдвое большего веса, поэтому `5 << 1` равно 10: сдвиг на один разряд умножает число на два. Сдвиг вправо, `>>`, отбрасывает младшие биты и делит число на два нацело: `5 >> 1` равно 2.\n\nИз этих операций складываются приёмы работы с флагами. Чтобы поставить флаг ветра, сдвигают его бит на место: `wind << 2`, и собирают все флаги через ИЛИ. Чтобы прочитать флаг, сдвигают число вправо, пока нужный бит не окажется младшим, и оставляют только его маской `& 1`, так что выражение `mode >> 2 & 1` даёт флаг ветра. Маской называют число, в котором единицы стоят в тех разрядах, которые нужно оставить.',
      '**Bitwise operations** work with a number as with a row of lamps, place by place, with no carries. The AND operation, `&` in Python, leaves 1 in a place only if both numbers have 1 in that place: 110 & 011 = 010. The OR operation, `|`, leaves 1 if at least one of the numbers has 1 in that place: 110 | 011 = 111.\n\nA **shift** moves all the bits by several places. A left shift, `<<`, adds zeros on the right, and each bit lands in a place of twice the weight, so `5 << 1` is 10: a shift by one place multiplies the number by two. A right shift, `>>`, drops the low bits and divides the number by two without a remainder: `5 >> 1` is 2.\n\nThe ways of working with flags are built from these operations. To set the wind flag, its bit is shifted into place, `wind << 2`, and all the flags are put together with OR. To read a flag, the number is shifted right until the bit you need is the lowest, and only it is kept with the mask `& 1`: `mode >> 2 & 1` is the wind flag. A mask is a number with ones in the places that have to be kept.'),
    inQuiz('ops-check', Q26.map((q) => q.id)),
    code('pack', PACK, { step: 'practice' }),
    code('unpack', UNPACK, { step: 'practice' }),
  ],
};

// ── Lab 2.L ──

const lab: Lesson = {
  id: 'csintro.m02.lab-weather',
  block: 'csintro',
  title: bi('Лабораторная: передатчик метеостанции', 'Lab: the weather station transmitter'),
  summary: bi(
    'Соберите кодировщик и декодер температуры в дополнительном коде, научите передатчик замечать температуры, которые не помещаются в отведённые биты, и найдите наименьшее число битов для диапазона от −40 до +50.',
    'Build an encoder and a decoder of the temperature in two’s complement, teach the transmitter to notice temperatures that do not fit into the bits set aside, and find the smallest number of bits for the range from −40 to +50.',
  ),
  introduces: [],
  uses: ['csintro.bit', 'csintro.binary', 'csintro.unsigned-range', 'csintro.overflow', 'csintro.twos-complement', 'csintro.program', 'csintro.print'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.numeric, S.pythonIntro),
  sections: [
    text('brief',
      'Пора вернуться к вопросу, с которого начался модуль. Метеостанция над Брегенцем передаёт целую температуру от −40 до +50 градусов, а канал различает только «есть сигнал» и «нет сигнала». Нужно решить, сколько битов отвести на измерение, написать кодировщик для горы и декодер для города и сделать так, чтобы передатчик не отправлял число, которое не помещается, как это случилось на Ariane 5, а сообщал `OVERFLOW`.\n\nПрограмма уже собрана, и в её заготовки нужно вписать только вычисления. Перед тем как писать, прикиньте на кольце из урока о дополнительном коде, какие числа помещаются в n битов со знаком: от −2ⁿ⁻¹ до 2ⁿ⁻¹ − 1.',
      'It is time to return to the question the module began with. The weather station above Bregenz sends a whole temperature from −40 to +50 degrees, and the channel tells only “signal” from “no signal”. You need to decide how many bits to give to a measurement, write an encoder for the mountain and a decoder for the town, and make the transmitter report `OVERFLOW` instead of sending a number that does not fit, as happened on Ariane 5.\n\nThe program is already assembled, and you only have to write the calculations into its skeletons. Before writing, work out on the ring from the lesson on two’s complement which numbers fit into n bits with a sign: from −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1.',
      'hook'),
    code('lab', LAB, { step: 'practice' }),
    howto('lab-howto',
      '«Запустить» выполняет программу: нижние строки передают семь температур и печатают для каждой код и раскодированное значение или `OVERFLOW`. «Проверить» вызывает каждую заготовку на всех температурах от −40 до +50 и на числах вне диапазона, и три цели над редактором отмечаются по мере того, как проходят проверки.',
      'Run runs the program: the lines at the bottom send seven temperatures and print the code and the decoded value for each, or `OVERFLOW`. Check calls each skeleton on every temperature from −40 to +50 and on numbers out of range, and the three goals above the editor are ticked as the checks pass.'),
    text('debrief',
      'Шести битов не хватает: они хранят числа от −32 до 31, и +50 не помещается. Семь битов хранят числа от −64 до 63, и весь диапазон метеостанции в них входит с запасом. Это и есть ответ инженеру: семь отрезков сигнала на одно измерение. Заметьте, что без знака хватило бы тех же семи битов на 91 значение, если сдвинуть шкалу и передавать t + 40, но тогда и гора, и город должны помнить об этом сдвиге. Дополнительный код хорош тем, что его понимает любая машина без договорённостей.',
      'Six bits are not enough: they hold the numbers from −32 to 31, and +50 does not fit. Seven bits hold the numbers from −64 to 63, and the whole range of the weather station fits with room to spare. This is the answer for the engineer: seven intervals of signal per measurement. Note that without a sign the same seven bits would do for 91 values if the scale were shifted and t + 40 were sent, but then both the mountain and the town would have to remember that shift. The strength of two’s complement is that any machine understands it without special agreements.',
      'review'),
  ],
};

// ── final ──

const final: Lesson = {
  id: 'csintro.m02.final',
  block: 'csintro',
  title: bi('Итог модуля 2', 'Module 2 summary'),
  summary: bi('Квиз по всему модулю: перевод чисел, двоичная запись в Python, переполнение, дополнительный код и основания.', 'A quiz on the whole module: converting numbers, binary notation in Python, overflow, two’s complement and bases.'),
  introduces: [],
  uses: ['csintro.bit', 'csintro.binary', 'csintro.positional-notation', 'csintro.hexadecimal', 'csintro.overflow', 'csintro.twos-complement'],
  tier: 'core',
  minutes: 15,
  sources: both(SRC.numeric, SRC.sedgewickData),
  sections: [
    text('recap',
      'В этом модуле вы разобрали, как компьютер хранит числа. Вы видели, что бит означает выбор из двух состояний, что n битов дают 2ⁿ комбинаций и что позиционная запись придаёт каждой комбинации значение по весам разрядов. Двоичная запись — это та же позиционная запись с двумя цифрами, шестнадцатеричная запись служит её короткой формой для людей, а дополнительный код позволяет хранить отрицательные числа и вычитать сложением. Главный урок модуля в том, что у любого числа в битах есть границы: перенос, которому некуда идти, пропадает, и об этом нужно помнить при каждой записи числа в отведённые разряды.',
      'In this module you took apart how a computer stores numbers. You saw that a bit is a choice of two states, that n bits give 2ⁿ combinations, and that positional notation gives each combination a value by the weights of the places. Binary is the same positional notation with two digits, hexadecimal is its short form for people, and two’s complement lets you keep negative numbers and subtract by adding. The main lesson of the module is that any number in bits has limits: a carry with nowhere to go is lost, and this has to be remembered every time a number is written into the places set aside for it.',
      'look'),
    quiz('quiz', FINAL.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};

export const M02_LESSON_LIST: Lesson[] = [bit, binary, hex, addition, twos, bitwise, lab, final];
