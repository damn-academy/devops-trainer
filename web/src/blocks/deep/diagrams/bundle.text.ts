// Words of deep.d.bundle. Russian texts marked `src` are quoted from the lead's
// entities.ru.md or lesson text (text-3.ru.md); the rest is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

type Row = { field: string; fieldWhat: Bi; mech: Bi; mechWhat: Bi; mechSrc?: string; value: Bi | string; see: string[]; who?: Bi };

const RUNC_WHO: Bi = { ru: 'runc при запуске контейнера, по этому разделу config.json.', en: 'runc, when it starts the container, from this section of config.json.' };

const ROW: Record<string, Row> = {
  args: {
    field: 'process.args, env, cwd',
    fieldWhat: { ru: 'Программа первого процесса с аргументами, переменные окружения и рабочий каталог. По ним runc запускает первый процесс.', en: 'The first process’s program and arguments, environment variables and working directory. runc starts the first process from them.' },
    mech: { ru: 'execve(): первый процесс контейнера', en: 'execve(): the container’s first process' },
    mechWhat: { ru: 'Системный вызов, который заменяет программу процесса другой. Процесс runc init, подготовив среду, вызывает execve с программой из process.args и становится процессом контейнера.', en: 'The system call that replaces a process’s program with another. Having prepared the environment, the runc init process calls execve with the program from process.args and becomes the container process.' },
    value: '"args": ["sh"], "cwd": "/"',
    see: ['cat /proc/<pid>/cmdline', 'cat /proc/<pid>/environ'],
  },
  user: {
    field: 'process.user',
    fieldWhat: { ru: 'Номера пользователя и группы, от имени которых работает первый процесс.', en: 'The user and group ids the first process runs as.' },
    mech: { ru: 'setgid(), setuid(): пользователь процесса', en: 'setgid(), setuid(): the process user' },
    mechWhat: { ru: 'Системные вызовы, которыми процесс меняет свои номера пользователя и группы перед запуском программы.', en: 'The system calls a process uses to change its user and group ids before it starts the program.' },
    value: '"uid": 0, "gid": 0',
    see: ['grep -E "Uid|Gid" /proc/<pid>/status'],
  },
  terminal: {
    field: 'process.terminal',
    fieldWhat: { ru: 'Нужен ли процессу терминал. В уроке его отключают, чтобы контейнер работал в фоне.', en: 'Whether the process gets a terminal. In the lesson it is turned off so the container runs in the background.' },
    mech: { ru: 'псевдотерминал /dev/pts/0', en: 'pseudo-terminal /dev/pts/0' },
    mechWhat: { ru: 'Пара устройств, которая изображает терминал: программа пишет в один конец, а runc или shim читают другой и передают пользователю.', en: 'A pair of devices that acts as a terminal: the program writes to one end, and runc or the shim reads the other and passes it to the user.' },
    value: '"terminal": true',
    see: ['ls -l /proc/<pid>/fd/0'],
  },
  caps: {
    field: 'process.capabilities',
    fieldWhat: { ru: 'Списки полномочий для наборов bounding, permitted, effective, inheritable и ambient. Runc урезает по ним полномочия первого процесса.', en: 'Capability lists for the bounding, permitted, effective, inheritable and ambient sets. runc trims the first process’s capabilities to them.' },
    mech: { ru: 'capset(): CapBnd, CapPrm, CapEff', en: 'capset(): CapBnd, CapPrm, CapEff' },
    mechSrc: 'Полномочия (capabilities)',
    mechWhat: { ru: 'У процесса несколько наборов полномочий: ограничивающий (`bounding`) задаёт потолок, разрешённый (`permitted`) — что процесс может включить, действующий (`effective`) — что включено сейчас. Наборы видны в строках `Cap*` файла `/proc/<номер>/status`, а расшифровывает их `capsh --decode`.', en: 'A process has several capability sets: `bounding` sets the ceiling, `permitted` is what the process may turn on, `effective` is what is on right now. The sets appear in the `Cap*` lines of `/proc/<pid>/status`, and `capsh --decode` decodes them.' },
    value: 'AUDIT_WRITE, KILL, NET_BIND_SERVICE',
    see: ['grep Cap /proc/<pid>/status', 'capsh --decode=00000000a80425fb'],
  },
  nnp: {
    field: 'process.noNewPrivileges',
    fieldWhat: { ru: 'Включить ли флаг no_new_privs у первого процесса.', en: 'Whether to set the no_new_privs flag on the first process.' },
    mech: { ru: 'prctl(PR_SET_NO_NEW_PRIVS)', en: 'prctl(PR_SET_NO_NEW_PRIVS)' },
    mechSrc: 'no_new_privs',
    mechWhat: { ru: 'Флаг `no_new_privs` запрещает процессу и всем его потомкам получать новые права при запуске программ. С ним не действуют программы с битом setuid, например `sudo` или `su`, и полномочия, записанные на файлах. Флаг можно только включить, выключить его нельзя.', en: 'The `no_new_privs` flag forbids a process and all its descendants to gain new privileges when they run programs. With it, setuid programs such as `sudo` or `su` and file capabilities have no effect. The flag can only be turned on, never off.' },
    value: '"noNewPrivileges": true',
    see: ['grep NoNewPrivs /proc/<pid>/status'],
  },
  rlimits: {
    field: 'process.rlimits',
    fieldWhat: { ru: 'Пределы ресурсов одного процесса, например число открытых файлов.', en: 'Per-process resource limits, such as the number of open files.' },
    mech: { ru: 'setrlimit(): RLIMIT_NOFILE', en: 'setrlimit(): RLIMIT_NOFILE' },
    mechWhat: { ru: 'Старый механизм пределов, который действует на каждый процесс отдельно, а не на группу, как контрольные группы.', en: 'An old limit mechanism that applies to each process separately, not to a group as control groups do.' },
    value: 'RLIMIT_NOFILE 1024',
    see: ['cat /proc/<pid>/limits', 'prlimit -p <pid>'],
  },
  root: {
    field: 'root.path, root.readonly',
    fieldWhat: { ru: 'Каталог корня внутри бандла и нужно ли смонтировать его только для чтения. Runc меняет корень.', en: 'The root directory inside the bundle and whether to mount it read-only. runc changes the root to it.' },
    mech: { ru: 'pivot_root(), корень только для чтения', en: 'pivot_root(), a read-only root' },
    mechSrc: 'chroot и pivot_root',
    mechWhat: { ru: 'Вызов `pivot_root` действует иначе: он меняет корень всего пространства монтирования, а старый корень переносит в подкаталог нового, например `/.old`. После этого старый корень отключают командой `umount -l /.old`, и в пространстве контейнера от файловой системы хоста не остаётся ни одной точки монтирования.', en: 'The `pivot_root` call works differently: it changes the root of the whole mount namespace and moves the old root into a subdirectory of the new one, for example `/.old`. Then the old root is detached with `umount -l /.old`, and not a single mount of the host file system is left in the container’s namespace.' },
    value: '"path": "rootfs", "readonly": true',
    see: ['ls -l /proc/<pid>/root', 'cat /proc/<pid>/mountinfo'],
  },
  hostname: {
    field: 'hostname',
    fieldWhat: { ru: 'Имя машины внутри контейнера. Runc задаёт имя машины.', en: 'The machine name inside the container. runc sets it.' },
    mech: { ru: 'sethostname() в своём UTS', en: 'sethostname() in its own UTS' },
    mechSrc: 'Восемь видов пространств имён',
    mechWhat: { ru: 'UTS отделяет имя машины. Внутри можно выполнить `hostname web-1`, и хост своего имени не поменяет.', en: 'UTS separates the machine name. Inside you can run `hostname web-1`, and the host keeps its own name.' },
    value: '"hostname": "runc"',
    see: ['nsenter --target <pid> --uts hostname'],
  },
  mounts: {
    field: 'mounts',
    fieldWhat: { ru: 'Список монтирований внутри контейнера. Runc монтирует `/proc`, `/dev`, `/sys`, tmpfs.', en: 'The list of mounts inside the container. runc mounts `/proc`, `/dev`, `/sys` and tmpfs.' },
    mech: { ru: 'mount(): proc, tmpfs, devpts, sysfs', en: 'mount(): proc, tmpfs, devpts, sysfs' },
    mechSrc: 'Точка монтирования и дерево монтирования',
    mechWhat: { ru: 'Точка монтирования — это каталог, к которому подключена файловая система: раздел диска, сетевой ресурс, виртуальная файловая система вроде `/proc` или отдельный каталог, подключённый в другое место (bind mount). Все такие подключения вместе образуют дерево монтирования, которое ядро хранит для каждого пространства MNT отдельно.', en: 'A mount point is a directory with a file system attached: a disk partition, a network share, a virtual file system such as `/proc`, or a directory attached somewhere else (a bind mount). Together they form the mount tree, which the kernel keeps separately for every MNT namespace.' },
    value: '/proc, /dev, /dev/pts, /sys',
    see: ['nsenter --target <pid> --mount findmnt'],
  },
  ns: {
    field: 'linux.namespaces',
    fieldWhat: { ru: 'Какие пространства имён создать или к каким уже существующим присоединиться (поле path). Runc создаёт пространства имён.', en: 'Which namespaces to create, or which existing ones to join (the path field). runc creates the namespaces.' },
    mech: { ru: 'clone(), unshare(), setns()', en: 'clone(), unshare(), setns()' },
    mechSrc: 'Пространство имён',
    mechWhat: { ru: 'Пространство имён (namespace) — это отдельная копия одного вида системных ресурсов, которую ядро показывает группе процессов. Процессы внутри видят только эту копию и не знают, что за её пределами есть другие.', en: 'A namespace is a separate copy of one kind of system resource that the kernel shows to a group of processes. Processes inside see only this copy and do not know there are others.' },
    value: 'pid, network, ipc, uts, mount, cgroup',
    see: ['lsns -p <pid>'],
  },
  uidmap: {
    field: 'linux.uidMappings, gidMappings',
    fieldWhat: { ru: 'Отображение номеров пользователей и групп, если в linux.namespaces есть пространство user. Команда runc spec без ключа --rootless этих полей не пишет.', en: 'The user and group id mapping, used when linux.namespaces includes a user namespace. runc spec without --rootless does not write these fields.' },
    mech: { ru: 'запись в /proc/<pid>/uid_map, gid_map', en: 'writes /proc/<pid>/uid_map, gid_map' },
    mechSrc: 'Пространство имён USER и uid_map',
    mechWhat: { ru: 'Пространство имён USER позволяет процессу быть root внутри и обычным пользователем снаружи. Соответствие задаётся в файле `/proc/<номер>/uid_map` тремя числами: начальный номер внутри, начальный номер снаружи и длина диапазона. Строка `0 100000 65536` значит, что номера 0–65535 внутри — это 100000–165535 на хосте.', en: 'The USER namespace lets a process be root inside and an ordinary user outside. The mapping is set in `/proc/<pid>/uid_map` with three numbers: the first id inside, the first id outside and the length of the range. The line `0 100000 65536` means ids 0–65535 inside are 100000–165535 on the host.' },
    value: 'hostID 100000, size 65536',
    see: ['cat /proc/<pid>/uid_map'],
  },
  resources: {
    field: 'linux.resources',
    fieldWhat: { ru: 'Лимиты контрольной группы контейнера. Runc пишет лимиты в файлы контрольной группы.', en: 'The limits of the container’s control group. runc writes them into the control group files.' },
    mech: { ru: 'файлы cgroup: memory.max, cpu.max, pids.max', en: 'cgroup files: memory.max, cpu.max, pids.max' },
    mechSrc: 'Контрольная группа',
    mechWhat: { ru: 'Контрольная группа (cgroup) — это набор процессов, у которого ядро считает и ограничивает потребление ресурсов: памяти, процессорного времени, числа процессов, операций с диском. Группы образуют дерево; ограничение родителя действует на всех потомков вместе.', en: 'A control group (cgroup) is a set of processes whose resource use the kernel counts and limits: memory, CPU time, the number of processes, disk operations. Groups form a tree; a parent’s limit applies to all its descendants together.' },
    value: '"memory": {"limit": 67108864}',
    see: ['cat /proc/<pid>/cgroup', 'cat /sys/fs/cgroup/<path>/memory.max'],
  },
  seccomp: {
    field: 'linux.seccomp',
    fieldWhat: { ru: 'Профиль фильтра системных вызовов. Команда runc spec его не пишет, а Docker и containerd добавляют свой профиль по умолчанию.', en: 'The system call filter profile. runc spec does not write one; Docker and containerd add their default profile.' },
    mech: { ru: 'seccomp(): фильтр системных вызовов', en: 'seccomp(): a system call filter' },
    mechSrc: 'seccomp',
    mechWhat: { ru: 'Seccomp — фильтр системных вызовов. Процесс устанавливает список правил, и ядро проверяет по нему каждый вызов: разрешить, вернуть ошибку или убить процесс. Профиль Docker по умолчанию запрещает больше сорока вызовов, которые контейнеру не нужны и опасны, например `kexec_load` или `reboot`.', en: 'Seccomp is a system call filter. A process installs a list of rules, and the kernel checks every call against it: allow, return an error, or kill the process. Docker’s default profile forbids more than forty calls a container does not need and that are dangerous, such as `kexec_load` or `reboot`.' },
    value: 'defaultAction: SCMP_ACT_ERRNO',
    see: ['grep Seccomp /proc/<pid>/status'],
  },
  masked: {
    field: 'linux.maskedPaths, readonlyPaths',
    fieldWhat: { ru: 'Пути, которые runc прячет, и пути, которые делает доступными только для чтения.', en: 'Paths runc hides, and paths it makes read-only.' },
    mech: { ru: '/dev/null поверх /proc/kcore, /proc/sys ro', en: '/dev/null over /proc/kcore, /proc/sys ro' },
    mechSrc: 'text-3.ru.md: Урок 8, lsm',
    mechWhat: { ru: 'Кроме того, runc скрывает и делает доступными только для чтения опасные пути: монтирует пустые файлы поверх `/proc/kcore`, `/proc/keys`, `/proc/timer_list` и других, через которые можно прочитать память ядра или сведения о хосте, а `/proc/sys` и `/sys` монтирует только для чтения.', en: 'runc also hides dangerous paths and makes others read-only: it mounts empty files over `/proc/kcore`, `/proc/keys`, `/proc/timer_list` and others that could reveal kernel memory or host details, and mounts `/proc/sys` and `/sys` read-only.' },
    value: '/proc/kcore, /proc/keys, /proc/sys',
    see: ['nsenter --target <pid> --mount findmnt /proc/kcore'],
  },
};

