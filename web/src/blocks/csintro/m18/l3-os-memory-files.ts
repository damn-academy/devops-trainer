// Lesson 18.3 «Память и файлы» (csintro.os-memory-files): a file as a named
// sequence of bytes and directories as a tree (the tree of module 7), the
// file system that keeps them on the disk, the bytes of a Cyrillic word seen
// with xxd (the UTF-8 of module 3), a file found by walking the tree with
// find, and virtual memory as a «more» part. The lesson closes the module
// with the transition to the operating systems course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { FILES_LAB } from './labs';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m18.q3-bytes', bi('В файле `~/hello.txt` шесть букв «Привет», а `wc -c` насчитала 12 байт. Сколько байт займёт тот же файл, если в нём будет слово `Hello`?', 'The file `~/hello.txt` holds the six letters «Привет», and `wc -c` counted 12 bytes. How many bytes will the same file take if it holds the word `Hello`?'),
    options(
      ['5', bi('Латинские буквы в UTF-8 занимают по одному байту, как в ASCII, а кириллические по два.', 'Latin letters take one byte each in UTF-8, as in ASCII, while Cyrillic ones take two.')],
      ['10', bi('По два байта занимают кириллические буквы, а латинские умещаются в один.', 'Cyrillic letters take two bytes, while Latin ones fit in one.')],
      ['12', bi('Размер файла зависит от байтов, а не от того, что файл назывался так же.', 'The size of a file depends on its bytes, not on the file having the same name.')],
    ), { concepts: ['csintro.file-system', 'csintro.utf8'] }),
  mcq('csintro.m18.q3-tree', bi('Команда `find /srv -name report.txt` нашла файл в `/srv/archive/2026/12`. Как она его искала?', 'The command `find /srv -name report.txt` found the file in `/srv/archive/2026/12`. How did it search for it?'),
    options(
      [bi('Обошла дерево каталогов, начиная с `/srv`, заходя в каждый вложенный каталог', 'It walked the tree of directories starting from `/srv`, going into each nested directory'), bi('Это обход дерева из модуля 7: каждый каталог — узел, а его содержимое — дети.', 'This is the tree walk of module 7: each directory is a node, and its contents are its children.')],
      [bi('Спросила у диска, в каком блоке лежит файл с таким именем', 'It asked the disk which block holds a file with this name'), bi('Диск ничего не знает об именах: имена и каталоги хранит файловая система, и `find` читает каталоги один за другим.', 'The disk knows nothing about names: the file system keeps the names and directories, and `find` reads the directories one after another.')],
      [bi('Прочитала содержимое всех файлов и нашла в одном из них слово report', 'It read the contents of all the files and found the word report in one of them'), bi('Флаг `-name` сравнивает имена файлов, а их содержимое `find` не читает.', 'The flag `-name` compares file names, and `find` does not read their contents.')],
    ), { concepts: ['csintro.file-system', 'csintro.tree'] }),
  mcq('csintro.m18.q3-addr', bi('Две программы, запущенные одновременно, хранят каждая свою переменную по одному и тому же адресу 0x4000. Почему они не портят друг другу данные?', 'Two programs running at the same time each keep a variable at the same address 0x4000. Why do they not spoil each other’s data?'),
    options(
      [bi('У каждого процесса свои адреса, и ядро с процессором отображают их на разные места оперативной памяти', 'Each process has addresses of its own, and the kernel and the processor map them onto different places in main memory'), bi('Это виртуальная память: адрес 0x4000 одного процесса и 0x4000 другого — разные ячейки.', 'This is virtual memory: address 0x4000 of one process and 0x4000 of another are different cells.')],
      [bi('Им везёт: просто запускать их нужно в разное время', 'They are lucky: they just have to be run at different times'), bi('Они работают одновременно, и защита не зависит от удачи.', 'They run at the same time, and the protection does not depend on luck.')],
      [bi('Вторая программа ждёт, пока первая закончит работу с адресом', 'The second program waits until the first is done with the address'), bi('Ждать не нужно: у каждого процесса своё адресное пространство.', 'No waiting is needed: each process has its own address space.')],
    ), { concepts: ['csintro.virtual-memory', 'csintro.process'] }),
];

