// Lesson 0 «Что такое контейнер, если посмотреть на него с хоста»
// (text-1.ru.md, rework-v2.ru.md). Portions: the hook, the four mechanisms in
// plain words and their overview model, why we look from the host, the two
// numbers of one process (shown by the presenter on a machine with Docker),
// then the steps on the lesson machine with their questions.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { INTRO_LAB } from '../training/tasks-intro';
import { S, src } from './sources';
import { figure, look, mcq, options, practice, quiz, step, text } from './shared';

export const INTRO_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.intro-nspid',
    bi('В файле `/proc/10872/status` вы видите строку `NSpid: 10872 1`. Что это значит?', 'In the file `/proc/10872/status` you see the line `NSpid: 10872 1`. What does it mean?'),
    options(
      [bi('Процесс состоит в двух пространствах имён PID.', 'The process belongs to two PID namespaces.'), bi('В пространстве хоста у него номер 10872, а в пространстве контейнера номер 1.', 'In the host’s namespace its PID is 10872, and in the container’s namespace it is 1.')],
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
    'A container is an ordinary Linux process. The kernel started it in separate namespaces, put it into a separate cgroup, gave it its own root filesystem from an image and dropped some of root’s capabilities.',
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
      'You start a web server with `docker run`, and a second later it answers requests. Inside the container the web server has its own list of processes, its own machine name, its own network addresses and its own filesystem, and it looks as if a separate computer had been switched on for it. But there is no separate computer. If you open a second terminal on the same machine and look at it through the host’s eyes, the web server turns out to be an ordinary Linux process, just like the shell you are working in.\n\nThis module answers the question of how one machine and one kernel turn an ordinary process into what we call a container. You need the answer for practical reasons, not out of curiosity. A pod in Kubernetes exits with code 137; an application slows down while the CPU is only twenty percent busy; a container cannot reach a neighbouring service, or takes thirty seconds to stop instead of one. In each case the cause lies not in Kubernetes but in the kernel mechanisms this module is about. Kubernetes and Docker only configure these mechanisms; the mechanisms themselves work in the Linux kernel.',
      'hook',
    ),
    text(
      'parts',
      'Контейнер не отдельный компьютер и не маленькая виртуальная машина. Это обычный процесс Linux, которому ядро настроило четыре вещи.\n\nПервая — что процесс видит. Ядро может показать ему не все процессы машины, а только его собственные, не все сетевые интерфейсы, а только выданные ему, и другое имя машины. За это отвечают [[deep.namespace|пространства имён]] (namespaces), и о них следующий урок.\n\nВторая — сколько ресурсов процесс может взять. Ядро складывает, сколько памяти и процессорного времени израсходовали процессы контейнера вместе, и не даёт им выйти за назначенный предел. Это делают [[deep.cgroup|контрольные группы]] (cgroups). Когда Kubernetes пишет у контейнера `OOMKilled`, это контрольная группа упёрлась в свой предел памяти.\n\nТретья — какие файлы процесс считает своими. Вместо корня `/` хоста ему подставляют каталог, собранный из слоёв образа, поэтому в контейнере с образом Alpine вы видите файлы Alpine, хотя хост работает на Ubuntu.\n\nЧетвёртая — что процессу разрешено. Даже если в контейнере он работает от имени root, ядро отнимает у него часть прав root: например, он не может загрузить модуль ядра или перенастроить сеть хоста.\n\nВсе четыре механизма работают в одном ядре, общем для всех контейнеров машины. Поэтому контейнер запускается за доли секунды и не тратит память на вторую операционную систему, и поэтому же он изолирован слабее виртуальной машины.',
      'A container is not a separate computer and not a small virtual machine. It is an ordinary Linux process for which the kernel has set up four things.\n\nThe first is what the process sees. The kernel can show it only its own processes instead of all the processes of the machine, only the network interfaces given to it instead of all of them, and a different hostname. This is the job of [[deep.namespace|namespaces]], and the next lesson is about them.\n\nThe second is how many resources the process may take. The kernel adds up how much memory and CPU time the container’s processes have used together and does not let them go past the assigned limit. This is done by [[deep.cgroup|control groups]] (cgroups). When Kubernetes reports `OOMKilled` for a container, the container’s cgroup has hit its memory limit.\n\nThe third is which files the process considers its own. Instead of the host’s root `/`, it is given a directory built from the image layers, so in a container with an Alpine image you see Alpine’s files although the host runs Ubuntu.\n\nThe fourth is what the process is allowed to do. Even if it runs as root inside the container, the kernel takes away part of root’s rights: for example, it cannot load a kernel module or reconfigure the host’s network.\n\nAll four mechanisms work in one kernel shared by every container on the machine. That is why a container starts in a fraction of a second and spends no memory on a second operating system, and that is also why it is isolated more weakly than a virtual machine.',
    ),
    ...look(
      'deep.mechanisms',
      bi(
        'Схема ниже собирает четыре механизма на одной картинке. В центре процесс веб-сервера, вокруг него четыре рамки, и каждая отвечает на один вопрос о нём. Щёлкните по рамке, чтобы прочитать, что она делает и где мы её разберём.',
        'The diagram below puts the four mechanisms into one picture. The web server process is in the centre with four frames around it, and each frame answers one question about it. Click a frame to read what it does and where we will take it apart.',
      ),
      bi(
        'Нажимайте «Шаг вперёд»: ядро ставит рамки вокруг процесса по одной, и подпись над схемой говорит, что изменилось. Переключатели в блоке «Что ядро настраивает процессу» убирают рамку, и тогда внутри неё видно, что процесс получает без этого механизма. Щелчок по рамке открывает карточку с одной фразой о механизме и названием урока, где мы его разбираем.',
        'Press “Step forward”: the kernel puts the frames around the process one at a time, and the caption above the diagram says what changed. The switches in the group “What the kernel sets up for the process” remove a frame, and the frame then shows what the process gets without that mechanism. A click on a frame opens a card with one sentence about the mechanism and the lesson where we take it apart.',
      ),
      undefined,
      'look-mechanisms',
    ),
    {
      id: 'host-view',
      kind: 'callout',
      tone: 'why',
      step: 'explain',
      title: bi('Почему смотреть с хоста', 'Why look from the host'),
      body: bi(
        'Внутри контейнера часто нет ни оболочки, ни `ps`, ни `ip`, потому что образ собирают как можно меньше. С хоста же видно всё: процессы контейнера, его пространства имён, его контрольную группу и его сетевые интерфейсы. Почти любой разбор неисправности контейнера на узле Kubernetes начинается с того, что инженер находит номер процесса контейнера на хосте и дальше смотрит на него инструментами Linux. Этому мы и будем учиться весь модуль.',
        'Inside a container there is often no shell, no `ps` and no `ip`, because images are built as small as possible. From the host, though, everything is visible: the container’s processes, its namespaces, its cgroup and its network interfaces. Almost any investigation of a container fault on a Kubernetes node begins with the engineer finding the PID of the container’s process on the host and then looking at it with Linux tools. That is what we will learn throughout this module.',
      ),
    },
    figure(
      'fig-nspid',
      `
 хост: ps -e                              контейнер: ps aux
 ───────────────────────────              ─────────────────────
     1  init
   812  containerd
 10860  containerd-shim-runc-v2
 10872  nginx: master  ═══ один процесс ══▶   1  nginx: master
 10901  nginx: worker  ═══ один процесс ══▶   7  nginx: worker

 /proc/10872/status   NSpid:  10872   1
                              └─хост  └─контейнер
`,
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
    text(
      'two-numbers',
      'Посмотрим на запущенный контейнер с двух сторон. Команда `docker top web` показывает процессы контейнера `web` глазами хоста, и главный процесс веб-сервера стоит в ней под обычным номером, например 10872. Команда `docker exec web ps aux` показывает процессы глазами самого контейнера, и тот же процесс стоит там под номером 1, а других процессов машины в списке нет.\n\nПолучается, что у одного процесса два номера, и ядро хранит оба. Их видно в файле `/proc/10872/status`, в строке `NSpid`: первое число — номер процесса на хосте, второе — номер внутри контейнера. Отдельная нумерация процессов и есть первое пространство имён, с которым мы встречаемся. Оно называется пространством имён PID.',
      'Let’s look at a running container from two sides. The command `docker top web` shows the processes of the container `web` through the host’s eyes, and the web server’s main process appears there under an ordinary PID, for example 10872. The command `docker exec web ps aux` shows the processes through the eyes of the container itself: the same process appears there as PID 1, and the machine’s other processes are not in the list.\n\nSo one process has two PIDs, and the kernel keeps both. You can see them in the file `/proc/10872/status`, in the `NSpid` line: the first number is the PID on the host, the second the PID inside the container. Separate process numbering is the first namespace we meet. It is called the PID namespace.',
    ),
    step('try-spawn', INTRO_LAB, ['spawn', 'nspid'], {
      intro: bi(
        'На этой машине Linux работает в вашем браузере, и вы на ней root. Docker здесь нет, поэтому контейнер вы запустите той же командой, которой пользуются сами контейнерные среды, — `unshare`. Она запускает программу в новых пространствах имён.',
        'On this machine Linux runs in your browser, and you are root on it. There is no Docker here, so you will start a container with the same command the container runtimes themselves rely on, `unshare`. It starts a program in new namespaces.',
      ),
    }),
    quiz('quiz-nspid', 'deep.q.intro-nspid'),
    step('try-tree', INTRO_LAB, ['tree']),
    quiz('quiz-vm', 'deep.q.intro-vm'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Контейнер — это обычный процесс Linux, который ядро запустило в отдельных пространствах имён, поместило в отдельную контрольную группу, снабдило собственным корнем файловой системы из образа и лишило части полномочий root. С хоста он виден как любой другой процесс, и у него есть второй номер, которым он видит себя изнутри. В следующих уроках мы разберём эти механизмы по одному и в конце соберём из них контейнер руками.',
        'A container is an ordinary Linux process. The kernel started it in separate namespaces, put it into a separate cgroup, gave it its own root filesystem from an image and dropped some of root’s capabilities. From the host it is visible like any other process, and it has a second PID by which it sees itself from inside. In the next lessons we will take these mechanisms apart one by one and at the end build a container out of them by hand.',
      ),
    },
    practice('intro'),
  ],
};
