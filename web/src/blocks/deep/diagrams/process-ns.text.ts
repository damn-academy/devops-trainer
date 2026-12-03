// Words of deep.d.process-ns. Russian card texts marked `src` are quoted from
// the lead's entities.ru.md; everything else in Russian is the builder's draft.
import type { ItemText } from './engine/types';

const KIND = {
  uts: {
    ru: 'UTS отделяет имя машины. Внутри можно выполнить `hostname web-1`, и хост своего имени не поменяет. Название пришло из старой структуры ядра UNIX Time-sharing System, которая хранила имя машины.',
    en: 'UTS separates the machine name. Inside you can run `hostname web-1`, and the host keeps its own name. The name comes from an old UNIX kernel structure, UNIX Time-sharing System, that held the machine name.',
  },
  ipc: {
    ru: 'IPC отделяет средства обмена между процессами в стиле System V: общую память, очереди сообщений и семафоры. Без этого контейнер мог бы прочитать сегмент общей памяти, созданный программой на хосте. Объекты IPC показывает команда `ipcs`, создаёт `ipcmk`.',
    en: 'IPC separates System V style inter-process communication: shared memory, message queues and semaphores. Without it a container could read a shared memory segment created by a program on the host. `ipcs` lists IPC objects, `ipcmk` creates them.',
  },
  mnt: {
    ru: 'MNT (mount) отделяет дерево монтирования, то есть список того, какая файловая система к какому каталогу подключена. Это первое пространство имён в истории Linux, поэтому флаг `clone` у него называется просто `CLONE_NEWNS`.',
    en: 'MNT (mount) separates the mount tree: the list of which file system is attached to which directory. It was the first namespace in Linux history, so its `clone` flag is simply `CLONE_NEWNS`.',
  },
  pid: {
    ru: 'PID отделяет нумерацию процессов. Первый процесс внутри получает номер 1, и процессы внутри видят только себя и своих потомков.',
    en: 'PID separates process numbering. The first process inside gets number 1, and processes inside see only themselves and their descendants.',
  },
  net: {
    ru: 'NET отделяет весь сетевой стек: интерфейсы, адреса, маршруты, правила межсетевого экрана, таблицу отслеживания соединений, открытые порты. Новое сетевое пространство пустое, в нём есть только выключенный интерфейс `lo`.',
    en: 'NET separates the whole network stack: interfaces, addresses, routes, firewall rules, the connection tracking table, open ports. A new network namespace is empty: it has only the `lo` interface, and it is down.',
  },
  cgroup: {
    ru: 'CGROUP отделяет вид дерева контрольных групп: процесс видит свою группу как корень `/` и не знает её настоящего пути на хосте.',
    en: 'CGROUP separates the view of the control group tree: the process sees its own group as the root `/` and does not know its real path on the host.',
  },
  time: {
    ru: 'TIME отделяет показания двух системных часов, которые считают время от загрузки машины. Обычные настенные часы оно не отделяет, поэтому дата и время в контейнере всегда те же, что на хосте.',
    en: 'TIME separates the readings of the two system clocks that count time since boot. It does not separate the ordinary wall clock, so the date and time in a container are always those of the host.',
  },
  user: {
    ru: 'USER отделяет номера пользователей и групп и полномочия. Процесс может быть пользователем 0, то есть root, внутри и обычным пользователем 100000 снаружи.',
    en: 'USER separates user and group numbers and capabilities. A process can be user 0, root, inside and an ordinary user 100000 outside.',
  },
} as const;

const SRC_KIND = 'Восемь видов пространств имён';

const STRUCT: Record<string, string> = { uts: 'uts_namespace', ipc: 'ipc_namespace', mnt: 'mnt_namespace', pid: 'pid_namespace', net: 'net', cgroup: 'cgroup_namespace', time: 'time_namespace', user: 'user_namespace' };
const FIELD: Record<string, string> = { uts: 'uts_ns', ipc: 'ipc_ns', mnt: 'mnt_ns', pid: 'pid_ns_for_children', net: 'net_ns', cgroup: 'cgroup_ns', time: 'time_ns', user: 'user_ns' };
const HOST_INO: Record<string, string> = { uts: '4026531838', ipc: '4026531839', mnt: '4026531841', pid: '4026531836', net: '4026531840', cgroup: '4026531835', time: '4026531834', user: '4026531837' };
const CONT_INO: Record<string, string> = { uts: '4026532199', ipc: '4026532200', mnt: '4026532198', pid: '4026532201', net: '4026532203', cgroup: '4026532282', time: HOST_INO.time, user: HOST_INO.user };
const HOST_SUB: Record<string, { ru: string; en: string } | string> = {
  uts: { ru: '4026531838\nимя node-1', en: '4026531838\nname node-1' },
  pid: '4026531836\nlevel 0',
  net: '4026531840\nlo, eth0',
  time: { ru: '4026531834\nобщее', en: '4026531834\nshared' },
  user: { ru: '4026531837\nобщее', en: '4026531837\nshared' },
};
const CONT_SUB: Record<string, { ru: string; en: string } | string> = {
  uts: { ru: '4026532199\nимя web-1', en: '4026532199\nname web-1' },
  pid: '4026532201\nlevel 1',
  net: '4026532203\nlo, eth0',
};

