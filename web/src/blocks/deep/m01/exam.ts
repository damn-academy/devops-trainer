// The exam of module 1 «Контейнеризация изнутри» (design/10 §4.1 and §6.1):
// tasks on a real lab-deep machine in this tab (Exam.inTab with the widget
// linux.lab, which reports the facts of the machine to the exam page). The
// setup starts a container `shop` the way the lesson «Контейнер руками»
// builds one: a root on overlayfs from the image layers, its own PID, mount,
// UTS, IPC and network namespaces, BusyBox httpd as its PID 1, a veth pair to
// br-lab with 10.200.0.20, and no default route. The learner gets the scene
// as a colleague left it and finds, limits, connects and freezes the
// container from the host. Two tasks have two variants each (pools), so a
// retake after 24 hours gets another variant.
//
// The reference solution runs on the real emulator in CI
// (tests/deep-reallab-v86.test.ts, lab id `exam.m01`, both variants).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { BRIDGE_SETUP, HOST, OUTSIDE_IP, deepLab, hostMachine, tag, tags, type DeepGoal } from '../lab';

const ROOT = '/c/shop';

/** Started once before the learner gets the prompt: the container `shop` as a colleague left it. */
const SCENE: string[] = [
  ...BRIDGE_SETUP,
  `mkdir -p ${ROOT}/upper/www ${ROOT}/work ${ROOT}/merged && echo 'shop is up' > ${ROOT}/upper/www/index.html`,
  `mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=${ROOT}/upper,workdir=${ROOT}/work ${ROOT}/merged`,
  `cat > ${ROOT}/init.sh <<'DT_EOF'
set -e
mount --make-rprivate /
mount --bind ${ROOT}/merged ${ROOT}/merged
mkdir -p ${ROOT}/merged/.oldroot
cd ${ROOT}/merged
pivot_root . .oldroot
cd /
umount -l /.oldroot
mount -t proc proc /proc
hostname shop
ip link set lo up
exec httpd -f -p 8080 -h /www
DT_EOF`,
  `(setsid unshare --pid --fork --mount --uts --ipc --net sh ${ROOT}/init.sh </dev/null >/dev/null 2>&1 &)`,
  // Wait for the container's PID 1, then wire it to br-lab without a default route.
  `i=0; while [ $i -lt 50 ]; do p=$(pgrep -x httpd | while read q; do [ "$(readlink /proc/$q/ns/net)" != "$(readlink /proc/1/ns/net)" ] && echo $q; done | head -n 1); [ -n "$p" ] && break; sleep 0.2; i=$((i + 1)); done; [ -n "$p" ] && echo $p > /run/.dt-shop.pid`,
  `p=$(cat /run/.dt-shop.pid) && ip link add veth-shop type veth peer name veth-shop-br && ip link set veth-shop-br master br-lab && ip link set veth-shop-br up && ip link set veth-shop netns $p && nsenter -t $p -n ip addr add 10.200.0.20/24 dev veth-shop && nsenter -t $p -n ip link set veth-shop up`,
];

/** The container's PID 1 as seen from the host: number 1 in its own PID namespace, with its own network and UTS. */
const FIND = [
  `hn=$(readlink /proc/1/ns/net); hu=$(readlink /proc/1/ns/uts)`,
  `p=$(grep -H '^NSpid:' /proc/[0-9]*/status 2>/dev/null | awk 'NF>=3 && $NF==1 {split($1,a,"/"); print a[3]}' | while read q; do [ "$(readlink /proc/$q/ns/net)" != "$hn" ] && [ "$(readlink /proc/$q/ns/uts)" != "$hu" ] && echo $q; done | head -n 1)`,
].join('\n');

