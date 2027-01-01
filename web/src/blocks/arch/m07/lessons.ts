// Lessons of module 7 «Числа и арифметика в железе» (plan §6, module 7):
// binary and hexadecimal notation on the odometer, negative numbers and
// overflow on the number wheel with the warehouse case, adders built by
// hand, the carry wave and carry lookahead, the ALU with flags and the bit
// slice, the shifter and the multiplier, floating point, the 32-bit ALU lab
// and the module quiz. Every circuit task is checked by the logic engine
// against a spec (logic-specs.ts); on a phone the same task is a short truth
// table to fill in.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { ADD4_EDITOR, ADDSUB4_EDITOR, ALU1_EDITOR, ALU32_EDITOR, ALU4_EDITOR, CLA4_EDITOR, FA_EDITOR, HA_EDITOR, SHIFT32_EDITOR } from './editors';
import {
  ALU_FLAGS, BIN_DEC, CARRY_BUG, DECODE3, DELAY16, FINAL_IDS, FLAGS_8, GP, HEX_BIN, LOST, NEG5, POINT3, SLICE, SLTU, STAGES64, STORE16, SUB_HOW, TREE16, WIDTH16,
} from './quiz';
import { both, M7, S } from './sources';

const NB = '\u00a0';

const editor = (id: string, props: LogicEditorProps, title?: [string, string]): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'logic.editor', props, ...(title ? { title: bi(...title) } : {}),
});

// ── 7.1 ──

const L1: Lesson = {
  id: 'arch.binary-hex',
  block: 'arch',
  title: bi('Двоичная и шестнадцатеричная запись', 'Binary and hexadecimal notation'),
  summary: bi(
    'Вы крутите колёса одометра с двумя, десятью и шестнадцатью цифрами, видите, как перенос толкает соседнее колесо, переводите числа между системами и узнаёте, почему шестнадцатеричная цифра заменяет четыре двоичных.',
    'You turn the drums of an odometer with two, ten and sixteen digits, watch the carry push the next drum, convert numbers between notations and learn why one hexadecimal digit stands for four binary ones.',
  ),
  introduces: ['arch.positional-binary', 'arch.hex', 'arch.word-width'],
  uses: ['arch.bit', 'arch.switch'],
  tier: 'core',
  minutes: 25,
  sources: both(M7.eniac, M7.edvac, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    story(bi(
      'ENIAC, законченный в 1946 году, считал в привычной десятичной системе: по отчёту его создателей, каждый разряд числа хранил кольцевой счётчик из десяти ступеней, по ступени на цифру от 0 до 9, а десять таких счётчиков составляли один накопитель. Годом раньше Джон фон Нейман в черновике отчёта о следующей машине, EDVAC, предложил другое. Раз элементы машины имеют два устойчивых состояния, писал он, естественно считать в системе, где цифр тоже две, и двоичная арифметика устроена проще любой другой, особенно десятичной.',
      'ENIAC, finished in 1946, computed in the familiar decimal system: by its builders’ report, each digit of a number was held by a ring counter of ten stages, one stage per digit from 0 to 9, and ten such counters made up one accumulator. A year earlier John von Neumann, in the draft report on the next machine, EDVAC, proposed something else. Since the elements of the machine have two stable states, he wrote, it is natural to compute in a system whose digits are two-valued too, and binary arithmetic has a simpler structure than any other, particularly the decimal one.',
    )),
    text(
      'situation',
      `На складе программа учёта показала отрицательный остаток коробок, хотя коробок было сто и приехало ещё сто. В программе нет ни одной ошибки, которую видно в тексте: она сложила два числа и записала ответ. Причина лежит ниже, в том, как процессор хранит и складывает числа, и этот модуль разбирает это устройство от одного разряда до 32-разрядной схемы, которая понадобится процессору в модуле 11.\n\nНачнём с записи числа. В числе 305 тройка значит триста, а не три, потому что стоит в разряде сотен: вес каждого разряда в десять раз больше веса соседа справа. Такая запись называется позиционной, и десятка в ней ничем не выделена. Если каждый следующий разряд весит вдвое больше предыдущего, а цифр только две, 0 и 1, получается [[arch.positional-binary|двоичная запись]]: 1101 = 8 + 4 + 0 + 1 = 13. Её удобно хранить на переключателях, потому что у переключателя тоже два положения.\n\nМодель ниже показывает счётчик из колёс, как в одометре автомобиля, и уже немного посчитала. Нажмите кнопку «+1», на которую укажет метка, и посмотрите, когда колесо толкает соседа.`,
      `At a warehouse the stock program showed a negative number of boxes, although there were a hundred boxes and another hundred arrived. The program has no mistake you can see in its text: it added two numbers and stored the answer. The cause lies lower down, in how the processor stores and adds numbers, and this module takes that machinery apart from a single bit up to the 32-bit circuit the processor of module 11 will need.\n\nLet us start with how a number is written. In the number 305 the three means three hundred, not three, because it sits in the hundreds place: each place weighs ten times as much as its right-hand neighbour. Such notation is called positional, and ten has nothing special in it. If each next place weighs twice as much as the one before and there are only two digits, 0 and 1, we get [[arch.positional-binary|binary notation]]: 1101 = 8 + 4 + 0 + 1 = 13. It is convenient to store on switches, because a switch has two positions too.\n\nThe model below shows a counter of drums, like a car’s odometer, and has already counted a little. Press the button “+1” the marker points to, and see when a drum pushes its neighbour.`,
      'hook',
    ),
    ex('odometer', 'arch.m07.odometer', {
      howto: bi('Кнопки над схемой прибавляют к счётчику 1 или 16 и сбрасывают его в ноль. Ручка «Основание» меняет число цифр на колесе, а переключатель «Группировать по 4 колеса» появляется при основании 2. Щёлкните по колесу или по числу под ним, чтобы прочитать, что оно значит.', 'The buttons above the drawing add 1 or 16 to the counter and reset it to zero. The knob “Base” changes the number of digits on a drum, and the switch “Group the drums by four” appears at base 2. Tap a drum or the number under it to read what it means.'),
      caption: bi('Двоичное колесо переходит через последнюю цифру на каждом втором шаге, поэтому переносы случаются чаще, а колёс для того же числа нужно больше: восемь двоичных колёс на числа до 255 по сравнению с тремя десятичными. Зато каждое колесо знает только 0 и 1.', 'A binary drum passes its last digit on every second step, so carries happen more often, and the same number needs more drums: eight binary drums for numbers up to 255, compared with three decimal ones. In return each drum knows only 0 and 1.'),
    }),
    quiz('bin-dec', [BIN_DEC.id], 'try', bi('Из двоичной в десятичную', 'From binary to decimal')),
    text(
      'hex',
      `Длинную двоичную запись человеку трудно читать: 1011 0110 0011 1100 легко переписать с ошибкой. Поэтому разряды группируют по четыре. Четыре двоичных разряда дают числа от 0 до 15, столько же, сколько одна цифра в системе с основанием 16, где после 9 идут буквы A = 10, B = 11 и дальше до F = 15. Каждую четвёрку заменяет одна [[arch.hex|шестнадцатеричная цифра]], и то же число записывается как 0xB63C. Приставка 0x в программах говорит, что дальше идёт шестнадцатеричная запись.\n\nПереводить туда и обратно можно по четвёркам, не считая само число: 0xB = 1011, 0x6 = 0110. Включите в модели переключатель «Группировать по 4 колеса» при основании 2 и посмотрите, как каждая четвёрка колёс превращается в одну цифру.`,
      `Long binary notation is hard for people to read: 1011 0110 0011 1100 is easy to copy wrongly. So the bits are grouped by four. Four binary places give the numbers 0 to 15, as many as one digit in the system of base 16, where the letters A = 10, B = 11 and on up to F = 15 follow 9. Each group of four is replaced by one [[arch.hex|hexadecimal digit]], and the same number is written as 0xB63C. The prefix 0x in programs says that hexadecimal notation follows.\n\nYou can convert back and forth by fours without working out the number itself: 0xB = 1011, 0x6 = 0110. Turn on the switch “Group the drums by four” at base 2 in the model and watch each group of four drums become one digit.`,
    ),
    quiz('hex-bin', [HEX_BIN.id], 'try', bi('Из шестнадцатеричной в двоичную', 'From hexadecimal to binary')),
    text(
      'width',
      `У колёс одометра есть последнее колесо, и у схемы тоже: она хранит и складывает числа фиксированным числом разрядов. Это число называют [[arch.word-width|разрядностью]], или шириной слова, а сами разряды вместе — словом. В слово из n разрядов помещается 2ⁿ разных чисел: 256 в восемь разрядов, 65${NB}536 в шестнадцать и больше четырёх миллиардов в тридцать два. Когда счётчик доходит до последнего числа, следующий перенос уходит за край, и все колёса возвращаются к нулю, как это случилось в модели на числе 256. В следующем уроке этот край окажется причиной ошибки склада.`,
      `An odometer has a last drum, and so does a circuit: it stores and adds numbers in a fixed number of bits. This number is called the [[arch.word-width|word width]], and the bits together are a word. A word of n bits holds 2ⁿ different numbers: 256 in eight bits, 65,536 in sixteen and more than four billion in thirty-two. When the counter reaches its last number, the next carry goes over the edge, and every drum comes back to zero, as happened in the model at 256. In the next lesson this edge turns out to be the cause of the warehouse error.`,
    ),
    quiz('exit', [WIDTH16.id], 'exit'),
  ],
};

