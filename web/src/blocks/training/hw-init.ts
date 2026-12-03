// Homework 5 «Зомби и правильный init» (text-3.ru.md, deep.hw.init →
// training.hw.init).
//
// Platform contract (scripts/lab-deep/lab-break and forker-start), run once in
// the setup by `lab-break zombies`:
// - the container forker runs in the cgroup /sys/fs/cgroup/forker (pids.max
//   40, baseline /var/lib/lab-break/zombies) in new PID and mount namespaces
//   (`unshare --pid --fork --mount-proc`); its application
//   /usr/libexec/dt/break/forker leaves orphaned `sleep 2` processes, which
//   become zombies when PID 1 does not reap them;
// - restart with the learner's init: `echo 1 > /sys/fs/cgroup/forker/cgroup.kill;
//   forker-start --init /root/mini-init.sh`, after which PID 1 is
//   `sh /root/mini-init.sh /usr/libexec/dt/break/forker`; log /var/log/forker.log.
//
// The setup also starts a detached logger that appends
// `epoch pid1 zombies pids.events-max` to /run/dt-init.log every 10 s. The
// two-minute window starts at the first line with the current PID 1.
//
// The TERM goal is the last one. Its probe sends TERM to PID 1 only when
// everything else holds (PID 1 is mini-init.sh, two minutes with at most one
// zombie and no new `max` in pids.events), then waits up to two seconds for
// PID 1 to go. It keeps the facts it saw before the signal in
// /run/dt-init.snap and the result in /run/dt-init.term, so the earlier goals
// keep reading the same state; a new forker with another PID 1 starts over.
// The exit code (143 or 0) is not checked: unshare's parent is the host's
// init, and nobody records the code.

