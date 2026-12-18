// The emulators of the Sandbox section (#/sandbox): every simulator and real
// machine of the platform, launched on its own, without a lesson or goals.
// Plain data: what each one is, what it can do, its limits, what it needs
// before the start, where its source lives, and how the page starts it —
// a simulated machine with a TerminalSetup, a registered widget with props,
// or the real Kubernetes cluster of kube-wasm.

import { bi, type Bi } from '../../core/i18n';
import type { IconName } from '../../core/dom';
import type { TerminalSetup } from '../../core/types';
import { dockerHost } from '../../blocks/containers/shared';
import { projectSetup } from '../../blocks/git-cicd/content/common';
import { WEB_DEPLOY, WEB_SVC } from '../../blocks/kubernetes/setups';
import { SANDBOX_VLAN_LAB } from '../../blocks/networks/reallab/sandbox';
import { SCENARIOS } from '../../engine/flowlab/scenarios';

export const REPO = 'https://github.com/damn-academy/devops-trainer';

export type SandboxGroup = 'linux' | 'containers' | 'network' | 'cloud' | 'editors' | 'process' | 'learning';

export interface Variant<T> {
  id: string;
  label: Bi;
  value: T;
}

export type SandboxRun =
  /** A simulated machine (engine/terminal) with the engines its setup names. */
  | { kind: 'sim'; setup: TerminalSetup; variants?: Variant<TerminalSetup>[] }
  /** A widget an engine or block registered; `sectionId` keeps its saved state apart from lessons. */
  | { kind: 'widget'; widget: string; props?: unknown; variants?: Variant<unknown>[] }
  /** The real Kubernetes cluster of the tab (engine/kube-wasm). */
  | { kind: 'kube-real' }
  /** Any registered process explainer, picked before the start. */
  | { kind: 'explainer' }
  /** The AI mentor: its settings (the learner's own key) and the tutor panel. */
  | { kind: 'ai' }
  /** An engine that works only inside lessons or on a company's servers: where to see it. */
  | { kind: 'info'; links: { href: string; label: Bi }[] };

export interface SandboxNeeds {
  /** Megabytes downloaded on the first start; 0 when everything comes with the page. */
  downloadMB: number;
  /** Megabytes of tab memory while it runs. */
  ramMB: number;
  /** Where it runs well. */
  device: 'any' | 'computer';
}

export interface SandboxEmulator {
  id: string;
  group: SandboxGroup;
  icon: IconName;
  title: Bi;
  /** One sentence for the card. */
  tagline: Bi;
  /** What it is and what it can do: connected prose, Markdown. */
  intro: Bi;
  /** Its limits, stated once as engineering facts. */
  limits: Bi;
  needs: SandboxNeeds;
  /** Paths in the repository, linked to GitHub. */
  source: string[];
  run: SandboxRun;
}

export const GROUPS: { id: SandboxGroup; title: Bi }[] = [
  { id: 'linux', title: bi('Linux', 'Linux') },
  { id: 'network', title: bi('Сети', 'Networks') },
  { id: 'containers', title: bi('Контейнеры и Kubernetes', 'Containers and Kubernetes') },
  { id: 'cloud', title: bi('Облако, Git и CI', 'Cloud, Git and CI') },
  { id: 'editors', title: bi('Редакторы', 'Editors') },
  { id: 'process', title: bi('Процессы команды и деловые курсы', 'Team processes and business courses') },
  { id: 'learning', title: bi('Учебные движки', 'Learning engines') },
];

/** Other names that lead to an emulator's page. */
export const ALIASES: Record<string, string> = { linux: 'v86', alpine: 'v86', docker: 'dsim', kubernetes: 'kube-wasm', network: 'sim-net', 'editor-keys': 'editor-drill', 'lab-editors': 'vim' };

const NET_PRESETS: { id: string; host: string; label: Bi }[] = [
  { id: 'home', host: 'laptop', label: bi('Домашняя сеть: ноутбук, роутер и провайдер', 'A home network: a laptop, a router and the provider') },
  { id: 'office', host: 'gw', label: bi('Офис: шлюз, внутренние серверы и DNS', 'An office: a gateway, internal servers and DNS') },
  { id: 'two-subnets', host: 'h1', label: bi('Две подсети и маршрутизатор между ними', 'Two subnets and a router between them') },
  { id: 'nat', host: 'gw', label: bi('Шлюз с NAT на краю офисной сети', 'A NAT gateway at the edge of an office') },
  { id: 'proxy', host: 'lb', label: bi('Балансировщик и серверы приложения за ним', 'A load balancer with application servers behind it') },
];

const netSetup = (p: (typeof NET_PRESETS)[number]): TerminalSetup => ({ user: 'root', hostname: p.host, ext: { net: { preset: p.id } } });

const SAMPLE_CI = `stages: [build, test]

build:
  stage: build
  image: node:24-alpine
  script:
    - npm ci --cache .npm --prefer-offline
    - npm run build
  artifacts:
    paths: [dist/]

test:
  stage: test
  image: node:24-alpine
  script:
    - npm test
`;

/** Lab-editors machine; the editor of the card picks the key panels. */
const editorRun = (editor: 'vim' | 'nvim' | 'emacs'): SandboxRun => ({ kind: 'widget', widget: 'v86.editor', props: { editors: [editor], tasks: [], rows: 24, autostart: true } });

