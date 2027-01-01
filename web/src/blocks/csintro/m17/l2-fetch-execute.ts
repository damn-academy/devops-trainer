// Lesson 17.2 «Такт процессора» (csintro.fetch-execute): registers, the
// clock and the fetch–decode–execute cycle, the ALU as the chain of full
// adders of module 4, machine code and assembly language. The guided tour
// plays the engine's program of the sum 1 + … + 10 phase by phase, and the
// learner writes the sum 1 + … + n for an n read from the input.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { TOY_SUM_1_TO_10 } from '../../../engine/machine/profiles/toycpu';
import { mcq, options, quiz, text } from '../shared';
import { SUM_N, machineTask, machineTour } from './machine';
import { R } from './refs';

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m17.q2-regs', bi('Машина выполняет программу суммы от 1 до 10 с самого начала. Что лежит в счётчике команд и в аккумуляторе после первых пяти команд: `LOADI 10`, `STORE n`, `LOAD sum`, `ADD n`, `STORE sum`?', 'The machine runs the program of the sum from 1 to 10 from the very start. What do the program counter and the accumulator hold after the first five instructions: `LOADI 10`, `STORE n`, `LOAD sum`, `ADD n`, `STORE sum`?'),
    options(
      [bi('PC = 5, A = 10', 'PC = 5, A = 10'), bi('Пять команд лежат в ячейках 0–4, поэтому счётчик указывает на ячейку 5. `ADD n` дала 0 + 10 = 10, а `STORE sum` записала это число в память и аккумулятор не изменила.', 'The five instructions lie in cells 0–4, so the counter points at cell 5. `ADD n` gave 0 + 10 = 10, and `STORE sum` wrote this number into memory without changing the accumulator.')],
      [bi('PC = 5, A = 0', 'PC = 5, A = 0'), bi('`STORE` копирует число из аккумулятора в ячейку, а сам аккумулятор не обнуляет.', '`STORE` copies the number from the accumulator into a cell and does not clear the accumulator.')],
      [bi('PC = 4, A = 10', 'PC = 4, A = 10'), bi('Счётчик команд переходит к следующей ячейке уже на выборке, поэтому после команды в ячейке 4 он указывает на ячейку 5.', 'The program counter moves to the next cell already during the fetch, so after the instruction in cell 4 it points at cell 5.')],
    ), { concepts: ['csintro.register', 'csintro.fetch-decode-execute'] }),
  mcq('csintro.m17.q2-jump', bi('В той же программе машина выполнила десять команд: последней была `JMP loop`. Где теперь счётчик команд?', 'In the same program the machine has executed ten instructions: the last was `JMP loop`. Where is the program counter now?'),
    options(
      [bi('В ячейке 2, где начинается цикл', 'At cell 2, where the loop starts'), bi('Команда перехода записывает в счётчик команд адрес метки `loop`, то есть 2, и следующая выборка возьмёт `LOAD sum`.', 'A jump instruction writes the address of the label `loop`, that is 2, into the program counter, and the next fetch takes `LOAD sum`.')],
      [bi('В ячейке 10, следующей за `JMP`', 'At cell 10, the one after `JMP`'), bi('Так было бы без перехода; `JMP` заменяет следующий адрес адресом метки.', 'That would happen without a jump; `JMP` replaces the next address with the address of the label.')],
      [bi('В ячейке 0, в начале программы', 'At cell 0, the start of the program'), bi('`JMP loop` ведёт к метке `loop`, а не к началу программы: `LOADI 10` второй раз не выполняется.', '`JMP loop` leads to the label `loop`, not to the start of the program: `LOADI 10` does not run a second time.')],
    ), { concepts: ['csintro.register', 'csintro.instruction'] }),
  mcq('csintro.m17.q2-forever', bi('Из программы суммы удалили строку `STORE n`, которая стоит после `SUB one`. Что произойдёт при запуске?', 'The line `STORE n`, which follows `SUB one`, was deleted from the sum program. What happens on a run?'),
    options(
      [bi('Машина не остановится сама: n в памяти больше не уменьшается', 'The machine never stops by itself: n in memory no longer decreases'), bi('Вычитание меняет только аккумулятор, а на следующем круге `LOAD n` снова берёт из памяти 10. Аккумулятор ни разу не становится нулём, и `JZ done` не срабатывает, поэтому запуск прервётся на пределе числа команд.', 'The subtraction changes only the accumulator, and on the next round `LOAD n` again takes 10 from memory. The accumulator never becomes zero, and `JZ done` never fires, so the run is stopped at the limit on the number of instructions.')],
      [bi('Программа выведет 55, только медленнее', 'The program outputs 55, only slower'), bi('Без записи в память счётчик цикла не меняется, и до вывода дело не доходит.', 'Without the write to memory the loop counter does not change, and the output is never reached.')],
      [bi('Машина остановится с ошибкой на строке `SUB one`', 'The machine stops with an error on the line `SUB one`'), bi('Сама команда `SUB one` правильная; ошибка в том, что её результат никуда не записан.', 'The instruction `SUB one` itself is correct; the mistake is that its result is not written anywhere.')],
    ), { concepts: ['csintro.fetch-decode-execute', 'csintro.assembly-language'] }),
];

