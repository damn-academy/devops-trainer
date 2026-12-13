// Concepts of the Kubernetes Deep Dive course (prefix `deep`). The card text
// (`short`) is the first paragraph of the entity's description in the lead's
// reference ~/projects/damn-academy/deep/module-01/entities.ru.md, verbatim
// (for pivot_root and conntrack the paragraph about them, the second one).
// The words — «пространство имён», «под», «мост», «NAT», «контрольная
// группа» — already appear in the prose of earlier blocks (Linux, networks,
// containers, Kubernetes), so the route-wide glossary scan is off for all of
// them; the order inside the course is checked by tests/deep-content.test.ts.
//
// A concept whose lesson does not link it is still listed in that lesson's
// `introduces` (index.ts adds it from `introducedIn`), so its card is in the
// glossary from that lesson on.

import { bi } from '../../core/i18n';
import type { Concept } from '../../core/types';
import { M02_CONCEPTS } from './m02/concepts';
import { M03_CONCEPTS } from './m03/concepts';
import { M04_CONCEPTS } from './m04/concepts';
import { M05_CONCEPTS } from './m05/concepts';
import { M06_CONCEPTS } from './m06/concepts';
import { M07_CONCEPTS } from './m07/concepts';
import { M08_CONCEPTS } from './m08/concepts';
import { M09_CONCEPTS } from './m09/concepts';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const DEEP_CONCEPTS: Concept[] = [
  // ── processes and namespaces ──
  c('deep.process', 'deep.intro', ['процесс', 'process'], [
    'Процесс — это запущенная программа вместе со всем, что ядро о ней помнит: номер, владелец, открытые файлы, память, текущий каталог, корень файловой системы. Всё это ядро хранит в одной структуре, которая в исходном коде Linux называется `task_struct`. Контейнер на хосте — это обычный процесс или несколько процессов, у которых в этой структуре заполнены особые поля: ссылки на пространства имён, контрольная группа, набор полномочий.',
    'A process is a running program together with everything the kernel remembers about it: its number, owner, open files, memory, current directory and filesystem root. The kernel keeps all of this in one structure, called `task_struct` in the Linux source code. A container on the host is an ordinary process, or several processes, whose structure has special fields filled in: references to namespaces, a cgroup, a set of capabilities.',
  ]),
  c('deep.namespace', 'deep.intro', ['пространство имён', 'namespace'], [
    'Пространство имён (namespace) — это механизм ядра, который даёт группе процессов собственный экземпляр общего ресурса системы: списка процессов с их номерами, сетевых интерфейсов, точек монтирования или имени машины. Процессы внутри видят только свой экземпляр и не знают, что существуют другие экземпляры. Пространство имён ничего не отнимает у машины и ничего не ограничивает: оно только решает, что процесс видит.',
    'A namespace is a kernel mechanism that gives a group of processes their own instance of a shared system resource: the list of processes with their PIDs, the network interfaces, the mount points or the hostname. The processes inside see only their own instance and do not know that other instances exist. A namespace takes nothing away from the machine and limits nothing: it only decides what a process sees.',
  ], {
    ru: ['пространства имён', 'пространству имён', 'пространством имён', 'пространстве имён', 'пространствам имён', 'пространствами имён', 'пространствах имён'],
    en: ['namespaces'],
  }),
  c('deep.nspid', 'deep.intro', ['NSpid', 'NSpid'], [
    'Пространства PID вкладываются друг в друга. Процесс, созданный во вложенном пространстве, получает номер в нём и одновременно номер в каждом пространстве выше по дереву, вплоть до корневого. Поэтому один и тот же процесс внутри контейнера имеет номер 1, а на хосте, например, номер 10872.',
    'PID namespaces nest inside each other. A process created in a nested namespace gets a number there and, at the same time, a number in every namespace above it in the tree, up to the root one. That is why one and the same process is PID 1 inside the container and, for example, PID 10872 on the host.',
  ]),
  c('deep.cgroup', 'deep.intro', ['контрольная группа', 'cgroup'], [
    'Контрольная группа (cgroup) — это набор процессов, у которого ядро считает и ограничивает потребление ресурсов: памяти, процессорного времени, числа процессов, операций с диском. Группы образуют дерево; ограничение родителя действует на всех потомков вместе. В современных системах используется вторая версия механизма, в которой дерево одно на все ресурсы.',
    'A control group (cgroup) is a set of processes whose use of resources the kernel counts and limits: memory, CPU time, the number of processes, disk operations. Groups form a tree; a parent’s limit applies to all its descendants together. Modern systems use the second version of the mechanism, in which there is one tree for all resources.',
  ], {
    ru: ['контрольной группы', 'контрольной группе', 'контрольную группу', 'контрольной группой', 'контрольные группы', 'контрольных групп', 'контрольным группам', 'контрольными группами', 'контрольных группах'],
    en: ['cgroups', 'control group', 'control groups'],
  }),
  c('deep.capability', 'deep.intro', ['полномочие', 'capability'], [
    'Раньше в Linux было два вида процессов: root, которому можно всё, и остальные. Полномочия делят права root на десятки отдельных: `CAP_NET_ADMIN` разрешает настраивать сеть, `CAP_SYS_ADMIN` — подключать файловые системы и многое другое, `CAP_NET_BIND_SERVICE` — занимать порты ниже 1024. Процесс root в контейнере получает от Docker только 14 полномочий из более чем сорока, и поэтому, например, не может изменить сетевые интерфейсы или загрузить модуль ядра.',
    'Linux used to have two kinds of processes: root, which may do everything, and the rest. Capabilities split root’s rights into dozens of separate ones: `CAP_NET_ADMIN` allows configuring the network, `CAP_SYS_ADMIN` allows mounting filesystems and much more, `CAP_NET_BIND_SERVICE` allows binding to ports below 1024. A root process in a container gets only 14 of more than forty capabilities from Docker, and so it cannot, for example, change network interfaces or load a kernel module.',
  ], {
    ru: ['полномочия', 'полномочий', 'полномочиям', 'полномочиями', 'полномочиях', 'полномочием'],
    en: ['capabilities'],
  }),
  c('deep.nsproxy', 'deep.ns', ['nsproxy', 'nsproxy'], [
    'В структуре процесса нет самих пространств имён, есть только ссылки на них. Ядро собирает эти ссылки в небольшую структуру `nsproxy`, и у процессов с одинаковым набором пространств она общая. Поэтому два процесса могут делить одни пространства и не делить другие: например, у двух контейнеров одного пода общее сетевое пространство, а пространства монтирования разные.',
    'A process’s structure does not contain the namespaces themselves, only references to them. The kernel gathers these references into a small structure, `nsproxy`, which processes with the same set of namespaces share. That is why two processes can share some namespaces and not others: for example, two containers of one pod have a common network namespace but different mount namespaces.',
  ]),
  c('deep.pod', 'deep.ns', ['под', 'pod'], [
    'Под — это группа контейнеров, которые Kubernetes всегда запускает вместе на одной машине. Контейнеры пода делят сетевое пространство, поэтому у них один адрес, и они обращаются друг к другу через `localhost`. Ещё они делят пространства IPC и UTS. Пространства монтирования и PID у каждого контейнера свои, если в описании пода не включено `shareProcessNamespace`.',
    'A pod is a group of containers that Kubernetes always starts together on one machine. The containers of a pod share the network namespace, so they have one address and reach each other through `localhost`. They also share the IPC and UTS namespaces. Each container has its own mount and PID namespaces, unless `shareProcessNamespace` is switched on in the pod’s description.',
  ], {
    ru: ['пода', 'поду', 'подом', 'поде', 'поды', 'подов', 'подам', 'подами', 'подах'],
    en: ['pods'],
  }),
  // ── PID 1, signals, zombies ──
  c('deep.pid1', 'deep.pid1', ['процесс номер 1', 'PID 1'], [
    'Первый процесс в пространстве PID ядро считает особым. Во-первых, ядро не применяет к нему действия сигналов по умолчанию: если программа не установила обработчик сигнала `TERM`, этот сигнал просто игнорируется, тогда как обычный процесс от него завершился бы. Сигнал `KILL` из пространства выше по дереву действует всегда.',
    'The kernel treats the first process of a PID namespace as special. First, the kernel does not apply the default actions of signals to it: if the program has not installed a handler for the `TERM` signal, the signal is simply ignored, whereas an ordinary process would exit. The `KILL` signal from a namespace higher up the tree always works.',
  ]),
  c('deep.signal', 'deep.pid1', ['сигнал', 'signal'], [
    'Сигнал — это короткое уведомление, которое ядро доставляет процессу: «заверши работу» (`TERM`, номер 15), «немедленно умри» (`KILL`, номер 9), «перечитай настройки» (`HUP`). Сигнал `TERM` программа может перехватить и завершиться аккуратно: дописать файлы, закрыть соединения. Сигнал `KILL` перехватить нельзя.',
    'A signal is a short notice the kernel delivers to a process: “finish your work” (`TERM`, number 15), “die at once” (`KILL`, number 9), “reread your settings” (`HUP`). A program can catch `TERM` and exit cleanly: finish writing files, close connections. `KILL` cannot be caught.',
  ]),
  c('deep.zombie', 'deep.pid1', ['зомби', 'zombie'], [
    'Когда процесс завершается, ядро освобождает его память и файлы, но оставляет короткую запись с номером и кодом выхода, чтобы родитель мог узнать, чем кончилась работа. Родитель забирает эту запись вызовом `wait`, и только тогда запись исчезает. Процесс в таком промежуточном состоянии называется зомби; в `ps` у него состояние `Z` и пометка `<defunct>`.',
    'When a process exits, the kernel frees its memory and files but leaves a short record with its number and exit code, so that the parent can learn how the work ended. The parent collects this record with the `wait` call, and only then does the record disappear. A process in this in-between state is called a zombie; in `ps` it has the state `Z` and the mark `<defunct>`.',
  ], { en: ['zombies'] }),
  // ── filesystem ──
  c('deep.mount', 'deep.rootfs', ['точка монтирования', 'mount point'], [
    'Точка монтирования — это каталог, к которому подключена файловая система: раздел диска, сетевой ресурс, виртуальная файловая система вроде `/proc` или отдельный каталог, подключённый в другое место (bind mount). Все такие подключения вместе образуют дерево монтирования, которое ядро хранит для каждого пространства MNT отдельно. Посмотреть его можно командой `findmnt` или в файле `/proc/<номер>/mountinfo`.',
    'A mount point is a directory to which a filesystem is attached: a disk partition, a network share, a virtual filesystem such as `/proc`, or a separate directory attached somewhere else (a bind mount). All these attachments together form the mount tree, which the kernel keeps separately for each MNT namespace. You can see it with `findmnt` or in the file `/proc/<number>/mountinfo`.',
  ]),
  c('deep.propagation', 'deep.rootfs', ['распространение монтирований', 'mount propagation'], [
    'У каждой точки монтирования есть режим распространения, который определяет, перетекают ли новые подключения между копиями дерева. Точки в режиме `shared` объединены в группу: подключение под одной из них появляется у всех остальных, в обе стороны. Точка в режиме `private` ни с кем не обменивается. Точка в режиме `slave` получает новые подключения от группы, но свои никуда не отдаёт.',
    'Every mount point has a propagation mode that decides whether new mounts flow between copies of the tree. Mount points in `shared` mode form a group: a mount under one of them appears under all the others, both ways. A mount point in `private` mode exchanges with no one. A mount point in `slave` mode receives new mounts from its group but passes its own nowhere.',
  ]),
  c('deep.pivot-root', 'deep.rootfs', ['pivot_root', 'pivot_root'], [
    'Вызов `pivot_root` действует иначе: он меняет корень всего пространства монтирования, а старый корень переносит в подкаталог нового, например `/.old`. После этого старый корень отключают командой `umount -l /.old`, и в пространстве контейнера от файловой системы хоста не остаётся ни одной точки монтирования. Выбираться становится некуда. Поэтому runc и другие среды используют `pivot_root`, а `chroot` применяют только там, где `pivot_root` невозможен, например при запуске с корнем в оперативной памяти.',
    'The `pivot_root` call works differently from `chroot`: it changes the root of the whole mount namespace and moves the old root into a subdirectory of the new one, for example `/.old`. After that the old root is detached with `umount -l /.old`, and not a single mount point of the host’s filesystem is left in the container’s namespace. There is nowhere to escape to. That is why runc and other runtimes use `pivot_root`, and `chroot` is used only where `pivot_root` is impossible, for example when booting with the root in RAM.',
  ]),
  c('deep.overlayfs', 'deep.rootfs', ['overlayfs', 'overlayfs'], [
    'overlayfs — файловая система ядра, которая складывает несколько каталогов в один, как прозрачные листы с рисунками, положенные друг на друга. Нижние каталоги (`lowerdir`) только читаются; это слои образа. Верхний каталог (`upperdir`) принимает все изменения; это слой контейнера. Рабочий каталог (`workdir`) нужен ядру для промежуточных операций и должен лежать на той же файловой системе, что и верхний. Результат подключается в каталог `merged`, который и становится корнем контейнера.',
    'overlayfs is a kernel filesystem that stacks several directories into one, like transparent sheets with drawings laid on top of each other. The lower directories (`lowerdir`) are only read; these are the image layers. The upper directory (`upperdir`) takes all changes; this is the container’s layer. The work directory (`workdir`) is needed by the kernel for intermediate operations and must be on the same filesystem as the upper one. The result is mounted at the `merged` directory, which becomes the container’s root.',
  ]),
  c('deep.layer', 'deep.rootfs', ['слой образа', 'image layer'], [
    'Образ контейнера — это набор слоёв и описание того, как их сложить и что запустить. Каждый слой — архив с файлами, который получился из одного шага сборки, например из строки `RUN apk add curl` в Dockerfile. Слои неизменны и опознаются по контрольной сумме содержимого, поэтому десять контейнеров из одного образа используют одни и те же каталоги на диске в качестве нижних слоёв, а свой у каждого только верхний.',
    'A container image is a set of layers plus a description of how to stack them and what to run. Each layer is an archive of files produced by one build step, for example by the line `RUN apk add curl` in a Dockerfile. Layers never change and are identified by a checksum of their contents, so ten containers from one image use the same directories on disk as their lower layers, and only the upper one is each container’s own.',
  ]),
  c('deep.volume', 'deep.rootfs', ['том', 'volume'], [
    'Том — это каталог, подключённый в контейнер мимо overlayfs, обычно через bind mount. Он не входит в верхний слой, поэтому переживает пересоздание контейнера. В Kubernetes томом может быть каталог узла, сетевой диск или временный каталог `emptyDir`, который живёт столько же, сколько под.',
    'A volume is a directory mounted into a container past overlayfs, usually with a bind mount. It is not part of the upper layer, so it survives the container being recreated. In Kubernetes a volume can be a directory of the node, a network disk or a temporary `emptyDir` directory that lives as long as the pod does.',
  ]),
  // ── cgroups ──
  c('deep.controller', 'deep.cgroups', ['контроллер', 'controller'], [
    'Контроллер — часть ядра, которая отвечает за один ресурс: `memory`, `cpu`, `pids`, `io`, `cpuset`. Файл `cgroup.controllers` группы перечисляет контроллеры, доступные в ней. Файл `cgroup.subtree_control` перечисляет контроллеры, которые группа включила для своих дочерних групп: только после записи `+memory` в этот файл у дочерних групп появятся файлы `memory.*`.',
    'A controller is the part of the kernel responsible for one resource: `memory`, `cpu`, `pids`, `io`, `cpuset`. A group’s `cgroup.controllers` file lists the controllers available in it. The `cgroup.subtree_control` file lists the controllers the group has switched on for its child groups: only after `+memory` is written into this file do the child groups get `memory.*` files.',
  ]),
  c('deep.throttling', 'deep.cgroups', ['троттлинг', 'throttling'], [
    'Файл `cpu.max` задаёт жёсткую квоту в виде двух чисел: сколько микросекунд процессорного времени группа может потратить за период и длину периода. Запись `50000 100000` значит «50 мс из каждых 100 мс», то есть половину одного ядра. Когда группа израсходовала квоту, все её потоки останавливаются до начала следующего периода, даже если процессор свободен. Эта остановка называется троттлингом.',
    'The `cpu.max` file sets a hard quota as two numbers: how many microseconds of CPU time the group may spend per period, and the length of the period. `50000 100000` means “50 ms out of every 100 ms”, that is, half of one core. Once the group has used up its quota, all its threads stop until the next period begins, even if the CPU is free. This stop is called throttling.',
  ]),
  c('deep.psi', 'deep.cgroups', ['давление ресурсов', 'pressure stall information'], [
    'Файлы `cpu.pressure`, `memory.pressure` и `io.pressure` показывают, какую долю времени процессы группы ждали ресурса, а не работали. Строка `some` — доля времени, когда ждал хотя бы один процесс, строка `full` — когда ждали все сразу. Значения усреднены за 10, 60 и 300 секунд. Давление памяти растёт раньше, чем приходит OOM killer, поэтому по нему удобно заметить беду заранее. Механизм называется Pressure Stall Information; в некоторых ядрах он выключен по умолчанию и включается параметром загрузки `psi=1`.',
    'The files `cpu.pressure`, `memory.pressure` and `io.pressure` show what share of time the group’s processes spent waiting for a resource instead of working. The `some` line is the share of time when at least one process was waiting, the `full` line when all of them were. The values are averaged over 10, 60 and 300 seconds. Memory pressure rises before the OOM killer arrives, so it is a handy way to notice trouble early. The mechanism is called Pressure Stall Information; some kernels have it off by default, and the boot parameter `psi=1` turns it on.',
  ]),
  c('deep.qos', 'deep.cgroups', ['класс QoS', 'QoS class'], [
    'В описании контейнера в Kubernetes задают запросы (`requests`) и лимиты (`limits`). Запросы — это то, что планировщик резервирует для пода на узле, лимиты — граница, которую контейнер не может перейти. Kubelet переводит их в файлы контрольной группы контейнера: запрос процессора превращается в `cpu.weight`, лимит процессора — в `cpu.max`, лимит памяти — в `memory.max`. Формула перевода запроса в вес менялась: запрос `500m` в runc 1.4 и новее даёт вес 59, а в более старых версиях 20, поэтому на разных узлах числа в файле могут отличаться. Запрос памяти в файлах обычно не отражается, он используется только при планировании и при выборе, кого выселить при нехватке памяти на узле.',
    'In a container’s description in Kubernetes you set requests (`requests`) and limits (`limits`). Requests are what the scheduler reserves for the pod on a node; limits are the line the container cannot cross. Kubelet turns them into the files of the container’s cgroup: the CPU request becomes `cpu.weight`, the CPU limit `cpu.max`, the memory limit `memory.max`. The formula that turns a request into a weight has changed: a `500m` request gives weight 59 in runc 1.4 and newer and 20 in older versions, so the number in the file can differ from node to node. The memory request is usually not reflected in the files; it is used only for scheduling and for choosing whom to evict when the node runs short of memory.',
  ]),
  c('deep.kubelet', 'deep.cgroups', ['kubelet', 'kubelet'], [
    'Kubelet — агент Kubernetes на каждом узле. Он получает от control plane описания подов, назначенных на этот узел, и добивается, чтобы они работали: через CRI просит containerd создать песочницу и контейнеры, создаёт контрольные группы по запросам и лимитам, проверяет живость контейнеров и перезапускает упавшие, а при нехватке ресурсов на узле выселяет поды. Kubelet сам контейнеры не запускает, он только командует средой.',
    'Kubelet is the Kubernetes agent on every node. It receives from the control plane the descriptions of the pods assigned to this node and makes sure they run: through CRI it asks containerd to create the sandbox and the containers, creates cgroups from the requests and limits, checks that containers are alive and restarts the ones that crashed, and evicts pods when the node runs short of resources. Kubelet does not start containers itself; it only commands the runtime.',
  ]),
  // ── network ──
  c('deep.veth', 'deep.net', ['пара veth', 'veth pair'], [
    'Пара veth — это два виртуальных сетевых интерфейса, соединённых между собой как два конца кабеля: пакет, отправленный в один конец, выходит из другого. Один конец переносят в сетевое пространство контейнера, обычно переименовывая в `eth0`, второй остаётся на хосте под именем вроде `veth3f2a`. Создаёт пару команда `ip link add <имя> type veth peer name <имя2>`; её создаёт сетевой модуль (CNI) при запуске пода. Номер соседа по паре показывает `ip -d link` в поле `link-netns` и суффиксе `@if<номер>`.',
    'A veth pair is two virtual network interfaces joined to each other like the two ends of a cable: a packet sent into one end comes out of the other. One end is moved into the container’s network namespace, usually renamed to `eth0`, and the other stays on the host under a name like `veth3f2a`. The command `ip link add <name> type veth peer name <name2>` creates a pair; the network plugin (CNI) creates one when a pod starts. `ip -d link` shows the peer in the `link-netns` field and the `@if<number>` suffix.',
  ], {
    ru: ['пары veth', 'паре veth', 'пару veth', 'парой veth'],
    en: ['veth pairs'],
  }),
  c('deep.bridge', 'deep.net', ['мост', 'bridge'], [
    'Мост — это виртуальный коммутатор внутри ядра. К нему подключают концы пар veth со стороны хоста, и контейнеры оказываются в одном сегменте сети, как компьютеры, подключённые к одному коммутатору. Мост сам может иметь адрес, например `10.200.0.1/24`; тогда он служит шлюзом для контейнеров. В Docker такой мост называется `docker0`, в учебных заданиях модуля — `br-lab`. Порты моста показывает `bridge link`.',
    'A bridge is a virtual switch inside the kernel. The host-side ends of veth pairs are plugged into it, and the containers end up in one network segment, like computers plugged into one switch. The bridge can have an address of its own, for example `10.200.0.1/24`; then it serves as the containers’ gateway. In Docker this bridge is called `docker0`, in the tasks of this module `br-lab`. `bridge link` shows the bridge’s ports.',
  ], {
    ru: ['моста', 'мосту', 'мостом', 'мосте', 'мосты', 'мостов'],
    en: ['bridges'],
  }),
  c('deep.ip-forward', 'deep.net', ['пересылка пакетов', 'IP forwarding'], [
    'Чтобы хост пересылал пакеты из одного интерфейса в другой, например от моста к внешнему интерфейсу, в ядре должна быть включена пересылка: файл `/proc/sys/net/ipv4/ip_forward` со значением 1. По умолчанию Linux пакеты чужих машин не пересылает, и это частая причина того, что контейнер видит шлюз, но не видит ничего дальше.',
    'For the host to pass packets from one interface to another, for example from the bridge to the external interface, forwarding must be on in the kernel: the file `/proc/sys/net/ipv4/ip_forward` set to 1. By default Linux does not forward other machines’ packets, and this is a common reason why a container sees its gateway but nothing beyond it.',
  ]),
  c('deep.netfilter', 'deep.net', ['netfilter', 'netfilter'], [
    'Netfilter — часть ядра, через которую проходит каждый пакет. На пути пакета есть пять точек проверки (хуков): `PREROUTING` сразу после приёма, `INPUT` перед доставкой программе на этой машине, `FORWARD` для пакетов, которые машина пересылает дальше, `OUTPUT` для пакетов, созданных на этой машине, и `POSTROUTING` перед отправкой. В каждой точке выполняются правила из таблиц: `filter` решает, пропустить ли пакет, `nat` меняет адреса, `mangle` и `raw` нужны реже.',
    'Netfilter is the part of the kernel every packet passes through. There are five checkpoints (hooks) on a packet’s way: `PREROUTING` right after it arrives, `INPUT` before delivery to a program on this machine, `FORWARD` for packets the machine passes on, `OUTPUT` for packets created on this machine, and `POSTROUTING` before sending. At each checkpoint the rules of the tables run: `filter` decides whether to let the packet through, `nat` changes addresses, `mangle` and `raw` are needed less often.',
  ]),
  c('deep.nat', 'deep.net', ['NAT', 'NAT'], [
    'NAT — подмена адресов в пакете. Адреса контейнеров частные, и чужие маршрутизаторы не знают, куда возвращать на них ответы. Поэтому на выходе из хоста адрес отправителя заменяют адресом хоста; это делает правило `MASQUERADE` в цепочке `POSTROUTING` таблицы `nat`. Обратная подмена, адреса получателя, называется DNAT; её используют для публикации порта контейнера наружу.',
    'NAT is the rewriting of addresses in a packet. Container addresses are private, and other routers do not know where to send replies to them. So on the way out of the host the sender’s address is replaced with the host’s address; the `MASQUERADE` rule in the `POSTROUTING` chain of the `nat` table does this. The reverse rewrite, of the destination address, is called DNAT; it is used to publish a container’s port to the outside.',
  ]),
  c('deep.conntrack', 'deep.net', ['conntrack', 'conntrack'], [
    'Чтобы ответ вернулся тому контейнеру, который спрашивал, ядро запоминает каждую подмену в таблице отслеживания соединений (conntrack). Когда приходит ответ, ядро находит запись и возвращает в пакет исходный адрес. Таблицу показывает `conntrack -L`; в ней видно и исходный адрес контейнера, и адрес, под которым пакет ушёл. Таблица ограничена по размеру, и при её переполнении новые соединения отбрасываются с сообщением ядра `nf_conntrack: table full`.',
    'So that a reply gets back to the container that asked, the kernel remembers every rewrite in the connection tracking table (conntrack). When a reply arrives, the kernel finds the record and puts the original address back into the packet. `conntrack -L` shows the table; it shows both the container’s original address and the address under which the packet left. The table has a limited size, and when it overflows new connections are dropped with the kernel message `nf_conntrack: table full`.',
  ]),
  c('deep.cni', 'deep.net', ['CNI', 'CNI'], [
    'CNI (Container Network Interface) — договорённость о том, как контейнерная среда просит сетевой модуль подключить под к сети. При создании пода containerd вызывает программу модуля и передаёт ей путь к сетевому пространству пода, а модуль создаёт пару veth, назначает адрес, прописывает маршруты и правила. Модули бывают разные: простой `bridge` делает то же, что вы делаете руками в уроке, а Cilium или Calico строят сеть между узлами кластера.',
    'CNI (Container Network Interface) is an agreement on how a container runtime asks a network plugin to connect a pod to the network. When a pod is created, containerd calls the plugin’s program and passes it the path to the pod’s network namespace, and the plugin creates a veth pair, assigns an address, sets up routes and rules. Plugins differ: the simple `bridge` does what you do by hand in the lesson, while Cilium or Calico build a network between the nodes of a cluster.',
  ]),
  // ── runtime ──
  c('deep.dockerd', 'deep.runtime', ['dockerd', 'dockerd'], [
    'Команда `docker` — только клиент. Она отправляет запросы по сокету `/var/run/docker.sock` программе dockerd, которая хранит образы, тома и сети Docker. Сама dockerd контейнеры давно не запускает: она передаёт эту работу containerd.',
    'The `docker` command is only a client. It sends requests over the socket `/var/run/docker.sock` to the dockerd program, which keeps Docker’s images, volumes and networks. dockerd itself has long stopped starting containers: it hands that work to containerd.',
  ]),
  c('deep.containerd', 'deep.runtime', ['containerd', 'containerd'], [
    'containerd — служба, которая управляет контейнерами на машине: скачивает и хранит образы, раскладывает слои, готовит корень контейнера, запускает и останавливает контейнеры, следит за их состоянием. Её используют и Docker, и Kubernetes. Сокет containerd — `/run/containerd/containerd.sock`, командный клиент — `ctr`, а для Kubernetes — `crictl`. Если containerd перезапустить, уже работающие контейнеры продолжают жить: их держат процессы shim.',
    'containerd is the service that manages containers on a machine: it downloads and stores images, lays out layers, prepares the container’s root, starts and stops containers and watches their state. Both Docker and Kubernetes use it. containerd’s socket is `/run/containerd/containerd.sock`, its command-line client is `ctr`, and for Kubernetes `crictl`. If containerd is restarted, running containers keep living: the shim processes hold them.',
  ]),
  c('deep.shim', 'deep.runtime', ['containerd-shim', 'containerd-shim'], [
    'Shim — маленький процесс, который containerd запускает на каждый контейнер или под. Он вызывает runc, чтобы создать контейнер, и после этого остаётся родителем процесса контейнера: держит его потоки ввода и вывода, забирает код выхода и сообщает его containerd. Благодаря shim контейнер не зависит от жизни containerd. В `pstree` shim виден как родитель первого процесса каждого контейнера.',
    'The shim is a small process that containerd starts for each container or pod. It calls runc to create the container and then stays the parent of the container’s process: it holds its input and output streams, collects the exit code and reports it to containerd. Thanks to the shim, a container does not depend on containerd staying alive. In `pstree` the shim shows up as the parent of the first process of every container.',
  ]),
  c('deep.runc', 'deep.runtime', ['runc', 'runc'], [
    'runc — программа, которая создаёт контейнер по описанию. Она читает `config.json`, создаёт пространства имён, контрольную группу, подключает корень через `pivot_root`, сбрасывает полномочия, включает фильтр seccomp и запускает указанный процесс, после чего сама завершается. runc — эталонная реализация спецификации OCI; ту же работу выполняют crun (на C, быстрее запускается), а для более строгой изоляции — gVisor (`runsc`) и Kata Containers.',
    'runc is the program that creates a container from a description. It reads `config.json`, creates the namespaces and the cgroup, attaches the root with `pivot_root`, drops capabilities, switches on the seccomp filter and starts the given process, after which it exits itself. runc is the reference implementation of the OCI specification; crun (written in C, starts faster) does the same work, and for stricter isolation so do gVisor (`runsc`) and Kata Containers.',
  ]),
  c('deep.bundle', 'deep.runtime', ['бандл', 'bundle'], [
    'Бандл — это то, что получает runc: каталог с файлом `config.json` и подкаталогом `rootfs`, в котором лежит корень контейнера. В `config.json` перечислено всё, что вы в этом модуле делаете руками: какие пространства имён создать (`linux.namespaces`), какие ограничения записать в контрольную группу (`linux.resources`), что подключить (`mounts`), какое имя машины задать (`hostname`), какие полномочия оставить (`process.capabilities`), какой фильтр seccomp включить и какую программу запустить (`process.args`). Шаблон создаёт команда `runc spec`.',
    'A bundle is what runc receives: a directory with a `config.json` file and a `rootfs` subdirectory holding the container’s root. `config.json` lists everything you do by hand in this module: which namespaces to create (`linux.namespaces`), which limits to write into the cgroup (`linux.resources`), what to mount (`mounts`), which machine name to set (`hostname`), which capabilities to keep (`process.capabilities`), which seccomp filter to switch on and which program to run (`process.args`). `runc spec` creates a template.',
  ], {
    ru: ['бандла', 'бандлу', 'бандлом', 'бандле', 'бандлы', 'бандлов'],
    en: ['bundles'],
  }),
  c('deep.cri', 'deep.runtime', ['CRI', 'CRI'], [
    'CRI (Container Runtime Interface) — интерфейс, по которому kubelet обращается к контейнерной среде: «создай песочницу пода», «запусти в ней контейнер», «покажи состояние». Его реализуют containerd и CRI-O. Благодаря CRI kubelet не зависит от конкретной среды, а Docker в цепочке Kubernetes больше не нужен. Команды CRI можно выполнить руками утилитой `crictl`.',
    'CRI (Container Runtime Interface) is the interface kubelet uses to talk to the container runtime: “create a pod sandbox”, “start a container in it”, “show the state”. containerd and CRI-O implement it. Thanks to CRI, kubelet does not depend on a particular runtime, and Docker is no longer needed in the Kubernetes chain. CRI commands can be run by hand with the `crictl` tool.',
  ]),
  // ── security ──
  c('deep.userns', 'deep.boundaries', ['пространство имён USER', 'user namespace'], [
    'Пространство имён USER позволяет процессу быть root внутри и обычным пользователем снаружи. Соответствие задаётся в файле `/proc/<номер>/uid_map` тремя числами: начальный номер внутри, начальный номер снаружи и длина диапазона. Строка `0 100000 65536` значит, что номера 0–65535 внутри — это 100000–165535 на хосте.',
    'A user namespace lets a process be root inside and an ordinary user outside. The mapping is set in the file `/proc/<number>/uid_map` with three numbers: the first number inside, the first number outside and the length of the range. The line `0 100000 65536` means that numbers 0–65535 inside are 100000–165535 on the host.',
  ]),
  c('deep.shared-kernel', 'deep.boundaries', ['общее ядро', 'shared kernel'], [
    'Все контейнеры машины работают на одном ядре. Пространства имён и контрольные группы — это настройки этого ядра, а не отдельные экземпляры. Поэтому внутри контейнера команда `uname -r` показывает версию ядра хоста, а уязвимость в ядре, найденная из одного контейнера, затрагивает все остальные и сам хост. Не изолированы также многие параметры в `/proc/sys`, модули ядра, системные часы и устройства, которые явно передали в контейнер.',
    'All containers of a machine run on one kernel. Namespaces and cgroups are settings of that kernel, not separate instances. That is why `uname -r` inside a container shows the host’s kernel version, and a kernel vulnerability found from one container affects all the others and the host itself. Many parameters in `/proc/sys`, kernel modules, the system clock and devices explicitly passed into the container are not isolated either.',
  ]),
  c('deep.no-new-privs', 'deep.hardening', ['no_new_privs', 'no_new_privs'], [
    'Флаг `no_new_privs` запрещает процессу и всем его потомкам получать новые права при запуске программ. С ним не действуют программы с битом setuid, например `sudo` или `su`, и полномочия, записанные на файлах. Флаг можно только включить, выключить его нельзя. Docker включает его опцией `--security-opt no-new-privileges`, Kubernetes — параметром `allowPrivilegeEscalation: false`. Состояние видно в строке `NoNewPrivs` файла `status`.',
    'The `no_new_privs` flag forbids a process and all its descendants to gain new rights when they start programs. With it, setuid programs such as `sudo` or `su` and capabilities stored on files have no effect. The flag can only be switched on, never off. Docker switches it on with `--security-opt no-new-privileges`, Kubernetes with `allowPrivilegeEscalation: false`. Its state shows in the `NoNewPrivs` line of the `status` file.',
  ]),
  c('deep.seccomp', 'deep.hardening', ['seccomp', 'seccomp'], [
    'Seccomp — фильтр системных вызовов. Процесс устанавливает список правил, и ядро проверяет по нему каждый вызов: разрешить, вернуть ошибку или убить процесс. Профиль Docker по умолчанию запрещает больше сорока вызовов, которые контейнеру не нужны и опасны, например `kexec_load` или `reboot`. Режим видно в строке `Seccomp` файла `status`: 0 — фильтра нет, 2 — фильтр установлен. В Kubernetes профиль задаётся в `securityContext.seccompProfile`, и с версии 1.27 можно включить профиль по умолчанию для всех подов.',
    'Seccomp is a system call filter. A process installs a list of rules, and the kernel checks every call against it: allow it, return an error or kill the process. Docker’s default profile forbids more than forty calls that a container does not need and that are dangerous, such as `kexec_load` or `reboot`. The mode shows in the `Seccomp` line of the `status` file: 0 means no filter, 2 means a filter is installed. In Kubernetes the profile is set in `securityContext.seccompProfile`, and since version 1.27 a default profile can be switched on for all pods.',
  ]),
  c('deep.lsm', 'deep.hardening', ['модуль безопасности ядра', 'Linux security module'], [
    'AppArmor и SELinux — модули безопасности ядра (LSM), которые ограничивают доступ процесса к файлам, сокетам и другим объектам по правилам, заданным администратором, независимо от прав root. Docker на Ubuntu применяет к контейнерам профиль AppArmor `docker-default`, на Red Hat — метки SELinux. Активные модули перечислены в файле `/sys/kernel/security/lsm`.',
    'AppArmor and SELinux are Linux security modules (LSM) that limit a process’s access to files, sockets and other objects by rules the administrator set, regardless of root’s rights. Docker on Ubuntu applies the AppArmor profile `docker-default` to containers, on Red Hat SELinux labels. The active modules are listed in the file `/sys/kernel/security/lsm`.',
  ]),
  // Modules 2 and on keep their concepts beside their lessons.
  ...M02_CONCEPTS,
  ...M03_CONCEPTS,
  ...M04_CONCEPTS,
  ...M05_CONCEPTS,
  ...M06_CONCEPTS,
  ...M07_CONCEPTS,
  ...M08_CONCEPTS,
  ...M09_CONCEPTS,
];