const SHOP = [
  FIND,
  `echo "@pid $p"`,
  `echo "@orig $(cat /run/.dt-shop.pid 2>/dev/null)"`,
  `if [ -n "$p" ]; then`,
  `  g=$(sed -n 's/^0:://p' /proc/$p/cgroup); echo "@cg $g"`,
  `  echo "@max $(cat /sys/fs/cgroup$g/memory.max 2>/dev/null)"`,
  `  echo "@frozen $(cat /sys/fs/cgroup$g/cgroup.freeze 2>/dev/null)"`,
  `  echo "@netns $(readlink /proc/$p/ns/net | tr -dc 0-9)"`,
  `  echo "@out $(nsenter -t $p -n curl -s -m 3 http://${OUTSIDE_IP} 2>/dev/null | head -n 1)"`,
  `  for t in cgroup ipc mnt net pid time user uts; do [ "$(readlink /proc/$p/ns/$t)" != "$(readlink /proc/1/ns/$t)" ] && echo "@own $t"; done`,
  `fi`,
  `for x in pid netns ns; do echo "@ans-$x $(cat /root/shop.$x 2>/dev/null | tr '\\n' ' ')"; done`,
].join('\n');

const PROBES: LabProbe[] = [{ id: 'shop', on: HOST, cmd: SHOP }];

const s = (f: Facts, t: string) => tag(f, 'shop', t);
const words = (x: string) => x.split(/\s+/).filter(Boolean);
/** The container is the one the scene started: its PID 1 was never restarted. */
const same = (f: Facts) => !!s(f, 'pid') && s(f, 'pid') === s(f, 'orig');
const gone = { if: (f: Facts) => !same(f), say: bi('Контейнер `shop` перезапущен или остановлен, а по условию он должен продолжать работать тем же процессом. Чтобы начать заново, перезапустите машину кнопкой «Сбросить».', 'The container `shop` was restarted or stopped, while the task says it must keep running as the same process. To start over, reset the machine with the “Reset” button.') };

const MiB = 1024 * 1024;
const memGoal = (mb: number): DeepGoal => ({
  id: `mem-${mb}`,
  prompt: bi(
    `Ограничьте контейнер \`shop\` ${mb} мебибайтами памяти, не перезапуская его: перенесите его процессы в новую контрольную группу \`/sys/fs/cgroup/shop\` с таким лимитом.`,
    `Limit the container \`shop\` to ${mb} MiB of memory without restarting it: move its processes into a new cgroup \`/sys/fs/cgroup/shop\` with that limit.`,
  ),
  concepts: ['deep.cgroup'],
  reads: ['shop'],
  check: {
    when: (f) => same(f) && s(f, 'cg') === '/shop' && s(f, 'max') === String(mb * MiB),
    fail: [
      gone,
      { if: (f) => s(f, 'cg') !== '/shop', say: bi('Процесс контейнера ещё не в группе `/shop`: группа выбирается записью номера процесса в её файл `cgroup.procs`.', 'The container’s process is not in the group `/shop` yet: a group is chosen by writing the process number into its `cgroup.procs` file.') },
      { if: (f) => s(f, 'max') !== String(mb * MiB), say: bi(`Процесс в группе \`/shop\`, но её лимит памяти не равен ${mb} мебибайтам.`, `The process is in the group \`/shop\`, but its memory limit is not ${mb} MiB.`) },
    ],
  },
});

