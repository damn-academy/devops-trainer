// Words of deep.d.runtime. Russian card texts marked `src` are quoted from the
// lead's entities.ru.md; everything else in Russian is the builder's draft.
import type { ItemText } from './engine/types';

export const text: Record<string, ItemText> = {
  docker: {
    label: 'docker',
    sub: { ru: 'клиент, завершается сразу', en: 'a client, exits at once' },
    cardOf: 'dockerd',
  },
  dockerd: {
    label: 'dockerd',
    sub: { ru: 'служба Docker, работает всегда', en: 'the Docker service, always running' },
    src: 'dockerd и docker',
    what: {
      ru: 'Команда `docker` — только клиент. Она отправляет запросы по сокету `/var/run/docker.sock` программе dockerd, которая хранит образы, тома и сети Docker. Сама dockerd контейнеры давно не запускает: она передаёт эту работу containerd.',
      en: 'The `docker` command is only a client. It sends requests over the `/var/run/docker.sock` socket to dockerd, which keeps Docker’s images, volumes and networks. dockerd itself has not started containers for a long time: it hands that work to containerd.',
    },
    who: { ru: 'systemd запускает dockerd при загрузке машины как службу docker.service.', en: 'systemd starts dockerd at boot as docker.service.' },
    see: ['systemctl status docker', 'ls -l /var/run/docker.sock', 'docker info'],
  },
  kubelet: {
    label: 'kubelet',
    sub: { ru: 'агент узла Kubernetes', en: 'the Kubernetes node agent' },
    src: 'kubelet',
    what: {
      ru: 'Kubelet — агент Kubernetes на каждом узле. Он получает от управляющего слоя описания подов, назначенных на этот узел, и добивается, чтобы они работали: через CRI просит containerd создать песочницу и контейнеры, создаёт контрольные группы по запросам и лимитам, проверяет живость контейнеров и перезапускает упавшие, а при нехватке ресурсов на узле выселяет поды. Kubelet сам контейнеры не запускает, он только командует средой.',
      en: 'Kubelet is the Kubernetes agent on every node. It receives from the control plane the pods assigned to this node and makes sure they run: over CRI it asks containerd to create the sandbox and the containers, it creates control groups from requests and limits, checks that containers are alive and restarts the ones that fail, and evicts pods when the node runs short of resources. Kubelet does not start containers itself, it only directs the runtime.',
    },
    who: { ru: 'systemd запускает kubelet на каждом узле кластера.', en: 'systemd starts kubelet on every node of the cluster.' },
    see: ['systemctl status kubelet', 'crictl pods'],
  },
  containerd: {
    label: 'containerd',
    sub: { ru: 'служба, работает всегда', en: 'a service, always running' },
    src: 'containerd',
    what: {
      ru: 'containerd — служба, которая управляет контейнерами на машине: скачивает и хранит образы, раскладывает слои, готовит корень контейнера, запускает и останавливает контейнеры, следит за их состоянием. Её используют и Docker, и Kubernetes. Сокет containerd — `/run/containerd/containerd.sock`, командный клиент — `ctr`, а для Kubernetes — `crictl`. Если containerd перезапустить, уже работающие контейнеры продолжают жить: их держат процессы shim.',
      en: 'containerd is the service that manages containers on the machine: it pulls and stores images, unpacks layers, prepares the container root, starts and stops containers and tracks their state. Both Docker and Kubernetes use it. Its socket is `/run/containerd/containerd.sock`, its command-line client is `ctr`, and for Kubernetes `crictl`. If containerd is restarted, running containers carry on: the shim processes hold them.',
    },
    who: { ru: 'systemd запускает containerd как службу containerd.service.', en: 'systemd starts containerd as containerd.service.' },
    see: ['systemctl status containerd', 'ctr -n moby containers ls', 'ctr -n k8s.io containers ls'],
  },
  shim: {
    label: 'containerd-shim-runc-v2',
    sub: { ru: 'остаётся родителем процесса', en: 'stays the parent of the process' },
    src: 'containerd-shim-runc-v2',
    what: {
      ru: 'Shim — маленький процесс, который containerd запускает на каждый контейнер или под. Он вызывает runc, чтобы создать контейнер, и после этого остаётся родителем процесса контейнера: держит его потоки ввода и вывода, забирает код выхода и сообщает его containerd. Благодаря shim контейнер не зависит от жизни containerd. В `pstree` shim виден как родитель первого процесса каждого контейнера.',
      en: 'The shim is a small process that containerd starts for every container or pod. It calls runc to create the container and then stays the parent of the container process: it holds its input and output streams, collects its exit code and reports it to containerd. Thanks to the shim, a container does not depend on containerd staying alive. In `pstree` the shim shows up as the parent of the first process of every container.',
    },
    who: { ru: 'containerd запускает shim при создании контейнера, в Kubernetes — один на под.', en: 'containerd starts a shim when it creates a container; in Kubernetes, one per pod.' },
    see: ['pstree -p -s 10872', 'ps -o pid,ppid,args -C containerd-shim-runc-v2'],
  },
  runc: {
    label: 'runc',
    sub: { ru: 'завершается после запуска', en: 'exits after the start' },
    src: 'runc',
    what: {
      ru: 'runc — программа, которая создаёт контейнер по описанию. Она читает `config.json`, создаёт пространства имён, контрольную группу, подключает корень через `pivot_root`, сбрасывает полномочия, включает фильтр seccomp и запускает указанный процесс, после чего сама завершается. runc — эталонная реализация спецификации OCI; ту же работу выполняют crun (на C, быстрее запускается), а для более строгой изоляции — gVisor (`runsc`) и Kata Containers.',
      en: 'runc is the program that creates a container from a description. It reads `config.json`, creates the namespaces and the control group, attaches the root with `pivot_root`, drops capabilities, enables the seccomp filter and starts the given process, and then exits. runc is the reference implementation of the OCI runtime specification; crun (written in C, starts faster) does the same work, and gVisor (`runsc`) and Kata Containers do it with stronger isolation.',
    },
    who: { ru: 'shim запускает runc командами runc create и runc start.', en: 'The shim runs it as runc create and runc start.' },
    see: ['runc --root /run/containerd/runc/moby list', 'runc --version'],
  },
  proc: {
    label: { ru: 'Процесс контейнера', en: 'Container process' },
    sub: { ru: 'nginx, PID 10872, внутри PID 1', en: 'nginx, PID 10872, PID 1 inside' },
    what: { ru: 'Первый процесс контейнера. Сначала это процесс `runc init`, который настраивает среду изнутри, а затем он заменяет себя программой из process.args вызовом execve. Его родитель — shim, а не runc.', en: 'The first process of the container. It starts as `runc init`, which sets the environment up from inside, and then replaces itself with the program from process.args via execve. Its parent is the shim, not runc.' },
    who: { ru: 'runc порождает его, shim остаётся его родителем.', en: 'runc spawns it; the shim stays its parent.' },
    see: ['docker top web', 'grep NSpid /proc/10872/status', 'pstree -p -s 10872'],
  },
  snapshots: {
    label: { ru: 'Слои образа', en: 'Image layers' },
    sub: '/var/lib/containerd/io.containerd.\nsnapshotter.v1.overlayfs/snapshots',
    src: 'Слой образа',
    what: {
      ru: 'Образ контейнера — это набор слоёв и описание того, как их сложить и что запустить. Каждый слой — архив с файлами, который получился из одного шага сборки, например из строки `RUN apk add curl` в Dockerfile. Слои неизменны и опознаются по контрольной сумме содержимого, поэтому десять контейнеров из одного образа используют одни и те же каталоги на диске в качестве нижних слоёв, а свой у каждого только верхний.',
      en: 'A container image is a set of layers plus a description of how to stack them and what to run. Each layer is an archive of files produced by one build step, for example a `RUN apk add curl` line in a Dockerfile. Layers never change and are identified by a checksum of their content, so ten containers from one image use the same directories on disk as lower layers, and only the upper layer is their own.',
    },
    who: { ru: 'containerd скачивает слои из реестра и распаковывает их в этот каталог.', en: 'containerd pulls the layers from the registry and unpacks them into this directory.' },
    see: ['ctr -n k8s.io snapshots ls', 'ls /var/lib/containerd/io.containerd.snapshotter.v1.overlayfs/snapshots'],
  },
  bundle: {
    label: { ru: 'Бандл OCI', en: 'OCI bundle' },
    sub: '/run/containerd/io.containerd.\nruntime.v2.task/<ns>/<id>/',
    src: 'OCI и бандл',
    what: {
      ru: 'Бандл — это то, что получает runc: каталог с файлом `config.json` и подкаталогом `rootfs`, в котором лежит корень контейнера.',
      en: 'The bundle is what runc receives: a directory with a `config.json` file and a `rootfs` subdirectory holding the container root.',
    },
    who: { ru: 'containerd собирает бандл перед запуском: монтирует rootfs и пишет config.json. Вместо <ns> стоит moby у Docker и k8s.io у kubelet.', en: 'containerd prepares the bundle before the start: it mounts rootfs and writes config.json. <ns> is moby for Docker and k8s.io for kubelet.' },
    see: ['ls /run/containerd/io.containerd.runtime.v2.task/moby/', 'cat /run/containerd/io.containerd.runtime.v2.task/moby/<id>/config.json'],
  },
  cni: {
    label: { ru: 'CNI-плагин', en: 'CNI plugin' },
    sub: 'bridge, Cilium, Calico',
    src: 'CNI',
    what: {
      ru: 'CNI (Container Network Interface) — договорённость о том, как контейнерная среда просит сетевой модуль подключить под к сети. При создании пода containerd вызывает программу модуля и передаёт ей путь к сетевому пространству пода, а модуль создаёт пару veth, назначает адрес, прописывает маршруты и правила.',
      en: 'CNI (Container Network Interface) is the agreement on how a container runtime asks a network plugin to connect a pod to the network. When a pod is created, containerd runs the plugin program and passes it the path to the pod’s network namespace, and the plugin creates a veth pair, assigns an address and sets up routes and rules.',
    },
    who: { ru: 'Плагины ставит администратор кластера в /opt/cni/bin, настройки лежат в /etc/cni/net.d.', en: 'The cluster administrator installs the plugins into /opt/cni/bin; their configuration is in /etc/cni/net.d.' },
    see: ['ls /opt/cni/bin', 'cat /etc/cni/net.d/*.conflist'],
  },
  pstree: {
    label: { ru: 'Дерево процессов на хосте', en: 'The process tree on the host' },
    sub: 'systemd─containerd-shim-runc-v2─nginx',
    what: { ru: 'Так цепочка выглядит на работающей машине: у процесса контейнера родитель shim, а runc в дереве нет, потому что он уже завершился.', en: 'This is how the chain looks on a running machine: the container process has the shim as its parent, and runc is not in the tree because it has already exited.' },
    who: { ru: 'Дерево строит ядро по родителям процессов, а pstree его только показывает.', en: 'The kernel keeps the tree through process parents; pstree only shows it.' },
    see: ['pstree -p -s 10872', 'ps -ef --forest'],
  },
  tools: {
    label: { ru: 'Клиенты containerd: ctr и crictl', en: 'containerd clients: ctr and crictl' },
    sub: 'ctr -n moby tasks ls · crictl ps',
    what: { ru: 'Утилиты, которые говорят с containerd напрямую, без Docker: ctr — через собственный API containerd, crictl — через CRI, как kubelet.', en: 'Tools that talk to containerd directly, without Docker: ctr through containerd’s own API, crictl through CRI, as kubelet does.' },
    who: { ru: 'Их запускает администратор на узле.', en: 'An administrator runs them on the node.' },
    see: ['ctr -n moby tasks ls', 'crictl ps', 'crictl inspect <id>'],
  },
  eSock: {
    label: '/var/run/docker.sock',
    what: { ru: 'Сокет, через который клиент docker отправляет запросы dockerd по HTTP. Кто может писать в этот сокет, тот управляет Docker на машине.', en: 'The socket over which the docker client sends HTTP requests to dockerd. Whoever can write to it controls Docker on the machine.' },
    who: { ru: 'dockerd создаёт сокет при старте.', en: 'dockerd creates it at start.' },
    see: ['ls -l /var/run/docker.sock', 'curl --unix-socket /var/run/docker.sock http://localhost/containers/json'],
  },
  eDockerd: {
    label: '/run/containerd/containerd.sock',
    what: { ru: 'Сокет containerd. По нему dockerd по gRPC просит containerd создать и запустить контейнер.', en: 'containerd’s socket. Over it dockerd asks containerd via gRPC to create and start a container.' },
    who: { ru: 'containerd создаёт сокет при старте.', en: 'containerd creates it at start.' },
    see: ['ls -l /run/containerd/containerd.sock'],
  },
  eCri: {
    label: 'CRI, gRPC: containerd.sock',
    src: 'CRI',
    what: {
      ru: 'CRI (Container Runtime Interface) — интерфейс, по которому kubelet обращается к контейнерной среде: «создай песочницу пода», «запусти в ней контейнер», «покажи состояние». Его реализуют containerd и CRI-O. Благодаря CRI kubelet не зависит от конкретной среды, а Docker в цепочке Kubernetes больше не нужен. Команды CRI можно выполнить руками утилитой `crictl`.',
      en: 'CRI (Container Runtime Interface) is the interface kubelet uses to talk to the container runtime: “create a pod sandbox”, “start a container in it”, “show the state”. containerd and CRI-O implement it. Thanks to CRI kubelet does not depend on a particular runtime, and Docker is no longer needed in the Kubernetes chain. You can run CRI calls by hand with `crictl`.',
    },
    who: { ru: 'Сокет создаёт containerd; путь к нему задан kubelet параметром --container-runtime-endpoint.', en: 'containerd creates the socket; kubelet is pointed to it with --container-runtime-endpoint.' },
    see: ['crictl --runtime-endpoint unix:///run/containerd/containerd.sock ps'],
  },
  eShim: {
    label: { ru: 'запуск shim, ttrpc', en: 'starts the shim, ttrpc' },
    what: { ru: 'containerd запускает процесс shim и дальше говорит с ним по облегчённому протоколу ttrpc: создать, запустить, дождаться завершения.', en: 'containerd starts the shim process and then talks to it over the lightweight ttrpc protocol: create, start, wait.' },
    who: { ru: 'containerd.', en: 'containerd.' },
    see: ['ps -o pid,ppid,args -C containerd-shim-runc-v2'],
  },
  eRunc: {
    label: 'runc create, runc start',
    what: { ru: 'Shim вызывает runc дважды: runc create готовит контейнер и останавливает первый процесс перед запуском программы, runc start разрешает ему продолжить.', en: 'The shim calls runc twice: runc create prepares the container and holds the first process before the program starts, runc start lets it continue.' },
    who: { ru: 'containerd-shim-runc-v2.', en: 'containerd-shim-runc-v2.' },
    see: ['runc --root /run/containerd/runc/moby state <id>'],
  },
  eExec: {
    label: 'runc init → execve(nginx)',
    what: { ru: 'runc порождает процесс runc init в новых пространствах имён. Тот меняет корень, урезает полномочия, включает seccomp и вызовом execve превращается в программу контейнера.', en: 'runc spawns a runc init process in the new namespaces. It changes the root, drops capabilities, enables seccomp and turns into the container program with execve.' },
    who: { ru: 'runc.', en: 'runc.' },
    see: ['cat /proc/10872/cmdline | tr "\\0" " "'],
  },
  eParent: {
    label: { ru: 'родитель:\nstdio, wait()', en: 'parent:\nstdio, wait()' },
    what: { ru: 'Shim остаётся родителем процесса контейнера: держит его ввод и вывод и забирает код выхода вызовом wait, когда процесс завершится.', en: 'The shim stays the parent of the container process: it holds its input and output and collects the exit code with wait when the process ends.' },
    who: { ru: 'containerd-shim-runc-v2.', en: 'containerd-shim-runc-v2.' },
    see: ['grep PPid /proc/10872/status'],
  },
  eLayers: {
    label: { ru: 'слои образа', en: 'image layers' },
    what: { ru: 'containerd распаковывает слои образа в каталоги снимков (snapshots); каждый слой лежит на диске один раз.', en: 'containerd unpacks image layers into snapshot directories; each layer is stored on disk once.' },
    who: { ru: 'containerd.', en: 'containerd.' },
    see: ['ctr -n k8s.io images ls'],
  },
  eRootfs: {
    label: { ru: 'rootfs: overlay из слоёв', en: 'rootfs: overlay of layers' },
    what: { ru: 'Корень контейнера в бандле — это точка монтирования overlayfs: нижние слои из каталога снимков и свой верхний слой.', en: 'The container root in the bundle is an overlayfs mount: lower layers from the snapshot directory plus an upper layer of its own.' },
    who: { ru: 'containerd монтирует overlay перед запуском.', en: 'containerd mounts the overlay before the start.' },
    see: ['findmnt -t overlay'],
  },
  eRead: {
    label: { ru: 'читает config.json', en: 'reads config.json' },
    what: { ru: 'runc получает путь к бандлу и делает всё, что записано в config.json, с корнем из rootfs.', en: 'runc gets the bundle path and does everything written in config.json, with the root from rootfs.' },
    who: { ru: 'runc.', en: 'runc.' },
    see: ["jq '.linux.namespaces' config.json"],
  },
  eCni: {
    label: { ru: 'CNI ADD: netns пода', en: 'CNI ADD: pod netns' },
    what: { ru: 'При создании песочницы пода containerd вызывает CNI-плагин с командой ADD и путём к сетевому пространству имён пода.', en: 'When it creates a pod sandbox, containerd calls the CNI plugin with the ADD command and the path to the pod’s network namespace.' },
    who: { ru: 'containerd, по просьбе kubelet через CRI.', en: 'containerd, when kubelet asks over CRI.' },
    see: ['ls /var/run/netns', 'journalctl -u containerd | grep -i cni'],
  },
  eVeth: {
    label: { ru: 'veth и адрес в netns', en: 'veth and address in netns' },
    what: { ru: 'Плагин проводит в сетевое пространство пода пару veth, назначает адрес и маршрут по умолчанию. Процесс контейнера видит её как eth0.', en: 'The plugin brings a veth pair into the pod’s network namespace and assigns an address and a default route. The container process sees it as eth0.' },
    who: { ru: 'CNI-плагин.', en: 'The CNI plugin.' },
    see: ['nsenter --target 10872 --net ip addr'],
  },
};
