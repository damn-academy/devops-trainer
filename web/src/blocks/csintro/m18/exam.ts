// The exam of module 18 (csintro.exam.m18): tasks on a real Linux machine
// in the tab and a Python function, in the widget csintro.exam-sys of
// module 17. Find and end a process described by what it does (critical,
// 30; pool of two: the process that writes the shipper's log, the process
// that updates the backup state; the other process must keep running), the
// size of a file in bytes (20; pool: a Cyrillic word, a word with an accent),
// the system calls of `ls` (20), how long the editor waits on the carousel
// (20, Python) and pausing a process with a signal the course did not show
// (beyond, 10). The machine plants every variant at once, because the page
// draws the variant from its seed and does not tell the machine.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import type { LabGoal, LabProbe, RealLabProps } from '../../linux/reallab/spec';
import { examTask } from '../shared';
import { codeEditor, sysTab } from '../m17/exam-widget';
import { EDITOR_WAIT } from './tasks';

export const EXAM_BOX = 'exam18';

const script = (path: string, body: string) =>
  `mkdir -p ${path.slice(0, path.lastIndexOf('/'))} && printf '#!/bin/sh\\n${body}\\n' > ${path} && chmod 755 ${path} && (setsid ${path} >/dev/null 2>&1 &)`;

const SETUP = [
  script('/usr/local/bin/log-shipper', 'while true; do date >> /var/log/shipper.log; sleep 5; done'),
  'mkdir -p /var/backup',
  script('/opt/backup/copy.sh', 'while true; do date > /var/backup/state; sleep 5; done'),
  script('/usr/local/bin/pager-demo', 'while true; do sleep 5; done'),
  // «Мир» and «Café» in UTF-8, byte by byte.
  "printf '\\320\\234\\320\\270\\321\\200' > /root/word.txt",
  "printf 'Caf\\303\\251' > /root/menu.txt",
];

const probe = (id: string, cmd: string): LabProbe => ({ id, on: EXAM_BOX, cmd });
const SHIPPER = 'pgrep -f "[/]usr/local/bin/log-shipper" >/dev/null';
const BACKUP = 'pgrep -f "[/]opt/backup/copy.sh" >/dev/null';

const PROBES: LabProbe[] = [
  probe('kill-shipper', `! ${SHIPPER} && ${BACKUP}`),
  probe('kill-backup', `! ${BACKUP} && ${SHIPPER}`),
  probe('size-word', 'grep -qw 6 /root/word-size.txt'),
  probe('size-menu', 'grep -qw 5 /root/menu-size.txt'),
  probe('ls-calls', "grep -qE '^getdents(64)?\\(' /root/ls-calls.txt && grep -qE '^writev?\\(' /root/ls-calls.txt"),
  probe('pause', 'p=$(pgrep -f "[/]usr/local/bin/pager-demo" | head -1) && [ -n "$p" ] && grep -q "^State:[[:space:]]*T" /proc/$p/status'),
];

const ok = (id: string) => `reach['${id}'].exit=0`;

const GOALS: LabGoal[] = [
  {
    id: 'kill-shipper', on: EXAM_BOX, critical: true,
    prompt: bi('На машине работает процесс, который каждые пять секунд дописывает строку в файл `/var/log/shipper.log`, и он больше не нужен. Найдите его и завершите. Остальные процессы должны продолжать работать.', 'A process runs on the machine that appends a line to the file `/var/log/shipper.log` every five seconds, and it is no longer needed. Find it and end it. The other processes must keep running.'),
    check: { when: ok('kill-shipper') },
    concepts: ['csintro.process'],
  },
  {
    id: 'kill-backup', on: EXAM_BOX, critical: true,
    prompt: bi('На машине работает процесс, который каждые пять секунд перезаписывает файл `/var/backup/state`, и он больше не нужен. Найдите его и завершите. Остальные процессы должны продолжать работать.', 'A process runs on the machine that rewrites the file `/var/backup/state` every five seconds, and it is no longer needed. Find it and end it. The other processes must keep running.'),
    check: { when: ok('kill-backup') },
    concepts: ['csintro.process'],
  },
  {
    id: 'size-word', on: EXAM_BOX,
    prompt: bi('В файле `~/word.txt` записано слово из трёх кириллических букв. Сколько байт занимает файл? Запишите число в файл `~/word-size.txt`.', 'The file `~/word.txt` holds a word of three Cyrillic letters. How many bytes does the file take? Write the number into the file `~/word-size.txt`.'),
    check: { when: ok('size-word') },
    concepts: ['csintro.file-system'],
  },
  {
    id: 'size-menu', on: EXAM_BOX,
    prompt: bi('В файле `~/menu.txt` записано слово «Café» из четырёх букв, одна из которых с ударением. Сколько байт занимает файл? Запишите число в файл `~/menu-size.txt`.', 'The file `~/menu.txt` holds the word «Café» of four letters, one of which has an accent. How many bytes does the file take? Write the number into the file `~/menu-size.txt`.'),
    check: { when: ok('size-menu') },
    concepts: ['csintro.file-system'],
  },
  {
    id: 'ls-calls', on: EXAM_BOX,
    prompt: bi('Запишите в файл `~/ls-calls.txt` все системные вызовы, которые делает команда `ls /`. В файле должны оказаться вызов, которым `ls` читает содержимое каталога, и вызов, которым она печатает результат.', 'Write into the file `~/ls-calls.txt` all the system calls the command `ls /` makes. The file must contain the call with which `ls` reads the contents of the directory and the call with which it prints the result.'),
    check: { when: ok('ls-calls') },
    concepts: ['csintro.system-call'],
  },
  {
    id: 'pause', on: EXAM_BOX,
    prompt: bi('Этого не было в курсе. По справке `man 7 signal` и `man 1 kill` приостановите процесс `/usr/local/bin/pager-demo`, не завершая его: после этого `ps -o pid,stat,comm` должна показывать у него состояние `T`.', 'This was not in the course. Using the help `man 7 signal` and `man 1 kill`, pause the process `/usr/local/bin/pager-demo` without ending it: after that `ps -o pid,stat,comm` must show it in state `T`.'),
    check: { when: ok('pause') },
    concepts: ['csintro.process'],
  },
];

