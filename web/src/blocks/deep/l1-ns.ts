// Lesson 1 «Пространства имён: что процесс видит» (text-1.ru.md, Урок 1;
// the eight kinds from entities.ru.md). Portions: what a namespace is and
// the UTS step; the eight kinds, the pod; where to see namespaces with the
// lsns, persist and nsenter steps; the PID namespace with the pid step.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { NS_LAB } from '../training/tasks-ns';
import { S, src } from './sources';
import { figure, look, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const NS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.ns-fork',
    bi('Почему без флага `--fork` команда `unshare --pid sh` не делает оболочку процессом номер 1?', 'Why does `unshare --pid sh` without the `--fork` flag not make the shell process number 1?'),
    options(
      [bi('Вызов unshare создаёт пространство имён PID только для будущих потомков, а сам вызвавший процесс остаётся в старом.', 'The unshare call creates the PID namespace only for future descendants, while the calling process itself stays in the old one.'), bi('С `--fork` первым потомком становится sh.', 'With `--fork`, sh becomes the first descendant.')],
      [
        bi('Без `--fork` оболочка не может запускать дочерние процессы.', 'Without `--fork` the shell cannot start child processes.'),
        bi('Оболочка запускает дочерние процессы и без этого флага. Флаг нужен, чтобы в новое пространство имён попал процесс, а не только его будущие дети.', 'The shell starts child processes without this flag too. The flag is needed so that the process itself gets into the new namespace, not only its future children.'),
      ],
      [
        bi('Номер 1 получает только процесс, запущенный от root.', 'Only a process started as root gets number 1.'),
        bi('Номер 1 получает первый процесс нового пространства имён PID, кто бы его ни запустил.', 'Number 1 goes to the first process of a new PID namespace, whoever started it.'),
      ],
    ),
    ['deep.namespace'],
  ),
  mcq(
    'deep.q.ns-nsenter',
    bi('В образе контейнера нет ни оболочки, ни программы `ip`. Как посмотреть сетевые интерфейсы контейнера с хоста?', 'The container image has neither a shell nor the `ip` program. How do you look at the container’s network interfaces from the host?'),
    options(
      [bi('Найти номер процесса контейнера на хосте и выполнить `nsenter --target <номер> --net ip addr`.', 'Find the container process’s number on the host and run `nsenter --target <number> --net ip addr`.'), bi('Программа возьмётся с хоста, а сетевое пространство имён — у контейнера.', 'The program comes from the host, and the network namespace from the container.')],
      [
        bi('Выполнить `ip addr` на хосте, там видны интерфейсы всех контейнеров.', 'Run `ip addr` on the host, where the interfaces of all containers are visible.'),
        bi('На хосте видны только интерфейсы его собственного сетевого пространства имён, в том числе вторые концы пар veth, но не интерфейс eth0 внутри контейнера.', 'On the host you see only the interfaces of its own network namespace, including the other ends of veth pairs, but not the eth0 interface inside the container.'),
      ],
      [
        bi('Без оболочки в образе посмотреть нельзя, нужно пересобрать образ.', 'Without a shell in the image you cannot look; you have to rebuild the image.'),
        bi('Пересобирать образ не нужно: команда `nsenter` выполняет программы хоста в пространствах имён контейнера.', 'There is no need to rebuild the image: `nsenter` runs the host’s programs in the container’s namespaces.'),
      ],
    ),
    ['deep.namespace'],
  ),
  {
    id: 'deep.q.ns-kinds',
    kind: 'match',
    prompt: bi('Сопоставьте пространство имён с тем, что оно отделяет', 'Match each namespace with what it separates'),
    pairs: [
      { id: 'pid', left: 'PID', right: bi('нумерация процессов', 'process numbering') },
      { id: 'net', left: 'NET', right: bi('интерфейсы, маршруты и правила iptables', 'interfaces, routes and iptables rules') },
      { id: 'mnt', left: 'MNT', right: bi('дерево точек монтирования', 'the tree of mount points') },
      { id: 'uts', left: 'UTS', right: bi('имя машины', 'the machine name') },
      { id: 'ipc', left: 'IPC', right: bi('общая память System V и POSIX', 'System V and POSIX shared memory') },
    ],
    concepts: ['deep.namespace'],
  },
  mcq(
    'deep.q.ns-pod',
    bi('Два контейнера одного пода обращаются друг к другу по адресу `localhost`. Какое пространство имён у них общее?', 'Two containers of one pod reach each other at `localhost`. Which namespace do they share?'),
    options(
      [bi('Сетевое.', 'The network one.'), bi('У всех контейнеров пода одни интерфейсы и один адрес, и общее пространство держит контейнер pause.', 'All containers of the pod have the same interfaces and one address, and the pause container holds the shared namespace.')],
      [
        bi('Пространство имён PID.', 'The PID namespace.'),
        bi('Пространство имён PID у контейнеров пода по умолчанию своё, а адрес `localhost` относится к сети.', 'By default each container of a pod has its own PID namespace, and the address `localhost` belongs to the network.'),
      ],
      [
        bi('Пространство имён монтирования.', 'The mount namespace.'),
        bi('Файловые системы у контейнеров пода разные, а `localhost` — сетевой адрес.', 'The containers of a pod have different filesystems, and `localhost` is a network address.'),
      ],
    ),
    ['deep.pod'],
  ),
];

