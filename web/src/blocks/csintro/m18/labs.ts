// Real Linux machines of module 18 (widget linux.lab, profile lab-node: an
// Alpine Linux machine in the browser's emulator with procps, strace and
// xxd). Every task is judged by a probe, a root command run on the machine
// whose exit code and output go into reach[<probe>] of its facts, so the
// check sees the real state of the machine and not the words typed. The
// probes and the checks are tried on synthetic facts in
// tests/csintro-m18-labs.test.ts; the commands they rely on (uname, ps,
// kill, strace, xxd, wc, find) were run on the same tools in the pod.

import { bi } from '../../../core/i18n';
import type { LabGoal, LabMachine, LabProbe, RealLabProps } from '../../linux/reallab/spec';

export const BOX = 'box';

/** A background program the learner has to find and stop: a shell script that sleeps in a loop. */
const daemon = (name: string) =>
  `printf '#!/bin/sh\\n# ${name}: a lab program that runs until it is stopped\\nwhile true; do sleep 5; done\\n' > /usr/local/bin/${name} && chmod 755 /usr/local/bin/${name} && (setsid /usr/local/bin/${name} >/dev/null 2>&1 &)`;

/** «Привет» in UTF-8, written byte by byte, so the setup does not depend on the terminal's encoding. */
const HELLO = "printf '\\320\\237\\321\\200\\320\\270\\320\\262\\320\\265\\321\\202' > /root/hello.txt";
const REPORT = 'mkdir -p /srv/archive/2026/11 /srv/archive/2026/12 /srv/archive/2025/12 && echo "november" > /srv/archive/2026/11/notes.txt && echo "december report" > /srv/archive/2026/12/report.txt && echo "last year" > /srv/archive/2025/12/notes.txt';

const machine = (setup: string[] = []): LabMachine[] => [{ name: BOX, role: bi('учебная машина с Linux', 'a training machine with Linux'), profile: 'lab-node', setup }];

const probe = (id: string, cmd: string): LabProbe => ({ id, on: BOX, cmd });
const ok = (id: string) => `reach['${id}'].exit=0`;

// ── 18.1: the kernel ──

export const KERNEL_PROBE = probe('kernel', 'test -s /root/kernel.txt && [ "$(tr -d "[:space:]" < /root/kernel.txt)" = "$(uname -r)" ]');

export const KERNEL_GOAL: LabGoal = {
  id: 'kernel',
  on: BOX,
  prompt: bi('Узнайте версию ядра, на котором работает эта машина, и запишите её в файл `~/kernel.txt`. Версию ядра печатает команда `uname -r`, а записать её вывод в файл можно знаком `>`.', 'Find out the version of the kernel this machine runs on and write it into the file `~/kernel.txt`. The command `uname -r` prints the kernel version, and the sign `>` writes its output into a file.'),
  chips: 'uname -r > ~/kernel.txt',
  check: { when: ok('kernel'), fail: [{ if: "reach['kernel-all'].exit=0", say: bi('В файле лишнее: `uname -a` печатает всё сразу, а нужна только версия, которую печатает `uname -r`.', 'The file has too much: `uname -a` prints everything at once, while only the version is needed, which `uname -r` prints.') }] },
  hints: {
    H1: bi('Версию ядра сообщает само ядро, а спросить его можно командой `uname`.', 'The kernel itself reports its version, and the command `uname` asks it.'),
    H2: bi('Флаг `-r` оставляет только номер версии, а `> ~/kernel.txt` записывает вывод в файл.', 'The flag `-r` leaves only the version number, and `> ~/kernel.txt` writes the output into a file.'),
  },
  concepts: ['csintro.kernel', 'csintro.operating-system'],
};

export const KERNEL_LAB: RealLabProps = {
  machines: machine(),
  probes: [KERNEL_PROBE, probe('kernel-all', 'grep -q Linux /root/kernel.txt')],
  tasks: [KERNEL_GOAL],
  intro: bi('Это настоящая машина с Linux, которая работает прямо во вкладке браузера. Вы работаете в её терминале как пользователь root.', 'This is a real Linux machine running right in the browser tab. You work in its terminal as the user root.'),
  autostart: true,
};

// ── 18.2: processes and system calls ──

export const SLEEP_PROBE = probe('sleep', 'p=$(tr -dc 0-9 < /root/pid.txt 2>/dev/null) && [ -n "$p" ] && [ "$(cat /proc/$p/comm 2>/dev/null)" = sleep ]');
export const SYNC_PROBE = probe('sync', '! pgrep -f "[/]usr/local/bin/weather-sync" >/dev/null');
export const STRACE_PROBE = probe('strace', "grep -qE '^(open|openat)\\(' /root/calls.txt && grep -q '^read(' /root/calls.txt && grep -q '^write(' /root/calls.txt");