// ── 7.2 ──

const L2: Lesson = {
  id: 'arch.twos-complement',
  block: 'arch',
  title: bi('Отрицательные числа и переполнение', 'Negative numbers and overflow'),
  summary: bi(
    'Вы двигаете стрелку по колесу чисел, видите, где у слова без знака перенос уходит за край, а слово со знаком меняет знак, узнаёте, как дополнительный код записывает отрицательные числа, и находите причину ошибки склада.',
    'You move the pointer around the number wheel, see where an unsigned word loses its carry and a signed word changes its sign, learn how two’s complement writes negative numbers, and find the cause of the warehouse error.',
  ),
  introduces: ['arch.unsigned-overflow', 'arch.twos-complement', 'arch.flags'],
  uses: ['arch.positional-binary', 'arch.word-width', 'arch.hex'],
  tier: 'core',
  minutes: 30,
  sources: both(M7.eniac, S.harrisRiscv, S.csapp),
  sections: [
    story(bi(
      'Отрицательные числа заботили уже создателей ENIAC. В его накопителях знак числа хранил отдельный счётчик, а вычитание, как сказано в отчёте о машине, выполнялось сложением: уменьшаемое складывалось с отрицательным вычитаемым, а отрицательное число записывалось дополнением до степени десяти. Двоичные машины взяли тот же приём, только дополняют они до степени двойки.',
      'Negative numbers concerned the builders of ENIAC already. In its accumulators a separate counter held the sign of a number, and subtraction, as the report on the machine says, was done by addition: the minuend was added to the negative of the subtrahend, and a negative number was written as a complement with respect to a power of ten. Binary machines took the same trick, only they complement with respect to a power of two.',
    )),
    text(
      'wheel-intro',
      `Разложим все слова из четырёх разрядов по кругу, от 0000 до 1111, как цифры на циферблате. Прибавить единицу значит сдвинуть стрелку на одно деление по часовой стрелке, а за словом 1111 снова идёт 0000. Снаружи круга эти слова подписаны как числа без знака, от 0 до 15.\n\nВнутри круга те же слова подписаны как числа со знаком, от −8 до 7. Стрелка и сумматор одни и те же, меняется только то, как мы читаем слово. Модель уже сложила 6 и 3 и показала результат в обоих прочтениях. Нажмите кнопку «Прибавить 1», на которую укажет метка, и посмотрите, что происходит на каждом из двух швов круга.`,
      `Let us lay out all the words of four bits around a circle, from 0000 to 1111, like the numbers on a clock face. Adding one means moving the pointer one step clockwise, and after the word 1111 comes 0000 again. Outside the circle these words are labelled as unsigned numbers, 0 to 15.\n\nInside the circle the same words are labelled as signed numbers, −8 to 7. The pointer and the adder are the same; only the way we read the word changes. The model has already added 6 and 3 and shown the result in both readings. Press the button “Add 1” the marker points to, and see what happens at each of the two seams of the circle.`,
      'hook',
    ),
    ex('wheel', 'arch.m07.wheel', {
      howto: bi('Кнопки над схемой прибавляют 1 или четверть круга, а кнопка «Склад» ставит на колесо случай из начала модуля. Ручка «Ширина слова» меняет число разрядов. Щёлкните по шву, по кольцу или по флагу, чтобы прочитать, что он значит.', 'The buttons above the drawing add 1 or a quarter turn, and the button “Warehouse” puts the case from the start of the module on the wheel. The knob “Word width” changes the number of bits. Tap a seam, a ring or a flag to read what it means.'),
      caption: bi('На синем шву перенос из старшего разряда суммы без знака уходит за край слова, а на красном сумма со знаком меняет знак. Сумматор в обоих случаях делает одно и то же, а флаги C и V сообщают программе, какой из швов пройден.', 'At the blue seam an unsigned sum loses the carry out of its top bit, and at the red one a signed sum changes its sign. The adder does the same thing in both cases, and flags C and V tell the program which seam was crossed.'),
    }),
    quiz('flags', [FLAGS_8.id], 'try', bi('Какие флаги поднимутся', 'Which flags will rise')),
    text(
      'complement',
      `Почему после 0111 = 7 идёт −8, а не 8? Так устроен [[arch.twos-complement|дополнительный код]]: старший разряд слова весит не плюс 8, а минус 8. Слово 1000 = −8, слово 1111 = −8 + 4 + 2 + 1 = −1, и в общем случае число −x записано так же, как число без знака 2ⁿ − x. Поэтому второе название этой записи — «вычитание из 2ⁿ»: −3 в четырёх разрядах — это 16 − 3 = 13 = 1101. На практике −x получают быстрее: переворачивают все разряды x и прибавляют единицу, 0011 → 1100 → 1101.\n\nДополнительный код выбрали потому, что числа со знаком складывает тот же сумматор, что и числа без знака, и вычитать им тоже можно: a − b = a + (−b).`,
      `Why does −8 follow 0111 = 7, and not 8? This is how [[arch.twos-complement|two’s complement]] works: the top bit of a word weighs not plus 8 but minus 8. The word 1000 = −8, the word 1111 = −8 + 4 + 2 + 1 = −1, and in general the number −x is written like the unsigned number 2ⁿ − x. This is why the notation is also described as “subtraction from 2ⁿ”: −3 in four bits is 16 − 3 = 13 = 1101. In practice −x is found faster: flip every bit of x and add one, 0011 → 1100 → 1101.\n\nTwo’s complement was chosen because the same adder that adds unsigned numbers adds signed ones, and it can subtract as well: a − b = a + (−b).`,
    ),
    text(
      'flags-text',
      `Сумматору неважно, как читать слово, но программе важно, и поэтому вместе с суммой он выдаёт несколько [[arch.flags|флагов]]. Флаг C равен 1, когда из старшего разряда вышел перенос: для чисел без знака это [[arch.unsigned-overflow|переполнение без знака]], сумма не поместилась в слово. Флаг V равен 1, когда оба слагаемых одного знака, а сумма другого: для чисел со знаком это переполнение. Флаг N повторяет старший разряд результата, флаг Z говорит, что результат равен нулю.`,
      `The adder does not care how a word is read, but the program does, so along with the sum the adder outputs several [[arch.flags|flags]]. Flag C is 1 when a carry came out of the top bit: for unsigned numbers this is an [[arch.unsigned-overflow|unsigned overflow]], the sum did not fit in the word. Flag V is 1 when both addends have the same sign and the sum has the other: for signed numbers this is an overflow. Flag N repeats the top bit of the result, and flag Z says the result is zero.`,
    ),
    quiz('neg5', [NEG5.id], 'try', bi('Отрицательное число в байте', 'A negative number in a byte')),
    text(
      'store',
      `Теперь вернёмся на склад. Нажмите в модели кнопку «Склад: 100 + 100 в байте со знаком». Счётчик хранил остаток в одном байте со знаком, то есть числа от −128 до 127. Сто коробок помещались, а двести уже нет: сумма 0110 0100 + 0110 0100 = 1100 1000 перешла красный шов, и тот же байт читается как −56. Процессор поднял флаг V, но программа его не проверила. Исправить можно по-разному: взять слово шире, проверять флаг переполнения после сложения или хранить остаток без знака, если он не бывает отрицательным. Шов при этом никуда не исчезает, он только отодвигается.`,
      `Now back to the warehouse. Press the button “Warehouse: 100 + 100 in a signed byte” in the model. The counter kept the stock in one signed byte, that is the numbers −128 to 127. A hundred boxes fitted, but two hundred did not: the sum 0110 0100 + 0110 0100 = 1100 1000 crossed the red seam, and the same byte reads as −56. The processor raised flag V, but the program did not check it. It can be fixed in several ways: take a wider word, check the overflow flag after the addition, or keep the stock unsigned if it is never negative. The seam does not go away; it only moves further off.`,
    ),
    quiz('exit', [STORE16.id], 'exit'),
  ],
};

