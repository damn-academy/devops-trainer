// Lessons of module 8 «Память из обратной связи: триггеры, такт, автоматы»
// (plan §6, module 8): the SR latch and the D latch on two NOR gates with
// feedback, the clock and the edge-triggered flip-flop with its setup
// window, registers and counters, finite-state machines on the traffic
// light, the register file and ROM and RAM, the six-transistor SRAM cell,
// the maximum clock frequency and clock skew, the traffic light lab and the
// module quiz. Every circuit task is checked by the logic engine against a
// spec (logic-specs.ts); on a phone the task of a circuit with memory is to
// fill in its outputs after each step of a clock sequence.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { SRAM_START, trafficSpec } from './logic-specs';
import { DIVIDER, EDGE, FINAL_IDS, FMAX, HOLD, LAB_PRESS, LATCH_E, MOORE, PORTS, ROMRAM, SETUP, SKEW, STRONG } from './quiz';
import { both, M8, S } from './sources';

const editor = (id: string, props: LogicEditorProps, title?: [string, string]): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'logic.editor', props, ...(title ? { title: bi(...title) } : {}),
});

// ── the editors ──

export const DLATCH_EDITOR: LogicEditorProps = {
  id: 'arch.m08.dlatch',
  demo: 'arch.m08.dlatch-demo',
  spec: 'arch.m08.dlatch',
  palette: ['nand'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите защёлку D из четырёх вентилей НЕ-И с двумя входами. Вход d несёт данные, а вход e разрешает запись. Пока e = 1, выход q должен повторять d; когда e падает в 0, q должен хранить последнее значение d, что бы ни происходило с d дальше.',
    'Build a D latch from four two-input NAND gates. The inputs: d is the data, e the enable. While e = 1, output q must follow d; when e falls to 0, q must keep the last value of d, whatever happens to d afterwards.',
  ),
};

export const DFF_EDITOR: LogicEditorProps = {
  id: 'arch.m08.dff',
  demo: 'arch.m08.dff-demo',
  spec: 'arch.m08.dff',
  palette: ['nand', 'not', 'and', 'or', 'nor'],
  library: ['DLATCH'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите триггер D, который записывает вход d только в момент, когда такт clk поднимается из 0 в 1, и держит его весь период. Возьмите две свои защёлки DLATCH и один вентиль НЕ. Проверка меняет d и тогда, когда такт уже равен 1: защёлка, подключённая прямо к такту, этот шаг не пройдёт.',
    'Build a D flip-flop that stores input d only at the moment when clock clk rises from 0 to 1 and keeps it for the whole period. Take two of your DLATCH latches and one NOT gate. The check changes d also while the clock is already 1: a latch wired straight to the clock fails that step.',
  ),
};

export const REG4_EDITOR: LogicEditorProps = {
  id: 'arch.m08.reg4',
  demo: 'arch.m08.reg-demo',
  spec: 'arch.m08.reg4',
  palette: ['dff', 'mux', 'and', 'or', 'not', 'split', 'merge'],
  library: ['DFF', 'MUX2'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите регистр на 4 бита: вход данных d шириной 4 бита, вход разрешения записи we и такт clk. На фронте такта регистр должен записать d, если we = 1, и сохранить старое значение, если we = 0. Выход q шириной 4 бита показывает, что хранит регистр.',
    'Build a 4-bit register: a 4-bit data input d, a write enable input we and the clock clk. On the clock edge the register must store d if we = 1 and keep the old value if we = 0. The 4-bit output q shows what the register holds.',
  ),
};

export const CNT4_EDITOR: LogicEditorProps = {
  id: 'arch.m08.cnt4',
  demo: 'arch.m08.cnt-demo',
  spec: 'arch.m08.cnt4',
  palette: ['dff', 'and', 'or', 'not', 'xor', 'const', 'split', 'merge', 'mux'],
  library: ['DFF', 'REG4', 'XOR', 'MUX2', 'HA', 'FA', 'ADD4'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите счётчик на 4 бита со сбросом: на каждом фронте такта clk выход q прибавляет единицу, после 15 снова идёт 0, а если на фронте rst = 1, счётчик возвращается к нулю. Младший бит меняется на каждом такте, а каждый следующий бит меняется, когда все младшие равны единице.',
    'Build a 4-bit counter with reset: on every edge of clock clk output q adds one, after 15 comes 0 again, and if rst = 1 on an edge, the counter returns to zero. The lowest bit changes on every clock, and each next bit changes when all lower bits are 1.',
  ),
};

export const SEQ_EDITOR: LogicEditorProps = {
  id: 'arch.m08.seq1011',
  demo: 'arch.m08.seq-demo',
  spec: 'arch.m08.seq1011',
  palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'split', 'merge', 'const', 'mux'],
  library: ['DFF', 'REG4'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите автомат, который на каждом фронте такта читает один бит со входа x и выдаёт y = 1 на весь следующий период, когда последние четыре прочитанных бита — 1, 0, 1, 1. Последовательности могут перекрываться, поэтому в потоке 1011011 автомат находит 1011 дважды.',
    'Build a machine that reads one bit from input x on every clock edge and gives y = 1 for the whole next period when the last four bits read are 1, 0, 1, 1. Sequences may overlap: in the stream 1011011 the machine finds 1011 twice.',
  ),
};

export const RF_EDITOR: LogicEditorProps = {
  id: 'arch.m08.regfile8',
  demo: 'arch.m08.rf-demo',
  spec: 'arch.m08.regfile8',
  palette: ['dff', 'mux', 'decoder', 'and', 'or', 'not', 'split', 'merge', 'const'],
  library: ['DFF', 'REG4', 'MUX2', 'MUX4', 'DEC2'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите регистровый файл из восьми регистров по 8 бит. На фронте такта слово wd записывается в регистр с номером wa, если we = 1. Два порта чтения работают одновременно и без такта: qa показывает регистр с номером ra, qb — регистр с номером rb. Дешифратору и мультиплексору можно задать три бита выбора в панели детали.',
    'Build a register file of eight 8-bit registers. On the clock edge word wd goes into the register numbered wa if we = 1. Two read ports work at once and without the clock: qa shows the register numbered ra, qb the register numbered rb. The decoder and the multiplexer can be given three select bits in the part panel.',
  ),
};

export const SRAM_EDITOR: LogicEditorProps = {
  id: 'arch.m08.sram',
  demo: 'arch.m08.sram-demo',
  spec: 'arch.m08.sram',
  start: SRAM_START,
  mode: 'switch',
  views: ['table', 'text'],
  palette: ['nmos', 'pmos'],
  phoneTask: 'sequence',
  task: bi(
    'Ключи доступа ax1 и ax2, питание и земля уже стоят на месте. Добавьте два p-канальных и два n-канальных транзистора так, чтобы получилось кольцо из двух КМОП-инверторов: один с выходом q, другой с выходом qb. При wl = 1 ячейка должна записывать bl, а при wl = 0 хранить бит.',
    'The access switches ax1 and ax2, the supply and ground are already in place. Add two p-channel and two n-channel transistors to make a ring of two CMOS inverters: one with output q, the other with output qb. At wl = 1 the cell must store bl, and at wl = 0 it must keep its bit.',
  ),
};

