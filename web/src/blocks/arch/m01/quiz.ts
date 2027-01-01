// Questions of module 1: the exit questions of the lessons and the module
// quiz of five items (plan §6, module 1): `order` (the parts of the keypress
// path), `match` (a level and who carries out its language), an `mcq` on
// interpretation and translation in a new situation (an emulator of an old
// game console), a prediction on the keypress model (what 1000 Hz changes;
// the right option is computed from the model and checked by the test) and
// an `mcq` on the noise margin. Every question comes after the lesson part
// where the learner did what it asks about.

import { bi, fmt, t } from '../../../core/i18n';
import type { QuizItem } from '../../../core/types';
import { mcq, options } from '../../csintro/shared';
import { keypressTimes } from './keypress';
import { ms } from './util';


// ── lesson 1 ──

export const WHERE = mcq(
  'arch.m01.q.where',
  bi('Вспомните первый прогон модели: опрос клавиатуры 125 раз в секунду и монитор на 60 кадров. На какую часть пути пришлась самая большая задержка?', 'Recall the first run of the model: the keyboard polled 125 times a second and a monitor of 60 frames. Which part of the path had the largest delay?'),
  options(
    [bi('На монитор: ожидание нового кадра и проход линии обновления до строки', 'The monitor: waiting for a new frame and the refresh line’s way down to the row'), bi('Монитор занял 16,7 мс, клавиатура 9,5 мс, а компьютер меньше 2 мс.', 'The monitor took 16.7 ms, the keyboard 9.5 ms and the computer less than 2 ms.')],
    [bi('На клавиатуру: обход сетки, дребезг и ожидание опроса', 'The keyboard: scanning the grid, the bounce and waiting for the poll'), bi('Клавиатура заняла 9,5 мс, а монитор 16,7 мс, почти вдвое больше.', 'The keyboard took 9.5 ms, and the monitor 16.7 ms, almost twice as much.')],
    [bi('На компьютер: прерывание, драйвер, редактор и рисование', 'The computer: the interrupt, the driver, the editor and the drawing'), bi('Вся работа компьютера над буквой заняла меньше 2 мс: он работает быстро, а дольше всего приходится ждать.', 'All the computer’s work on the letter took less than 2 ms: it works fast, and the longest part is waiting.')],
  ),
  { concepts: ['arch.interrupt-idea'], explain: bi('Большая часть задержки уходит на ожидание, а не на работу: клавиатура ждёт опроса, буква ждёт кадра.', 'Most of the delay goes into waiting, not work: the keyboard waits for the poll, the letter waits for a frame.') },
);

export const IRQ = mcq(
  'arch.m01.q.irq',
  bi('Зачем контроллеру USB звонок прерывания, если процессор мог бы сам время от времени проверять, не пришло ли что-нибудь?', 'Why does the USB controller need the interrupt bell, if the processor could check every now and then whether something has arrived?'),
  options(
    [bi('Процессор не тратит время на пустые проверки и занимается устройством, только когда оно позвало', 'The processor wastes no time on empty checks and attends to the device only when it calls'), bi('Так и задумано прерывание: устройство само сообщает о событии, а в остальное время процессор выполняет программы.', 'That is what an interrupt is for: the device reports the event itself, and the rest of the time the processor runs programs.')],
    [bi('Без звонка буква никогда не попала бы в компьютер', 'Without the bell the letter would never get into the computer'), bi('Попала бы: процессор мог бы сам опрашивать контроллер, только тратил бы на это время, даже когда никто ничего не печатает.', 'It would: the processor could poll the controller itself, but it would spend time on it even when nobody types anything.')],
    [bi('Звонок ускоряет передачу по кабелю USB', 'The bell speeds up the transfer along the USB cable'), bi('Звонок звучит уже после того, как конверт дошёл по кабелю, и на передачу не влияет.', 'The bell rings after the envelope has come down the cable and does not affect the transfer.')],
  ),
  { concepts: ['arch.interrupt-idea'] },
);

// ── lesson 2 ──

