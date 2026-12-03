// Tasks of lesson 2 «Процесс номер 1: сигналы и зомби» (text-1.ru.md,
// deep.pid1 · try). The same goals run as steps of the theory lesson and as
// the inline steps of deep.pid1.
//
// A TERM that the kernel drops (PID 1 without a handler) leaves no trace in
// the machine's state, so the probe `seen` repeats the experiment from the
// host side: it sends TERM to every `sleep` that is PID 1 of its own
// namespace and records (in /run/.dt-term1) those still alive and not exited
// a moment later. The first goal holds when such a survivor's host number
// appeared in the output of a learner's command. The probe also remembers
// (in /run/.dt-pid1) every such sleep it has ever observed, so that the goal
// still stands after the next goal kills that process.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, hostMachine, ownPid1, procs, psProbe, tags, type DeepGoal } from '../lab';

const sleeps = (f: Facts) => procs(f).filter((p) => p.name === 'sleep' && /^sleep 1000\b/.test(p.cmd));
const pid1Sleeps = (f: Facts) => sleeps(f).filter(ownPid1);
/** Host numbers of every `sleep` that was ever seen as PID 1 of its own namespace. */
const seen = (f: Facts) => tags(f, 'seen', 'seen').map(Number).filter(Boolean);
/** Host numbers of the PID 1 sleeps that were alive, and not exited, after the probe's TERM. */
const survived = (f: Facts) => tags(f, 'seen', 'survived').map(Number).filter(Boolean);
const printed = (f: Facts, pid: number) => anyOut(f, new RegExp(`(^|\\s)${pid}(\\s|$)`, 'm'));
const alive = (f: Facts, pid: number) => procs(f).some((p) => p.pid === pid);

