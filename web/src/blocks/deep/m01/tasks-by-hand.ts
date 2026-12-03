// Tasks of lesson 9 «Контейнер руками» (text-3.ru.md, deep.by-hand · try):
// the container prior-box built step by step, without Docker, containerd and
// runc. The machine starts with br-lab and NAT (BRIDGE_SETUP, what `lab-net`
// restores). The same goals run as the steps of the theory lesson and as the
// one consolidated lab of the inline steps of deep.by-hand.
//
// The probe `box` finds the container's first process on its own (a process
// that is number 1 in its own PID namespace and has its own network and UTS
// namespaces) and reads it from the host: hostname through nsenter -u, the
// root and /proc from /proc/<pid>/mountinfo, the address and the route
// through nsenter -n, and the two pings of the final check.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, BRIDGE_SETUP, deepLab, filesProbe, hostMachine, ownNs, ownPid1, procs, psProbe, tag, type DeepGoal, type ProcInfo } from '../lab';

const CG = '/sys/fs/cgroup/prior-box';

/** The container's first process, as the shell snippet of the probe `box` finds it. */
const FIND = [
  `hn=$(readlink /proc/1/ns/net); hu=$(readlink /proc/1/ns/uts)`,
  `p=$(grep -H '^NSpid:' /proc/[0-9]*/status 2>/dev/null | awk 'NF>=3 && $NF==1 {split($1,a,"/"); print a[3]}' | while read q; do [ "$(readlink /proc/$q/ns/net)" != "$hn" ] && [ "$(readlink /proc/$q/ns/uts)" != "$hu" ] && echo $q; done | head -n 1)`,
].join('\n');

const BOX = [
  FIND,
  `echo "@pid $p"`,
  `echo "@brp $(ip -o link show veth-prior-br 2>/dev/null)"`,
  `if [ -n "$p" ]; then`,
  `  echo "@link $(nsenter -t $p -n ip -o link show veth-prior 2>/dev/null)"`,
  `  echo "@addr $(nsenter -t $p -n ip -o -4 addr 2>/dev/null | tr '\\n' ' ')"`,
  `  echo "@route $(nsenter -t $p -n ip route 2>/dev/null | tr '\\n' ';')"`,
  `  echo "@hostname $(nsenter -t $p -u hostname 2>/dev/null)"`,
  `  echo "@root $(awk '$5=="/" {print}' /proc/$p/mountinfo | tail -n 1)"`,
  `  echo "@oldroot $(awk 'index($5,"/.oldroot")==1' /proc/$p/mountinfo | wc -l)"`,
  `  echo "@proc $(awk '$5=="/proc" {for (i=7;i<=NF;i++) if ($i=="-") {print $(i+1); exit}}' /proc/$p/mountinfo)"`,
  `  ping -c1 -W2 10.200.0.10 >/dev/null 2>&1 && echo "@hping ok"`,
  `  nsenter -t $p -n ping -c1 -W2 10.200.0.1 >/dev/null 2>&1 && echo "@cping ok"`,
  `fi`,
].join('\n');

const up = (line: string) => /[<,]UP[,>]/.test(line);
const b = (f: Facts, t: string) => tag(f, 'box', t);
const lowerdir = (f: Facts) => /lowerdir=([^,\s]*)/.exec(tag(f, 'files', 'ovl'))?.[1] ?? '';
const layersOk = (f: Facts) => {
  const l = lowerdir(f);
  const app = l.indexOf('/lab/img/app');
  const base = l.indexOf('/lab/img/base');
  return app >= 0 && base > app;
};
/** The container's first process: number 1 in its own PID namespace, with its own mnt, uts, ipc and net namespaces. */
const box = (f: Facts): ProcInfo | undefined => procs(f).find((p) => ownPid1(p) && ['pid', 'mnt', 'uts', 'ipc', 'net'].every((t) => ownNs(f, p, t)));
const rootOk = (f: Facts) => /\soverlay\s/.test(b(f, 'root')) && /lowerdir=[^,\s]*\/lab\/img\/app/.test(b(f, 'root'));