export const TRAFFIC_EDITOR: LogicEditorProps = {
  id: 'arch.m08.traffic',
  demo: 'arch.m08.traffic-demo',
  spec: 'arch.m08.traffic',
  palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'mux', 'decoder', 'split', 'merge', 'const'],
  library: ['DFF', 'REG4', 'CNT4', 'MUX2', 'MUX4', 'DEC2'],
  phoneTask: 'sequence',
  phoneSteps: trafficSpec.tests!.sequences![1],
  task: bi(
    'Соберите светофор с кнопкой пешехода. Выходы: cg, cy и cr — зелёный, жёлтый и красный для машин, walk — сигнал «идите» для пешеходов. Зелёный горит не меньше трёх тактов и кончается, только если кнопку btn нажимали; нажатие во время зелёного запоминается, а во время жёлтого и перехода не запоминается. Жёлтый горит два такта, переход пешеходов четыре такта (cr = walk = 1), затем снова зелёный. После включения светофор стоит в зелёном.',
    'Build a traffic light with a pedestrian button. The outputs: cg, cy and cr are green, yellow and red for the cars, walk is the walk signal for pedestrians. Green stays on for at least three clocks and ends only if button btn was pressed; a press during green is remembered, a press during yellow or walk is not. Yellow lasts two clocks, the pedestrian walk four clocks (cr = walk = 1), then green again. After power-up the light is in green.',
  ),
};

// ── 8.1 ──

const L1: Lesson = {
  id: 'arch.feedback-latch',
  block: 'arch',
  title: bi('Обратная связь и защёлка', 'Feedback and the latch'),
  summary: bi(
    'Вы заводите выход вентиля обратно на вход и получаете схему, которая помнит бит, видите на живой защёлке RS, как одновременное отпускание двух кнопок раскачивает её, и собираете защёлку D из вентилей НЕ-И.',
    'You wire a gate’s output back to its input and get a circuit that remembers a bit, see on a living SR latch how releasing two buttons at once makes it swing, and build a D latch from NAND gates.',
  ),
  introduces: ['arch.feedback', 'arch.sr-latch', 'arch.metastability', 'arch.d-latch'],
  uses: ['arch.nand-nor-xor', 'arch.propagation-delay', 'arch.truth-table'],
  tier: 'core',
  minutes: 35,
  sources: both(M8.r127, M8.chaney, S.harrisRiscv),
  sections: [
    story(bi(
      'В 1947 году в Лаборатории сервомеханизмов MIT проектировали вычислительную машину Whirlwind I и хотели, чтобы она хранила 2048 чисел по 16 двоичных разрядов. Быстрые регистры из электронных ламп в машине были, но в отчёте о блок-схемах инженеры написали, что собрать из таких триггеров всю память было бы непомерно дорого и сложно, поэтому в машине предусмотрели пять таких регистров. Для остального выбрали электростатические трубки, а в августе 1953 года Whirlwind первой показала память на магнитных сердечниках. В этом модуле вы соберёте то, из чего сделаны быстрые регистры: элемент памяти из вентилей с обратной связью.',
      'In 1947 the MIT Servomechanisms Laboratory was designing the Whirlwind I computer and wanted it to hold 2,048 numbers of 16 binary digits. The machine did have fast registers of vacuum tubes, but the report on its block diagrams said that building the whole storage from such flip-flops would be prohibitively expensive and complicated, so the machine was given five such registers. Electrostatic tubes were chosen for the rest, and in August 1953 Whirlwind was the first to show memory on magnetic cores. In this module you build what fast registers are made of: a memory element of gates with feedback.',
    )),
    text(
      'situation',
      `Все схемы модуля 6 были комбинационными: их выход зависел только от того, что сейчас на входах. Отпустили кнопку, и лампа погасла. Но процессору нужно помнить: номер следующей команды, промежуточную сумму, то, что пешеход уже нажал кнопку светофора. Схема, которая помнит, должна выдавать на одних и тех же входах разный выход в зависимости от того, что было раньше.\n\nЭто получается, если завести выход схемы обратно на её вход. Такое соединение называется [[arch.feedback|обратной связью]]. Возьмём два вентиля НЕ-ИЛИ и соединим их крест-накрест: выход верхнего идёт на вход нижнего, выход нижнего идёт на вход верхнего. Оставшийся вход верхнего назовём R, нижнего S. Получилась [[arch.sr-latch|защёлка RS]]: импульс на S записывает в неё единицу, импульс на R записывает ноль.\n\nМодель ниже уже нажала и отпустила S. Посмотрите на осциллограмму: после того как кнопку отпустили, выход Q остался единицей, потому что теперь его держит петля. Затем выберите ручкой «нажать S и R вместе и отпустить обе», как предлагает метка, и ответьте, что будет хранить защёлка.`,
      `All circuits of module 6 were combinational: their output depended only on what is at the inputs now. Release the button, and the lamp goes out. But a processor has to remember: the number of the next instruction, a running sum, the fact that a pedestrian has already pressed the traffic light button. A circuit that remembers must give different outputs for the same inputs depending on what happened before.\n\nThis works if the circuit’s output is wired back to its input. Such a connection is called [[arch.feedback|feedback]]. Take two NOR gates and cross-couple them: the upper one’s output goes to an input of the lower one, the lower one’s output to an input of the upper one. Call the remaining input of the upper gate R and of the lower gate S. The result is an [[arch.sr-latch|SR latch]]: a pulse on S stores a 1 in it, a pulse on R stores a 0.\n\nThe model below has already pressed and released S. Look at the waveform: after the button was released, output Q stayed at 1, because the loop holds it now. Then choose “press S and R together and release both” with the knob, as the marker suggests, and answer what the latch will hold.`,
      'hook',
    ),
    ex('model', 'arch.m08.rs', {
      howto: bi('Ручка «Что сделать» выбирает действие с кнопками S и R, и модель проигрывает его по единицам времени. Когда выбрано одновременное нажатие, появляется ручка «Попытка»: она меняет случайный толчок, который выводит защёлку из равновесия. Щёлкните по вентилю, проводу или осциллограмме, чтобы прочитать, что они делают.', 'The knob “What to do” chooses an action with buttons S and R, and the model plays it time unit by time unit. When the simultaneous press is chosen, the knob “Attempt” appears: it changes the random push that moves the latch out of balance. Tap a gate, a wire or the waveform to read what it does.'),
      caption: bi('Пока S и R равны нулю, каждый вентиль держит вход другого, и защёлка хранит бит. После одновременного отпускания оба вентиля делают одно и то же, и выходы качаются вместе, пока случайность не нарушит симметрию.', 'While S and R are 0, each gate holds the other’s input, and the latch keeps a bit. After a simultaneous release both gates do the same thing, and the outputs swing together until chance breaks the symmetry.'),
    }),
    quiz('hold', [HOLD.id], 'try', bi('Что помнит защёлка', 'What the latch remembers')),
    text(
      'meta',
      `Состояние, в котором защёлка застряла между 0 и 1 или качается, называется [[arch.metastability|метастабильностью]]. В модели толчок, который кончает колебание, выбирает ручка «Попытка», а в настоящем кристалле его даёт тепловой шум, и сколько продлится колебание, заранее сказать нельзя. В 1973 году Томас Чейни и Чарльз Молнар опубликовали в журнале IEEE Transactions on Computers статью «Anomalous Behavior of Synchronizer and Arbiter Circuits» об аномальном поведении синхронизаторов и арбитров, то есть схем, которые решают, какой из двух почти одновременных сигналов пришёл первым. Вы встретите метастабильность снова в следующем уроке, когда вход триггера изменится у самого фронта такта.\n\nЧтобы не нажимать S и R вместе, к защёлке добавляют два вентиля и делают [[arch.d-latch|защёлку D]]. У неё вход данных d и вход разрешения e. Пока e = 1, защёлка прозрачна, и выход повторяет d. Когда e падает в 0, защёлка закрывается и хранит последнее значение d. Внутри стоят четыре вентиля НЕ-И: первый считает ¬(d·e), второй — ¬(первый·e), а третий и четвёртый образуют защёлку RS на вентилях НЕ-И, у которой активный уровень входов 0, а не 1. Поэтому при e = 0 оба входа защёлки равны единице, и она хранит бит.`,
      `A state in which the latch is stuck between 0 and 1 or swings is called [[arch.metastability|metastability]]. In the model the push that ends the swinging is chosen by the knob “Attempt”, while in a real chip thermal noise gives it, and how long the swinging lasts cannot be said in advance. In 1973 Thomas Chaney and Charles Molnar published the paper “Anomalous Behavior of Synchronizer and Arbiter Circuits” in IEEE Transactions on Computers, on the anomalous behaviour of synchronizers and arbiters, circuits that decide which of two almost simultaneous signals came first. You will meet metastability again in the next lesson, when a flip-flop’s input changes right at the clock edge.\n\nTo avoid pressing S and R together, two gates are added to the latch to make a [[arch.d-latch|D latch]]. It has a data input d and an enable input e. While e = 1, the latch is transparent: the output follows d. When e falls to 0, the latch closes and keeps the last value of d. Inside are four NAND gates: the first computes ¬(d·e), the second ¬(first·e), and the third and fourth form an SR latch of NAND gates, whose inputs are active at 0 rather than 1. So at e = 0 both inputs of that latch are 1, and it keeps its bit.`,
    ),
    text(
      'task-intro',
      `Соберите защёлку D в редакторе логических схем. Редактор откроется готовой защёлкой, которая уже работает: посмотрите, как выход идёт за d, пока e = 1, и перестаёт, когда e = 0. Потом нажмите «Собрать самому» и соедините четыре вентиля НЕ-И сами.\n\nПроверка подаёт на входы две последовательности шагов и после каждого шага сравнивает выход с образцом, начиная с нуля в памяти. Вкладка «Такты» показывает эти шаги и то, что должен выдать выход. На телефоне собирать схему неудобно, поэтому там задание другое: заполнить выход после каждого шага. Готовая защёлка попадёт в вашу библиотеку под именем DLATCH, и в следующем уроке вы соберёте из двух таких защёлок триггер.`,
      `Build the D latch in the logic circuit editor. The editor opens with a ready latch that already works: see how the output follows d while e = 1 and stops when e = 0. Then press “Build it yourself” and connect the four NAND gates on your own.\n\nThe check feeds two sequences of steps to the inputs and compares the output with the sample after each step, starting with a zero in memory. The tab “Clock steps” shows these steps and what the output must give. Building a circuit on a phone is awkward, so there the task is different: fill in the output after each step. The finished latch goes into your library under the name DLATCH, and in the next lesson you build a flip-flop from two such latches.`,
      'practice',
      bi('Защёлка D из вентилей НЕ-И', 'A D latch of NAND gates'),
    ),
    editor('dlatch', DLATCH_EDITOR),
    quiz('exit', [LATCH_E.id], 'exit'),
  ],
};

