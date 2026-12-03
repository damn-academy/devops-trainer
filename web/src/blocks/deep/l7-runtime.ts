// Lesson 7 «Docker, containerd и runc: кто собирает контейнер» (text-3.ru.md).
// Portions: the hook; the chain from `docker` to the process, with the chain
// diagram and the shim quiz; the shorter chain of Kubernetes through CRI,
// with its quiz; OCI and the bundle (the seccomp entity before the table that
// names it), with the steps that write config.json and edit it; the steps
// that run the container and limit it, and the order quiz.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { RUNTIME_LAB } from '../training/tasks-runtime';
import { S, src } from './sources';
import { diagram, figure, look, mcq, options, practice, quiz, step, text } from './shared';

export const RUNTIME_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.runtime-shim',
    bi('Почему родителем процесса контейнера оказывается containerd-shim, а не runc?', 'Why does containerd-shim, not runc, turn out to be the parent of the container’s process?'),
    options(
      bi(
        'Runc только собирает среду и запускает процесс, а потом завершается; shim остаётся, держит ввод-вывод контейнера и забирает его код выхода.',
        'Runc only builds the environment and starts the process, and then exits; the shim stays, holds the container’s input and output and collects its exit code.',
      ),
      [
        bi('Runc работает внутри shim как библиотека.', 'Runc runs inside the shim as a library.'),
        bi('Runc — отдельная программа, shim вызывает её и дожидается завершения.', 'Runc is a separate program; the shim calls it and waits for it to finish.'),
      ],
    ),
    ['deep.runc', 'deep.containerd'],
  ),
  mcq(
    'deep.q.runtime-kubelet',
    bi('Что нужно kubelet, чтобы запускать контейнеры?', 'What does kubelet need in order to run containers?'),
    options(
      bi('Контейнерная среда с интерфейсом CRI, например containerd или CRI-O; dockerd не нужен.', 'A container runtime with the CRI interface, for example containerd or CRI-O; dockerd is not needed.'),
      [bi('Установленный Docker.', 'An installed Docker.'), bi('С версии 1.24 Kubernetes не работает с dockerd напрямую.', 'Since version 1.24 Kubernetes does not work with dockerd directly.')],
      [bi('Ничего: kubelet сам создаёт пространства имён и контрольные группы и запускает процессы контейнеров без отдельной среды.', 'Nothing: kubelet itself creates the namespaces and cgroups and starts the container processes without a separate runtime.'), bi('Kubelet сам контейнеры не запускает, он только командует средой через CRI.', 'Kubelet does not start containers itself; it only commands the runtime through CRI.')],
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
  title: bi('Docker, containerd и runc: кто собирает контейнер', 'Docker, containerd and runc: who assembles a container'),
  summary: bi(
    'Docker — это клиент и dockerd, которые поручают запуск контейнеров containerd, а containerd через shim вызывает runc, который выполняет все шаги этого модуля по описанию из `config.json`.',
    'Docker is a client and dockerd, which hand the running of containers to containerd, and containerd calls runc through the shim, and runc performs all the steps of this module from the description in `config.json`.',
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
      'You already know what a container consists of: namespaces, a cgroup, a root made of image layers, a network through a veth pair. When you type `docker run nginx`, someone performs all these steps for you, and Kubernetes on a cluster machine runs containers with no Docker at all. This lesson is about the chain of programs between your command and the process in the container: who downloads the image, who assembles the root, who configures the kernel mechanisms and why one of these programs stays the process’s parent after it starts.',
      'hook',
    ),
    text(
      'chain',
      'Команда `docker` — только клиент. Она отправляет запрос в программу dockerd через сокет `/var/run/docker.sock`, и dockerd отвечает за всё, что относится к Docker как продукту: сборку образов, сети и тома Docker, API. Запуск самих контейнеров dockerd поручает программе [[deep.containerd|containerd]]. Containerd скачивает образ из реестра, раскладывает его слои на диске, собирает из них корень контейнера и записывает файл `config.json` с описанием того, каким должен быть контейнер.\n\nПотом containerd запускает для контейнера отдельную маленькую программу `containerd-shim-runc-v2`. Она вызывает [[deep.runc|runc]], а runc читает `config.json`, создаёт пространства имён и контрольную группу, монтирует файловые системы, меняет корень, урезает полномочия и запускает в подготовленной среде первый процесс контейнера. Сделав это, runc завершается. Родителем процесса контейнера остаётся shim: он держит стандартный ввод и вывод контейнера, забирает его код выхода, когда процесс завершится, и позволяет перезапускать containerd, не останавливая контейнеры. Поэтому в уроке о том, что такое контейнер, вы видели `containerd-shim` родителем процесса nginx.',
      'The `docker` command is only a client. It sends a request to the program dockerd through the socket `/var/run/docker.sock`, and dockerd is responsible for everything that belongs to Docker as a product: building images, Docker networks and volumes, the API. Running the containers themselves dockerd hands to the program [[deep.containerd|containerd]]. Containerd downloads the image from a registry, lays out its layers on disk, assembles the container’s root from them and writes the file `config.json` describing what the container must be like.\n\nThen containerd starts a separate small program for the container, `containerd-shim-runc-v2`. It calls [[deep.runc|runc]], and runc reads `config.json`, creates the namespaces and the cgroup, mounts filesystems, changes the root, trims capabilities and starts the container’s first process in the prepared environment. Having done this, runc exits. The shim stays the parent of the container’s process: it holds the container’s standard input and output, collects its exit code when the process ends, and lets containerd be restarted without stopping the containers. That is why in the lesson on what a container is you saw `containerd-shim` as the parent of the nginx process.',
    ),
    ...diagram('deep.d.runtime'),
    figure(
      'fig-chain',
      `
 docker run nginx
   │  request over /var/run/docker.sock
   ▼
 dockerd            images, Docker networks and volumes, the API
   │  "run this container"
   ▼
 containerd         pulls the image, lays out the layers, assembles the root,
   │                writes config.json
   │  starts one shim per container
   ▼
 containerd-shim-runc-v2 ─────────────────────────┐ stays the parent:
   │  calls                                       │ stdin/stdout, exit code
   ▼                                              │
 runc   reads config.json: namespaces, cgroup,    │
        mounts, pivot_root, capabilities          │
   │  starts the process, then exits              ▼
   ✕ ─────────────────────────────────────▶  nginx (the container's PID 1)
`,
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
      'In Kubernetes the chain is shorter. Kubelet talks to the container runtime directly over the [[deep.cri|CRI]] interface (Container Runtime Interface), and the runtime is containerd or CRI-O. Dockerd is not needed in this chain, and since version 1.24 Kubernetes does not support it. Below containerd everything works the same way: shim, runc, process.',
    ),
    figure(
      'fig-cri',
      `
 Docker                                Kubernetes
 ──────                                ──────────
 docker  ──▶ dockerd ──┐               kubelet ──── CRI (gRPC) ────┐
                       ▼                                           ▼
                   containerd                          containerd or CRI-O
                       │                                           │
                       ▼                                           ▼
             containerd-shim-runc-v2                    shim (one per pod)
                       │                                           │
                       ▼                                           ▼
                     runc ──▶ process                    runc ──▶ processes of the pod
`,
    ),
    quiz('quiz-kubelet', 'deep.q.runtime-kubelet'),
    // Entity «seccomp», paragraph 1 (entities.ru.md): the table below names linux.seccomp before the hardening lesson explains it.
    text(
      'about-seccomp',
      'Seccomp — фильтр системных вызовов. Процесс устанавливает список правил, и ядро проверяет по нему каждый вызов: разрешить, вернуть ошибку или убить процесс. Профиль Docker по умолчанию запрещает больше сорока вызовов, которые контейнеру не нужны и опасны, например `kexec_load` или `reboot`. Режим видно в строке `Seccomp` файла `status`: 0 — фильтра нет, 2 — фильтр установлен. В Kubernetes профиль задаётся в `securityContext.seccompProfile`, и с версии 1.27 можно включить профиль по умолчанию для всех подов.',
      'Seccomp is a system call filter. A process installs a list of rules, and the kernel checks every call against it: allow it, return an error or kill the process. Docker’s default profile forbids more than forty calls that a container does not need and that are dangerous, for example `kexec_load` or `reboot`. The mode is visible in the `Seccomp` line of the `status` file: 0 means no filter, 2 means a filter is installed. In Kubernetes the profile is set in `securityContext.seccompProfile`, and since version 1.27 a default profile can be turned on for all pods.',
    ),
    text(
      'oci',
      'Чтобы разные программы могли собирать и запускать одни и те же контейнеры, в 2015 году появился стандарт OCI (Open Container Initiative). Он описывает формат образа и то, как его запускать. Runc выделили из Docker в том же году как эталонную реализацию стандарта запуска (runtime-spec), и он остаётся самой распространённой средой нижнего уровня. Среди других реализаций — crun, написанный на C и запускающийся быстрее, youki на Rust, а также gVisor и Kata Containers, о которых шла речь в уроке о границах изоляции.\n\nНа вход runc получает [[deep.bundle|бандл]]: каталог с корнем контейнера и файлом `config.json`. В этом файле записано всё, что вы делали в предыдущих уроках руками. Команда `runc spec` создаёт пример такого файла, и его поля прямо соответствуют командам:\n\n| Поле `config.json` | Что делает runc | Как вы делали это руками |\n|---|---|---|\n| `linux.namespaces` | создаёт пространства имён | `unshare` |\n| `linux.resources` | пишет лимиты в файлы контрольной группы | `echo` в `memory.max` и `cpu.max` |\n| `mounts` | монтирует `/proc`, `/dev`, `/sys`, tmpfs | `mount` |\n| `root.path` | меняет корень | `mount --bind` и `pivot_root` |\n| `hostname` | задаёт имя машины | `hostname` |\n| `process.args` | запускает первый процесс | `exec /bin/sh` |\n| `process.capabilities`, `linux.seccomp` | урезает полномочия и системные вызовы | в этом модуле руками не делается |',
      'So that different programs could build and run the same containers, the OCI standard (Open Container Initiative) appeared in 2015. It describes the image format and how to run an image. Runc was split out of Docker in the same year as the reference implementation of the runtime standard (runtime-spec), and it remains the most widespread low-level runtime. Other implementations include crun, written in C and starting faster, youki in Rust, and also gVisor and Kata Containers, which the lesson on the boundaries of isolation talked about.\n\nAs its input runc gets a [[deep.bundle|bundle]]: a directory with the container’s root and a `config.json` file. This file records everything you did by hand in the previous lessons. The command `runc spec` creates an example of such a file, and its fields correspond directly to commands:\n\n| `config.json` field | What runc does | How you did it by hand |\n|---|---|---|\n| `linux.namespaces` | creates namespaces | `unshare` |\n| `linux.resources` | writes limits into the cgroup files | `echo` into `memory.max` and `cpu.max` |\n| `mounts` | mounts `/proc`, `/dev`, `/sys`, tmpfs | `mount` |\n| `root.path` | changes the root | `mount --bind` and `pivot_root` |\n| `hostname` | sets the machine name | `hostname` |\n| `process.args` | starts the first process | `exec /bin/sh` |\n| `process.capabilities`, `linux.seccomp` | trims capabilities and system calls | not done by hand in this module |',
    ),
    ...diagram('deep.d.bundle'),
    figure(
      'fig-bundle',
      `
 /lab/bundle/                       the bundle runc gets
 ├── config.json                    runc spec writes an example
 │   ├── "process": { "args": ["sh"], "terminal": true, "capabilities": … }
 │   ├── "root":    { "path": "rootfs", "readonly": true }
 │   ├── "hostname": "runc"
 │   ├── "mounts":  [ /proc, /dev, /dev/pts, /sys, … ]
 │   └── "linux":   { "namespaces": [pid, network, ipc, uts, mount, cgroup],
 │                    "resources":  { … limits for the cgroup … },
 │                    "seccomp": …, "maskedPaths": [ /proc/kcore, … ] }
 └── rootfs/                        the container's root: bin/ etc/ usr/ …

 runc run -d prior-box   (in /lab/bundle)  →  a running container
`,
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
        'Docker is a client and dockerd, which hand the running of containers to containerd. Containerd prepares the image, the root and `config.json` and starts the shim, and the shim calls runc, which performs all the steps of this module from the description in `config.json`, starts the process and exits. Kubelet talks to containerd or CRI-O over CRI directly, without Docker. The format of images and bundles is set by the OCI standard, so runc can be replaced with crun, youki, gVisor or Kata.',
      ),
    },
    practice('runtime'),
  ],
};