export const SLEEP_GOAL: LabGoal = {
  id: 'sleep',
  on: BOX,
  prompt: bi('Запустите в фоне процесс `sleep 600`, который десять минут ничего не делает, и запишите его номер, PID, в файл `~/pid.txt`. Знак `&` в конце команды запускает её в фоне, а номер последнего запущенного в фоне процесса оболочка хранит в переменной `$!`.', 'Start the process `sleep 600`, which does nothing for ten minutes, in the background and write its number, the PID, into the file `~/pid.txt`. The sign `&` at the end of a command starts it in the background, and the shell keeps the number of the last background process in the variable `$!`.'),
  chips: 'sleep 600 & echo $! > ~/pid.txt',
  check: { when: ok('sleep'), fail: [{ if: "reach['sleep-any'].exit!=0", say: bi('Процесса `sleep` сейчас нет: возможно, он запущен без `&` и вы прервали его, или прошло десять минут. Запустите его снова.', 'There is no `sleep` process now: perhaps it was started without `&` and you interrupted it, or ten minutes have passed. Start it again.') }] },
  hints: {
    H1: bi('Сначала `sleep 600 &`, затем `echo $! > ~/pid.txt`.', 'First `sleep 600 &`, then `echo $! > ~/pid.txt`.'),
    H2: bi('Проверьте себя: `ps` покажет `sleep` в списке процессов, а `cat ~/pid.txt` — тот же номер в колонке PID.', 'Check yourself: `ps` shows `sleep` in the list of processes, and `cat ~/pid.txt` the same number in the PID column.'),
  },
  concepts: ['csintro.process'],
};

export const SYNC_GOAL: LabGoal = {
  id: 'sync',
  on: BOX,
  prompt: bi('На машине работает программа синхронизации погоды `weather-sync`, которая больше не нужна. Найдите её процесс в выводе `ps` и завершите его командой `kill` с номером процесса.', 'A weather synchronisation program `weather-sync` that is no longer needed runs on the machine. Find its process in the output of `ps` and end it with the command `kill` and the process number.'),
  chips: 'ps; kill PID',
  check: { when: ok('sync') },
  hints: {
    H1: bi('В выводе `ps` найдите строку, где в колонке COMMAND стоит `/usr/local/bin/weather-sync`, и возьмите число из колонки PID.', 'In the output of `ps` find the line whose COMMAND column says `/usr/local/bin/weather-sync` and take the number from the PID column.'),
    H2: bi('Команда `kill 123` просит процесс 123 завершиться; номер у вас будет свой.', 'The command `kill 123` asks process 123 to end; your number will be different.'),
  },
  concepts: ['csintro.process', 'csintro.scheduling'],
};

export const STRACE_GOAL: LabGoal = {
  id: 'strace',
  on: BOX,
  prompt: bi('Посмотрите, о чём программа просит ядро. Выполните `strace -o ~/calls.txt cat /etc/hostname`: программа `strace` запустит `cat` и запишет в файл `~/calls.txt` каждый её системный вызов. Потом откройте файл и найдите вызов открытия файла (`open` или `openat`), а также вызовы `read` и `write`.', 'See what a program asks the kernel for. Run `strace -o ~/calls.txt cat /etc/hostname`: the program `strace` starts `cat` and writes each of its system calls into the file `~/calls.txt`. Then open the file and find the call that opens the file (`open` or `openat`) and the calls `read` and `write`.'),
  chips: 'strace -o ~/calls.txt cat /etc/hostname',
  check: { when: ok('strace') },
  hints: {
    H1: bi('Флаг `-o` говорит `strace`, в какой файл писать; без него список уйдёт на экран вперемешку с выводом `cat`.', 'The flag `-o` tells `strace` which file to write to; without it the list goes to the screen mixed with the output of `cat`.'),
    H2: bi('Файл можно прочитать командой `cat ~/calls.txt` или `less ~/calls.txt`.', 'You can read the file with `cat ~/calls.txt` or `less ~/calls.txt`.'),
  },
  concepts: ['csintro.system-call'],
};