// ── 8.2 ──

const L2: Lesson = {
  id: 'arch.flip-flop-clock',
  block: 'arch',
  title: bi('Такт и триггер по фронту', 'The clock and the edge-triggered flip-flop'),
  summary: bi(
    'Вы видите, почему прозрачная защёлка не годится для счётчика, собираете из двух защёлок триггер, который записывает вход только на фронте такта, и находите на живой модели окно, в котором вход должен стоять неподвижно.',
    'You see why a transparent latch does not suit a counter, build from two latches a flip-flop that stores its input only on the clock edge, and find on a living model the window in which the input must stay still.',
  ),
  introduces: ['arch.clock', 'arch.d-flip-flop', 'arch.setup-hold'],
  uses: ['arch.d-latch', 'arch.metastability', 'arch.propagation-delay', 'arch.feedback'],
  tier: 'core',
  minutes: 35,
  sources: both(M8.hc74, M8.r127, S.harrisRiscv),
  sections: [
    text(
      'why',
      `Представьте счётчик, который должен прибавлять единицу раз в секунду: защёлка хранит число, сумматор прибавляет к нему единицу, и результат снова идёт в защёлку. Пока защёлка прозрачна, результат сумматора сразу проходит через неё, снова попадает в сумматор и снова увеличивается. За одну секунду такой счётчик пробежит столько чисел, сколько успеет сумматор, и остановится на случайном. Защёлка открыта слишком долго.\n\nНужен элемент, который записывает вход в один миг и больше его не слушает. Для этого в схему приводят [[arch.clock|такт]]: сигнал, который с постоянным периодом поднимается в 1 и опускается в 0. Момент подъёма называется фронтом. Элемент, который записывает вход только на фронте такта и хранит его весь период, называется [[arch.d-flip-flop|триггером D]]. Его собирают из двух защёлок D: ведущая открыта, пока такт равен 0, ведомая — пока такт равен 1. На фронте ведущая закрывается на том значении, которое у неё есть, а ведомая открывается и передаёт это значение на выход. Пока такт равен 1, ведущая закрыта, и изменения входа до выхода не доходят.`,
      `Picture a counter that must add one every second: a latch holds the number, an adder adds one to it, and the result goes back into the latch. While the latch is transparent, the adder’s result passes straight through it, goes back into the adder and grows again. In one second such a counter runs through as many numbers as the adder manages and stops on a random one. The latch is open for too long.\n\nWhat is needed is an element that stores its input in one instant and then stops listening. For this a [[arch.clock|clock]] is brought into the circuit: a signal that rises to 1 and falls to 0 with a constant period. The moment of the rise is called the edge. An element that stores its input only on the clock edge and keeps it for the whole period is called a [[arch.d-flip-flop|D flip-flop]]. It is built from two D latches: the master is open while the clock is 0, the slave while it is 1. On the edge the master closes on the value it has, and the slave opens and passes that value to the output. While the clock is 1, the master is closed, and changes of the input do not reach the output.`,
      'hook',
    ),
    text(
      'task-intro',
      `Соберите такой триггер из двух своих защёлок DLATCH. Редактор откроется готовым триггером: нажмите «Шаг такта» и посмотрите, что выход меняется только на фронте. Потом нажмите «Собрать самому».\n\nПроверка устроена так, чтобы отличить триггер от защёлки: в одном из шагов вход d меняется уже после фронта, пока такт ещё равен 1. Триггер держит значение, записанное на фронте, а защёлка, у которой вход разрешения подключён прямо к такту, пропускает изменение, и проверка назовёт этот шаг. Готовый триггер попадёт в библиотеку под именем DFF.`,
      `Build such a flip-flop from two of your DLATCH latches. The editor opens with a ready flip-flop: press “Clock step” and see that the output changes only on the edge. Then press “Build it yourself”.\n\nThe check is built to tell a flip-flop from a latch: in one of the steps input d changes after the edge, while the clock is still 1. A flip-flop keeps the value stored on the edge, while a latch with its enable wired straight to the clock lets the change through, and the check names that step. The finished flip-flop goes into the library under the name DFF.`,
      'practice',
      bi('Триггер D из двух защёлок', 'A D flip-flop of two latches'),
    ),
    editor('dff', DFF_EDITOR),
    quiz('edge', [EDGE.id], 'try', bi('Защёлка и триггер', 'A latch and a flip-flop')),
    text(
      'window',
      `Триггер записывает вход «в момент фронта», но вентилям внутри него нужно время. Когда вход d меняется, новое значение должно пройти через вентили ведущей защёлки и обойти её петлю, прежде чем защёлка закроется. Если фронт придёт раньше, защёлка закроется на незаконченном значении.\n\nМодель ниже прогоняет триггер из девяти вентилей, который вы только что собрали, и сдвигает момент, когда d меняется с 0 на 1, относительно фронта. Полоса под осциллограммой показывает итог каждого сдвига. Сначала модель показывает смену d задолго до фронта, и триггер записывает новую единицу. Сдвиньте смену d ручкой к самому фронту, как предлагает метка.`,
      `A flip-flop stores its input “at the moment of the edge”, but the gates inside it need time. When input d changes, the new value has to pass through the gates of the master latch and go around its loop before the latch closes. If the edge comes earlier, the latch closes on an unfinished value.\n\nThe model below runs the flip-flop of nine gates you have just built and moves the moment when d changes from 0 to 1 relative to the edge. The strip under the waveform shows the result of each shift. First the model shows d changing long before the edge: the flip-flop has stored the new 1. Move the change of d to the very edge with the knob, as the marker suggests.`,
    ),
    ex('edge-model', 'arch.m08.edge', {
      howto: bi('Ручка задаёт, за сколько единиц времени до фронта (минус) или после него (плюс) меняется вход D; одна единица — задержка одного вентиля. Модель проигрывает осциллограмму до конца, а полоса внизу показывает итог всех одиннадцати сдвигов сразу. Щёлкните по полосе или осциллограмме, чтобы прочитать, что они значат.', 'The knob sets how many time units before the edge (minus) or after it (plus) input D changes; one unit is the delay of one gate. The model plays the waveform to the end, and the strip at the bottom shows the result of all eleven shifts at once. Tap the strip or the waveform to read what they mean.'),
      caption: bi('Когда D меняется задолго до фронта, триггер записывает новое значение, а когда после фронта — сохраняет старое. Между ними есть момент, когда петля ведущей защёлки качается, как защёлка RS при одновременном отпускании кнопок.', 'When D changes long before the edge, the flip-flop stores the new value, and when it changes after the edge, it keeps the old one. Between them is a moment when the loop of the master latch swings, like the SR latch when both buttons are released together.'),
    }),
    text(
      'setup',
      `У каждого настоящего триггера есть два требования ко входу. [[arch.setup-hold|Время установки]] — сколько вход должен стоять неподвижно до фронта, а время удержания — сколько после фронта. Вместе они образуют окно вокруг фронта, в котором вход трогать нельзя. Если вход меняется внутри окна, триггер может записать старое значение, новое или на время оказаться в метастабильном состоянии.\n\nВозьмём справочный лист микросхемы SN74HC74 фирмы Texas Instruments, в которой два таких триггера. При напряжении питания 4,5 В и температуре 25 °C в таблице требований указано время установки данных до фронта 20 нс и время удержания после фронта 0 нс. В разделе о применении лист повторяет то же словами: данные должны измениться не позже, чем за одно время установки до фронта. В модели окно уже: ведущая защёлка там из четырёх вентилей с задержкой в одну единицу, и окно занимает одну единицу у самого фронта.`,
      `Every real flip-flop has two requirements for its input. The [[arch.setup-hold|setup time]] is how long the input must stay still before the edge, and the hold time how long after it. Together they form a window around the edge in which the input must not be touched. If the input changes inside the window, the flip-flop may store the old value, the new one, or end up in a metastable state for a while.\n\nTake the data sheet of the Texas Instruments SN74HC74, a chip with two such flip-flops. At a supply voltage of 4.5 V and 25 °C its table of requirements gives a data setup time before the edge of 20 ns and a hold time after the edge of 0 ns. In its application section the sheet says the same in words: the data must change at least one setup time before the triggering edge. In the model the window is narrower: its master latch is four gates with a delay of one unit each, and the window takes one unit right at the edge.`,
    ),
    quiz('exit', [SETUP.id], 'exit'),
  ],
};

