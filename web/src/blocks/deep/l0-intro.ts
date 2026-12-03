// Lesson 0 «Что такое контейнер, если посмотреть на него с хоста»
// (text-1.ru.md). Portions: the hook, the two numbers of one process with a
// step that shows them, the four mechanisms, why we look from the host and
// the step with the parent process.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { INTRO_LAB } from '../training/tasks-intro';
import { S, src } from './sources';
import { figure, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const INTRO_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.intro-nspid',
    bi('В файле `/proc/10872/status` вы видите строку `NSpid: 10872 1`. Что это значит?', 'In the file `/proc/10872/status` you see the line `NSpid: 10872 1`. What does it mean?'),
    options(
      [bi('Процесс состоит в двух пространствах имён PID.', 'The process belongs to two PID namespaces.'), bi('В пространстве хоста у него номер 10872, а в пространстве контейнера номер 1.', 'In the host’s namespace its number is 10872, and in the container’s namespace it is 1.')],
      [bi('У процесса два потока, и у первого номер 10872, а у второго номер 1.', 'The process has two threads, the first numbered 10872 and the second numbered 1.'), bi('Потоки перечислены в каталоге `/proc/10872/task`, а строка NSpid говорит о номерах одного и того же процесса в разных системах нумерации.', 'Threads are listed in the directory `/proc/10872/task`; the NSpid line is about the numbers of one and the same process in different numbering systems.')],
      [bi('Процесс номер 1 на хосте, то есть init, запустил процесс 10872.', 'Process 1 on the host, that is init, started process 10872.'), bi('Номер родителя хранится в строке `PPid`. В строке NSpid стоят номера самого процесса.', 'The parent’s number is kept in the `PPid` line. The NSpid line holds the numbers of the process itself.')],
    ),
    ['deep.namespace'],
  ),
  mcq(
    'deep.q.intro-vm',
    bi('Чем контейнер отличается от виртуальной машины?', 'How does a container differ from a virtual machine?'),
    options(
      [bi('Процессы контейнера работают на ядре хоста.', 'The container’s processes run on the host’s kernel.'), bi('Ядро только ведёт для них отдельные таблицы процессов, интерфейсов и точек монтирования.', 'The kernel only keeps separate tables of processes, interfaces and mount points for them.')],
      [bi('В контейнере работает облегчённое ядро Linux, которое загружается за доли секунды.', 'A container runs a lightweight Linux kernel that boots in a fraction of a second.'), bi('Второго ядра в контейнере нет. Поэтому контейнер с ядром Linux нельзя запустить на ядре Windows без виртуальной машины.', 'There is no second kernel in a container. That is why a Linux container cannot run on a Windows kernel without a virtual machine.')],
      [bi('Контейнер изолирован сильнее, потому что у него нет оболочки.', 'A container is isolated more strongly because it has no shell.'), bi('Отсутствие оболочки в образе усложняет жизнь атакующему, но изоляцию задают механизмы ядра, и общее ядро делает её слабее, чем у виртуальной машины.', 'A missing shell in the image makes an attacker’s life harder, but isolation is set by kernel mechanisms, and the shared kernel makes it weaker than a virtual machine’s.')],
    ),
    ['deep.namespace'],
  ),
];