export const L3: Lesson = {
  id: 'csintro.os-memory-files',
  block: 'csintro',
  title: bi('Память и файлы', 'Memory and files'),
  summary: bi(
    'Диск хранит блоки байтов, а вы видите файлы с именами в папках. Урок объясняет, как файловая система превращает одно в другое, почему файл — это просто последовательность байтов, а каталоги образуют дерево. На настоящей машине вы посмотрите байты кириллического слова, найдёте файл обходом дерева, а в дополнительной части узнаете, как ядро даёт каждому процессу собственную память.',
    'A disk keeps blocks of bytes, while you see files with names in folders. The lesson explains how the file system turns one into the other, why a file is just a sequence of bytes and why directories form a tree. On a real machine you will look at the bytes of a Cyrillic word and find a file by walking the tree, and in an extra part you will learn how the kernel gives each process its own memory.'),
  introduces: ['csintro.file-system', 'csintro.virtual-memory'],
  uses: ['csintro.kernel', 'csintro.process', 'csintro.system-call', 'csintro.utf8', 'csintro.hexadecimal', 'csintro.byte', 'csintro.tree', 'csintro.recursion', 'csintro.memory-address', 'csintro.abstraction-layer'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.manHier, R.manXxd, R.linuxKernelDoc, R.manProc], en: [R.manHier, R.manXxd, R.linuxKernelDoc, R.manProc] },
  sections: [
    text('hook',
      'Диск умеет только одно: хранить пронумерованные блоки байтов. А вы видите файлы с понятными именами, разложенные по папкам. Между блоками и папками стоит ещё одна часть ядра.',
      'A disk can do only one thing: keep numbered blocks of bytes. You, however, see files with clear names laid out in folders. Between the blocks and the folders stands one more part of the kernel.',
      'hook'),
    text('fs',
      '**Файловая система** — способ хранить на диске файлы и каталоги и часть ядра, которая этим способом пользуется. Для неё файл — именованная последовательность байтов: что эти байты значат, текст, картинку или программу, решает программа, которая их читает. Файловая система помнит, в каких блоках лежат байты каждого файла, сколько их и кому файл принадлежит, а программа видит только имя и просит ядро прочитать или записать байты.\n\nКаталоги вкладываются друг в друга и образуют дерево из модуля 7. Корень дерева в Linux называется `/`, а путь вроде `/srv/archive/2026/12/report.txt` перечисляет каталоги от корня до файла. Поэтому найти файл, не зная, где он лежит, можно обходом дерева, и команда `find` делает именно это, заходя в каждый вложенный каталог.',
      'A **file system** is a way of keeping files and directories on a disk, and the part of the kernel that uses this way. To it a file is a named sequence of bytes: what these bytes mean, whether text, a picture or a program, is decided by the program that reads them. The file system remembers which blocks hold the bytes of each file, how many there are and who owns the file, while a program sees only the name and asks the kernel to read or write bytes.\n\nDirectories nest inside one another and form the tree of module 7. In Linux the root of the tree is called `/`, and a path such as `/srv/archive/2026/12/report.txt` lists the directories from the root to the file. So a file whose place you do not know can be found by walking the tree, and the command `find` does this, going into each nested directory.',
      'explain'),
    text('lab-intro',
      'На машине лежит файл со словом «Привет». В модуле 3 вы узнали, что кириллическая буква в UTF-8 занимает два байта. Посмотрите на эти байты сами, сравните размер файла с числом букв и найдите отчёт в архиве.',
      'The machine has a file with the word «Привет». In module 3 you learnt that a Cyrillic letter takes two bytes in UTF-8. Look at these bytes yourself, compare the size of the file with the number of letters and find a report in the archive.',
      'practice'),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'linux.lab', props: FILES_LAB },
    text('lab-meaning',
      'Файл из шести букв занимает 12 байт, а `xxd` показала их такими же, какими вы кодировали буквы вручную в модуле 3: «П» — это байты d0 и 9f. Ни ядро, ни файловая система не знают, что это текст: для них это 12 байт, а буквами их делает программа, которая читает файл как UTF-8.',
      'A file of six letters takes 12 bytes, and `xxd` showed them as the same bytes you encoded by hand in module 3: «П» is the bytes d0 and 9f. Neither the kernel nor the file system knows that this is text: to them these are 12 bytes, and the program that reads the file as UTF-8 turns them into letters.',
      'explain'),
    ...more(
      text('vm',
        'Кроме диска, ядро делит и оперативную память. Каждый процесс видит собственный ряд адресов, как будто вся память принадлежит ему одному, и в двух процессах один и тот же адрес ведёт к разным ячейкам. Это называют **виртуальной памятью**: ядро ведёт для каждого процесса таблицу, которая сопоставляет его адреса с местами в оперативной памяти, а процессор переводит адреса по этой таблице при каждом обращении. Документация ядра Linux описывает, что так процессы защищены друг от друга, а память, которая давно не нужна, ядро может временно убрать на диск. Если процесс обратится к адресу, которого нет в его таблице, ядро завершит его с ошибкой сегментации.',
        'Besides the disk, the kernel also divides main memory. Each process sees its own row of addresses, as if all memory belonged to it alone, and in two processes the same address leads to different cells. This is called **virtual memory**: the kernel keeps for each process a table that maps its addresses to places in main memory, and the processor translates addresses through this table on every access. The Linux kernel documentation describes how this protects processes from each other, and how the kernel may temporarily move memory that has not been needed for a while to the disk. If a process accesses an address that is not in its table, the kernel ends it with a segmentation fault.',
        'explain', bi('Виртуальная память', 'Virtual memory'))),
    text('next',
      'В этом модуле вы увидели три главные работы операционной системы: делить процессор, делить память и хранить файлы. Курс операционных систем разбирает, как ядро делает это внутри, а блок Linux в курсе DevOps учит управлять процессами, файлами и службами на настоящих серверах. В следующем модуле компьютеры перестанут быть одинокими: мы соединим их сетью.',
      'In this module you saw the three main jobs of an operating system: dividing the processor, dividing memory and keeping files. The operating systems course studies how the kernel does this inside, and the Linux block of the DevOps course teaches you to manage processes, files and services on real servers. In the next module computers stop being alone: we connect them with a network.',
      'explain'),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
