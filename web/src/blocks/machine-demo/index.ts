// A hidden showcase of the shared stored-program machine (engine/machine):
// the toy computer of the intro course (profile toycpu) played by phases,
// a program that rewrites itself, a task with a check, and the Manchester
// Baby (profile ssem) running Kilburn's program of 1948. It is not on the
// route map; the intro and architecture courses build their own lessons on
// the same widget. Open it at /ru/lesson/machine-demo.tour or
// /en/lesson/machine-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';
import type { MachineWidgetProps } from '../../engine/machine/widget';
import { kilburn1948 } from '../../engine/machine/profiles/ssem';
import { TOY_SELF_MODIFY, TOY_SUM_1_TO_10 } from '../../engine/machine/profiles/toycpu';
import { MAX_STARTER, MAX_TASK } from './tasks';

const sources: Sources = {
  en: [
    { title: 'Christopher P. Burton, David Sharp. Programmer’s Reference Manual for the Manchester Baby (SSEM)', url: 'https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/prog98/ssemref.html' },
    { title: 'Geoff Tootill. The Original Original Program. Resurrection 20 (1998)', url: 'https://www.computerconservationsociety.org/resurrection/res20.htm' },
    { title: 'F. C. Williams, T. Kilburn. Electronic Digital Computers. Nature 162, 487 (1948)', url: 'https://doi.org/10.1038/162487a0' },
  ],
  ru: [
    { title: 'Christopher P. Burton, David Sharp. Справочник программиста Manchester Baby (SSEM), англ.', url: 'https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/prog98/ssemref.html' },
    { title: 'Geoff Tootill. The Original Original Program. Resurrection 20 (1998), англ.', url: 'https://www.computerconservationsociety.org/resurrection/res20.htm' },
    { title: 'Манчестерская малая экспериментальная машина — Википедия', url: 'https://ru.wikipedia.org/wiki/Manchester_Small-Scale_Experimental_Machine' },
  ],
};