export const BYHAND_TASKS: DeepGoal[] = [
  {
    id: 'rootfs',
    prompt: bi(
      'Соберите корень контейнера `prior-box` в `/c/prior/merged` на overlayfs из слоёв `/lab/img/app` и `/lab/img/base`.',
      'Build the root of the container `prior-box` in `/c/prior/merged` on overlayfs from the layers `/lab/img/app` and `/lab/img/base`.',
    ),
    reads: ['files'],
    check: {
      when: (f) => /^overlay /.test(tag(f, 'files', 'ovl')) && layersOk(f),
      fail: [
        {
          if: (f) => /^overlay /.test(tag(f, 'files', 'ovl')) && !layersOk(f),
          say: bi(
            'На `/c/prior/merged` смонтирована overlayfs, но в `lowerdir` нет обоих слоёв или они стоят не в том порядке: верхний слой `/lab/img/app` пишется первым.',
            'An overlayfs is mounted on `/c/prior/merged`, but `lowerdir` does not hold both layers or holds them in the wrong order: the upper layer `/lab/img/app` goes first.',
          ),
        },
      ],
    },
    docRef: { url: 'https://docs.kernel.org/filesystems/overlayfs.html', label: 'overlayfs' },
  },
  {
    id: 'cgroup',
    prompt: bi(
      'Создайте контрольную группу `/sys/fs/cgroup/prior-box` с лимитами: 64 МиБ памяти, половина ядра процессора и 32 процесса.',
      'Create the cgroup `/sys/fs/cgroup/prior-box` with limits: 64 MiB of memory, half a CPU core and 32 processes.',
    ),
    reads: ['files'],
    check: {
      when: (f) => tag(f, 'files', 'mem') === '67108864' && tag(f, 'files', 'pids') === '32' && tag(f, 'files', 'cpu') === '50000 100000',
    },
    hints: {
      H1: bi(
        'Это шаги урока о контрольных группах: создайте каталог группы и запишите пределы в её файлы `memory.max`, `cpu.max` и `pids.max`. Половина ядра — это 50 000 микросекунд из каждых 100 000.',
        'These are the steps of the lesson on cgroups: create the group’s directory and write the limits into its files `memory.max`, `cpu.max` and `pids.max`. Half a core is 50,000 microseconds out of every 100,000.',
      ),
      H2: bi(
        '```\nmkdir /sys/fs/cgroup/prior-box\necho 64M > /sys/fs/cgroup/prior-box/memory.max\necho "50000 100000" > /sys/fs/cgroup/prior-box/cpu.max\necho 32 > /sys/fs/cgroup/prior-box/pids.max\n```',
        '```\nmkdir /sys/fs/cgroup/prior-box\necho 64M > /sys/fs/cgroup/prior-box/memory.max\necho "50000 100000" > /sys/fs/cgroup/prior-box/cpu.max\necho 32 > /sys/fs/cgroup/prior-box/pids.max\n```',
      ),
    },
    docRef: { url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html', label: 'cgroup v2' },
  },
  {
    id: 'start',
    prompt: bi(
      'Сначала создайте канал, через который хост подаст контейнеру сигнал старта: `mkfifo /c/prior/go`. Потом запустите контейнер так, чтобы его первый процесс ждал строку из этого канала и только потом запускал оболочку. Ждать нужно потому, что хост ещё не перенёс процесс в контрольную группу и не провёл ему сеть. runc поступает так же: он создаёт процесс, держит его до команды `runc start` и только потом отпускает.',
      'First create the pipe through which the host will give the container its go-ahead: `mkfifo /c/prior/go`. Then start the container so that its first process waits for a line from this pipe and only then starts the shell. It has to wait because the host has not yet moved the process into the cgroup or wired the network to it. runc does the same: it creates the process, holds it until the command `runc start` and only then lets it go.',
    ),
    reads: ['ps'],
    check: { when: (f) => { const p = box(f); return !!p && (p.cmd.includes('/c/prior/go') || p.name === 'sleep'); } },
    hints: {
      H1: bi(
        'Нужны новые пространства имён PID, монтирования, UTS, IPC и сети. Команда `read` в оболочке остановится на чтении из канала, пока в него никто не запишет строку, а запускать `unshare` надо в фоне, чтобы терминал остался свободен.',
        'You need new PID, mount, UTS, IPC and network namespaces. The `read` command of the shell blocks on reading from the pipe until someone writes a line into it, and `unshare` has to run in the background so that the terminal stays free.',
      ),
      H2: bi(
        "```\nmkfifo /c/prior/go\nunshare --pid --fork --mount --uts --ipc --net sh -c 'read go < /c/prior/go; exec sh /c/prior/init.sh' &\n```",
        "```\nmkfifo /c/prior/go\nunshare --pid --fork --mount --uts --ipc --net sh -c 'read go < /c/prior/go; exec sh /c/prior/init.sh' &\n```",
      ),
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man1/unshare.1.html', label: 'unshare(1)' },
  },
  {
    id: 'attach',
    prompt: bi('Найдите номер процесса контейнера на хосте и перенесите его в контрольную группу `prior-box`.', 'Find the PID of the container’s process on the host and move it into the cgroup `prior-box`.'),
    reads: ['ps'],
    check: { when: (f) => box(f)?.cgroup === '/prior-box' },
    hints: {
      H1: bi(
        'Ищите процесс `sh`, который ждёт чтения из `/c/prior/go`: его номер на хосте показывает `ps` или `pgrep`. Процесс переносят в группу, записав его номер в файл `cgroup.procs` этой группы.',
        'Look for the `sh` process that waits to read from `/c/prior/go`: `ps` or `pgrep` shows its PID on the host. A process is moved into a group by writing its PID into that group’s `cgroup.procs` file.',
      ),
      H2: bi(
        "```\nPID=$(pgrep -f 'read go < /c/prior/go' | tail -n 1)\necho $PID > /sys/fs/cgroup/prior-box/cgroup.procs\n```",
        "```\nPID=$(pgrep -f 'read go < /c/prior/go' | tail -n 1)\necho $PID > /sys/fs/cgroup/prior-box/cgroup.procs\n```",
      ),
    },
  },
  {
    id: 'wire',
    prompt: bi(
      'Создайте пару veth `veth-prior` и `veth-prior-br`, подключите `veth-prior-br` к мосту, а `veth-prior` перенесите в сетевое пространство имён процесса контейнера командой `ip link set veth-prior netns <номер процесса>`.',
      'Create the veth pair `veth-prior` and `veth-prior-br`, attach `veth-prior-br` to the bridge, and move `veth-prior` into the network namespace of the container’s process with `ip link set veth-prior netns <PID>`.',
    ),
    reads: ['box'],
    check: {
      when: (f) => b(f, 'link').includes('veth-prior') && /master br-lab/.test(b(f, 'brp')) && up(b(f, 'brp')),
      fail: [
        { if: (f) => /master br-lab/.test(b(f, 'brp')) && !up(b(f, 'brp')), say: bi('Конец `veth-prior-br` подключён к мосту, но выключен.', 'The end `veth-prior-br` is attached to the bridge but is down.') },
        { if: (f) => !!b(f, 'brp') && !/master br-lab/.test(b(f, 'brp')), say: bi('Конец `veth-prior-br` не подключён к мосту `br-lab`.', 'The end `veth-prior-br` is not attached to the bridge `br-lab`.') },
      ],
    },
  },
  {
    id: 'init',
    prompt: bi(
      'Напишите скрипт `/c/prior/init.sh`, который выполнится внутри контейнера: смонтирует новый корень на себя, сменит корень через pivot_root, отмонтирует старый, смонтирует `/proc`, задаст имя `prior-box`, настроит адрес `10.200.0.10/24` и маршрут через `10.200.0.1` и запустит `sleep 100000`. Затем запишите строку в канал `/c/prior/go`, чтобы контейнер продолжил.',
      'Write the script `/c/prior/init.sh` that will run inside the container: it bind-mounts the new root onto itself, switches the root with pivot_root, unmounts the old one, mounts `/proc`, sets the name `prior-box`, configures the address `10.200.0.10/24` and the route via `10.200.0.1`, and starts `sleep 100000`. Then write a line into the pipe `/c/prior/go` so that the container goes on.',
    ),
    reads: ['ps', 'box'],
    check: {
      when: (f) => {
        const p = box(f);
        return (
          !!p &&
          b(f, 'hostname') === 'prior-box' &&
          rootOk(f) &&
          b(f, 'oldroot') === '0' &&
          b(f, 'proc') === 'proc' &&
          p.cgroup === '/prior-box' &&
          /10\.200\.0\.10\/24/.test(b(f, 'addr')) &&
          /default via 10\.200\.0\.1\b/.test(b(f, 'route')) &&
          b(f, 'hping') === 'ok' &&
          b(f, 'cping') === 'ok'
        );
      },
      fail: [
        { if: (f) => !!box(f) && box(f)!.name !== 'sleep' && !!box(f)!.cmd.includes('/c/prior/go'), say: bi('Контейнер всё ещё ждёт строку в канале `/c/prior/go`.', 'The container is still waiting for a line in the pipe `/c/prior/go`.') },
        { if: (f) => !!box(f) && b(f, 'hostname') !== 'prior-box', say: bi('Имя машины в контейнере не `prior-box`.', 'The hostname in the container is not `prior-box`.') },
        { if: (f) => !!box(f) && !rootOk(f), say: bi('Корень процесса контейнера — не overlayfs из `/c/prior/merged`: pivot_root не выполнился.', 'The root of the container’s process is not the overlayfs from `/c/prior/merged`: pivot_root did not run.') },
        { if: (f) => !!box(f) && b(f, 'oldroot') !== '0', say: bi('Старый корень `/.oldroot` всё ещё смонтирован внутри контейнера.', 'The old root `/.oldroot` is still mounted inside the container.') },
        { if: (f) => !!box(f) && b(f, 'proc') !== 'proc', say: bi('В пространстве монтирования контейнера не смонтирован `/proc`.', '`/proc` is not mounted in the container’s mount namespace.') },
        { if: (f) => !!box(f) && box(f)!.cgroup !== '/prior-box', say: bi('Процесс контейнера не в контрольной группе `prior-box`.', 'The container’s process is not in the cgroup `prior-box`.') },
        { if: (f) => !!box(f) && !/default via 10\.200\.0\.1\b/.test(b(f, 'route')), say: bi('В сетевом пространстве контейнера нет адреса `10.200.0.10/24` или маршрута по умолчанию через `10.200.0.1`.', 'The container’s network namespace has no address `10.200.0.10/24` or no default route via `10.200.0.1`.') },
      ],
    },
    hints: {
      H1: bi('Это шаги из уроков о корне и о сети, записанные подряд в одном файле.', 'These are the steps from the lessons on the root and on the network, written one after another in one file.'),
      H2: bi(
        '```\nset -e\nmount --make-rprivate /\nmount --bind /c/prior/merged /c/prior/merged\nmkdir -p /c/prior/merged/.oldroot\ncd /c/prior/merged\npivot_root . .oldroot\ncd /\numount -l /.oldroot\nmount -t proc proc /proc\nhostname prior-box\nip link set lo up\nip addr add 10.200.0.10/24 dev veth-prior\nip link set veth-prior up\nip route add default via 10.200.0.1\nexec sleep 100000\n```',
        '```\nset -e\nmount --make-rprivate /\nmount --bind /c/prior/merged /c/prior/merged\nmkdir -p /c/prior/merged/.oldroot\ncd /c/prior/merged\npivot_root . .oldroot\ncd /\numount -l /.oldroot\nmount -t proc proc /proc\nhostname prior-box\nip link set lo up\nip addr add 10.200.0.10/24 dev veth-prior\nip link set veth-prior up\nip route add default via 10.200.0.1\nexec sleep 100000\n```',
      ),
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man2/pivot_root.2.html', label: 'pivot_root(2)' },
  },
  {
    id: 'inspect',
    prompt: bi(
      'Посмотрите на свой контейнер с хоста так же, как в первом уроке смотрели на контейнер с веб-сервером: `NSpid`, `lsns -p`, `/proc/<номер>/cgroup`, `nsenter --target <номер> --net ip addr`.',
      'Look at your container from the host the same way you looked at the container with the web server in the first lesson: `NSpid`, `lsns -p`, `/proc/<PID>/cgroup`, `nsenter --target <PID> --net ip addr`.',
    ),
    reads: ['ps'],
    term: true,
    check: {
      when: (f) => {
        const p = box(f);
        return !!p && anyOut(f, new RegExp(`NSpid:\\s+${p.pid}\\s+1\\b`)) && anyOut(f, /\bNS\s+TYPE\b/) && anyOut(f, /^0::\/prior-box\s*$/m) && anyOut(f, /inet 10\.200\.0\.10\/24/);
      },
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man8/lsns.8.html', label: 'lsns(8)' },
  },
];

export const BYHAND_LAB = deepLab({
  id: 'by-hand',
  machines: [hostMachine(bi('хост', 'the host'), BRIDGE_SETUP)],
  probes: [
    psProbe('ps', 'sleep|sh|ash|unshare'),
    // The control group's limits and the mount on /c/prior/merged as /proc/mounts shows it.
    (({ id, on, cmd }) => ({ id, on, cmd: `${cmd}\necho "@ovl $(awk '$2 == "/c/prior/merged"' /proc/mounts | tail -n 1)"` }))(
      filesProbe('files', { mem: `${CG}/memory.max`, cpu: `${CG}/cpu.max`, pids: `${CG}/pids.max` }),
    ),
    { id: 'box', on: 'host', cmd: BOX },
  ],
  tasks: BYHAND_TASKS,
});