const TOUR_STEPS = [
  { move: 'phase' as const, say: bi('Идёт первая фаза первой команды, выборка: счётчик команд PC указывал на ячейку 0, и число из неё пришло в регистр команд IR. Счётчик сразу перешёл к ячейке 1, чтобы следующая выборка взяла следующую команду.', 'The first phase of the first instruction is under way, the fetch: the program counter PC pointed at cell 0, and the number from it came into the instruction register IR. The counter moved on to cell 1 at once, so that the next fetch takes the next instruction.') },
  { move: 'phase' as const, say: bi('Вторая фаза, декодирование: процессор читает биты команды. Старшие четыре бита 0001 означают `LOADI`, а младшие четыре 1010 означают число 10, записанное в самой команде.', 'The second phase, decode: the processor reads the bits of the instruction. The top four bits 0001 mean `LOADI`, and the low four bits 1010 mean the number 10, written in the instruction itself.') },
  { move: 'phase' as const, say: bi('Третья фаза, исполнение: в аккумулятор A легло число 10. Выборка, декодирование и исполнение вместе составляют один круг цикла, и дальше он повторяется для каждой команды.', 'The third phase, execute: the number 10 went into the accumulator A. Fetch, decode and execute together make one round of the cycle, and from now on it repeats for every instruction.') },
  { move: 'step' as const, say: bi('Кнопка «Команда целиком» проходит все три фазы за раз. `STORE n` записала 10 в ячейку 13, которую программа называет n: это её переменная, счётчик оставшихся слагаемых.', 'The Whole instruction button goes through all three phases at once. `STORE n` wrote 10 into cell 13, which the program calls n: this is its variable, the counter of the terms left.') },
  { move: 'step' as const, say: bi('`LOAD sum` положила в аккумулятор текущую сумму из ячейки 14; пока она равна нулю.', '`LOAD sum` put the current sum from cell 14 into the accumulator; so far it is zero.') },
  { move: 'step' as const, say: bi('`ADD n` прибавила к аккумулятору 10. Посмотрите на АЛУ справа: сложение выполнила цепочка полных сумматоров из модуля 4, и перенос бежит по ней справа налево.', '`ADD n` added 10 to the accumulator. Look at the ALU on the right: the addition was done by the chain of full adders of module 4, and the carry runs along it from right to left.') },
  { move: { steps: 4 }, say: bi('Четыре команды подряд: `STORE sum` сохранила сумму 10, `LOAD n`, `SUB one` и `STORE n` уменьшили n до 9. Флаг Z равен 0, потому что в аккумуляторе не ноль.', 'Four instructions in a row: `STORE sum` saved the sum 10, and `LOAD n`, `SUB one` and `STORE n` decreased n to 9. The flag Z is 0, because the accumulator is not zero.') },
  { move: 'step' as const, say: bi('`JZ done` перешла бы к выводу, если бы флаг Z был равен 1. Он равен 0, поэтому машина пошла к следующей ячейке.', '`JZ done` would jump to the output if the flag Z were 1. It is 0, so the machine went on to the next cell.') },
  { move: 'step' as const, say: bi('`JMP loop` записала в счётчик команд адрес 2, и машина вернулась к началу цикла. Так из условного и безусловного перехода получается цикл `while` из модуля 5.', '`JMP loop` wrote the address 2 into the program counter, and the machine went back to the start of the loop. This is how a conditional and an unconditional jump make the `while` loop of module 5.') },
  { move: 'halt' as const, say: bi('Кнопка «До остановки» прогнала оставшиеся круги без показа: машина вывела 55 и остановилась, выполнив всего 84 команды.', 'The Run to halt button ran the remaining rounds without showing them: the machine output 55 and stopped after 84 instructions in all.') },
];