// ── 8.3 ──

const L3: Lesson = {
  id: 'arch.registers-counters',
  block: 'arch',
  title: bi('Регистры и счётчики', 'Registers and counters'),
  summary: bi(
    'Вы собираете из триггеров регистр на 4 бита с разрешением записи и счётчик со сбросом, а потом замечаете, что старший бит счётчика делит частоту такта на 16.',
    'You build from flip-flops a 4-bit register with write enable and a counter with reset, and then notice that the counter’s top bit divides the clock frequency by 16.',
  ),
  introduces: ['arch.register', 'arch.counter'],
  uses: ['arch.d-flip-flop', 'arch.clock', 'arch.mux'],
  tier: 'core',
  minutes: 30,
  sources: both(M8.r127, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'register',
      `Один триггер хранит один бит. Чтобы хранить число, ставят рядом несколько триггеров с общим тактом: на каждом фронте все они записывают свои входы одновременно. Такой набор называется [[arch.register|регистром]]. В машине Whirlwind I было пять регистров из ламповых триггеров по 16 разрядов, и в отчёте 1947 года сказано, что эти регистры могут быстро и принимать, и отдавать числа.\n\nРегистру почти всегда нужен вход разрешения записи we: процессор пишет в один регистр, а остальные в этом такте должны сохранить свои значения. Такт для этого не останавливают, потому что он общий для всей схемы. Вместо этого перед каждым триггером ставят мультиплексор: при we = 1 он подаёт на вход триггера новое значение d, а при we = 0 возвращает на вход собственный выход триггера q. На фронте триггер записывает то, что ему дали, и при we = 0 это его же старое значение.`,
      `One flip-flop holds one bit. To hold a number, several flip-flops with a common clock are placed side by side: on every edge they all store their inputs at once. Such a set is called a [[arch.register|register]]. The Whirlwind I had five registers of vacuum-tube flip-flops of 16 digits each, and the 1947 report says these registers can both receive and transmit information rapidly.\n\nA register almost always needs a write enable input we: the processor writes into one register, and the others must keep their values in that clock. The clock is not stopped for this, because it is common to the whole circuit. Instead a multiplexer is placed in front of each flip-flop: at we = 1 it gives the flip-flop’s input the new value d, and at we = 0 it returns the flip-flop’s own output q to its input. On the edge the flip-flop stores what it is given, and at we = 0 that is its own old value.`,
      'hook',
    ),
    text(
      'reg-task',
      `Соберите регистр на 4 бита. Ширину триггера D и мультиплексора можно задать в панели детали, поэтому хватит одного триггера шириной 4 бита и одного мультиплексора той же ширины. Можно собрать регистр и из четырёх своих триггеров DFF с разветвителем шины. Готовый регистр попадёт в библиотеку под именем REG4.`,
      `Build a 4-bit register. The width of a D flip-flop and of a multiplexer can be set in the part panel, so one 4-bit flip-flop and one multiplexer of the same width are enough. You can also build the register from four of your DFF flip-flops with a bus splitter. The finished register goes into the library under the name REG4.`,
      'practice',
      bi('Регистр с разрешением записи', 'A register with write enable'),
    ),
    editor('reg4', REG4_EDITOR),
    text(
      'counter',
      `Если на вход регистра подать его же значение плюс единица, он будет прибавлять единицу на каждом фронте. Такой регистр называется [[arch.counter|счётчиком]]. Сумматор для этого не обязателен. Младший бит меняется на каждом такте, поэтому на его вход идёт ¬q0. Бит q1 меняется, когда q0 = 1, и его следующее значение равно q1 ⊕ q0. Бит q2 меняется, когда q1 и q0 оба равны единице: q2 ⊕ q1·q0. Так же устроен q3. Синхронный сброс делается вентилями И: при rst = 1 на входы триггеров приходят нули, и на фронте счётчик обнуляется.\n\nСчётчик на 4 бита считает от 0 до 15 и начинает снова. Посмотрите на его биты отдельно: q0 меняется на каждом такте, q1 — вдвое реже, q2 — ещё вдвое реже. Поэтому старший бит счётчика повторяет свой рисунок с частотой в 16 раз ниже частоты такта, и счётчик работает делителем частоты. Так из генератора на десятки мегагерц получают медленные такты для периферии.`,
      `If a register’s input is given its own value plus one, it adds one on every edge. Such a register is called a [[arch.counter|counter]]. An adder is not required for this. The lowest bit changes on every clock, so its input gets ¬q0. Bit q1 changes when q0 = 1, and its next value is q1 ⊕ q0. Bit q2 changes when q1 and q0 are both 1: q2 ⊕ q1·q0. Bit q3 works the same way. A synchronous reset is made with AND gates: at rst = 1 zeros reach the flip-flops’ inputs, and on the edge the counter is cleared.\n\nA 4-bit counter counts from 0 to 15 and starts over. Look at its bits separately: q0 changes on every clock, q1 half as often, q2 half as often again. So the counter’s top bit repeats its pattern at a frequency 16 times lower than the clock, and the counter works as a frequency divider. This is how slow clocks for peripherals are made from a generator of tens of megahertz.`,
    ),
    editor('cnt4', CNT4_EDITOR, ['Счётчик со сбросом', 'A counter with reset']),
    quiz('exit', [DIVIDER.id], 'exit'),
  ],
};

