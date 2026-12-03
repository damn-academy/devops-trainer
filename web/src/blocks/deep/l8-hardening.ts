// Lesson 8 «Что ещё делает runc: полномочия, seccomp и скрытые пути»
// (text-3.ru.md). Portions: the hook and capabilities, the capability sets
// and their masks, the steps with capsh and the quiz; seccomp, the security
// modules, hidden paths and no_new_privs, the table and the comparison with a
// runc container; the summary.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { HARDENING_LAB } from '../training/tasks-hardening';
import { S, src } from './sources';
import { figure, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const HARDENING_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.hardening-mount',
    bi(
      'В контейнере процесс работает от root, но `mount -t tmpfs none /mnt` отвечает Operation not permitted. Почему?',
      'In a container the process runs as root, but `mount -t tmpfs none /mnt` answers Operation not permitted. Why?',
    ),
    options(
      bi('У процесса контейнера по умолчанию нет полномочия `CAP_SYS_ADMIN`, а монтирование требует его.', 'By default the container’s process has no `CAP_SYS_ADMIN` capability, and mounting requires it.'),
      [bi('В контейнере нет каталога /mnt.', 'There is no directory /mnt in the container.'), bi('Тогда ошибка была бы No such file or directory.', 'Then the error would be No such file or directory.')],
      [bi('Модуль ядра tmpfs загружен только на хосте, а в пространство имён контейнера загруженные модули не попадают.', 'The tmpfs kernel module is loaded only on the host, and loaded modules do not reach the container’s namespace.'), bi('Ядро у контейнера и хоста общее, и tmpfs встроена в него. Ошибка Operation not permitted говорит о нехватке прав, а не о файловой системе.', 'The container and the host share one kernel, and tmpfs is built into it. The error Operation not permitted is about missing rights, not about the filesystem.')],
    ),
    ['deep.capability'],
  ),
  mcq(
    'deep.q.hardening-privileged',
    bi('Что значит `privileged: true` у пода?', 'What does `privileged: true` on a pod mean?'),
    options(
      bi(
        'Процесс получает все полномочия, доступ ко всем устройствам хоста, и снимаются ограничения seccomp, AppArmor и скрытых путей.',
        'The process gets all capabilities and access to all of the host’s devices, and the restrictions of seccomp, AppArmor and the hidden paths are lifted.',
      ),
      [
        bi('Под получает приоритет у планировщика.', 'The pod gets priority with the scheduler.'),
        bi('Приоритет задаётся `priorityClassName`, а `privileged` касается прав процесса.', 'Priority is set by `priorityClassName`; `privileged` is about the process’s rights.'),
      ],
    ),
    ['deep.capability'],
  ),
];

