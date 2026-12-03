// Words of deep.d.by-hand. Russian texts marked `src` are quoted from the lead's
// lesson text (text-3.ru.md, lesson 9) or entities.ru.md; the rest is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const PLAN = 'text-3.ru.md: Урок 9, plan';
const YOU: Bi = { ru: 'Вы, командой в терминале хоста.', en: 'You, with a command in the host terminal.' };
const INIT: Bi = { ru: 'Скрипт /c/prior/init.sh внутри нового пространства имён.', en: 'The /c/prior/init.sh script inside the new namespaces.' };
const RUNC: Bi = { ru: 'runc читает это поле из config.json.', en: 'runc reads this field from config.json.' };

export const text: Record<string, ItemText> = {
  host: {
    label: { ru: 'На хосте: подготовка снаружи', en: 'On the host: preparation outside' },
    src: PLAN,
    what: { ru: 'Сначала готовится всё, что находится снаружи контейнера: корень на overlayfs, контрольная группа с лимитами и мост. Затем запускается первый процесс в новых пространствах имён, и хост, пока этот процесс ждёт, переносит его в контрольную группу и проводит в его сетевое пространство имён кабель.', en: 'First, everything outside the container is prepared: the overlayfs root, the control group with limits, and the bridge. Then the first process starts in new namespaces, and while it waits the host moves it into the control group and runs a cable into its network namespace.' },
    who: YOU,
    see: ['findmnt /c/prior/merged', 'cat /sys/fs/cgroup/prior-box/cgroup.procs'],
  },
  inside: {
    label: { ru: 'Внутри новых пространств имён', en: 'Inside the new namespaces' },
    src: PLAN,
    what: { ru: 'Наконец, процесс внутри меняет корень, монтирует `/proc`, задаёт имя машины, настраивает адрес и запускает оболочку.', en: 'Finally, the process inside changes the root, mounts `/proc`, sets the machine name, configures the address and starts the shell.' },
    who: INIT,
    see: ['nsenter --target <PID> --all sh'],
  },
  config: {
    label: { ru: 'Поле config.json у runc', en: 'The config.json field in runc' },
    src: 'text-3.ru.md: Урок 9, summary',
    what: { ru: 'Это те же шаги, что выполняет runc по `config.json`, только без урезания полномочий, seccomp и пространства имён USER, поэтому ваш `prior-box` изолирует взгляд, но не права.', en: 'These are the steps runc performs from `config.json`, only without trimming capabilities, seccomp and the USER namespace, so your `prior-box` isolates the view but not the rights.' },
    who: RUNC,
    see: ['runc spec', "jq 'keys' config.json"],
  },
  wait: {
    label: { ru: 'Процесс ждёт сигнала', en: 'The process waits for a signal' },
    sub: 'read go < /c/prior/go',
    src: PLAN,
    what: { ru: 'Runc делает те же шаги в той же последовательности, и чтобы процесс не начал работу раньше, чем хост закончит подготовку, он держит его на паузе до команды `runc start`.', en: 'runc takes the same steps in the same order, and so that the process does not start work before the host has finished preparing, it holds it paused until `runc start`.' },
    who: { ru: 'Оболочка, запущенная unshare, читает строку из канала mkfifo и до её прихода стоит.', en: 'The shell started by unshare reads a line from the mkfifo pipe and blocks until it arrives.' },
    see: ['pgrep -af "read go"', 'ls -l /c/prior/go'],
  },
  eFork: {
    label: 'fork',
    what: { ru: 'unshare с флагом --fork порождает дочерний процесс, и тот первым попадает в новое пространство имён PID с номером 1.', en: 'unshare with --fork spawns a child, which becomes the first process in the new PID namespace, with number 1.' },
    who: { ru: 'Команда unshare.', en: 'The unshare command.' },
    see: ['grep NSpid /proc/<PID>/status'],
  },
  eGo: {
    label: 'echo go',
    what: { ru: 'Строка, записанная в канал, будит ждущий процесс, и он запускает init.sh. У runc ту же роль играет команда runc start.', en: 'The line written into the pipe wakes the waiting process, and it runs init.sh. In runc, runc start plays the same part.' },
    who: YOU,
    see: ['echo go > /c/prior/go'],
  },
  eRun: {
    label: { ru: 'exec sh /c/prior/init.sh', en: 'exec sh /c/prior/init.sh' },
    what: { ru: 'Получив строку, оболочка заменяет себя скриптом init.sh, и дальше шаги идут уже внутри пространств имён контейнера.', en: 'Once it gets the line, the shell replaces itself with init.sh, and the next steps run inside the container’s namespaces.' },
    who: INIT,
    see: ['cat /c/prior/init.sh'],
  },

  'h.rootfs': { label: { ru: '1. Корень на overlayfs', en: '1. The root on overlayfs' }, sub: 'mount -t overlay … /c/prior/merged', what: { ru: 'Корень контейнера собирается из слоёв /lab/img/app и /lab/img/base и своего верхнего слоя в каталоге /c/prior/merged.', en: 'The container root is assembled from the /lab/img/app and /lab/img/base layers plus its own upper layer, in /c/prior/merged.' }, who: YOU, see: ['findmnt -t overlay /c/prior/merged'] },
  'h.cgroup': { label: { ru: '2. Контрольная группа с лимитами', en: '2. A control group with limits' }, sub: 'memory.max 64M, cpu.max 50000 100000, pids.max 32', what: { ru: 'Группа /sys/fs/cgroup/prior-box с лимитами: 64 МиБ памяти, половина ядра процессора и 32 процесса.', en: 'The /sys/fs/cgroup/prior-box group with limits: 64 MiB of memory, half a CPU core and 32 processes.' }, who: YOU, see: ['cat /sys/fs/cgroup/prior-box/memory.max', 'cat /sys/fs/cgroup/prior-box/cpu.max'] },
  'h.start': { label: { ru: '3. Процесс в новых пространствах', en: '3. A process in new namespaces' }, sub: 'unshare --pid --fork --mount --uts --ipc --net', what: { ru: 'Первый процесс контейнера запускается в новых пространствах имён PID, монтирования, UTS, IPC и сети и сразу встаёт ждать сигнала.', en: 'The container’s first process starts in new PID, mount, UTS, IPC and network namespaces and immediately waits for the signal.' }, who: YOU, see: ['lsns -p <PID>'] },
  'h.attach': { label: { ru: '4. Перенос в контрольную группу', en: '4. Into the control group' }, sub: 'echo <PID> > …/prior-box/cgroup.procs', what: { ru: 'Номер ждущего процесса записывается в cgroup.procs, и с этого момента лимиты действуют на него и на всех его потомков.', en: 'The waiting process’s number goes into cgroup.procs, and from then on the limits apply to it and all its descendants.' }, who: YOU, see: ['cat /proc/<PID>/cgroup'] },
  'h.wire': { label: { ru: '5. Кабель к мосту br-lab', en: '5. A cable to the br-lab bridge' }, sub: 'veth-prior-br master br-lab; veth-prior netns <PID>', what: { ru: 'Пара veth соединяет мост br-lab с сетевым пространством ждущего процесса: один конец подключён к мосту, другой перенесён внутрь.', en: 'A veth pair joins the br-lab bridge with the waiting process’s network namespace: one end on the bridge, the other moved inside.' }, who: YOU, see: ['bridge link', 'nsenter --target <PID> --net ip link'] },
  'h.go': { label: { ru: '6. Разрешение продолжить', en: '6. Permission to go on' }, sub: 'echo go > /c/prior/go', cardOf: 'eGo' },

  'i.private': { label: { ru: 'Монтирования не утекают', en: 'Mounts do not leak' }, sub: 'mount --make-rprivate /', what: { ru: 'Всё дерево монтирования нового пространства становится private, и дальнейшие монтирования не появятся на хосте.', en: 'The whole mount tree of the new namespace becomes private, so further mounts do not show up on the host.' }, who: INIT, see: ['findmnt -o TARGET,PROPAGATION'] },
  'i.pivot': { label: { ru: 'Смена корня', en: 'Changing the root' }, sub: 'pivot_root . .oldroot; umount -l /.oldroot', what: { ru: 'Новый корень монтируется сам на себя через mount --bind, pivot_root переносит старый корень в /.oldroot, и тот отмонтируется.', en: 'The new root is bind-mounted onto itself, pivot_root moves the old root to /.oldroot, and the old root is unmounted.' }, who: INIT, see: ['nsenter --target <PID> --mount findmnt /'] },
  'i.proc': { label: { ru: 'Свой /proc', en: 'Its own /proc' }, sub: 'mount -t proc proc /proc', what: { ru: 'procfs монтируется заново и привязывается к новому пространству PID, поэтому ps внутри видит только процессы контейнера.', en: 'procfs is mounted afresh and tied to the new PID namespace, so ps inside sees only the container’s processes.' }, who: INIT, see: ['nsenter --target <PID> --mount --pid ps'] },
  'i.hostname': { label: { ru: 'Имя машины', en: 'The machine name' }, sub: 'hostname prior-box', what: { ru: 'Имя меняется только в пространстве UTS контейнера.', en: 'The name changes only in the container’s UTS namespace.' }, who: INIT, see: ['nsenter --target <PID> --uts hostname'] },
  'i.addr': { label: { ru: 'Адрес и маршрут', en: 'Address and route' }, sub: '10.200.0.10/24, default via 10.200.0.1', what: { ru: 'Конец кабеля veth-prior внутри получает адрес, а маршрут по умолчанию ведёт к мосту br-lab.', en: 'The veth-prior end inside gets an address, and the default route leads to the br-lab bridge.' }, who: INIT, see: ['nsenter --target <PID> --net ip addr', 'nsenter --target <PID> --net ip route'] },
  'i.exec': { label: { ru: 'Программа контейнера', en: 'The container program' }, sub: 'exec sleep 100000', what: { ru: 'Скрипт заменяет себя программой контейнера, и она остаётся процессом номер 1.', en: 'The script replaces itself with the container program, which stays process 1.' }, who: INIT, see: ['grep NSpid /proc/<PID>/status'] },

  'c.rootfs': { label: 'root.path', what: { ru: 'Путь к корню внутри бандла. Готовит его containerd, а runc делает корнем.', en: 'The path to the root inside the bundle. containerd prepares it, and runc makes it the root.' }, who: RUNC, see: ["jq '.root' config.json"] },
  'c.cgroup': { label: 'linux.resources', what: { ru: 'Лимиты, которые runc пишет в файлы контрольной группы контейнера.', en: 'The limits runc writes into the container’s control group files.' }, who: RUNC, see: ["jq '.linux.resources' config.json"] },
  'c.start': { label: 'linux.namespaces', what: { ru: 'Список пространств имён, которые runc создаёт для первого процесса.', en: 'The list of namespaces runc creates for the first process.' }, who: RUNC, see: ["jq '.linux.namespaces' config.json"] },
  'c.attach': { label: 'linux.cgroupsPath', what: { ru: 'Путь контрольной группы, в которую runc помещает процесс до запуска программы.', en: 'The control group path where runc puts the process before the program starts.' }, who: RUNC, see: ["jq '.linux.cgroupsPath' config.json"] },
  'c.wire': { label: { ru: 'нет поля: CNI', en: 'no field: CNI' }, what: { ru: 'В config.json нет поля для сети. Кабель и адрес проводит CNI-плагин, которого вызывает containerd, или хук в разделе hooks.', en: 'config.json has no network field. The CNI plugin called by containerd, or a hook in the hooks section, brings the cable and the address.' }, who: { ru: 'containerd и CNI-плагин.', en: 'containerd and the CNI plugin.' }, see: ['ls /etc/cni/net.d'] },
  'c.go': { label: 'runc start (exec.fifo)', what: { ru: 'После runc create процесс runc init ждёт на канале exec.fifo в каталоге состояния контейнера. Команда runc start открывает канал, и процесс запускает программу.', en: 'After runc create, the runc init process waits on the exec.fifo pipe in the container’s state directory. runc start opens the pipe, and the process starts the program.' }, who: { ru: 'shim вызывает runc start.', en: 'The shim calls runc start.' }, see: ['ls /run/runc/<id>/'] },
  'c.private': { label: 'linux.rootfsPropagation', what: { ru: 'Режим распространения для корня. Без этого поля runc делает дерево rslave, а в скрипте урока — rprivate.', en: 'The propagation mode for the root. Without this field runc makes the tree rslave; the lesson script makes it rprivate.' }, who: RUNC, see: ["jq '.linux.rootfsPropagation' config.json"] },
  'c.pivot': { label: 'root.path', cardOf: 'c.rootfs' },
  'c.proc': { label: 'mounts', what: { ru: 'Список монтирований внутри контейнера: /proc, /dev, /sys и другие.', en: 'The mounts inside the container: /proc, /dev, /sys and others.' }, who: RUNC, see: ["jq '.mounts[].destination' config.json"] },
  'c.hostname': { label: 'hostname', what: { ru: 'Имя машины, которое runc задаёт в пространстве UTS контейнера.', en: 'The machine name runc sets in the container’s UTS namespace.' }, who: RUNC, see: ["jq '.hostname' config.json"] },
  'c.addr': { label: { ru: 'нет поля: CNI', en: 'no field: CNI' }, cardOf: 'c.wire' },
  'c.exec': { label: 'process.args', what: { ru: 'Программа и аргументы первого процесса. runc запускает её последней, вызовом execve.', en: 'The first process’s program and arguments. runc starts it last, with execve.' }, who: RUNC, see: ["jq '.process.args' config.json"] },
};