export const RELAY_Q = mcq(
  'arch.m01.q.relay',
  bi('Почему лампа за вторым реле горела в полную силу, хотя сигнал от кнопки прошёл через два ключа?', 'Why did the lamp behind relay 2 light at full strength, although the signal from the button passed through two switches?'),
  options(
    [bi('Каждое реле берёт ток из батареи, а сигнал перед ним только управляет его катушкой', 'Each relay takes its current from the battery, and the signal before it only controls its coil'), bi('Поэтому после каждого реле сигнал снова полный, и цепочку ключей можно делать сколь угодно длинной.', 'So after each relay the signal is full again, and the chain of switches can be as long as you like.')],
    [bi('Ток кнопки проходит через оба реле к лампе без потерь', 'The button’s current passes through both relays to the lamp without loss'), bi('Ток кнопки идёт только через первую катушку, а лампа получает ток из батареи через контакт второго реле.', 'The button’s current flows only through the first coil, and the lamp gets its current from the battery through the contact of relay 2.')],
    [bi('Реле усиливают ток каждый раз вдвое', 'The relays double the current each time'), bi('Реле ничего не удваивает: оно замыкает или размыкает контакт, через который идёт ток батареи.', 'A relay doubles nothing: it closes or opens a contact the battery’s current flows through.')],
  ),
  { concepts: ['arch.switch'] },
);

// ── lesson 3 ──

export const INTERP = mcq(
  'arch.m01.q.interp',
  bi('Оболочка Linux выполняет файл со списком команд: читает первую строку, выполняет её, затем читает вторую и так до конца. Как называется такой способ исполнения?', 'The Linux shell runs a file with a list of commands: it reads the first line, runs it, then reads the second and so on to the end. What is this way of running called?'),
  options(
    [bi('Интерпретация', 'Interpretation'), bi('Оболочка исполняет каждую строку сразу после того, как прочитала её, и ничего не переводит заранее.', 'The shell runs each line right after reading it and translates nothing in advance.')],
    [bi('Трансляция', 'Translation'), bi('При трансляции вся программа сначала переводится целиком, а запускается уже перевод. Оболочка же ничего не переводит заранее.', 'With translation the whole program is first translated, and the translation is run. The shell translates nothing in advance.')],
    [bi('Ни то ни другое: оболочка — это уровень цифровой логики', 'Neither: the shell is the digital logic level'), bi('Оболочка — программа, а цифровая логика — схемы из логических элементов.', 'The shell is a program, while digital logic is circuits of logic elements.')],
  ),
  { concepts: ['arch.interpretation', 'arch.translation'] },
);

export const LEVEL_MATCH: QuizItem = {
  id: 'arch.m01.q.levels-match',
  kind: 'match',
  prompt: bi('Сопоставьте каждый фрагмент из модели с уровнем, на языке которого он записан.', 'Match each fragment from the model with the level whose language it is written in.'),
  pairs: [
    { id: 'c', left: 'total = total + price;', right: bi('5: язык программирования', '5: programming language') },
    { id: 'asm', left: 'add a2, a3, a2', right: bi('4: язык ассемблера', '4: assembly language') },
    { id: 'word', left: '0x00C68633', right: bi('2: система команд', '2: instruction set') },
    { id: 'micro', left: bi('прочитать a3 и a2, сложить, записать в a2', 'read a3 and a2, add, write into a2'), right: bi('1: микроархитектура', '1: microarchitecture') },
    { id: 'gate', left: bi('схема разряда: 1 + 1 = 0 и перенос 1', 'a digit’s circuit: 1 + 1 = 0, carry 1'), right: bi('0: цифровая логика', '0: digital logic') },
    { id: 'fet', left: bi('ключ открыт и соединяет выход с минусом', 'the switch is on and joins the output to the minus'), right: bi('под уровнем 0: транзисторы', 'under level 0: transistors') },
  ],
  concepts: ['arch.tanenbaum-levels'],
  explain: bi('Чем ниже уровень, тем меньше в записи смысла для человека и тем больше подробностей о том, что делает железо.', 'The lower the level, the less the record means to a person and the more it says about what the hardware does.'),
};

// ── module quiz ──