// ── 7.3 ──

const L3: Lesson = {
  id: 'arch.adders',
  block: 'arch',
  title: bi('Сумматор своими руками', 'An adder by hand'),
  summary: bi(
    'Вы собираете в редакторе полусумматор, полный сумматор из двух полусумматоров, четырёхразрядный сумматор с последовательным переносом и смотрите его задержку на осциллограмме, а потом заставляете тот же сумматор вычитать.',
    'You build a half adder in the editor, a full adder from two half adders and a 4-bit ripple-carry adder, watch its delay on the waveform, and then make the same adder subtract.',
  ),
  introduces: ['arch.half-adder', 'arch.full-adder', 'arch.ripple-carry'],
  uses: ['arch.positional-binary', 'arch.twos-complement', 'arch.flags', 'arch.nand-nor-xor', 'arch.not-and-or', 'arch.propagation-delay', 'arch.critical-path'],
  tier: 'core',
  minutes: 40,
  sources: both(M7.edvac, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'column',
      `В двоичной записи складывают столбиком так же, как в десятичной, только таблица сложения короче: 0 + 0 = 0, 0 + 1 = 1, а 1 + 1 = 10, то есть ноль в этом разряде и единица переноса в следующий. Сложение двух битов даёт два бита ответа, и у каждого из них своя логическая функция. Младший бит суммы равен 1, когда слагаемые различаются, и это функция исключающего ИЛИ. Перенос равен 1, когда оба слагаемых равны 1, и это функция И. Схему из этих двух вентилей называют [[arch.half-adder|полусумматором]].\n\nРедактор откроется готовым полусумматором, который уже перебирает все четыре случая. Посмотрите его, нажмите «Собрать самому» и соберите такой же. Готовая схема попадёт в вашу библиотеку под именем HA.`,
      `In binary you add in columns just as in decimal, only the addition table is shorter: 0 + 0 = 0, 0 + 1 = 1, and 1 + 1 = 10, that is zero in this place and a carry of one into the next. Adding two bits gives two bits of answer, and each has its own logic function. The low bit of the sum is 1 when the addends differ: this is XOR. The carry is 1 when both addends are 1: this is AND. The circuit of these two gates is called a [[arch.half-adder|half adder]].\n\nThe editor opens with a ready half adder that is already going through all four cases. Look at it, press “Build it yourself” and build the same. The finished circuit goes into your library under the name HA.`,
      'hook',
      bi('Полусумматор', 'A half adder'),
    ),
    editor('ha', HA_EDITOR),
    text(
      'full',
      `В столбике у каждого разряда, кроме младшего, слагаемых не два, а три: разряд a, разряд b и перенос из соседнего разряда справа. Схему, которая складывает три бита и выдаёт бит суммы и перенос, называют [[arch.full-adder|полным сумматором]]. Её удобно собрать из двух полусумматоров: первый складывает a и b, второй прибавляет к их сумме перенос cin. Перенос наружу нужен, если он появился хотя бы в одном из них, поэтому два переноса соединяет вентиль ИЛИ. Оба сразу равны 1 быть не могут: если первый полусумматор дал перенос, его бит суммы равен 0, и второй полусумматор переноса уже не даст.`,
      `In a column every place except the lowest has three addends, not two: digit a, digit b and the carry from the right-hand neighbour. The circuit that adds three bits and outputs a sum bit and a carry is called a [[arch.full-adder|full adder]]. It is convenient to build from two half adders: the first adds a and b, the second adds the carry cin to their sum. A carry out is needed if it appeared in at least one of them, so an OR gate joins the two carries. Both cannot be 1 at once: if the first half adder gave a carry, its sum bit is 0, and the second half adder will give no carry.`,
      'explain',
      bi('Полный сумматор', 'A full adder'),
    ),
    editor('fa', FA_EDITOR),
    text(
      'ripple',
      `Чтобы сложить четырёхразрядные числа, поставим четыре полных сумматора в ряд и соединим выход переноса каждого со входом переноса соседа слева. Так устроен [[arch.ripple-carry|сумматор с последовательным переносом]]: он повторяет сложение столбиком, разряд за разрядом. Быстрота у него тоже как у столбика: старший разряд не может закончить, пока не получит перенос, а перенос идёт через все разряды по очереди. В модуле 6 вы видели, что у каждого вентиля есть задержка; здесь она складывается вдоль самого длинного пути, от младшего разряда к старшему.\n\nРедактор покажет работающий сумматор из четырёх полных сумматоров на сложении 7 + 1 и 15 + 1. Откройте осциллограмму и посмотрите, как разряды суммы меняются не сразу, а один за другим. Потом соберите такой же из своих микросхем FA: разветвители и сборщик уже стоят на местах.`,
      `To add 4-bit numbers, let us put four full adders in a row and join the carry output of each to the carry input of its left-hand neighbour. This is a [[arch.ripple-carry|ripple-carry adder]]: it repeats column addition, place by place. Its speed is like a column’s too: the top place cannot finish until it gets its carry, and the carry goes through all the places in turn. In module 6 you saw that every gate has a delay; here the delays add up along the longest path, from the lowest place to the highest.\n\nThe editor shows a working adder of four full adders on the sums 7 + 1 and 15 + 1. Open the waveform and see how the bits of the sum change not all at once but one after another. Then build the same from your FA chips: the splitters and the merger are already in place.`,
      'practice',
      bi('Четыре разряда', 'Four places'),
    ),
    editor('add4', ADD4_EDITOR),
    quiz('bug', [CARRY_BUG.id], 'try', bi('Найдите ошибку в переносе', 'Find the mistake in the carry')),
    text(
      'sub',
      `Вычитатель отдельно собирать не нужно. В прошлом уроке вы видели, что a − b = a + (−b), а −b получается, если перевернуть все разряды b и прибавить единицу. Перевернуть разряд по сигналу умеет исключающее ИЛИ: b ⊕ 0 = b, b ⊕ 1 = ¬b. Единицу прибавляет вход переноса младшего разряда, который при сложении стоит в нуле. Значит, один провод sub решает всё: он идёт на вторые входы вентилей исключающего ИЛИ перед b и на вход переноса сумматора.\n\nВыход переноса при вычитании тоже несёт смысл: он равен 1, когда a не меньше b, и 0, когда понадобился заём. Соберите сумматор-вычитатель из вашей микросхемы ADD4.`,
      `You do not need to build a separate subtractor. In the last lesson you saw that a − b = a + (−b), and −b comes from flipping every bit of b and adding one. XOR can flip a bit on a signal: b ⊕ 0 = b, b ⊕ 1 = ¬b. The one is added by the carry input of the lowest place, which is held at zero for an addition. So a single wire sub decides everything: it goes to the second inputs of XOR gates in front of b and to the adder’s carry input.\n\nThe carry output means something in a subtraction too: it is 1 when a is not less than b, and 0 when a borrow was needed. Build the adder-subtractor from your ADD4 chip.`,
      'practice',
      bi('Вычитание на том же сумматоре', 'Subtraction on the same adder'),
    ),
    editor('addsub4', ADDSUB4_EDITOR),
    quiz('exit', [SUB_HOW.id], 'exit'),
  ],
};