// ── 8.4 ──

const L4: Lesson = {
  id: 'arch.fsm',
  block: 'arch',
  title: bi('Конечные автоматы', 'Finite-state machines'),
  summary: bi(
    'Вы смотрите на светофор с кнопкой пешехода как на конечный автомат, видите его диаграмму состояний и схему рядом, проходите его такт за тактом и собираете автомат, который находит в потоке битов последовательность 1011.',
    'You look at a traffic light with a pedestrian button as a finite-state machine, see its state diagram and its circuit side by side, step through it clock by clock, and build a machine that finds the sequence 1011 in a stream of bits.',
  ),
  introduces: ['arch.fsm', 'arch.state-diagram'],
  uses: ['arch.register', 'arch.counter', 'arch.clock'],
  tier: 'core',
  minutes: 40,
  sources: both(S.harrisRiscv, S.pattersonRiscv),
  sections: [
    text(
      'why',
      `Счётчик всегда идёт по кругу одинаково, а светофору на перекрёстке надо решать: держать зелёный машинам или пропустить пешеходов, которые нажали кнопку. Его поведение зависит и от того, в какой фазе он сейчас, и от кнопки. Схема с такой памятью называется [[arch.fsm|конечным автоматом]]. Она состоит из регистра состояния и комбинационной логики перехода, которая по текущему состоянию и входам считает следующее состояние. На каждом фронте такта регистр записывает результат, и автомат переходит в новое состояние.\n\nАвтомат удобно рисовать [[arch.state-diagram|диаграммой состояний]]: кружки — состояния, стрелки — переходы, а над стрелкой написано условие. Наш светофор проходит три фазы по кругу: зелёный для машин, жёлтый и переход для пешеходов. Кроме фазы автомат помнит таймер t, который считает такты внутри фазы, и бит запроса r, в котором хранится нажатие кнопки. Выходы, то есть лампы, зависят только от состояния, и такой автомат называется автоматом Мура. Если бы выход зависел ещё и от входа напрямую, это был бы автомат Мили.\n\nМодель ниже проигрывает светофор, в котором кнопку нажали на втором такте зелёного. Каждый такт занимает два кадра: сначала логика перехода считает следующее состояние, потом фронт такта переносит его в регистр. Выберите ручкой позднее нажатие, как предлагает метка, и ответьте, когда загорится жёлтый.`,
      `A counter always goes around the same way, while a traffic light at a crossing has to decide: keep green for the cars or let through the pedestrians who pressed the button. Its behaviour depends both on which phase it is in and on the button. A circuit with such memory is called a [[arch.fsm|finite-state machine]]. It consists of a state register and combinational next-state logic, which computes the next state from the current state and the inputs. On every clock edge the register stores the result, and the machine moves to the new state.\n\nA machine is convenient to draw as a [[arch.state-diagram|state diagram]]: circles are states, arrows are transitions, and a condition is written over each arrow. Our traffic light has three phases: green for the cars, yellow, and walk for the pedestrians. Besides the phase the machine remembers a timer t, which counts clocks within a phase, and a request bit r, which holds a press of the button. The outputs, the lamps, depend only on the state, and such a machine is called a Moore machine. If an output also depended on an input directly, it would be a Mealy machine.\n\nThe model below plays the traffic light with the button pressed on the second clock of green. Each clock takes two frames: first the next-state logic computes the next state, then the clock edge moves it into the register. Choose the late press with the knob, as the marker suggests, and answer when yellow comes on.`,
      'hook',
    ),
    ex('palm', 'arch.m08.palm', {
      howto: bi('Ручка выбирает, на каком такте пешеход нажимает кнопку. Кнопки шагов проходят такт за тактом, и каждый такт показан двумя кадрами, «логика посчитала» и «фронт такта». Щёлкните по кружку состояния, стрелке, регистру или логике, чтобы прочитать, что они делают.', 'The knob chooses on which clock the pedestrian presses the button. The step buttons go clock by clock: a frame “the logic has computed” and a frame “the clock edge”. Tap a state circle, an arrow, the register or the logic to read what they do.'),
      caption: bi('Диаграмма и схема показывают одно и то же: подсвеченный кружок — это слово в регистре, а подсвеченная стрелка — то, что посчитала логика перехода. Лампы меняются только после фронта.', 'The diagram and the circuit show the same thing: the lit circle is the word in the register, and the lit arrow is what the next-state logic has computed. The lamps change only after the edge.'),
    }),
    text(
      'table',
      `Чтобы собрать автомат, диаграмму переписывают таблицей переходов: для каждого состояния и каждого значения входа — следующее состояние и выходы. Потом состояния кодируют битами и по таблице собирают логику перехода, как комбинационную схему модуля 6. В демонстрации к лабораторной работе эта таблица лежит в постоянной памяти, о которой пойдёт речь в следующем уроке, а в лабораторной вы соберёте её из вентилей.\n\nВ задании этого урока автомат проще светофора. Он читает поток битов, по одному на такт, и выдаёт единицу, когда последние четыре бита — 1, 0, 1, 1. Можно нарисовать диаграмму из пяти состояний: «ничего не совпало», «есть 1», «есть 10», «есть 101», «есть 1011». Есть и другой путь: регистр сдвига из четырёх триггеров хранит последние четыре бита, а вентиль И сравнивает их с образцом. Оба решения проходят проверку.`,
      `To build a machine, the diagram is rewritten as a transition table: for every state and every input value, the next state and the outputs. Then the states are encoded in bits, and the next-state logic is built from the table like a combinational circuit of module 6. In the demo of the lab this table sits in read-only memory, the subject of the next lesson, and in the lab you build it from gates.\n\nIn this lesson’s task the machine is simpler than the traffic light. It reads a stream of bits, one per clock, and gives a 1 when the last four bits are 1, 0, 1, 1. You can draw a diagram of five states: “nothing matched”, “have 1”, “have 10”, “have 101”, “have 1011”. There is another way: a shift register of four flip-flops keeps the last four bits, and an AND gate compares them with the pattern. Both solutions pass the check.`,
      'practice',
      bi('Распознаватель последовательности', 'A sequence recogniser'),
    ),
    editor('seq', SEQ_EDITOR),
    quiz('exit', [MOORE.id], 'exit'),
  ],
};

// ── 8.5 ──

