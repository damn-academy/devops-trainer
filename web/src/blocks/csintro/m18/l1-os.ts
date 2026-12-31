// Lesson 18.1 «Зачем нужна операционная система» (csintro.os): many
// programs on one processor and one disk need someone who shares them; the
// operating system and its kernel; layers of abstraction shown by the scene
// «Слои», where a request to read a file goes down to the disk and back;
// the first task on a real Linux machine in the browser asks the kernel for
// its version.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { KERNEL_LAB } from './labs';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m18.q1-where', bi('Программа на Python пытается открыть файл `report.txt`, которого нет, и завершается с сообщением `FileNotFoundError: [Errno 2] No such file or directory`. Где на самом деле обнаружилось, что файла нет?', 'A Python program tries to open the file `report.txt`, which does not exist, and ends with the message `FileNotFoundError: [Errno 2] No such file or directory`. Where was it actually found that the file is missing?'),
    options(
      [bi('В ядре: оно отказало с кодом 2, а Python превратил этот код в исключение', 'In the kernel: it refused with code 2, and Python turned this code into an exception'), bi('Где какие файлы лежат, знает ядро, и номер ошибки в сообщении — это его код, прошедший через все слои наверх.', 'The kernel knows where which files lie, and the error number in the message is its code, passed up through all the layers.')],
      [bi('В самом Python, который заранее знает список файлов', 'In Python itself, which knows the list of files in advance'), bi('Python не знает, что лежит на диске: он спрашивает ядро и передаёт его ответ.', 'Python does not know what lies on the disk: it asks the kernel and passes on its answer.')],
      [bi('На диске, который не нашёл нужный блок', 'On the disk, which did not find the block needed'), bi('Для отсутствующего файла ядро не обращается к диску за данными: оно отказывает, не найдя имени.', 'For a missing file the kernel does not ask the disk for data: it refuses when it does not find the name.')],
    ), { concepts: ['csintro.kernel', 'csintro.abstraction-layer'] }),
  mcq('csintro.m18.q1-same', bi('Одна и та же программа на Python печатает строку и в терминале, и в файл, если перенаправить вывод знаком `>`. Почему её не пришлось переписывать?', 'The same Python program prints a line both to the terminal and to a file if its output is redirected with `>`. Why did it not have to be rewritten?'),
    options(
      [bi('Программа просит ядро записать байты в поток 1, а куда он ведёт, решает ядро', 'The program asks the kernel to write bytes to stream 1, and the kernel decides where it leads'), bi('Это и есть уровень абстракции: программа говорит «запиши», не зная, терминал внизу или диск.', 'This is the abstraction layer: the program says “write” without knowing whether a terminal or a disk is below.')],
      [bi('Python сам проверяет, куда идёт вывод, и выбирает нужное устройство', 'Python itself checks where the output goes and chooses the right device'), bi('Python не управляет устройствами; это делает ядро.', 'Python does not manage devices; the kernel does.')],
      [bi('Терминал и файл устроены одинаково', 'A terminal and a file are built the same way'), bi('Они устроены совсем по-разному, и одинаковыми их делает для программы только ядро.', 'They are built quite differently, and only the kernel makes them look the same to the program.')],
    ), { concepts: ['csintro.abstraction-layer', 'csintro.operating-system'] }),
  mcq('csintro.m18.q1-direct', bi('Почему программа не может прочитать блок диска сама, минуя ядро?', 'Why can a program not read a disk block by itself, bypassing the kernel?'),
    options(
      [bi('Процессор пускает к устройствам только ядро, работающее с особыми правами, и так ядро защищает чужие данные', 'The processor lets only the kernel, running with special rights, reach the devices, and so the kernel protects other people’s data'), bi('Иначе любая программа могла бы читать чужие файлы и мешать другим программам пользоваться диском.', 'Otherwise any program could read other people’s files and get in the way of other programs using the disk.')],
      [bi('Python не умеет работать с битами', 'Python cannot work with bits'), bi('С битами Python работает, как вы видели в модуле 2; дело не в языке.', 'Python works with bits, as you saw in module 2; the language is not the issue.')],
      [bi('Диск слишком медленный для программ', 'The disk is too slow for programs'), bi('Скорость диска одинакова для ядра и программы; запрет связан с правами.', 'The disk’s speed is the same for the kernel and a program; the ban is about rights.')],
    ), { concepts: ['csintro.kernel'] }),
];

