// Homework 1 «Контейнер одной командой» (text-3.ru.md, deep.hw.script →
// training.hw.script). The learner writes /root/my-container.sh, which starts
// a container from the layers in /lab/img like the hand-made prior-box, and
// removes it with `--rm`. The checks find containers by what the kernel
// shows: a process that is PID 1 of its own PID namespace whose UTS hostname
// is the container's name (`nsenter -t <pid> -u hostname`), then read its
// namespaces, cgroup files, mount table and network from the host.
//
// Platform contract: BRIDGE_SETUP runs `lab-net` (scripts/lab-deep/lab-net):
// br-lab 10.200.0.1/24, ip_forward=1, MASQUERADE for 10.200.0.0/24. The
// layers are /lab/img/app over /lab/img/base; /c is tmpfs for upper and work.
//
// The argument format of the script (memory, CPU share) is the learner's
// choice: the checks never run the script, they read what it built. The
// second container and its removal are done by the learner, and the goals
// follow in order (the removal goal waits its turn, `after: true`).
//
// Also exported: the container inspector probe and its parser, used by the
// other homework labs.

import { bi, type Bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import type { LabProbe } from '../linux/reallab/spec';
import { S, src } from '../deep/sources';
import { BRIDGE_SETUP, HOST, deepLab, hostMachine, ok, out, tag, type DeepGoal } from './lab';
import { lab, trainerLesson } from './shared';

// ── the container inspector (shared by the homework labs) ───────────────

/**
 * Describes every container whose hostname is one of `names`: a process that
 * is PID 1 of a nested PID namespace (NSpid has two or more numbers, the last
 * one 1) and whose UTS namespace says that name. Prints tagged lines
 * `@<what> <name> <value>`; `@none <name>` when there is no such container.
 */
export function boxProbe(id: string, names: string[], on = HOST): LabProbe {
  const cmd = `found=" "
for s in /proc/[0-9]*/status; do
  l=$(grep '^NSpid:' $s 2>/dev/null) || continue
  set -- $l; [ $# -ge 3 ] || continue; eval "last=\\\${$#}"; [ "$last" = 1 ] || continue
  p=\${s#/proc/}; p=\${p%/status}
  hn=$(nsenter -t $p -u hostname 2>/dev/null) || continue
  case " ${names.join(' ')} " in *" $hn "*) ;; *) continue;; esac
  case "$found" in *" $hn "*) continue;; esac
  found="$found$hn "
  echo "@box $hn $p"
  own=""; for t in pid mnt uts ipc net; do [ "$(readlink /proc/$p/ns/$t)" != "$(readlink /proc/1/ns/$t)" ] && own="$own $t"; done
  echo "@own $hn$own"
  cg=$(sed -n 's/^0:://p' /proc/$p/cgroup); d=/sys/fs/cgroup$cg
  echo "@cg $hn $cg"
  echo "@mem $hn $(cat $d/memory.max 2>/dev/null)"
  if [ -e $d/cpu.max ]; then echo "@cpu $hn $(cat $d/cpu.max)"; else echo "@cpu $hn none"; fi
  echo "@pids $hn $(cat $d/pids.max 2>/dev/null)"
  echo "@rootfs $hn $(awk '$5 == "/" { for (i = 7; i <= NF; i++) if ($i == "-") { print $(i + 1); exit } }' /proc/$p/mountinfo)"
  echo "@hostfs $hn $(grep -c ' - 9p ' /proc/$p/mountinfo)"
  echo "@proc $hn $(grep -c ' - proc ' /proc/$p/mountinfo)"
  echo "@addr $hn $(nsenter -t $p -n ip -o -4 addr show 2>/dev/null | awk '{ print $4 }' | tr '\\n' ' ')"
  echo "@route $hn $(nsenter -t $p -n ip route show default 2>/dev/null | head -1)"
done
for n in ${names.join(' ')}; do case "$found" in *" $n "*) ;; *) echo "@none $n";; esac; done`;
  return { id, on, cmd };
}

export interface Box {
  pid: number;
  own: string[];
  cgroup: string;
  memMax: string;
  /** 'none' when the kernel has no cpu.max (no CFS bandwidth control). */
  cpuMax: string;
  pidsMax: string;
  rootfs: string;
  /** Mounts of the host's root filesystem (9p) still visible inside: the old root was not unmounted. */
  hostfs: number;
  proc: number;
  addrs: string[];
  route: string;
}

const val = (f: Facts, id: string, t: string, name: string): string => {
  const m = new RegExp(`^@${t} ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?: (.*))?$`, 'm').exec(out(f, id));
  return (m?.[1] ?? '').trim();
};

/** The container `name` as boxProbe described it, or undefined. */
export function box(f: Facts, id: string, name: string): Box | undefined {
  const head = val(f, id, 'box', name);
  if (!head) return undefined;
  return {
    pid: Number(head) || 0,
    own: val(f, id, 'own', name).split(/\s+/).filter(Boolean),
    cgroup: val(f, id, 'cg', name),
    memMax: val(f, id, 'mem', name),
    cpuMax: val(f, id, 'cpu', name),
    pidsMax: val(f, id, 'pids', name),
    rootfs: val(f, id, 'rootfs', name),
    hostfs: Number(val(f, id, 'hostfs', name)) || 0,
    proc: Number(val(f, id, 'proc', name)) || 0,
    addrs: val(f, id, 'addr', name).split(/\s+/).filter(Boolean),
    route: val(f, id, 'route', name),
  };
}

export const ALL_NS = ['pid', 'mnt', 'uts', 'ipc', 'net'];
export const ownsAll = (b: Box | undefined): boolean => !!b && ALL_NS.every((t) => b.own.includes(t));
export const pivoted = (b: Box | undefined): boolean => !!b && b.rootfs === 'overlay' && b.hostfs === 0;
/** cpu.max is checked only where the kernel has it (TODO(feat/lab-kernel-cfs-bandwidth): always, once the lab kernel has CFS bandwidth control). */
export const cpuIs = (b: Box | undefined, want: string): boolean => !!b && (b.cpuMax === 'none' || b.cpuMax === want);
export const routedVia = (b: Box | undefined, gw: string): boolean => !!b && new RegExp(`^default via ${gw.replace(/\./g, '\\.')}\\b`).test(b.route);

// ── the lab ─────────────────────────────────────────────────────────────

const NAMES = ['hw-box', 'hw-box2'];
const MiB128 = '134217728';

const PROBES: LabProbe[] = [
  boxProbe('boxes', NAMES),
  { id: 'script', on: HOST, cmd: 'test -s /root/my-container.sh' },
  { id: 'ping1', on: HOST, cmd: 'ping -c1 -W2 10.200.0.20' },
  { id: 'ping2', on: HOST, cmd: 'ping -c1 -W2 10.200.0.21' },
  {
    id: 'left',
    on: HOST,
    // Whatever is left of hw-box2: cgroups, host mounts, directories, interfaces by name, bridge ports.
    cmd: `echo "@cg $(find /sys/fs/cgroup -maxdepth 3 -type d -name '*hw-box2*' 2>/dev/null | tr '\\n' ' ')"
echo "@mnt $(grep -c 'hw-box2' /proc/self/mountinfo)"
echo "@dir $(find /c /run /tmp /var/lib /srv -maxdepth 3 -name '*hw-box2*' 2>/dev/null | tr '\\n' ' ')"
echo "@if $(ip -o link show 2>/dev/null | awk -F': ' '{ print $2 }' | grep -E 'box2|hw2' | tr '\\n' ' ')"
echo "@ports $(ip -o link show master br-lab 2>/dev/null | wc -l)"`,
  },
];

const B = 'boxes';
const b1 = (f: Facts) => box(f, B, 'hw-box');
const b2 = (f: Facts) => box(f, B, 'hw-box2');

/** hw-box as the condition describes it (the state the second container must not break). */
const firstWhole = (f: Facts): boolean => {
  const b = b1(f);
  return ownsAll(b) && pivoted(b) && b!.memMax === MiB128 && cpuIs(b, '25000 100000') && b!.pidsMax === '32' && b!.addrs.includes('10.200.0.20/24') && routedVia(b, '10.200.0.1') && ok(f, 'ping1');
};

const say = (ru: string, en: string): Bi => bi(ru, en);

export const SCRIPT_TASKS: DeepGoal[] = [
  {
    id: 'run',
    prompt: bi(
      'Контейнер `hw-box` работает; его NSpid оканчивается на 1; отдельные пространства имён pid, mnt, uts, ipc, net; hostname `hw-box`.',
      'The container `hw-box` is running; its NSpid ends in 1; it has its own pid, mnt, uts, ipc and net namespaces; its hostname is `hw-box`.',
    ),
    reads: [B, 'script'],
    check: {
      when: (f) => ownsAll(b1(f)),
      fail: [
        { if: (f) => !ok(f, 'script'), say: say('Файла `/root/my-container.sh` пока нет или он пуст.', 'There is no `/root/my-container.sh` yet, or it is empty.') },
        {
          if: (f) => !!b1(f) && !ownsAll(b1(f)),
          say: say('Контейнер `hw-box` найден, но не во всех своих пространствах имён: нужны отдельные pid, mnt, uts, ipc и net.', 'The container `hw-box` is found, but it is not in all of its own namespaces: it needs separate pid, mnt, uts, ipc and net.'),
        },
        {
          if: (f) => !b1(f),
          say: say(
            'На машине нет процесса номер 1 отдельного пространства имён PID с именем машины `hw-box`. Начните с урока «Контейнер руками» и замените постоянные имена и числа переменными.',
            'There is no process on the machine that is number 1 of its own PID namespace with the machine name `hw-box`. Start from the lesson “A container by hand” and replace the fixed names and numbers with variables.',
          ),
        },
      ],
    },
    hints: {
      H1: bi('Начните с урока «Контейнер руками» и замените постоянные имена и числа переменными.', 'Start from the lesson “A container by hand” and replace the fixed names and numbers with variables.'),
      H2: bi('Имена интерфейсов в Linux не длиннее 15 символов; используйте короткий префикс и имя контейнера.', 'Interface names in Linux are at most 15 characters long; use a short prefix and the container’s name.'),
      H3: bi('Чтобы скрипт мог завершиться, а контейнер продолжал работать, запускайте unshare через `setsid` или с `&` и сохраняйте номер процесса в файл.', 'So that the script can finish while the container keeps running, start unshare through `setsid` or with `&`, and save the process number to a file.'),
    },
  },
  {
    id: 'root',
    prompt: bi('Корень `hw-box` — overlay без старого корня.', 'The root of `hw-box` is an overlay, with no old root left.'),
    reads: [B],
    check: {
      when: (f) => pivoted(b1(f)),
      fail: [
        { if: (f) => !!b1(f) && b1(f)!.rootfs !== 'overlay', say: say('Корень контейнера `hw-box` — не overlay: соберите его из слоёв `/lab/img/app` и `/lab/img/base`.', 'The root of `hw-box` is not an overlay: build it from the layers `/lab/img/app` and `/lab/img/base`.') },
        { if: (f) => !!b1(f) && b1(f)!.hostfs > 0, say: say('Внутри `hw-box` по-прежнему видна файловая система хоста: старый корень не отмонтирован после pivot_root.', 'The host’s filesystem is still visible inside `hw-box`: the old root was not unmounted after pivot_root.') },
      ],
    },
  },
  {
    id: 'limits',
    prompt: bi('Контрольная группа `hw-box`: memory.max 134217728, cpu.max `25000 100000`, pids.max 32.', 'The cgroup of `hw-box`: memory.max 134217728, cpu.max `25000 100000`, pids.max 32.'),
    reads: [B],
    check: {
      when: (f) => {
        const b = b1(f);
        return !!b && b.cgroup !== '/' && b.memMax === MiB128 && cpuIs(b, '25000 100000') && b.pidsMax === '32';
      },
      fail: [
        { if: (f) => !!b1(f) && (b1(f)!.cgroup === '/' || b1(f)!.cgroup === ''), say: say('Процесс `hw-box` остался в корневой контрольной группе: запишите его номер в `cgroup.procs` группы контейнера.', 'The process of `hw-box` stayed in the root cgroup: write its number into `cgroup.procs` of the container’s group.') },
      ],
    },
  },
  {
    id: 'net',
    prompt: bi('Адрес `hw-box` 10.200.0.20/24 и маршрут через мост; с хоста ping 10.200.0.20 успешен.', 'The address of `hw-box` is 10.200.0.20/24 with a route through the bridge; ping 10.200.0.20 from the host succeeds.'),
    reads: [B, 'ping1'],
    check: {
      when: (f) => !!b1(f)?.addrs.includes('10.200.0.20/24') && routedVia(b1(f), '10.200.0.1') && ok(f, 'ping1'),
      fail: [
        { if: (f) => !!b1(f) && !b1(f)!.addrs.includes('10.200.0.20/24'), say: say('В сетевом пространстве имён `hw-box` нет адреса 10.200.0.20/24.', 'There is no address 10.200.0.20/24 in the network namespace of `hw-box`.') },
        { if: (f) => !!b1(f) && !routedVia(b1(f), '10.200.0.1'), say: say('В `hw-box` нет маршрута по умолчанию через мост 10.200.0.1.', 'There is no default route through the bridge 10.200.0.1 in `hw-box`.') },
      ],
    },
  },
  {
    id: 'second',
    prompt: bi(
      'Запуск второго контейнера `hw-box2 10.200.0.21` тем же скриптом не ломает первый.',
      'Starting a second container `hw-box2 10.200.0.21` with the same script does not break the first.',
    ),
    reads: [B, 'ping1', 'ping2'],
    check: {
      when: (f) => firstWhole(f) && ownsAll(b2(f)) && !!b2(f)?.addrs.includes('10.200.0.21/24') && ok(f, 'ping2'),
      fail: [
        { if: (f) => !!b2(f) && !firstWhole(f), say: say('Контейнер `hw-box2` запущен, но `hw-box` перестал отвечать или потерял свои настройки.', 'The container `hw-box2` is running, but `hw-box` stopped answering or lost its settings.') },
      ],
    },
  },
  {
    id: 'rm',
    prompt: bi(
      'После `--rm hw-box2` от `hw-box2` не осталось процессов, cgroup, veth, точек монтирования и каталогов, а `hw-box` работает.',
      'After `--rm hw-box2` nothing is left of `hw-box2`: no processes, cgroup, veth, mount points or directories, while `hw-box` keeps running.',
    ),
    reads: [B, 'ping1', 'left'],
    after: true,
    check: {
      when: (f) => !b2(f) && firstWhole(f) && !tag(f, 'left', 'cg') && tag(f, 'left', 'mnt') === '0' && !tag(f, 'left', 'dir') && !tag(f, 'left', 'if') && Number(tag(f, 'left', 'ports')) <= 1,
      fail: [
        { if: (f) => !!b2(f), say: say('Контейнер `hw-box2` всё ещё работает.', 'The container `hw-box2` is still running.') },
        { if: (f) => !!tag(f, 'left', 'cg'), say: say('От `hw-box2` осталась контрольная группа.', 'A cgroup of `hw-box2` is left.') },
        { if: (f) => tag(f, 'left', 'mnt') !== '0', say: say('От `hw-box2` осталась точка монтирования.', 'A mount point of `hw-box2` is left.') },
        { if: (f) => !!tag(f, 'left', 'dir'), say: say('От `hw-box2` остались каталоги.', 'Directories of `hw-box2` are left.') },
        { if: (f) => !!tag(f, 'left', 'if') || Number(tag(f, 'left', 'ports')) > 1, say: say('От `hw-box2` остался конец пары veth на мосту.', 'An end of the veth pair of `hw-box2` is left on the bridge.') },
        { if: (f) => !firstWhole(f), say: say('Контейнер `hw-box` пострадал при удалении `hw-box2`.', 'The container `hw-box` was damaged when `hw-box2` was removed.') },
      ],
    },
  },
];

export const SCRIPT_LAB = deepLab({
  id: 'hw.script',
  machines: [hostMachine(bi('хост', 'the host'), BRIDGE_SETUP)],
  probes: PROBES,
  tasks: SCRIPT_TASKS,
});

/** The paragraph under «Домашние лабораторные»: it opens the first homework lab. */
const HOMEWORK = bi(
  'Самостоятельные практические задания. У каждой лабораторной есть условие, которое описывает результат, но не шаги, и проверка, которая читает состояние машины, как скрипт `check.sh`. Подсказки открываются по одной и стоят баллов; итоговая проверка показывает по пунктам, что выполнено, а что нет.',
  'Practical tasks to do on your own. Every lab has a statement that describes the result but not the steps, and a check that reads the state of the machine, like a `check.sh` script. Hints open one at a time and cost points; the final check shows item by item what is done and what is not.',
);

export const hwScript = trainerLesson({
  slug: 'hw.script',
  title: bi('Контейнер одной командой', 'A container in one command'),
  minutes: 75,
  theory: { slug: 'by-hand', title: bi('Контейнер руками', 'A container by hand') },
  intro: bi(
    `${HOMEWORK.ru}\n\nНапишите скрипт \`/root/my-container.sh\`, который одной командой \`my-container.sh <имя> <адрес> <память> <доля процессора> <процессов>\` запускает в фоне контейнер из слоёв \`/lab/img\` по образцу урока «Контейнер руками». Скрипт должен работать для любого имени и не мешать уже запущенным контейнерам. Запустите им контейнер \`hw-box\` с адресом \`10.200.0.20\`, памятью 128 МиБ, четвертью ядра процессора и не больше 32 процессов. Вторая команда, \`my-container.sh --rm <имя>\`, должна остановить контейнер и убрать за ним всё: процесс, контрольную группу, кабель, точки монтирования и каталоги.`,
    `${HOMEWORK.en}\n\nWrite a script \`/root/my-container.sh\` that, with one command \`my-container.sh <name> <address> <memory> <CPU share> <processes>\`, starts a container in the background from the layers in \`/lab/img\`, following the lesson “A container by hand”. The script must work for any name and must not get in the way of containers that are already running. Use it to start the container \`hw-box\` with the address \`10.200.0.20\`, 128 MiB of memory, a quarter of a CPU core and at most 32 processes. A second command, \`my-container.sh --rm <name>\`, must stop the container and clean up everything after it: the process, the cgroup, the cable, the mount points and the directories.`,
  ),
  sources: src([S.unshare, S.nsenter, S.pivotRoot, S.overlayfs, S.cgroupV2, S.veth], [S.unshare, S.pivotRoot, S.overlayfs, S.cgroupV2, S.ruCgroupsWiki]),
  sections: [lab('lab', SCRIPT_LAB)],
});