// ── 7.4 ──

const L4: Lesson = {
  id: 'arch.fast-carry',
  block: 'arch',
  title: bi('Как ускорить перенос', 'How to speed up the carry'),
  summary: bi(
    'Вы смотрите, как перенос бежит через 32 разряда при сложении 0x7FFFFFFF + 1, включаете ускоренный перенос и сравниваете время, разбираете сигналы g и p и собираете четырёхразрядный сумматор, который укладывается в пять задержек вентиля.',
    'You watch the carry run through 32 places in the sum 0x7FFFFFFF + 1, switch on carry lookahead and compare the times, work out the signals g and p, and build a 4-bit adder that fits in five gate delays.',
  ),
  introduces: ['arch.carry-lookahead'],
  uses: ['arch.ripple-carry', 'arch.full-adder', 'arch.critical-path', 'arch.propagation-delay', 'arch.sum-of-products', 'arch.hex'],
  tier: 'core',
  minutes: 30,
  sources: both(M7.ls181, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'why',
      `Процессор складывает 32-разрядные числа, и сумматор с последовательным переносом тратит на каждый разряд по две задержки вентиля. При сложении 0x7FFFFFFF + 1 перенос рождается в младшем разряде и проходит все 32 полных сумматора, прежде чем старший разряд узнает ответ. Весь процессор работает в ритме самой медленной своей схемы, поэтому медленный сумматор замедлил бы каждую команду.\n\nМодель ниже прогоняет это сложение в движке логических схем в режиме событий и уже показала, как разряды суммы устанавливаются справа налево. Включите переключатель «Ускоренный перенос», на который укажет метка, и сравните время на шкале.`,
      `The processor adds 32-bit numbers, and a ripple-carry adder spends two gate delays on every place. In the sum 0x7FFFFFFF + 1 the carry is born in the lowest place and passes all 32 full adders before the top place learns the answer. The whole processor works to the beat of its slowest circuit, so a slow adder would slow down every instruction.\n\nThe model below runs this addition in the logic engine in event mode and has already shown the bits of the sum settling from right to left. Switch on “Carry lookahead” where the marker points, and compare the times on the scale.`,
      'hook',
    ),
    ex('carry', 'arch.m07.carry', {
      howto: bi('Ручка «Что складываем» выбирает пример, переключатель «Ускоренный перенос» меняет сумматор. Кнопки шагов проходят запись движка по времени. Щёлкните по клетке, по шкале или по слагаемым, чтобы прочитать, что они показывают.', 'The knob “What we add” picks an example, and the switch “Carry lookahead” changes the adder. The step buttons go through the engine’s record in time. Tap a cell, the scale or the addends to read what they show.'),
      caption: bi('Перенос бежит далеко только там, где в слагаемом длинная цепочка единиц, но схема должна успевать при любых слагаемых, и её задержку задаёт худший случай. Ускоренный перенос сокращает этот худший случай в несколько раз.', 'The carry runs far only where an addend has a long chain of ones, but the circuit must keep up with any addends, and its delay is set by the worst case. Carry lookahead cuts this worst case several times over.'),
    }),
    quiz('delay', [DELAY16.id], 'try', bi('Задержка сумматора', 'The delay of an adder')),
    text(
      'gp',
      `Посмотрим на один разряд. Если a = b = 1, он выдаст перенос, что бы ни пришло снизу: говорят, что разряд порождает перенос, g = a·b. Если из a и b единице равно только одно, разряд пропускает перенос: выдаст его, только если получил, p = a ⊕ b. Если a = b = 0, перенос гаснет. Тогда перенос из разряда i равен c₍ᵢ₊₁₎ = gᵢ + pᵢ·cᵢ, и эту формулу можно раскрыть до самого низа: c₂ = g₁ + p₁·g₀ + p₁·p₀·c₀.\n\nКаждый перенос стал суммой произведений из g, p и входного переноса, а сумму произведений, как вы знаете из модуля 6, собирают двумя слоями вентилей. Значит, все переносы считаются одновременно, за три задержки после входов: одна на g и p, одна на И, одна на ИЛИ. Это и называют [[arch.carry-lookahead|ускоренным переносом]]. Для 32 разрядов произведения стали бы слишком длинными, поэтому разряды объединяют в группы по четыре, а группы снова в группы, и число уровней растёт как логарифм ширины.`,
      `Let us look at one place. If a = b = 1, it outputs a carry whatever comes from below: the place is said to generate a carry, g = a·b. If one of a and b is 1, the place propagates the carry: it outputs one only if it got one, p = a ⊕ b. If a = b = 0, the carry dies. Then the carry out of place i is c₍ᵢ₊₁₎ = gᵢ + pᵢ·cᵢ, and this formula can be unrolled all the way down: c₂ = g₁ + p₁·g₀ + p₁·p₀·c₀.\n\nEvery carry has become a sum of products of g, p and the incoming carry, and a sum of products, as you know from module 6, is built from two layers of gates. So all the carries are computed at the same time, three delays after the inputs: one for g and p, one for AND, one for OR. This is [[arch.carry-lookahead|carry lookahead]]. For 32 places the products would get too long, so the places are joined into groups of four and the groups into groups again, and the number of levels grows as the logarithm of the width.`,
    ),
    quiz('gp-q', [GP.id], 'try', bi('Порождает или пропускает', 'Generate or propagate')),
    text(
      'task',
      `Так поступали и в настоящих микросхемах. В техническом описании микросхемы SN74LS181 компании Texas Instruments, которая складывает четырёхразрядные числа и выполняет над ними логические операции, указано типичное время сложения: 24${NB}нс для четырёх разрядов, 40${NB}нс для восьми, когда две микросхемы соединены последовательным переносом, и 44${NB}нс для шестнадцати, когда четыре микросхемы получают перенос от отдельной микросхемы ускоренного переноса. Вдвое больше разрядов обошлось всего в 4${NB}нс.\n\nТеперь соберите четырёхразрядный сумматор, в котором самый медленный путь не длиннее пяти задержек вентиля. Редактор покажет для сравнения сумматор из полных сумматоров, которому нужно девять. Панель «Счётчики» показывает задержку вашей схемы, а проверка сверит её с пределом.`,
      `Real chips did the same. The data sheet of the Texas Instruments SN74LS181, a chip that adds 4-bit numbers and performs logic operations on them, gives typical addition times: 24 ns for four bits, 40 ns for eight, when two chips are joined by ripple carry, and 44 ns for sixteen, when four chips get their carries from a separate lookahead generator chip. Twice as many bits cost only 4 ns more.\n\nNow build a 4-bit adder whose slowest path is at most five gate delays. For comparison, the editor shows an adder of full adders, which needs nine. The panel “Counts” shows the delay of your circuit, and the check compares it with the limit.`,
      'practice',
      bi('Блок ускоренного переноса', 'A carry-lookahead block'),
    ),
    editor('cla4', CLA4_EDITOR),
  ],
};

