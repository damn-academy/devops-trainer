// Words of deep.d.ns-types. Row cards with `src` are quoted from the lead's
// entities.ru.md; the cells of the "separates" and "Kubernetes" columns repeat
// the lead's table in text-1.ru.md (lesson deep.ns, section kinds). The rest
// of the Russian is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

export const COLS = ['type', 'what', 'inside', 'outside', 'unshare', 'flag', 'k8s'] as const;
export const ROWS = ['pid', 'net', 'mnt', 'uts', 'ipc', 'user', 'cgroup', 'time'] as const;

type Row = (typeof ROWS)[number];
const b = (ru: string, en: string): Bi => ({ ru, en });

const SRC = 'Восемь видов пространств имён';

/** The row heads: name, the entity paragraph, the cells. */
const DATA: Record<Row, { name: string; what: Bi; cells: { what: Bi; inside: Bi | string; outside: Bi | string; unshare: string; flag: string; k8s: Bi } }> = {
  pid: {
    name: 'PID',
    what: b('PID отделяет нумерацию процессов. Первый процесс внутри получает номер 1, и процессы внутри видят только себя и своих потомков.', 'PID separates process numbering. The first process inside gets number 1, and processes inside see only themselves and their descendants.'),
    cells: {
      what: b('нумерацию процессов, свой процесс номер 1', 'process numbering, its own process 1'),
      inside: b('ps: свои процессы, главный под номером 1', 'ps: its own processes, the main one is 1'),
      outside: b('тот же процесс под номером 10872 (NSpid: 10872 1)', 'the same process as 10872 (NSpid: 10872 1)'),
      unshare: '--pid --fork',
      flag: 'CLONE_NEWPID',
      k8s: b('своё у каждого контейнера пода', 'its own for each container of a pod'),
    },
  },
  net: {
    name: 'NET',
    what: b('NET отделяет весь сетевой стек: интерфейсы, адреса, маршруты, правила межсетевого экрана, таблицу отслеживания соединений, открытые порты. Новое сетевое пространство пустое, в нём есть только выключенный интерфейс `lo`.', 'NET separates the whole network stack: interfaces, addresses, routes, firewall rules, the connection tracking table, open ports. A new network namespace is empty: it has only the `lo` interface, and it is down.'),
    cells: {
      what: b('сетевые интерфейсы, адреса, маршруты, правила iptables, сокеты', 'network interfaces, addresses, routes, iptables rules, sockets'),
      inside: b('ip link: lo и eth0 контейнера', 'ip link: lo and the container’s eth0'),
      outside: b('второй конец пары veth, например veth3f2a', 'the other end of the veth pair, e.g. veth3f2a'),
      unshare: '--net',
      flag: 'CLONE_NEWNET',
      k8s: b('одно на весь под', 'one for the whole pod'),
    },
  },
  mnt: {
    name: 'MNT',
    what: b('MNT (mount) отделяет дерево монтирования, то есть список того, какая файловая система к какому каталогу подключена. Это первое пространство имён в истории Linux, поэтому флаг `clone` у него называется `CLONE_NEWNS`, без названия типа.', 'MNT (mount) separates the mount tree: the list of which file system is attached to which directory. It was the first namespace in Linux history, so its `clone` flag is simply `CLONE_NEWNS`.'),
    cells: {
      what: b('дерево точек монтирования', 'the tree of mount points'),
      inside: b('корень из слоёв образа, свой /proc', 'a root made of image layers, its own /proc'),
      outside: b('overlay, смонтированный в каталог merged', 'an overlay mounted on a merged directory'),
      unshare: '--mount',
      flag: 'CLONE_NEWNS',
      k8s: b('своё у каждого контейнера', 'its own for each container'),
    },
  },
  uts: {
    name: 'UTS',
    what: b('UTS отделяет имя машины. Внутри можно выполнить `hostname web-1`, и хост своего имени не поменяет. Название пришло из старой структуры ядра UNIX Time-sharing System, которая хранила имя машины.', 'UTS separates the machine name. Inside you can run `hostname web-1`, and the host keeps its own name. The name comes from an old UNIX kernel structure, UNIX Time-sharing System, that held the machine name.'),
    cells: {
      what: b('имя машины и имя домена', 'the host name and the domain name'),
      inside: 'hostname: web-1',
      outside: 'hostname: node-1',
      unshare: '--uts',
      flag: 'CLONE_NEWUTS',
      k8s: b('одно на весь под', 'one for the whole pod'),
    },
  },
  ipc: {
    name: 'IPC',
    what: b('IPC отделяет средства обмена между процессами в стиле System V: общую память, очереди сообщений и семафоры. Без этого контейнер мог бы прочитать сегмент общей памяти, созданный программой на хосте. Объекты IPC показывает команда `ipcs`, создаёт `ipcmk`.', 'IPC separates System V style inter-process communication: shared memory, message queues and semaphores. Without it a container could read a shared memory segment created by a program on the host. `ipcs` lists IPC objects, `ipcmk` creates them.'),
    cells: {
      what: b('общую память и очереди сообщений System V и POSIX', 'System V and POSIX shared memory and message queues'),
      inside: b('ipcs: только свои объекты', 'ipcs: only its own objects'),
      outside: b('ipcs: объекты хоста, без объектов контейнера', 'ipcs: the host’s objects, none of the container’s'),
      unshare: '--ipc',
      flag: 'CLONE_NEWIPC',
      k8s: b('одно на весь под', 'one for the whole pod'),
    },
  },
  user: {
    name: 'USER',
    what: b('USER отделяет номера пользователей и групп и полномочия. Процесс может быть пользователем 0, то есть root, внутри и обычным пользователем 100000 снаружи.', 'USER separates user and group numbers and capabilities. A process can be user 0, root, inside and an ordinary user 100000 outside.'),
    cells: {
      what: b('номера пользователей и групп: root внутри без прав root снаружи', 'user and group ids: root inside without root rights outside'),
      inside: 'id: uid=0(root)',
      outside: b('ps: пользователь 100000', 'ps: user 100000'),
      unshare: '--user',
      flag: 'CLONE_NEWUSER',
      k8s: b('включается настройкой hostUsers: false', 'turned on with hostUsers: false'),
    },
  },
  cgroup: {
    name: 'CGROUP',
    what: b('CGROUP отделяет вид дерева контрольных групп: процесс видит свою группу как корень `/` и не знает её настоящего пути на хосте.', 'CGROUP separates the view of the control group tree: the process sees its own group as the root `/` and does not know its real path on the host.'),
    cells: {
      what: b('видимый корень дерева контрольных групп', 'the visible root of the control group tree'),
      inside: '/proc/self/cgroup: 0::/',
      outside: '0::/kubepods.slice/…',
      unshare: '--cgroup',
      flag: 'CLONE_NEWCGROUP',
      k8s: b('своё у контейнера', 'its own for a container'),
    },
  },
  time: {
    name: 'TIME',
    what: b('TIME отделяет показания двух системных часов, которые считают время от загрузки машины. Обычные настенные часы оно не отделяет, поэтому дата и время в контейнере всегда те же, что на хосте.', 'TIME separates the readings of the two system clocks that count time since boot. It does not separate the ordinary wall clock, so the date and time in a container are always those of the host.'),
    cells: {
      what: b('смещение часов MONOTONIC и BOOTTIME', 'the offset of the MONOTONIC and BOOTTIME clocks'),
      inside: b('uptime со своим сдвигом', 'uptime with its own offset'),
      outside: b('время с загрузки машины без сдвига', 'time since boot without the offset'),
      unshare: '--time',
      flag: 'CLONE_NEWTIME',
      k8s: b('не используется', 'not used'),
    },
  },
};

