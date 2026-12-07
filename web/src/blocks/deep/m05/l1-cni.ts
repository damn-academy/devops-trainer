// Module 5, lesson 1 «Сеть пода на узле: модель Kubernetes и плагин CNI».
// The core idea first: Kubernetes only states the rule (every pod its own
// address, reachable from everywhere without NAT), and a contractor, the
// CNI plugin, does the wiring each time a pod starts. Then the learner plays
// the container runtime on a real node: makes the namespace, calls the
// plugin with ADD and DEL, finds the address register.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { CNI_LAB } from './tasks-cni';
import { figure, mcq, options, quiz, step, text } from '../shared';
import { N } from './sources';
import { src } from '../sources';

export const CNI_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m05-cni-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит с сетью нового пода', 'Put in order what happens to the network of a new pod'),
    steps: [
      { id: 'kubelet', text: bi('kubelet просит containerd создать песочницу пода', 'kubelet asks containerd to create the pod sandbox') },
      { id: 'netns', text: bi('containerd создаёт пустое сетевое пространство имён', 'containerd creates an empty network namespace') },
      { id: 'conf', text: bi('containerd читает настройки сети из /etc/cni/net.d', 'containerd reads the network settings from /etc/cni/net.d') },
      { id: 'add', text: bi('containerd запускает плагин с командой ADD', 'containerd runs the plugin with the command ADD') },
      { id: 'wire', text: bi('плагин создаёт пару veth, выдаёт адрес и прописывает маршрут', 'the plugin creates a veth pair, gives an address and adds a route') },
      { id: 'ip', text: bi('kubelet записывает адрес в status.podIP', 'kubelet writes the address into status.podIP') },
    ],
    concepts: ['deep.cni-plugin'],
  },
  mcq(
    'deep.q.m05-cni-who',
    bi('Кто создаёт сетевое пространство имён пода?', 'Who creates the pod’s network namespace?'),
    options(
      [bi('Контейнерная среда, например containerd.', 'The runtime, such as containerd.'), bi('Плагин получает уже готовое пространство: путь к нему приходит в переменной `CNI_NETNS`.', 'The plugin gets a namespace that already exists: its path arrives in the variable `CNI_NETNS`.')],
      [bi('Плагин CNI, когда получает команду ADD.', 'The CNI plugin, when it receives ADD.'), bi('Плагин только проводит сеть в пространство, которое ему передали, и при `DEL` его не удаляет.', 'The plugin only wires the namespace it was given, and on `DEL` it does not delete it.')],
      [bi('kube-apiserver, когда под назначен на узел.', 'kube-apiserver, once the pod is scheduled.'), bi('Control plane не трогает узлы; пространства имён создаются на узле.', 'The control plane does not touch nodes; namespaces are created on the node.')],
    ),
    ['deep.cni-plugin'],
  ),
  mcq(
    'deep.q.m05-ipam-leak',
    bi(
      'После аварийной перезагрузки узла новые поды на нём висят в `ContainerCreating` с ошибкой плагина `no free address in 10.244.1.0/24`, хотя подов на узле всего пять. Что вероятнее всего случилось?',
      'After a crash and reboot of a node, new pods on it hang in `ContainerCreating` with the plugin error `no free address in 10.244.1.0/24`, although the node runs only five pods. What most likely happened?',
    ),
    options(
      [bi('Старые поды исчезли без вызова `DEL`, и файлы с их адресами остались в каталоге IPAM.', 'The old pods vanished without a call to `DEL`, and the files with their addresses stayed in the IPAM directory.'), bi('IPAM считает адрес занятым, пока есть его файл; плагины чистят такие записи при старте, а иногда это делает администратор.', 'IPAM counts an address as taken while its file exists; plugins clean such records at start, and sometimes an administrator does.')],
      [bi('У узла кончился podCIDR, и нужно добавить узлу второй диапазон.', 'The node ran out of podCIDR and needs a second range.'), bi('В диапазоне `/24` двести с лишним адресов, а подов пять: занятыми адреса делают оставшиеся записи.', 'A `/24` range holds over two hundred addresses and there are five pods: leftover records make the addresses taken.')],
      [bi('Не работает kube-proxy.', 'kube-proxy is not running.'), bi('kube-proxy не выдаёт адреса подам, он занимается сервисами.', 'kube-proxy does not give pods addresses; it deals with Services.')],
    ),
    ['deep.ipam'],
  ),
];