// ── 7.5 ──

const L5: Lesson = {
  id: 'arch.alu',
  block: 'arch',
  title: bi('АЛУ и флаги', 'The ALU and flags'),
  summary: bi(
    'Вы разбираете один разряд АЛУ, где мультиплексор выбирает между суммой и логическими операциями, собираете его, собираете четырёхразрядное АЛУ с флагами и видите, как движок размножает проверенный разряд до 32 разрядов.',
    'You work through one bit of an ALU, where a multiplexer chooses between the sum and the logic operations, build it, build a 4-bit ALU with flags, and see the engine replicate the checked slice to 32 bits.',
  ),
  introduces: ['arch.alu', 'arch.bit-slice'],
  uses: ['arch.full-adder', 'arch.ripple-carry', 'arch.flags', 'arch.mux', 'arch.twos-complement', 'arch.carry-lookahead'],
  tier: 'core',
  minutes: 40,
  sources: both(M7.ls181, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'idea',
      `Процессору нужно не только складывать: ему нужны разность, поразрядные И, ИЛИ и исключающее ИЛИ, сравнение. Можно было бы поставить отдельную схему на каждую операцию, но выход у процессора один, и результат нужен один. Поэтому все операции считаются одновременно, а мультиплексор по коду операции пропускает на выход нужный результат. Такую схему называют [[arch.alu|АЛУ]], арифметико-логическим устройством.\n\nSN74LS181 из прошлого урока — как раз такая схема: по описанию, она выполняет 16 арифметических операций над двумя четырёхразрядными словами и по сложности равна 75 вентилям. Мы соберём АЛУ поменьше, начав с одного разряда.`,
      `A processor needs more than addition: it needs the difference, bitwise AND, OR and XOR, a comparison. One could put a separate circuit for each operation, but the processor has one output and needs one result. So all the operations are computed at once, and a multiplexer passes the needed result to the output by an operation code. Such a circuit is called an [[arch.alu|ALU]], an arithmetic logic unit.\n\nThe SN74LS181 from the last lesson is such a circuit: by its description it performs 16 arithmetic operations on two 4-bit words and has the complexity of 75 gates. We will build a smaller ALU, starting with a single bit.`,
      'hook',
    ),
    text(
      'slice-example',
      `Разберём один разряд. На входе разряды a и b, перенос cin, бит binv и двухбитный код op. Первым делом вентиль исключающего ИЛИ переворачивает b, когда binv = 1. Затем четыре части схемы считают одновременно a·b, a + b в смысле ИЛИ, a ⊕ b и бит суммы полного сумматора a + b + cin. Мультиплексор на четыре входа по коду op выбирает один из них, а выход переноса всегда берётся у полного сумматора.\n\nЗачем binv? Вычитание a − b — это a + ¬b + 1: переверните b, поставьте cin = 1 и выберите сумму. Готовая схема в редакторе уже перебирает коды операций, и последний шаг показывает вычитание. Соберите такой же разряд, и он попадёт в библиотеку под именем ALU1.`,
      `Let us work through one bit. The inputs are bits a and b, the carry cin, the bit binv and a two-bit code op. First an XOR gate flips b when binv = 1. Then four parts of the circuit compute at once a·b, a OR b, a ⊕ b and the sum bit of a full adder a + b + cin. A four-input multiplexer picks one of them by the code op, and the carry output always comes from the full adder.\n\nWhy binv? The subtraction a − b is a + ¬b + 1: flip b, set cin = 1 and pick the sum. The ready circuit in the editor is already going through the operation codes, and the last step shows a subtraction. Build the same slice: it goes into the library under the name ALU1.`,
      'practice',
      bi('Один разряд АЛУ', 'One bit of an ALU'),
    ),
    editor('alu1', ALU1_EDITOR),
    text(
      'slice',
      `Разряд АЛУ устроен так, что его копии можно ставить рядом: входы op и binv общие для всех, а перенос идёт от каждой копии к соседу слева. Схему с входом и выходом переноса, из копий которой складывается слово любой ширины, называют [[arch.bit-slice|разрядным срезом]]. Когда ваш ALU1 прошёл проверку, движок курса размножил его: в библиотеке появилась микросхема ALU1x32 из 32 ваших разрядов, соединённых цепочкой переносов. Она понадобится в лабораторной.\n\nЗаново перебирать все входы 32-разрядной схемы не нужно, да и невозможно. Разряд проверен на всех своих сочетаниях, а соединения между копиями одинаковы, поэтому движок проверяет размноженную схему выборочно, на случайных и граничных векторах.`,
      `An ALU slice is made so that its copies can stand side by side: inputs op and binv are shared by all, and the carry goes from each copy to its left-hand neighbour. A circuit with a carry input and output from whose copies a word of any width is built is called a [[arch.bit-slice|bit slice]]. When your ALU1 passed the check, the course engine replicated it: the library now has the chip ALU1x32 of 32 of your slices joined by a chain of carries. The lab will need it.\n\nGoing through every input of the 32-bit circuit again is neither needed nor possible. The slice is checked on all its combinations, and the connections between the copies are identical, so the engine checks the replicated circuit by sample, on random and edge vectors.`,
    ),
    quiz('slice-q', [SLICE.id], 'try', bi('Зачем хватает одного разряда', 'Why one slice is enough')),
    text(
      'alu4-text',
      `Теперь соберите четырёхразрядное АЛУ с флагами. Кроме сложения, вычитания и трёх логических операций у него есть сравнение «меньше» для чисел со знаком: y = 1, если a < b. Его дают флаги вычитания: a < b, когда разность a − b отрицательна, но если при вычитании случилось переполнение, знак разности перевёрнут, поэтому «меньше» равно N ⊕ V. Флаги z и n считаются по результату, а c и v берутся у сумматора при сложении и вычитании.\n\nКод операции четырёхбитный, и его биты выбраны так же, как в лабораторной: младшие три бита выбирают операцию, а старший отличает вычитание от сложения. Редактор покажет АЛУ из четырёх копий разряда, которое уже работает; его можно взять за основу.`,
      `Now build a 4-bit ALU with flags. Besides addition, subtraction and three logic operations it has a signed “less than” comparison: y = 1 if a < b. The flags of a subtraction give it: a < b when the difference a − b is negative, but if the subtraction overflowed, the sign of the difference is flipped, so “less than” equals N ⊕ V. Flags z and n come from the result, and c and v come from the adder for addition and subtraction.\n\nThe operation code has four bits, and they are chosen as in the lab: the low three bits pick the operation, and the top bit tells subtraction from addition. The editor shows an ALU of four copies of the slice that already works; you can take it as a starting point.`,
      'practice',
      bi('АЛУ на четыре разряда', 'A 4-bit ALU'),
    ),
    editor('alu4', ALU4_EDITOR),
    quiz('exit', [ALU_FLAGS.id], 'exit'),
  ],
};