const lesson: Lesson = {
  id: 'machine-demo.tour',
  block: 'machine-demo',
  title: bi('Витрина учебной машины: игрушечный компьютер и Manchester Baby', 'Teaching machine showcase: the toy computer and the Manchester Baby'),
  summary: bi('Скрытый урок ядра: машина с хранимой программой, проигранная по фазам такта, программа, которая меняет сама себя, задача с проверкой и программа Килберна 1948 года.', 'A hidden lesson of the core: a stored-program machine played by the phases of a cycle, a program that changes itself, a task with a check and Kilburn’s program of 1948.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'В памяти игрушечного компьютера 32 ячейки по 8 бит, и в них лежат вперемешку команды и числа: машина различает их только по тому, куда указывает счётчик команд. Процессор каждый раз повторяет один и тот же такт. Сначала он выбирает команду из ячейки, на которую указывает счётчик, затем расшифровывает её код и, наконец, исполняет её. Ниже программа складывает числа от 1 до 10, и каждый такт можно пройти по фазам.',
        'The memory of the toy computer has 32 cells of 8 bits, and they hold instructions and numbers side by side: the machine tells them apart only by where the program counter points. The processor repeats the same cycle every time. First it fetches the instruction from the cell the counter points to, then it decodes its code, and finally it executes it. Below, a program adds the numbers from 1 to 10, and every cycle can be played phase by phase.',
      ),
    },
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как пользоваться машиной', 'How to use the machine'),
      body: bi(
        'Кнопка «Фаза такта» показывает выборку, расшифровку и исполнение по отдельности, а «Команда целиком» выполняет всю команду за одно нажатие. Кнопка «Назад» отменяет последний шаг, поэтому любую команду можно пересмотреть. Число в ячейке можно изменить, щёлкнув по нему и введя десятичное число, двоичное с приставкой 0b или текст команды, например ADD 14. Текст программы правится в поле под машиной, а кнопка «Собрать» загружает его в память.',
        'The One phase button shows fetch, decode and execute separately, and Whole instruction executes the entire instruction in one press. The Back button undoes the last step, so any instruction can be viewed again. A number in a cell can be changed by clicking it and typing a decimal number, a binary one with the prefix 0b, or the text of an instruction such as ADD 14. The program text is edited in the box under the machine, and the Assemble button loads it into memory.',
      ),
    },
    {
      id: 'sum',
      kind: 'widget',
      widget: 'machine',
      props: { id: 'sum', profile: 'toycpu', title: bi('Сумма чисел от 1 до 10', 'The sum of the numbers from 1 to 10'), program: TOY_SUM_1_TO_10 } satisfies MachineWidgetProps,
    },
    {
      id: 'selfmod-text',
      kind: 'text',
      body: bi(
        'Раз команды лежат в той же памяти, что и данные, программа может записать новое число в ячейку со своей командой. В следующей программе команда ADD в ячейке op при первом проходе прибавляет пять, после чего программа записывает на её место код команды SUB. При втором проходе та же ячейка уже вычитает, и машина печатает сначала 10, а потом 0.',
        'Since instructions lie in the same memory as data, a program can write a new number into the cell with its own instruction. In the next program the ADD instruction in cell op adds five on the first pass, after which the program writes the code of a SUB instruction in its place. On the second pass the same cell subtracts, and the machine prints 10 first and then 0.',
      ),
    },
    {
      id: 'selfmod',
      kind: 'widget',
      widget: 'machine',
      props: { id: 'selfmod', profile: 'toycpu', title: bi('Программа, которая меняет свою команду', 'A program that changes its own instruction'), program: TOY_SELF_MODIFY } satisfies MachineWidgetProps,
    },
    {
      id: 'task',
      kind: 'widget',
      step: 'practice',
      widget: 'machine',
      props: {
        id: 'max2',
        profile: 'toycpu',
        title: bi('Задача: большее из двух чисел', 'Task: the larger of two numbers'),
        prompt: bi('Напишите программу, которая читает командой IN два числа от 0 до 60 и печатает командой OUT большее из них. Проверка запускает программу на нескольких парах чисел, часть которых выбрана случайно.', 'Write a program that reads two numbers from 0 to 60 with IN and prints the larger one with OUT. The check runs the program on several pairs of numbers, some of them chosen at random.'),
        program: MAX_STARTER,
        input: [3, 9],
        edit: 'asm',
        task: MAX_TASK,
      } satisfies MachineWidgetProps,
    },
    {
      id: 'baby-text',
      kind: 'text',
      body: bi(
        '21 июня 1948 года в Манчестере заработала Small-Scale Experimental Machine, которую называют Baby: первая машина, исполнявшая программу из собственной электронной памяти. Её построили Фредерик Уильямс и Том Килберн вместе с Джеффом Тутиллом. Память Baby состояла из 32 строк по 32 бита, а команд у неё было семь. Первой программой стал поиск наибольшего собственного делителя числа, написанный Килберном; машина перебирала делители сверху вниз, а делила вычитанием. Подлинный листинг не сохранился, и ниже показана реконструкция, которую Килберн и Тутилл опубликовали в 1996 году. Для числа 2¹⁸ машине нужно выполнить больше двух миллионов команд, поэтому лучше нажать «До остановки»: ответ без единицы окажется в строке 20.',
        'On 21 June 1948 the Small-Scale Experimental Machine, known as the Baby, began to work in Manchester: the first machine to execute a program from its own electronic memory. Frederic Williams and Tom Kilburn built it together with Geoff Tootill. The Baby’s memory had 32 lines of 32 bits, and it had seven instructions. Its first program was Kilburn’s search for the highest proper factor of a number; the machine tried divisors from the top down and divided by subtraction. The original listing has not survived, and below is the reconstruction Kilburn and Tootill published in 1996. For the number 2¹⁸ the machine has to execute more than two million instructions, so it is better to press Run to halt: the answer minus one ends up in line 20.',
      ),
    },
    {
      id: 'baby',
      kind: 'widget',
      widget: 'machine',
      props: { id: 'baby', profile: 'ssem', title: bi('Программа Килберна на Manchester Baby', 'Kilburn’s program on the Manchester Baby'), program: kilburn1948(), edit: 'cells' } satisfies MachineWidgetProps,
    },
  ],
};

const block: Block = {
  id: 'machine-demo',
  order: 902,
  hidden: true,
  title: bi('Витрина учебной машины', 'Teaching machine showcase'),
  summary: bi('Скрытый блок ядра платформы: общая машина с хранимой программой, её профиль игрушечного компьютера и профиль Manchester Baby.', 'A hidden block of the platform core: the shared stored-program machine with its toy computer profile and its Manchester Baby profile.'),
  checklistStep: null,
  levels: {
    beginner: bi('Не видел, как устроен процессор', 'Has not seen how a processor works'),
    intermediate: bi('Знает, что такое регистр и память', 'Knows what a register and memory are'),
    experienced: bi('Писал на ассемблере', 'Has written assembly'),
  },
  hours: { beginner: 0.8, intermediate: 0.6, experienced: 0.4 },
  lessons: ['machine-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