export const text: Record<string, ItemText> = {
  bundleDir: {
    label: { ru: 'Бандл /lab/bundle/', en: 'Bundle /lab/bundle/' },
    src: 'OCI и бандл',
    what: {
      ru: 'Бандл — это то, что получает runc: каталог с файлом `config.json` и подкаталогом `rootfs`, в котором лежит корень контейнера. В `config.json` перечислено всё, что вы в этом модуле делаете руками. Шаблон создаёт команда `runc spec`.',
      en: 'The bundle is what runc receives: a directory with a `config.json` file and a `rootfs` subdirectory holding the container root. `config.json` lists everything you do by hand in this module. `runc spec` writes a template.',
    },
    who: { ru: 'containerd собирает бандл сам; в уроке его готовите вы командой runc spec.', en: 'containerd prepares the bundle itself; in the lesson you make it with runc spec.' },
    see: ['ls /lab/bundle', 'runc spec'],
  },
  rootfs: {
    label: 'rootfs/',
    what: { ru: 'Каталог с файлами корня контейнера. Runc делает его корнем вызовом pivot_root; у containerd здесь смонтирован overlay из слоёв образа.', en: 'The directory with the container’s root files. runc makes it the root with pivot_root; with containerd an overlay of image layers is mounted here.' },
    who: { ru: 'containerd монтирует его из слоёв; в уроке он уже лежит в /lab/bundle.', en: 'containerd mounts it from the layers; in the lesson it is already in /lab/bundle.' },
    see: ['ls /lab/bundle/rootfs', 'findmnt -t overlay'],
  },
  config: {
    label: 'config.json',
    src: 'text-3.ru.md: Урок 7, oci',
    what: { ru: 'На вход runc получает бандл: каталог с корнем контейнера и файлом `config.json`. В этом файле записано всё, что вы делали в предыдущих уроках руками. Команда `runc spec` создаёт пример такого файла, и его поля прямо соответствуют командам.', en: 'runc takes a bundle as input: a directory with the container root and a `config.json` file. That file holds everything you did by hand in the previous lessons. `runc spec` writes a sample, and its fields map directly to commands.' },
    who: { ru: 'containerd пишет его по образу и настройкам контейнера; в уроке — runc spec.', en: 'containerd writes it from the image and the container settings; in the lesson, runc spec.' },
    see: ["jq 'keys' /lab/bundle/config.json", "jq '.linux' /lab/bundle/config.json"],
  },
  kernel: {
    label: { ru: 'Что runc настраивает в ядре', en: 'What runc sets up in the kernel' },
    what: { ru: 'Механизмы ядра, которые runc включает по разделам config.json. Каждый из них вы уже настраивали в модуле руками, кроме полномочий и seccomp.', en: 'The kernel mechanisms runc turns on from the sections of config.json. You have set up each of them by hand in this module, except capabilities and seccomp.' },
    who: { ru: 'runc при запуске контейнера.', en: 'runc, when it starts the container.' },
    see: ['cat /proc/<pid>/status', 'lsns -p <pid>'],
  },
};

for (const [r, row] of Object.entries(ROW)) {
  text[`f.${r}`] = { label: row.field, what: row.fieldWhat, who: RUNC_WHO, see: [`jq '.${row.field.split(',')[0].trim()}' config.json`] };
  text[`k.${r}`] = { label: row.mech, src: row.mechSrc, what: row.mechWhat, who: row.who ?? { ru: 'runc, по разделу config.json.', en: 'runc, from this section of config.json.' }, see: row.see };
  text[`e.${r}`] = { label: row.value, cardOf: `f.${r}` };
}
