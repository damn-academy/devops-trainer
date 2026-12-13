// Lesson 1 «Пространства имён: что процесс видит» (text-1.ru.md, Урок 1, and
// rework-v2.ru.md). Portions: what a namespace is, in plain words, and the
// two-views model; the UTS step; the PID block that explains the flags of
// lesson 0; the eight types; the pod; where to see namespaces and how to
// enter them. «Подробнее»: the kernel flags, persistent namespaces and the
// two structural diagrams of the kernel side.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { NS_LAB } from './tasks-ns';
import { S, src } from '../sources';
import { dHowto, diagram, look, mcq, options, more, quiz, step, text } from '../shared';

export const NS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.ns-fork',
    bi('Почему без флага `--fork` команда `unshare --pid sh` не делает оболочку процессом номер 1?', 'Why does `unshare --pid sh` without the `--fork` flag not make the shell PID 1?'),
    options(
      [bi('Вызов unshare создаёт пространство имён PID только для будущих потомков, а сам вызвавший процесс остаётся в старом.', 'The unshare call creates the PID namespace only for future descendants, while the calling process itself stays in the old one.'), bi('С `--fork` первым потомком становится sh.', 'With `--fork`, sh becomes the first descendant.')],
      [
        bi('Без `--fork` оболочка не может запускать дочерние процессы.', 'Without `--fork` the shell cannot start child processes.'),
        bi('Оболочка запускает дочерние процессы и без этого флага. Флаг нужен, чтобы в новое пространство имён попал процесс, а не только его будущие дети.', 'The shell starts child processes without this flag too. The flag is needed so that the process itself gets into the new namespace, not only its future children.'),
      ],
      [
        bi('Номер 1 получает только процесс, запущенный от root.', 'Only a process started as root becomes PID 1.'),
        bi('Номер 1 получает первый процесс нового пространства имён PID, кто бы его ни запустил.', 'The first process of a new PID namespace becomes PID 1, whoever started it.'),
      ],
    ),
    ['deep.namespace'],
  ),
  mcq(
    'deep.q.ns-nsenter',
    bi('В образе контейнера нет ни оболочки, ни программы `ip`. Как посмотреть сетевые интерфейсы контейнера с хоста?', 'The container image has neither a shell nor the `ip` program. How do you look at the container’s network interfaces from the host?'),
    options(
      [bi('Найти номер процесса контейнера на хосте и выполнить `nsenter --target <номер> --net ip addr`.', 'Find the PID of the container’s process on the host and run `nsenter --target <pid> --net ip addr`.'), bi('Программа возьмётся с хоста, а сетевое пространство имён — у контейнера.', 'The program comes from the host, and the network namespace from the container.')],
      [
        bi('Выполнить `ip addr` на хосте, там видны интерфейсы всех контейнеров.', 'Run `ip addr` on the host, where the interfaces of all containers are visible.'),
        bi('На хосте видны только интерфейсы его собственного сетевого пространства имён, а интерфейса eth0 внутри контейнера среди них нет.', 'On the host you see only the interfaces of its own network namespace, and the eth0 interface inside the container is not among them.'),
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
      { id: 'uts', left: 'UTS', right: bi('имя машины', 'the hostname') },
      { id: 'ipc', left: 'IPC', right: bi('общая память и очереди сообщений System V', 'System V shared memory and message queues') },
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
    'Пространство имён — это механизм ядра, который даёт группе процессов собственный экземпляр общего ресурса системы: списка процессов с их номерами, сетевых интерфейсов, точек монтирования или имени машины. Процессы внутри видят только свой экземпляр. Типов восемь, каждый процесс состоит в одном пространстве каждого типа, и дети наследуют пространства родителя.',
    'A namespace is a kernel mechanism that gives a group of processes their own instance of a shared system resource: the list of processes with their PIDs, the network interfaces, the mount points or the hostname. The processes inside see only their own instance. There are eight types, every process belongs to one namespace of each type, and children inherit their parent’s namespaces.',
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
      'Два контейнера на одной машине могут оба слушать порт 80, называть себя разными именами и показывать в `ps` каждый свой процесс номер 1. При этом ядро у них общее и сетевая карта общая. В этом уроке мы разберём, как ядро этого добивается, посмотрим, какие пространства имён бывают, и научимся заходить с хоста в пространства имён чужого процесса.',
      'Two containers on one machine can both listen on port 80, call themselves by different names and each show its own PID 1 in `ps`. Yet the kernel is shared, and so is the network card. In this lesson we will see how the kernel achieves this, look at the namespace types there are, and learn to enter another process’s namespaces from the host.',
      'hook',
    ),
    text(
      'what',
      'Ядро Linux ведёт несколько общих списков. Один из них — список процессов с их номерами, другой — список сетевых интерфейсов с адресами, третий — список подключённых файловых систем, ещё есть имя машины. Обычно все программы машины смотрят в одни и те же списки: `ps` у любого пользователя показывает одни процессы, `ip addr` — одни интерфейсы.\n\n[[deep.namespace|Пространство имён]] (namespace) — это отдельный экземпляр одного такого списка. Процессы, которые состоят в пространстве имён, видят только его содержимое и не знают, что существуют другие экземпляры. Пространство имён ничего не отнимает у машины и ничего не ограничивает: оно только решает, что процесс видит. Сколько процесс может взять, решает контрольная группа, и о ней будет отдельный урок.\n\nПочему «имён»? Потому что в каждом таком списке ядро разделяет имена и номера: номера процессов, имя машины, имена сетевых интерфейсов, пути к файлам. Похоже на внутренние телефоны в офисах. В каждой компании есть свой добавочный номер 1, и внутри компании им все пользуются, а городская станция знает этот же телефон под полным номером. Так и веб-сервер в контейнере видит себя процессом номер 1, а хост знает его как процесс 10872.\n\nКаждый процесс состоит ровно в одном пространстве имён каждого типа. Обычные процессы хоста состоят в пространствах, созданных при загрузке, а процесс контейнера — в своих. Дочерний процесс попадает в те же пространства имён, что и родитель. Поэтому контейнерной среде достаточно поместить в новые пространства имён один первый процесс: всё, что он запустит, окажется там же.',
      'The Linux kernel keeps several shared lists. One of them is the list of processes with their PIDs, another the list of network interfaces with their addresses, a third the list of mounted filesystems, and there is also the hostname. Usually all programs on a machine look at the same lists: `ps` shows the same processes to any user, and `ip addr` the same interfaces.\n\nA [[deep.namespace|namespace]] is a separate instance of one such list. Processes that belong to a namespace see only its contents and do not know that other instances exist. A namespace takes nothing away from the machine and limits nothing: it only decides what a process sees. How much a process may take is decided by its cgroup, which has a lesson of its own.\n\nWhy “namespace”? Because in each such list the kernel separates names and numbers: PIDs, the hostname, the names of network interfaces, file paths. It is like phone extensions in offices. Every company has its own extension 1, which everyone inside the company uses, while the city exchange knows the same phone under its full number. In the same way, the web server in a container sees itself as PID 1, while the host knows it as process 10872.\n\nEvery process belongs to exactly one namespace of each type. Ordinary host processes belong to the namespaces created at boot, and a container’s process belongs to its own. A child process ends up in the same namespaces as its parent. That is why a container runtime only has to put one first process into new namespaces: everything it starts ends up there too.',
    ),
    ...look(
      'deep.views',
      bi(
        'Схема ниже показывает одну и ту же машину глазами двух процессов: оболочки на хосте и веб-сервера в контейнере. Слева то, что видит хост, справа то, что видит контейнер. Включайте у контейнера пространства имён по одному и смотрите, как сужается его картина: пропадают чужие процессы, сменяется имя машины, исчезают интерфейсы хоста. Хост при этом по-прежнему видит всё, в том числе процесс контейнера.',
        'The diagram below shows one and the same machine through the eyes of two processes: a shell on the host and a web server in a container. On the left is what the host sees, on the right what the container sees. Turn on the container’s namespaces one at a time and watch its picture narrow: other processes disappear, the hostname changes, the host’s interfaces vanish. The host meanwhile still sees everything, including the container’s process.',
      ),
      bi(
        'Нажимайте «Шаг вперёд» и следите за лучами взгляда: луч показывает, из какой копии таблицы оболочка получает ответ. Переключатели справа включают пространства имён по одному. Кнопки внизу выполняют команду от имени оболочки, которую вы выбрали.',
        'Press “Step forward” and follow the lines of sight: a line shows which copy of a table the shell gets its answer from. The switches on the right turn namespaces on one at a time. The buttons at the bottom run a command on behalf of the shell you have chosen.',
      ),
    ),
    step('try-uts', NS_LAB, ['uts'], { intro: bi(
        'Начнём с самого простого пространства имён, где хранится имя машины. Вы root на машине с ядром Linux в вашем браузере.',
        'Let’s start with the simplest namespace, the one that holds the hostname. You are root on a machine with a Linux kernel in your browser.',
      ) }),
    text(
      'pid-nesting',
      'В первом уроке вы запускали `unshare --pid --fork --mount-proc` и видели у процесса два номера. Теперь разберём, откуда они берутся.\n\nПространство имён PID устроено иначе, чем остальные, и у этой разницы есть следствия. Пространства имён PID вложены друг в друга: процесс из пространства хоста видит процессы всех контейнеров, каждого под его номером в нумерации хоста, а процесс из контейнера видит только процессы своего пространства и вложенных в него. Видимость работает в одну сторону, поэтому `ps` на хосте показывает всё, а `ps` в контейнере показывает только контейнер.',
      'In the first lesson you ran `unshare --pid --fork --mount-proc` and saw two PIDs for one process. Now let’s see where they come from.\n\nThe PID namespace works differently from the others, and this difference has consequences. PID namespaces are nested inside one another: a process in the host’s namespace sees the processes of all containers, each under its PID in the host’s numbering, while a process in a container sees only the processes of its own namespace and of those nested in it. Visibility works one way, so `ps` on the host shows everything, and `ps` in a container shows only the container.',
    ),
    ...diagram('deep.d.pid-tree', bi(
        'Схема ниже показывает три вложенных пространства имён PID: хоста, контейнера и ещё одно, созданное внутри контейнера. Начните с внешней рамки хоста и идите внутрь, сравнивая номера одного и того же процесса на каждом уровне: снаружи видно всё, что внутри, а изнутри наружу не видно ничего. Правую часть, где те же уровни показаны так, как их хранит ядро, при первом чтении можно пропустить.',
        'The diagram below shows three nested PID namespaces: the host’s, a container’s, and one more created inside the container. Start with the outer frame of the host and move inwards, comparing the PIDs of one and the same process at each level: from outside you see everything inside, and from inside you see nothing outside. The right-hand part, which shows the same levels as the kernel keeps them, can be skipped on a first reading.',
      ), dHowto(bi('Кнопка «PID 1 контейнера завершился» над схемой показывает, что ядро делает с остальными процессами контейнера, когда завершается его первый процесс.', 'The button “The container’s PID 1 exited” above the diagram shows what the kernel does with the container’s other processes when its first process exits.'))),
    text(
      'pid-fork',
      'Первый процесс нового пространства имён PID получает номер 1. Команда `unshare --pid` сама в новое пространство имён не переходит: системный вызов `unshare` с флагом `CLONE_NEWPID` создаёт пространство имён для будущих потомков вызвавшего процесса, а сам процесс остаётся там, где был. Поэтому у команды есть флаг `--fork`: с ним `unshare` порождает дочерний процесс, тот попадает в новое пространство имён первым и получает номер 1.',
      'The first process of a new PID namespace becomes PID 1. The `unshare --pid` command does not move into the new namespace itself: the `unshare` system call with the `CLONE_NEWPID` flag creates the namespace for the future descendants of the calling process, while the process itself stays where it was. That is why the command has the `--fork` flag: with it, `unshare` spawns a child process, which enters the new namespace first and becomes PID 1.',
    ),
    text(
      'pid-proc',
      'Программа `ps` узнаёт о процессах не у ядра напрямую, а из каталога `/proc`. Это файловая система procfs, и при монтировании она привязывается к пространству имён PID того, кто её смонтировал. Если оставить старый `/proc`, `ps` в новом пространстве покажет процессы хоста, хотя сама оболочка считает себя процессом номер 1. Флаг `--mount-proc` монтирует `/proc` заново, а чтобы это монтирование не задело хост, сам создаёт и новое пространство имён монтирования.',
      'The `ps` program learns about processes not from the kernel directly but from the `/proc` directory. This is the procfs filesystem, and when it is mounted it is tied to the PID namespace of whoever mounted it. If the old `/proc` stays, `ps` in the new namespace shows the host’s processes, even though the shell itself believes it is PID 1. The `--mount-proc` flag mounts `/proc` again, and so that this mount does not touch the host, it also creates a new mount namespace.',
    ),
    step('try-pid', NS_LAB, ['pid']),
    quiz('quiz-fork', 'deep.q.ns-fork'),
    text(
      'kinds',
      'Списков, которые ядро умеет разделять, восемь, поэтому и типов пространств имён восемь. С двумя вы уже работали.\n\n| Пространство имён | Что отделяет |\n|---|---|\n| PID | нумерацию процессов: у контейнера свой процесс номер 1 |\n| NET | сетевые интерфейсы, адреса, маршруты, правила iptables, открытые порты |\n| MNT | дерево подключённых файловых систем |\n| UTS | имя машины |\n| IPC | общую память и очереди сообщений System V, очереди сообщений POSIX |\n| USER | номера пользователей: root внутри может не быть root снаружи |\n| CGROUP | какую часть дерева контрольных групп процесс видит |\n| TIME | показания двух системных часов; контейнерные среды его почти не используют |\n\nDocker по умолчанию даёт контейнеру свои пространства PID, NET, MNT, UTS, IPC и CGROUP. Пространство USER включают отдельно, о нём пойдёт речь в уроке о том, чего пространства имён не изолируют.',
      'The kernel can separate eight lists, so there are eight namespace types. You have already worked with two of them.\n\n| Namespace | What it separates |\n|---|---|\n| PID | process numbering: the container has its own PID 1 |\n| NET | network interfaces, addresses, routes, iptables rules, open ports |\n| MNT | the tree of mounted filesystems |\n| UTS | the hostname |\n| IPC | System V shared memory and message queues, POSIX message queues |\n| USER | user IDs: root inside need not be root outside |\n| CGROUP | which part of the cgroup tree the process sees |\n| TIME | the readings of two system clocks; container runtimes hardly use it |\n\nBy default Docker gives a container its own PID, NET, MNT, UTS, IPC and CGROUP namespaces. The USER namespace is turned on separately; we will come to it in the lesson on what namespaces do not isolate.',
    ),
    ...look('deep.ns-types', bi(
        'Таблица выше перечисляет восемь типов, а схема ниже показывает, как каждый из них меняет то, что видит процесс приложения. В каждом из восьми окон вывод настоящей команды, и окно, для которого у контейнера своё пространство имён, обведено малиновой рамкой.',
        'The table above lists the eight types, and the diagram below shows how each of them changes what the application process sees. Each of the eight windows shows the output of a real command, and a window for which the container has its own namespace has a crimson frame.',
      ), bi(
        'Выключите все галочки, а потом включайте их по одной и сравнивайте, что поменялось в окне. Переключатель «Кто смотрит» показывает ту же машину глазами оболочки на хосте: для неё рамки ничего не меняют. Щелчок по окну открывает карточку типа: что он отделяет, какой командой создаётся и как его использует Kubernetes.',
        'Turn all the checkboxes off, then turn them on one at a time and compare what changed in the window. The “Who is looking” switch shows the same machine through the eyes of a shell on the host: for it the frames change nothing. A click on a window opens the card of that type: what it separates, which command creates it and how Kubernetes uses it.',
      ), undefined, 'look-ns-types'),
    quiz('quiz-kinds', 'deep.q.ns-kinds'),
    text(
      'pod',
      'Теперь можно объяснить, что такое [[deep.pod|под]] в Kubernetes. Kubernetes запускает контейнеры не по одному, а группами. Такая группа и называется подом. Контейнеры одного пода живут как будто на одной маленькой машине: у них один сетевой адрес и одно имя, они обращаются друг к другу через `localhost`, а программы и файлы у каждого свои.\n\nУстроено это через пространства имён. У контейнеров пода общие пространства имён сети, имени машины и IPC, а пространства процессов и файловых систем у каждого свои. Общие пространства должен кто-то держать, даже когда контейнер с приложением перезапускается. Их держит крошечный контейнер `pause`: он запускается первым, ничего не делает и только существует, а остальные контейнеры пода присоединяются к его пространствам имён.',
      'Now we can explain what a [[deep.pod|pod]] is in Kubernetes. Kubernetes starts containers not one by one but in groups, and such a group is called a pod. The containers of one pod live as if on one small machine: they have one network address and one hostname, they reach each other through `localhost`, and each has its own programs and files.\n\nThis is done with namespaces. The containers of a pod share the network, hostname and IPC namespaces, while each has its own process and filesystem namespaces. Someone has to hold the shared namespaces even while the application container restarts. They are held by the tiny `pause` container: it starts first, does nothing and only exists, and the pod’s other containers join its namespaces.',
    ),
    ...diagram('deep.d.pod', bi(
        'Схема ниже показывает под из трёх контейнеров: pause и двух контейнеров с приложениями. Сначала посмотрите на широкие полосы посередине: это пространства имён, общие для всего пода, и их держит pause. Потом спуститесь ниже, к пространствам, которые у каждого контейнера свои.',
        'The diagram below shows a pod of three containers: pause and two application containers. First look at the wide bands in the middle: these are the namespaces shared by the whole pod, and pause holds them. Then move down to the namespaces each container has to itself.',
      ), dHowto(bi('Кнопка shareProcessNamespace над схемой показывает, как меняется картина, когда контейнеры пода делят и пространство PID.', 'The shareProcessNamespace button above the diagram shows what changes when the pod’s containers share the PID namespace too.'))),
    quiz('quiz-pod', 'deep.q.ns-pod'),
    text(
      'where',
      'Увидеть пространства имён процесса можно в каталоге `/proc/<номер>/ns`. В нём по одной символической ссылке на каждый тип, и ссылка указывает на номер пространства имён, например `net:[4026531840]`. Если у двух процессов ссылки `net` указывают на одно число, эти процессы состоят в одном сетевом пространстве имён. Команда `lsns` собирает те же сведения по всем процессам и показывает таблицу: номер пространства имён, тип, сколько в нём процессов и какой процесс в нём первый.',
      'You can see a process’s namespaces in the directory `/proc/<pid>/ns`. It holds one symbolic link per type, and the link points to the namespace’s number, for example `net:[4026531840]`. If the `net` links of two processes point to the same number, these processes belong to the same network namespace. The `lsns` command collects the same information for all processes and shows a table: the namespace’s number, its type, how many processes are in it and which process is first in it.',
    ),
    step('try-lsns', NS_LAB, ['lsns']),
    text(
      'nsenter',
      'Чтобы выполнить команду в чужих пространствах имён, есть системный вызов `setns` и команда `nsenter`. Команда `nsenter --target 10872 --net --uts ip addr` выполнит `ip addr` в сетевом пространстве имён и в пространстве имён UTS процесса 10872, то есть покажет сетевые интерфейсы контейнера, хотя в самом контейнере программы `ip` может не быть. Так инженеры разбирают сеть пода на узле Kubernetes, когда в образе нет ни оболочки, ни сетевых утилит: программы берутся с хоста, а пространства имён — у контейнера.',
      'To run a command in another process’s namespaces there is the `setns` system call and the `nsenter` command. The command `nsenter --target 10872 --net --uts ip addr` runs `ip addr` in the network namespace and the UTS namespace of process 10872, that is, it shows the container’s network interfaces, even though the container itself may have no `ip` program. This is how engineers investigate a pod’s network on a Kubernetes node when the image has neither a shell nor network tools: the programs come from the host, and the namespaces from the container.',
    ),
    step('try-nsenter', NS_LAB, ['nsenter']),
    quiz('quiz-nsenter', 'deep.q.ns-nsenter'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пространство имён — это механизм ядра, который даёт группе процессов собственный экземпляр общего ресурса системы: списка процессов с их номерами, сетевых интерфейсов, точек монтирования или имени машины. Процессы внутри видят только свой экземпляр. Типов восемь, каждый процесс состоит в одном пространстве каждого типа, и дети наследуют пространства родителя. Посмотреть их можно в `/proc/<номер>/ns` и командой `lsns`, создать командой `unshare`, войти в них командой `nsenter`. В поде Kubernetes сеть, имя машины и IPC общие для всех контейнеров, а процессы и файловые системы у каждого свои.',
        'A namespace is a kernel mechanism that gives a group of processes their own instance of a shared system resource: the list of processes with their PIDs, the network interfaces, the mount points or the hostname. The processes inside see only their own instance. There are eight types, every process belongs to one namespace of each type, and children inherit their parent’s namespaces. You can see them in `/proc/<pid>/ns` and with `lsns`, create them with `unshare` and enter them with `nsenter`. In a Kubernetes pod the network, the hostname and IPC are shared by all containers, while processes and filesystems are each container’s own.',
      ),
    },
    ...more(
      text('flags', 'В системном вызове каждому типу соответствует свой флаг, например `CLONE_NEWNET` для сети. Флаг пространства монтирования называется `CLONE_NEWNS`, без MNT, потому что это пространство появилось первым и о других тогда не думали.', 'In the system call each type has its own flag, for example `CLONE_NEWNET` for the network. The flag of the mount namespace is called `CLONE_NEWNS`, without MNT, because this namespace came first and nobody was thinking of others back then.'),
      diagram('deep.d.ns-types', null, dHowto()),
      text('persist', 'Пространство имён существует, пока на него что-то ссылается. Обычно ссылаются процессы, которые в нём состоят, и когда последний такой процесс завершается, ядро удаляет пространство имён. Но ссылкой служит и открытый файл `/proc/<номер>/ns/<тип>`, и точка монтирования, на которую этот файл подключён. Поэтому пространство имён можно сохранить без единого процесса внутри: команда `unshare --uts=/run/ns/uts` создаёт пространство имён UTS и сразу привязывает его к файлу `/run/ns/uts`. Так же команда `ip netns add red` создаёт сетевое пространство имён `red`, которое существует, пока его не удалят: она привязывает его к файлу `/run/netns/red`.', 'A namespace lives as long as something refers to it. Usually the references are the processes that belong to it, and when the last of them exits, the kernel removes the namespace. But an open file `/proc/<pid>/ns/<type>` is a reference too, and so is a mount point that this file is bind-mounted onto. So a namespace can be kept without a single process in it: `unshare --uts=/run/ns/uts` creates a UTS namespace and binds it to the file `/run/ns/uts` right away. In the same way `ip netns add red` creates a network namespace `red` that exists until it is deleted: it binds it to the file `/run/netns/red`.'),
      step('try-persist', NS_LAB, ['persist']),
      diagram('deep.d.process-ns', bi(
          'Эта схема для тех, кому интересно, как пространства имён устроены внутри ядра. У каждого процесса есть структура со ссылками на его пространства имён, и у процессов одного контейнера эти ссылки ведут в одни и те же пространства.',
          'This diagram is for those curious about how namespaces are built inside the kernel. Every process has a structure with references to its namespaces, and the references of the processes of one container lead to the same namespaces.',
        ), dHowto()),
    ),
  ],
};
