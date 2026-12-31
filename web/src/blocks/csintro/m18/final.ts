// The final lesson of module 18 (csintro.m18.final): a quiz of five items on
// the whole module, among them a round robin in Python whose output the
// learner predicts, and the placement tasks of the module, whose key task is
// the carousel function in Python.

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { ROUND_ROBIN } from './tasks';

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m18.qf-rr', bi('Программа крутит карусель из урока 18.2 с квантом 20 мс и печатает, кто когда закончил работу. Что она напечатает?', 'The program turns the carousel of lesson 18.2 with a quantum of 20 ms and prints who finished when. What will it print?'),
    'from collections import deque\n\nqueue = deque([("music", 50), ("editor", 10), ("build", 30)])\nt = 0\nwhile queue:\n    name, left = queue.popleft()\n    run = min(20, left)\n    t = t + run\n    if left > run:\n        queue.append((name, left - run))\n    else:\n        print(name, t)\n',
    { options: options(
      ['editor 30\nbuild 80\nmusic 90', bi('Первый круг: музыка 20 мс, редактор заканчивает к 30-й, сборка 20 мс до 50-й. Второй круг: музыка до 70-й, сборка дорабатывает оставшиеся 10 мс и заканчивает к 80-й. Музыке остаётся 10 мс, и она заканчивает к 90-й.', 'The first round: music 20 ms, the editor finishes by 30, the build 20 ms up to 50. The second round: music up to 70, the build works its remaining 10 ms and finishes by 80. Music has 10 ms left and finishes by 90.')],
      ['editor 10\nbuild 40\nmusic 90', bi('Так было бы, если бы программы работали без карусели, каждая до конца, начиная с самой короткой.', 'That would happen if the programs ran without a carousel, each to the end, starting with the shortest.')],
      ['music 50\neditor 60\nbuild 90', bi('Так было бы без квантов: каждая программа работает до конца, в порядке очереди.', 'That would happen without quanta: each program runs to the end, in queue order.')],
    ), concepts: ['csintro.scheduling', 'csintro.process'] }),
  mcq('csintro.m18.qf-layer', bi('Программа печатает строку функцией `print`. Расположите по порядку, через что проходит эта просьба по пути к экрану.', 'A program prints a line with `print`. Put in order what this request passes through on its way to the screen.'),
    options(
      [bi('Python, системная библиотека, системный вызов `write`, ядро, драйвер терминала', 'Python, the system library, the system call `write`, the kernel, the terminal driver'), bi('Просьба спускается по слоям сверху вниз, а дверью в ядро служит системный вызов.', 'The request goes down the layers from top to bottom, and the system call is the door into the kernel.')],
      [bi('Python, драйвер терминала, ядро', 'Python, the terminal driver, the kernel'), bi('Драйвер живёт внутри ядра и стоит ниже него на пути к устройству, а Python до драйвера сам не дотягивается.', 'The driver lives inside the kernel and comes below it on the way to the device, and Python cannot reach the driver by itself.')],
      [bi('Python, экран', 'Python, the screen'), bi('Программа не обращается к устройствам сама: она просит ядро.', 'A program does not reach devices by itself: it asks the kernel.')],
    ), { concepts: ['csintro.abstraction-layer', 'csintro.system-call'] }),
  mcq('csintro.m18.qf-kill', bi('Сервер тормозит, и `ps` показывает процесс `/usr/local/bin/report` с номером 812, который не должен работать. Что сделать, чтобы его завершить?', 'A server is slow, and `ps` shows the process `/usr/local/bin/report` with number 812, which should not be running. What do you do to end it?'),
    options(
      [bi('Выполнить `kill 812`', 'Run `kill 812`'), bi('`kill` просит ядро передать процессу сигнал завершения по его номеру.', '`kill` asks the kernel to send the process the termination signal by its number.')],
      [bi('Удалить файл `/usr/local/bin/report`', 'Delete the file `/usr/local/bin/report`'), bi('Удаление файла не останавливает процесс: код программы уже загружен в его память.', 'Deleting the file does not stop the process: the program’s code is already loaded into its memory.')],
      [bi('Выполнить `kill report.txt`', 'Run `kill report.txt`'), bi('`kill` ждёт номер процесса, а не имя файла.', '`kill` expects a process number, not a file name.')],
    ), { concepts: ['csintro.process'] }),
  mcq('csintro.m18.qf-file', bi('В файле лежат байты `d0 9f`. Что это?', 'A file holds the bytes `d0 9f`. What are they?'),
    options(
      [bi('Это решает программа, которая их читает: как UTF-8 это буква «П», а как два числа — 208 и 159', 'The program that reads them decides: as UTF-8 this is the letter «П», and as two numbers it is 208 and 159'), bi('Для файловой системы файл — только байты; смысл им даёт тот, кто читает.', 'To the file system a file is only bytes; whoever reads them gives them meaning.')],
      [bi('Всегда буква «П», потому что файловая система хранит текст', 'Always the letter «П», because the file system keeps text'), bi('Файловая система не знает, текст в файле или нет.', 'The file system does not know whether a file holds text.')],
      [bi('Номер блока на диске', 'A block number on the disk'), bi('Номера блоков файловая система хранит отдельно от содержимого файла.', 'The file system keeps block numbers apart from the contents of a file.')],
    ), { concepts: ['csintro.file-system', 'csintro.utf8'] }),
  {
    id: 'csintro.m18.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте работу операционной системы с тем, кто или что её выполняет.', 'Match each job of the operating system with who or what carries it out.'),
    pairs: [
      { id: 'sched', left: bi('Решить, какой процесс сейчас работает', 'Decide which process runs now'), right: bi('Планировщик ядра', 'The kernel’s scheduler') },
      { id: 'fs', left: bi('Найти байты файла по имени', 'Find a file’s bytes by its name'), right: bi('Файловая система', 'The file system') },
      { id: 'call', left: bi('Передать просьбу программы ядру', 'Pass a program’s request to the kernel'), right: bi('Системный вызов', 'A system call') },
      { id: 'vm', left: bi('Дать каждому процессу свои адреса', 'Give each process its own addresses'), right: bi('Виртуальная память', 'Virtual memory') },
    ],
    concepts: ['csintro.scheduling', 'csintro.file-system', 'csintro.system-call', 'csintro.virtual-memory'],
  } as QuizItem,
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[0], id: 'csintro.m18.pl-rr-q' },
  { ...FINAL_QUIZ[1], id: 'csintro.m18.pl-layer-q' },
  { ...FINAL_QUIZ[3], id: 'csintro.m18.pl-file-q' },
];