export const text: Record<string, ItemText> = {
  grpA: {
    label: { ru: 'Процесс на хосте', en: 'A process on the host' },
    sub: 'bash, PID 1234',
    what: { ru: 'Обычная оболочка на хосте. Все её пространства имён созданы при загрузке машины, и те же номера пространств стоят у большинства процессов хоста.', en: 'An ordinary shell on the host. All its namespaces were created at boot, and most host processes show the same namespace numbers.' },
    who: { ru: 'Оболочку запустил терминал или sshd, и она унаследовала пространства имён родителя.', en: 'A terminal or sshd started the shell, and it inherited its parent’s namespaces.' },
    see: ['ps -o pid,comm -p 1234', 'ls -l /proc/1234/ns'],
  },
  grpB: {
    label: { ru: 'Процесс контейнера', en: 'A container process' },
    sub: { ru: 'nginx, PID 10872, внутри PID 1', en: 'nginx, PID 10872, PID 1 inside' },
    what: { ru: 'Главный процесс контейнера с веб-сервером. С хоста это обычный процесс, у которого шесть пространств имён свои, а пространства TIME и USER общие с хостом.', en: 'The main process of a web server container. From the host it is an ordinary process with six namespaces of its own, while TIME and USER are shared with the host.' },
    who: { ru: 'Процесс запустил runc по описанию config.json, а его родителем остался containerd-shim.', en: 'runc started it from config.json, and containerd-shim stays its parent.' },
    see: ['docker top web', 'grep NSpid /proc/10872/status', 'pstree -p -s 10872'],
  },
  grpHostNs: {
    label: { ru: 'Пространства хоста', en: 'Host namespaces' },
    sub: { ru: 'созданы при загрузке', en: 'created at boot' },
    what: { ru: 'Объекты пространств имён, которые ядро создало при загрузке для процесса номер 1. В них состоят все процессы хоста, которым не создали других.', en: 'Namespace objects the kernel created at boot for process 1. Every host process that was not given others lives in them.' },
    who: { ru: 'Ядро при загрузке.', en: 'The kernel at boot.' },
    see: ['ls -l /proc/1/ns', 'lsns'],
  },
  grpContNs: {
    label: { ru: 'Пространства контейнера', en: 'Container namespaces' },
    sub: { ru: 'созданы при запуске', en: 'created at start' },
    what: { ru: 'Объекты пространств имён, которые создали для контейнера. Строк TIME и USER в этой колонке нет: Docker по умолчанию таких пространств не создаёт, и контейнер пользуется пространствами хоста.', en: 'Namespace objects created for the container. There are no TIME and USER rows in this column: by default Docker does not create these namespaces, and the container uses the host’s.' },
    who: { ru: 'runc по списку linux.namespaces из config.json, вызовами clone и unshare.', en: 'runc, from the linux.namespaces list in config.json, with clone and unshare.' },
    see: ['lsns -p 10872', "jq '.linux.namespaces' config.json"],
  },
  taskA: {
    label: 'task_struct',
    sub: 'PID 1234',
    src: 'Процесс',
    what: { ru: 'Процесс — это запущенная программа вместе со всем, что ядро о ней помнит: номер, владелец, открытые файлы, память, текущий каталог, корень файловой системы. Всё это ядро хранит в одной структуре, которая в исходном коде Linux называется `task_struct`.', en: 'A process is a running program together with everything the kernel remembers about it: its number, owner, open files, memory, current directory, file system root. The kernel keeps all of it in one structure, called `task_struct` in the Linux source.' },
    who: { ru: 'Ядро заводит структуру, когда другой процесс вызывает clone или fork.', en: 'The kernel creates it when another process calls clone or fork.' },
    see: ['cat /proc/1234/status'],
  },
  taskB: { label: 'task_struct', sub: 'PID 10872', cardOf: 'taskA' },
  procA: {
    label: '/proc/1234/ns/',
    src: 'Ссылки на пространства имён: nsproxy и /proc/PID/ns',
    what: { ru: 'Снаружи эти ссылки видны как файлы в каталоге `/proc/<номер>/ns/`. У каждого файла есть номер вида `net:[4026531840]`. Этот номер — идентификатор пространства: если у двух процессов он одинаковый, они находятся в одном пространстве.', en: 'From outside these pointers appear as files in `/proc/<pid>/ns/`. Each file shows a number like `net:[4026531840]`. The number identifies the namespace: if two processes show the same one, they are in the same namespace.' },
    who: { ru: 'Ядро показывает эти файлы в procfs для каждого процесса.', en: 'The kernel shows these files in procfs for every process.' },
    see: ['ls -l /proc/1234/ns', 'readlink /proc/1234/ns/net'],
  },
  procB: { label: '/proc/10872/ns/', cardOf: 'procA' },
  nsproxyA: {
    label: 'nsproxy',
    sub: 'struct nsproxy',
    src: 'Ссылки на пространства имён: nsproxy и /proc/PID/ns',
    what: { ru: 'В структуре процесса нет самих пространств имён, есть только ссылки на них. Ядро собирает эти ссылки в небольшую структуру `nsproxy`, и у процессов с одинаковым набором пространств она общая. Поэтому два процесса могут делить одни пространства и не делить другие: например, у двух контейнеров одного пода общее сетевое пространство, а пространства монтирования разные.', en: 'The process structure does not hold the namespaces themselves, only pointers to them. The kernel gathers the pointers in a small structure, `nsproxy`, and processes with the same set of namespaces share one. That is why two processes can share some namespaces and not others: for example, two containers of one pod share the network namespace but have different mount namespaces.' },
    who: { ru: 'Ядро заводит новую nsproxy, когда clone, unshare или setns меняют хотя бы одно пространство процесса.', en: 'The kernel makes a new nsproxy when clone, unshare or setns changes at least one of the process’s namespaces.' },
    see: ['ls -l /proc/1234/ns'],
  },
  nsproxyB: { label: 'nsproxy', sub: 'struct nsproxy', cardOf: 'nsproxyA' },
  credA: {
    label: 'cred',
    sub: 'struct cred',
    what: { ru: 'Удостоверение процесса: номера пользователя и группы, наборы полномочий и ссылка `user_ns` на пространство имён USER. Пространство USER определяет, чьи это номера и полномочия, поэтому ссылка на него хранится здесь, а не в nsproxy.', en: 'The process’s credentials: user and group ids, capability sets and the `user_ns` pointer to the USER namespace. The USER namespace decides whose ids and capabilities these are, so the pointer lives here and not in nsproxy.' },
    who: { ru: 'Ядро копирует cred при clone и заменяет её при смене пользователя или полномочий.', en: 'The kernel copies cred on clone and replaces it when the user or capabilities change.' },
    see: ['grep -E "Uid|Gid|Cap" /proc/1234/status'],
  },
  credB: { label: 'cred', sub: 'struct cred', cardOf: 'credA' },
  eNsproxyA: {
    label: 'nsproxy',
    what: { ru: 'Поле `nsproxy` структуры task_struct указывает на набор ссылок на пространства имён процесса.', en: 'The `nsproxy` field of task_struct points to the set of the process’s namespace pointers.' },
    who: { ru: 'Ядро заполняет поле при создании процесса и меняет его при unshare и setns.', en: 'The kernel fills it when the process is created and changes it on unshare and setns.' },
    see: ['ls -l /proc/1234/ns'],
  },
  eNsproxyB: { label: 'nsproxy', cardOf: 'eNsproxyA' },
  eCredA: {
    label: 'cred',
    what: { ru: 'Поле `cred` структуры task_struct указывает на удостоверение процесса, а через него на пространство имён USER.', en: 'The `cred` field of task_struct points to the process’s credentials, and through them to the USER namespace.' },
    who: { ru: 'Ядро при создании процесса и при смене удостоверения.', en: 'The kernel, when the process is created and when its credentials change.' },
    see: ['cat /proc/1234/uid_map'],
  },
  eCredB: { label: 'cred', cardOf: 'eCredA' },
  nsfs: {
    label: 'nsfs',
    sub: { ru: 'номер в скобках — номер inode файла пространства', en: 'the number in brackets is the inode of the namespace file' },
    what: { ru: 'Служебная файловая система ядра, в которой у каждого пространства имён есть свой файл. Ссылки в /proc/<pid>/ns ведут на эти файлы, а номер inode файла и есть номер пространства.', en: 'A kernel-internal file system in which every namespace has a file. The links in /proc/<pid>/ns lead to these files, and the inode number of the file is the namespace number.' },
    who: { ru: 'Ядро. Файл пространства можно привязать к пути командой mount --bind, и тогда пространство живёт без процессов, как у ip netns add.', en: 'The kernel. A namespace file can be bound to a path with mount --bind, and then the namespace lives without processes, as with ip netns add.' },
    see: ['stat -L -c %i /proc/1234/ns/net', 'findmnt -t nsfs'],
  },
  setns: {
    label: 'setns() · nsenter',
    sub: { ru: 'вход в пространства другого процесса', en: 'entering another process’s namespaces' },
    src: 'Ссылки на пространства имён: nsproxy и /proc/PID/ns',
    what: { ru: 'Открыв такой файл, можно войти в пространство: так работает `nsenter`, и так же kubelet и containerd подключают новый контейнер к сети уже запущенного пода.', en: 'Opening such a file lets a process enter the namespace: this is how `nsenter` works, and how kubelet and containerd attach a new container to the network of a pod that is already running.' },
    who: { ru: 'Любой процесс с нужными полномочиями вызывает setns с открытым файлом пространства.', en: 'Any process with the right capabilities calls setns with an open namespace file.' },
    see: ['nsenter --target 10872 --net --uts ip addr'],
  },
  lsns: {
    label: 'lsns',
    sub: { ru: 'все пространства машины одной таблицей', en: 'every namespace on the machine in one table' },
    what: { ru: 'Команда из util-linux, которая обходит /proc/*/ns и выводит таблицу: номер пространства, тип, сколько в нём процессов и какой процесс в нём первый.', en: 'A util-linux command that walks /proc/*/ns and prints a table: namespace number, type, how many processes it holds and which process is first in it.' },
    who: { ru: 'Её запускает администратор; сама она ничего не создаёт.', en: 'An administrator runs it; it creates nothing.' },
    see: ['lsns', 'lsns -p 10872', 'lsns -t net'],
  },
};

