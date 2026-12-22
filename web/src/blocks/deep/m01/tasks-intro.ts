// Tasks of lesson 0 «Что такое контейнер, если посмотреть на него с хоста»
// (text-1.ru.md, deep.intro · try). The same goals run as steps of the theory
// lesson (deep.step, one machine for the lesson) and as the trainer lesson
// the inline steps of deep.intro.

import { bi } from '../../../core/i18n';
import { anyOut, deepLab, hostMachine, ownPid1, procs, psProbe, type DeepGoal } from '../lab';

const sleeps = (f: Parameters<typeof procs>[0]) => procs(f).filter((p) => p.name === 'sleep' && /^sleep 1000\b/.test(p.cmd));

export const INTRO_TASKS: DeepGoal[] = [
  {
    id: 'spawn',
    prompt: bi(
      'Запустите в фоне процесс `sleep 1000` со своей нумерацией процессов: `unshare --pid --fork --mount-proc sleep 1000 &`. Здесь `--pid` просит у ядра новое пространство имён PID, `--fork` запускает `sleep` дочерним процессом, чтобы он стал в новой нумерации первым, а `--mount-proc` подключает свой `/proc`, чтобы `ps` внутри видел только новую нумерацию. Найдите этот процесс с хоста командой `pgrep -a sleep`. Номер, который оболочка печатает после `&`, например `[1] 1924`, принадлежит самой `unshare`, а не `sleep`, поэтому номер `sleep` берите из вывода `pgrep`.',
      'Start the process `sleep 1000` in the background with its own process numbering: `unshare --pid --fork --mount-proc sleep 1000 &`. Here `--pid` asks the kernel for a new PID namespace, `--fork` starts `sleep` as a child process so that it comes first in the new numbering, and `--mount-proc` mounts a `/proc` of its own so that `ps` inside sees only the new numbering. Find this process from the host with `pgrep -a sleep`. The number the shell prints after `&`, such as `[1] 1924`, belongs to `unshare` itself, not to `sleep`, so take the PID of `sleep` from the output of `pgrep`.',
    ),
    reads: ['ps'],
    check: {
      when: (f) => sleeps(f).some(ownPid1),
      fail: [
        {
          if: (f) => sleeps(f).length > 0 && !sleeps(f).some(ownPid1),
          say: bi(
            'Процесс `sleep 1000` работает, но у него один номер: он запущен в пространстве имён PID хоста. Запустите его через `unshare --pid --fork --mount-proc`.',
            'The process `sleep 1000` is running, but it has only one PID: it was started in the host’s PID namespace. Start it through `unshare --pid --fork --mount-proc`.',
          ),
        },
      ],
    },
    chips: 'unshare --pid --fork --mount-proc sleep 1000 &',
    docRef: { url: 'https://man7.org/linux/man-pages/man1/unshare.1.html', label: 'unshare(1)' },
    hints: { H1: bi('Знак `&` в конце строки запускает команду в фоне, и оболочка сразу возвращает приглашение.', 'The `&` at the end of the line runs the command in the background, and the shell gives the prompt back at once.') },
  },
  {
    id: 'nspid',
    prompt: bi(
      'Посмотрите строку `NSpid` в файле `/proc/<номер>/status` этого процесса. Какой номер у него на хосте и какой в его собственной нумерации?',
      'Look at the `NSpid` line in the file `/proc/<pid>/status` of this process. What is its PID on the host, and what is it in its own numbering?',
    ),
    reads: ['ps'],
    term: true,
    check: {
      // The learner printed the NSpid line of a live sleep that is PID 1 of its own namespace.
      when: (f) => sleeps(f).filter(ownPid1).some((p) => anyOut(f, new RegExp(`NSpid:\\s+${p.nspid.join('\\s+')}\\b`))),
      fail: [
        {
          // NSpid of the unshare that started the sleep: a single number, the one the shell printed after `&`.
          if: (f) => procs(f).some((u) => u.name === 'unshare' && sleeps(f).some((p) => p.ppid === u.pid) && anyOut(f, new RegExp(`NSpid:\\s+${u.pid}\\s*$`, 'm'))),
          say: bi(
            'В этой строке одно число, потому что вы открыли файл процесса `unshare`: его номер оболочка напечатала после `&`. Процесс `sleep` — дочерний процесс `unshare`, его номер покажет `pgrep -a sleep`.',
            'This line has one number because you opened the file of the `unshare` process: that is the PID the shell printed after `&`. The `sleep` process is a child of `unshare`, and `pgrep -a sleep` shows its PID.',
          ),
        },
      ],
    },
    explain: bi(
      'Первое число в строке `NSpid` — номер процесса на хосте, его же показал `pgrep`. Второе число, 1, — номер того же процесса в его собственном пространстве имён PID.',
      'The first number in the `NSpid` line is the PID on the host, the one `pgrep` showed. The second number, 1, is the PID of the same process in its own PID namespace.',
    ),
    hints: { H1: bi('Номер процесса вы узнали командой `pgrep`. Подставьте его в путь: `grep NSpid /proc/1234/status`.', 'You found the PID with `pgrep`. Put it into the path: `grep NSpid /proc/1234/status`.') },
  },
  {
    id: 'tree',
    prompt: bi('Посмотрите на родителя этого процесса командой `pstree -p -s <номер>`. Кто его запустил?', 'Look at the parent of this process with `pstree -p -s <pid>`. Who started it?'),
    reads: ['ps'],
    term: true,
    check: {
      when: (f) => sleeps(f).filter(ownPid1).some((p) => anyOut(f, new RegExp(`unshare\\(\\d+\\)\\W+sleep\\(${p.pid}\\)`))),
    },
    explain: bi(
      'Родителем процесса `sleep` оказался `unshare`. У контейнера Docker на этом месте стоит `containerd-shim`, и об этой программе пойдёт речь в уроке о Docker и runc.',
      'The parent of `sleep` turned out to be `unshare`. In a Docker container, `containerd-shim` stands in this place, and that program is the subject of the lesson on Docker and runc.',
    ),
  },
];

export const INTRO_LAB = deepLab({
  id: 'intro',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [psProbe('ps', 'sleep|unshare')],
  tasks: INTRO_TASKS,
});