export const intro: Lesson = {
  id: 'deep.intro',
  block: 'deep',
  title: bi('Что такое контейнер, если посмотреть на него с хоста', 'What a container is when you look at it from the host'),
  summary: bi(
    'Контейнер — это обычный процесс Linux, который ядро запустило в отдельных пространствах имён, поместило в отдельную контрольную группу, снабдило собственным корнем файловой системы из образа и лишило части полномочий root.',
    'A container is an ordinary Linux process that the kernel started in separate namespaces, put into a separate cgroup, gave its own root filesystem from an image and stripped of some of root’s capabilities.',
  ),
  introduces: ['deep.namespace', 'deep.cgroup', 'deep.capability'],
  uses: [],
  tier: 'core',
  minutes: 25,
  sources: src([S.namespaces, S.pidNs, S.unshare, S.cgroupV2, S.capabilities], [S.ruNamespacesWiki, S.ruCgroupsWiki, S.ruCapsArch, S.namespaces, S.pidNs]),
  sections: [
    text(
      'hook',
      'Вы запускаете веб-сервер командой `docker run`, и через секунду он отвечает на запросы. Внутри контейнера у веб-сервера свой список процессов, своё имя машины, свои сетевые адреса и своя файловая система, и выглядит это так, будто для него включили отдельный компьютер. Но никакого отдельного компьютера нет. Если открыть второй терминал на той же машине и посмотреть на неё глазами хоста, веб-сервер окажется обычным процессом Linux, таким же, как оболочка, в которой вы работаете.\n\nЭтот модуль отвечает на вопрос, как одна машина и одно ядро делают из обычного процесса то, что мы называем контейнером. Ответ нужен не из любопытства. Когда под в Kubernetes завершается с кодом 137, когда приложение тормозит при загрузке процессора в двадцать процентов, когда контейнер не может достучаться до соседнего сервиса или останавливается тридцать секунд вместо одной, причину ищут не в Kubernetes, а в механизмах ядра, о которых пойдёт речь дальше. Kubernetes и Docker только настраивают эти механизмы, а работают они в ядре Linux.',
      'You start a web server with `docker run`, and a second later it answers requests. Inside the container the web server has its own list of processes, its own machine name, its own network addresses and its own filesystem, and it looks as if a separate computer had been switched on for it. But there is no separate computer. If you open a second terminal on the same machine and look at it through the host’s eyes, the web server turns out to be an ordinary Linux process, just like the shell you are working in.\n\nThis module answers the question of how one machine and one kernel turn an ordinary process into what we call a container. You need the answer for practical reasons, not out of curiosity. When a pod in Kubernetes exits with code 137, when an application slows down while the CPU is twenty percent busy, when a container cannot reach a neighbouring service, or takes thirty seconds to stop instead of one, the cause is found not in Kubernetes but in the kernel mechanisms this module is about. Kubernetes and Docker only configure these mechanisms; the mechanisms themselves work in the Linux kernel.',
      'hook',
    ),
    text(
      'two-numbers',
      'Посмотрим на запущенный контейнер с двух сторон. Команда `docker top web` показывает процессы контейнера `web` с точки зрения хоста, и главный процесс веб-сервера получает в ней обычный номер, например 10872. Команда `pgrep --list-full nginx`, выполненная на хосте, найдёт тот же процесс под тем же номером, а `pstree --show-parents --show-pids 10872` покажет его родителя, программу `containerd-shim`. О ней мы поговорим в уроке о Docker и runc.\n\nТеперь заглянем внутрь. Команда `docker exec web ps aux` перечисляет процессы, которые видит сам контейнер, и тот же главный процесс веб-сервера стоит в этом списке под номером 1, а других процессов машины в списке нет. Получается, что у одного и того же процесса два номера. Ядро хранит оба, и увидеть их можно в файле `/proc/10872/status`, в строке `NSpid`:\n\n```\nNSpid:  10872   1\n```\n\nПервое число — номер процесса в той системе нумерации, которой пользуется хост, второе — номер в собственной нумерации контейнера. Отдельная нумерация процессов — первый из механизмов, из которых собран контейнер. Он называется пространством имён PID, и с него начнётся следующий урок.',
      'Let us look at a running container from two sides. The command `docker top web` shows the processes of the container `web` from the host’s point of view, and the web server’s main process gets an ordinary number there, for example 10872. The command `pgrep --list-full nginx`, run on the host, finds the same process under the same number, and `pstree --show-parents --show-pids 10872` shows its parent, the program `containerd-shim`. We will talk about it in the lesson on Docker and runc.\n\nNow let us look inside. The command `docker exec web ps aux` lists the processes the container itself sees, and the same main process of the web server stands in that list as number 1, while the machine’s other processes are not in the list at all. So one and the same process has two numbers. The kernel keeps both, and you can see them in the file `/proc/10872/status`, in the `NSpid` line:\n\n```\nNSpid:  10872   1\n```\n\nThe first number is the process’s number in the numbering the host uses, the second is its number in the container’s own numbering. Separate process numbering is the first of the mechanisms a container is made of. It is called the PID namespace, and the next lesson starts with it.',
    ),
    figure(
      'fig-nspid',
      `
 host: ps -e                              container: ps aux
 ───────────────────────────              ─────────────────────
     1  init
   812  containerd
 10860  containerd-shim-runc-v2
 10872  nginx: master  ═══ one process ═══▶   1  nginx: master
 10901  nginx: worker  ═══ one process ═══▶   7  nginx: worker

 /proc/10872/status   NSpid:  10872   1
                              └─host  └─container
`,
    ),
    step('try-spawn', INTRO_LAB, ['spawn', 'nspid'], {
      intro: bi(
        'На этой машине Linux работает в вашем браузере, и вы на ней root. Docker здесь нет, поэтому контейнер вы запустите той же командой, которой пользуются сами контейнерные среды, — `unshare`. Она запускает программу в новых пространствах имён.',
        'On this machine Linux runs in your browser, and you are root on it. There is no Docker here, so you will start a container with the same command the container runtimes themselves rely on, `unshare`. It starts a program in new namespaces.',
      ),
    }),
    quiz('quiz-nspid', 'deep.q.intro-nspid'),
    text(
      'parts',
      'Контейнер собирают из четырёх механизмов ядра, и каждый отвечает на свой вопрос о процессе.\n\n[[deep.namespace|Пространства имён]] (namespaces) решают, что процесс видит: какие процессы, какие сетевые интерфейсы, какие точки монтирования, какое имя машины. [[deep.cgroup|Контрольные группы]] (cgroups) решают, сколько ресурсов процесс может взять: сколько процессорного времени, сколько памяти, сколько процессов он может породить. Корневая файловая система контейнера (rootfs) решает, какие файлы процесс видит как свои: её собирают из слоёв образа и подменяют ею корень `/`. Наконец, [[deep.capability|полномочия]] (capabilities) вместе с фильтром системных вызовов seccomp и модулями безопасности AppArmor и SELinux решают, что процессу разрешено делать, даже если внутри контейнера он работает от имени root.\n\nНи один из этих механизмов не создаёт новой машины. Ядро одно на всех, и оно ведёт для разных групп процессов разные таблицы: свою таблицу процессов, свою таблицу сетевых интерфейсов, свой учёт памяти. Поэтому контейнер запускается за доли секунды и не тратит памяти на вторую операционную систему, и поэтому же он изолирован слабее виртуальной машины. К этому различию мы вернёмся в уроке о том, чего пространства имён не изолируют.',
      'A container is built from four kernel mechanisms, and each answers its own question about the process.\n\n[[deep.namespace|Namespaces]] decide what the process sees: which processes, which network interfaces, which mount points, which machine name. [[deep.cgroup|Control groups]] (cgroups) decide how many resources the process may take: how much CPU time, how much memory, how many processes it may spawn. The container’s root filesystem (rootfs) decides which files the process sees as its own: it is assembled from the image layers and put in place of the root `/`. Finally, [[deep.capability|capabilities]], together with the seccomp system call filter and the AppArmor and SELinux security modules, decide what the process is allowed to do, even if it runs as root inside the container.\n\nNone of these mechanisms creates a new machine. There is one kernel for everyone, and it keeps different tables for different groups of processes: its own process table, its own table of network interfaces, its own memory accounting. That is why a container starts in a fraction of a second and spends no memory on a second operating system, and that is also why it is isolated more weakly than a virtual machine. We will come back to this difference in the lesson about what namespaces do not isolate.',
    ),
    ...diagram('deep.d.process-ns'),
    figure(
      'fig-parts',
      `
                    one Linux kernel
 ┌──────────────────────────────────────────────────────────┐
 │  namespaces     what the process sees    pid net mnt uts  │
 │  cgroups        how much it may take     cpu memory pids  │
 │  rootfs         which files are its own  image layers → / │
 │  capabilities   what it may do as root   + seccomp, LSM   │
 └──────────────────────────────────────────────────────────┘
          ▲                                   ▲
   host processes                    container process
`,
    ),
    quiz('quiz-vm', 'deep.q.intro-vm'),
    {
      id: 'host-view',
      kind: 'callout',
      tone: 'why',
      step: 'explain',
      title: bi('Почему смотреть с хоста', 'Why look from the host'),
      body: bi(
        'Внутри контейнера часто нет ни оболочки, ни `ps`, ни `ip`, потому что образ собирают как можно меньше. С хоста же видно всё: процессы контейнера, его пространства имён, его контрольную группу и его сетевые интерфейсы. Почти любой разбор неисправности контейнера на узле Kubernetes начинается с того, что инженер находит номер процесса контейнера на хосте и дальше смотрит на него инструментами Linux. Этому мы и будем учиться весь модуль.',
        'Inside a container there is often no shell, no `ps` and no `ip`, because images are built as small as possible. From the host, though, everything is visible: the container’s processes, its namespaces, its cgroup and its network interfaces. Almost any investigation of a container fault on a Kubernetes node begins with the engineer finding the container’s process number on the host and then looking at it with Linux tools. That is what we will learn throughout this module.',
      ),
    },
    step('try-tree', INTRO_LAB, ['tree']),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Контейнер — это обычный процесс Linux, который ядро запустило в отдельных пространствах имён, поместило в отдельную контрольную группу, снабдило собственным корнем файловой системы из образа и лишило части полномочий root. С хоста он виден как любой другой процесс, и у него есть второй номер, которым он видит себя изнутри. В следующих уроках мы разберём эти механизмы по одному и в конце соберём из них контейнер руками.',
        'A container is an ordinary Linux process that the kernel started in separate namespaces, put into a separate cgroup, gave its own root filesystem from an image and stripped of some of root’s capabilities. From the host it is visible like any other process, and it has a second number by which it sees itself from inside. In the next lessons we will take these mechanisms apart one by one and at the end build a container out of them by hand.',
      ),
    },
    practice('intro'),
  ],
};
