// Lesson 4.4 «Сумматор» (csintro.adder): the half adder, the full adder and
// a 4-bit adder built in the gate editor; the flip-flop as a plus part.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, text } from '../shared';
import { gates } from './models/gates';
import { R } from './refs';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m04.q4-half', bi('На входы полусумматора подали A = 1 и B = 1. Что будет на выходах суммы S и переноса C?', 'The inputs of a half adder get A = 1 and B = 1. What is on the sum output S and the carry output C?'),
    options(
      [bi('S = 0, C = 1', 'S = 0, C = 1'), bi('В двоичной записи 1 + 1 = 10: в этом разряде остаётся 0, а единица переходит в следующий разряд. Исключающее ИЛИ даёт 0, а И даёт 1.', '1 + 1 = 10 in binary: this place gets 0, and the one moves to the next. XOR gives 0, and AND gives 1.')],
      [bi('S = 1, C = 1', 'S = 1, C = 1'), bi('Тогда сумма была бы 11, то есть три, а 1 + 1 равно двум.', 'Then the sum would be 11, which is three, but 1 + 1 is two.')],
      [bi('S = 1, C = 0', 'S = 1, C = 0'), bi('Такой ответ получится, если вместо исключающего ИЛИ поставить обычное ИЛИ, которое при двух единицах даёт 1.', 'This is what you get with OR instead of XOR: OR gives 1 for two ones.')],
    ),
    { concepts: ['csintro.half-adder', 'csintro.binary-addition'] }),
  mcq('csintro.m04.q4-why-full', bi('Почему для сложения многоразрядных чисел полусумматоров мало?', 'Why are half adders not enough to add numbers with several places?'),
    options(
      [bi('Во всех разрядах, кроме младшего, нужно складывать три бита: два разряда чисел и перенос из соседнего разряда', 'In every place but the lowest, three bits have to be added: two places of the numbers and the carry from the neighbouring place'), bi('Верно: у полусумматора два входа, а полный сумматор принимает ещё и перенос из соседнего разряда.', 'Correct: a half adder has two inputs, and a full adder also takes the carry from the neighbouring place.')],
      [bi('Полусумматор работает только с нулями', 'A half adder works only with zeros'), bi('Полусумматор верно складывает любые два бита, ему не хватает только третьего входа.', 'A half adder adds any two bits correctly; it only lacks a third input.')],
      [bi('Полусумматор слишком медленный', 'A half adder is too slow'), bi('Полусумматору мешает не скорость, а число входов: третьего входа для переноса у него нет.', 'Speed is not the problem; the number of inputs is: a half adder has no third input for the carry.')],
    ),
    { concepts: ['csintro.full-adder', 'csintro.carry'] }),
];