export const EXAM_GOALS: DeepGoal[] = [
  {
    id: 'pid',
    prompt: bi(
      'Запишите в файл `/root/shop.pid` номер, под которым процесс номер 1 контейнера `shop` виден на хосте.',
      'Write into `/root/shop.pid` the number under which PID 1 of the container `shop` is seen on the host.',
    ),
    concepts: ['deep.nspid'],
    reads: ['shop'],
    check: { when: (f) => !!s(f, 'pid') && s(f, 'ans-pid') === s(f, 'pid'), fail: [{ if: (f) => s(f, 'ans-pid') === '1', say: bi('Номер 1 у процесса только внутри контейнера, а на хосте у того же процесса другой номер.', 'The process is number 1 only inside the container; on the host the same process has another number.') }] },
  },
  {
    id: 'netns',
    prompt: bi(
      'Запишите в файл `/root/shop.netns` номер сетевого пространства имён контейнера `shop`, тот, который показывают `lsns` и ссылка `/proc/<номер процесса>/ns/net`.',
      'Write into `/root/shop.netns` the number of the network namespace of the container `shop`, the one that `lsns` and the link `/proc/<process number>/ns/net` show.',
    ),
    concepts: ['deep.namespace'],
    reads: ['shop'],
    check: { when: (f) => !!s(f, 'netns') && s(f, 'ans-netns') === s(f, 'netns') },
  },
  memGoal(48),
  memGoal(80),
  {
    id: 'route',
    prompt: bi(
      `Изнутри контейнера \`shop\` не открывается внешний адрес \`http://${OUTSIDE_IP}\`. Мост \`br-lab\` и NAT на хосте уже настроены. Сделайте так, чтобы адрес открывался, не перезапуская контейнер.`,
      `The outside address \`http://${OUTSIDE_IP}\` does not open from inside the container \`shop\`. The bridge \`br-lab\` and NAT are already set up on the host. Make the address open without restarting the container.`,
    ),
    concepts: ['deep.veth', 'deep.nat'],
    reads: ['shop'],
    check: { when: (f) => same(f) && /hello from outside/.test(s(f, 'out')), fail: [gone] },
  },
  {
    id: 'ns',
    prompt: bi(
      'Запишите в файл `/root/shop.ns` типы пространств имён, в которых процесс номер 1 контейнера `shop` отличается от процесса номер 1 хоста, по одному на строке, например `uts`.',
      'Write into `/root/shop.ns` the types of namespaces in which PID 1 of the container `shop` differs from PID 1 of the host, one per line, for example `uts`.',
    ),
    concepts: ['deep.namespace'],
    reads: ['shop'],
    check: {
      when: (f) => {
        const own = new Set(tags(f, 'shop', 'own'));
        const said = new Set(words(s(f, 'ans-ns')).filter((x) => x !== 'pid_for_children'));
        return own.size > 0 && own.size === said.size && [...own].every((x) => said.has(x));
      },
      fail: [{ if: (f) => !s(f, 'ans-ns'), say: bi('Файл `/root/shop.ns` пуст или ещё не создан.', 'The file `/root/shop.ns` is empty or not created yet.') }],
    },
  },
  {
    id: 'freeze',
    prompt: bi(
      'Ночью на хосте будут обслуживать диск, и на это время все процессы контейнера `shop` нужно приостановить, не завершая их, а утром продолжить с того же места. Приостановите их средствами его контрольной группы `/sys/fs/cgroup/shop`. В курсе этого не было: найдите нужный файл в самой группе и в справке.',
      'At night the host’s disk will be serviced, and for that time every process of the container `shop` must be paused without ending it, and in the morning continue where it stopped. Pause them with its cgroup `/sys/fs/cgroup/shop`. The course did not show this: find the file you need in the group itself and in the documentation.',
    ),
    concepts: ['deep.cgroup'],
    reads: ['shop'],
    check: { when: (f) => same(f) && s(f, 'cg') === '/shop' && s(f, 'frozen') === '1', fail: [gone, { if: (f) => s(f, 'cg') !== '/shop', say: bi('Сначала процесс контейнера должен оказаться в группе `/shop`.', 'First the container’s process must be in the group `/shop`.') }] },
  },
];

/** The machine of the exam, also booted by the CI test of the reference solution. */
export const EXAM_LAB = deepLab({
  id: 'exam.m01',
  machines: [hostMachine(bi('хост', 'the host'), SCENE)],
  outside: true,
  probes: PROBES,
  tasks: EXAM_GOALS,
});

const goal = (id: string) => EXAM_GOALS.find((g) => g.id === id)!;
const real = (id: string, weight: number, prompt: Bi, goals: string[], extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt, concepts: goals.flatMap((g) => goal(g).concepts ?? []), goals: goals.map((g) => ({ id: g, label: goal(g).prompt, on: HOST, check: goal(g).check })) }, ...extra }) as ExamTask;

