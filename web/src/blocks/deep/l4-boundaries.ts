// Lesson 4 «Чего пространства имён не изолируют» (text-2.ru.md). Portions:
// the hook (Dirty Pipe); what stays shared, with the capabilities entity
// before it and a quiz after it; the sandboxes with their own kernel; the
// USER namespace with the step in eve's user namespace and its quiz; the
// step that reads /proc from inside all the namespaces.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { BOUNDARIES_LAB } from '../training/tasks-boundaries';
import { S, src } from './sources';
import { figure, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const BOUNDARIES_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.boundaries-shared',
    kind: 'multi',
    prompt: bi('Что остаётся общим для контейнера и хоста?', 'What stays shared between a container and the host?'),
    options: [
      { id: 'a', text: bi('Ядро и его уязвимости', 'The kernel and its vulnerabilities'), correct: true },
      { id: 'b', text: bi('Часы реального времени', 'The real-time clock'), correct: true },
      { id: 'c', text: bi('Сведения о памяти в /proc/meminfo', 'The memory information in /proc/meminfo'), correct: true },
      { id: 'd', text: bi('Список процессов', 'The list of processes'), why: bi('Его отделяет пространство имён PID', 'The PID namespace separates it') },
      { id: 'e', text: bi('Имя машины', 'The machine name'), why: bi('Его отделяет пространство имён UTS', 'The UTS namespace separates it') },
    ],
    concepts: ['deep.shared-kernel'],
  },
  mcq(
    'deep.q.boundaries-hostusers',
    bi(
      'В контейнере с `hostUsers: false` процесс работает от root и сумел выбраться в файловую систему узла. Какие у него права там?',
      'In a container with `hostUsers: false` a process runs as root and has managed to get out into the node’s filesystem. What rights does it have there?',
    ),
    options(
      bi('Права того непривилегированного пользователя, на которого отображён root контейнера, например номера 100000.', 'The rights of the unprivileged user that the container’s root is mapped to, for example number 100000.'),
      [bi('Права root узла.', 'The rights of the node’s root.'), bi('Так было бы без пространства имён USER.', 'That would be the case without a USER namespace.')],
      [bi('Права root узла, но только на чтение: пространство имён USER разрешает читать файлы хоста и запрещает их менять.', 'The rights of the node’s root, but read-only: the USER namespace lets it read the host’s files and forbids changing them.'), bi('Пространство имён USER не делит права на чтение и запись. Снаружи процесс — обычный пользователь, на которого отображён root контейнера.', 'The USER namespace does not split rights into reading and writing. Outside, the process is the ordinary user the container’s root is mapped to.')],
    ),
    ['deep.userns'],
  ),
];

