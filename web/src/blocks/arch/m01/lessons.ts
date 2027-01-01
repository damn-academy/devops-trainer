// Lessons of module 1 «Путь нажатия клавиши: компьютер как лестница машин»
// (plan §6, module 1): the path of one keypress with a real Linux machine,
// why a computer counts in bits and how a switch controls a switch, the
// ladder of machines on one line of a program, and the module quiz.

import { bi } from '../../../core/i18n';
import type { Check, Facts, Lesson, Section, TermRecord } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { quiz, text } from '../../csintro/shared';
import { M01_AND_START } from './logic-specs';
import { FINAL_IDS, INTERP, IRQ, LEVEL_MATCH, RELAY_Q, WHERE } from './quiz';
import { both, M1, S } from './sources';

// ── the goal of the real machine ──

/** The count on the ttyS0 line of one /proc/interrupts output (one CPU in the lesson machine). */
export function ttyCount(out: string): number | null {
  const line = out.split('\n').find((l) => /\bttyS0\b/.test(l));
  const m = line ? /^\s*\d+:\s+(\d+)/.exec(line) : null;
  return m ? Number(m[1]) : null;
}

/** The first and the last /proc/interrupts output in the command log differ by at least `grow` on ttyS0. */
export function grew(records: TermRecord[], grow = 10): boolean {
  const counts = records.filter((r) => r.line.includes('/proc/interrupts')).map((r) => ttyCount(r.out)).filter((n): n is number => n !== null);
  return counts.length >= 2 && counts[counts.length - 1] - counts[0] >= grow;
}

export const IRQ_CHECK: Check = {
  when: (f: Facts) => grew(f.term?.main ?? []),
  fail: [
    { if: (f: Facts) => (f.term?.main ?? []).filter((r) => r.line.includes('/proc/interrupts')).length < 2, say: bi('Нужно два снимка таблицы: выполните `cat /proc/interrupts`, напечатайте что-нибудь и выполните команду ещё раз.', 'Two snapshots of the table are needed: run `cat /proc/interrupts`, type something and run the command again.') },
    { if: () => true, say: bi('Между двумя снимками счётчик в строке `ttyS0` вырос меньше чем на 10. Напечатайте между ними строку подлиннее.', 'Between the two snapshots the counter on the `ttyS0` line grew by less than 10. Type a longer line between them.') },
  ],
};

export const AND_EDITOR: LogicEditorProps = {
  id: 'arch.m01.and',
  demo: 'arch.m01.one-key',
  spec: 'arch.m01.and-keys',
  start: M01_AND_START,
  look: 'keys',
  task: bi(
    'Поставьте между батареей и лампой два ключа так, чтобы лампа горела, только когда нажаты обе кнопки, A и B. Кнопка управляет ключом через его провод управления, а по контактам ключа идёт ток к лампе.',
    'Place two keys between the battery and the lamp so that the lamp lights only when both buttons, A and B, are pressed. A button controls a key through its control wire, and the current to the lamp flows through the key’s contacts.',
  ),
};

const ex = (id: string, explainer: string, howto: [string, string], caption: [string, string], params?: Record<string, string | number | boolean>): Section => ({
  id,
  kind: 'explainer',
  step: 'look',
  explainer,
  howto: bi(...howto),
  caption: bi(...caption),
  ...(params ? { params } : {}),
});

// ── 1.1 ──