const L5: Lesson = {
  id: 'arch.register-file-memory',
  block: 'arch',
  title: bi('Регистровый файл и память', 'The register file and memory'),
  summary: bi(
    'Вы собираете регистровый файл из восьми регистров с одним портом записи и двумя портами чтения, из которого процессор модуля 11 будет брать операнды, и узнаёте, чем постоянная память отличается от оперативной.',
    'You build a register file of eight registers with one write port and two read ports, from which the processor of module 11 will take its operands, and learn how read-only memory differs from random-access memory.',
  ),
  introduces: ['arch.register-file', 'arch.rom-ram'],
  uses: ['arch.register', 'arch.decoder', 'arch.mux', 'arch.clock'],
  tier: 'core',
  minutes: 35,
  sources: both(M8.r127, M8.r192, M8.chmCore, S.pattersonRiscv, S.harrisRiscv),
  sections: [
    text(
      'why',
      `Команда процессора x5 = x6 + x7 за один такт читает два регистра и записывает третий. Для этого регистры собирают в [[arch.register-file|регистровый файл]]: набор регистров с номерами. Дешифратор по адресу записи wa выбирает один регистр и подаёт на его вход разрешения записи единицу, остальные регистры получают ноль и сохраняют свои значения. Два порта чтения — это два мультиплексора: каждый по своему адресу выбирает выход одного регистра. Чтение идёт без такта, поэтому оба слагаемых появляются на выходах сразу, как только адреса выставлены.\n\nВ отчёте о Whirlwind I есть и обратная сторона такой схемы: для выбора одного из 2ⁿ положений нужен переключатель на n триггеров, а из регистров на триггерах можно было бы сделать всю память, но при ёмкости больше нескольких регистров это слишком дорого. Поэтому регистровый файл маленький и быстрый, а большая память устроена иначе.`,
      `The processor instruction x5 = x6 + x7 reads two registers and writes a third in one clock. For this the registers are assembled into a [[arch.register-file|register file]]: a set of numbered registers. A decoder picks one register by the write address wa and puts a 1 on its write enable input, while the other registers get 0 and keep their values. The two read ports are two multiplexers: each picks the output of one register by its own address. Reading goes without the clock, so both operands appear at the outputs as soon as the addresses are set.\n\nThe Whirlwind I report also shows the other side of such a circuit: choosing one of 2ⁿ positions needs a switch of n flip-flops, and the whole storage could be made of flip-flop registers, but with a capacity of more than a few registers it is too expensive. This is why a register file is small and fast, while large memory is built differently.`,
      'hook',
    ),
    text(
      'rf-task',
      `Соберите регистровый файл из восьми регистров по 8 бит. Демонстрация показывает уменьшенный файл из четырёх регистров: посмотрите, как дешифратор выбирает регистр для записи и как два мультиплексора читают одновременно. Дешифратору и мультиплексору можно задать три бита выбора в панели детали. Вместо триггеров шириной 8 бит можно взять свои регистры REG4 по два на слово. Готовый файл попадёт в библиотеку под именем REGFILE8: процессор модуля 11 возьмёт его целиком.`,
      `Build a register file of eight 8-bit registers. The demo shows a smaller file of four registers: see how the decoder picks a register for writing and how the two multiplexers read at once. The decoder and the multiplexer can be given three select bits in the part panel. Instead of 8-bit flip-flops you can take your REG4 registers, two per word. The finished file goes into the library under the name REGFILE8: the processor of module 11 takes it whole.`,
      'practice',
      bi('Регистровый файл', 'The register file'),
    ),
    editor('rf', RF_EDITOR),
    quiz('ports', [PORTS.id], 'try', bi('Порты регистрового файла', 'The ports of the register file')),
    text(
      'rom-ram',
      `Память большой ёмкости делят на два вида. [[arch.rom-ram|Постоянная память]] (ПЗУ) хранит слова, записанные при изготовлении или прошивке, и только отдаёт их по адресу; её содержимое не пропадает без питания. Так хранят программу начальной загрузки и таблицы, которые не меняются во время работы, например таблицу переходов светофора в демонстрации. Оперативная память (ОЗУ) по адресу и читает, и записывает, но когда питание выключают, её содержимое пропадает.\n\nУ Whirlwind оперативной памятью сначала служили электростатические трубки: по отчёту 1947 года в каждой 1024 двоичных разряда, и тридцати двух трубок хватало на всю машину. В 1950 году Уильям Папиан описал в диссертации память на магнитных сердечниках и сравнил металлический сердечник с временем отклика 20 мкс и ферритовый с временем отклика 0,5 мкс. По данным Музея компьютерной истории, в августе 1953 года Whirlwind показала память на плоскостях из 32 × 32 = 1024 сердечников, по биту в каждом, и она заменила ненадёжную электростатическую память. Сегодня оперативная память бывает двух видов: динамическая хранит бит зарядом конденсатора и требует перезаписи, а статическая хранит его в кольце из двух инверторов. Ячейку статической памяти вы соберёте в следующем уроке.`,
      `Large memory comes in two kinds. [[arch.rom-ram|Read-only memory]] (ROM) holds words written at manufacture or programming and only gives them out by address; its contents stay without power. It holds the boot program and tables that do not change while the circuit works, such as the traffic light’s transition table in the demo. Random-access memory (RAM) both reads and writes by address, but when the power is turned off, its contents are gone.\n\nWhirlwind first used electrostatic tubes as its random-access memory: by the 1947 report each held 1,024 binary digits, and thirty-two tubes were enough for the whole machine. In 1950 William Papian described core memory in his thesis and compared a metallic core with a response time of 20 µs and a ferrite core with a response time of 0.5 µs. According to the Computer History Museum, in August 1953 Whirlwind showed memory on planes of 32 × 32 = 1,024 cores, a bit in each, and it replaced the troubled electrostatic memory. Today random-access memory comes in two kinds: dynamic memory holds a bit as the charge of a capacitor and needs refreshing, while static memory holds it in a ring of two inverters. You build a static memory cell in the next lesson.`,
    ),
    quiz('exit', [ROMRAM.id], 'exit'),
  ],
};

// ── 8.6 ──