export const ORDER: QuizItem = {
  id: 'arch.m01.q.order',
  kind: 'order',
  prompt: bi('Расставьте участки пути одного нажатия по порядку, от пальца до экрана.', 'Put the parts of the path of one press in order, from the finger to the screen.'),
  steps: [
    { id: 'contact', text: bi('Под клавишей замыкается контакт между строкой и столбцом', 'A contact closes under the key between a row and a column') },
    { id: 'scan', text: bi('Контроллер клавиатуры находит нажатие и пережидает дребезг', 'The keyboard controller finds the press and waits out the bounce') },
    { id: 'poll', text: bi('Конверт с номером клавиши ждёт опроса и уходит по кабелю', 'The envelope with the key number waits for the poll and goes down the cable') },
    { id: 'irq', text: bi('Контроллер USB вызывает прерывание процессора', 'The USB controller interrupts the processor') },
    { id: 'driver', text: bi('Драйвер превращает номер в букву и кладёт её в очередь', 'The driver turns the number into a letter and puts it into the queue') },
    { id: 'prog', text: bi('Редактор берёт букву и дописывает её к тексту', 'The editor takes the letter and adds it to the text') },
    { id: 'draw', text: bi('Видеокарта рисует букву в памяти изображения', 'The graphics card draws the letter into the picture memory') },
    { id: 'screen', text: bi('Монитор показывает букву в следующем кадре', 'The monitor shows the letter in the next frame') },
  ],
  concepts: ['arch.interrupt-idea'],
};

export const WHO_MATCH: QuizItem = {
  id: 'arch.m01.q.who-match',
  kind: 'match',
  prompt: bi('Сопоставьте уровень с тем, как исполняется программа, написанная на его языке.', 'Match each level with the way a program written in its language is carried out.'),
  pairs: [
    { id: 'l5', left: bi('5: проблемно-ориентированный язык', '5: problem-oriented language'), right: bi('компилятор заранее переводит программу на уровень 4', 'a compiler translates the program to level 4 in advance') },
    { id: 'l4', left: bi('4: язык ассемблера', '4: assembly language'), right: bi('ассемблер заранее переводит каждую строку в машинное слово', 'an assembler translates each line into a machine word in advance') },
    { id: 'l3', left: bi('3: машина операционной системы', '3: operating system machine'), right: bi('система частично исполняет команды сама, а остальные передаёт процессору', 'the system carries out some commands itself and passes the rest to the processor') },
    { id: 'l2', left: bi('2: система команд', '2: instruction set'), right: bi('слова исполняет схема процессора или его микропрограмма', 'the processor’s circuit or its microprogram carries out the words') },
    { id: 'l1', left: bi('1: микроархитектура', '1: microarchitecture'), right: bi('шаги выполняют схемы из логических элементов', 'circuits of logic elements carry out the steps') },
  ],
  concepts: ['arch.tanenbaum-levels', 'arch.interpretation', 'arch.translation'],
};

export const EMULATOR = mcq(
  'arch.m01.q.emulator',
  bi('Эмулятор старой игровой приставки работает на ноутбуке: он читает из файла игры очередную команду процессора приставки, выполняет её своими командами и переходит к следующей. Как эмулятор исполняет игру?', 'An emulator of an old game console runs on a laptop: it reads the next instruction of the console’s processor from the game file, carries it out with its own instructions and moves on to the next one. How does the emulator run the game?'),
  options(
    [bi('Интерпретирует: читает и сразу выполняет каждую команду', 'It interprets it: reads and at once carries out each instruction'), bi('Эмулятор ведёт себя как процессор приставки, сделанный из программы: это интерпретация.', 'The emulator behaves like the console’s processor made of a program: that is interpretation.')],
    [bi('Транслирует: заранее переводит всю игру в команды ноутбука', 'It translates it: converts the whole game into the laptop’s instructions in advance'), bi('Так работает другой вид эмуляторов, перекомпиляторы. Этот эмулятор ничего не переводит заранее, а выполняет команды по одной.', 'Another kind of emulator, a recompiler, works that way. This emulator translates nothing in advance and carries out the instructions one by one.')],
    [bi('Никак: игра идёт прямо на процессоре ноутбука', 'Neither: the game runs directly on the laptop’s processor'), bi('У процессора ноутбука другая система команд, и команды приставки он сам не понимает.', 'The laptop’s processor has another instruction set and does not understand the console’s instructions by itself.')],
  ),
  { concepts: ['arch.interpretation', 'arch.translation', 'arch.virtual-machine-level'] },
);

