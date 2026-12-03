// Words of deep.d.security. Russian texts marked `src` are quoted from the
// lead's entities.ru.md or lesson text; the rest is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const CAP_WHAT: Record<string, Bi> = {
  CHOWN: { ru: 'Разрешает менять владельца и группу любого файла.', en: 'Allows changing the owner and group of any file.' },
  DAC_OVERRIDE: { ru: 'Разрешает читать, писать и выполнять файлы в обход их прав доступа.', en: 'Allows reading, writing and executing files regardless of their permissions.' },
  FSETID: { ru: 'Разрешает не сбрасывать биты setuid и setgid, когда файл меняется.', en: 'Allows keeping the setuid and setgid bits when a file is modified.' },
  FOWNER: { ru: 'Разрешает действия, которые обычно доступны только владельцу файла, например chmod чужого файла.', en: 'Allows actions normally reserved for a file’s owner, such as chmod on someone else’s file.' },
  MKNOD: { ru: 'Разрешает создавать файлы устройств командой mknod.', en: 'Allows creating device files with mknod.' },
  NET_RAW: { ru: 'Разрешает открывать сырые сокеты, которыми, например, пользуется ping.', en: 'Allows opening raw sockets, which ping, for example, uses.' },
  SETGID: { ru: 'Разрешает процессу менять свой номер группы.', en: 'Allows a process to change its group id.' },
  SETUID: { ru: 'Разрешает процессу менять свой номер пользователя.', en: 'Allows a process to change its user id.' },
  SETFCAP: { ru: 'Разрешает записывать полномочия на исполняемые файлы.', en: 'Allows writing capabilities onto executable files.' },
  SETPCAP: { ru: 'Разрешает убирать полномочия из ограничивающего набора и менять наборы полномочий.', en: 'Allows dropping capabilities from the bounding set and changing capability sets.' },
  NET_BIND_SERVICE: { ru: 'Разрешает занимать порты ниже 1024.', en: 'Allows binding ports below 1024.' },
  SYS_CHROOT: { ru: 'Разрешает вызывать chroot.', en: 'Allows calling chroot.' },
  KILL: { ru: 'Разрешает посылать сигналы процессам других пользователей.', en: 'Allows sending signals to other users’ processes.' },
  AUDIT_WRITE: { ru: 'Разрешает писать записи в журнал аудита ядра.', en: 'Allows writing records to the kernel audit log.' },
};

const DOCKER_WHO: Bi = { ru: 'Docker и containerd записывают список в process.capabilities, runc урезает по нему полномочия.', en: 'Docker and containerd put the list into process.capabilities, and runc trims the capabilities to it.' };

const chip = (label: Bi | string, cardOf: string): ItemText => ({ label, cardOf });

