// Homework 4 «Почему перезапускается приложение» (text-3.ru.md, deep.hw.oom →
// deep.m01.lab-oom).
//
// Platform contract (scripts/lab-deep/lab-break, `lab-break app`), run once in
// the setup:
// - the cgroup /sys/fs/cgroup/shop with memory.max 64M (baseline
//   /var/lib/lab-break/app: `memory.max=`);
// - the processes api (holds 8 MiB), worker (12 MiB) and cache (grows by
//   1 MiB every 4 s up to 56 MiB, so the group hits memory.max after two to
//   three minutes and the OOM killer ends cache), comm = the script's name;
// - shop-watchdog restarts a missing process in the cgroup it was last seen
//   in, so moving a process to another group sticks; log
//   /var/log/shop-watchdog.log.
//
// The setup also starts a detached logger that appends `epoch oom_kill sig`
// to /run/dt-oom.log every 10 s: oom_kill from /proc/vmstat (every OOM kill on
// the machine, so moving cache anywhere cannot hide one) and a checksum of
// the processes' cgroups with memory.max and memory.high along their paths.
// The "three quiet minutes" start at the last change of that checksum or the
// last OOM kill, whichever is later.
// A fourth field is 1 when all three processes run and 0 while the watchdog
// is restarting one; such lines are skipped. Whether the limits were changed
// at all is judged from the current groups against the state lab-break
// leaves, so a process caught mid-restart is not taken for a change.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { S, src } from '../sources';
import { HOST, deepLab, hostMachine, out, tag, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';

const PROCS = ['api', 'worker', 'cache'];
const NOTES = '/root/oom.txt';
const LOG = '/run/dt-oom.log';
const LOGGER = '/run/dt-oom-logger.sh';
const CAP = 100663296; // 96 MiB
const QUIET_S = 180;

/** Prints the cgroups of the three processes, one line per group, every limit along each path. */
const GROUPS = `for p in ${PROCS.join(' ')}; do
  pid=$(pgrep -x $p | head -n 1)
  [ -n "$pid" ] && g=$(sed -n 's/^0:://p' /proc/$pid/cgroup) || g=-
  echo "@proc $p $g"
  [ "$g" = - ] && continue
  while [ -n "$g" ] && [ "$g" != / ]; do
    d=/sys/fs/cgroup$g
    echo "@g $g $(cat $d/memory.max 2>/dev/null) $(cat $d/memory.high 2>/dev/null)"
    g=\${g%/*}
  done
done | sort -u`;

const SETUP = [
  'lab-break app >/dev/null',
  `cat > ${LOGGER} <<'DT_EOF'
while :; do
  groups=$(${GROUPS.replace(/\n/g, '\n  ')})
  sig=$(echo "$groups" | md5sum | cut -c1-8)
  echo "$groups" | grep -q '^@proc [a-z]* -$' && ok=0 || ok=1
  echo "$(date +%s) $(awk '/^oom_kill / { print $2 }' /proc/vmstat) $sig $ok" >> ${LOG}
  sleep 10
done
DT_EOF`,
  `(setsid sh ${LOGGER} </dev/null >/dev/null 2>&1 &)`,
];

const PROBES: LabProbe[] = [
  {
    id: 'app',
    on: HOST,
    cmd: `echo "@now $(date +%s)"
${GROUPS}
tail -n 60 ${LOG} 2>/dev/null | sed 's/^/@log /'
echo "@notes $(grep -c '[^[:space:]]' ${NOTES} 2>/dev/null || echo 0)"`,
  },
];

interface App {
  now: number;
  procs: Record<string, string>;
  groups: Map<string, { max: number; high: number }>;
  log: { t: number; oom: number; sig: string }[];
}

const num = (v: string | undefined): number => (v === undefined || v === '' || v === 'max' ? Infinity : Number(v));

function parse(f: Facts): App {
  const text = out(f, 'app');
  const procs: Record<string, string> = {};
  for (const m of text.matchAll(/^@proc (\S+) (\S+)$/gm)) procs[m[1]] = m[2];
  const groups = new Map<string, { max: number; high: number }>();
  for (const m of text.matchAll(/^@g (\S+) (\S*) ?(\S*)$/gm)) groups.set(m[1], { max: num(m[2]), high: num(m[3]) });
  // Lines written while a killed process waited for the watchdog (field 4 is 0)
  // carry the signature of a missing process, not of a limit change: skip them.
  const log = [...text.matchAll(/^@log (\d+) (\d+) (\S+)(?: ([01]))?$/gm)]
    .filter((m) => m[4] !== '0')
    .map((m) => ({ t: Number(m[1]), oom: Number(m[2]), sig: m[3] }));
  return { now: Number(tag(f, 'app', 'now')) || 0, procs, groups, log };
}

const running = (a: App): boolean => PROCS.every((p) => a.procs[p] && a.procs[p] !== '-');

/**
 * The most memory the three processes can take together: for every group on
 * their paths, its memory.max, or the sum of its children's bounds when it
 * holds no process itself (a group with processes and no limit is unbounded).
 */
export function memoryBound(a: App): number {
  const paths = Object.values(a.procs).filter((g) => g && g !== '-');
  const own = new Set(paths);
  const kids = new Map<string, Set<string>>();
  for (const g of a.groups.keys()) {
    const parent = g.slice(0, g.lastIndexOf('/')) || '/';
    if (!kids.has(parent)) kids.set(parent, new Set());
    kids.get(parent)!.add(g);
  }
  const bound = (g: string): number => {
    const below = own.has(g) ? Infinity : [...(kids.get(g) ?? [])].reduce((s, c) => s + bound(c), 0);
    const lim = g === '/' ? Infinity : a.groups.get(g)?.max ?? Infinity;
    return Math.min(lim, below);
  };
  return bound('/');
}

const BASE_MAX = 64 * 1024 * 1024;

/**
 * The state lab-break leaves: all three processes in /shop, memory.max 64M,
 * no memory.high and no other group on their paths. Judged from the current
 * groups, not from the logger's first line, which may be written before the
 * watchdog has started every process.
 */
function atBaseline(a: App): boolean {
  const shop = a.groups.get('/shop');
  return PROCS.every((p) => a.procs[p] === '/shop') && a.groups.size === 1 && !!shop && shop.max === BASE_MAX && shop.high === Infinity;
}

/** Seconds of the current quiet window: since the last change of limits or the last OOM kill. */
function quiet(a: App): { since: number; changed: boolean } {
  const L = a.log;
  if (!L.length) return { since: 0, changed: false };
  const last = L[L.length - 1];
  let i = L.length - 1;
  while (i > 0 && L[i - 1].sig === last.sig && L[i - 1].oom === last.oom) i--;
  return { since: Math.max(0, a.now - L[i].t), changed: !atBaseline(a) };
}

const say = (ru: string, en: string): Bi => bi(ru, en);

/** How long the quiet window still has to run, in 30-second steps (a fail message is fixed text). */
const LEFT = [30, 60, 90, 120, 150, 180].map((n) => ({
  if: (f: Facts) => {
    const left = QUIET_S - quiet(parse(f)).since;
    return left > n - 30 && left <= n;
  },
  say: say(
    `Лимиты изменены, и проверка ждёт ${QUIET_S} секунд без новых убийств по памяти: осталось не больше ${n} секунд. Если \`oom_kill\` вырастет, отсчёт начнётся заново.`,
    `The limits are changed, and the check waits ${QUIET_S} seconds with no new out-of-memory kills: at most ${n} seconds are left. If \`oom_kill\` grows, the count starts again.`,
  ),
}));

export const OOM_TASKS: DeepGoal[] = [
  {
    id: 'stable',
    prompt: bi('Процессы больше не пропадают: в течение трёх минут после ваших изменений счётчик `oom_kill` групп не растёт, а `api`, `worker` и `cache` продолжают работать.', 'The processes no longer disappear: for three minutes after your changes the `oom_kill` counter of the groups does not grow, and `api`, `worker` and `cache` keep running.'),
    reads: ['app'],
    check: {
      when: (f) => {
        const a = parse(f);
        const q = quiet(a);
        return running(a) && q.changed && q.since >= QUIET_S;
      },
      fail: [
        {
          if: (f) => !running(parse(f)),
          say: say('Не все три процесса, `api`, `worker` и `cache`, сейчас работают: задача в том, чтобы они перестали пропадать, а не в том, чтобы их остановить.', 'Not all three processes, `api`, `worker` and `cache`, are running now: the task is to make them stop disappearing, not to stop them.'),
        },
        { if: (f) => !quiet(parse(f)).changed, say: say('Лимиты контрольных групп пока не менялись.', 'The cgroup limits have not been changed yet.') },
        ...LEFT,
      ],
    },
  },
  {
    id: 'limit',
    prompt: bi('Группа `shop` вместе со своими дочерними группами может занять не больше 96 МиБ памяти: сумма их пределов `memory.max` не превышает 100663296 байт.', 'The group `shop` together with its child groups can take no more than 96 MiB of memory: the sum of their `memory.max` limits does not exceed 100663296 bytes.'),
    reads: ['app'],
    // Holds at the start too (64M): judged only in its turn, after the quiet window.
    after: true,
    check: {
      when: (f) => running(parse(f)) && memoryBound(parse(f)) <= CAP,
      fail: [
        {
          if: (f) => memoryBound(parse(f)) > CAP,
          say: say('Группы с `api`, `worker` и `cache` вместе могут занять больше 96 МиБ памяти, или у одной из них нет предела (`max`).', 'The groups of `api`, `worker` and `cache` can take more than 96 MiB of memory together, or one of them has no limit (`max`).'),
        },
      ],
    },
  },
  {
    id: 'notes',
    prompt: bi('В файле `/root/oom.txt` записано, что вы нашли и что изменили.', 'The file `/root/oom.txt` says what you found and what you changed.'),
    reads: ['app'],
    check: { when: (f) => Number(tag(f, 'app', 'notes')) > 0 },
  },
];

/** The seconds still to wait, for the solution runner and for the report. */
export const oomSecondsLeft = (f: Facts): number => Math.max(0, QUIET_S - quiet(parse(f)).since);

export const OOM_LAB = deepLab({
  id: 'hw.oom',
  machines: [hostMachine(bi('хост', 'the host'), SETUP)],
  probes: PROBES,
  tasks: OOM_TASKS,
});

export const hwOom = practiceLesson({
  id: 'deep.m01.lab-oom',
  summary: bi(
    'Процесс в контрольной группе раз в несколько минут пропадает: по её счётчикам и сообщениям ядра найдите причину и подберите лимиты.',
    'A process in a cgroup disappears every few minutes: find the cause from the group’s counters and the kernel’s messages, and choose the limits.',
  ),
  title: bi('Лабораторная: почему перезапускается приложение', 'Lab: why the application keeps restarting'),
  minutes: 45,
  theory: { slug: 'cgroups', title: bi('Контрольные группы: сколько процесс потребляет', 'Cgroups: how much a process uses') },
  intro: bi(
    'Команда `lab-break app` запускает в контрольной группе `/sys/fs/cgroup/shop` три процесса: `api`, `worker` и `cache`. Раз в несколько минут один из них пропадает, и скрипт-сторож запускает его заново. Выясните, какой процесс пропадает и почему, по счётчикам контрольной группы и сообщениям ядра (`dmesg`). Подберите лимиты так, чтобы процессы перестали пропадать, а группа не занимала больше 96 МиБ памяти; если для этого нужно отделить процесс в свою группу, сделайте это. Запишите в `/root/oom.txt`, что вы нашли и что изменили.',
    'The command `lab-break app` starts three processes in the cgroup `/sys/fs/cgroup/shop`: `api`, `worker` and `cache`. Every few minutes one of them disappears, and a watchdog script starts it again. Find out which process disappears and why, from the cgroup’s counters and the kernel’s messages (`dmesg`). Choose limits so that the processes stop disappearing and the group takes no more than 96 MiB of memory; if you need to move a process into a group of its own for that, do it. Write into `/root/oom.txt` what you found and what you changed.',
  ),
  sources: src([S.cgroupV2, S.cgroupsMan, S.psi, S.k8sResources, S.k8sQos], [S.ruCgroupsWiki, S.cgroupV2, S.cgroupsMan]),
  sections: [lab('lab', OOM_LAB)],
});