const L6: Lesson = {
  id: 'arch.sram-cell',
  block: 'arch',
  title: bi('Ячейка SRAM из шести транзисторов', 'The six-transistor SRAM cell'),
  summary: bi(
    'Вы видите на уровне транзисторов, как два инвертора в кольце хранят бит, как линии бита перебивают кольцо при записи и как ячейка отдаёт бит при чтении, и собираете ячейку в режиме ключей.',
    'You see at the level of transistors how two inverters in a ring hold a bit, how the bit lines overpower the ring during a write and how the cell gives out the bit during a read, and build the cell in switch mode.',
  ),
  introduces: ['arch.sram-cell'],
  uses: ['arch.feedback', 'arch.cmos-inverter', 'arch.nmos', 'arch.pmos', 'arch.rom-ram', 'arch.decoder'],
  tier: 'core',
  minutes: 25,
  sources: both(S.harrisRiscv, S.hennessyQa),
  sections: [
    text(
      'why',
      `Защёлка из вентилей НЕ-И занимает четыре вентиля, то есть шестнадцать транзисторов, а кэш процессора хранит миллионы битов. Поэтому память на кристалле делают из самой маленькой схемы, которая ещё помнит: кольца из двух КМОП-инверторов, знакомых по модулю 4. Выход каждого инвертора идёт на вход другого, и кольцо держит либо Q = 1, ¬Q = 0, либо наоборот. Это та же обратная связь, что в защёлке RS, только без входов.\n\nЧтобы записать и прочитать бит, к кольцу добавляют два n-канальных транзистора, ключи доступа. Их затворы подключены к линии слова, которую включает дешифратор адреса, а стоки — к двум линиям бита, bl и ¬bl. Получается [[arch.sram-cell|ячейка SRAM]] из шести транзисторов. Модель ниже уже записала в ячейку единицу. Выберите ручкой «прочитать», как предлагает метка, и ответьте, какая линия бита опустится.`,
      `A latch of NAND gates takes four gates, sixteen transistors, while a processor cache holds millions of bits. So memory on a chip is made from the smallest circuit that still remembers: a ring of two CMOS inverters, familiar from module 4. Each inverter’s output goes to the other’s input, and the ring holds either Q = 1, ¬Q = 0 or the other way round. This is the same feedback as in the SR latch, only without inputs.\n\nTo write and read the bit, two n-channel transistors, the access switches, are added to the ring. Their gates are connected to the word line, which the address decoder turns on, and their drains to the two bit lines, bl and ¬bl. The result is a six-transistor [[arch.sram-cell|SRAM cell]]. The model below has already written a 1 into the cell. Choose “read” with the knob, as the marker suggests, and answer which bit line goes down.`,
      'hook',
    ),
    ex('sram', 'arch.m08.sram', {
      howto: bi('Ручка «Что сделать» выбирает запись единицы, запись нуля или чтение, а переключатель задаёт бит, который ячейка хранит в начале. На каждом транзисторе написано, открыт он или закрыт. Щёлкните по транзистору, линии слова или линии бита, чтобы прочитать, что они делают.', 'The knob “What to do” chooses writing a 1, writing a 0 or reading, and the switch sets the bit the cell holds at the start. Each transistor is labelled open or closed. Tap a transistor, the word line or a bit line to read what they do.'),
      caption: bi('Запись перебивает кольцо, потому что ключи доступа сильнее транзисторов инверторов. Чтение не меняет ячейку: линия бита на стороне нуля опускается, а другая остаётся в единице.', 'A write overpowers the ring, because the access switches are stronger than the inverters’ transistors. A read does not change the cell: the bit line on the side of the 0 goes down, while the other stays at 1.'),
    }),
    quiz('strong', [STRONG.id], 'try', bi('Сила ключей доступа', 'The strength of the access switches')),
    text(
      'task-intro',
      `Соберите ячейку в редакторе в режиме ключей, где каждый транзистор — выключатель, которым управляет затвор. Ключи доступа, питание и земля уже на месте, причём ключи отмечены как сильные, чтобы запись побеждала кольцо. Добавьте два p-канальных и два n-канальных транзистора и соберите из них два инвертора: вход первого — узел qb, выход — узел q; у второго наоборот.\n\nПроверка сначала записывает бит, потом выключает линию слова и меняет линии бита: ячейка должна держать записанное. Если два транзистора одного инвертора окажутся открыты одновременно, движок найдёт короткое замыкание от питания к земле и назовёт транзисторы на пути.`,
      `Build the cell in the editor in switch mode, where each transistor is a switch controlled by its gate. The access switches, the supply and ground are already in place, and the switches are marked strong, so that a write beats the ring. Add two p-channel and two n-channel transistors and make two inverters of them: the first one’s input is node qb and its output node q; the second the other way round.\n\nThe check first writes a bit, then turns off the word line and changes the bit lines: the cell must keep what was written. If both transistors of one inverter are open at once, the engine finds a short circuit from the supply to ground and names the transistors on the path.`,
      'practice',
      bi('Ячейка SRAM в редакторе', 'The SRAM cell in the editor'),
    ),
    editor('sram-cell', SRAM_EDITOR),
  ],
};

// ── 8.7 ──

const L7: Lesson = {
  id: 'arch.max-clock',
  block: 'arch',
  title: bi('Предельная частота такта', 'The maximum clock frequency'),
  summary: bi(
    'Вы разгоняете такт схемы из двух регистров и сумматора, пока приёмный регистр не начнёт записывать неверные суммы, сравниваете найденную границу с расчётом и видите, как перекос такта сначала помогает, а потом ломает схему.',
    'You speed up the clock of a circuit of two registers and an adder until the receiving register starts storing wrong sums, compare the border you found with the calculation, and see how clock skew first helps and then breaks the circuit.',
  ),
  introduces: ['arch.max-frequency', 'arch.clock-skew'],
  uses: ['arch.critical-path', 'arch.setup-hold', 'arch.propagation-delay', 'arch.register', 'arch.clock'],
  tier: 'core',
  minutes: 30,
  sources: both(M8.hc74, M8.hc00, S.harrisRiscv, S.hennessyQa),
  sections: [
    text(
      'why',
      `Между двумя регистрами процессора стоит комбинационная логика. На фронте такта первый регистр выдаёт новое значение, и за время от такта до выхода оно появляется на его выходе. Потом значение идёт по логике, и самый медленный путь, критический путь из модуля 6, решает, когда результат установится. Наконец, результат должен простоять на входе второго регистра время установки. Всё это должно уместиться в один период такта.\n\nОтсюда [[arch.max-frequency|предельная частота]]: период не короче суммы времени от такта до выхода, критического пути и времени установки, а частота не выше единицы, делённой на эту сумму. Модель ниже считает такую схему: регистр R1 считает такты, сумматор из вентилей прибавляет 5, регистр R2 записывает сумму. Расчёт для неё: 1 + 7 + 2 = 10 нс, то есть 100 МГц. Модель начинает с периода 12 нс, где всё верно. Уменьшите период ручкой, как предлагает метка.`,
      `Between two registers of a processor sits combinational logic. On the clock edge the first register gives out a new value, and after the clock-to-output time it appears at its output. Then the value goes through the logic, and the slowest path, the critical path of module 6, decides when the result settles. Finally, the result has to stay at the second register’s input for the setup time. All this must fit into one clock period.\n\nHence the [[arch.max-frequency|maximum frequency]]: the period is no shorter than the sum of the clock-to-output time, the critical path and the setup time, and the frequency is no higher than one divided by that sum. The model below computes such a circuit: register R1 counts clocks, an adder of gates adds 5, and register R2 stores the sum. The calculation for it is 1 + 7 + 2 = 10 ns, that is 100 MHz. The model starts at a period of 12 ns, where everything is right. Shorten the period with the knob, as the marker suggests.`,
      'hook',
    ),
    ex('overclock', 'arch.m08.overclock', {
      howto: bi('Ручка «Период такта» задаёт период в наносекундах и показывает частоту, ручка «Перекос такта R2» задерживает фронт, который приходит к R2. Кнопки шагов проходят фронт за фронтом, и таблица копит результаты. Полоса внизу показывает прогоны движка при всех периодах сразу. Щёлкните по регистру, сумматору, таблице или полосе, чтобы прочитать, что они значат.', 'The knob “Clock period” sets the period in nanoseconds and shows the frequency, and the knob “Skew of R2’s clock” delays the edge that reaches R2. The step buttons go edge by edge, and the table collects the results. The strip at the bottom shows engine runs at every period at once. Tap a register, the adder, the table or the strip to read what they mean.'),
      caption: bi('Ошибки начинаются там, где период становится короче расчёта: тогда перенос ещё бежит по сумматору, когда R2 записывает сумму. Неверными оказываются фронты, на которых перенос проходит через много разрядов.', 'Errors begin where the period becomes shorter than the calculation: the carry is then still running through the adder when R2 stores the sum. The wrong edges are those on which the carry passes through many digits.'),
    }),
    text(
      'skew',
      `Фронт такта приходит к разным триггерам не одновременно: провода разной длины, и буферы такта задерживают сигнал по-разному. Эта разница называется [[arch.clock-skew|перекосом такта]]. Увеличьте в модели перекос R2 на 1 и 2 нс: граница ошибок сдвигается к более коротким периодам, потому что R2 записывает сумму позже и у сумматора больше времени. Но при перекосе 4 нс ошибки появляются на любом периоде. Время от такта до выхода R1, самый короткий путь через младший разряд сумматора и задержка перед R2 вместе занимают 4 нс, и новое значение R1 успевает добежать до R2 раньше, чем до него доходит тот же фронт. Это нарушение времени удержания, и никакое замедление такта его не исправит.\n\nРассчитаем настоящую схему по справочным листам Texas Instruments при 4,5 В и 25 °C. Триггер SN74HC74 выдаёт выход не позже чем через 35 нс после фронта, и ему нужно 20 нс установки. Если между двумя такими триггерами стоят три вентиля SN74HC00, у каждого из которых задержка не больше 18 нс, период должен быть не короче 35 + 3 · 18 + 20 = 109 нс. Это около 9,2 МГц. В таблице требований SN74HC74 указана частота такта 31 МГц для самого триггера, но схема с логикой между триггерами в три раза медленнее.`,
      `A clock edge does not reach different flip-flops at once: wires differ in length, and clock buffers delay the signal differently. This difference is called [[arch.clock-skew|clock skew]]. Raise R2’s skew in the model to 1 and 2 ns: the border of errors moves to shorter periods, because R2 stores the sum later and the adder has more time. But at a skew of 4 ns errors appear at every period. R1’s clock-to-output time, the shortest path through the adder’s lowest digit and the delay in front of R2 together take 4 ns, and R1’s new value manages to reach R2 before the same edge does. This is a hold violation, and no slowing of the clock fixes it.\n\nLet us calculate a real circuit from the Texas Instruments data sheets at 4.5 V and 25 °C. The SN74HC74 flip-flop gives its output no later than 35 ns after the edge and needs 20 ns of setup. If three SN74HC00 gates, each with a delay of at most 18 ns, sit between two such flip-flops, the period must be at least 35 + 3 · 18 + 20 = 109 ns. That is about 9.2 MHz. The SN74HC74 table of requirements gives a clock frequency of 31 MHz for the flip-flop itself, but a circuit with logic between the flip-flops is three times slower.`,
    ),
    quiz('skew-q', [SKEW.id], 'try', bi('Перекос такта', 'Clock skew')),
    quiz('exit', [FMAX.id], 'exit'),
  ],
};