export const text: Record<string, ItemText> = {
  proc: {
    label: { ru: 'Процесс контейнера: root, uid 0', en: 'Container process: root, uid 0' },
    sub: 'mount -t tmpfs none /mnt',
    what: { ru: 'Процесс root в контейнере пытается смонтировать файловую систему. Этот системный вызов проходит проверки сверху вниз; без привилегированного режима он остановится на полномочиях с ошибкой Operation not permitted, потому что монтирование требует CAP_SYS_ADMIN.', en: 'A root process in a container tries to mount a file system. The system call goes through the checks top to bottom; without privileged mode it stops at capabilities with Operation not permitted, because mounting needs CAP_SYS_ADMIN.' },
    who: { ru: 'Процесс запустил runc, а урезал его права по config.json.', en: 'runc started the process and cut its rights according to config.json.' },
    see: ['docker exec web mount -t tmpfs none /mnt', 'grep -E "Cap|Seccomp|NoNewPrivs" /proc/10872/status'],
  },
  object: {
    label: { ru: 'Объект ядра', en: 'A kernel object' },
    sub: { ru: 'файл, точка монтирования, интерфейс, модуль', en: 'a file, a mount, an interface, a module' },
    what: { ru: 'То, к чему обращается системный вызов. Вызов доходит до объекта, только если его пропустили все проверки выше.', en: 'What the system call is after. The call reaches it only if every check above let it through.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['strace -f -e trace=mount mount -t tmpfs none /mnt'],
  },
  'band.seccomp': {
    label: { ru: '1. Фильтр seccomp', en: '1. The seccomp filter' },
    src: 'seccomp',
    what: { ru: 'Seccomp — фильтр системных вызовов. Процесс устанавливает список правил, и ядро проверяет по нему каждый вызов: разрешить, вернуть ошибку или убить процесс. Профиль Docker по умолчанию запрещает больше сорока вызовов, которые контейнеру не нужны и опасны, например `kexec_load` или `reboot`. Режим видно в строке `Seccomp` файла `status`: 0 — фильтра нет, 2 — фильтр установлен.', en: 'Seccomp is a system call filter. A process installs a list of rules, and the kernel checks every call against it: allow, return an error, or kill the process. Docker’s default profile forbids more than forty calls a container does not need and that are dangerous, such as `kexec_load` or `reboot`. The mode shows in the `Seccomp` line of `status`: 0 means no filter, 2 means a filter is installed.' },
    who: { ru: 'runc устанавливает фильтр по разделу linux.seccomp перед запуском программы.', en: 'runc installs the filter from linux.seccomp before it starts the program.' },
    see: ['grep Seccomp /proc/10872/status'],
  },
  'band.caps': {
    label: { ru: '2. Полномочия', en: '2. Capabilities' },
    src: 'Полномочия (capabilities)',
    what: { ru: 'У процесса несколько наборов полномочий: ограничивающий (`bounding`) задаёт потолок, разрешённый (`permitted`) — что процесс может включить, действующий (`effective`) — что включено сейчас. Наборы видны в строках `Cap*` файла `/proc/<номер>/status`, а расшифровывает их `capsh --decode`. В Kubernetes их меняют в `securityContext.capabilities` пода.', en: 'A process has several capability sets: `bounding` sets the ceiling, `permitted` is what the process may turn on, `effective` is what is on right now. The sets appear in the `Cap*` lines of `/proc/<pid>/status`, and `capsh --decode` decodes them. In Kubernetes they are changed in the pod’s `securityContext.capabilities`.' },
    who: { ru: 'runc урезает наборы по process.capabilities.', en: 'runc trims the sets from process.capabilities.' },
    see: ['grep Cap /proc/10872/status', 'capsh --decode=00000000a80425fb'],
  },
  'band.userns': {
    label: { ru: '3. Пространство имён USER', en: '3. The USER namespace' },
    src: 'Пространство имён USER и uid_map',
    what: { ru: 'Root внутри такого пространства получает полные полномочия, но только над объектами своего пространства: может настроить свою сеть или подключить свою файловую систему, однако не может прочитать файл хоста, принадлежащий настоящему root, или загрузить модуль ядра. Если процесс сбежит из контейнера, на хосте он окажется непривилегированным пользователем. В Kubernetes это включается параметром пода `hostUsers: false`.', en: 'Root inside such a namespace gets full capabilities, but only over the objects of its own namespace: it can configure its own network or mount its own file system, yet it cannot read a host file owned by the real root or load a kernel module. If the process escapes the container, on the host it is an unprivileged user. In Kubernetes this is turned on with the pod setting `hostUsers: false`.' },
    who: { ru: 'runc создаёт пространство по linux.namespaces и пишет uid_map по linux.uidMappings.', en: 'runc creates the namespace from linux.namespaces and writes uid_map from linux.uidMappings.' },
    see: ['cat /proc/10872/uid_map', 'cat /proc/10872/gid_map'],
  },
  'band.lsm': {
    label: { ru: '4. Модуль безопасности: AppArmor или SELinux', en: '4. Security module: AppArmor or SELinux' },
    src: 'AppArmor и SELinux',
    what: { ru: 'AppArmor и SELinux — модули безопасности ядра (LSM), которые ограничивают доступ процесса к файлам, сокетам и другим объектам по правилам, заданным администратором, независимо от прав root. Docker на Ubuntu применяет к контейнерам профиль AppArmor `docker-default`, на Red Hat — метки SELinux. Активные модули перечислены в файле `/sys/kernel/security/lsm`.', en: 'AppArmor and SELinux are kernel security modules (LSMs) that restrict a process’s access to files, sockets and other objects by rules the administrator set, regardless of root rights. On Ubuntu Docker applies the AppArmor profile `docker-default` to containers; on Red Hat, SELinux labels. The active modules are listed in `/sys/kernel/security/lsm`.' },
    who: { ru: 'Профиль назначает runc по полям process.apparmorProfile и process.selinuxLabel.', en: 'runc assigns the profile from process.apparmorProfile and process.selinuxLabel.' },
    see: ['cat /proc/10872/attr/current', 'cat /sys/kernel/security/lsm'],
  },
  'band.masked': {
    label: { ru: '5. Скрытые пути и пути только для чтения', en: '5. Masked and read-only paths' },
    src: 'text-3.ru.md: Урок 8, lsm',
    what: { ru: 'Кроме того, runc скрывает и делает доступными только для чтения опасные пути: монтирует пустые файлы поверх `/proc/kcore`, `/proc/keys`, `/proc/timer_list` и других, через которые можно прочитать память ядра или сведения о хосте, а `/proc/sys` и `/sys` монтирует только для чтения.', en: 'runc also hides dangerous paths and makes others read-only: it mounts empty files over `/proc/kcore`, `/proc/keys`, `/proc/timer_list` and others that could reveal kernel memory or host details, and mounts `/proc/sys` and `/sys` read-only.' },
    who: { ru: 'runc по полям linux.maskedPaths и linux.readonlyPaths.', en: 'runc, from linux.maskedPaths and linux.readonlyPaths.' },
    see: ['nsenter --target 10872 --mount findmnt /proc/kcore'],
  },
  capsGroup: {
    label: { ru: '14 полномочий Docker по умолчанию', en: 'Docker’s 14 default capabilities' },
    src: 'Полномочия (capabilities)',
    what: { ru: 'Процесс root в контейнере получает от Docker только 14 полномочий из примерно сорока, и поэтому, например, не может изменить сетевые интерфейсы или загрузить модуль ядра.', en: 'A root process in a container gets only 14 of about forty capabilities from Docker, so it cannot, for example, change network interfaces or load a kernel module.' },
    who: DOCKER_WHO,
    see: ['docker run --rm alpine grep Cap /proc/1/status', 'capsh --decode=00000000a80425fb'],
  },
  nnp: {
    label: 'no_new_privs',
    sub: { ru: 'NoNewPrivs: 1 с --security-opt no-new-privileges', en: 'NoNewPrivs: 1 with --security-opt no-new-privileges' },
    src: 'no_new_privs',
    what: { ru: 'Флаг `no_new_privs` запрещает процессу и всем его потомкам получать новые права при запуске программ. С ним не действуют программы с битом setuid, например `sudo` или `su`, и полномочия, записанные на файлах. Флаг можно только включить, выключить его нельзя. Docker включает его опцией `--security-opt no-new-privileges`, Kubernetes — параметром `allowPrivilegeEscalation: false`.', en: 'The `no_new_privs` flag forbids a process and all its descendants to gain new privileges when they run programs. With it, setuid programs such as `sudo` or `su` and file capabilities have no effect. The flag can only be turned on, never off. Docker sets it with `--security-opt no-new-privileges`, Kubernetes with `allowPrivilegeEscalation: false`.' },
    who: { ru: 'runc по полю process.noNewPrivileges.', en: 'runc, from process.noNewPrivileges.' },
    see: ['grep NoNewPrivs /proc/10872/status'],
  },
  privAll: {
    label: { ru: 'privileged: все 41 полномочие', en: 'privileged: all 41 capabilities' },
    src: 'text-3.ru.md: Урок 8, caps',
    what: { ru: 'Флаг `--privileged` у Docker и `privileged: true` у пода возвращают процессу все полномочия, все устройства хоста и снимают остальные ограничения этого урока, поэтому привилегированный контейнер почти не отличается от процесса на хосте.', en: 'Docker’s `--privileged` flag and a pod’s `privileged: true` give the process all capabilities and all host devices back and remove the other restrictions of this lesson, so a privileged container is hardly different from a process on the host.' },
    who: { ru: 'Docker или kubelet по настройке контейнера.', en: 'Docker or kubelet, from the container settings.' },
    see: ['docker run --rm --privileged alpine grep Cap /proc/1/status'],
  },
  eExec: {
    label: { ru: 'при\nexecve', en: 'on\nexecve' },
    what: { ru: 'Флаг no_new_privs проверяется не на каждом вызове, а при запуске программы вызовом execve: биты setuid и полномочия на файле тогда не дают новых прав.', en: 'no_new_privs is not checked on every call but when a program is started with execve: setuid bits and file capabilities then grant nothing new.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['grep NoNewPrivs /proc/10872/status'],
  },
  step0: { label: { ru: 'системный вызов mount()', en: 'the mount() system call' }, what: { ru: 'Процесс просит ядро выполнить действие. Первой его встречает проверка seccomp на входе в ядро.', en: 'The process asks the kernel to do something. The seccomp check meets the call first, at the kernel entry.' }, who: { ru: 'Процесс контейнера.', en: 'The container process.' }, see: ['strace -f mount -t tmpfs none /mnt'] },
  step1: { label: { ru: 'фильтр пропустил вызов', en: 'the filter let it through' }, what: { ru: 'Вызов mount не запрещён профилем по умолчанию, поэтому ядро начинает его выполнять и проверяет права.', en: 'mount is not forbidden by the default profile, so the kernel starts running it and checks rights.' }, who: { ru: 'Ядро.', en: 'The kernel.' }, see: ['grep Seccomp /proc/10872/status'] },
  step2: { label: { ru: 'полномочие в своём user ns', en: 'capability in its user ns' }, what: { ru: 'Ядро проверяет нужное полномочие, для mount это CAP_SYS_ADMIN, относительно пространства имён USER, которому принадлежит объект. Без этого полномочия вызов завершается ошибкой EPERM.', en: 'The kernel checks the capability needed, CAP_SYS_ADMIN for mount, relative to the USER namespace that owns the object. Without it the call fails with EPERM.' }, who: { ru: 'Ядро.', en: 'The kernel.' }, see: ['grep CapEff /proc/10872/status'] },
  step3: { label: { ru: 'проверка профиля LSM', en: 'the LSM profile check' }, what: { ru: 'Даже с полномочием модуль безопасности может запретить действие по своему профилю.', en: 'Even with the capability, the security module may forbid the action by its profile.' }, who: { ru: 'Ядро, модуль AppArmor или SELinux.', en: 'The kernel, the AppArmor or SELinux module.' }, see: ['dmesg | grep -i apparmor'] },
  step4: { label: { ru: 'путь в дереве контейнера', en: 'the path in the container tree' }, what: { ru: 'Путь разрешается в дереве монтирования контейнера, где опасные файлы закрыты пустыми файлами, а часть каталогов доступна только для чтения.', en: 'The path is resolved in the container’s mount tree, where dangerous files are covered with empty ones and some directories are read-only.' }, who: { ru: 'Ядро.', en: 'The kernel.' }, see: ['nsenter --target 10872 --mount findmnt'] },
  step5: { label: { ru: 'доступ к объекту', en: 'access to the object' }, what: { ru: 'Все проверки пройдены, и ядро выполняет действие.', en: 'Every check passed, and the kernel does the work.' }, who: { ru: 'Ядро.', en: 'The kernel.' }, see: ['findmnt /mnt'] },

  'seccomp.0': chip('Seccomp: 2', 'band.seccomp'),
  'seccomp.1': chip('kexec_load → EPERM', 'band.seccomp'),
  'seccomp.2': chip('reboot → EPERM', 'band.seccomp'),
  'seccomp.0.priv': chip('Seccomp: 0', 'privAll'),
  'seccomp.1.priv': chip({ ru: 'фильтра нет', en: 'no filter' }, 'privAll'),
  'seccomp.2.priv': chip({ ru: 'все вызовы проходят', en: 'every call passes' }, 'privAll'),
  'caps.0': chip('CapBnd: 00000000a80425fb', 'band.caps'),
  'caps.1': chip('CapPrm: 00000000a80425fb', 'band.caps'),
  'caps.2': chip('CapEff: 00000000a80425fb', 'band.caps'),
  'caps.0.priv': chip('CapBnd: 000001ffffffffff', 'privAll'),
  'caps.1.priv': chip('CapPrm: 000001ffffffffff', 'privAll'),
  'caps.2.priv': chip('CapEff: 000001ffffffffff', 'privAll'),
  'userns.0': chip('uid_map: 0 100000 65536', 'band.userns'),
  'userns.1': chip({ ru: 'root внутри = 100000', en: 'root inside = 100000' }, 'band.userns'),
  'userns.2': chip('hostUsers: false', 'band.userns'),
  'lsm.0': chip('AppArmor: docker-default', 'band.lsm'),
  'lsm.1': chip('SELinux: container_t', 'band.lsm'),
  'lsm.2': chip('/sys/kernel/security/lsm', 'band.lsm'),
  'lsm.0.priv': chip('AppArmor: unconfined', 'privAll'),
  'lsm.1.priv': chip('SELinux: spc_t', 'privAll'),
  'lsm.2.priv': chip({ ru: 'профиль не назначен', en: 'no profile assigned' }, 'privAll'),
  'masked.0': chip('/proc/kcore ← /dev/null', 'band.masked'),
  'masked.1': chip('/proc/keys ← /dev/null', 'band.masked'),
  'masked.2': chip({ ru: '/proc/sys: только чтение', en: '/proc/sys: read-only' }, 'band.masked'),
  'masked.0.priv': chip({ ru: '/proc/kcore виден', en: '/proc/kcore visible' }, 'privAll'),
  'masked.1.priv': chip({ ru: '/proc/keys виден', en: '/proc/keys visible' }, 'privAll'),
  'masked.2.priv': chip({ ru: '/proc/sys: запись', en: '/proc/sys: writable' }, 'privAll'),
};

for (const [cap, what] of Object.entries(CAP_WHAT)) {
  text[`cap.${cap}`] = { label: `CAP_${cap}`, what, who: DOCKER_WHO, see: ['grep CapEff /proc/10872/status', `capsh --decode=00000000a80425fb | tr ',' '\\n' | grep -i ${cap.toLowerCase()}`] };
}
