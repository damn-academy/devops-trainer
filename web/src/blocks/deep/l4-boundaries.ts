// Lesson 4 «Чего пространства имён не изолируют» (text-2.ru.md). Portions:
// the hook (Dirty Pipe); what stays shared, with the shared-kernel diagram
// and a quiz after it; the sandboxes with their own kernel; the
// USER namespace with the step in eve's user namespace and its quiz; the
// step that reads /proc from inside all the namespaces.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { BOUNDARIES_LAB } from '../training/tasks-boundaries';
import { S, src } from './sources';
import { dHowto, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const BOUNDARIES_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.boundaries-shared',
    kind: 'multi',
    prompt: bi('Что остаётся общим для контейнера и хоста?', 'What stays shared between a container and the host?'),
    options: [
      { id: 'a', text: bi('Ядро и его уязвимости', 'The kernel and its vulnerabilities'), correct: true },
      { id: 'b', text: bi('Часы с текущей датой и временем', 'The wall clock (system time)'), correct: true },
      { id: 'c', text: bi('Сведения о памяти в /proc/meminfo', 'The memory information in /proc/meminfo'), correct: true },
      { id: 'd', text: bi('Список процессов', 'The list of processes'), why: bi('Его отделяет пространство имён PID', 'The PID namespace separates it') },
      { id: 'e', text: bi('Имя машины', 'The hostname'), why: bi('Его отделяет пространство имён UTS', 'The UTS namespace separates it') },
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
    'Пространства имён отделяют таблицы, но ядро, часы с текущей датой и временем, устройства, модули и часть `/proc` и `/sys` остаются общими, поэтому ошибка ядра срабатывает из любого контейнера.',
    'Namespaces separate tables, but the kernel, the wall clock (system time), devices, modules and part of `/proc` and `/sys` stay shared, so a kernel bug fires from any container.',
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
    text(
      'shared',
      'Пространства имён заводят отдельные экземпляры некоторых списков ядра, но не всего ядра. Многое остаётся общим для всех процессов машины, и об этом нужно помнить, когда решают, можно ли запускать на одном узле код разных заказчиков.\n\nОбщим остаётся само ядро со всеми его ошибками: уязвимость в системном вызове одна на все контейнеры. Общими остаются часы с текущей датой и временем: процесс с полномочием `CAP_SYS_TIME` меняет время всей машины, потому что пространство имён TIME сдвигает только часы MONOTONIC и BOOTTIME. Общими остаются модули ядра и устройства: привилегированный контейнер видит каталог `/dev` хоста и может читать диски напрямую. Общими остаются хранилище ключей ядра, часть файлов в `/proc` и `/sys`, по которым видны модель процессора, загрузка памяти и другие сведения о хосте. Поэтому контейнерные среды прячут часть этих путей, о чём пойдёт речь в уроке «Что ещё делает runc».',
      'Namespaces give separate instances of some of the kernel’s lists, but not of the whole kernel. Much stays shared by all the processes of the machine, and this has to be kept in mind when deciding whether code of different customers may run on one node.\n\nThe kernel itself stays shared, with all its bugs: a vulnerability in a system call is one for all containers. The wall clock (system time) stays shared: a process with the capability `CAP_SYS_TIME` changes the time of the whole machine, because the TIME namespace shifts only the MONOTONIC and BOOTTIME clocks. Kernel modules and devices stay shared: a privileged container sees the host’s `/dev` directory and can read disks directly. The kernel keyring stays shared, and so does part of the files in `/proc` and `/sys`, through which the CPU model, the memory load and other facts about the host are visible. That is why container runtimes hide some of these paths, which the lesson “What else runc does” will cover.',
    ),
    ...diagram(
      'deep.d.shared-kernel',
      bi(
        'Схема ниже отвечает на вопрос, что у контейнеров одной машины общее. Сверху три контейнера, а под ними одно ядро, через которое проходят все их системные вызовы. Посмотрите на клетки внутри ядра: всё, что в них перечислено, общее для всех контейнеров и хоста, и через любую из этих частей ошибка ядра достаёт любой контейнер.',
        'The diagram below answers the question of what the containers of one machine share. At the top are three containers, and under them is the single kernel that all their system calls go through. Look at the cells inside the kernel: everything listed there is shared by all the containers and the host, and through any of these parts a kernel bug reaches any container.',
      ),
      dHowto(bi('Кнопка «Сравнить: ВМ, gVisor, Kata» над схемой показывает, где граница проходит у сред со своим ядром.', 'The “Compare: VM, gVisor, Kata” button above the diagram shows where the boundary runs for runtimes with their own kernel.')),
    ),
    text(
      'sandboxes',
      'Для кода, которому не доверяют, существуют среды с более сильной изоляцией. Среда gVisor ставит между контейнером и ядром собственное ядро, написанное на Go и работающее в пространстве пользователя, а Kata Containers запускает каждый под в лёгкой виртуальной машине со своим ядром. Обе среды подключаются к Kubernetes как обычные контейнерные среды, и для пода их выбирают настройкой `runtimeClassName`.',
      'For code that is not trusted there are runtimes with stronger isolation. The gVisor runtime puts its own kernel between the container and the host kernel, written in Go and running in user space, while Kata Containers runs each pod in a lightweight virtual machine with its own kernel. Both runtimes plug into Kubernetes as ordinary container runtimes, and a pod picks one with the `runtimeClassName` setting.',
    ),
    quiz('quiz-shared', 'deep.q.boundaries-shared'),
    text(
      'userns',
      'Отдельно стоит пространство имён USER, потому что оно меняет главное правило: кто в контейнере root. Без него пользователь root в контейнере — тот же пользователь с номером 0, что и root хоста, и всё, что ему удалось сделать с файлами хоста, он делает с правами root. Пространство имён USER отображает номера пользователей внутри на другие номера снаружи: например, номер 0 в контейнере может соответствовать номеру 100000 на хосте. Тогда процесс внутри считает себя root и может, например, менять владельцев файлов в своём корне, но если он выберется наружу, снаружи он окажется непривилегированным пользователем 100000.\n\nОтображение хранится в файлах `/proc/<номер>/uid_map` и `gid_map`. Команда `unshare --user --map-root-user` создаёт пространство имён USER и отображает текущего пользователя на root внутри, поэтому её можно выполнить и без прав root. В Kubernetes пространство имён USER для пода включается настройкой `hostUsers: false`, и это одна из самых сильных мер защиты, которые не требуют другой контейнерной среды.',
      'The USER namespace stands apart, because it changes the main rule: who is root in the container. Without it, the root user in a container is the same user number 0 as the host’s root, and whatever it manages to do to the host’s files, it does with root’s rights. The USER namespace maps user numbers inside to other numbers outside: for example, number 0 in the container may correspond to number 100000 on the host. Then the process inside considers itself root and may, for example, change the owners of files in its own root, but if it gets outside, outside it turns out to be the unprivileged user 100000.\n\nThe mapping is kept in the files `/proc/<number>/uid_map` and `gid_map`. The command `unshare --user --map-root-user` creates a USER namespace and maps the current user to root inside, so it can be run without root’s rights too. In Kubernetes the USER namespace of a pod is turned on with the `hostUsers: false` setting, and it is one of the strongest protective measures that do not need a different container runtime.',
    ),
    ...diagram(
      'deep.d.userns',
      bi(
        'Схема ниже показывает, как один и тот же процесс выглядит изнутри своего пространства имён USER и снаружи. Начните с верхней полосы, где перечислены номера пользователей внутри контейнера и где процесс считает себя root, и проследите по линиям, на какие номера хоста их отображает файл `uid_map`. Внизу собрано, что root контейнера может и чего не может.',
        'The diagram below shows how one and the same process looks from inside its USER namespace and from outside. Start with the top band, which lists the user IDs inside the container, where the process considers itself root, and follow the lines to the host IDs the `uid_map` file maps them to. At the bottom is what the container’s root can and cannot do.',
      ),
      dHowto(bi('Кнопка «unshare --map-root-user от eve» показывает то, что вы сделаете в следующем задании.', 'The “unshare --map-root-user as eve” button shows what you will do in the next task.')),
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
        'Пространства имён отделяют таблицы, но ядро, часы с текущей датой и временем, устройства, модули и часть `/proc` и `/sys` остаются общими, поэтому ошибка ядра срабатывает из любого контейнера. Пространство имён USER делает root контейнера непривилегированным пользователем снаружи. Для кода, которому не доверяют, берут среды со своим ядром: gVisor или Kata Containers.',
        'Namespaces separate tables, but the kernel, the wall clock (system time), devices, modules and part of `/proc` and `/sys` stay shared, so a kernel bug fires from any container. The USER namespace makes a container’s root an unprivileged user outside. For code that is not trusted, runtimes with their own kernel are used: gVisor or Kata Containers.',
      ),
    },
    practice('boundaries'),
  ],
};