const L1: Lesson = {
  id: 'arch.keypress-journey',
  block: 'arch',
  title: bi('Путь одного нажатия клавиши', 'The path of one keypress'),
  summary: bi(
    'Вы проходите путь буквы от клавиши до экрана на живой модели, меняете частоту опроса клавиатуры и монитора и находите прерывания от своих нажатий в настоящем Linux.',
    'You follow a letter from the key to the screen on a living model, change how often the keyboard and the monitor work, and find the interrupts caused by your own keypresses in real Linux.',
  ),
  introduces: ['arch.interrupt-idea'],
  uses: [],
  previews: ['arch.usb'],
  tier: 'core',
  minutes: 30,
  sources: both(M1.luu, M1.qmk, M1.hut, M1.hid, M1.kernelParams, M1.proc, M1.v86),
  sections: [
    text(
      'situation',
      'Вы нажимаете клавишу, и буква появляется на экране, кажется, в тот же миг. На самом деле между этими событиями проходят десятки миллисекунд. Программист Дэн Луу измерил их на десятках компьютеров от касания клавиши до конца обновления экрана: у Apple IIe 1983 года вышло 30 мс, у самого быстрого современного компьютера в его замерах 50 мс, а у самого медленного 200 мс.\n\nЗа это время нажатие проходит через несколько машин: через контроллер внутри клавиатуры, кабель, процессор с его программами, видеокарту и монитор. Этот курс разбирает каждую из них до самого низа, а первый урок проводит по всему пути сразу.',
      'You press a key, and the letter seems to appear on the screen at once. In fact tens of milliseconds pass between the two events. The programmer Dan Luu measured them on dozens of computers, from the moment the key starts to move to the end of the screen update: an Apple IIe of 1983 took 30 ms, the fastest modern computer in his measurements 50 ms, and the slowest 200 ms.\n\nIn that time the keypress passes through several machines: the controller inside the keyboard, the cable, the processor with its programs, the graphics card and the monitor. This course takes each of them apart down to the very bottom, and the first lesson leads you along the whole path at once.',
      'hook',
    ),
    text(
      'before-model',
      'Модель ниже показывает, что происходит с одним нажатием клавиши A в текстовом редакторе, и считает, сколько времени уходит на каждый участок пути. Она уже проигрывает путь: следите за конвертом с номером клавиши, который идёт по кабелю, и за тремя полосами внизу, где копится время клавиатуры, компьютера и монитора.\n\nКогда путь дойдёт до конца, сделайте опрос клавиатуры чаще кнопкой, на которую укажет метка, и посмотрите, какая полоса стала короче. Потом поменяйте частоту монитора.',
      'The model below shows what happens to one press of the key A in a text editor and counts how much time each part of the path takes. It is already playing the path: watch the envelope with the key number travelling down the cable, and the three bars at the bottom, where the time of the keyboard, the computer and the monitor adds up.\n\nWhen the path reaches its end, make the keyboard poll more often with the button the marker points to, and see which bar has become shorter. Then change the monitor’s frame rate.',
    ),
    ex(
      'model',
      'arch.m01.keypress',
      [
        'Модель проигрывает путь сама. Кнопки над схемой меняют, сколько раз в секунду компьютер опрашивает клавиатуру и сколько кадров в секунду рисует монитор. Щёлкните по любой детали схемы, чтобы прочитать, что она делает.',
        'The model plays the path by itself. The buttons above the diagram change how many times a second the computer polls the keyboard and how many frames a second the monitor draws. Tap any part of the diagram to read what it does.',
      ],
      [
        'Почти всё время нажатие ждёт, а не обрабатывается: клавиатура ждёт опроса, а готовая буква ждёт следующего кадра. Работа самого компьютера над буквой занимает меньше 2 мс.',
        'Almost all the time the keypress waits rather than gets processed: the keyboard waits for the poll, and the finished letter waits for the next frame. The computer’s own work on the letter takes less than 2 ms.',
      ],
    ),
    quiz('where', [WHERE.id], bi('Где задержка больше', 'Where the delay is largest')),
    text(
      'interrupt',
      'На середине пути контроллер USB позвонил в звонок, и процессор отложил редактор, чтобы принять букву. Такой звонок называется [[arch.interrupt-idea|прерыванием]]: устройство подаёт сигнал, процессор запоминает, где остановился в текущей программе, выполняет короткую программу для этого устройства и возвращается на то же место. Без прерываний процессору пришлось бы самому то и дело проверять каждое устройство, тратя время, даже когда никто ничего не печатает.\n\nЯдро Linux считает прерывания от каждого устройства и показывает счётчики в файле `/proc/interrupts`. Каждая строка файла относится к одному источнику прерываний: слева его номер, затем число прерываний, а справа имя устройства.',
      'Halfway along the path the USB controller rang a bell, and the processor set the editor aside to take the letter. Such a bell is called an [[arch.interrupt-idea|interrupt]]: a device gives a signal, the processor remembers where it stopped in the current program, runs a short program for that device and returns to the same place. Without interrupts the processor would have to check every device itself again and again, spending time even when nobody types anything.\n\nThe Linux kernel counts the interrupts from each device and shows the counters in the file `/proc/interrupts`. Each line of the file belongs to one source of interrupts: its number on the left, then the number of interrupts, and the device name on the right.',
    ),
    text(
      'real-intro',
      'Ниже работает настоящий Linux: эмулятор процессора исполняет ядро прямо в этой вкладке. Терминал подключён к этой машине так же, как раньше подключали терминал к компьютеру по последовательному кабелю, поэтому каждый символ, который вы печатаете, приходит в машину через последовательный порт `ttyS0` и вызывает прерывание. Клавиатура этой машины, контроллер `i8042`, тоже есть в таблице, но вы печатаете не через неё.\n\nВыполните `cat /proc/interrupts` и найдите строку `ttyS0`. Затем напечатайте любую строку, например своё имя, нажмите Enter и выполните `cat /proc/interrupts` ещё раз. Цель засчитается, когда счётчик `ttyS0` вырастет хотя бы на 10.',
      'Real Linux runs below: a processor emulator runs the kernel right in this tab. The terminal is connected to this machine the way a terminal used to be connected to a computer over a serial cable, so each character you type reaches the machine through the serial port `ttyS0` and raises an interrupt. This machine’s keyboard, the `i8042` controller, is in the table too, but you are not typing through it.\n\nRun `cat /proc/interrupts` and find the `ttyS0` line. Then type any line, your name for example, press Enter and run `cat /proc/interrupts` again. The goal counts when the `ttyS0` counter has grown by at least 10.',
      'try',
      bi('Прерывания в настоящем Linux', 'Interrupts in real Linux'),
    ),
    {
      id: 'real',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.linux',
      props: {
        hostname: 'keys',
        rows: 18,
        tasks: [{
          id: 'arch.m01.irq-grow',
          prompt: bi('Снимите таблицу `/proc/interrupts` до и после того, как напечатаете строку, чтобы счётчик `ttyS0` вырос хотя бы на 10.', 'Take the `/proc/interrupts` table before and after typing a line, so that the `ttyS0` counter grows by at least 10.'),
          check: IRQ_CHECK,
          chips: 'cat /proc/interrupts',
          concepts: ['arch.interrupt-idea'],
          hints: {
            H1: bi('Первый снимок: `cat /proc/interrupts`. Потом напечатайте строку длиной в десяток символов и нажмите Enter.', 'First snapshot: `cat /proc/interrupts`. Then type a line of a dozen characters and press Enter.'),
            H2: bi('Второй снимок той же командой. Сравните число в строке `ttyS0` в двух выводах.', 'The second snapshot with the same command. Compare the number on the `ttyS0` line in the two outputs.'),
          },
        }],
      },
    },
    text(
      'real-after',
      'Счётчик `ttyS0` вырос на каждый напечатанный символ, и ещё немного добавил вывод команд, потому что порт сообщает прерыванием и о том, что готов передавать дальше. Счётчик `i8042` при этом почти не изменился, потому что через эту клавиатуру никто не печатал. На вашем собственном компьютере в той же таблице вы нашли бы строку контроллера USB, к которому подключена клавиатура, и её счётчик рос бы с каждым нажатием.\n\nДальше курс спускается по этому пути вниз. Следующий урок начинается с самого нижнего вопроса: почему все эти машины передают друг другу только нули и единицы.',
      'The `ttyS0` counter grew with every character you typed, and the output of the commands added a little more, because the port also uses an interrupt to report that it is ready to send more. The `i8042` counter hardly changed: nobody typed through that keyboard. On your own computer the same table would have a line for the USB controller your keyboard is plugged into, and its counter would grow with every keypress.\n\nThe course now goes down along this path. The next lesson starts with the lowest question: why all these machines pass each other only zeros and ones.',
    ),
    quiz('exit', [IRQ.id]),
  ],
};

