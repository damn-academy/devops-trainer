// Lesson 7 «Docker, containerd и runc: кто собирает контейнер» (text-3.ru.md).
// Portions: the hook; the chain from `docker` to the process, with the chain
// explainer and the shim quiz; the shorter chain of Kubernetes through CRI,
// with its quiz; OCI and the bundle, with the steps that write config.json
// and edit it (the history of OCI and the static chain diagram under
// «Подробнее»); the steps that run the container and limit it, and the order
// quiz.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { RUNTIME_LAB } from '../training/tasks-runtime';
import { S, src } from './sources';
import { dHowto, diagram, look, mcq, more, options, practice, quiz, step, text } from './shared';

export const RUNTIME_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.runtime-shim',
    bi('Почему родителем процесса контейнера оказывается containerd-shim, а не runc?', 'Why does containerd-shim, not runc, turn out to be the parent of the container’s process?'),
    options(
      bi(
        'Runc только собирает среду и запускает процесс, а потом завершается; shim остаётся, держит ввод-вывод контейнера и забирает его код выхода.',
        'The runc program only builds the environment, starts the process and exits; the shim stays, holds the container’s input and output and collects its exit code.',
      ),
      [
        bi('Runc работает внутри shim как библиотека.', 'The runc code runs inside the shim as a library.'),
        bi('Runc — отдельная программа, shim вызывает её и дожидается завершения.', 'The runc program is separate: the shim calls it and waits for it to finish.'),
      ],
    ),
    ['deep.runc', 'deep.containerd'],
  ),
  mcq(
    'deep.q.runtime-kubelet',
    bi('Что нужно kubelet, чтобы запускать контейнеры?', 'What does kubelet need in order to run containers?'),
    options(
      bi('Контейнерная среда с интерфейсом CRI, например containerd или CRI-O; dockerd не нужен.', 'A container runtime that speaks CRI, for example containerd or CRI-O; dockerd is not needed.'),
      [bi('Установленный Docker.', 'An installed Docker.'), bi('С версии 1.24 Kubernetes не работает с dockerd напрямую.', 'Since version 1.24 Kubernetes does not work with dockerd directly.')],
      [bi('Ничего: kubelet сам создаёт пространства имён и контрольные группы и запускает процессы контейнеров без отдельной среды.', 'Nothing: kubelet itself creates the namespaces and cgroups and starts the container processes without a separate runtime.'), bi('Kubelet сам контейнеры не запускает, он только командует средой через CRI.', 'The kubelet does not start containers itself; it only tells the runtime what to do over CRI.')],
    ),
    ['deep.cri', 'deep.kubelet'],
  ),
  {
    id: 'deep.q.runtime-order',
    kind: 'order',
    prompt: bi('Расставьте программы по порядку от команды пользователя до процесса', 'Put the programs in order from the user’s command to the process'),
    steps: [
      { id: 'docker', text: bi('docker', 'docker') },
      { id: 'dockerd', text: bi('dockerd', 'dockerd') },
      { id: 'containerd', text: bi('containerd', 'containerd') },
      { id: 'shim', text: bi('containerd-shim', 'containerd-shim') },
      { id: 'runc', text: bi('runc', 'runc') },
      { id: 'proc', text: bi('процесс контейнера', 'the container’s process') },
    ],
    concepts: ['deep.containerd', 'deep.runc'],
  },
];

