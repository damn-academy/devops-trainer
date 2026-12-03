// Words of deep.d.pid-tree. Entries with `src` quote the lead's entities.ru.md;
// the rest of the Russian is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

const NSPID = 'Номер процесса в нескольких пространствах (NSpid)';
const PID1 = 'Процесс номер 1';

export const text: Record<string, ItemText> = {
  hostNs: {
    label: b('Пространство PID хоста', 'The host PID namespace'),
    sub: 'level 0',
    src: NSPID,
    what: b('Пространства PID вкладываются друг в друга. Процесс, созданный во вложенном пространстве, получает номер в нём и одновременно номер в каждом пространстве выше по дереву, вплоть до корневого.', 'PID namespaces nest. A process created in a nested namespace gets a number there and, at the same time, a number in every namespace above it, up to the root one.'),
    who: b('Ядро при загрузке; в нём состоят все процессы машины.', 'The kernel at boot; every process on the machine is in it.'),
    see: ['readlink /proc/1/ns/pid', 'ps -e'],
  },
  systemd: {
    label: 'systemd',
    sub: 'PID 1',
    what: b('Процесс номер 1 хоста. Он запускает службы машины и забирает коды выхода осиротевших процессов хоста.', 'Process 1 of the host. It starts the machine’s services and collects the exit codes of the host’s orphaned processes.'),
    who: b('Ядро запускает его первым при загрузке.', 'The kernel starts it first at boot.'),
    see: ['ps -p 1 -o pid,comm', 'pstree -p 1'],
  },
  bash: {
    label: 'bash',
    sub: b('PID 1234, оболочка хоста', 'PID 1234, the host shell'),
    what: b('Оболочка администратора на хосте. Из корневого пространства она видит процессы всех контейнеров, каждый под его номером в нумерации хоста.', 'The administrator’s shell on the host. From the root namespace it sees the processes of every container, each under its host number.'),
    who: b('Её запустил терминал или sshd.', 'A terminal or sshd started it.'),
    see: ['ps -e', 'pgrep -a nginx'],
  },
  shim: {
    label: 'containerd-shim',
    sub: 'runc-v2, PID 10850',
    what: b('Родитель главного процесса контейнера. Он состоит в пространстве PID хоста, поэтому изнутри контейнера его не видно, и у процесса номер 1 контейнера в строке PPid стоит 0.', 'The parent of the container’s main process. It lives in the host PID namespace, so it is invisible from inside the container, and the container’s process 1 shows PPid 0.'),
    who: b('containerd запускает его для каждого контейнера или пода.', 'containerd starts it for each container or pod.'),
    see: ['pstree -p -s 10872', 'docker exec web grep PPid /proc/1/status'],
  },
  hostProc: {
    label: b('/proc хоста', 'host /proc'),
    sub: b('видит процессы всех уровней', 'sees processes of every level'),
    what: b('Каталог /proc, смонтированный для пространства PID хоста. Программа ps читает его и поэтому на хосте показывает процессы всех контейнеров.', 'The /proc directory mounted for the host PID namespace. ps reads it, so on the host it lists the processes of every container.'),
    who: b('Система при загрузке монтирует procfs, и он привязывается к пространству PID того, кто его смонтировал.', 'The system mounts procfs at boot, and it is bound to the PID namespace of whoever mounted it.'),
    see: ['ls /proc', 'findmnt /proc'],
  },
  contNs: {
    label: b('Пространство PID контейнера', 'The container PID namespace'),
    sub: 'level 1',
    src: NSPID,
    what: b('Все номера процесса записаны в строке `NSpid` файла `/proc/<номер>/status`: первым идёт номер в самом внешнем пространстве, последним — в самом внутреннем. Процессы во внешнем пространстве видят процессы во вложенных и могут посылать им сигналы, а наоборот нельзя.', 'All the numbers of a process are in the `NSpid` line of `/proc/<pid>/status`: the number in the outermost namespace comes first, the innermost last. Processes in an outer namespace see the processes in nested ones and can signal them, but not the other way round.'),
    who: b('runc при запуске контейнера, флагом CLONE_NEWPID.', 'runc when the container starts, with CLONE_NEWPID.'),
    see: ['readlink /proc/10872/ns/pid', 'docker exec web ps'],
  },
  master: {
    label: 'nginx: master',
    sub: 'NSpid: 10872 1',
    src: PID1,
    what: b('Первый процесс в пространстве PID ядро считает особым. Во-первых, ядро не применяет к нему действия сигналов по умолчанию: если программа не установила обработчик сигнала `TERM`, этот сигнал просто игнорируется, тогда как обычный процесс от него завершился бы. Сигнал `KILL` из пространства выше по дереву действует всегда.', 'The kernel treats the first process of a PID namespace as special. First, it does not apply default signal actions to it: if the program has not installed a `TERM` handler, the signal is simply ignored, while an ordinary process would exit. `KILL` from a namespace higher up the tree always works.'),
    who: b('runc запускает его первым в новом пространстве, и он получает номер 1.', 'runc starts it first in the new namespace, and it gets number 1.'),
    see: ['grep NSpid /proc/10872/status', 'docker exec web cat /proc/1/status'],
  },
  masterDead: {
    label: 'nginx: master',
    sub: b('завершился', 'exited'),
    src: PID1,
    what: b('В-третьих, когда процесс номер 1 завершается, ядро завершает сигналом `KILL` все остальные процессы его пространства. Для контейнера это значит: жизнь контейнера равна жизни его первого процесса.', 'Third, when process 1 exits, the kernel kills every other process of its namespace with `KILL`. For a container this means: the container lives exactly as long as its first process.'),
    who: b('Процесс завершился сам, по сигналу или из-за нехватки памяти.', 'The process exited on its own, on a signal or because of the memory limit.'),
    see: ['docker inspect -f "{{.State.ExitCode}}" web', 'docker ps -a'],
  },
  worker: {
    label: 'nginx: worker',
    sub: 'NSpid: 10901 7',
    what: b('Рабочий процесс веб-сервера. У него два номера: 10901 на хосте и 7 в контейнере. Процессов хоста он не видит.', 'A web server worker. It has two numbers: 10901 on the host and 7 in the container. It cannot see host processes.'),
    who: b('Его породил процесс номер 1 контейнера, и он попал в то же пространство PID.', 'The container’s process 1 forked it, and it landed in the same PID namespace.'),
    see: ['grep NSpid /proc/10901/status', 'docker top web'],
  },
  sh: {
    label: 'sh (docker exec)',
    sub: 'NSpid: 10930 12',
    what: b('Оболочка, которую добавили в работающий контейнер. Она вошла в его пространства имён и получила номер в каждом из двух уровней.', 'A shell added to the running container. It entered the container’s namespaces and got a number at each of the two levels.'),
    who: b('runc exec по команде docker exec: вызов setns, затем fork.', 'runc exec, on docker exec: setns, then fork.'),
    see: ['docker exec -it web sh', 'grep NSpid /proc/10930/status'],
  },
  contProc: {
    label: b('/proc контейнера', 'container /proc'),
    sub: b('видит level 1 и ниже', 'sees level 1 and below'),
    what: b('Отдельно смонтированный procfs, привязанный к пространству PID контейнера. Поэтому ps в контейнере показывает только процессы контейнера, и нумерация в нём начинается с 1.', 'A separately mounted procfs bound to the container PID namespace. That is why ps in the container lists only the container’s processes, numbered from 1.'),
    who: b('runc по разделу mounts из config.json; руками это делает unshare --mount-proc.', 'runc, from the mounts section of config.json; by hand, unshare --mount-proc.'),
    see: ['docker exec web ls /proc', 'nsenter --target 10872 --mount findmnt /proc'],
  },
  kill: {
    label: b('Ядро завершает всех', 'The kernel kills the rest'),
    sub: b('KILL каждому процессу level 1 и level 2', 'KILL to every process of level 1 and level 2'),
    src: PID1,
    what: b('Когда процесс номер 1 завершается, ядро завершает сигналом `KILL` все остальные процессы его пространства. Для контейнера это значит: жизнь контейнера равна жизни его первого процесса.', 'When process 1 exits, the kernel kills every other process of its namespace with `KILL`. For a container this means: the container lives exactly as long as its first process.'),
    who: b('Ядро, сразу после завершения процесса номер 1 пространства.', 'The kernel, right after the namespace’s process 1 exits.'),
    see: ['docker ps -a', 'dmesg'],
  },
  innerNs: {
    label: b('Вложенное пространство', 'A nested namespace'),
    sub: 'level 2: unshare --pid --fork',
    what: b('Пространство PID, созданное внутри контейнера. Его процессы видны и из контейнера, и с хоста, а сами видят только своё пространство.', 'A PID namespace created inside the container. Its processes are visible both from the container and from the host, and they see only their own namespace.'),
    who: b('Процесс контейнера, который вызвал unshare --pid --fork; так устроены, например, Kubernetes в Docker и сборка образов в контейнере.', 'A container process that ran unshare --pid --fork; Kubernetes in Docker and image builds inside containers work this way.'),
    see: ['lsns -t pid'],
  },
  sleep: {
    label: 'sleep 1000',
    sub: 'NSpid: 10950 15 1',
    src: NSPID,
    what: b('Все номера процесса записаны в строке `NSpid` файла `/proc/<номер>/status`: первым идёт номер в самом внешнем пространстве, последним — в самом внутреннем.', 'All the numbers of a process are in the `NSpid` line of `/proc/<pid>/status`: the number in the outermost namespace comes first, the innermost last.'),
    who: b('Его породил unshare --fork, и он стал первым процессом вложенного пространства.', 'unshare --fork forked it, and it became the first process of the nested namespace.'),
    see: ['grep NSpid /proc/10950/status'],
  },
  kernel: {
    label: b('Ядро', 'Kernel'),
    sub: b('объекты пространств PID', 'PID namespace objects'),
    what: b('Так ядро хранит вложенность: у каждого пространства PID есть номер уровня и ссылка на родительское пространство.', 'This is how the kernel keeps the nesting: every PID namespace has a level number and a pointer to its parent namespace.'),
    who: b('Ядро создаёт объект при clone или unshare с флагом CLONE_NEWPID.', 'The kernel creates the object on clone or unshare with CLONE_NEWPID.'),
    see: ['lsns -t pid'],
  },
  pidns0: {
    label: 'pid_namespace',
    sub: 'level 0 · 4026531836',
    what: b('Корневое пространство PID, созданное при загрузке. Родителя у него нет.', 'The root PID namespace, created at boot. It has no parent.'),
    who: b('Ядро при загрузке.', 'The kernel at boot.'),
    see: ['readlink /proc/1/ns/pid'],
  },
  pidns1: {
    label: 'pid_namespace',
    sub: 'level 1 · 4026532201',
    what: b('Пространство PID контейнера. Его поле parent указывает на пространство хоста, и номер в нём выдаётся вместе с номером в родителе.', 'The container’s PID namespace. Its parent field points to the host namespace, and a number in it is handed out together with a number in the parent.'),
    who: b('runc при запуске контейнера.', 'runc when the container starts.'),
    see: ['readlink /proc/10872/ns/pid'],
  },
  pidns2: {
    label: 'pid_namespace',
    sub: 'level 2 · 4026532310',
    what: b('Вложенное пространство внутри контейнера. Его родитель — пространство контейнера, поэтому процесс в нём получает три номера.', 'The nested namespace inside the container. Its parent is the container’s namespace, so a process in it gets three numbers.'),
    who: b('Процесс контейнера, вызвавший unshare --pid --fork.', 'The container process that ran unshare --pid --fork.'),
    see: ['readlink /proc/10950/ns/pid'],
  },
  nspid: {
    label: 'NSpid',
    sub: b('номера от внешнего пространства к внутреннему', 'numbers from the outer namespace to the inner'),
    src: NSPID,
    what: b('Все номера процесса записаны в строке `NSpid` файла `/proc/<номер>/status`: первым идёт номер в самом внешнем пространстве, последним — в самом внутреннем. Именно поэтому администратор хоста видит в `ps` все процессы всех контейнеров.', 'All the numbers of a process are in the `NSpid` line of `/proc/<pid>/status`: the number in the outermost namespace comes first, the innermost last. That is why the host administrator sees every process of every container in `ps`.'),
    who: b('Ядро выдаёт номер на каждом уровне при создании процесса.', 'The kernel hands out a number at every level when the process is created.'),
    see: ['grep NSpid /proc/10950/status'],
  },
  eSeeHost: {
    label: b('видит как 10872', 'sees it as 10872'),
    what: b('Процесс хоста видит главный процесс контейнера под его номером в нумерации хоста и может послать ему сигнал.', 'A host process sees the container’s main process under its host number and can signal it.'),
    who: b('Ядро: видимость идёт от внешнего пространства к вложенным.', 'The kernel: visibility goes from an outer namespace into nested ones.'),
    see: ['kill -TERM 10872', 'ps -p 10872'],
  },
  eNotSee: {
    label: b('не видит процессы хоста', 'cannot see host processes'),
    what: b('Процесс контейнера не видит процессов внешнего пространства: в его /proc их нет, и послать им сигнал по номеру он не может.', 'A container process cannot see processes of the outer namespace: they are not in its /proc, and it cannot signal them by number.'),
    who: b('Ядро: видимость работает в одну сторону.', 'The kernel: visibility works one way.'),
    see: ['docker exec web ps'],
  },
  eSeeInner: {
    label: b('видит как 15', 'sees it as 15'),
    what: b('Процесс контейнера видит процесс вложенного пространства под его номером на уровне контейнера.', 'A container process sees a process of the nested namespace under its container-level number.'),
    who: b('Ядро.', 'The kernel.'),
    see: ['docker exec web ps'],
  },
  eParent1: {
    label: 'parent',
    what: b('Поле parent объекта pid_namespace: ссылка на пространство уровнем выше.', 'The parent field of a pid_namespace object: a pointer to the namespace one level up.'),
    who: b('Ядро заполняет его при создании пространства.', 'The kernel fills it when the namespace is created.'),
    see: ['lsns -t pid -o NS,PID,COMMAND'],
  },
  eParent2: { label: 'parent', cardOf: 'eParent1' },
  eKillWorker: {
    label: 'KILL',
    what: b('Ядро посылает KILL каждому оставшемуся процессу пространства, в том числе процессам вложенных пространств.', 'The kernel sends KILL to every remaining process of the namespace, including processes of nested namespaces.'),
    who: b('Ядро.', 'The kernel.'),
    see: ['docker ps -a'],
  },
  eKillSh: { label: 'KILL', cardOf: 'eKillWorker' },
  eKillSleep: { label: 'KILL', cardOf: 'eKillWorker' },
};

// Invented numbers: the card says they are example values.
for (const id of ['master', 'worker', 'sh', 'sleep', 'nspid', 'pidns1', 'pidns2', 'eSeeHost']) text[id] = { ...text[id], example: true };
