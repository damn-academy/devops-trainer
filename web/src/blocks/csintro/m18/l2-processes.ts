// Lesson 18.2 «Процессы и карусель процессора» (csintro.processes): a
// process as a running program with its own memory and state, the
// scheduler's round robin shown by the scene «Карусель процессора»
// (quantum and number of jobs as knobs, the editor's response time as the
// counter, a program that waits for the disk steps aside), system calls as
// the door into the kernel, the carousel written in Python, and tasks on the
// real Linux machine: start and find a process, stop another one, watch the
// system calls of `cat` with strace.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { PROC_LAB } from './labs';
import { ROUND_ROBIN } from './tasks';

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m18.q2-quantum', bi('На машине работают четыре фоновые задачи, которым всегда нужен процессор, и редактор. Квант увеличили с 10 до 200 мс. Что почувствует человек, который печатает в редакторе?', 'Four background jobs that always want the processor and an editor run on a machine. The quantum was increased from 10 to 200 ms. What will a person who types in the editor notice?'),
    options(
      [bi('Буквы станут появляться с заметной задержкой', 'The letters will appear with a noticeable delay'), bi('После нажатия редактору приходится ждать, пока каждая задача впереди отработает свой квант: при 200 мс это почти секунда, при 10 мс — сорок миллисекунд.', 'After a press the editor has to wait until each job ahead has used its quantum: with 200 ms that is almost a second, with 10 ms forty milliseconds.')],
      [bi('Ничего: редактору нужна всего миллисекунда', 'Nothing: the editor needs only a millisecond'), bi('Миллисекунду ему ещё нужно дождаться, а ждёт он своей очереди.', 'It still has to wait for that millisecond, and it waits for its turn.')],
      [bi('Редактор станет отвечать быстрее, потому что переключений меньше', 'The editor will answer faster, because there are fewer switches'), bi('Переключений меньше, но каждое ожидание длиннее, и отклик ухудшается.', 'There are fewer switches, but each wait is longer, and the response gets worse.')],
    ), { concepts: ['csintro.scheduling'] }),
  mcq('csintro.m18.q2-state', bi('В выводе `ps -o pid,stat,comm` у процесса `sleep` в колонке STAT стоит `S`. Отнимает ли он время процессора у других программ?', 'In the output of `ps -o pid,stat,comm` the process `sleep` has `S` in the STAT column. Does it take processor time from other programs?'),
    options(
      [bi('Нет: S значит, что процесс спит и ждёт события, а в очереди за процессором не стоит', 'No: S means the process is asleep, waiting for an event, and is not in the queue for the processor'), bi('Как загрузка, которая ждёт диск в модели: пока ждёт, она не на карусели.', 'Like the download waiting for the disk in the model: while it waits, it is off the carousel.')],
      [bi('Да, каждый процесс получает свой квант по кругу', 'Yes, every process gets its quantum in turn'), bi('Квант получают только готовые к работе процессы; спящий ждёт, пока ядро его разбудит.', 'Only processes ready to run get a quantum; a sleeping one waits until the kernel wakes it.')],
      [bi('Да, если он запущен в фоне знаком `&`', 'Yes, if it was started in the background with `&`'), bi('Фон и передний план — это про терминал, а не про процессор: спящий процесс в любом случае не работает.', 'Background and foreground are about the terminal, not the processor: a sleeping process does not run either way.')],
    ), { concepts: ['csintro.process', 'csintro.scheduling'] }),
  mcq('csintro.m18.q2-syscall', bi('В файле, который записал `strace`, есть строка `write(1, "box\\n", 4) = 4`. Что она значит?', 'The file `strace` wrote has the line `write(1, "box\\n", 4) = 4`. What does it mean?'),
    options(
      [bi('Программа попросила ядро записать 4 байта в поток 1, стандартный вывод, и ядро ответило, что записало 4', 'The program asked the kernel to write 4 bytes to stream 1, the standard output, and the kernel answered that it wrote 4'), bi('Это системный вызов `write`: аргументы — номер потока, данные и их длина, а после знака `=` стоит ответ ядра.', 'This is the system call `write`: the arguments are the stream number, the data and its length, and after the sign `=` comes the kernel’s answer.')],
      [bi('Программа сама записала 4 байта на экран', 'The program itself wrote 4 bytes to the screen'), bi('Сама программа к экрану не обращается: она просит ядро.', 'The program does not reach the screen itself: it asks the kernel.')],
      [bi('Ядро записало файл box размером 4 байта', 'The kernel wrote a file named box of 4 bytes'), bi('`box\\n` — это данные, которые выводит `cat`, имя машины и перевод строки, а не имя файла.', '`box\\n` is the data `cat` prints, the machine’s name and a line break, not a file name.')],
    ), { concepts: ['csintro.system-call'] }),
];