const INTRO = bi(
  'Машина урока — узел кластера. На нём уже лежат плагин `lab-bridge` и настройки сети узла, а containerd нет: его работу с сетью вы сделаете руками.',
  'The lesson’s machine is a cluster node. The plugin `lab-bridge` and the node’s network settings are already on it, but containerd is not: you will do its network work by hand.',
);

export const cniLesson: Lesson = {
  id: 'deep.cni-plugin',
  block: 'deep',
  title: bi('Сеть пода на узле: модель Kubernetes и плагин CNI', 'A pod’s network on a node: the Kubernetes model and the CNI plugin'),
  summary: bi(
    'Kubernetes требует, чтобы у каждого пода был свой адрес, видный из любой точки кластера без подмены, но сам сеть не проводит: при запуске каждого пода контейнерная среда вызывает плагин CNI, и он проводит кабель, выдаёт адрес и записывает его в свой журнал.',
    'Kubernetes requires every pod to have its own address, visible from anywhere in the cluster without address translation, but it does not wire the network itself: when each pod starts, the runtime calls a CNI plugin, which runs the cable, gives an address and writes it into its register.',
  ),
  introduces: ['deep.network-model', 'deep.cni-plugin', 'deep.ipam', 'deep.pod-cidr'],
  uses: ['deep.veth', 'deep.bridge', 'deep.cni', 'deep.kubelet', 'deep.containerd', 'deep.cri', 'deep.sandbox', 'deep.kcm'],
  tier: 'core',
  minutes: 45,
  sources: src([N.networking, N.networkPlugins, N.cniSpec, N.cniBridge, N.hostLocal], [N.networkingRu, N.cniSpec, N.cniBridge, N.hostLocal]),
  sections: [
    text(
      'hook',
      'В первом модуле вы провели сеть в пространства имён `red` и `blue` руками: создали пару veth, подключили её к мосту, дали адрес и маршрут. На узле кластера тех же действий требуют десятки подов, они появляются и исчезают каждую минуту, и никто не набирает за них команды. В этом уроке вы узнаете, кто выполняет эту работу, по какому договору ему её поручают и где он помнит, какие адреса уже раздал.',
      'In module 1 you ran a network into the namespaces `red` and `blue` by hand: you created a veth pair, attached it to a bridge, gave it an address and a route. On a cluster node dozens of pods need the same steps, they come and go every minute, and nobody types the commands for them. In this lesson you will see who does this work, under what agreement it is handed over, and where the worker remembers which addresses it has already given out.',
      'hook',
    ),
    text(
      'idea',
      'Начнём с того, чего Kubernetes требует от сети. У каждого пода свой адрес, и любой под достаёт до любого другого по этому адресу напрямую, на каком бы узле тот ни работал. Представьте большой дом, где у каждой квартиры свой номер телефона, и звонить можно из любой квартиры в любую, без секретаря, который пересказывает номера. Так Kubernetes видит поды, и это требование называется [[deep.network-model|сетевой моделью Kubernetes]]: адреса по дороге не подменяются. В Docker было иначе: контейнеры сидели за общим номером машины, как сотрудники за одним городским телефоном с добавочными.\n\nСам Kubernetes проводов не тянет. Когда для пода готова пустая квартира, то есть сетевое пространство имён, контейнерная среда вызывает электрика, [[deep.cni-plugin|плагин CNI]], и даёт ему наряд по договору, который называется CNI: вот квартира, назови розетку `eth0`, а правила дома прочитай в приложенном листе. Электрик тянет кабель (пару veth) к щитку этажа (мосту узла), выдаёт квартире номер из диапазона этажа, записывает его в домовую книгу и докладывает, что сделал.',
      'Let’s start with what Kubernetes demands of the network. Every pod has its own address, and any pod reaches any other pod at that address directly, whichever node it runs on. Picture a large building where every flat has its own phone number, and you can call from any flat to any other, without a secretary who relays numbers. That is how Kubernetes sees pods, and this demand is called the [[deep.network-model|Kubernetes network model]]: addresses are not rewritten on the way. Docker was different: containers sat behind the machine’s shared number, like employees behind one city line with extensions.\n\nKubernetes runs no wires itself. When a pod’s empty flat, that is, its network namespace, is ready, the container runtime calls the electrician, the [[deep.cni-plugin|CNI plugin]], and hands it a work order under the agreement called CNI: here is the flat, call the socket `eth0`, and read the house rules on the attached sheet. The electrician runs a cable (a veth pair) to the floor’s distribution board (the node’s bridge), gives the flat a number from the floor’s range, writes it into the house register and reports what it did.',
    ),
    figure(
      'fig-call',
      `
kubelet ──CRI──▶ containerd ──▶ ip netns: pod-a (пустое)
                    │
                    │ CNI_COMMAND=ADD  CNI_NETNS=/run/netns/pod-a
                    │ CNI_IFNAME=eth0  stdin: /etc/cni/net.d/10-lab.conf
                    ▼
            /opt/cni/bin/lab-bridge ──▶ veth ─ cni0, 10.244.1.2/24, маршрут
                    │
                    └──▶ stdout: {"ips": [{"address": "10.244.1.2/24"}]}`,
      `
kubelet ──CRI──▶ containerd ──▶ ip netns: pod-a (empty)
                    │
                    │ CNI_COMMAND=ADD  CNI_NETNS=/run/netns/pod-a
                    │ CNI_IFNAME=eth0  stdin: /etc/cni/net.d/10-lab.conf
                    ▼
            /opt/cni/bin/lab-bridge ──▶ veth ─ cni0, 10.244.1.2/24, route
                    │
                    └──▶ stdout: {"ips": [{"address": "10.244.1.2/24"}]}`,
    ),
    text(
      'sheet',
      'Лист с правилами дома лежит на каждом узле в каталоге `/etc/cni/net.d`. Containerd берёт оттуда первый по алфавиту файл, находит в поле `type` имя плагина и ищет программу с этим именем в каталоге `/opt/cni/bin`. Остальные поля читает уже сам плагин: какой мост использовать и из какого диапазона раздавать адреса.',
      'The sheet with the house rules lies on every node in the directory `/etc/cni/net.d`. containerd takes the first file there in alphabetical order, finds the plugin’s name in the field `type` and looks for a program with that name in `/opt/cni/bin`. The other fields are read by the plugin itself: which bridge to use and which range to hand addresses out from.',
    ),
    step('try-conf', CNI_LAB, ['conf'], { intro: INTRO }),
    text(
      'contract',
      'Теперь выполните работу containerd. Когда kubelet просит по CRI создать [[deep.sandbox|песочницу пода]], containerd сначала создаёт пустое сетевое пространство имён и только потом вызывает плагин. Наряд передаётся в переменных окружения: `CNI_COMMAND=ADD` говорит, что под создаётся, `CNI_CONTAINERID` называет его, `CNI_NETNS` даёт путь к пространству имён, `CNI_IFNAME` — имя интерфейса внутри, а `CNI_PATH` — каталог, где лежат программы плагинов. Лист с правилами плагин читает со стандартного ввода, а отчёт печатает в формате JSON. Больше ничего между контейнерной средой и плагином нет: плагин — обычная программа, и его можно запустить руками.',
      'Now do containerd’s work. When kubelet asks over CRI for a [[deep.sandbox|pod sandbox]], containerd first creates an empty network namespace and only then calls the plugin. The work order travels in environment variables: `CNI_COMMAND=ADD` says the pod is being created, `CNI_CONTAINERID` names it, `CNI_NETNS` gives the path to the namespace, `CNI_IFNAME` the name of the interface inside, and `CNI_PATH` the directory where the plugin programs lie. The plugin reads the rules sheet from standard input and prints its report as JSON. There is nothing else between the runtime and the plugin: the plugin is an ordinary program, and you can run it by hand.',
    ),
    step('try-add', CNI_LAB, ['sandbox', 'add']),
    text(
      'ipam',
      'Откуда плагин взял адрес `10.244.1.2`? Весь кластер при установке получает большой диапазон адресов подов, например `10.244.0.0/16`, и [[deep.kcm|kube-controller-manager]] нарезает из него каждому узлу свой кусок, [[deep.pod-cidr|podCIDR]]. Этому узлу достался `10.244.1.0/24`, соседнему достанется `10.244.2.0/24`. Поэтому по адресу пода сразу видно, на каком узле он работает, и это пригодится в следующем уроке.\n\nВнутри своего куска плагин должен помнить, какие номера уже заняты. Эту часть плагина называют [[deep.ipam|IPAM]], а простейший вариант ведёт домовую книгу прямо в файлах: на каждый выданный адрес — файл с этим адресом в имени.',
      'Where did the plugin get the address `10.244.1.2`? At installation the whole cluster gets a large range of pod addresses, for example `10.244.0.0/16`, and [[deep.kcm|kube-controller-manager]] cuts each node a piece of it, the [[deep.pod-cidr|podCIDR]]. This node got `10.244.1.0/24`, the next one will get `10.244.2.0/24`. So a pod’s address tells at once which node it lives on, and that will come in handy in the next lesson.\n\nWithin its piece the plugin has to remember which numbers are taken. This part of a plugin is called [[deep.ipam|IPAM]], and the simplest variant keeps the house register right in files: for every address given out, a file named after that address.',
    ),
    step('try-ipam', CNI_LAB, ['ipam', 'second']),
    quiz('quiz-who', 'deep.q.m05-cni-who', 'deep.q.m05-cni-order'),
    text(
      'del',
      'Когда под удаляют, containerd вызывает тот же плагин с командой `DEL`. Плагин убирает кабель и вычёркивает адрес из книги, а пространство имён удаляет уже сама контейнерная среда. Если узел аварийно выключился и `DEL` никто не вызвал, записи о давно исчезнувших подах остаются, и однажды плагин скажет, что свободных адресов нет, хотя подов на узле мало. Настоящие плагины при запуске сверяют книгу с подами, которые на самом деле работают, но такую ошибку полезно узнавать сразу.',
      'When a pod is deleted, containerd calls the same plugin with the command `DEL`. The plugin removes the cable and strikes the address out of the register, and the runtime deletes the namespace itself. If a node crashed and nobody called `DEL`, the records of long-gone pods remain, and one day the plugin says there are no free addresses although the node runs few pods. Real plugins check the register against the living pods when they start, but it is worth knowing this error on sight.',
    ),
    step('try-del', CNI_LAB, ['del']),
    quiz('quiz-leak', 'deep.q.m05-ipam-leak'),
    {
      ...text(
      'real',
      'Плагин урока — сорок строк на языке оболочки, и устроен он так же, как эталонный плагин `bridge` с модулем адресов `host-local`. Flannel на каждом узле вызывает тот же `bridge`, а сам занимается дорогой между узлами. Calico и Cilium обходятся без моста и вместо него прописывают маршрут к каждому поду или ставят программы eBPF, но наряд от контейнерной среды и отчёт в формате JSON у них те же.',
      'The lesson’s plugin is forty lines of shell, and it works the same way as the reference plugin `bridge` with the IPAM plugin `host-local`. On every node flannel calls that same `bridge` and itself handles the traffic between nodes. Calico and Cilium do without a bridge and instead add a route to every pod or load eBPF programs, but the work order from the runtime and the JSON report are the same for them.',
      ),
      detail: true,
    },
    { ...text(
      'd-cni-call-intro',
      'Схема ниже собирает весь вызов на одной картинке, уже в настоящем кластере с flannel: от kubelet до адреса в `status.podIP`. Это справочный материал: на занятии к нему возвращаются, когда нужно ответить на вопрос «кто из них сломался».',
      'The diagram below puts the whole call into one picture, now in a real cluster with flannel: from kubelet to the address in `status.podIP`. It is reference material: in class you come back to it when you need to answer “which of them broke”.',
      'look',
    ), detail: true },
    { id: 'd-cni-call', detail: true, kind: 'explainer', step: 'look', explainer: 'deep.d.cni-call', howto: bi('Щёлкните любой элемент схемы, и под ней откроется карточка: что это, кто это создаёт и какой командой это увидеть на настоящем узле. Схема неподвижна, её удобно разбирать вслух по стрелкам.', 'Click any element of the diagram to open a card under it: what it is, who creates it and which command shows it on a real node. The diagram does not move; it is handy for walking through aloud along the arrows.') },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Сетевая модель Kubernetes требует, чтобы у каждого пода был свой адрес, по которому до него достаёт любой другой под без подмены адресов. Выполняет её плагин CNI: при создании пода контейнерная среда создаёт пустое сетевое пространство имён и запускает плагин с командой `ADD`, а при удалении — с командой `DEL`. Плагин проводит пару veth к мосту узла, выдаёт адрес из podCIDR узла и записывает его в свой журнал IPAM.',
        'The Kubernetes network model requires every pod to have its own address at which any other pod reaches it without address translation. A CNI plugin meets it: when a pod is created, the runtime creates an empty network namespace and runs the plugin with the command `ADD`, and with `DEL` when the pod is deleted. The plugin runs a veth pair to the node’s bridge, gives an address from the node’s podCIDR and records it in its IPAM register.',
      ),
    },
  ],
};