export const L1: Lesson = {
  id: 'csintro.os',
  block: 'csintro',
  title: bi('Зачем нужна операционная система', 'Why an operating system is needed'),
  summary: bi(
    'На компьютере одновременно играет музыка, скачивается файл и открыт редактор, а процессор, память и диск у них общие. Урок объясняет, кто делит их между программами, что такое ядро и почему программа не обращается к устройствам сама. Вы проследите, как просьба прочитать файл спускается слой за слоем до диска, и зададите первый вопрос ядру настоящей машины с Linux.',
    'Music is playing, a file is downloading and an editor is open on a computer at the same time, while the processor, memory and disk are shared by them all. The lesson explains who divides these among the programs, what the kernel is and why a program does not reach devices by itself. You will follow a request to read a file layer by layer down to the disk and ask your first question of the kernel of a real Linux machine.'),
  introduces: ['csintro.operating-system', 'csintro.kernel', 'csintro.abstraction-layer'],
  uses: ['csintro.cpu', 'csintro.memory-hierarchy', 'csintro.machine-code', 'csintro.abstraction', 'csintro.utf8', 'csintro.byte', 'csintro.file-io', 'csintro.exception'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.manUname, R.manSyscalls, R.manProc], en: [R.manUname, R.manSyscalls, R.manProc] },
  sections: [
    text('hook',
      'Представьте компьютер, на котором одновременно играет музыка, скачивается большой файл и открыт редактор, где вы печатаете. Процессор у них один, оперативная память общая, диск тоже общий. Если бы каждая программа распоряжалась ими сама, загрузка могла бы записать файл поверх документа из редактора, а зависшая музыка могла бы навсегда занять процессор. Кто-то должен делить ресурсы и следить за порядком.',
      'Picture a computer on which music is playing, a large file is downloading and an editor you type in is open, all at the same time. They have one processor, shared main memory and a shared disk. If each program managed these by itself, the download could write a file over the editor’s document, and a hung music player could take the processor for ever. Someone has to divide the resources and keep order.',
      'hook'),
    text('os',
      'Этим занимается **операционная система**, ОС: программы, которые управляют компьютером и дают остальным программам удобный способ им пользоваться. Её главная часть — **ядро**. Ядро одно работает с особыми правами процессора: только оно обращается к дискам, сетевой карте и экрану, только оно решает, какой программе сейчас достаётся процессор и какая память ей принадлежит. Обычная программа работает без этих прав и за всем, что выходит за её собственную память, обращается к ядру.\n\nМежду программой и железом получается несколько слоёв: программа, системная библиотека, ядро и устройство. Каждый слой предлагает верхнему простые действия вроде «прочитай файл» и прячет, как они выполняются внизу. Такой слой называют **уровнем абстракции**: это та же абстракция, что в модуле 6, где функция прятала свои подробности за именем, только на уровне всей системы.',
      'This is done by the **operating system**, the OS: the programs that manage the computer and give the other programs a convenient way to use it. Its main part is the **kernel**. The kernel alone runs with special rights on the processor: only it reaches the disks, the network card and the screen, only it decides which program gets the processor now and which memory belongs to it. An ordinary program runs without these rights and turns to the kernel for everything beyond its own memory.\n\nBetween a program and the hardware there are several layers: the program, the system library, the kernel and the device. Each layer offers the one above simple actions such as “read a file” and hides how they are carried out below. Such a layer is called an **abstraction layer**: it is the same abstraction as in module 6, where a function hid its details behind a name, only at the level of the whole system.',
      'explain'),
    text('layers-intro',
      'Модель ниже уже начала показывать, как программа на Python читает файл. Нажимайте «Шаг вперёд» и смотрите, как просьба спускается от слоя к слою и как ответ поднимается обратно. Когда пройдёте путь до конца, удалите файл и посмотрите, где родится ошибка.',
      'The model below has already started showing how a Python program reads a file. Press Step forward and watch the request go down from layer to layer and the answer come back up. Once you have gone all the way, delete the file and see where the error is born.',
      'look'),
    { id: 'layers', kind: 'explainer', step: 'look', explainer: 'csintro.layers' },
    text('layers-meaning',
      'Программа видела только вызов `read()`, а всю работу с диском сделало ядро. Ошибка про отсутствующий файл тоже родилась в ядре и поднялась наверх кодом 2, который Python показал в сообщении `[Errno 2]`. Благодаря слоям одна и та же программа работает с любым диском и любым терминалом, а программы не мешают друг другу.',
      'The program saw only the call `read()`, and the kernel did all the work with the disk. The error about the missing file was born in the kernel too and rose up as code 2, which Python showed in the message `[Errno 2]`. Thanks to the layers the same program works with any disk and any terminal, and programs do not get in each other’s way.',
      'explain'),
    text('lab-intro',
      'Ниже настоящая машина с Linux, которая работает во вкладке браузера. Её ядро можно спросить о нём самом: команда `uname` печатает сведения о системе, которые сообщает ядро. Узнайте версию ядра и сохраните её в файл.',
      'Below is a real Linux machine running in the browser tab. Its kernel can be asked about itself: the command `uname` prints the system information the kernel reports. Find out the kernel version and save it to a file.',
      'practice'),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'linux.lab', props: KERNEL_LAB },
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