export const hardening: Lesson = {
  id: 'deep.hardening',
  block: 'deep',
  title: bi('Что ещё делает runc: полномочия, seccomp и скрытые пути', 'What else runc does: capabilities, seccomp and hidden paths'),
  summary: bi(
    'Пространства имён изолируют взгляд, а права урезают полномочия, seccomp, AppArmor или SELinux, пространство имён USER, скрытые пути и `no_new_privs`.',
    'Namespaces isolate the view, while rights are cut down by capabilities, seccomp, AppArmor or SELinux, the USER namespace, hidden paths and `no_new_privs`.',
  ),
  introduces: ['deep.no-new-privs', 'deep.seccomp', 'deep.lsm'],
  uses: ['deep.capability', 'deep.runc', 'deep.userns', 'deep.namespace'],
  tier: 'core',
  minutes: 45,
  sources: src([S.capabilities, S.seccomp, S.runc, S.k8sSecurityContext, S.k8sSeccomp], [S.ruCapsArch, S.capabilities, S.seccomp, S.k8sSecurityContext]),
  sections: [
    text(
      'hook',
      'Контейнер, который вы соберёте руками в следующем уроке, будет изолировать взгляд, но не права. Процесс в нём увидит только свои процессы, свою сеть и свои файлы, но останется полноценным root хоста: сможет загрузить модуль ядра, перемонтировать файловую систему или прочитать память ядра через `/proc/kcore`. Runc и контейнерные среды поверх изоляции взгляда урезают права процесса ещё несколькими механизмами. Без них контейнер был бы ширмой, а не границей.',
      'The container you will build by hand in the next lesson will isolate the view but not the rights. A process in it will see only its own processes, its own network and its own files, yet it will stay a full root of the host: it can load a kernel module, remount a filesystem or read the kernel’s memory through `/proc/kcore`. On top of isolating the view, runc and the container runtimes cut down the process’s rights with several more mechanisms. Without them a container would be a screen, not a boundary.',
      'hook',
    ),
    text(
      'caps',
      'Раньше в Linux было два вида процессов: процессы root могли всё, а остальные проверялись по правам файлов. С ядра 2.2 всемогущество root разделено на [[deep.capability|полномочия]] (capabilities), отдельные права, которые можно выдавать и отнимать по одному. Полномочие `CAP_NET_BIND_SERVICE` позволяет занимать порты ниже 1024, `CAP_NET_ADMIN` — настраивать сеть, `CAP_SYS_ADMIN` — монтировать файловые системы и делать ещё десятки вещей, `CAP_SYS_MODULE` — загружать модули ядра, `CAP_SYS_TIME` — менять часы машины. Сейчас полномочий больше сорока.\n\nDocker и containerd по умолчанию оставляют процессу контейнера четырнадцать полномочий: те, без которых не работают обычные программы, вроде смены владельца файла, смены пользователя и открытия низких портов. Опасные полномочия, `CAP_SYS_ADMIN`, `CAP_NET_ADMIN`, `CAP_SYS_MODULE` и другие, у процесса отняты, поэтому root в контейнере не может настроить сеть или смонтировать диск. Посмотреть полномочия процесса можно в строках `CapEff` и `CapBnd` файла `/proc/<номер>/status`, а расшифровать маску — командой `capsh --decode=<маска>`. В Kubernetes их меняют полем `securityContext.capabilities` контейнера: например, `drop: ["ALL"]` отнимает все, а `add: ["NET_BIND_SERVICE"]` возвращает одно. Флаг `--privileged` у Docker и `privileged: true` у пода возвращают процессу все полномочия, все устройства хоста и снимают остальные ограничения этого урока, поэтому привилегированный контейнер почти не отличается от процесса на хосте.',
      'Linux used to have two kinds of processes: root processes could do anything, and the rest were checked against file permissions. Since kernel 2.2 root’s omnipotence has been split into [[deep.capability|capabilities]], separate rights that can be granted and taken away one by one. The capability `CAP_NET_BIND_SERVICE` allows taking ports below 1024, `CAP_NET_ADMIN` allows configuring the network, `CAP_SYS_ADMIN` allows mounting filesystems and dozens of other things, `CAP_SYS_MODULE` allows loading kernel modules, and `CAP_SYS_TIME` allows changing the machine’s clock. Today there are more than forty capabilities.\n\nBy default Docker and containerd leave the container’s process fourteen capabilities: the ones ordinary programs cannot work without, such as changing a file’s owner, switching users and opening low ports. The dangerous capabilities, `CAP_SYS_ADMIN`, `CAP_NET_ADMIN`, `CAP_SYS_MODULE` and others, are taken away from the process, so root in a container cannot configure the network or mount a disk. You can see a process’s capabilities in the lines `CapEff` and `CapBnd` of the file `/proc/<number>/status`, and decode a mask with `capsh --decode=<mask>`. In Kubernetes they are changed in the container’s `securityContext.capabilities` field: for example, `drop: ["ALL"]` takes all of them away, and `add: ["NET_BIND_SERVICE"]` gives one back. Docker’s `--privileged` flag and a pod’s `privileged: true` give the process back all capabilities and all of the host’s devices and lift the other restrictions of this lesson, so a privileged container hardly differs from a process on the host.',
    ),
    text(
      'about-capability-sets',
      'У процесса несколько наборов полномочий: ограничивающий (`bounding`) задаёт потолок, разрешённый (`permitted`) — что процесс может включить, действующий (`effective`) — что включено сейчас. Наборы видны в строках `Cap*` файла `/proc/<номер>/status`, а расшифровывает их `capsh --decode`. В Kubernetes их меняют в `securityContext.capabilities` пода.',
      'A process has several sets of capabilities: the bounding set (`bounding`) sets the ceiling, the permitted set (`permitted`) is what the process may turn on, and the effective set (`effective`) is what is on right now. The sets are visible in the `Cap*` lines of the file `/proc/<number>/status`, and `capsh --decode` decodes them. In Kubernetes they are changed in the pod’s `securityContext.capabilities`.',
    ),
    figure(
      'fig-caps',
      `
 /proc/<pid>/status: one bit per capability, bit 0 on the right

 root shell on the host        CapEff: 000001ffffffffff   all 41 bits set
                               CapBnd: 000001ffffffffff
 bash under                    CapEff: 000001ffffffefff   bit 12 cleared
 capsh --drop=cap_net_admin -- CapBnd: 000001ffffffefff   in both sets
 docker container (default)    CapEff: 00000000a80425fb   14 bits set
                               CapBnd: 00000000a80425fb

   ...f e f f f   hex
      1110 1111 1111 1111
         └── bit 12 = cap_net_admin = 0

 capsh --decode=00000000a80425fb
 0x00000000a80425fb=cap_chown,cap_dac_override,cap_fowner,cap_fsetid,
   cap_kill,cap_setgid,cap_setuid,cap_setpcap,cap_net_bind_service,
   cap_net_raw,cap_sys_chroot,cap_mknod,cap_audit_write,cap_setfcap
`,
    ),
    step('try-caps', HARDENING_LAB, ['mine', 'drop'], {
      intro: bi(
        'Вы root на машине Linux в браузере. На ней уже работает контейнер `prior-box`, запущенный через runc.',
        'You are root on a Linux machine in your browser. The container `prior-box`, started through runc, is already running on it.',
      ),
    }),
    quiz('quiz-caps', 'deep.q.hardening-mount', 'deep.q.hardening-privileged'),
    text(
      'seccomp',
      'Даже с урезанными полномочиями процесс может вызывать любые системные вызовы ядра, а их больше трёхсот, и в редких из них находят уязвимости. Фильтр [[deep.seccomp|seccomp]] (secure computing) позволяет запретить процессу отдельные системные вызовы: при вызове запрещённого ядро вернёт ошибку или завершит процесс. Профиль Docker по умолчанию запрещает несколько десятков вызовов, которые обычным программам не нужны, например `kexec_load`, `reboot`, `add_key`, вызовы для работы с модулями ядра. Включён ли фильтр, видно в строке `Seccomp` файла `/proc/<номер>/status`: 0 значит, что фильтра нет, 2 — что фильтр работает. В Kubernetes профиль по умолчанию включается полем `seccompProfile: {type: RuntimeDefault}`.',
      'Even with cut-down capabilities a process can make any of the kernel’s system calls, and there are more than three hundred of them, and vulnerabilities turn up in a few of them now and then. The [[deep.seccomp|seccomp]] filter (secure computing) lets you forbid a process individual system calls: when it makes a forbidden call, the kernel returns an error or kills the process. Docker’s default profile forbids a few dozen calls that ordinary programs do not need, for example `kexec_load`, `reboot`, `add_key` and the calls that work with kernel modules. Whether the filter is on is visible in the `Seccomp` line of the file `/proc/<number>/status`: 0 means there is no filter, 2 means a filter is working. In Kubernetes the default profile is turned on with the field `seccompProfile: {type: RuntimeDefault}`.',
    ),
    text(
      'lsm',
      'Ещё один слой защиты дают [[deep.lsm|модули безопасности ядра]] AppArmor (в Ubuntu и Debian) и SELinux (в Red Hat и Fedora). Они проверяют каждое обращение к файлу и другим ресурсам по своим правилам, независимо от прав доступа и полномочий. Контейнерные среды назначают контейнеру профиль, по которому, например, процессу запрещено писать в `/proc/sys` и монтировать файловые системы.\n\nКроме того, runc скрывает и делает доступными только для чтения опасные пути: монтирует пустые файлы поверх `/proc/kcore`, `/proc/keys`, `/proc/timer_list` и других, через которые можно прочитать память ядра или сведения о хосте, а `/proc/sys` и `/sys` монтирует только для чтения. Наконец, флаг `no_new_privs` запрещает процессу и его потомкам получать новые права через программы с битом setuid, например через `sudo` или `su`. В `/proc/<номер>/status` он виден в строке `NoNewPrivs`.',
      'Another layer of protection comes from the [[deep.lsm|kernel security modules]] AppArmor (in Ubuntu and Debian) and SELinux (in Red Hat and Fedora). They check every access to a file and to other resources against their own rules, regardless of access permissions and capabilities. Container runtimes assign the container a profile under which, for example, the process may not write to `/proc/sys` or mount filesystems.\n\nOn top of that, runc hides dangerous paths and makes them read-only: it mounts empty files over `/proc/kcore`, `/proc/keys`, `/proc/timer_list` and others through which one could read the kernel’s memory or details about the host, and it mounts `/proc/sys` and `/sys` read-only. Finally, the `no_new_privs` flag forbids the process and its descendants to gain new rights through programs with the setuid bit, for example through `sudo` or `su`. In `/proc/<number>/status` it shows up in the `NoNewPrivs` line.',
    ),
    text(
      'table',
      '| Механизм | Что делает | У контейнера, собранного руками |\n|---|---|---|\n| полномочия | урезают права root до списка | все полномочия root |\n| seccomp | запрещает отдельные системные вызовы | фильтра нет |\n| AppArmor, SELinux | проверяют обращения по правилам | профиля нет |\n| пространство имён USER | делает root внутри непривилегированным снаружи | root равен root хоста |\n| скрытые пути | прячут `/proc/kcore`, `/proc/keys` и другие | пути видны |\n| `no_new_privs` | запрещает повышать права через setuid | повышать можно |',
      '| Mechanism | What it does | In the container built by hand |\n|---|---|---|\n| capabilities | cut root’s rights down to a list | all of root’s capabilities |\n| seccomp | forbids individual system calls | no filter |\n| AppArmor, SELinux | check accesses against rules | no profile |\n| USER namespace | makes root inside unprivileged outside | root equals the host’s root |\n| hidden paths | hide `/proc/kcore`, `/proc/keys` and others | the paths are visible |\n| `no_new_privs` | forbids raising rights through setuid | rights can be raised |',
    ),
    ...diagram('deep.d.security'),
    step('try-compare', HARDENING_LAB, ['compare']),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пространства имён изолируют взгляд, а права урезают полномочия, seccomp, AppArmor или SELinux, пространство имён USER, скрытые пути и `no_new_privs`. Runc включает их по `config.json`, и у контейнера Docker по умолчанию четырнадцать полномочий вместо сорока с лишним. Контейнер, собранный только из пространств имён и контрольной группы, остаётся root хоста.',
        'Namespaces isolate the view, while rights are cut down by capabilities, seccomp, AppArmor or SELinux, the USER namespace, hidden paths and `no_new_privs`. Runc turns them on from `config.json`, and a Docker container has fourteen capabilities by default instead of forty-odd. A container built only from namespaces and a cgroup stays root of the host.',
      ),
    },
    practice('hardening'),
  ],
};