export const ns: Lesson = {
  id: 'deep.ns',
  block: 'deep',
  title: bi('Пространства имён: что процесс видит', 'Namespaces: what a process sees'),
  summary: bi(
    'Пространство имён — это отдельная копия системной таблицы, которую ядро показывает группе процессов. Типов восемь, каждый процесс состоит в одном пространстве каждого типа, и дети наследуют пространства родителя.',
    'A namespace is a separate copy of a system table that the kernel shows to a group of processes. There are eight types, every process belongs to one namespace of each type, and children inherit their parent’s namespaces.',
  ),
  introduces: ['deep.pod'],
  uses: ['deep.namespace', 'deep.cgroup'],
  tier: 'core',
  minutes: 60,
  sources: src(
    [S.namespaces, S.utsNs, S.pidNs, S.mountNs, S.netNs, S.unshare, S.nsenter, S.lsns],
    [S.ruNamespacesWiki, S.namespaces, S.pidNs, S.unshare, S.nsenter, S.lsns],
  ),
  sections: [
    text(
      'hook',
      'Два контейнера на одной машине могут слушать один и тот же порт 80, называть себя разными именами и показывать в `ps` по одному процессу номер 1. При этом ядро у них общее, сетевая карта общая и таблица процессов в памяти ядра, казалось бы, тоже одна. Чтобы это стало возможным, ядро умеет показывать разным группам процессов разные копии одних и тех же системных таблиц. Такая копия называется пространством имён, и в этом уроке мы посмотрим, какие пространства имён бывают, как процесс в них попадает и как с хоста зайти в пространства имён чужого процесса.',
      'Two containers on one machine can listen on the same port 80, call themselves by different names and each show a single process number 1 in `ps`. Yet they share the kernel, they share the network card, and the process table in the kernel’s memory would seem to be one as well. To make this possible, the kernel can show different groups of processes different copies of the same system tables. Such a copy is called a namespace, and in this lesson we will see which namespaces exist, how a process gets into them and how to enter another process’s namespaces from the host.',
      'hook',
    ),
    text(
      'what',
      '[[deep.namespace|Пространство имён]] (namespace) — это одна копия какого-то системного ресурса, которую ядро показывает группе процессов. Пространства имён бывают нескольких типов, по одному на каждый вид ресурса: для номеров процессов, для сетевых интерфейсов, для точек монтирования и так далее. Каждый процесс в системе состоит ровно в одном пространстве имён каждого типа. У обычных процессов хоста это пространства имён, созданные при загрузке, а у процесса контейнера большинство пространств имён свои.\n\nКогда процесс спрашивает ядро о чём-то, ответ зависит от того, в каком пространстве имён процесс состоит. Команда `hostname` на хосте и в контейнере вернёт разные имена, потому что ядро отвечает каждому процессу из того пространства имён UTS, в котором процесс состоит. Веб-сервер видит себя процессом номер 1, а хост видит его под номером 10872, потому что ядро нумерует процессы в каждом пространстве имён PID отдельно.\n\nПространства имён наследуются. Процесс, порождённый другим процессом, попадает в те же пространства имён, что и родитель, если при создании ему не велели создать новые. Поэтому контейнерной среде достаточно поместить в пространства имён контейнера один первый процесс: всё, что он запустит, окажется там же.',
      'A [[deep.namespace|namespace]] is one copy of some system resource that the kernel shows to a group of processes. Namespaces come in several types, one for each kind of resource: for process numbers, for network interfaces, for mount points and so on. Every process in the system belongs to exactly one namespace of each type. For ordinary host processes these are the namespaces created at boot, while a container’s process has most of its namespaces to itself.\n\nWhen a process asks the kernel about something, the answer depends on which namespace the process belongs to. The `hostname` command returns different names on the host and in a container, because the kernel answers each process from the UTS namespace that process belongs to. A web server sees itself as process number 1, while the host sees it as number 10872, because the kernel numbers processes separately in each PID namespace.\n\nNamespaces are inherited. A process spawned by another process ends up in the same namespaces as its parent, unless it was told to create new ones when it was created. That is why a container runtime only has to put one first process into the container’s namespaces: everything it starts ends up there too.',
    ),
    step('try-uts', NS_LAB, ['uts'], {
      intro: bi(
        'Вы root на машине с ядром Linux в вашем браузере. В этом задании вы создадите пространства имён разных типов и заглянете в них с хоста.',
        'You are root on a machine with a Linux kernel in your browser. In this task you will create namespaces of different types and look into them from the host.',
      ),
    }),
    text(
      'kinds',
      'Сейчас в ядре Linux восемь типов пространств имён. Создать пространство имён любого типа можно системным вызовом `clone` или `unshare` с соответствующим флагом, а команда `unshare` из пакета util-linux принимает те же флаги в виде опций.\n\n| Пространство имён | Флаг ядра | Что отделяет | Как в Kubernetes |\n|---|---|---|---|\n| PID | `CLONE_NEWPID` | нумерацию процессов, свой процесс номер 1 | своё у каждого контейнера пода |\n| NET | `CLONE_NEWNET` | сетевые интерфейсы, адреса, маршруты, правила iptables, сокеты | одно на весь под |\n| MNT | `CLONE_NEWNS` | дерево точек монтирования | своё у каждого контейнера |\n| UTS | `CLONE_NEWUTS` | имя машины и имя домена | одно на весь под |\n| IPC | `CLONE_NEWIPC` | общую память и очереди сообщений System V и POSIX | одно на весь под |\n| USER | `CLONE_NEWUSER` | номера пользователей и групп: root внутри без прав root снаружи | включается настройкой `hostUsers: false` |\n| CGROUP | `CLONE_NEWCGROUP` | видимый корень дерева контрольных групп | своё у контейнера |\n| TIME | `CLONE_NEWTIME` | смещение часов MONOTONIC и BOOTTIME | не используется |\n\nФлаг пространства имён монтирования называется `CLONE_NEWNS`, без слова MNT, потому что это пространство имён появилось в ядре первым, в 2002 году, и тогда никто не думал, что будут другие.',
      'The Linux kernel now has eight types of namespaces. A namespace of any type can be created with the `clone` or `unshare` system call and the matching flag, and the `unshare` command from the util-linux package takes the same flags as options.\n\n| Namespace | Kernel flag | What it separates | In Kubernetes |\n|---|---|---|---|\n| PID | `CLONE_NEWPID` | process numbering, its own process number 1 | one per container of the pod |\n| NET | `CLONE_NEWNET` | network interfaces, addresses, routes, iptables rules, sockets | one for the whole pod |\n| MNT | `CLONE_NEWNS` | the tree of mount points | one per container |\n| UTS | `CLONE_NEWUTS` | the machine name and the domain name | one for the whole pod |\n| IPC | `CLONE_NEWIPC` | System V and POSIX shared memory and message queues | one for the whole pod |\n| USER | `CLONE_NEWUSER` | user and group numbers: root inside without root’s rights outside | turned on with the setting `hostUsers: false` |\n| CGROUP | `CLONE_NEWCGROUP` | the visible root of the cgroup tree | one per container |\n| TIME | `CLONE_NEWTIME` | the offset of the MONOTONIC and BOOTTIME clocks | not used |\n\nThe flag of the mount namespace is called `CLONE_NEWNS`, without the word MNT, because this namespace came to the kernel first, in 2002, and back then nobody expected there would be others.',
    ),
    ...diagram('deep.d.ns-types'),
    text(
      'about-namespace-kinds',
      'Ядро Linux знает восемь видов пространств имён, и у каждого вида своя область.\n\n**UTS** отделяет имя машины. Внутри можно выполнить `hostname web-1`, и хост своего имени не поменяет. Название пришло из старой структуры ядра UNIX Time-sharing System, которая хранила имя машины.\n\n**IPC** отделяет средства обмена между процессами в стиле System V: общую память, очереди сообщений и семафоры. Без этого контейнер мог бы прочитать сегмент общей памяти, созданный программой на хосте. Объекты IPC показывает команда `ipcs`, создаёт `ipcmk`.\n\n**MNT** (mount) отделяет дерево монтирования, то есть список того, какая файловая система к какому каталогу подключена. Это первое пространство имён в истории Linux, поэтому флаг `clone` у него называется просто `CLONE_NEWNS`.\n\n**PID** отделяет нумерацию процессов. Первый процесс внутри получает номер 1, и процессы внутри видят только себя и своих потомков.\n\n**NET** отделяет весь сетевой стек: интерфейсы, адреса, маршруты, правила межсетевого экрана, таблицу отслеживания соединений, открытые порты. Новое сетевое пространство пустое, в нём есть только выключенный интерфейс `lo`.\n\n**USER** отделяет номера пользователей и групп и полномочия. Процесс может быть пользователем 0, то есть root, внутри и обычным пользователем 100000 снаружи.\n\n**CGROUP** отделяет вид дерева контрольных групп: процесс видит свою группу как корень `/` и не знает её настоящего пути на хосте.\n\n**TIME** отделяет показания двух системных часов, которые считают время от загрузки машины. Обычные настенные часы оно не отделяет, поэтому дата и время в контейнере всегда те же, что на хосте.',
      'The Linux kernel knows eight kinds of namespaces, and each kind has its own area.\n\n**UTS** separates the machine name. Inside you can run `hostname web-1`, and the host keeps its own name. The name comes from an old kernel structure of the UNIX Time-sharing System that held the machine name.\n\n**IPC** separates the System V style means of communication between processes: shared memory, message queues and semaphores. Without it a container could read a shared memory segment created by a program on the host. The `ipcs` command shows IPC objects, and `ipcmk` creates them.\n\n**MNT** (mount) separates the mount tree, that is, the list of which filesystem is attached to which directory. It is the first namespace in the history of Linux, which is why its `clone` flag is simply called `CLONE_NEWNS`.\n\n**PID** separates process numbering. The first process inside gets number 1, and the processes inside see only themselves and their descendants.\n\n**NET** separates the whole network stack: interfaces, addresses, routes, firewall rules, the connection tracking table, open ports. A new network namespace is empty; it has only the `lo` interface, and that one is down.\n\n**USER** separates user and group numbers and capabilities. A process can be user 0, that is root, inside and an ordinary user 100000 outside.\n\n**CGROUP** separates the view of the cgroup tree: the process sees its own group as the root `/` and does not know its real path on the host.\n\n**TIME** separates the readings of the two system clocks that count time since the machine booted. It does not separate the ordinary wall clock, so the date and time in a container are always the same as on the host.',
    ),
    ...look('deep.ns-types', null, null, undefined, 'look-ns-types'),
    quiz('quiz-kinds', 'deep.q.ns-kinds'),
    text(
      'pod',
      'В последнем столбце упомянут [[deep.pod|под]]. Так в Kubernetes называется группа контейнеров, которые всегда запускаются вместе на одной машине и делят часть пространств имён. Контейнеры одного пода видят друг друга по адресу `localhost`, потому что у них одно сетевое пространство имён, и называют себя одним именем, потому что у них одно пространство имён UTS. А процессы и файловые системы у каждого контейнера свои. Общие пространства имён пода держит отдельный крошечный контейнер `pause`, который ничего не делает и только существует, чтобы эти пространства имён не исчезли, когда перезапускается контейнер с приложением. Настройки пода `hostPID`, `hostNetwork` и `hostIPC` отказываются от своих пространств имён и отдают поду пространства имён хоста. Такие поды видят процессы и сеть всей машины, и в обычных приложениях их не используют.',
      'The last column mentions a [[deep.pod|pod]]. That is what Kubernetes calls a group of containers that are always started together on one machine and share some of their namespaces. The containers of one pod see each other at `localhost`, because they have one network namespace, and they call themselves by one name, because they have one UTS namespace. Processes and filesystems, though, each container has to itself. The pod’s shared namespaces are held by a separate tiny container, `pause`, which does nothing and exists only so that these namespaces do not disappear when the application container restarts. The pod settings `hostPID`, `hostNetwork` and `hostIPC` give up the pod’s own namespaces and hand it the host’s. Such pods see the processes and the network of the whole machine, and ordinary applications do not use them.',
    ),
    ...diagram('deep.d.pod'),
    figure(
      'fig-pod',
      `
 pod "web"                                   one machine, one kernel
 ┌───────────────────────────────────────────────────────────────┐
 │  pause            app               sidecar                   │
 │  ┌─────────┐      ┌─────────┐       ┌─────────┐               │
 │  │ pid  A  │      │ pid  B  │       │ pid  C  │  own          │
 │  │ mnt  A  │      │ mnt  B  │       │ mnt  C  │  own          │
 │  │ net  ●──┼──────┼─ net ●──┼───────┼─ net ●  │  shared: one  │
 │  │ uts  ●──┼──────┼─ uts ●──┼───────┼─ uts ●  │  address, one │
 │  │ ipc  ●──┼──────┼─ ipc ●──┼───────┼─ ipc ●  │  name         │
 │  └─────────┘      └─────────┘       └─────────┘               │
 │   holds net/uts/ipc while app restarts                        │
 └───────────────────────────────────────────────────────────────┘
   app → sidecar:  curl localhost:9090   (same net namespace)
`,
    ),
    quiz('quiz-pod', 'deep.q.ns-pod'),
    text(
      'where',
      'Увидеть пространства имён процесса можно в каталоге `/proc/<номер>/ns`. В нём по одной символической ссылке на каждый тип, и ссылка указывает на номер пространства имён, например `net:[4026531840]`. Если у двух процессов ссылки `net` указывают на одно число, эти процессы состоят в одном сетевом пространстве имён. Команда `lsns` собирает те же сведения по всем процессам и показывает таблицу: номер пространства имён, тип, сколько в нём процессов и какой процесс в нём первый.',
      'You can see a process’s namespaces in the directory `/proc/<number>/ns`. It holds one symbolic link per type, and the link points to the namespace’s number, for example `net:[4026531840]`. If the `net` links of two processes point to the same number, these processes belong to the same network namespace. The `lsns` command collects the same information for all processes and shows a table: the namespace’s number, its type, how many processes are in it and which process is first in it.',
    ),
    figure(
      'fig-ns-links',
      `
 $ ls -l /proc/1/ns            (a host process)
   net -> net:[4026531840]
   uts -> uts:[4026531838]
   pid -> pid:[4026531836]

 $ ls -l /proc/10872/ns        (unshare --net --uts sleep 1000)
   net -> net:[4026532201]     ≠ host  → own network
   uts -> uts:[4026532199]     ≠ host  → own name
   pid -> pid:[4026531836]     = host  → same numbering

 $ lsns
         NS TYPE   NPROCS   PID COMMAND
 4026531840 net        57     1 /sbin/init
 4026532201 net         1 10872 sleep 1000
`,
    ),
    step('try-lsns', NS_LAB, ['lsns']),
    text(
      'persist',
      'Пространство имён живёт, пока на него что-то ссылается. Обычно ссылаются процессы, которые в нём состоят, и когда последний такой процесс завершается, ядро удаляет пространство имён. Но ссылкой служит и открытый файл `/proc/<номер>/ns/<тип>`, и точка монтирования, к которой этот файл примонтирован. Поэтому пространство имён можно сохранить без единого процесса внутри: команда `unshare --uts=/run/ns/uts` создаёт пространство имён UTS и сразу привязывает его к файлу `/run/ns/uts`. Так же команда `ip netns add red` создаёт сетевое пространство имён `red`, которое существует, пока его не удалят: она привязывает его к файлу `/run/netns/red`.',
      'A namespace lives as long as something refers to it. Usually the references are the processes that belong to it, and when the last such process exits, the kernel removes the namespace. But an open file `/proc/<number>/ns/<type>` is a reference too, and so is a mount point onto which this file is mounted. So a namespace can be kept without a single process inside: the command `unshare --uts=/run/ns/uts` creates a UTS namespace and at once binds it to the file `/run/ns/uts`. In the same way, `ip netns add red` creates a network namespace `red` that exists until it is deleted: it binds the namespace to the file `/run/netns/red`.',
    ),
    figure(
      'fig-persist',
      `
 unshare --uts=/run/ns/uts hostname keeper

   hostname keeper ──refers──▶ uts:[4026532300] ◀──refers── /run/ns/uts
        │                       name = keeper              (bind mount,
        ▼ exits                                             type nsfs)
   (no process left)          still alive: the mount refers to it

 nsenter --uts=/run/ns/uts hostname   →   keeper
 umount /run/ns/uts                   →   last reference gone, namespace freed
`,
    ),
    step('try-persist', NS_LAB, ['persist']),
    text(
      'nsenter',
      'Чтобы выполнить команду в чужих пространствах имён, есть системный вызов `setns` и команда `nsenter`. Команда `nsenter --target 10872 --net --uts ip addr` выполнит `ip addr` в сетевом пространстве имён и в пространстве имён UTS процесса 10872, то есть покажет сетевые интерфейсы контейнера, хотя в самом контейнере программы `ip` может не быть. Так инженеры разбирают сеть пода на узле Kubernetes, когда в образе нет ни оболочки, ни сетевых утилит: программы берутся с хоста, а пространства имён — у контейнера.',
      'To run a command in another process’s namespaces there is the `setns` system call and the `nsenter` command. The command `nsenter --target 10872 --net --uts ip addr` runs `ip addr` in the network namespace and the UTS namespace of process 10872, that is, it shows the container’s network interfaces, even though the container itself may have no `ip` program. This is how engineers investigate a pod’s network on a Kubernetes node when the image has neither a shell nor network tools: the programs come from the host, and the namespaces from the container.',
    ),
    step('try-nsenter', NS_LAB, ['nsenter']),
    quiz('quiz-nsenter', 'deep.q.ns-nsenter'),
    text(
      'pid-nesting',
      'Пространство имён PID устроено иначе, чем остальные, и у этой разницы есть следствия. Пространства имён PID вложены друг в друга: процесс из пространства хоста видит процессы всех контейнеров, каждого под его номером в нумерации хоста, а процесс из контейнера видит только процессы своего пространства и вложенных в него. Видимость работает в одну сторону, поэтому `ps` на хосте показывает всё, а `ps` в контейнере показывает только контейнер.',
      'The PID namespace works differently from the others, and this difference has consequences. PID namespaces are nested inside one another: a process in the host’s namespace sees the processes of all containers, each under its number in the host’s numbering, while a process in a container sees only the processes of its own namespace and of those nested in it. Visibility works one way, so `ps` on the host shows everything, and `ps` in a container shows only the container.',
    ),
    ...diagram('deep.d.pid-tree'),
    figure(
      'fig-pid-nesting',
      `
 host PID namespace            sees ▼ everything below
 ├─    1 init
 ├─  812 containerd
 └─10872 ─────────────┐        NSpid: 10872  1
     container A       │        sees ▼ only its own
     ├─ 1 nginx        │
     └─ 7 nginx worker │        NSpid: 10901  7
 ──────────────────────┘
   container A → host:  ps shows 1 and 7 only; kill 812 → no such process
   host → container A:  ps shows 10872, 10901; kill 10901 → delivered
`,
    ),
    text(
      'pid-fork',
      'Первый процесс нового пространства имён PID получает номер 1. Команда `unshare --pid` сама в новое пространство имён не переходит: системный вызов `unshare` с флагом `CLONE_NEWPID` создаёт пространство имён для будущих потомков вызвавшего процесса, а сам процесс остаётся там, где был. Поэтому у команды есть флаг `--fork`: с ним `unshare` порождает дочерний процесс, тот попадает в новое пространство имён первым и получает номер 1.',
      'The first process of a new PID namespace gets number 1. The `unshare --pid` command does not move into the new namespace itself: the `unshare` system call with the `CLONE_NEWPID` flag creates the namespace for the future descendants of the calling process, while the process itself stays where it was. That is why the command has the `--fork` flag: with it, `unshare` spawns a child process, which enters the new namespace first and gets number 1.',
    ),
    figure(
      'fig-pid-fork',
      `
 unshare --pid sh                     unshare --pid --fork sh
 ───────────────────────              ─────────────────────────────
 host ns:  unshare(2) → exec sh       host ns:  unshare(2), fork()
           sh stays in host ns,                 │
           pid 2301                             ▼
 new ns:   (empty until sh forks;     new ns:   sh   NSpid: 2302  1
            its first child gets 1)              └─ ps  NSpid: 2303  2
`,
    ),
    text(
      'pid-proc',
      'Программа `ps` узнаёт о процессах не у ядра напрямую, а читая каталог `/proc`. Этот каталог — файловая система procfs, и при монтировании она привязывается к пространству имён PID того, кто её смонтировал. Если создать новое пространство имён PID, но оставить старый `/proc`, команда `ps` внутри покажет процессы хоста, а сама оболочка будет считать себя процессом номер 1, и картина окажется противоречивой. Поэтому `/proc` внутри нового пространства имён монтируют заново, и флаг `--mount-proc` команды `unshare` делает это сам. Чтобы новое монтирование `/proc` не задело хост, команде нужно ещё и новое пространство имён монтирования, и `--mount-proc` создаёт его автоматически.',
      'The `ps` program learns about processes not from the kernel directly but by reading the directory `/proc`. This directory is the procfs filesystem, and when it is mounted it is tied to the PID namespace of whoever mounted it. If you create a new PID namespace but keep the old `/proc`, `ps` inside shows the host’s processes, while the shell itself believes it is process number 1, and the picture contradicts itself. That is why `/proc` is mounted again inside the new namespace, and the `--mount-proc` flag of `unshare` does this by itself. So that the new `/proc` mount does not touch the host, the command also needs a new mount namespace, and `--mount-proc` creates one automatically.',
    ),
    figure(
      'fig-procfs',
      `
 unshare --pid --fork sh                 unshare --pid --fork --mount-proc sh
 (old /proc kept)                        (new mount ns, procfs mounted again)
 ─────────────────────────               ─────────────────────────────────────
 /proc → procfs of the HOST ns           /proc → procfs of the NEW ns
 echo $$   → 1                           echo $$   → 1
 ps        → 1 init, 812 containerd,     ps        → 1 sh
             ... every host process                  2 ps
 (contradiction)                         (consistent; host /proc untouched)
`,
    ),
    step('try-pid', NS_LAB, ['pid']),
    quiz('quiz-fork', 'deep.q.ns-fork'),
    ...look(
      'deep.views',
      bi(
        'Схема ниже показывает одну и ту же машину глазами двух наблюдателей. Слева — оболочка на хосте, справа — оболочка внутри контейнера. Посередине нарисованы таблицы, которые ведёт ядро: таблица процессов, имя машины и список сетевых интерфейсов, и у каждой таблицы видно, сколько у неё копий. Когда вы создаёте для контейнера новое пространство имён, у соответствующей таблицы появляется вторая копия, и оболочка контейнера начинает видеть уже её. Схема помогает запомнить главное: пространство имён ничего не копирует из ресурсов машины, оно только решает, какую копию таблицы показать процессу.',
        'The diagram below shows one and the same machine through the eyes of two observers. On the left is a shell on the host, on the right a shell inside a container. In the middle are the tables the kernel keeps: the process table, the machine name and the list of network interfaces, and for each table you can see how many copies it has. When you create a new namespace for the container, the matching table gets a second copy, and the container’s shell starts to see that one. The diagram helps you remember the main point: a namespace copies nothing of the machine’s resources, it only decides which copy of a table to show a process.',
      ),
      bi(
        'Нажимайте «Шаг вперёд» и следите за лучами взгляда: луч показывает, из какой копии таблицы оболочка получает ответ. Переключатели справа включают пространства имён по одному. Кнопки внизу выполняют команду от имени оболочки, которую вы выбрали.',
        'Press “Step forward” and follow the lines of sight: a line shows which copy of a table the shell gets its answer from. The switches on the right turn namespaces on one at a time. The buttons at the bottom run a command on behalf of the shell you have chosen.',
      ),
    ),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пространство имён — это отдельная копия системной таблицы, которую ядро показывает группе процессов. Типов восемь, каждый процесс состоит в одном пространстве каждого типа, и дети наследуют пространства родителя. Посмотреть их можно в `/proc/<номер>/ns` и командой `lsns`, создать командой `unshare`, войти в них командой `nsenter`, а сохранить без процессов можно, примонтировав файл пространства имён. В поде Kubernetes сеть, имя машины и IPC общие для всех контейнеров, а процессы и файловые системы у каждого свои.',
        'A namespace is a separate copy of a system table that the kernel shows to a group of processes. There are eight types, every process belongs to one namespace of each type, and children inherit their parent’s namespaces. You can see them in `/proc/<number>/ns` and with `lsns`, create them with `unshare`, enter them with `nsenter`, and keep one without processes by mounting its namespace file. In a Kubernetes pod the network, the machine name and IPC are shared by all containers, while processes and filesystems are each container’s own.',
      ),
    },
    practice('ns'),
  ],
};