const k144a = keypressTimes(125, 144), k144b = keypressTimes(1000, 144);
const mt = (x: number) => ms(x);
/** The answer is computed from the model: at 144 Hz the poll rate of 1000 instead of 125 times a second. */
export const POLL = mcq(
  'arch.m01.q.poll',
  fmt(bi('В модели «Путь нажатия» монитор рисует 144 кадра в секунду, а клавиатуру опрашивают 125 раз в секунду, и вся задержка равна {a}. Опрос делают 1000 раз в секунду. Какой станет вся задержка?', 'In the model “The path of a keypress” the monitor draws 144 frames a second, the keyboard is polled 125 times a second, and the whole delay is {a}. The poll is made 1000 times a second. What will the whole delay be?'), { a: t(mt(k144a.total)) }),
  options(
    [mt(k144b.total), bi('Ожидание опроса в среднем сократилось с 4 мс до 0,5 мс, то есть на 3,5 мс, а остальные участки пути не изменились.', 'The wait for the poll shrank on average from 4 ms to 0.5 ms, by 3.5 ms, and the other parts of the path did not change.')],
    [mt(k144a.total / 8), bi('Быстрее в восемь раз стал только опрос, а дребезг, компьютер и монитор остались прежними.', 'Only the poll became eight times faster; the bounce, the computer and the monitor stayed the same.')],
    [mt(k144a.total - 7), bi('Промежуток между опросами сократился на 7 мс, но ждать приходится в среднем половину промежутка, поэтому выигрыш вдвое меньше.', 'The gap between polls shrank by 7 ms, but the wait is on average half the gap, so the gain is half as large.')],
    [mt(k144a.total), bi('Опрос входит в путь нажатия: пока конверт ждёт опроса, буква стоит на месте.', 'The poll is part of the path: while the envelope waits for the poll, the letter does not move.')],
  ),
  { concepts: ['arch.interrupt-idea'] },
);

export const MARGIN_Q = mcq(
  'arch.m01.q.margin',
  bi('Передатчик посылает единицу напряжением 4,5 В, а приёмник читает как единицу всё, что выше 3,5 В. На сколько помеха может опустить напряжение, чтобы единица ещё читалась верно?', 'The sender sends a one as 4.5 V, and the receiver reads everything above 3.5 V as a one. By how much can interference pull the voltage down with the one still read correctly?'),
  options(
    [bi('Не больше чем на 1 В', 'By at most 1 V'), bi('4,5 − 3,5 = 1 В: это запас помехоустойчивости единицы.', '4.5 − 3.5 = 1 V: this is the noise margin of the one.')],
    [bi('Не больше чем на 3,5 В', 'By at most 3.5 V'), bi('3,5 В — это сам порог, а запас отсчитывают от уровня передатчика до порога.', '3.5 V is the threshold itself, and the margin is counted from the sender’s level to the threshold.')],
    [bi('На сколько угодно: единица всегда останется единицей', 'By any amount: a one always stays a one'), bi('Если напряжение опустится ниже 3,5 В, приёмник уже не прочитает единицу, как вы видели в модели при сильной помехе.', 'If the voltage falls below 3.5 V, the receiver no longer reads a one, as you saw in the model with strong interference.')],
  ),
  { concepts: ['arch.logic-level'] },
);

export const M01_QUIZ: QuizItem[] = [WHERE, IRQ, RELAY_Q, INTERP, LEVEL_MATCH, ORDER, WHO_MATCH, EMULATOR, POLL, MARGIN_Q];
export const FINAL_IDS = [ORDER.id, WHO_MATCH.id, EMULATOR.id, POLL.id, MARGIN_Q.id];