export const M18_PLACEMENT: PlacementTask[] = [
  placeCode({ ...ROUND_ROBIN, id: 'csintro-m18-pl-rr' }, { id: 'csintro.m18.pl-rr', level: 'intermediate', key: true, concepts: ['csintro.scheduling', 'csintro.process'] }),
  { id: 'csintro.m18.pl-rr-quiz', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.scheduling'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m18.pl-layer', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.system-call'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m18.pl-file', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.file-system'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m18.final',
  block: 'csintro',
  title: bi('Итог модуля 18', 'Module 18 summary'),
  summary: bi('Квиз по всему модулю: предсказать, в каком порядке программы закончат работу на карусели, проследить путь `print` через слои, завершить лишний процесс, понять, что такое байты файла, и сопоставить работы операционной системы с теми, кто их выполняет.', 'A quiz on the whole module: predict in which order programs finish on the carousel, follow the path of `print` through the layers, end a stray process, understand what a file’s bytes are and match the jobs of the operating system with those who carry them out.'),
  introduces: [],
  uses: ['csintro.operating-system', 'csintro.kernel', 'csintro.abstraction-layer', 'csintro.process', 'csintro.scheduling', 'csintro.system-call', 'csintro.file-system', 'csintro.virtual-memory', 'csintro.utf8'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.manSched, R.manSyscalls], en: [R.manSched, R.manSyscalls] },
  sections: [
    text('recap',
      'Операционная система стоит между программами и железом. Ядро одно обращается к устройствам, делит процессор между процессами по кругу и даёт каждому процессу свою память, а программы просят его о работе системными вызовами. Файловая система превращает блоки диска в файлы с именами, разложенные деревом каталогов, и для неё файл — только последовательность байтов.',
      'The operating system stands between programs and hardware. The kernel alone reaches the devices, shares the processor among processes in turn and gives each process its own memory, and programs ask it for work with system calls. The file system turns disk blocks into named files laid out in a tree of directories, and to it a file is only a sequence of bytes.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