export const EMULATORS: SandboxEmulator[] = [
  {
    id: 'terminal',
    group: 'linux',
    icon: 'term',
    title: bi('Симулятор Linux', 'Linux simulator'),
    tagline: bi('Командная строка Linux, которая открывается мгновенно и работает на любом устройстве.', 'A Linux command line that opens at once and works on any device.'),
    intro: bi(
      'Это командная строка Linux, которую тренажёр выполняет сам, без эмулятора процессора. В ней есть файловая система с правами и владельцами, пользователи и группы, процессы и сигналы, systemd с журналом, пакетный менеджер, конвейеры и перенаправления, а также более полутора сотен команд от `ls` и `grep` до `find`, `tar` и `sed`. Справку по любой команде показывают `man` и `--help`. Симулятор открывается за долю секунды и подходит для первого знакомства с Linux, в том числе на телефоне.',
      'This is a Linux command line that the trainer runs itself, without a processor emulator. It has a file system with permissions and owners, users and groups, processes and signals, systemd with its journal, a package manager, pipes and redirections, and more than a hundred and fifty commands from `ls` and `grep` to `find`, `tar` and `sed`. `man` and `--help` show the help of any command. The simulator opens in a fraction of a second and suits a first acquaintance with Linux, a phone included.',
    ),
    limits: bi(
      'Ядра здесь нет, поэтому программ, которых тренажёр не знает, запустить нельзя, а редкие ключи известных команд могут отсутствовать. Настоящее ядро работает в песочнице «Настоящий Alpine Linux».',
      'There is no kernel here, so programs the trainer does not know cannot run, and rare options of known commands may be missing. A real kernel runs in the “Real Alpine Linux” sandbox.',
    ),
    needs: { downloadMB: 0, ramMB: 50, device: 'any' },
    source: ['web/src/engine/terminal'],
    run: { kind: 'sim', setup: { hostname: 'trainer' } },
  },
  {
    id: 'v86',
    group: 'linux',
    icon: 'bolt',
    title: bi('Настоящий Alpine Linux', 'Real Alpine Linux'),
    tagline: bi('Настоящее ядро Linux и Alpine в эмуляторе процессора x86 прямо во вкладке.', 'A real Linux kernel and Alpine in an x86 processor emulator right in the tab.'),
    intro: bi(
      'Это настоящая машина с Alpine Linux, которую выполняет эмулятор процессора x86 (v86) в самой вкладке браузера. На ней работают bash, OpenRC, sshd, nginx, iproute2, nftables, dnsmasq, LVM, parted, git и OpenTofu, а страницы `man` установлены. Второй вариант запускает установочный носитель с чистым диском на 2 ГБ: на него можно поставить систему командой `setup-alpine` и загрузиться уже с диска. Состояние машины сохраняется в этом браузере, и кнопка «Сбросить машины» возвращает её к началу.',
      'This is a real machine with Alpine Linux, run by an x86 processor emulator (v86) inside the browser tab. It has bash, OpenRC, sshd, nginx, iproute2, nftables, dnsmasq, LVM, parted, git and OpenTofu, with the `man` pages installed. The second variant boots the installer media with a blank 2 GB disk: install the system on it with `setup-alpine` and boot from the disk. The machine state is saved in this browser, and “Reset the machines” brings it back to the start.',
    ),
    limits: bi(
      'Эмулятор работает в несколько раз медленнее настоящего процессора, а выхода в интернет у машины нет: она видит только сеть лаборатории `10.0.0.0/24`, поэтому ставить пакеты из интернета на ней нельзя.',
      'The emulator is several times slower than a real processor, and the machine has no way out to the internet: it sees only the lab network `10.0.0.0/24`, so packages cannot be installed from the internet.',
    ),
    needs: { downloadMB: 22, ramMB: 450, device: 'computer' },
    source: ['web/src/engine/v86', 'web/src/blocks/linux/reallab'],
    run: {
      kind: 'widget',
      widget: 'linux.lab',
      variants: [
        { id: 'node', label: bi('Готовая машина Alpine Linux', 'A ready Alpine Linux machine'), value: { machines: [{ name: 'alpine', role: bi('машина песочницы', 'the sandbox machine') }], tasks: [], rows: 22, autostart: true } },
        { id: 'installer', label: bi('Установочный носитель и чистый диск', 'Installer media and a blank disk'), value: { machines: [{ name: 'installer', role: bi('носитель и чистый диск', 'media and a blank disk'), profile: 'lab-installer', disks: [{ sizeMB: 2048 }] }], tasks: [], rows: 22, autostart: true } },
      ],
    },
  },
  {
    id: 'multinode',
    group: 'network',
    icon: 'map',
    title: bi('Несколько машин и коммутатор', 'Several machines and a switch'),
    tagline: bi('Две или три машины Linux на коммутаторе, где видно каждый кадр Ethernet.', 'Two or three Linux machines on a switch that shows every Ethernet frame.'),
    intro: bi(
      'В этой лаборатории две или три настоящие машины Linux работают каждая в своём потоке браузера, а их сетевые карты подключены к коммутатору тренажёра. Коммутатор, как настоящий, запоминает, за каким портом какой MAC-адрес, и пересылает кадр только туда, где находится получатель. Схема рисуется по его решениям: каждый кадр движется по кабелям, таблица MAC заполняется по мере обучения, а коммутатор можно превратить в концентратор или выдернуть кабель и посмотреть, как изменится трафик.',
      'In this lab two or three real Linux machines run, each in its own browser thread, and their network cards are plugged into the trainer’s switch. Like a real one, the switch remembers which MAC address sits behind which port and forwards a frame only to where the receiver is. The diagram is drawn from its decisions: every frame moves along the cables, the MAC table fills as the switch learns, and you can turn the switch into a hub or pull a cable and watch the traffic change.',
    ),
    limits: bi(
      'На машинах работает небольшой Linux с BusyBox, а не полный дистрибутив, и интернета у них нет: их сеть существует только внутри вкладки.',
      'The machines run a small Linux with BusyBox rather than a full distribution, and they have no internet: their network exists only inside the tab.',
    ),
    needs: { downloadMB: 8, ramMB: 470, device: 'computer' },
    source: ['web/src/engine/v86/multinode.ts', 'web/src/engine/v86/switch.ts'],
    run: { kind: 'widget', widget: 'lab:multinode' },
  },
  {
    id: 'vlan',
    group: 'network',
    icon: 'link',
    title: bi('Сеть с VLAN на настоящих машинах', 'A VLAN network on real machines'),
    tagline: bi('Три машины Alpine на портах доступа и транке, с записью трафика в .pcap.', 'Three Alpine machines on access and trunk ports, with traffic recorded to .pcap.'),
    intro: bi(
      'Три машины Alpine Linux подключены к коммутатору с VLAN: машина `a` стоит на порту доступа VLAN 10, машина `b` на порту VLAN 20, а машина `sw` на транке, куда кадры обоих VLAN приходят с метками 802.1Q. На этих машинах можно создавать VLAN-интерфейсы, мосты, маршруты и правила nftables, а коммутатор записывает каждый кадр. Запись скачивается файлом .pcap и открывается в Wireshark, а на линии любого порта можно включить потери и задержку.',
      'Three Alpine Linux machines are plugged into a switch with VLANs: machine `a` is on an access port of VLAN 10, machine `b` on VLAN 20, and machine `sw` on a trunk that receives the frames of both VLANs with 802.1Q tags. On these machines you can create VLAN interfaces, bridges, routes and nftables rules, and the switch records every frame. The recording downloads as a .pcap file that opens in Wireshark, and the line of any port can get loss and delay.',
    ),
    limits: bi(
      'Три машины занимают больше гигабайта памяти вкладки, поэтому лаборатории нужен компьютер. Выхода в интернет у машин нет.',
      'Three machines take more than a gigabyte of tab memory, so the lab needs a computer. The machines have no way out to the internet.',
    ),
    needs: { downloadMB: 22, ramMB: 1350, device: 'computer' },
    source: ['web/src/blocks/networks/reallab', 'web/src/engine/v86/switch.ts'],
    run: { kind: 'widget', widget: 'net.reallab', props: { lab: SANDBOX_VLAN_LAB.id, rows: 18 } },
  },
  {
    id: 'sim-net',
    group: 'network',
    icon: 'search',
    title: bi('Симулятор сети', 'Network simulator'),
    tagline: bi('Готовые топологии, в которых работают ip, ping, dig, curl, tcpdump и iptables.', 'Ready topologies with ip, ping, dig, curl, tcpdump and iptables.'),
    intro: bi(
      'Симулятор строит сеть из нескольких узлов: интерфейсы с адресами, маршруты, соседей ARP, правила netfilter, службы DNS и HTTP. Вы работаете на одном из узлов командами `ip`, `ss`, `ping`, `traceroute`, `dig`, `nslookup`, `curl`, `nc`, `tcpdump` и `iptables`, и каждая команда отвечает по состоянию этой сети. Топологию выбирают перед запуском: домашнюю сеть, офис, две подсети, шлюз с NAT или балансировщик с серверами.',
      'The simulator builds a network of several hosts: interfaces with addresses, routes, ARP neighbours, netfilter rules, DNS and HTTP services. You work on one of the hosts with `ip`, `ss`, `ping`, `traceroute`, `dig`, `nslookup`, `curl`, `nc`, `tcpdump` and `iptables`, and every command answers from the state of that network. The topology is chosen before the start: a home network, an office, two subnets, a NAT gateway or a load balancer with servers.',
    ),
    limits: bi(
      'Пакеты здесь не передаются по-настоящему: симулятор вычисляет, что произошло бы в такой сети, поэтому команды и ключи, которых он не знает, недоступны.',
      'No packets really travel here: the simulator computes what would happen in such a network, so commands and options it does not know are unavailable.',
    ),
    needs: { downloadMB: 0, ramMB: 50, device: 'any' },
    source: ['web/src/engine/sim-net'],
    run: { kind: 'sim', setup: netSetup(NET_PRESETS[0]), variants: NET_PRESETS.map((p) => ({ id: p.id, label: p.label, value: netSetup(p) })) },
  },
  {
    id: 'dsim',
    group: 'containers',
    icon: 'doc',
    title: bi('Симулятор Docker', 'Docker simulator'),
    tagline: bi('Образы, контейнеры, сети, тома и Compose в командной строке.', 'Images, containers, networks, volumes and Compose on the command line.'),
    intro: bi(
      'Симулятор Docker повторяет поведение демона и клиента: `docker run`, `ps`, `logs`, `exec`, `build` по Dockerfile со слоями и кэшем, сети и опубликованные порты, тома, `inspect` и `docker compose`. Образы `alpine:3.22` и `nginx:1.30-alpine` уже скачаны, а `curl` знает адреса контейнеров и опубликованные порты. Под Docker виден и низкий уровень: команда `crun` и пространства имён процессов.',
      'The Docker simulator reproduces the behaviour of the daemon and the client: `docker run`, `ps`, `logs`, `exec`, `build` from a Dockerfile with layers and cache, networks and published ports, volumes, `inspect` and `docker compose`. The images `alpine:3.22` and `nginx:1.30-alpine` are already pulled, and `curl` knows the containers’ addresses and the published ports. Below Docker the low level is visible too: the `crun` command and the processes’ namespaces.',
    ),
    limits: bi(
      'Контейнеры здесь не запускают настоящих программ: образы взяты из каталога тренажёра, а скачать произвольный образ из Docker Hub нельзя.',
      'The containers do not run real programs: the images come from the trainer’s catalogue, and an arbitrary image from Docker Hub cannot be pulled.',
    ),
    needs: { downloadMB: 0, ramMB: 60, device: 'any' },
    source: ['web/src/engine/dsim'],
    run: { kind: 'sim', setup: dockerHost() },
  },
  {
    id: 'kube-lite',
    group: 'containers',
    icon: 'repeat',
    title: bi('Симулятор Kubernetes', 'Kubernetes simulator'),
    tagline: bi('Кластер из трёх узлов с kubectl и helm, который отвечает мгновенно.', 'A three-node cluster with kubectl and helm that answers at once.'),
    intro: bi(
      'Симулятор Kubernetes держит в памяти вкладки кластер из управляющего узла и двух рабочих: планировщик, контроллеры Deployment, ReplicaSet, StatefulSet, DaemonSet и Job, сервисы, DNS, RBAC и admission. В терминале работают `kubectl` и `helm`, а `kubectl explain` и `--help` показывают справку. В домашнем каталоге лежат манифесты `web.yaml` и `svc.yaml`: примените их командой `kubectl apply -f`, а свои манифесты создайте командой `edit` или `cat > файл.yaml`. Поды здесь запускаются за секунды.',
      'The Kubernetes simulator keeps in the tab’s memory a cluster of a control-plane node and two workers: the scheduler, the Deployment, ReplicaSet, StatefulSet, DaemonSet and Job controllers, services, DNS, RBAC and admission. The terminal has `kubectl` and `helm`, and `kubectl explain` and `--help` show the help. The home directory holds the manifests `web.yaml` and `svc.yaml`: apply them with `kubectl apply -f`, and create your own with `edit` or `cat > file.yaml`. Pods start here in seconds.',
    ),
    limits: bi(
      'Контейнеры в подах не выполняют настоящих программ, а поля и ресурсы, которых симулятор не знает, он отклоняет с ошибкой. Настоящий Kubernetes работает в песочнице «Настоящий Kubernetes во вкладке».',
      'The containers in the pods run no real programs, and the simulator rejects fields and resources it does not know with an error. Real Kubernetes runs in the “Real Kubernetes in the tab” sandbox.',
    ),
    needs: { downloadMB: 0, ramMB: 80, device: 'any' },
    source: ['web/src/engine/kube-lite'],
    run: { kind: 'sim', setup: { hostname: 'laptop', files: [{ path: '~/web.yaml', content: WEB_DEPLOY }, { path: '~/svc.yaml', content: WEB_SVC }], ext: { k8s: {} } } },
  },
  {
    id: 'kube-wasm',
    group: 'containers',
    icon: 'gear',
    title: bi('Настоящий Kubernetes во вкладке', 'Real Kubernetes in the tab'),
    tagline: bi('Настоящие kube-apiserver, планировщик и kubelet на узле RISC-V в эмуляторе.', 'The real kube-apiserver, scheduler and a kubelet on a RISC-V node in an emulator.'),
    intro: bi(
      'Это настоящий Kubernetes версии 1.37. Управляющие компоненты, то есть kube-apiserver, планировщик и контроллеры, собраны в WebAssembly и работают в самой вкладке, а рабочий узел с kubelet и containerd загружает дистрибутив kuberoot в эмуляторе процессора RISC-V. Команды `kubectl` выполняются против этого кластера, поэтому поды проходят весь настоящий путь от планировщика до запущенного контейнера.',
      'This is real Kubernetes, version 1.37. The control-plane components, that is kube-apiserver, the scheduler and the controllers, are built for WebAssembly and run in the tab itself, and the worker node with a kubelet and containerd boots the kuberoot distribution in a RISC-V processor emulator. `kubectl` commands run against this cluster, so pods go the whole real way from the scheduler to a running container.',
    ),
    limits: bi(
      'Эмулированный узел медленный: новый под запускается за одну-три минуты, а скачивание больших образов не укладывается в разумное время, поэтому поды берут образы, которые уже лежат на узле. Управляющие компоненты не являются узлом кластера, а helm и metrics-server в кластере вкладки не работают.',
      'The emulated node is slow: a new pod starts in one to three minutes, and pulling large images does not finish in a reasonable time, so pods use the images already on the node. The control-plane components are not a node of the cluster, and helm and metrics-server do not run in the cluster of the tab.',
    ),
    needs: { downloadMB: 150, ramMB: 3000, device: 'computer' },
    source: ['web/src/engine/kube-wasm', 'web/src/engine/rv64', 'tools/kube-wasm'],
    run: { kind: 'kube-real' },
  },
  {
    id: 'cloud',
    group: 'cloud',
    icon: 'upload',
    title: bi('Облако во вкладке', 'The cloud in the tab'),
    tagline: bi('API облака, хранилище S3, Git-сервер и CI, а каждая созданная ВМ — настоящая машина.', 'A cloud API, S3 storage, a Git server and CI, and every VM you create is a real machine.'),
    intro: bi(
      'Здесь работает учебное облако целиком: рабочая станция с curl, git и OpenTofu, REST API облака `api.cloud.lab` с описанием OpenAPI, объектное хранилище `s3.cloud.lab`, сервер метаданных, балансировщики, Git-сервер `git.lab` и CI `ci.lab`, который запускает конвейер после `git push`. Каждая ВМ, созданная через API или OpenTofu, загружается как настоящая машина Alpine Linux в этой вкладке и получает адрес, ключ SSH и метаданные, как в настоящем облаке.',
      'The whole training cloud runs here: a workstation with curl, git and OpenTofu, the cloud REST API `api.cloud.lab` with its OpenAPI description, the object storage `s3.cloud.lab`, a metadata server, load balancers, the Git server `git.lab` and the CI `ci.lab`, which runs a pipeline after `git push`. Every VM created through the API or OpenTofu boots as a real Alpine Linux machine in this tab and gets an address, an SSH key and metadata, as in a real cloud.',
    ),
    limits: bi(
      'Каждая ВМ добавляет около 250 МБ памяти вкладки, поэтому больше трёх-четырёх машин сразу не поместится. Облако существует только в этой вкладке и после её закрытия начинается заново.',
      'Every VM adds about 250 MB of tab memory, so no more than three or four machines fit at once. The cloud exists only in this tab and starts afresh after the tab is closed.',
    ),
    needs: { downloadMB: 25, ramMB: 1200, device: 'computer' },
    source: ['web/src/engine/cloud', 'web/src/engine/labhost', 'web/src/blocks/iac/cloudlab'],
    run: { kind: 'widget', widget: 'iac.cloudlab', props: { ci: true, rows: 20, autostart: true } },
  },
  {
    id: 'git-ci',
    group: 'cloud',
    icon: 'next',
    title: bi('Симулятор Git и CI', 'Git and CI simulator'),
    tagline: bi('Репозиторий, учебный forge, merge request и конвейер CI в духе GitLab.', 'A repository, a training forge, merge requests and a GitLab-style CI pipeline.'),
    intro: bi(
      'В домашнем каталоге лежит клон проекта `~/site`, а на учебном forge, похожем на GitLab, хранится его исходный репозиторий `team/site`. Команда `git` работает с настоящей моделью объектов: коммиты, ветки, слияния, rebase, конфликты и reflog. После `git push` forge запускает конвейер из `.gitlab-ci.yml`, а команда `glab` показывает конвейеры, задания, их журналы и merge request. Файлы правят командой `edit`, а `yamllint` проверяет YAML.',
      'The home directory holds a clone of the project `~/site`, and a training forge, much like GitLab, keeps its origin repository `team/site`. The `git` command works with a real object model: commits, branches, merges, rebase, conflicts and the reflog. After `git push` the forge runs the pipeline of `.gitlab-ci.yml`, and `glab` shows pipelines, jobs, their logs and merge requests. Files are edited with `edit`, and `yamllint` checks YAML.',
    ),
    limits: bi(
      'Задания конвейера выполняет тренажёр, а не настоящий исполнитель с контейнерами, и связаться с внешними репозиториями, например с GitHub, отсюда нельзя.',
      'The trainer runs the pipeline jobs, not a real runner with containers, and external repositories such as GitHub cannot be reached from here.',
    ),
    needs: { downloadMB: 0, ramMB: 60, device: 'any' },
    source: ['web/src/blocks/git-cicd/git', 'web/src/blocks/git-cicd/ci'],
    run: { kind: 'sim', setup: projectSetup({ '.gitlab-ci.yml': SAMPLE_CI }) },
  },
  {
    id: 'vim',
    group: 'editors',
    icon: 'doc',
    title: bi('Vim 9', 'Vim 9'),
    tagline: bi('Настоящий Vim 9 на машине Alpine Linux во вкладке.', 'Real Vim 9 on an Alpine Linux machine in the tab.'),
    intro: bi(
      'Это настоящий Vim 9 на машине Alpine Linux, которую выполняет эмулятор процессора во вкладке. Над терминалом есть панель с клавишами, которые браузер забирает себе, например Esc и Ctrl-W, а в Chrome и Edge кнопка полноэкранного режима захватывает клавиатуру целиком. Учебные файлы лежат в `/srv/train`, и на той же машине установлены Neovim, Emacs, tmux и ripgrep.',
      'This is real Vim 9 on an Alpine Linux machine run by a processor emulator in the tab. Above the terminal a panel holds the keys the browser keeps for itself, such as Esc and Ctrl-W, and in Chrome and Edge the fullscreen button captures the whole keyboard. Training files are in `/srv/train`, and the same machine has Neovim, Emacs, tmux and ripgrep.',
    ),
    limits: bi(
      'Редактору нужен компьютер с клавиатурой. Машина не выходит в интернет, поэтому плагины из сети не устанавливаются.',
      'The editor needs a computer with a keyboard. The machine has no internet, so plugins cannot be installed from the network.',
    ),
    needs: { downloadMB: 30, ramMB: 830, device: 'computer' },
    source: ['web/src/engine/v86/editor-widget.ts', 'web/scripts/lab-editors'],
    run: editorRun('vim'),
  },
  {
    id: 'neovim',
    group: 'editors',
    icon: 'doc',
    title: bi('Neovim 0.12', 'Neovim 0.12'),
    tagline: bi('Настоящий Neovim 0.12 с Lua на машине Alpine Linux во вкладке.', 'Real Neovim 0.12 with Lua on an Alpine Linux machine in the tab.'),
    intro: bi(
      'Это настоящий Neovim 0.12 на машине Alpine Linux во вкладке. Конфигурацию на Lua можно писать в `~/.config/nvim/init.lua`, встроенный терминал и `:help` работают как обычно, а панель над терминалом передаёт редактору клавиши, которые браузер забирает себе. На той же машине установлены Vim и Emacs.',
      'This is real Neovim 0.12 on an Alpine Linux machine in the tab. A Lua configuration goes into `~/.config/nvim/init.lua`, the built-in terminal and `:help` work as usual, and the panel above the terminal passes to the editor the keys the browser keeps for itself. The same machine has Vim and Emacs.',
    ),
    limits: bi(
      'Редактору нужен компьютер с клавиатурой. Машина не выходит в интернет, поэтому менеджеры плагинов не могут ничего скачать.',
      'The editor needs a computer with a keyboard. The machine has no internet, so plugin managers cannot download anything.',
    ),
    needs: { downloadMB: 30, ramMB: 830, device: 'computer' },
    source: ['web/src/engine/v86/editor-widget.ts', 'web/scripts/lab-editors'],
    run: editorRun('nvim'),
  },
  {
    id: 'emacs',
    group: 'editors',
    icon: 'doc',
    title: bi('Emacs 30', 'Emacs 30'),
    tagline: bi('Настоящий Emacs 30 в терминале машины Alpine Linux во вкладке.', 'Real Emacs 30 in the terminal of an Alpine Linux machine in the tab.'),
    intro: bi(
      'Это настоящий Emacs 30 в терминальном режиме на машине Alpine Linux во вкладке. Для команд вроде `M-x` на Mac клавиша Option работает как Meta, а панель над терминалом передаёт сочетания C-x, C-g и M-x, которые браузер мог бы забрать. Учебные файлы лежат в `/srv/train`, и на той же машине установлены Vim и Neovim.',
      'This is real Emacs 30 in terminal mode on an Alpine Linux machine in the tab. For commands like `M-x`, Option works as Meta on a Mac, and the panel above the terminal passes the chords C-x, C-g and M-x that the browser might take. Training files are in `/srv/train`, and the same machine has Vim and Neovim.',
    ),
    limits: bi(
      'Emacs работает без графического окна, только в терминале, и машина не выходит в интернет, поэтому пакеты из ELPA не устанавливаются.',
      'Emacs runs without a graphical window, in the terminal only, and the machine has no internet, so packages from ELPA cannot be installed.',
    ),
    needs: { downloadMB: 30, ramMB: 830, device: 'computer' },
    source: ['web/src/engine/v86/editor-widget.ts', 'web/scripts/lab-editors'],
    run: editorRun('emacs'),
  },
  {
    id: 'editor-drill',
    group: 'editors',
    icon: 'check',
    title: bi('Тренажёр сочетаний клавиш Vim и Emacs', 'Vim and Emacs keyboard shortcut trainer'),
    tagline: bi('Упражнения на команды редакторов, которые запускаются мгновенно на любом устройстве.', 'Drills on the editors’ commands that start at once on any device.'),
    intro: bi(
      'Каждое упражнение показывает текст и курсор, а цель описывает, каким текст должен стать. За клавиатурой вы набираете команды Vim или Emacs настоящими нажатиями и вырабатываете привычку к сочетаниям. На телефоне те же упражнения становятся разбором команд: Esc, Ctrl, Meta и стрелки вынесены на экранные кнопки. В обоих случаях изменение текста сверяется с ожидаемым результатом, а не с тем, какие клавиши были нажаты.',
      'Each drill shows a text and a cursor, and the goal says what the text must become. At a keyboard you type Vim or Emacs commands with real key presses and build the shortcut habit. On a phone the same drills become a command walkthrough, with Esc, Ctrl, Meta and the arrows as on-screen buttons. Either way the change of the text is checked against the expected result, not against the keys pressed.',
    ),
    limits: bi(
      'Упражнения выполняет эмуляция Vim и Emacs в редакторе CodeMirror, а не сами редакторы, поэтому в ней нет дерева отмен, плагинов и части команд. Настоящие Vim, Neovim и Emacs работают в соседних песочницах раздела «Редакторы».',
      'The drills run on an emulation of Vim and Emacs in the CodeMirror editor, not on the editors themselves, so it lacks the undo tree, plugins and some commands. Real Vim, Neovim and Emacs run in the other sandboxes of the Editors group.',
    ),
    needs: { downloadMB: 1, ramMB: 40, device: 'any' },
    source: ['web/src/engine/editor-drill'],
    run: { kind: 'widget', widget: 'lab:editor-keys' },
  },
  {
    id: 'flowlab',
    group: 'process',
    icon: 'updown',
    title: bi('Симулятор потока работ', 'Flow of work simulator'),
    tagline: bi('Канбан-доска с командой, где видно, как лимиты и очереди меняют сроки.', 'A Kanban board with a team, where limits and queues visibly change lead times.'),
    intro: bi(
      'Это канбан-доска с командой, задачами и днями работы. Вы перетаскиваете карточки и людей, ставите лимиты незавершённой работы и заканчиваете день, после чего команда работает, а накопительная диаграмма, график пропускной способности и разброс сроков обновляются. В конце разбор сравнивает ваш прогон с двумя ботами на той же случайной последовательности, поэтому видно, какие решения ускорили поток и какие его затормозили. Сценарий выбирают перед запуском.',
      'This is a Kanban board with a team, tasks and working days. You drag cards and people, set work-in-progress limits and end the day, after which the team works, and the cumulative flow diagram, the throughput chart and the spread of lead times update. At the end the debrief compares your run with two bots on the same random sequence, so you see which decisions sped the flow up and which slowed it down. The scenario is chosen before the start.',
    ),
    limits: bi(
      'Это модель, а не трекер задач: команда, задачи и случайные события заданы сценарием, и свои задачи на доску добавить нельзя.',
      'This is a model, not a task tracker: the team, the tasks and the random events come from the scenario, and you cannot add tasks of your own.',
    ),
    needs: { downloadMB: 0, ramMB: 40, device: 'any' },
    source: ['web/src/engine/flowlab'],
    run: { kind: 'widget', widget: 'flowlab.board', props: { scenario: 's0' }, variants: ['s0', 's1', 's2'].map((id) => ({ id, label: SCENARIOS[id].title, value: { scenario: id } })) },
  },
  {
    id: 'docs',
    group: 'learning',
    icon: 'book',
    title: bi('Встроенная документация', 'Built-in documentation'),
    tagline: bi('Страницы man, справка --help и документация инструментов прямо в терминале, без сети.', 'man pages, --help and tool documentation right in the terminal, offline.'),
    intro: bi(
      'Уроки и экзамены отсылают не к пересказу, а к настоящей документации: к страницам `man`, к выводу `--help` и к снимкам документации Docker, Kubernetes и GitLab. Всё это хранится в самой платформе и открывается без сети. Здесь работает терминал симулятора Linux: наберите `man ls`, `ls --help`, `docker run --help` или `kubectl explain pod`, и страница откроется в панели рядом с терминалом, где по ней можно искать.',
      'Lessons and exams refer not to a retelling but to the real documentation: `man` pages, the output of `--help` and snapshots of the Docker, Kubernetes and GitLab documentation. All of it is stored in the platform itself and opens offline. Here the Linux simulator’s terminal runs: type `man ls`, `ls --help`, `docker run --help` or `kubectl explain pod`, and the page opens in a panel beside the terminal, where it can be searched.',
    ),
    limits: bi(
      'В корпус входят страницы, которые нужны курсам, а не вся документация мира, поэтому для редкой команды страницы может не оказаться.',
      'The corpus holds the pages the courses need, not all the documentation in the world, so a rare command may have no page.',
    ),
    needs: { downloadMB: 0, ramMB: 60, device: 'any' },
    source: ['web/src/engine/docs'],
    run: { kind: 'sim', setup: { hostname: 'docs', ext: { docker: {}, k8s: {} } } },
  },
  {
    id: 'explainer',
    group: 'learning',
    icon: 'eye',
    title: bi('Объяснялки процессов', 'Process explainers'),
    tagline: bi('Схемы процессов, которые идут по шагам и меняются от ваших параметров.', 'Process diagrams that run step by step and change with your parameters.'),
    intro: bi(
      'Объяснялка показывает процесс как живую модель: что происходит при запуске программы, как кадр проходит через коммутатор, как планировщик Kubernetes выбирает узел или как конвейер CI передаёт артефакты. Её проходят по шагам вперёд и назад, перед некоторыми шагами она просит предсказать, что будет дальше, а параметры и поломки модели можно менять и смотреть, как меняется весь процесс. Перед запуском выберите любую из объяснялок курсов.',
      'An explainer shows a process as a live model: what happens when a program starts, how a frame passes a switch, how the Kubernetes scheduler picks a node or how a CI pipeline hands artefacts on. You step through it forwards and backwards, before some steps it asks you to predict what comes next, and the model’s parameters and faults can be changed to watch the whole process change. Choose any explainer of the courses before the start.',
    ),
    limits: bi(
      'Объяснялка показывает модель процесса, а не настоящую систему, поэтому в ней видны только те детали, которые автор счёл важными для понимания.',
      'An explainer shows a model of a process, not the real system, so it shows only the details the author found important for understanding.',
    ),
    needs: { downloadMB: 0, ramMB: 40, device: 'any' },
    source: ['web/src/engine/explainer'],
    run: { kind: 'explainer' },
  },
  {
    id: 'ai',
    group: 'learning',
    icon: 'ask',
    title: bi('ИИ-наставник', 'AI mentor'),
    tagline: bi('Наставник на вашем собственном ключе, который ведёт вопросами, а не готовым ответом.', 'A mentor on your own key that leads with questions rather than a ready answer.'),
    intro: bi(
      'Наставник работает через вашего собственного поставщика нейросети: DeepSeek, OpenRouter, OpenAI, Google Gemini, Anthropic, локальную Ollama или любой сервер с API в стиле OpenAI. Запросы идут прямо из браузера к выбранному поставщику, поэтому сервер курса не видит ни ключа, ни вопросов, а ключ хранится зашифрованным в этом браузере. После запуска здесь появятся настройки подключения и кнопка, которая открывает панель наставника в свободном режиме.',
      'The mentor works through your own AI provider: DeepSeek, OpenRouter, OpenAI, Google Gemini, Anthropic, a local Ollama or any server with an OpenAI-style API. Requests go straight from the browser to the chosen provider, so the course server sees neither the key nor the questions, and the key is stored encrypted in this browser. After the start the connection settings and a button that opens the mentor panel in free mode appear here.',
    ),
    limits: bi(
      'Без подключённого ключа наставник не отвечает сам, а только собирает вопрос в текст, который можно вставить в любой открытый чат. Качество ответов зависит от выбранной модели.',
      'Without a connected key the mentor does not answer itself and only packs the question into a text that can be pasted into any public chat. The quality of the answers depends on the chosen model.',
    ),
    needs: { downloadMB: 0, ramMB: 40, device: 'any' },
    source: ['web/src/engine/ai'],
    run: { kind: 'ai' },
  },
  {
    id: 'quiz',
    group: 'learning',
    icon: 'repeat',
    title: bi('Вопросы и повторение', 'Questions and review'),
    tagline: bi('Вопросы восьми видов и очередь повторения с растущими промежутками.', 'Eight kinds of questions and a review queue with growing intervals.'),
    intro: bi(
      'Этот движок задаёт вопросы восьми видов: выбор одного и нескольких ответов, порядок шагов, сопоставление, ввод команды, предсказание вывода, поиск ошибки и подписи на схеме. Каждый ответ он запоминает и по нему решает, когда вернуть понятие на повторение: промежутки растут, а понятие с ошибкой возвращается раньше. Вопросы есть в конце уроков, в проверках уровня и в экзаменах, а очередь повторения открывается разделом «Повторение».',
      'This engine asks eight kinds of questions: one or several answers, the order of steps, matching, typing a command, predicting the output, finding the bug and labels on a diagram. It remembers every answer and decides from it when to bring a concept back for review: the intervals grow, and a concept with a mistake comes back sooner. Questions are at the end of lessons, in level checks and in exams, and the review queue opens in the Review section.',
    ),
    limits: bi(
      'Каждый ответ меняет расписание повторения, поэтому отдельного запуска в песочнице у движка нет: вопросы работают там, где их ответы что-то значат.',
      'Every answer changes the review schedule, so the engine has no separate run in the Sandbox: the questions work where their answers mean something.',
    ),
    needs: { downloadMB: 0, ramMB: 20, device: 'any' },
    source: ['web/src/engine/quiz'],
    run: { kind: 'info', links: [{ href: '#/review', label: bi('Очередь повторения', 'The review queue') }, { href: '#/professions', label: bi('Профессии и их уроки', 'Professions and their lessons') }] },
  },
  {
    id: 'trainers',
    group: 'process',
    icon: 'check',
    title: bi('Тренажёры деловых курсов', 'Business course trainers'),
    tagline: bi('Разбор текста по рубрике, ролевая игра у стенда, классификация сигналов и модели воронки.', 'Grading a text against a rubric, a booth role-play, classifying signals and funnel models.'),
    intro: bi(
      'В деловых курсах задание проверяют не по состоянию машины, а по письменной работе, решениям и расчётам. Нейросеть оценивает текст по рубрике автора или играет посетителя у стенда на конференции, ученик раскладывает сигналы и функции по ключу ответов, собирает `GOVERNANCE.md` из вариантов, считает воронку или скачивает шаблон таблицы. Эти тренажёры встроены в уроки курсов продаж, PR, продукта, событий, open source, маркетинга, финансов и метрик.',
      'In the business courses a task is checked not by the state of a machine but by written work, decisions and calculations. A model grades a text against the author’s rubric or plays a visitor at a conference booth, the learner sorts signals and features against an answer key, builds a `GOVERNANCE.md` from options, works a funnel or downloads a spreadsheet template. These trainers are built into the lessons of the sales, PR, product, events, open source, marketing, finance and metrics courses.',
    ),
    limits: bi(
      'Каждый тренажёр работает с заданием своего урока и сохраняет попытки вместе с ним, поэтому запускаются они из уроков деловых курсов.',
      'Each trainer works with the task of its lesson and keeps the attempts with it, so they start from the lessons of the business courses.',
    ),
    needs: { downloadMB: 0, ramMB: 30, device: 'any' },
    source: ['web/src/engine/trainers'],
    run: { kind: 'info', links: [{ href: '#/courses', label: bi('Деловые курсы', 'Business courses') }] },
  },
  {
    id: 'deptsim',
    group: 'process',
    icon: 'map',
    title: bi('Симулятор отдела', 'Department simulator'),
    tagline: bi('Текстовая игра, где вы руководите отделом, а ведущим выступает нейросеть.', 'A text game where you lead a department and a language model is the game master.'),
    intro: bi(
      'Симулятор отдела — это текстовая игра деловых курсов. Вы руководите маркетингом, PR, продуктом или продажами компании с открытым продуктом, а нейросеть ведёт игру: описывает компанию, рынок и людей, отвечает на ваши решения и в конце разбирает квартал. Сценариев семь, от квартала в отделе маркетинга до года проекта в инкубаторе CNCF. Играть можно через подключённого ИИ-наставника или скопировать готовый текст ведущего в любой чат.',
      'The department simulator is a text game of the business courses. You lead the marketing, PR, product or sales of a company with an open product, and a language model runs the game: it describes the company, the market and the people, answers your decisions and reviews the quarter at the end. There are seven scenarios, from a quarter in the marketing department to a year of a project in CNCF incubation. You play through the connected AI mentor or copy the ready game-master text into any chat.',
    ),
    limits: bi(
      'Игра хранит партию вместе с уроком, к которому относится сценарий, поэтому запускается она из уроков деловых курсов. Ведущим всегда выступает нейросеть, и без ключа или открытого чата игра не пойдёт.',
      'The game keeps a session with the lesson its scenario belongs to, so it starts from the lessons of the business courses. The game master is always a language model, and without a key or a public chat the game cannot run.',
    ),
    needs: { downloadMB: 0, ramMB: 30, device: 'any' },
    source: ['web/src/engine/deptsim', 'web/src/sims'],
    run: { kind: 'info', links: [{ href: '#/courses', label: bi('Деловые курсы', 'Business courses') }] },
  },
  {
    id: 'serverlab',
    group: 'cloud',
    icon: 'gear',
    title: bi('Лаборатория на серверах компании', 'The lab on a company’s servers'),
    tagline: bi('Те же машины уроков в Kubernetes компании или на её собственных Linux-серверах.', 'The same lesson machines in a company’s Kubernetes or on its own Linux servers.'),
    intro: bi(
      'Компания может запускать машины уроков не во вкладке браузера, а в своём Kubernetes или на своих Linux-серверах. Для этого она устанавливает серверную лабораторию Helm-чартом `deploy/server-lab`, а сайт курса узнаёт о ней из файла `server-lab.json`. Ученик входит по приглашению или через единый вход компании, и урок предлагает запустить машины на сервере. Для урока такая машина ничем не отличается от машины во вкладке: те же адреса, те же проверки, те же факты.',
      'A company can run the lesson machines not in a browser tab but in its own Kubernetes or on its own Linux servers. It installs the server lab with the Helm chart `deploy/server-lab`, and the course site learns about it from the file `server-lab.json`. The learner signs in with an invitation or through the company’s single sign-on, and the lesson offers to start the machines on the server. To a lesson such a machine is no different from one in the tab: the same addresses, the same checks, the same facts.',
    ),
    limits: bi(
      'На damn.academy серверная лаборатория выключена, потому что её разворачивает компания у себя. Машины во вкладке на этом сайте открываются на странице настоящего Alpine Linux.',
      'The server lab is off on damn.academy, because a company deploys it on its own premises. On this site the machines in the tab open on the real Alpine Linux page.',
    ),
    needs: { downloadMB: 0, ramMB: 30, device: 'any' },
    source: ['web/src/engine/serverlab', 'tools/server-lab', 'deploy/server-lab'],
    run: { kind: 'info', links: [{ href: '#/sandbox/v86', label: bi('Настоящий Alpine Linux во вкладке', 'Real Alpine Linux in the tab') }, { href: '#/about/deploy', label: bi('Как развернуть платформу у себя', 'How to run the platform yourself') }] },
  },
  {
    id: 'cozystack',
    group: 'cloud',
    icon: 'cube',
    title: bi('Cozystack во вкладке браузера', 'Cozystack in the tab'),
    tagline: bi(
      'Настоящий API и настоящая консоль Cozystack 1.8 работают поверх кластера Kubernetes прямо во вкладке браузера.',
      'The real Cozystack 1.8 API and console on top of the Kubernetes cluster in this tab.',
    ),
    intro: bi(
      'В этой вкладке работает настоящий `cozystack-api` версии 1.8. Он подключён к настоящему kube-apiserver через API Aggregation Layer, а в кластер загружены те же CRD и ApplicationDefinitions, что в платформе. Консоль Cozystack собрана из того же релиза, что ставится на серверы. Платформа состоит из трёх серверов, и любой из них можно отключить, чтобы посмотреть, как база данных переключится на реплику. Базы данных заказываются через `apps.cozystack.io` так же, как на настоящей платформе, но их операторы и Helm здесь эмулируются, а Postgres отвечает на SQL через PGlite.',
      'This runs the real `cozystack-api` 1.8 as an aggregated API server of the real kube-apiserver in the tab, with the platform’s real CRDs and ApplicationDefinitions. The Cozystack console is the same build the platform ships. The platform has three servers; databases are ordered through `apps.cozystack.io`, while their operators and Helm are emulated. Postgres answers SQL through PGlite.',
    ),
    limits: bi(
      'Из каталога устанавливаются тенанты, Postgres, диски и виртуальные машины (VMDisk и VMInstance) и Info, а остальные приложения остаются в состоянии «не готово». Поды здесь не запускают контейнеры, кроме Postgres на PGlite и консоли гостевой системы CirrOS. После перезагрузки страницы платформа запускается заново с чистого состояния.',
      'Tenants, Postgres, VMDisk, VMInstance and Info install; other applications stay not ready. Pods run no containers, apart from Postgres on PGlite and the serial console of a CirrOS guest. The state is lost when the page reloads.',
    ),
    needs: { downloadMB: 71, ramMB: 2400, device: 'computer' },
    source: ['tools/cozy-wasm', 'web/src/engine/cozystack-kw'],
    run: { kind: 'widget', widget: 'cozystack.kw' },
  },
];

/**
 * Experiments with a page of their own but no card on the Sandbox page: they
 * open only by their address, while they are measured and reviewed.
 */
export const HIDDEN_EMULATORS: SandboxEmulator[] = [
];

export function emulator(id: string): SandboxEmulator | undefined {
  const real = ALIASES[id] ?? id;
  return EMULATORS.find((e) => e.id === real) ?? HIDDEN_EMULATORS.find((e) => e.id === real);
}

/** A source path on GitHub: folders open as trees, files as blobs. */
export function sourceUrl(path: string): string {
  return `${REPO}/${/\.[a-z]+$/.test(path) ? 'blob' : 'tree'}/main/${path}`;
}