export const EXAM_LAB: RealLabProps = {
  machines: [{ name: EXAM_BOX, role: bi('экзаменационная машина с Linux', 'the exam machine with Linux'), profile: 'lab-node', setup: SETUP }],
  probes: PROBES,
  tasks: GOALS,
  intro: bi('Это настоящая машина с Linux. На ней работают несколько процессов и лежат файлы для заданий; вы работаете как root.', 'This is a real Linux machine. Several processes run on it and the files for the tasks lie on it; you work as root.'),
  mode: 'exam',
  examId: 'csintro.exam.m18',
  autostart: true,
};

const goal = (id: string) => GOALS.find((g) => g.id === id)!;
const real = (id: string, weight: number, extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt: goal(id).prompt, concepts: goal(id).concepts ?? [], goals: [{ id, label: goal(id).prompt, on: EXAM_BOX, check: goal(id).check }] }, ...extra }) as ExamTask;

export const EXAM_M18: Exam = {
  id: 'csintro.exam.m18',
  block: 'csintro',
  title: bi('Экзамен модуля 18', 'Module 18 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы найти и завершить нужный процесс, узнать размер файла в байтах, подсмотреть системные вызовы программы и рассчитать отклик программы на карусели процессора. Задания на Linux выполняются на настоящей машине во вкладке и проверяются по её состоянию. Одно задание выходит за пределы курса: его вы решаете по справке. Задание с процессом обязательно: без него экзамен не засчитывается. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can find and end the right process, find out the size of a file in bytes, spy on a program’s system calls and work out a program’s response on the processor carousel. The Linux tasks are done on a real machine in the tab and checked by its state. One task goes beyond the course: you solve it from the help. The process task is required: without it the exam does not count. To pass you need 70 points out of 100.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'man7.org'],
  inTab: sysTab({
    [EXAM_BOX]: { widget: 'linux.lab', props: EXAM_LAB, title: bi('Машина с Linux', 'The Linux machine'), tasks: GOALS.map((g) => g.id) },
    [EDITOR_WAIT.id]: codeEditor(EDITOR_WAIT),
  }),
  tasks: [
    real('kill-shipper', 30, { critical: true, pool: 'kill' }),
    real('kill-backup', 30, { critical: true, pool: 'kill' }),
    real('size-word', 20, { pool: 'size' }),
    real('size-menu', 20, { pool: 'size' }),
    real('ls-calls', 20),
    examTask(EDITOR_WAIT, { weight: 20, prompt: EDITOR_WAIT.prompt, concepts: ['csintro.scheduling'] }),
    real('pause', 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'csintro.m18.x-proc',
      prompt: bi('Новичок спрашивает: «Если процессор один, как у меня одновременно играет музыка и работает редактор? И почему редактор иногда отвечает с задержкой?» Объясните.', 'A newcomer asks: “If there is one processor, how can music play and an editor work at the same time on my computer? And why does the editor sometimes answer with a delay?” Explain.'),
      keyPoints: [
        bi('Ядро быстро переключает процессор между процессами, давая каждому короткий квант времени, поэтому кажется, что они работают одновременно.', 'The kernel switches the processor quickly between processes, giving each a short quantum of time, so they seem to run at the same time.'),
        bi('Процесс, который ждёт клавишу, диск или сеть, спит и процессор не занимает.', 'A process waiting for a key, the disk or the network sleeps and does not take the processor.'),
        bi('Проснувшийся редактор ждёт, пока отработают программы перед ним в очереди, поэтому задержка растёт с длиной кванта и числом занятых программ.', 'An editor that has woken up waits until the programs ahead of it in the queue have run, so the delay grows with the length of the quantum and the number of busy programs.'),
      ],
    },
  ],
};