// ── 1.2 ──

const L2: Lesson = {
  id: 'arch.bits-and-switches',
  block: 'arch',
  title: bi('Почему два состояния, а не десять', 'Why two states, not ten'),
  summary: bi(
    'Вы посылаете символы по проводу с помехой и видите, почему компьютер считает в двоичной системе, а затем собираете из ключей схему, в которой лампа горит, только когда нажаты обе кнопки.',
    'You send symbols down a wire with interference and see why a computer counts in binary, and then build a circuit of keys in which the lamp lights only when both buttons are pressed.',
  ),
  introduces: ['arch.bit', 'arch.logic-level', 'arch.switch', 'arch.gate-idea'],
  uses: ['arch.interrupt-idea'],
  tier: 'core',
  minutes: 25,
  sources: both(M1.ti, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'situation',
      'Люди считают десятью цифрами, а компьютер хранит и передаёт всё, от номера клавиши до кадра на экране, в виде нулей и единиц. Десятичная запись короче: число 165 занимает три цифры, а в двоичной записи 10100101 оно занимает восемь. Кажется, что машине было бы выгоднее работать с десятью уровнями напряжения.\n\nВ модели ниже передатчик посылает символы по длинному проводу, помеха на проводе сдвигает напряжение, и приёмник должен угадать, что ему прислали. Сейчас на проводе два уровня. Дождитесь, пока все восемь символов дойдут, и поставьте десять уровней кнопкой с меткой.',
      'People count with ten digits, while a computer stores and sends everything, from the key number to a frame on the screen, as zeros and ones. Decimal notation is shorter: the number 165 takes three digits, while in binary, 10100101, it takes eight. It seems a machine would do better with ten voltage levels.\n\nIn the model below a sender sends symbols down a long wire, interference on the wire shifts the voltage, and the receiver has to work out what was sent. Right now the wire has two levels. Wait until all eight symbols arrive, and set ten levels with the button under the marker.',
      'hook',
    ),
    ex(
      'margin',
      'arch.m01.margin',
      [
        'Кнопки над схемой меняют число уровней на проводе, а ползунок меняет силу помехи. Чёрная метка на шкале справа показывает напряжение, которое дошло до приёмника. Щёлкните по любой части схемы, чтобы прочитать, что она делает.',
        'The buttons above the diagram change the number of levels on the wire, and the slider changes the strength of the interference. The black mark on the scale on the right shows the voltage that reached the receiver. Tap any part of the diagram to read what it does.',
      ],
      [
        'При двух уровнях между нулём и единицей остаётся широкий запас, и помеха в полвольта ничего не портит. При десяти уровнях та же помеха перебрасывает напряжение в соседнюю полосу, и приёмник ошибается, ничего не замечая.',
        'With two levels a wide margin is left between zero and one, and interference of half a volt spoils nothing. With ten levels the same interference throws the voltage into the next band, and the receiver makes mistakes without noticing.',
      ],
    ),
    text(
      'bit',
      'Поэтому компьютер различает только два состояния провода, высокое напряжение и низкое, и записывает их как 1 и 0. Выбор из двух состояний называется [[arch.bit|битом]]. Полосу напряжений, которую схема читает как 0 или как 1, называют [[arch.logic-level|логическим уровнем]]. Например, у микросхем, совместимых с давним стандартом TTL, вход читает как 1 всё, что выше 2 В, и как 0 всё, что ниже 0,8 В, а напряжение между этими порогами схема не обязана читать никак.\n\nЗапас между уровнем, который выдаёт передатчик, и порогом приёмника защищает бит от помехи. Вы видели его в модели: пока сдвиг меньше запаса, прочитанный бит совпадает с посланным.',
      'That is why a computer tells apart only two states of a wire, a high voltage and a low one, and writes them as 1 and 0. A choice between two states is called a [[arch.bit|bit]]. The band of voltages a circuit reads as 0 or as 1 is called a [[arch.logic-level|logic level]]. For example, in chips compatible with the old TTL standard an input reads everything above 2 V as 1 and everything below 0.8 V as 0, and the circuit is not required to read a voltage between these thresholds in any way.\n\nThe margin between the level the sender puts out and the receiver’s threshold protects a bit from interference. You saw it in the model: as long as the shift is smaller than the margin, the bit read matches the bit sent.',
    ),
    text(
      'before-relay',
      'Бит нужно не только передать, но и обработать: сделать так, чтобы один сигнал включал или выключал другой. Для этого нужен ключ, которым управляет не рука, а сигнал. Первым таким ключом было электромагнитное реле: ток через катушку превращает её в магнит, и магнит замыкает контакт.\n\nВ модели ниже кнопка включает первое реле, а его контакт включает второе. Кнопка сейчас нажата, и сигнал доходит до лампы. Отпустите кнопку, на которую указывает метка, и проследите, как погаснет лампа. Потом включите поломку «Длинный провод».',
      'A bit has to be processed, not only sent: one signal has to turn another on or off. That needs a switch controlled by a signal rather than a hand. The first such switch was the electromagnetic relay: current through a coil turns it into a magnet, and the magnet closes a contact.\n\nIn the model below the button turns on relay 1, and its contact turns on relay 2. The button is pressed now, and the signal reaches the lamp. Release the button the marker points to and watch the lamp go out. Then turn on the break “A long wire”.',
    ),
    ex(
      'relay',
      'arch.m01.relay',
      [
        'Нажимайте на кнопку прямо на схеме или переключайте её над схемой. Поломка «Длинный провод ко второму реле» оставляет на его катушке 2 В вместо 5. Щёлкните по любой детали, чтобы прочитать, что она делает.',
        'Tap the button right on the diagram or switch it above the diagram. The break “A long wire to relay 2” leaves 2 V on its coil instead of 5. Tap any part to read what it does.',
      ],
      [
        'Второе реле берёт ток из батареи, поэтому сигнал после него снова полный. Слабый сигнал ниже порога реле не замыкает вовсе: у ключа тоже есть только два состояния.',
        'Relay 2 takes its current from the battery, so the signal after it is full again. A weak signal below the threshold does not close the relay at all: a switch too has only two states.',
      ],
    ),
    quiz('relay-q', [RELAY_Q.id]),
    text(
      'switch',
      'Ключ, которым управляет сигнал, в этом курсе называется [[arch.switch|ключом]]. Реле делали для телефонных станций, позже их место заняли электронные лампы, а затем транзисторы, но суть осталась та же: провод управления решает, соединены ли два контакта.\n\nЕсли соединить несколько ключей, выход начнёт зависеть от входов по правилу. Такая группа ключей называется [[arch.gate-idea|логическим элементом]]. В редакторе ниже сначала показана схема из одного ключа, а затем вы соберёте элемент из двух ключей сами: лампа должна гореть, только когда нажаты обе кнопки.',
      'A switch controlled by a signal is called a [[arch.switch|key]] in this course. Relays were made for telephone exchanges; later vacuum tubes and then transistors took their place, but the idea stayed the same: the control wire decides whether two contacts are joined.\n\nIf several keys are connected together, the output starts to depend on the inputs by a rule. Such a group of keys is called a [[arch.gate-idea|logic element]]. The editor below first shows a circuit of one key, and then you build an element of two keys yourself: the lamp must light only when both buttons are pressed.',
      'try',
      bi('Соберите схему из ключей', 'Build a circuit of keys'),
    ),
    { id: 'and', kind: 'widget', step: 'practice', widget: 'logic.editor', props: AND_EDITOR },
    text(
      'after-and',
      'Вы поставили ключи друг за другом: ток доходит до лампы, только если замкнуты оба. Это правило называют «И», потому что лампа горит, когда нажата кнопка A и нажата кнопка B. Есть и другие способы соединить те же два ключа, и один из них понадобится на экзамене модуля.\n\nСледующий урок показывает, как из таких элементов и ещё нескольких ступеней получается машина, которая исполняет строку программы.',
      'You placed the keys one after the other: current reaches the lamp only when both are closed. This rule is called AND, because the lamp lights when button A is pressed and button B is pressed. There are other ways to connect the same two keys, and one of them will be needed in the module exam.\n\nThe next lesson shows how such elements and a few more steps make a machine that carries out a line of a program.',
    ),
  ],
};