export const L2: Lesson = {
  id: 'csintro.fetch-execute',
  block: 'csintro',
  title: bi('Такт процессора', 'The processor’s cycle'),
  summary: bi(
    'Что происходит внутри процессора, когда он выполняет одну команду? Урок разбирает три фазы цикла выборки и исполнения, показывает регистры и сумматор из модуля 4 в работе и объясняет, чем машинный код отличается от языка ассемблера. Вы пройдёте программу суммы по фазам и напишете цикл на ассемблере сами.',
    'What happens inside the processor when it executes one instruction? The lesson takes apart the three phases of the fetch–decode–execute cycle, shows the registers and the adder of module 4 at work and explains how machine code differs from assembly language. You will go through the sum program phase by phase and write a loop in assembly yourself.'),
  introduces: ['csintro.register', 'csintro.alu', 'csintro.instruction', 'csintro.machine-code', 'csintro.fetch-decode-execute', 'csintro.clock', 'csintro.assembly-language'],
  uses: ['csintro.cpu', 'csintro.stored-program', 'csintro.memory-address', 'csintro.full-adder', 'csintro.carry', 'csintro.binary', 'csintro.while-loop', 'csintro.variable', 'csintro.flip-flop'],
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.ssemManual, R.sepComputingHistory], en: [R.ssemManual, R.sepComputingHistory] },
  sections: [
    text('hook',
      'В прошлом уроке машина выполняла команды по одной, и мы видели только итог каждой. Теперь заглянем внутрь: как процессор берёт команду из памяти, как узнаёт, что она значит, и кто в нём на самом деле складывает числа.',
      'In the previous lesson the machine executed instructions one at a time, and we saw only the outcome of each. Now let us look inside: how the processor takes an instruction from memory, how it finds out what the instruction means and who inside it actually adds the numbers.',
      'hook'),
    text('parts',
      'Внутри процессора есть несколько **регистров**: это маленькие ячейки памяти прямо в процессоре, собранные из триггеров модуля 4. У игрушечного компьютера их четыре вида. Счётчик команд PC хранит адрес следующей команды, регистр команд IR хранит команду, которая выполняется сейчас, аккумулятор A хранит число, с которым идёт работа, а флаги Z, N и V запоминают, был ли результат нулём, отрицательным или не поместился в восемь бит. Числа складывает и вычитает **арифметико-логическое устройство**, АЛУ, и внутри у игрушечного компьютера это та самая цепочка полных сумматоров, которую вы собрали в модуле 4.\n\nКаждая **машинная команда** — одно число в памяти: у игрушечного компьютера старшие биты говорят, что делать, а младшие говорят, с какой ячейкой. Процессор выполняет команды по кругу, который называют **циклом выборки и исполнения**. Сначала идёт выборка: процессор берёт из памяти число по адресу из счётчика команд и увеличивает счётчик. Затем декодирование: процессор по битам узнаёт, что это за команда. Последним идёт исполнение: процессор делает то, что команда велит. Ритм этому кругу задаёт **тактовый генератор**, который посылает импульсы через равные промежутки времени; у настоящих процессоров частоту указывают в гигагерцах, то есть в миллиардах тактов в секунду.',
      'Inside the processor there are several **registers**: small memory cells right in the processor, built from the flip-flops of module 4. The toy computer has four kinds of them. The program counter PC holds the address of the next instruction, the instruction register IR holds the instruction being executed now, the accumulator A holds the number being worked on, and the flags Z, N and V remember whether a result was zero, negative or did not fit in eight bits. Numbers are added and subtracted by the **arithmetic logic unit**, the ALU, and inside the toy computer it is the very chain of full adders you built in module 4.\n\nEach **machine instruction** is one number in memory: in the toy computer the top bits say what to do, and the low bits say with which cell. The processor executes instructions round and round, in what is called the **fetch–decode–execute cycle**. First comes the fetch: the processor takes the number from memory at the address in the program counter and increments the counter. Then the decode: from the bits the processor finds out which instruction this is. Last comes the execute: the processor does what the instruction says. The pace of this cycle is set by the **clock**, which sends pulses at equal intervals; for real processors the frequency is given in gigahertz, that is, in billions of clock cycles per second.',
      'explain'),
    text('tour-intro',
      'Ниже программа, которая складывает числа от 1 до 10. Машина уже начала первую команду и показывает её первую фазу. Нажимайте «Дальше» и следите, как меняются регистры справа и ячейки памяти слева.',
      'Below is a program that adds the numbers from 1 to 10. The machine has already started the first instruction and shows its first phase. Press Next and watch the registers on the right and the memory cells on the left change.',
      'look'),
    machineTour('sum', { profile: 'toycpu', title: bi('Сумма чисел от 1 до 10', 'The sum of the numbers from 1 to 10'), program: TOY_SUM_1_TO_10 }, TOUR_STEPS,
      bi('Теперь машина ваша. Нажмите «Сброс» и пройдите один круг цикла кнопкой «Фаза такта», глядя на АЛУ во время `SUB one`: вычитание оно делает тем же сложением, прибавляя инвертированное число и единицу, как в дополнительном коде из модуля 2.', 'Now the machine is yours. Press Reset and go through one round of the loop with One phase, watching the ALU during `SUB one`: it does subtraction with the same addition, adding the inverted number and a one, as in the two’s complement of module 2.')),
    text('asm',
      'В памяти лежат только числа: `LOADI 10` — это 26, а `STORE n` — 77. Числа, которые процессор выполняет как команды, называют **машинным кодом**. Писать программы числами неудобно, поэтому команды и адреса записывают словами и метками, как в поле под машиной: это **язык ассемблера**. Кнопка «Собрать в память» переводит текст на ассемблере в машинный код, по одному числу на команду, а метки вроде `loop` и `n` заменяет адресами ячеек.',
      'Memory holds only numbers: `LOADI 10` is 26, and `STORE n` is 77. The numbers the processor executes as instructions are called **machine code**. Writing programs as numbers is inconvenient, so instructions and addresses are written as words and labels, as in the box under the machine: this is **assembly language**. The Assemble into memory button turns the assembly text into machine code, one number per instruction, and replaces labels such as `loop` and `n` with cell addresses.',
      'explain'),
    text('task-intro',
      'Теперь напишите цикл сами. Программа должна прочитать число n командой `IN` и вывести сумму 1 + 2 + … + n. Проверка подаст на вход несколько разных n от 1 до 15, поэтому программа, которая выводит готовое число, не пройдёт. Сумма для 15 равна 120 и помещается в восемь бит со знаком.',
      'Now write a loop yourself. The program must read the number n with `IN` and output the sum 1 + 2 + … + n. The check gives it several different n from 1 to 15, so a program that outputs a ready number will not pass. The sum for 15 is 120 and fits in eight signed bits.',
      'practice'),
    machineTask('sum-n', SUM_N, {
      title: bi('Задача: сумма от 1 до n', 'Task: the sum from 1 to n'),
      prompt: bi('Допишите цикл в заготовку, нажмите «Собрать в память», проверьте программу кнопкой «До остановки» на входе 10, а затем нажмите «Проверить».', 'Complete the loop in the starter, press Assemble into memory, try the program with Run to halt on the input 10, then press Check.'),
      input: [10],
    }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