// ── 7.6 ──

const L6: Lesson = {
  id: 'arch.shift-multiply',
  block: 'arch',
  title: bi('Сдвиг и умножение', 'Shift and multiplication'),
  summary: bi(
    'Вы узнаёте, как сдвигатель-«бочка» сдвигает слово на любое число разрядов за пять ступеней, перемножаете числа столбиком в двоичной записи и смотрите, как умножитель складывает частичные произведения по одному и деревом.',
    'You learn how a barrel shifter shifts a word by any number of places in five stages, multiply numbers in columns in binary, and watch a multiplier add the partial products one at a time and in a tree.',
  ),
  introduces: ['arch.shifter', 'arch.multiplier'],
  uses: ['arch.mux', 'arch.positional-binary', 'arch.ripple-carry', 'arch.alu', 'arch.critical-path'],
  tier: 'core',
  minutes: 30,
  sources: both(S.harrisRiscv, S.pattersonRiscv, S.csapp),
  sections: [
    text(
      'shift',
      `В десятичной записи приписать ноль справа значит умножить на десять. В двоичной записи сдвиг на один разряд влево умножает на 2, а сдвиг вправо делит на 2 и отбрасывает остаток: 0110 = 6, 1100 = 12, 0011 = 3. Поэтому сдвиги нужны процессору постоянно, и схема, которая сдвигает слово на заданное число разрядов, называется [[arch.shifter|сдвигателем]].\n\nСдвигать по одному разряду за такт медленно. Сдвигатель-«бочка» делает это за несколько ступеней мультиплексоров: первая ступень сдвигает на 16 разрядов или пропускает слово как есть, смотря по биту 4 величины сдвига, вторая сдвигает на 8 по биту 3, и дальше на 4, 2 и 1. Любое число от 0 до 31 складывается из этих степеней двойки, поэтому пяти ступеней хватает для 32-разрядного слова. В лабораторной вы соберёте такой сдвигатель сами.`,
      `In decimal, appending a zero on the right multiplies by ten. In binary a shift one place left multiplies by 2, and a shift right divides by 2 and drops the remainder: 0110 = 6, 1100 = 12, 0011 = 3. This is why a processor needs shifts all the time, and the circuit that shifts a word by a given number of places is called a [[arch.shifter|shifter]].\n\nShifting one place per clock step is slow. A barrel shifter does it in a few stages of multiplexers: the first stage shifts by 16 places or passes the word as it is, depending on bit 4 of the shift amount, the second shifts by 8 by bit 3, and on by 4, 2 and 1. Any number from 0 to 31 is a sum of these powers of two, so five stages are enough for a 32-bit word. In the lab you will build such a shifter yourself.`,
      'hook',
    ),
    text(
      'right',
      `Сдвиг вправо бывает двух видов. Логический сдвиг вписывает слева нули и годится для чисел без знака. Для чисел со знаком нули испортили бы знак: −8 = 1000, и логический сдвиг на один разряд дал бы 0100 = 4. Арифметический сдвиг вписывает слева копии старшего разряда, 1000 → 1100 = −4, и для отрицательного числа тоже делит на 2.`,
      `A shift right comes in two kinds. A logical shift writes zeros on the left and suits unsigned numbers. For signed numbers zeros would spoil the sign: −8 = 1000, and a logical shift by one place would give 0100 = 4. An arithmetic shift writes copies of the top bit on the left, 1000 → 1100 = −4, and it divides by 2 for a negative number too.`,
    ),
    quiz('stages', [STAGES64.id], 'try', bi('Ступени сдвигателя', 'The stages of a shifter')),
    text(
      'multiply',
      `Умножение столбиком в двоичной записи проще десятичного: каждая цифра множителя равна 0 или 1, поэтому каждая строка столбика — либо ноль, либо множимое, сдвинутое влево на номер этой цифры. Эти строки называют частичными произведениями, и остаётся их сложить. [[arch.multiplier|Умножитель]] может складывать их одним сумматором по очереди, тогда на восьмиразрядный множитель уходит восемь сложений подряд. А может поставить несколько сумматоров и складывать частичные произведения попарно.\n\nМодель ниже умножает 13 на 11 первым способом и уже показала все восемь шагов. Включите переключатель «Дерево сумматоров», на который укажет метка, и посчитайте, сколько сложений теперь стоит в ряд.`,
      `Column multiplication in binary is simpler than in decimal: each digit of the multiplier is 0 or 1, so each row of the column is either zero or the multiplicand shifted left by that digit’s place. These rows are called partial products, and all that remains is to add them. A [[arch.multiplier|multiplier]] can add them one at a time with one adder, and then an 8-bit multiplier costs eight additions in a row. Or it can use several adders and add the partial products in pairs.\n\nThe model below multiplies 13 by 11 the first way and has already shown all eight steps. Switch on “Adder tree” where the marker points, and count how many additions now stand in a row.`,
    ),
    ex('multiplier', 'arch.m07.multiplier', {
      howto: bi('Ручка «Что умножаем» выбирает пару чисел, переключатель «Дерево сумматоров» меняет способ сложения. Кнопки шагов проходят сложения по одному. Щёлкните по частичному произведению или по сумме, чтобы прочитать, откуда они взялись.', 'The knob “What we multiply” picks a pair of numbers, and the switch “Adder tree” changes the way of adding. The step buttons go through the additions one at a time. Tap a partial product or the sum to read where it came from.'),
      caption: bi('Сложений в дереве столько же, сколько у одного сумматора, но в ряд их стоит только три, потому что сумматоры одного уровня работают одновременно. Процессоры платят за это местом на кристалле, потому что сумматоров нужно больше.', 'The tree makes as many additions as one adder does, but only three of them stand in a row, because the adders of one level work at the same time. Processors pay for this with room on the chip: more adders are needed.'),
    }),
    quiz('exit', [TREE16.id], 'exit'),
  ],
};