for (const ns of ['uts', 'ipc', 'mnt', 'pid', 'net', 'cgroup', 'time', 'user'] as const) {
  const kind = { what: KIND[ns], src: SRC_KIND };
  text[`host.${ns}`] = {
    label: STRUCT[ns],
    sub: HOST_SUB[ns] ?? HOST_INO[ns],
    ...kind,
    who: { ru: 'Ядро при загрузке, для процесса номер 1.', en: 'The kernel at boot, for process 1.' },
    see: [`readlink /proc/1/ns/${ns}`, `lsns -t ${ns}`],
  };
  if (CONT_INO[ns] !== HOST_INO[ns]) {
    text[`cont.${ns}`] = {
      label: STRUCT[ns],
      sub: CONT_SUB[ns] ?? CONT_INO[ns],
      ...kind,
      who: { ru: 'runc при запуске контейнера, по списку linux.namespaces в config.json.', en: 'runc when the container starts, from the linux.namespaces list in config.json.' },
      see: [`readlink /proc/10872/ns/${ns}`, `lsns -t ${ns}`],
    };
  }
  const pidNote = ns === 'pid';
  text[`linkA.${ns}`] = { label: `${ns}:[${HOST_INO[ns]}]`, sub: pidNote ? 'pid_for_children' : undefined, cardOf: 'procA' };
  text[`linkB.${ns}`] = { label: `${ns}:[${CONT_INO[ns]}]`, sub: pidNote ? 'pid_for_children' : undefined, cardOf: 'procA' };
  text[`ptrA.${ns}`] = {
    label: FIELD[ns],
    what: pidNote
      ? { ru: 'Поле `pid_ns_for_children` указывает пространство PID, в котором окажутся будущие дети процесса. Пространство, в котором состоит сам процесс, ядро берёт из его номера (struct pid); у первого процесса контейнера оба совпадают.', en: 'The `pid_ns_for_children` field names the PID namespace the process’s future children will land in. The namespace the process itself is in comes from its number (struct pid); for a container’s first process the two are the same.' }
      : ns === 'user'
        ? { ru: 'Поле `user_ns` удостоверения cred указывает на пространство имён USER, в котором действуют номера пользователей и полномочия процесса.', en: 'The `user_ns` field of cred points to the USER namespace in which the process’s user ids and capabilities apply.' }
        : { ru: `Поле \`${FIELD[ns]}\` указывает на объект пространства имён ${ns.toUpperCase()}, в котором состоит процесс.`, en: `The \`${FIELD[ns]}\` field points to the ${ns.toUpperCase()} namespace object the process is in.` },
    who: { ru: 'Ядро при clone, unshare и setns.', en: 'The kernel, on clone, unshare and setns.' },
    see: [`readlink /proc/1234/ns/${ns}`],
  };
  text[`ptrB.${ns}`] = { label: FIELD[ns], cardOf: `ptrA.${ns}` };
}

// Invented numbers: the card says they are example values.
for (const id of ['grpB', 'taskB', 'host.mnt', 'host.net', 'linkA.mnt', 'linkA.net', 'cont.uts', 'cont.ipc', 'cont.mnt', 'cont.pid', 'cont.net', 'cont.cgroup', 'linkB.uts', 'linkB.ipc', 'linkB.mnt', 'linkB.pid', 'linkB.net', 'linkB.cgroup']) text[id] = { ...text[id], example: true };