import { bi, type Bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import type { LabProbe } from '../linux/reallab/spec';
import { S, src } from '../deep/sources';
import { HOST, deepLab, hostMachine, out, tag, type DeepGoal } from './lab';
import { lab, trainerLesson } from './shared';

const CG = '/sys/fs/cgroup/forker';
const INIT = '/root/mini-init.sh';
const LOG = '/run/dt-init.log';
const LOGGER = '/run/dt-init-logger.sh';
const SNAP = '/run/dt-init.snap';
const TERM = '/run/dt-init.term';
const WINDOW_S = 120;

/** Sets pid1 (host pid of the container's PID 1, or -), z (its zombie descendants) and max (pids.events). */
const STATE = `pid1=-
for p in $(cat ${CG}/cgroup.procs 2>/dev/null); do
  set -- $(grep '^NSpid:' /proc/$p/status 2>/dev/null); [ $# -ge 3 ] && eval "[ \\\${$#} = 1 ]" && { pid1=$p; break; }
done
z=0; [ "$pid1" != - ] && z=$(ps -eo pid=,ppid=,stat= | awk -v r=$pid1 '{ up[$1] = $2; st[$1] = $3 } END { n = 0; for (p in st) if (st[p] ~ /^Z/) { q = p; while (q in up && q != r && q > 1) q = up[q]; if (q == r) n++ } print n }')
max=$(awk '$1 == "max" { print $2 }' ${CG}/pids.events 2>/dev/null)`;

const SETUP = [
  'lab-break zombies >/dev/null',
  `cat > ${LOGGER} <<'DT_EOF'
while :; do
${STATE}
  echo "$(date +%s) $pid1 $z \${max:-0}" >> ${LOG}
  sleep 10
done
DT_EOF`,
  `(setsid sh ${LOGGER} </dev/null >/dev/null 2>&1 &)`,
];

/**
 * Describes the container and, once everything else holds, stops it with
 * TERM. awk over the log lines of the current PID 1: span (seconds since the
 * first), whether pids.events max stayed the same.
 */
const PROBE = `${STATE}
if [ -s ${TERM} ]; then
  was=$(sed -n 's/^@pid1 //p' ${SNAP})
  if [ "$pid1" = - ] || [ "$pid1" = "$was" ]; then cat ${SNAP} ${TERM}; exit 0; fi
  rm -f ${SNAP} ${TERM}
fi
now=$(date +%s)
cmd=-; [ "$pid1" != - ] && cmd=$(tr '\\0' ' ' < /proc/$pid1/cmdline)
win=$(awk -v p=$pid1 -v now=$now '$2 == p { if (!t0) { t0 = $1; m0 = $4 } if ($4 != m0) grew = 1 } END { printf "%d %d", t0 ? now - t0 : 0, grew }' ${LOG} 2>/dev/null)
snap="@pid1 $pid1
@cmd $cmd
@z $z
@max \${max:-0}
@win $win"
echo "$snap"
set -- $win
case "$cmd" in *${INIT}*) ;; *) exit 0;; esac
[ "$1" -ge ${WINDOW_S} ] && [ "$2" = 0 ] && [ "$z" -le 1 ] || exit 0
echo "$snap" > ${SNAP}
kill -TERM $pid1
i=0; while [ -e /proc/$pid1 ] && [ $i -lt 20 ]; do sleep 0.1; i=$((i + 1)); done
gone=1; [ -e /proc/$pid1 ] && gone=0
echo "@term $i $gone" | tee ${TERM}`;

const PROBES: LabProbe[] = [{ id: 'init', on: HOST, cmd: PROBE }];

function parse(f: Facts) {
  const [span, grew] = tag(f, 'init', 'win').split(' ').map(Number);
  const term = /^@term (\d+) (\d)$/m.exec(out(f, 'init'));
  return {
    pid1: tag(f, 'init', 'pid1'),
    cmd: tag(f, 'init', 'cmd'),
    z: Number(tag(f, 'init', 'z')) || 0,
    span: span || 0,
    grew: grew === 1,
    term: term ? { tenths: Number(term[1]), gone: term[2] === '1' } : undefined,
  };
}

const hasInit = (f: Facts) => parse(f).cmd.includes(INIT);
const say = (ru: string, en: string): Bi => bi(ru, en);

/** Seconds of the two-minute window still to wait, in 30-second steps (a fail message is fixed text). */
const LEFT = [30, 60, 90, 120].map((n) => ({
  if: (f: Facts) => {
    const left = WINDOW_S - parse(f).span;
    return hasInit(f) && left > n - 30 && left <= n;
  },
  say: say(
    `Проверка смотрит на контейнер ${WINDOW_S} секунд с запуска вашего init: осталось не больше ${n} секунд.`,
    `The check watches the container for ${WINDOW_S} seconds from the start of your init: at most ${n} seconds are left.`,
  ),
}));

const NO_INIT = {
  if: (f: Facts) => !hasInit(f),
  say: say(
    'Процесс номер 1 контейнера `forker` — не `mini-init.sh`. Остановите контейнер командой `echo 1 > /sys/fs/cgroup/forker/cgroup.kill` и запустите заново: `forker-start --init /root/mini-init.sh`.',
    'Process number 1 of the container `forker` is not `mini-init.sh`. Stop the container with `echo 1 > /sys/fs/cgroup/forker/cgroup.kill` and start it again: `forker-start --init /root/mini-init.sh`.',
  ),
};

export const INIT_TASKS: DeepGoal[] = [
  {
    id: 'init',
    prompt: bi('В контейнере forker процесс номер 1 — mini-init.sh.', 'In the container forker, process number 1 is mini-init.sh.'),
    reads: ['init'],
    check: {
      when: hasInit,
      fail: [
        { if: (f) => parse(f).pid1 === '-' || parse(f).pid1 === '', say: say('Контейнер `forker` не запущен.', 'The container `forker` is not running.') },
        NO_INIT,
      ],
    },
    hints: {
      H1: bi('Оболочка забирает коды выхода детей командой `wait`.', 'The shell collects its children’s exit codes with the command `wait`.'),
      H2: bi('`trap \'kill -TERM $child\' TERM INT` пересылает сигнал, а цикл с `wait` забирает всех завершившихся потомков.', '`trap \'kill -TERM $child\' TERM INT` forwards the signal, and a loop with `wait` collects every finished descendant.'),
    },
  },
  {
    id: 'zombies',
    prompt: bi('Через 2 минуты процессов в состоянии Z ≤ 1.', 'After 2 minutes there is at most 1 process in state Z.'),
    reads: ['init'],
    check: {
      when: (f) => hasInit(f) && parse(f).span >= WINDOW_S && parse(f).z <= 1,
      fail: [
        NO_INIT,
        {
          if: (f) => parse(f).z > 1,
          say: say('В контейнере копятся зомби: ваш init не забирает коды выхода сирот.', 'Zombies pile up in the container: your init does not collect the exit codes of orphans.'),
        },
        ...LEFT,
      ],
    },
  },
  {
    id: 'pids',
    prompt: bi('pids.events max не растёт.', 'pids.events max does not grow.'),
    reads: ['init'],
    check: {
      when: (f) => hasInit(f) && parse(f).span >= WINDOW_S && !parse(f).grew,
      fail: [
        NO_INIT,
        { if: (f) => parse(f).grew, say: say('Счётчик `max` в `pids.events` вырос: контейнер упирался в `pids.max`.', 'The `max` counter in `pids.events` grew: the container ran into `pids.max`.') },
        ...LEFT,
      ],
    },
  },
  {
    id: 'term',
    prompt: bi('После TERM контейнер завершился за < 2 c.', 'After TERM the container ended in < 2 s.'),
    reads: ['init'],
    after: true,
    check: {
      when: (f) => !!parse(f).term?.gone && parse(f).term!.tenths < 20,
      fail: [
        {
          if: (f) => !!parse(f).term && !parse(f).term!.gone,
          say: say(
            'Проверка послала процессу номер 1 сигнал TERM, но контейнер не завершился за две секунды: init должен переслать сигнал приложению и выйти. Запустите `forker` заново, и проверка повторится.',
            'The check sent TERM to process number 1, but the container did not end within two seconds: the init must forward the signal to the application and exit. Start `forker` again, and the check runs once more.',
          ),
        },
      ],
    },
  },
];

export const INIT_LAB = deepLab({
  id: 'hw.init',
  machines: [hostMachine(bi('хост', 'the host'), SETUP)],
  probes: PROBES,
  tasks: INIT_TASKS,
});

export const hwInit = trainerLesson({
  slug: 'hw.init',
  title: bi('Зомби и правильный init', 'Zombies and a proper init'),
  minutes: 45,
  theory: { slug: 'pid1', title: bi('Процесс номер 1: сигналы и зомби', 'Process number 1: signals and zombies') },
  intro: bi(
    'Команда `lab-break zombies` запускает контейнер `forker`, в котором процесс номер 1 — скрипт, порождающий дочерние процессы, и не забирающий коды выхода сирот. Через несколько минут контейнер упирается в `pids.max` и перестаёт работать. Напишите на sh маленький init `/root/mini-init.sh`, который запускает переданную ему команду, пересылает ей сигналы TERM и INT и забирает коды выхода всех завершившихся потомков, и перезапустите `forker` так, чтобы процессом номер 1 был ваш init. Проверьте, что зомби не копятся и что `kill -TERM` первого процесса контейнера останавливает контейнер меньше чем за две секунды.',
    'The command `lab-break zombies` starts the container `forker`, in which process number 1 is a script that spawns child processes and does not collect the exit codes of orphans. After a few minutes the container runs into `pids.max` and stops working. Write a small init in sh, `/root/mini-init.sh`, that starts the command given to it, forwards the signals TERM and INT to it and collects the exit codes of all finished descendants, and restart `forker` so that your init is process number 1. Make sure that zombies do not pile up and that `kill -TERM` of the container’s first process stops the container in less than two seconds.',
  ),
  sources: src([S.pidNs, S.signal, S.wait, S.tini, S.dockerRunInit, S.k8sTermination], [S.pidNs, S.signal, S.wait, S.tini]),
  sections: [lab('lab', INIT_LAB)],
});