// ── 7.7 ──

const L7: Lesson = {
  id: 'arch.floating-point',
  block: 'arch',
  title: bi('Числа с плавающей запятой', 'Floating-point numbers'),
  summary: bi(
    'Вы разбираете по разрядам число одинарной точности, его знак, порядок и дробь, записываете десятичные числа и видите ошибку округления, знакомитесь с нулём со знаком, бесконечностью и NaN, узнаёте, почему 0,1 + 0,2 не равно 0,3, и находите сложение, в котором пропадает слагаемое.',
    'You take a single-precision number apart bit by bit: the sign, the exponent and the fraction, write decimal numbers and see the rounding error, meet the signed zero, infinity and NaN, learn why 0.1 + 0.2 is not 0.3, and find an addition that loses an addend.',
  ),
  introduces: ['arch.ieee754'],
  uses: ['arch.positional-binary', 'arch.hex', 'arch.word-width', 'arch.twos-complement'],
  tier: 'core',
  minutes: 30,
  sources: both(M7.goldberg, M7.edvac, S.harrisRiscv, S.csapp),
  sections: [
    text(
      'why',
      `Целые числа в 32 разрядах доходят до четырёх миллиардов, а физике и графике нужны и расстояние до Солнца в метрах, и размер атома. Для них число записывают, как в научной записи: 1,5 × 10¹¹ — значащие цифры и порядок отдельно. Процессор делает то же в двоичной системе, и правила такой записи задаёт [[arch.ieee754|стандарт IEEE 754]]. Число одинарной точности занимает 32 разряда: один разряд знака, восемь разрядов порядка и двадцать три разряда дроби.\n\nПорядок хранится со смещением 127: записанное число без знака на 127 больше настоящего порядка, поэтому 127 значит 2⁰. Единицу перед двоичной запятой формат не хранит, потому что у нормального числа она есть всегда. Модель ниже уже разобрала число 0,1. Выберите другое число, на которое укажет метка, и посмотрите, как меняются поля.`,
      `Integers in 32 bits reach four billion, while physics and graphics need both the distance to the Sun in metres and the size of an atom. For them a number is written as in scientific notation: 1.5 × 10¹¹, the significant digits and the exponent apart. The processor does the same in binary, and the rules of such notation are set by the [[arch.ieee754|IEEE 754 standard]]. A single-precision number takes 32 bits: one sign bit, eight exponent bits and twenty-three fraction bits.\n\nThe exponent is stored with a bias of 127: the stored unsigned number is 127 more than the real exponent, so 127 means 2⁰. The format does not store the one before the binary point, because a normal number always has it. The model below has already taken the number 0.1 apart. Pick another number where the marker points, and see how the fields change.`,
      'hook',
    ),
    ex('ieee', 'arch.m07.ieee', {
      howto: bi('Ручка «Число» выбирает пример, включая особые значения. Щелчок по разряду меняет его, а поле под схемой записывает любое десятичное число. Кнопки шагов читают знак, порядок и дробь по очереди.', 'The knob “Number” picks an example, the special values included. A tap on a bit flips it, and the field under the drawing stores any decimal number. The step buttons read the sign, the exponent and the fraction in turn.'),
      caption: bi('Формат хранит только числа вида «целое × степень двойки», поэтому большинство десятичных дробей он хранит приближённо, с ошибкой в последнем разряде мантиссы. Порядок из одних нулей и из одних единиц отдан под особые значения: ноль, субнормальные числа, бесконечности и NaN.', 'The format stores only numbers of the form “integer × power of two”, so it stores most decimal fractions approximately, with an error in the last bit of the mantissa. An exponent of all zeros and one of all ones are given to the special values: zero, subnormal numbers, infinities and NaN.'),
    }),
    quiz('decode', [DECODE3.id], 'try', bi('Число по разрядам', 'A number from its bits')),
    text(
      'point',
      `Почему 0,1 нельзя записать точно? 0,1 = 1/10, а в знаменателе есть пятёрка, поэтому двоичная дробь никогда не кончается: 0,000110011001100… В одинарной точности от неё остаются 24 значащие цифры, и по описанию Голдберга 0,1 записывается примерно как 1,10011001100110011001101 × 2⁻⁴, то есть чуть больше 0,1. Каждый результат сложения стандарт требует округлять к ближайшему числу формата, а при ничьей к тому, у которого последняя цифра чётная.\n\nЗапишите в модели 0.1 и 0.2 и посмотрите на ошибку каждого. В двойной точности, которой пользуются Python и JavaScript, ошибки 0,1 и 0,2 складываются, и сумма попадает на число 0.30000000000000004, соседнее с тем, которым записано 0,3. Поэтому числа с плавающей запятой сравнивают с допуском, а деньги считают в целых копейках.`,
      `Why can 0.1 not be written exactly? 0.1 = 1/10, and the denominator has a five in it, so the binary fraction never ends: 0.000110011001100… Single precision keeps 24 significant digits of it, and by Goldberg’s account 0.1 is stored as about 1.10011001100110011001101 × 2⁻⁴, slightly more than 0.1. The standard requires every result of an addition to be rounded to the nearest number of the format, and on a tie to the one whose last digit is even.\n\nWrite 0.1 and 0.2 in the model and look at the error of each. In double precision, which Python and JavaScript use, the errors of 0.1 and 0.2 add up, and the sum lands on the number 0.30000000000000004, the neighbour of the one that stands for 0.3. This is why floating-point numbers are compared with a tolerance, and money is counted in whole cents.`,
    ),
    quiz('point3', [POINT3.id], 'try', bi('0,1 + 0,2', '0.1 + 0.2')),
    text(
      'lost',
      `При округлении пропадают и целые слагаемые. У мантиссы 24 двоичных разряда, поэтому до 2²⁴ = 16${NB}777${NB}216 формат хранит все целые числа, а дальше соседние числа формата отстоят друг от друга на 2, потом на 4 и больше. Прибавьте к большому числу маленькое, и сумма может округлиться обратно к большому. Найдите такую пару сами, а модель поможет проверить, что формат хранит для каждого числа.`,
      `Rounding loses whole addends too. The mantissa has 24 binary digits, so up to 2²⁴ = 16,777,216 the format stores every integer, and beyond that neighbouring numbers of the format are 2 apart, then 4 and more. Add a small number to a large one, and the sum may round back to the large one. Find such a pair yourself: the model helps to check what the format stores for each number.`,
      'practice',
      bi('Сложение, в котором пропадает слагаемое', 'An addition that loses an addend'),
    ),
    quiz('lost-q', [LOST.id], 'practice'),
  ],
};