export const text: Record<string, ItemText> = {
  'col.type': {
    label: b('Пространство имён', 'Namespace'),
    what: b('Тип пространства имён. Каждый процесс в системе состоит ровно в одном пространстве имён каждого типа.', 'The namespace type. Every process on the system is in exactly one namespace of each type.'),
    who: b('Типы определяет ядро; список всех пространств машины выводит lsns.', 'The kernel defines the types; lsns lists every namespace on the machine.'),
    see: ['man 7 namespaces', 'lsns'],
  },
  'col.what': {
    label: b('Что отделяет', 'What it separates'),
    what: b('Какую системную таблицу ядро ведёт отдельной копией для процессов этого пространства.', 'Which system table the kernel keeps as a separate copy for the processes of this namespace.'),
    who: b('Ядро ведёт копию, пока в пространстве есть процессы или на него есть ссылка.', 'The kernel keeps the copy while the namespace has processes or something refers to it.'),
    see: ['man 7 namespaces'],
  },
  'col.inside': {
    label: b('Что видно внутри', 'Seen inside'),
    what: b('Что покажет команда, выполненная процессом внутри контейнера.', 'What a command shows when a process inside the container runs it.'),
    who: b('Ядро отвечает процессу из той копии, в которой он состоит.', 'The kernel answers the process from the copy it is in.'),
    see: ['docker exec web hostname', 'docker exec web ps'],
  },
  'col.outside': {
    label: b('Что видно с хоста', 'Seen from the host'),
    what: b('Что видно о том же процессе из пространств имён хоста.', 'What the host’s namespaces show about the same process.'),
    who: b('Ядро отвечает процессу хоста из копии хоста.', 'The kernel answers a host process from the host’s copy.'),
    see: ['grep NSpid /proc/10872/status', 'nsenter --target 10872 --net ip addr'],
  },
  'col.unshare': {
    label: b('Опция unshare', 'unshare option'),
    what: b('Опция команды `unshare` из пакета util-linux, которая создаёт пространство этого типа и запускает в нём программу.', 'The option of the util-linux `unshare` command that creates a namespace of this type and runs a program in it.'),
    who: b('Команду запускает администратор; контейнерные среды делают тот же системный вызов сами.', 'An administrator runs the command; container runtimes make the same system call themselves.'),
    see: ['man 1 unshare', 'unshare --uts sh'],
  },
  'col.flag': {
    label: b('Флаг clone и unshare', 'clone and unshare flag'),
    what: b('Флаг системных вызовов `clone` и `unshare`, по которому ядро создаёт новое пространство этого типа.', 'The flag of the `clone` and `unshare` system calls that makes the kernel create a new namespace of this type.'),
    who: b('Его передаёт ядру runc при запуске контейнера или команда unshare.', 'runc passes it to the kernel when a container starts, or the unshare command does.'),
    see: ['man 2 clone', 'man 2 unshare', 'strace -f -e trace=clone,unshare unshare --uts true'],
  },
  'col.k8s': {
    label: b('Как в Kubernetes', 'In Kubernetes'),
    what: b('Что делают с этим пространством kubelet и контейнерная среда, когда запускают под.', 'What kubelet and the container runtime do with this namespace when they start a pod.'),
    who: b('kubelet через CRI просит containerd, а containerd поручает runc.', 'kubelet asks containerd over CRI, and containerd hands the work to runc.'),
    see: ['crictl inspectp <pod-id>', 'kubectl get pod <pod> -o yaml'],
  },
};

for (const row of ROWS) {
  const d = DATA[row];
  text[`row.${row}`] = {
    label: d.name,
    src: SRC,
    what: d.what,
    who: b(`Ядро по вызову clone или unshare с флагом ${d.cells.flag}; для контейнера это делает runc.`, `The kernel, on clone or unshare with ${d.cells.flag}; for a container runc does it.`),
    see: [`lsns -t ${row}`, `readlink /proc/self/ns/${row}`],
  };
  for (const col of COLS.slice(1)) text[`${row}.${col}`] = { label: d.cells[col as keyof typeof d.cells], cardOf: `row.${row}` };
}