// ── 1.3 ──

const L3: Lesson = {
  id: 'arch.levels-of-machines',
  block: 'arch',
  title: bi('Лестница машин', 'The ladder of machines'),
  summary: bi(
    'Вы проводите одну строку программы через шесть уровней устройства компьютера, от текста на языке C до транзисторов, и узнаёте, как уровни исполняют друг друга: трансляцией или интерпретацией.',
    'You take one line of a program through the six levels of a computer, from C text down to transistors, and learn how the levels run one another: by translation or by interpretation.',
  ),
  introduces: ['arch.abstraction-level', 'arch.virtual-machine-level', 'arch.translation', 'arch.interpretation', 'arch.tanenbaum-levels'],
  uses: ['arch.bit', 'arch.switch', 'arch.gate-idea', 'arch.logic-level'],
  previews: ['arch.isa', 'arch.assembly-language', 'arch.microprogram'],
  tier: 'core',
  minutes: 35,
  sources: both(M1.tanenbaum, M1.godbolt, S.riscvSpec, S.pattersonRiscv),
  sections: [
    text(
      'situation',
      'В редакторе из первого урока буква дописывается к тексту одной строкой программы. Процессор же понимает только нули и единицы, а его схемы умеют только замыкать и размыкать ключи. Между строкой, которую написал человек, и ключами лежит несколько ступеней, и на каждой та же строка записана на своём языке.\n\nМодель ниже проводит по этим ступеням строку `total = total + price;`, которая прибавляет цену к сумме. Она уже спускается вниз. Дождитесь нижней ступени, а затем вернитесь на любой уровень ручкой «Уровень» или щелчком по ступени слева.',
      'In the editor from the first lesson a letter is added to the text by one line of a program. The processor, though, understands only zeros and ones, and its circuits can only close and open keys. Between the line a person wrote and the keys lie several steps, and on each the same line is written in its own language.\n\nThe model below takes the line `total = total + price;`, which adds a price to a total, down these steps. It is already going down. Wait for the lowest step, then go back to any level with the knob “Level” or by tapping a step on the left.',
      'hook',
    ),
    ex(
      'model',
      'arch.m01.levels',
      [
        'Модель спускается по уровням сама. Ручка «Уровень» и ступени лестницы слева переносят на любой уровень. Щёлкните по любой детали справа, чтобы прочитать, что она значит и кто её исполняет.',
        'The model goes down the levels by itself. The knob “Level” and the steps of the ladder on the left take you to any level. Tap any part on the right to read what it means and who carries it out.',
      ],
      [
        'На каждом уровне строка короче по смыслу для человека и подробнее о том, что делает железо. Двоичное слово на уровне 2 вы можете проверить сами: ассемблер курса переводит `add a2, a3, a2` в то же число.',
        'On each level the line means less to a person and says more about what the hardware does. You can check the binary word on level 2 yourself: the course’s assembler translates `add a2, a3, a2` into the same number.',
      ],
    ),
    text(
      'two-ways',
      'Каждая ступень лестницы называется [[arch.abstraction-level|уровнем организации]]: на ней видны свои подробности, а все нижние скрыты. Программист на языке C не думает о регистрах, а инженер, который проектирует регистры, не думает о языке C. Каждый уровень можно представить отдельной машиной со своим языком. Такую машину называют [[arch.virtual-machine-level|виртуальной машиной уровня]]: на её языке пишут программы, а исполняет их машина уровня ниже.\n\nИсполнить программу верхнего уровня нижний может двумя способами. При [[arch.translation|трансляции]] вся программа заранее переводится на язык нижнего уровня, и потом работает уже перевод: так компилятор превратил строку на C в команду `add`. При [[arch.interpretation|интерпретации]] программа нижнего уровня читает очередную команду и сразу выполняет её своими командами, ничего не переводя заранее.',
      'Each step of the ladder is called a [[arch.abstraction-level|level of organization]]: its own details are visible on it, and all the lower ones are hidden. A programmer in C does not think about registers, and the engineer who designs registers does not think about C. Each level can be seen as a separate machine with its own language. Such a machine is called a [[arch.virtual-machine-level|virtual machine of a level]]: programs are written in its language, and the machine of the level below carries them out.\n\nThe lower level can carry out a program of the upper one in two ways. With [[arch.translation|translation]] the whole program is converted into the language of the lower level in advance, and then the translation runs: this is how the compiler turned the C line into the `add` instruction. With [[arch.interpretation|interpretation]] a program of the lower level reads the next instruction and carries it out at once with its own instructions, translating nothing in advance.',
    ),
    quiz('interp', [INTERP.id]),
    text(
      'tanenbaum',
      'Лестницу из шести уровней предложил Эндрю Таненбаум в учебнике «Архитектура компьютера», и эти [[arch.tanenbaum-levels|уровни Таненбаума]] служат картой всего курса. Снизу вверх это уровень 0, цифровая логика; уровень 1, микроархитектура; уровень 2, система команд; уровень 3, машина операционной системы; уровень 4, язык ассемблера; уровень 5, проблемно-ориентированный язык. Транзисторов, из которых собраны логические элементы, на этом рисунке нет: они лежат ниже уровня 0, и модель выше показала их последней ступенью.\n\nНа рисунке Таненбаума рядом с каждым уровнем подписано, как его исполняют: уровни 5 и 4 транслируют компилятор и ассемблер, уровень 3 частично интерпретирует операционная система, уровень 2 интерпретирует микропрограмма или исполняет сама схема, а уровни 1 и 0 и есть железо.',
      'Andrew Tanenbaum proposed the ladder of six levels in his textbook “Structured Computer Organization”, and these [[arch.tanenbaum-levels|Tanenbaum levels]] serve as the map of the whole course. From the bottom up they are level 0, digital logic; level 1, microarchitecture; level 2, the instruction set architecture; level 3, the operating system machine; level 4, assembly language; level 5, the problem-oriented language. The transistors that logic elements are built from are not in this figure: they lie below level 0, and the model above showed them as the last step.\n\nIn Tanenbaum’s figure each level is labelled with how it is carried out: the compiler and the assembler translate levels 5 and 4, the operating system partly interprets level 3, a microprogram interprets level 2 or the circuit carries it out directly, and levels 1 and 0 are the hardware itself.',
    ),
    quiz('levels-match', [LEVEL_MATCH.id], bi('Найдите уровень каждой записи', 'Find the level of each record')),
    text(
      'after',
      'Путь нажатия из первого урока тоже идёт по этой лестнице, только снизу вверх: ключ в клавиатуре меняет бит на проводе, схемы контроллера собирают из битов номер клавиши, процессор по прерыванию запускает программу драйвера, а редактор дописывает букву строкой на языке высокого уровня. Курс пройдёт по лестнице снизу вверх, и на каждом уровне вы соберёте его машину сами.',
      'The keypress path from the first lesson also runs along this ladder, only from the bottom up: a key in the keyboard changes a bit on a wire, the controller’s circuits assemble the key number from bits, the processor starts the driver program on an interrupt, and the editor adds the letter with a line in a high-level language. The course goes up the ladder from the bottom, and on each level you build its machine yourself.',
    ),
  ],
};