// ── the lab ──

const LAB: Lesson = {
  id: 'arch.m07.lab-alu32',
  block: 'arch',
  title: bi('Лабораторная: 32-разрядное АЛУ для будущего процессора', 'Lab: a 32-bit ALU for the future processor'),
  summary: bi(
    'Вы собираете 32-разрядный сдвигатель из ступеней мультиплексоров, а затем 32-разрядное АЛУ с десятью операциями и выходом zero из своего размноженного разряда и своего сдвигателя. Это АЛУ возьмёт процессор модуля 11.',
    'You build a 32-bit shifter from stages of multiplexers, and then a 32-bit ALU with ten operations and a zero output from your replicated slice and your shifter. The processor of module 11 will take this ALU.',
  ),
  introduces: [],
  uses: ['arch.alu', 'arch.bit-slice', 'arch.shifter', 'arch.flags', 'arch.twos-complement', 'arch.mux', 'arch.carry-lookahead'],
  tier: 'core',
  minutes: 35,
  sources: both(S.harrisRiscv, S.pattersonRiscv, S.riscvSpec),
  sections: [
    text(
      'lab',
      `Процессор, который вы соберёте в модуле 11, будет брать операнды из своих ячеек хранения, отдавать их АЛУ вместе с кодом операции и записывать результат обратно. Ему нужен набор операций: сложение и вычитание, три сдвига, два сравнения «меньше», со знаком и без, и поразрядные И, ИЛИ и исключающее ИЛИ. Код операции op четырёхбитный: 0000 сложение, 1000 вычитание, 0001 сдвиг влево, 0010 «меньше» со знаком, 0011 «меньше» без знака, 0100 исключающее ИЛИ, 0101 логический сдвиг вправо, 1101 арифметический сдвиг вправо, 0110 ИЛИ, 0111 И. Младшие три бита выбирают операцию, а старший различает сложение и вычитание, логический и арифметический сдвиг. В остальных операциях старший бит ни на что не влияет: код 1111 даёт то же И, что и 0111, и проверка это учитывает.\n\nНачните со сдвигателя. Величина сдвига — младшие пять разрядов b, а собрать его можно как угодно. Редактор покажет одну ступень «бочки», которая сдвигает на 16 разрядов; ширину частей разветвителя и сборщика задают в панели детали. Готовый сдвигатель попадёт в библиотеку под именем SHIFT32.`,
      `The processor you will build in module 11 will take operands from its storage cells, hand them to the ALU with an operation code and write the result back. It needs a set of operations: addition and subtraction, three shifts, two “less than” comparisons, signed and unsigned, and bitwise AND, OR and XOR. The operation code op has four bits: 0000 addition, 1000 subtraction, 0001 shift left, 0010 signed “less than”, 0011 unsigned “less than”, 0100 XOR, 0101 logical shift right, 1101 arithmetic shift right, 0110 OR, 0111 AND. The low three bits pick the operation, and the top bit tells addition from subtraction and a logical shift from an arithmetic one. In the other operations the top bit changes nothing: the code 1111 gives the same AND as 0111, and the check expects this.\n\nStart with the shifter. The shift amount is the low five bits of b, and you may build it any way you like. The editor shows one stage of the barrel, which shifts by 16 places; the widths of the pieces of a splitter or a merger are set in the part’s panel. The finished shifter goes into the library under the name SHIFT32.`,
      'practice',
      bi('Операции и сдвигатель', 'The operations and the shifter'),
    ),
    editor('shift32', SHIFT32_EDITOR),
    text(
      'alu32-text',
      `Теперь само АЛУ. Сложение, вычитание и логические операции даст ваш разряд, размноженный до 32 разрядов: ALU1x32 с общими входами op и binv. Сдвиги даст SHIFT32. Сравнение «меньше» со знаком равно N ⊕ V разности a − b, как в четырёхразрядном АЛУ, а «меньше» без знака равно 1, когда при вычитании не было переноса. Результат сравнения занимает один младший разряд, а остальные 31 равны нулю. Выход zero равен 1, когда все разряды результата нулевые: по нему процессор будет решать, выполнять ли переход.\n\nПроверка прогонит по каждой операции граничные случаи: переполнение 0x7FFFFFFF + 1, ноль, самое отрицательное число 0x80000000, сдвиги на 0 и на 31, а затем 256 случайных векторов с вашим зерном. Готовое АЛУ попадёт в библиотеку под именем ALU32.`,
      `Now the ALU itself. Addition, subtraction and the logic operations come from your slice replicated to 32 bits: ALU1x32 with shared inputs op and binv. The shifts come from SHIFT32. The signed “less than” equals N ⊕ V of the difference a − b, as in the 4-bit ALU, and the unsigned “less than” is 1 when the subtraction gave no carry. The result of a comparison takes one low bit, and the other 31 are zero. Output zero is 1 when every bit of the result is zero: the processor will use it to decide whether to take a branch.\n\nThe check runs edge cases for every operation: the overflow 0x7FFFFFFF + 1, zero, the most negative number 0x80000000, shifts by 0 and by 31, and then 256 random vectors with your seed. The finished ALU goes into the library under the name ALU32.`,
      'practice',
      bi('32-разрядное АЛУ', 'The 32-bit ALU'),
    ),
    editor('alu32', ALU32_EDITOR),
    quiz('exit', [SLTU.id], 'exit'),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m07.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 7', 'Module 7 quiz'),
  summary: bi(
    'Пять вопросов по модулю: перевести байт из шестнадцатеричной записи, предсказать флаги сложения, найти неверно подключённый перенос, объяснить сумму десяти слагаемых 0,1 и посчитать задержку 32-разрядного сумматора.',
    'Five questions on the module: convert a byte from hexadecimal, predict the flags of an addition, find a wrongly wired carry, explain the sum of ten addends of 0.1 and work out the delay of a 32-bit adder.',
  ),
  introduces: [],
  uses: ['arch.hex', 'arch.flags', 'arch.ripple-carry', 'arch.ieee754', 'arch.twos-complement'],
  tier: 'core',
  minutes: 15,
  sources: both(M7.goldberg, S.harrisRiscv),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы пользоваться тем, что собрали в модуле: записью чисел, флагами, сумматором и форматом чисел с плавающей запятой. Каждый вопрос построен на новых числах, а после ответа вы увидите, почему верный вариант верен и чем ошибочны остальные.',
      'The quiz checks whether you can use what you built in the module: the notation of numbers, the flags, the adder and the floating-point format. Each question is built on new numbers, and after you answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы соберёте в редакторе блок по спецификации, предскажете флаги в пяти сложениях и разберёте число IEEE 754 по разрядам, а последний вопрос выходит за пределы курса: его ответ есть в открытом описании стандарта. Проходной балл 70 из 100, сборка блока обязательна.',
        'In the exam you build a block from a spec in the editor, predict the flags of five additions and take an IEEE 754 number apart bit by bit, and the last question goes beyond the course: its answer is in an open description of the standard. The pass mark is 70 out of 100, and building the block is required.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m07' },
    },
  ],
};

export const M07_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, L7, LAB, FINAL];