export const L4: Lesson = {
  id: 'csintro.adder',
  block: 'csintro',
  title: bi('Сумматор', 'The adder'),
  summary: bi(
    'Из вентилей исключающее ИЛИ, И и ИЛИ вы соберёте в редакторе полусумматор, полный сумматор и четырёхразрядный сумматор, который складывает числа от 0 до 15 и сообщает о переполнении. В части «Подробнее» показано, как вентили, замкнутые в петлю, хранят бит.',
    'From XOR, AND and OR gates you build in the editor a half adder, a full adder and a 4-bit adder that adds numbers from 0 to 15 and reports overflow. The part under “More” shows how gates whose outputs feed back into each other store a bit.',
  ),
  introduces: ['csintro.half-adder', 'csintro.full-adder', 'csintro.flip-flop'],
  uses: ['csintro.logic-gate', 'csintro.xor', 'csintro.and-or-not', 'csintro.truth-table', 'csintro.bit', 'csintro.binary-addition', 'csintro.carry', 'csintro.overflow'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.shannonThesis], en: [R.shannonThesis] },
  sections: [
    text('situation',
      'В модуле 2 вы складывали двоичные числа столбиком: в каждом разряде складываются две цифры и перенос, в разряд записывается одна цифра, а единица уходит дальше. Такое правило механическое, в нём нет ни одного решения, которое требовало бы ума. Значит, его может выполнять схема из вентилей. В этом уроке вы соберёте такую схему сами, разряд за разрядом.',
      'In module 2 you added binary numbers in a column: in each place two digits and a carry are added, one digit is written in the place, and a one moves on. This rule is mechanical, with not a single decision that needs a mind. So a circuit of gates can carry it out. In this lesson you build such a circuit yourself, place by place.',
      'hook'),
    text('half',
      'Начнём с одного разряда без входящего переноса. Два бита A и B дают четыре сочетания: 0 + 0 = 0, 0 + 1 = 1, 1 + 0 = 1 и 1 + 1 = 10. Ответ занимает два бита: бит суммы S, который остаётся в разряде, и бит переноса C, который уходит в следующий. Посмотрите на столбец S: он равен 1, когда A и B различаются, а это таблица исключающего ИЛИ. Столбец C равен 1, только когда оба бита равны единице, а это таблица И. Схема из этих двух вентилей называется **полусумматором**: «полу», потому что она не принимает перенос из соседнего разряда.',
      'Let us start with one place and no incoming carry. Two bits A and B give four combinations: 0 + 0 = 0, 0 + 1 = 1, 1 + 0 = 1 and 1 + 1 = 10. The answer takes two bits: the sum bit S, which stays in the place, and the carry bit C, which moves to the next. Look at the column S: it is 1 when A and B differ, which is the table of exclusive OR. The column C is 1 only when both are ones, which is the table of AND. The circuit of these two gates is called a **half adder**: “half” because it cannot take a carry from the neighbouring place.',
      'explain'),
    gates('half-adder', {
      id: 'csintro.m04.gates-half-adder',
      task: 'half-adder',
      title: bi('Полусумматор', 'A half adder'),
      prompt: bi('Соберите полусумматор: лампа S показывает бит суммы A + B, а лампа C показывает бит переноса. Проверка сравнит обе лампы с таблицей сложения на всех четырёх сочетаниях.', 'Build a half adder: lamp S shows the sum bit of A + B, and lamp C the carry bit. The check compares both lamps with the addition table on all four combinations.'),
      names: { S: bi('сумма', 'sum'), C: bi('перенос', 'carry') },
    }, 'try'),
    text('full',
      'Во всех разрядах, кроме младшего, складываются три бита: A, B и перенос Cin, который пришёл справа. Сумма трёх битов бывает от 0 до 3, то есть от 00 до 11 в двоичной записи, и снова занимает два бита: S и выходящий перенос Cout. Схема, которая это делает, называется **полным сумматором**. Её удобно собрать из двух полусумматоров: первый складывает A и B, второй прибавляет к их сумме Cin. Переноса из двух полусумматоров не бывает сразу два: если первый дал перенос, его сумма равна 0, и второй полусумматор переноса уже не даст. Поэтому оба переноса можно объединить одним вентилем ИЛИ.',
      'In every place but the lowest, three bits are added: A, B and the carry Cin that came from the right. The sum of three bits is between 0 and 3, that is, from 00 to 11 in binary, and again takes two bits: S and the outgoing carry Cout. The circuit that does this is called a **full adder**. It is handy to build it from two half adders: the first adds A and B, the second adds Cin to their sum. The two half adders never both give a carry: if the first one gave a carry, its sum is 0, and the second will not carry. So both carries can be joined by one OR gate.',
      'explain'),
    gates('full-adder', {
      id: 'csintro.m04.gates-full-adder',
      task: 'full-adder',
      title: bi('Полный сумматор', 'A full adder'),
      prompt: bi('Соберите полный сумматор: лампа S показывает бит суммы A + B + Cin, а лампа Cout показывает перенос в следующий разряд. Проверка пройдёт по всем восьми сочетаниям входов.', 'Build a full adder: S is the sum bit of A + B + Cin, Cout the carry to the next place. The check goes through all eight combinations of the inputs.'),
      names: { Cin: bi('перенос из младшего разряда', 'carry from the lower place'), S: bi('сумма', 'sum'), Cout: bi('перенос в старший разряд', 'carry to the higher place') },
    }, 'practice'),
    text('chain',
      'Теперь у вас есть схема, которая складывает один разряд целиком. В следующем редакторе она уже собрана и стоит в палитре готовым блоком «полный сумматор», чтобы схема не разрослась до двух десятков вентилей. Четыре таких блока, соединённые в цепочку, складывают четырёхразрядные числа: выход переноса каждого блока идёт на вход переноса следующего, старшего. В самый младший разряд переноса прийти неоткуда, поэтому на его вход подают постоянный 0. Перенос из самого старшего разряда, C4, и служит сигналом переполнения из модуля 2: он означает, что сумма не поместилась в четыре бита. Например, 9 + 8 = 17, а в четырёх битах помещаются только числа до 15.',
      'Now you have a circuit that adds one whole place. In the next editor it is already built and sits in the palette as a ready block “full adder”, so that the circuit does not grow to two dozen gates. Four such blocks joined in a chain add 4-bit numbers: the carry output of each block goes to the carry input of the next, higher one. In the lowest place no carry can come from anywhere, so its input gets a constant 0. The carry out of the highest place, C4, is exactly the overflow signal of module 2: the sum did not fit into four bits. For example, 9 + 8 = 17, and four bits hold only numbers up to 15.',
      'explain'),
    gates('adder4', {
      id: 'csintro.m04.gates-adder4',
      task: 'adder4',
      title: bi('Четырёхразрядный сумматор', 'A 4-bit adder'),
      prompt: bi('Соедините четыре блока «полный сумматор» в цепочку, которая складывает числа A3A2A1A0 и B3B2B1B0 и выдаёт сумму S3S2S1S0 и перенос C4. Проверка сравнит схему со сложением на всех 256 парах чисел от 0 до 15.', 'Join four “full adder” blocks into a chain that adds the numbers A3A2A1A0 and B3B2B1B0 and gives the sum S3S2S1S0 and the carry C4. The check compares the circuit with addition on all 256 pairs of numbers from 0 to 15.'),
      names: { C4: bi('переполнение', 'overflow') },
    }, 'practice'),
    text('meaning',
      'Такую же схему из одних реле и выключателей привёл в своей диссертации Шеннон. В её разделе «Электрический сумматор по основанию два» (Electric Adder to the Base Two) каждая цифра суммы и каждый перенос из разряда в разряд получают своё реле. Вы только что собрали из вентилей часть настоящей вычислительной машины. Устройство, которое в компьютере складывает и сравнивает числа, устроено по тому же принципу: в нём стоит цепочка полных сумматоров, только разрядов в ней больше, обычно 32 или 64, и к ней добавлены схемы для других операций. Каждый вентиль в нём делает то же, что релейные контакты в схемах Шеннона, а то, что делает каждый вентиль, можно записать формулой Буля. Как из таких устройств складывается целый компьютер, курс разберёт в модуле об архитектуре.',
      'Shannon gave the same kind of circuit, built from relays and switches only, in his thesis. In its section “Electric Adder to the Base Two” every digit of the sum and every carry from one place to the next gets a relay of its own. You have just built part of a real computing machine out of gates. The device that adds and compares numbers in a computer works on the same principle: a chain of full adders, only with more places, usually 32 or 64, and with circuits for other operations added. Every gate in it does what the relay contacts did in Shannon’s circuits, and what each gate does can be written as a Boole formula. How a whole computer is put together from such devices, the course covers in the module on architecture.',
      'explain'),
    ...more(
      text('flip-flop',
        'В редакторе нельзя соединить выход вентиля с его же входом через цепочку других вентилей: такой провод замкнул бы петлю, и редактор его не примет. Схемы без петель называют комбинационными: их выход зависит только от того, что на входах сейчас. Петля же позволяет схеме помнить. Возьмите два вентиля И-НЕ и подайте выход каждого на один из входов другого. Если на свободные входы подать по единице, схема будет держать одно из двух положений: на одном выходе 1, на другом 0. Короткий ноль на одном из свободных входов перебрасывает схему в нужное положение, и она остаётся в нём, когда ноль сняли. Такая схема называется **триггером**: она хранит один бит, пока на неё подаётся питание. Из триггеров строят память, которая хранит числа между сложениями.',
        'In the editor you cannot join the output of a gate to its own input through a chain of other gates: such a wire would feed the signal back, and the editor refuses it. Circuits without feedback are called combinational: their output depends only on what is on the inputs now. Feedback, though, lets a circuit remember. Take two NAND gates and feed the output of each into one input of the other. If the free inputs get a one each, the circuit holds one of two positions: one output is 1 and the other 0. A short zero on one of the free inputs flips the circuit into the chosen position, and it stays there after the zero is gone. Such a circuit is called a **flip-flop**: it stores one bit as long as it has power. Memory that stores numbers between additions is built from flip-flops.',
        'explain', bi('Вентили, которые помнят', 'Gates that remember')),
    ),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