export const L2: Lesson = {
  id: 'csintro.processes',
  block: 'csintro',
  title: bi('Процессы и карусель процессора', 'Processes and the processor carousel'),
  summary: bi(
    'Процессор один, а программ много, и всё же музыка не прерывается, пока вы печатаете. Урок показывает, как ядро делит процессор между процессами по кругу и почему длина кванта решает, насколько отзывчив редактор. Вы запишете карусель на Python, запустите и завершите процессы на настоящей машине с Linux и подсмотрите системные вызовы программы.',
    'There is one processor and many programs, and yet the music does not stop while you type. The lesson shows how the kernel shares the processor among processes in turn and why the length of the quantum decides how responsive the editor is. You will write the carousel in Python, start and end processes on a real Linux machine and spy on a program’s system calls.'),
  introduces: ['csintro.process', 'csintro.scheduling', 'csintro.system-call'],
  uses: ['csintro.operating-system', 'csintro.kernel', 'csintro.cpu', 'csintro.queue', 'csintro.register', 'csintro.abstraction-layer', 'csintro.dictionary', 'csintro.tuple'],
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.manPs, R.manKill, R.manSched, R.manSyscalls, R.manStrace], en: [R.manPs, R.manKill, R.manSched, R.manSyscalls, R.manStrace] },
  sections: [
    text('hook',
      'Вы печатаете в редакторе, пока играет музыка и скачивается файл, и всё это идёт одновременно, хотя процессор умеет выполнять в каждый момент команды только одной программы. Секрет в том, что ядро очень быстро переключает процессор между программами.',
      'You type in an editor while music plays and a file downloads, and all this goes on at once, although at each moment the processor can execute the instructions of only one program. The secret is that the kernel switches the processor between programs very quickly.',
      'hook'),
    text('process',
      'Запущенную программу ядро называет **процессом**. У процесса есть номер, PID, своя память, в которой лежат его код и данные, и сохранённое состояние процессора: значения регистров на момент, когда процесс последний раз работал. Одна и та же программа может быть запущена несколько раз, и тогда это несколько процессов.\n\nКакой процесс получит процессор следующим, решает часть ядра, которую называют планировщиком, а само это решение — **планированием**. Простейший способ — карусель: готовые к работе процессы стоят в очереди, каждый получает процессор на короткий квант времени, а потом ядро сохраняет его регистры, ставит его в конец очереди и загружает регистры следующего. Процесс, который ждёт диск, сеть или клавишу, в очереди не стоит: он спит, пока ядро не разбудит его, когда событие случится.',
      'The kernel calls a running program a **process**. A process has a number, the PID, its own memory holding its code and data, and the saved state of the processor: the values of the registers at the moment the process last ran. The same program may be started several times, and then these are several processes.\n\nWhich process gets the processor next is decided by the part of the kernel called the scheduler, and the decision itself is called **scheduling**. The simplest way is a carousel: the processes ready to run stand in a queue, each gets the processor for a short quantum of time, and then the kernel saves its registers, puts it at the end of the queue and loads the registers of the next one. A process waiting for the disk, the network or a key is not in the queue: it sleeps until the kernel wakes it when the event happens.',
      'explain'),
    text('carousel-intro',
      'Карусель ниже уже крутится: сейчас процессор у первой программы. На пятой миллисекунде вы нажимаете клавишу в редакторе. Нажимайте «Шаг вперёд» и следите, когда редактор получит процессор. Потом увеличьте квант и число фоновых задач.',
      'The carousel below is already turning: the processor is with the first program now. At the fifth millisecond you press a key in the editor. Press Step forward and watch when the editor gets the processor. Then increase the quantum and the number of background jobs.',
      'look'),
    { id: 'carousel', kind: 'explainer', step: 'look', explainer: 'csintro.carousel' },
    text('carousel-meaning',
      'Чем длиннее квант и чем больше программ впереди, тем дольше редактор ждёт своей очереди, и человек замечает задержку. Короткий квант даёт быстрый отклик, но тогда больше времени уходит на сами переключения. Настоящие планировщики устроены сложнее нашей карусели, но выбирают они между теми же двумя целями: справедливо делить процессор и быстро отвечать человеку.',
      'The longer the quantum and the more programs ahead, the longer the editor waits for its turn, and a person notices the delay. A short quantum gives a quick response, but then more time goes into the switches themselves. Real schedulers are more complex than our carousel, but they choose between the same two goals: sharing the processor fairly and answering a person quickly.',
      'explain'),
    text('rr-intro',
      'Запишите карусель на Python. Модель показывала, кто когда работал, а функция ответит, кто в каком порядке закончит работу и в какой момент.',
      'Write the carousel in Python. The model showed who ran when, and the function will answer who finishes in which order and at which moment.',
      'practice'),
    code('rr', ROUND_ROBIN, { step: 'practice' }),
    text('syscall',
      'Процесс работает без особых прав, поэтому за всем, что выходит за его память, он обращается к ядру. Такое обращение называют **системным вызовом**: программа кладёт номер вызова и его аргументы в регистры и выполняет особую команду процессора, которая передаёт управление ядру. Ядро выполняет просьбу и возвращает ответ, а планировщик тем временем может отдать процессор другому процессу, если ответа придётся ждать. Вызов `read` читает байты, `write` пишет их, вызов открытия файла возвращает номер, по которому файл потом читают. В модели «Слои» из прошлого урока каждая стрелка от библиотеки к ядру была системным вызовом.',
      'A process runs without special rights, so it turns to the kernel for everything beyond its own memory. Such a request is called a **system call**: the program puts the call’s number and its arguments into registers and executes a special processor instruction that hands control to the kernel. The kernel carries out the request and returns the answer, and meanwhile the scheduler may give the processor to another process if the answer has to be waited for. The call `read` reads bytes, `write` writes them, and the call that opens a file returns a number by which the file is then read. In the model «Слои» of the previous lesson each arrow from the library to the kernel was a system call.',
      'explain'),
    text('lab-intro',
      'Теперь посмотрите на процессы настоящей машины. Запустите свой процесс, найдите и завершите чужой и подсмотрите, о чём программа `cat` просит ядро.',
      'Now look at the processes of a real machine. Start a process of your own, find and end someone else’s and spy on what the program `cat` asks the kernel for.',
      'practice'),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'linux.lab', props: PROC_LAB },
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