// ── 1.4 ──

const L4: Lesson = {
  id: 'arch.m01.final',
  block: 'arch',
  title: bi('Итоги модуля 1', 'Module 1 summary'),
  summary: bi(
    'Пять вопросов по всему модулю: путь нажатия, уровни и их языки, интерпретация и трансляция в новой ситуации, частота опроса и запас помехоустойчивости.',
    'Five questions on the whole module: the keypress path, the levels and their languages, interpretation and translation in a new situation, the poll rate and the noise margin.',
  ),
  introduces: [],
  previews: ['arch.usb', 'arch.isa', 'arch.assembly-language', 'arch.microprogram'],
  uses: ['arch.interrupt-idea', 'arch.bit', 'arch.logic-level', 'arch.switch', 'arch.gate-idea', 'arch.abstraction-level', 'arch.virtual-machine-level', 'arch.translation', 'arch.interpretation', 'arch.tanenbaum-levels'],
  tier: 'core',
  minutes: 15,
  sources: both(M1.luu, M1.ti, M1.tanenbaum),
  sections: [
    text(
      'intro',
      'Вопросы ниже проверяют то, что вы делали в модуле: прошли путь нажатия, посылали биты по проводу с помехой, собирали схему из ключей и спускались по лестнице уровней. Два вопроса задают новую ситуацию, которой не было в уроках, и отвечать на них нужно тем же способом рассуждения.',
      'The questions below check what you did in the module: you followed the keypress path, sent bits down a noisy wire, built a circuit of keys and went down the ladder of levels. Two questions pose a new situation that was not in the lessons, and you answer them with the same way of reasoning.',
    ),
    quiz('final', FINAL_IDS, bi('Вопросы модуля', 'Module questions')),
    {
      id: 'to-exam',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы объясните, на каком уровне случился сбой, в одной из шести ситуаций, соберёте из ключей схему, в которой лампа горит, если нажата любая из двух кнопок, и найдёте ответ в документации ядра Linux. Проходной балл 70 из 100, схема из ключей обязательна.',
        'In the exam you explain on which level a failure happened in one of six situations, build a circuit of keys in which the lamp lights when either of two buttons is pressed, and find an answer in the Linux kernel documentation. The pass mark is 70 out of 100, and the circuit of keys is required.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/arch.exam.m01' },
    },
  ],
};

export const M01_LESSONS: Lesson[] = [L1, L2, L3, L4];