export const runtime: Lesson = {
  id: 'deep.runtime',
  block: 'deep',
  title: bi('Docker, containerd и runc: кто собирает контейнер', 'Docker, containerd and runc: who builds a container'),
  summary: bi(
    'Docker — это клиент и dockerd, которые поручают запуск контейнеров containerd, а containerd через shim вызывает runc, который выполняет все шаги этого модуля по описанию из `config.json`.',
    'Docker is a client plus dockerd, which hand the running of containers to containerd. Containerd calls runc through the shim, and runc performs all the steps of this module from the description in `config.json`.',
  ),
  introduces: ['deep.containerd', 'deep.runc', 'deep.cri', 'deep.bundle'],
  uses: ['deep.namespace', 'deep.cgroup', 'deep.capability', 'deep.pivot-root', 'deep.overlayfs', 'deep.kubelet', 'deep.veth'],
  tier: 'core',
  minutes: 55,
  sources: src(
    [S.containerd, S.runc, S.ociRuntime, S.ociConfig, S.ociBundle, S.k8sCri, S.seccomp, S.gvisor, S.kata],
    [S.ruDockerWiki, S.ruK8sContainers, S.ociRuntime, S.ociConfig, S.k8sCri],
  ),
  sections: [
    text(
      'hook',
      'Вы уже знаете, из чего состоит контейнер: пространства имён, контрольная группа, корень из слоёв образа, сеть через пару veth. Когда вы пишете `docker run nginx`, все эти шаги кто-то выполняет за вас, а Kubernetes на машине кластера запускает контейнеры вообще без Docker. Этот урок о цепочке программ между вашей командой и процессом в контейнере: кто скачивает образ, кто собирает корень, кто настраивает механизмы ядра и почему после запуска процесса одна из этих программ остаётся его родителем.',
      'You already know what a container consists of: namespaces, a cgroup, a root filesystem made of image layers, a network through a veth pair. When you type `docker run nginx`, someone performs all these steps for you, and Kubernetes on a cluster machine runs containers with no Docker at all. This lesson is about the chain of programs between your command and the process in the container: who downloads the image, who builds the root filesystem, who configures the kernel mechanisms and why one of these programs stays the process’s parent after it starts.',
      'hook',
    ),
    text(
      'chain',
      'Между командой `docker run` и процессом в контейнере работают четыре программы, и у каждой свой слой работы. `docker` только принимает вашу команду и передаёт её dockerd. dockerd ведёт хозяйство Docker: образы, сети, тома. containerd скачивает образ, собирает из слоёв корень и готовит описание контейнера. runc за долю секунды выполняет всё, что мы делали в этом модуле руками: создаёт пространства имён, контрольную группу, меняет корень, урезает права, запускает процесс и завершается. Рядом с процессом остаётся маленькая программа shim, которая присматривает за ним до конца.\n\nКоманда `docker` — только клиент. Она отправляет запрос в программу dockerd через сокет `/var/run/docker.sock`, и dockerd отвечает за всё, что относится к Docker как продукту: сборку образов, сети и тома Docker, API. Запуск самих контейнеров dockerd поручает программе [[deep.containerd|containerd]]. Containerd скачивает образ из реестра, раскладывает его слои на диске, собирает из них корень контейнера и записывает файл `config.json` с описанием того, каким должен быть контейнер.\n\nПотом containerd запускает для контейнера отдельную маленькую программу `containerd-shim-runc-v2`. Она вызывает [[deep.runc|runc]], а runc читает `config.json`, создаёт пространства имён и контрольную группу, монтирует файловые системы, меняет корень, урезает полномочия и запускает в подготовленной среде первый процесс контейнера. Сделав это, runc завершается. Родителем процесса контейнера остаётся shim: он держит стандартный ввод и вывод контейнера, забирает его код выхода, когда процесс завершится, и позволяет перезапускать containerd, не останавливая контейнеры. Поэтому в уроке о том, что такое контейнер, вы видели `containerd-shim` родителем процесса nginx.',
      'Between the `docker run` command and the process in the container four programs are at work, and each has its own layer of the job. `docker` only takes your command and passes it on to dockerd. dockerd keeps house for Docker: images, networks, volumes. containerd downloads the image, builds the root filesystem from its layers and prepares the description of the container. In a fraction of a second, runc does everything we have done by hand in this module: it creates the namespaces and the cgroup, switches the root, drops capabilities, starts the process and exits. Next to the process stays a small program, the shim, which looks after it to the end.\n\nThe `docker` command is only a client. It sends a request to the program dockerd through the socket `/var/run/docker.sock`, and dockerd is responsible for everything that belongs to Docker as a product: building images, Docker networks and volumes, the API. Running the containers themselves dockerd hands to the program [[deep.containerd|containerd]]. Containerd downloads the image from a registry, lays out its layers on disk, builds the container’s root filesystem from them and writes the file `config.json` describing what the container must be like.\n\nThen containerd starts a separate small program for the container, `containerd-shim-runc-v2`. It calls [[deep.runc|runc]], and runc reads `config.json`, creates the namespaces and the cgroup, mounts filesystems, switches the root, drops capabilities and starts the container’s first process in the prepared environment. Having done this, runc exits. The shim stays the parent of the container’s process: it holds the container’s standard input and output, collects its exit code when the process ends, and lets containerd be restarted without stopping the containers. That is why in the lesson on what a container is you saw `containerd-shim` as the parent of the nginx process.',
    ),
    ...look(
      'deep.chain',
      bi(
        'Схема ниже показывает, кто кого вызывает между командой `docker run` и процессом в контейнере. Каждая программа изображена отдельной фигурой, а то, что она передаёт следующей, — предметом в её руках: запрос, образ, корень и `config.json`, готовый процесс. Переключатель вверху меняет начало цепочки с Docker на kubelet, и вы увидите, какие звенья при этом исчезают.',
        'The diagram below shows who calls whom between the `docker run` command and the process in the container. Each program is drawn as a separate figure, and what it passes on to the next one is an object in its hands: a request, an image, a root and `config.json`, a ready process. The switch at the top changes the start of the chain from Docker to kubelet, and you will see which links disappear.',
      ),
      bi(
        'Нажмите «Проиграть» и следите за предметами в руках у программ. Переключатель вверху выбирает, кто начинает цепочку. Кнопка «Перезапустить containerd» показывает, зачем нужен shim.',
        'Press “Play” and follow the objects in the programs’ hands. The switch at the top picks who starts the chain. The “Restart containerd” button shows what the shim is for.',
      ),
    ),
    quiz('quiz-shim', 'deep.q.runtime-shim'),
    text(
      'cri',
      'В Kubernetes цепочка короче. Kubelet обращается к контейнерной среде напрямую по интерфейсу [[deep.cri|CRI]] (Container Runtime Interface), и средой служит containerd или CRI-O. Dockerd в этой цепочке не нужен, и с версии 1.24 Kubernetes его не поддерживает. Ниже containerd всё устроено так же: shim, runc, процесс.',
      'In Kubernetes the chain is shorter. The kubelet talks to the container runtime directly over [[deep.cri|CRI]] (Container Runtime Interface), and the runtime is containerd or CRI-O. Dockerd is not needed in this chain, and since version 1.24 Kubernetes does not support it. Below containerd everything works the same way: shim, runc, process.',
    ),
    quiz('quiz-kubelet', 'deep.q.runtime-kubelet'),
    text(
      'oci',
      'Чтобы разные программы могли собирать и запускать одни и те же контейнеры, существует стандарт OCI (Open Container Initiative). Он описывает формат образа и то, как его запускать, поэтому runc можно заменить другой программой, которая выполняет тот же стандарт.\n\nНа вход runc получает [[deep.bundle|бандл]]: каталог с корнем контейнера и файлом `config.json`. В этом файле записано всё, что вы делали в предыдущих уроках руками. Команда `runc spec` создаёт пример такого файла, и его поля прямо соответствуют командам:\n\n| Поле `config.json` | Что делает runc | Как вы делали это руками |\n|---|---|---|\n| `linux.namespaces` | создаёт пространства имён | `unshare` |\n| `linux.resources` | пишет лимиты в файлы контрольной группы | `echo` в `memory.max` и `cpu.max` |\n| `mounts` | монтирует `/proc`, `/dev`, `/sys`, tmpfs | `mount` |\n| `root.path` | меняет корень | `mount --bind` и `pivot_root` |\n| `hostname` | задаёт имя машины | `hostname` |\n| `process.args` | запускает первый процесс | `exec /bin/sh` |\n| `process.capabilities`, `linux.seccomp` | урезает полномочия и системные вызовы | в этом модуле руками не делается |',
      'So that different programs can build and run the same containers, there is the OCI standard (Open Container Initiative). It describes the image format and how to run an image, so runc can be replaced with another program that implements the same standard.\n\nAs its input runc gets a [[deep.bundle|bundle]]: a directory with the container’s root and a `config.json` file. This file records everything you did by hand in the previous lessons. The command `runc spec` creates an example of such a file, and its fields correspond directly to commands:\n\n| `config.json` field | What runc does | How you did it by hand |\n|---|---|---|\n| `linux.namespaces` | creates namespaces | `unshare` |\n| `linux.resources` | writes limits into the cgroup files | `echo` into `memory.max` and `cpu.max` |\n| `mounts` | mounts `/proc`, `/dev`, `/sys`, tmpfs | `mount` |\n| `root.path` | changes the root | `mount --bind` and `pivot_root` |\n| `hostname` | sets the hostname | `hostname` |\n| `process.args` | starts the first process | `exec /bin/sh` |\n| `process.capabilities`, `linux.seccomp` | drops capabilities and filters system calls | not done by hand in this module |',
    ),
    ...diagram(
      'deep.d.bundle',
      bi(
        'Схема ниже связывает каждый раздел `config.json` с механизмом ядра, который runc по нему настраивает. Начните слева, с разделов файла, и проследите линии вправо: на каждой линии написано значение, которое записывает команда `runc spec`.',
        'The diagram below links every section of `config.json` to the kernel mechanism runc sets up from it. Start on the left, with the sections of the file, and follow the lines to the right: each line carries the value that `runc spec` writes.',
      ),
      dHowto(),
    ),
    ...more(
      text(
        'oci-history',
        'Стандарт OCI появился в 2015 году, и в том же году runc выделили из Docker как эталонную реализацию стандарта запуска (runtime-spec). Среди других реализаций — crun, написанный на C и запускающийся быстрее, youki на Rust, а также gVisor и Kata Containers, о которых шла речь в уроке о границах изоляции.',
        'The OCI standard appeared in 2015, and in the same year runc was split out of Docker as the reference implementation of the runtime standard (runtime-spec). Other implementations include crun, written in C and starting faster, youki in Rust, and also gVisor and Kata Containers, which the lesson on the boundaries of isolation talked about.',
      ),
      diagram('deep.d.runtime', null, dHowto(bi('Кнопка «Kubernetes: начинает kubelet» меняет начало цепочки.', 'The “Kubernetes: kubelet starts it” button changes the start of the chain.'))),
    ),
    step('try-spec', RUNTIME_LAB, ['spec', 'edit']),
    step('try-run', RUNTIME_LAB, ['run', 'limits']),
    quiz('quiz-order', 'deep.q.runtime-order'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Docker — это клиент и dockerd, которые поручают запуск контейнеров containerd. Containerd готовит образ, корень и `config.json`, запускает shim, а shim вызывает runc, который выполняет все шаги этого модуля по описанию из `config.json`, запускает процесс и завершается. Kubelet говорит с containerd или CRI-O по CRI напрямую, без Docker. Формат образов и бандлов задаёт стандарт OCI, поэтому runc можно заменить на crun, youki, gVisor или Kata.',
        'Docker is a client plus dockerd, which hand the running of containers to containerd. Containerd prepares the image, the root filesystem and `config.json` and starts the shim. The shim calls runc, which performs all the steps of this module from the description in `config.json`, starts the process and exits. The kubelet talks to containerd or CRI-O over CRI directly, without Docker. The format of images and bundles is set by the OCI standard, so runc can be replaced with crun, youki, gVisor or Kata.',
      ),
    },
    practice('runtime'),
  ],
};