export const boundaries: Lesson = {
  id: 'deep.boundaries',
  block: 'deep',
  title: bi('Чего пространства имён не изолируют', 'What namespaces do not isolate'),
  summary: bi(
    'Пространства имён отделяют таблицы, но ядро, часы реального времени, устройства, модули и часть `/proc` и `/sys` остаются общими, поэтому ошибка ядра срабатывает из любого контейнера.',
    'Namespaces separate tables, but the kernel, the real-time clock, devices, modules and part of `/proc` and `/sys` stay shared, so a kernel bug fires from any container.',
  ),
  introduces: ['deep.shared-kernel', 'deep.userns'],
  uses: ['deep.namespace', 'deep.capability', 'deep.pod'],
  tier: 'core',
  minutes: 35,
  sources: src(
    [S.dirtyPipe, S.namespaces, S.userNs, S.capabilities, S.k8sUserNs, S.k8sRuntimeClass, S.gvisor, S.kata],
    [S.ruNamespacesWiki, S.ruCapsArch, S.userNs, S.k8sUserNs, S.k8sRuntimeClass],
  ),
  sections: [
    text(
      'hook',
      'В марте 2022 года в ядре Linux нашли уязвимость Dirty Pipe. Она позволяла обычному процессу записать данные в файл, открытый только для чтения, и тем самым, например, вписать себя в `/etc/passwd`. Контейнеры от неё не защищали: процесс в контейнере работает на том же ядре, что и хост, и ошибка ядра срабатывала из любого контейнера. Этот урок о том, где проходит граница изоляции контейнера и что лежит по другую сторону от неё.',
      'In March 2022 a vulnerability called Dirty Pipe was found in the Linux kernel. It let an ordinary process write data into a file opened read-only and so, for example, add itself to `/etc/passwd`. Containers gave no protection against it: a process in a container runs on the same kernel as the host, and the kernel bug fired from any container. This lesson is about where a container’s isolation boundary runs and what lies on the other side of it.',
      'hook',
    ),
    // Entity «Полномочия (capabilities)», paragraph 1 (entities.ru.md): the next portion names CAP_SYS_TIME.
    text(
      'about-capabilities',
      'Раньше в Linux было два вида процессов: root, которому можно всё, и остальные. Полномочия делят права root на десятки отдельных: `CAP_NET_ADMIN` разрешает настраивать сеть, `CAP_SYS_ADMIN` — подключать файловые системы и многое другое, `CAP_NET_BIND_SERVICE` — занимать порты ниже 1024. Процесс root в контейнере получает от Docker только 14 полномочий из примерно сорока, и поэтому, например, не может изменить сетевые интерфейсы или загрузить модуль ядра.',
      'Linux used to have two kinds of processes: root, which may do anything, and all the rest. Capabilities split root’s rights into dozens of separate ones: `CAP_NET_ADMIN` allows configuring the network, `CAP_SYS_ADMIN` allows mounting filesystems and much more, `CAP_NET_BIND_SERVICE` allows taking ports below 1024. A root process in a container gets only 14 of about forty capabilities from Docker, and that is why it cannot, for example, change network interfaces or load a kernel module.',
    ),
    text(
      'shared',
      'Пространства имён делают копии отдельных таблиц ядра, но не всего ядра. Многое остаётся общим для всех процессов машины, и об этом нужно помнить, когда решают, можно ли запускать на одном узле код разных заказчиков.\n\nОбщим остаётся само ядро со всеми его ошибками: уязвимость в системном вызове одна на все контейнеры. Общими остаются часы реального времени: процесс с полномочием `CAP_SYS_TIME` меняет время всей машины, потому что пространство имён TIME сдвигает только часы MONOTONIC и BOOTTIME. Общими остаются модули ядра и устройства: привилегированный контейнер видит каталог `/dev` хоста и может читать диски напрямую. Общими остаются хранилище ключей ядра, часть файлов в `/proc` и `/sys`, по которым видны модель процессора, загрузка памяти и другие сведения о хосте. Поэтому контейнерные среды прячут часть этих путей, о чём пойдёт речь в уроке о runc.',
      'Namespaces make copies of individual kernel tables, but not of the whole kernel. Much stays shared by all the processes of the machine, and this has to be kept in mind when deciding whether code of different customers may run on one node.\n\nThe kernel itself stays shared, with all its bugs: a vulnerability in a system call is one for all containers. The real-time clock stays shared: a process with the capability `CAP_SYS_TIME` changes the time of the whole machine, because the TIME namespace shifts only the MONOTONIC and BOOTTIME clocks. Kernel modules and devices stay shared: a privileged container sees the host’s `/dev` directory and can read disks directly. The kernel keyring stays shared, and so does part of the files in `/proc` and `/sys`, through which the CPU model, the memory load and other facts about the host are visible. That is why container runtimes hide some of these paths, which the lesson on runc will cover.',
    ),
    ...diagram('deep.d.shared-kernel'),
    figure(
      'fig-shared',
      `
 separate for each container (namespaces)     shared by every container on the node
 ────────────────────────────────────────     ─────────────────────────────────────
  pid     the process table                     the kernel and its bugs
  net     interfaces, routes, ports             CLOCK_REALTIME (the date and time)
  mnt     the mount tree                        kernel modules, devices in /dev
  uts     the machine name                      the kernel keyring
  ipc     message queues, shared memory         /proc/cpuinfo, /proc/meminfo
  user    user and group numbers                much of /proc/sys and /sys
  time    MONOTONIC and BOOTTIME only
`,
    ),
    text(
      'sandboxes',
      'Для кода, которому не доверяют, существуют среды с более сильной изоляцией. Среда gVisor ставит между контейнером и ядром собственное ядро, написанное на Go и работающее в пространстве пользователя, а Kata Containers запускает каждый под в лёгкой виртуальной машине со своим ядром. Обе среды подключаются к Kubernetes как обычные контейнерные среды, и для пода их выбирают настройкой `runtimeClassName`.',
      'For code that is not trusted there are runtimes with stronger isolation. The gVisor runtime puts its own kernel between the container and the host kernel, written in Go and running in user space, while Kata Containers runs each pod in a lightweight virtual machine with its own kernel. Both runtimes plug into Kubernetes as ordinary container runtimes, and a pod picks one with the `runtimeClassName` setting.',
    ),
    figure(
      'fig-sandboxes',
      `
      runc                      gVisor (runsc)                Kata Containers
 ┌──────────────┐           ┌──────────────┐           ┌─────────────────────────┐
 │  container   │           │  container   │           │ VM   ┌──────────────┐   │
 └──────┬───────┘           └──────┬───────┘           │      │  container   │   │
        │ system calls             │ system calls      │      └──────┬───────┘   │
        │                   ┌──────▼───────┐           │      guest kernel       │
        │                   │ gVisor kernel│           └────────────┬────────────┘
        │                   │ (Go, user    │                        │ virtual hardware
        │                   │  space)      │                        │
        ▼                   └──────┬───────┘                        ▼
 ════ host kernel ════      ════ host kernel ════        ════ host kernel (KVM) ════
`,
    ),
    quiz('quiz-shared', 'deep.q.boundaries-shared'),
    text(
      'userns',
      'Отдельно стоит пространство имён USER, потому что оно меняет главное правило: кто в контейнере root. Без него пользователь root в контейнере — тот же пользователь с номером 0, что и root хоста, и всё, что ему удалось сделать с файлами хоста, он делает с правами root. Пространство имён USER отображает номера пользователей внутри на другие номера снаружи: например, номер 0 в контейнере может соответствовать номеру 100000 на хосте. Тогда процесс внутри считает себя root и может, например, менять владельцев файлов в своём корне, но если он выберется наружу, снаружи он окажется непривилегированным пользователем 100000.\n\nОтображение хранится в файлах `/proc/<номер>/uid_map` и `gid_map`. Команда `unshare --user --map-root-user` создаёт пространство имён USER и отображает текущего пользователя на root внутри, поэтому её можно выполнить и без прав root. В Kubernetes пространство имён USER для пода включается настройкой `hostUsers: false`, и это одна из самых сильных мер защиты, которые не требуют другой контейнерной среды.',
      'The USER namespace stands apart, because it changes the main rule: who is root in the container. Without it, the root user in a container is the same user number 0 as the host’s root, and whatever it manages to do to the host’s files, it does with root’s rights. The USER namespace maps user numbers inside to other numbers outside: for example, number 0 in the container may correspond to number 100000 on the host. Then the process inside considers itself root and may, for example, change the owners of files in its own root, but if it gets outside, outside it turns out to be the unprivileged user 100000.\n\nThe mapping is kept in the files `/proc/<number>/uid_map` and `gid_map`. The command `unshare --user --map-root-user` creates a USER namespace and maps the current user to root inside, so it can be run without root’s rights too. In Kubernetes the USER namespace of a pod is turned on with the `hostUsers: false` setting, and it is one of the strongest protective measures that do not need a different container runtime.',
    ),
    ...diagram('deep.d.userns'),
    figure(
      'fig-uidmap',
      `
 /proc/<pid>/uid_map         0     100000     65536
                             │       │          └─ how many numbers
                             │       └─ first number outside, on the host
                             └─ first number inside

 inside the USER namespace               on the host
 ─────────────────────────               ─────────────────────────
 uid 0      root           ──────────▶   uid 100000   unprivileged
 uid 1                     ──────────▶   uid 100001
 …                                       …
 uid 65535                 ──────────▶   uid 165535

 eve (uid 1000) runs  unshare --user --map-root-user sh
 /proc/self/uid_map:         0       1000          1
`,
    ),
    step('try-userns', BOUNDARIES_LAB, ['userns', 'not-root']),
    quiz('quiz-hostusers', 'deep.q.boundaries-hostusers'),
    step('try-host-info', BOUNDARIES_LAB, ['host-info']),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пространства имён отделяют таблицы, но ядро, часы реального времени, устройства, модули и часть `/proc` и `/sys` остаются общими, поэтому ошибка ядра срабатывает из любого контейнера. Пространство имён USER делает root контейнера непривилегированным пользователем снаружи. Для кода, которому не доверяют, берут среды со своим ядром: gVisor или Kata Containers.',
        'Namespaces separate tables, but the kernel, the real-time clock, devices, modules and part of `/proc` and `/sys` stay shared, so a kernel bug fires from any container. The USER namespace makes a container’s root an unprivileged user outside. For code that is not trusted, runtimes with their own kernel are used: gVisor or Kata Containers.',
      ),
    },
    practice('boundaries'),
  ],
};