// ── the lab ──

const LAB: Lesson = {
  id: 'arch.m08.lab-traffic',
  block: 'arch',
  title: bi('Лабораторная: светофор с кнопкой пешехода', 'Lab: a traffic light with a pedestrian button'),
  summary: bi(
    'Вы собираете целиком автомат светофора с кнопкой пешехода и таймерами фаз: регистр состояния, логику перехода и выходы, и проверка прогоняет его по десяти сценариям с нажатиями в разных фазах.',
    'You build the whole traffic light machine with a pedestrian button and phase timers: the state register, the next-state logic and the outputs, and the check runs it through ten scenarios with presses in different phases.',
  ),
  introduces: [],
  uses: ['arch.fsm', 'arch.state-diagram', 'arch.register', 'arch.counter', 'arch.decoder'],
  tier: 'core',
  minutes: 35,
  sources: both(S.harrisRiscv),
  sections: [
    text(
      'lab',
      `Светофор, который вы проходили такт за тактом в уроке о конечных автоматах, теперь надо собрать самому. Начните с того, что нарисуете на бумаге диаграмму состояний с тремя фазами и условиями переходов. Затем решите, как кодировать состояние. Удобный вариант — два бита фазы p1 p0 (00 — зелёный, 01 — жёлтый, 10 — пешеходы), два бита таймера t1 t0 и бит запроса r, всего пять триггеров. Выходы тогда получаются почти без логики: cy = p0, cr = walk = p1, а cg = ¬p0·¬p1.\n\nБольше всего работы потребует логика перехода. Обозначьте сигнал «фаза кончилась»: в зелёном это t = 2 и запрос r или кнопка, в жёлтом t = 1, у пешеходов t = 3. Когда фаза кончилась, фаза переходит к следующей, а таймер обнуляется; иначе таймер прибавляет единицу, а в зелёном останавливается на 2. Бит запроса в зелёном запоминает кнопку и обнуляется при переходе в жёлтый, а в остальных фазах всегда равен нулю.`,
      `The traffic light you stepped through clock by clock in the lesson on finite-state machines now has to be built by you. Start with a state diagram on paper: three phases and the conditions of the transitions. Then decide how to encode the state. A convenient choice is two phase bits p1 p0 (00 green, 01 yellow, 10 walk), two timer bits t1 t0 and a request bit r, five flip-flops in all. The outputs then need almost no logic: cy = p0, cr = walk = p1, and cg = ¬p0·¬p1.\n\nThe trickiest part is the next-state logic. Name a signal “the phase has ended”: in green it is t = 2 and request r or the button, in yellow t = 1, in walk t = 3. When the phase has ended, the phase moves to the next one and the timer is cleared; otherwise the timer adds one, stopping at 2 in green. The request bit in green remembers the button and is cleared on the move to yellow, and in the other phases it is always 0.`,
      'practice',
      bi('Автомат светофора', 'The traffic light machine'),
    ),
    text(
      'check',
      `Демонстрация показывает готовый светофор: нажмите «Шаг такта» несколько раз, потом включите кнопку btn и посмотрите, как через такт зажигается жёлтый. Проверка прогоняет вашу схему по десяти сценариям: никто не нажимает; нажатие сразу после включения; нажатие после минимального зелёного; нажатие в конце зелёного и во время жёлтого; нажатия в жёлтый и при переходе; короткое нажатие в середине зелёного; кнопка, которую держат; два нажатия за один зелёный; нажатие на первом такте нового зелёного. Вкладка «Такты» показывает один из сценариев шаг за шагом, и на телефоне задание — заполнить выходы светофора после каждого такта этого сценария.`,
      `The demo shows a ready traffic light: press “Clock step” a few times, then turn on button btn and see yellow come on a clock later. The check runs your circuit through ten scenarios: nobody presses; a press right after power-up; a press after the shortest green; a press at the end of green and on through yellow; presses during yellow and walk; a short press in the middle of green; a button held down; two presses in one green; a press on the first clock of a new green. The tab “Clock steps” shows one of the scenarios step by step, and on a phone the task is to fill in the traffic light’s outputs after each clock of that scenario.`,
      'practice',
    ),
    editor('traffic', TRAFFIC_EDITOR),
    quiz('exit', [LAB_PRESS.id], 'exit'),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m08.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 8', 'Module 8 quiz'),
  summary: bi(
    'Пять вопросов по модулю: предсказать состояние защёлки, найти ошибку в счётчике, посчитать предельную частоту, расставить по порядку события одного такта автомата и объяснить метастабильность.',
    'Five questions on the module: predict a latch’s state, find the mistake in a counter, calculate the maximum frequency, put in order the events of one clock of a machine, and explain metastability.',
  ),
  introduces: [],
  uses: ['arch.sr-latch', 'arch.d-flip-flop', 'arch.counter', 'arch.max-frequency', 'arch.fsm', 'arch.metastability'],
  tier: 'core',
  minutes: 15,
  sources: both(M8.hc74, S.harrisRiscv),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы пользоваться тем, что собрали в модуле: защёлкой, триггером, счётчиком, автоматом и расчётом такта. Каждый вопрос построен на новой схеме или новых числах, а после ответа вы увидите, почему верный вариант верен и чем ошибочны остальные.',
      'The quiz checks whether you can use what you built in the module: the latch, the flip-flop, the counter, the machine and the clock calculation. Each question is built on a new circuit or new numbers, and after you answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы соберёте в редакторе конечный автомат по описанию словами, посчитаете предельную частоту схемы и почините сломанный счётчик, а последний вопрос выходит за пределы курса: его ответ есть в справочном листе SN74HC74. Проходной балл 70 из 100, автомат по описанию обязателен.',
        'In the exam you build a finite-state machine from a description in words in the editor, calculate a circuit’s maximum frequency and repair a broken counter, and the last question goes beyond the course: its answer is in the SN74HC74 data sheet. The pass mark is 70 out of 100, and the machine from a description is required.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m08' },
    },
  ],
};

export const M08_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, L7, LAB, FINAL];