const TASKS: ExamTask[] = [
  real('pid', 20, goal('pid').prompt, ['pid'], { critical: true, pool: 'find' }),
  real('netns', 20, goal('netns').prompt, ['netns'], { critical: true, pool: 'find' }),
  real('mem-48', 30, goal('mem-48').prompt, ['mem-48'], { critical: true, pool: 'mem' }),
  real('mem-80', 30, goal('mem-80').prompt, ['mem-80'], { critical: true, pool: 'mem' }),
  real('route', 25, goal('route').prompt, ['route']),
  real('ns', 15, goal('ns').prompt, ['ns']),
  real('freeze', 10, goal('freeze').prompt, ['freeze'], { beyond: true }),
];

export const M01_EXAM: Exam = {
  id: 'deep.exam.m01',
  block: 'deep',
  title: bi('Экзамен модуля 1: контейнер, который оставил коллега', 'Module 1 exam: the container a colleague left behind'),
  intro: bi(
    'Пять задач на настоящей машине Linux в этой вкладке. Засчитывается состояние машины: файлы с ответами, контрольная группа контейнера и его сеть, а не набранные команды. Подсказок нет, справка машины открыта: `man`, `--help` и сами файлы ядра в `/proc` и `/sys`. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Пересдача открывается через сутки, и в ней будет другой вариант.',
    'Five tasks on a real Linux machine in this tab. What counts is the state of the machine: the answer files, the container’s cgroup and its network, not the commands you typed. There are no hints, and the machine’s documentation is open: `man`, `--help` and the kernel’s own files in `/proc` and `/sys`. The exam passes with 70 points of 100 and both required tasks solved. A retake opens after a day, and it has another variant.',
  ),
  story: bi(
    'Коллега запустил на сервере контейнер `shop` без Docker, своим скриптом, и ушёл в отпуск. Скрипта нет, есть только работающий процесс. Контейнер забирает память у соседей и не может достучаться до внешнего сервиса, а ночью на сервере будут обслуживать диск. Разберитесь с контейнером с хоста, не перезапуская его.',
    'A colleague started a container `shop` on the server without Docker, with a script of his own, and went on holiday. There is no script, only the running process. The container takes memory from its neighbours and cannot reach an outside service, and at night the server’s disk will be serviced. Deal with the container from the host without restarting it.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['man', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      prompt: bi(
        'Руководитель спрашивает: «Почему в контейнере процесс номер 1, а на хосте у него другой номер? Это два разных процесса?»',
        'The team lead asks: “Why is the process number 1 in the container but has another number on the host? Are they two different processes?”',
      ),
      keyPoints: [
        bi('это один процесс, у которого по номеру в каждом пространстве имён PID, от хоста до своего', 'it is one process that has a number in every PID namespace, from the host’s down to its own'),
        bi('оба номера видны в строке `NSpid` файла `/proc/<номер>/status`', 'both numbers are in the `NSpid` line of `/proc/<number>/status`'),
        bi('ядро у контейнера и хоста одно, второй операционной системы нет', 'the container and the host share one kernel; there is no second operating system'),
      ],
    },
    {
      id: 'e2',
      prompt: bi(
        '«Чем лимит памяти в контрольной группе отличается от того, что в контейнере просто меньше памяти? Что будет, когда контейнер упрётся в лимит?»',
        '“How does a memory limit in a cgroup differ from the container simply having less memory? What happens when the container hits the limit?”',
      ),
      keyPoints: [
        bi('процесс видит всю память машины, а ядро считает его потребление в группе и не даёт выйти за `memory.max`', 'the process sees all the machine’s memory, while the kernel counts its use in the group and does not let it go past `memory.max`'),
        bi('на лимите ядро сначала освобождает кэш, а потом OOM killer завершает процесс внутри группы', 'at the limit the kernel first frees cache, and then the OOM killer ends a process inside the group'),
        bi('соседние группы при этом не страдают, а счётчик `oom_kill` в `memory.events` показывает, что это случилось', 'the neighbouring groups do not suffer, and the `oom_kill` counter in `memory.events` shows that it happened'),
      ],
    },
  ],
  inTab: { widget: 'linux.lab', props: { ...EXAM_LAB, mode: 'exam', examId: 'deep.exam.m01', rows: 22 } },
};