export const PROC_LAB: RealLabProps = {
  machines: machine([daemon('weather-sync')]),
  probes: [SLEEP_PROBE, SYNC_PROBE, STRACE_PROBE, probe('sleep-any', 'pgrep -f "^sleep 600" >/dev/null')],
  tasks: [SLEEP_GOAL, SYNC_GOAL, STRACE_GOAL],
  intro: bi('Машина та же, что в прошлом уроке, и на ней уже работает несколько процессов. Список процессов показывает команда `ps`, а `ps -o pid,stat,comm` выводит номер, состояние и имя каждого процесса.', 'The machine is the same as in the previous lesson, and several processes already run on it. The command `ps` shows the list of processes, and `ps -o pid,stat,comm` prints the number, state and name of each process.'),
  autostart: true,
};

// ── 18.3: files are bytes, directories a tree ──

export const FIRST_PROBE = probe('first', "grep -qiE 'd0 ?9f' /root/first.txt");
export const SIZE_PROBE = probe('size', "grep -qw 12 /root/size.txt");
export const PATH_PROBE = probe('path', "grep -qx '/srv/archive/2026/12/report.txt' /root/path.txt");

export const FIRST_GOAL: LabGoal = {
  id: 'first',
  on: BOX,
  prompt: bi('В файле `~/hello.txt` записано слово «Привет». Посмотрите его байты командой `xxd ~/hello.txt` и запишите в файл `~/first.txt` два байта, которыми закодирована буква «П», в том виде, в каком их показывает `xxd`.', 'The file `~/hello.txt` holds the word «Привет». Look at its bytes with `xxd ~/hello.txt` and write into the file `~/first.txt` the two bytes that encode the letter «П», in the form `xxd` shows them.'),
  chips: 'xxd ~/hello.txt',
  check: { when: ok('first'), fail: [{ if: "reach['first-offset'].exit=0", say: bi('Начало строки `00000000:` — это не байты файла, а номер первого байта строки. Байты идут после двоеточия.', 'The start of the line `00000000:` is not bytes of the file but the number of the line’s first byte. The bytes come after the colon.') }] },
  hints: {
    H1: bi('`xxd` показывает байты шестнадцатеричными числами по два знака, группами по два байта. Кириллическая буква в UTF-8 занимает два байта, как вы видели в модуле 3.', '`xxd` shows bytes as two-digit hexadecimal numbers, in groups of two bytes. A Cyrillic letter takes two bytes in UTF-8, as you saw in module 3.'),
    H2: bi('Первые четыре шестнадцатеричные цифры после двоеточия — это первые два байта, то есть буква «П». Запишите их, например, так: `echo d09f > ~/first.txt`.', 'The first four hexadecimal digits after the colon are the first two bytes, that is, the letter «П». Write them, for example, like this: `echo d09f > ~/first.txt`.'),
  },
  concepts: ['csintro.file-system'],
};

export const SIZE_GOAL: LabGoal = {
  id: 'size',
  on: BOX,
  prompt: bi('Сколько байт занимает файл `~/hello.txt`, хотя в нём шесть букв? Узнайте командой `wc -c ~/hello.txt` и запишите число в файл `~/size.txt`.', 'How many bytes does the file `~/hello.txt` take, although it holds six letters? Find out with `wc -c ~/hello.txt` and write the number into the file `~/size.txt`.'),
  chips: 'wc -c ~/hello.txt',
  check: { when: ok('size') },
  concepts: ['csintro.file-system'],
};

export const PATH_GOAL: LabGoal = {
  id: 'path',
  on: BOX,
  prompt: bi('Где-то в каталоге `/srv` лежит файл `report.txt`. Найдите его полный путь командой `find /srv -name report.txt` и запишите этот путь в файл `~/path.txt`.', 'Somewhere under the directory `/srv` lies the file `report.txt`. Find its full path with the command `find /srv -name report.txt` and write that path into the file `~/path.txt`.'),
  chips: 'find /srv -name report.txt > ~/path.txt',
  check: { when: ok('path') },
  concepts: ['csintro.file-system'],
};

export const FILES_LAB: RealLabProps = {
  machines: machine([HELLO, REPORT]),
  probes: [FIRST_PROBE, SIZE_PROBE, PATH_PROBE, probe('first-offset', 'grep -q 00000000 /root/first.txt')],
  tasks: [FIRST_GOAL, SIZE_GOAL, PATH_GOAL],
  intro: bi('На машине подготовлены файл `~/hello.txt` и архив отчётов в каталоге `/srv/archive`. Содержимое каталога показывает `ls`, а `ls -R /srv` показывает и все вложенные каталоги.', 'The machine has the file `~/hello.txt` and an archive of reports in the directory `/srv/archive`. `ls` shows the contents of a directory, and `ls -R /srv` shows all the nested directories as well.'),
  autostart: true,
};