export const PID1_TASKS: DeepGoal[] = [
  {
    id: 'ignore',
    prompt: bi(
      'Запустите `sleep 1000` процессом номер 1 в новом пространстве имён PID в фоне: `unshare --pid --fork --mount-proc sleep 1000 &`. Найдите на хосте номер этого процесса `sleep` и пошлите ему сигнал TERM командой `kill -TERM <номер>`. Завершился ли процесс?',
      'Start `sleep 1000` as PID 1 in a new PID namespace, in the background: `unshare --pid --fork --mount-proc sleep 1000 &`. Find the PID of this `sleep` process on the host and send it the TERM signal with `kill -TERM <pid>`. Did the process exit?',
    ),
    reads: ['seen'],
    term: true,
    check: {
      when: (f) => survived(f).some((pid) => printed(f, pid)),
      fail: [
        {
          if: (f) => seen(f).length > 0 && !seen(f).some((pid) => printed(f, pid)),
          say: bi('Номер процесса на хосте покажет `pgrep sleep`.', 'The PID on the host is shown by `pgrep sleep`.'),
        },
      ],
    },
    chips: 'unshare --pid --fork --mount-proc sleep 1000 &',
    docRef: { url: 'https://man7.org/linux/man-pages/man7/pid_namespaces.7.html', label: 'pid_namespaces(7)' },
    explain: bi(
      'Сигнал пришёл из родительского пространства имён, но у `sleep` нет обработчика TERM, а у процесса номер 1 нет обработчиков по умолчанию, поэтому ядро сигнал не доставило.',
      'The signal came from the parent namespace, but `sleep` has no TERM handler, and PID 1 has no default handlers, so the kernel did not deliver the signal.',
    ),
  },
  {
    id: 'kill',
    prompt: bi(
      'Теперь завершите тот же процесс сигналом KILL и посмотрите код выхода фоновой задачи командой `wait`.',
      'Now end the same process with the KILL signal and look at the exit code of the background job with `wait`.',
    ),
    reads: ['ps', 'seen'],
    term: true,
    after: true,
    check: {
      // A sleep once seen as PID 1 is gone, and the shell reported 137 or its "Killed" job notice.
      when: (f) => seen(f).some((pid) => !alive(f, pid)) && (anyOut(f, /^137\s*$/m) || anyOut(f, /\bKilled\b/)),
      fail: [
        {
          if: (f) => seen(f).some((pid) => !alive(f, pid)),
          say: bi('Процесс уже завершён, но код выхода фоновой задачи ещё не напечатан: `wait; echo $?`.', 'The process has already exited, but the background job’s exit code is not printed yet: `wait; echo $?`.'),
        },
      ],
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man7/signal.7.html', label: 'signal(7)' },
    hints: { H1: bi('`kill -KILL <номер>`, затем `wait; echo $?`.', '`kill -KILL <pid>`, then `wait; echo $?`.') },
    explain: bi(
      'Сигнал KILL с хоста ядро доставляет процессу номер 1 всегда, поэтому `sleep` завершился, а `wait` сообщил код 137, то есть 128 плюс номер сигнала KILL, 9.',
      'The kernel always delivers KILL from the host to PID 1, so `sleep` exited, and `wait` reported code 137, that is 128 plus the number of the KILL signal, 9.',
    ),
  },
  {
    id: 'ordinary',
    prompt: bi(
      'Для сравнения запустите `sleep 1000 &` без нового пространства имён и пошлите ему TERM. Каким кодом он завершился?',
      'For comparison, start `sleep 1000 &` without a new namespace and send it TERM. With which code did it exit?',
    ),
    term: true,
    after: true,
    check: { when: (f) => anyOut(f, /^143\s*$/m) || anyOut(f, /\bTerminated\b/) },
    chips: 'sleep 1000 &',
    explain: bi(
      'Обычный процесс без своего обработчика завершается по TERM действием по умолчанию, поэтому код выхода 143, то есть 128 плюс номер сигнала TERM, 15.',
      'An ordinary process without a handler of its own exits on TERM by the default action, so the exit code is 143, that is 128 plus the number of the TERM signal, 15.',
    ),
  },
  {
    id: 'trap',
    prompt: bi(
      'Запустите процессом номер 1 оболочку, которая обрабатывает TERM: `unshare --pid --fork --mount-proc sh -c \'trap "echo got TERM; exit 0" TERM; while true; do sleep 1; done\' &`. Пошлите ей TERM.',
      'Start, as PID 1, a shell that handles TERM: `unshare --pid --fork --mount-proc sh -c \'trap "echo got TERM; exit 0" TERM; while true; do sleep 1; done\' &`. Send it TERM.',
    ),
    reads: ['ps'],
    term: true,
    after: true,
    check: {
      when: (f) => !procs(f).some((p) => p.name === 'sh' && ownPid1(p) && /trap/.test(p.cmd)) && anyOut(f, /got TERM/),
    },
    chips: 'unshare --pid --fork --mount-proc sh -c \'trap "echo got TERM; exit 0" TERM; while true; do sleep 1; done\' &',
    explain: bi(
      'Когда процесс номер 1 сам назначил обработчик, ядро доставляет ему TERM, и обработчик решает, что делать.',
      'When PID 1 has set a handler itself, the kernel delivers TERM to it, and the handler decides what to do.',
    ),
  },
  {
    id: 'zombie',
    prompt: bi(
      'Создайте зомби: `unshare --pid --fork --mount-proc sh -c \'sleep 1 & exec sleep 1000\' &`. Через две секунды найдите на хосте процессы в состоянии Z командой `ps -eo pid,stat,comm | grep Z`.',
      'Create a zombie: `unshare --pid --fork --mount-proc sh -c \'sleep 1 & exec sleep 1000\' &`. Two seconds later find the processes in state Z on the host with `ps -eo pid,stat,comm | grep Z`.',
    ),
    reads: ['ps'],
    check: {
      when: (f) => {
        const parents = new Set(pid1Sleeps(f).map((p) => p.pid));
        return procs(f).some((p) => p.state === 'Z' && parents.has(p.ppid));
      },
    },
    chips: 'unshare --pid --fork --mount-proc sh -c \'sleep 1 & exec sleep 1000\' &',
    explain: bi(
      'Оболочка запустила `sleep 1` и заменила себя командой `exec sleep 1000`. Процесс `sleep 1` завершился, а его родитель теперь `sleep 1000`, который о вызове wait не знает, поэтому завершённый процесс остался зомби.',
      'The shell started `sleep 1` and replaced itself with `exec sleep 1000`. The `sleep 1` process exited, and its parent is now `sleep 1000`, which knows nothing about the wait call, so the finished process stayed a zombie.',
    ),
  },
];

export const PID1_LAB = deepLab({
  id: 'pid1',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [
    psProbe('ps', 'sleep|sh|unshare'),
    {
      id: 'seen',
      on: 'host',
      cmd: [
        'for p in $(pgrep -x sleep); do',
        "  grep -qE '^NSpid:[[:space:]]+[0-9]+[[:space:]]+1$' /proc/$p/status 2>/dev/null || continue",
        '  echo $p >> /run/.dt-pid1',
        '  kill -TERM $p 2>/dev/null; sleep 0.3',
        "  case \"$(sed -n 's/^State:[[:space:]]*\\([A-Z]\\).*/\\1/p' /proc/$p/status 2>/dev/null)\" in S|R|D) echo $p >> /run/.dt-term1;; esac",
        'done',
        "sort -un /run/.dt-pid1 2>/dev/null | sed 's/^/@seen /'",
        "sort -un /run/.dt-term1 2>/dev/null | sed 's/^/@survived /'",
        'true',
      ].join('\n'),
    },
  ],
  tasks: PID1_TASKS,
});
