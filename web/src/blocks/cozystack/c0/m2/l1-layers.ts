// Module 2, lesson 1 «Снизу вверх: серверы, Talos и кластер платформы».
// The layers of an installation from the bottom: servers, Talos Linux (no
// shell, no SSH, an API), the platform cluster where the platform itself
// runs, then storage (LINSTOR with replicated volumes; the storage classes
// local and replicated are introduced in the lab lesson, where the learner
// lists them), networking (Kube-OVN and Cilium) and virtualization (KubeVirt).
// The living model «Слоёный пирог» shows which layer stops what above it.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from '../m1/shared';

export const LAYERS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m2-talos',
    bi(
      'Администратору платформы нужно поменять параметр ядра на всех трёх узлах с Talos Linux. Как он это сделает?',
      'The platform administrator needs to change a kernel parameter on all three Talos Linux nodes. How do they do it?',
    ),
    options(
      [bi('Изменит конфигурацию узлов и применит её через API Talos', 'Change the configuration and apply it through the Talos API'), bi('Talos настраивается только через свой API: администратор правит конфигурацию узлов и применяет её к каждому узлу, и ручных правок на узлах не остаётся.', 'Talos is configured only through its API: the administrator edits the node configuration and applies it to each node, and no manual changes remain on the nodes.')],
      [bi('Зайдёт на каждый узел по SSH и выполнит sysctl', 'Log in to each node over SSH and run sysctl'), bi('На узлах Talos нет ни входа по SSH, ни оболочки, в которой можно было бы выполнить sysctl.', 'Talos nodes have neither an SSH login nor a shell to run sysctl in.')],
      [bi('Поставит пакет с новой настройкой через менеджер пакетов', 'Install a package with the new setting through the package manager'), bi('В Talos нет менеджера пакетов, а корневая файловая система доступна только для чтения.', 'Talos has no package manager, and its root file system is read-only.')],
    ),
    ['cozy.talos'],
  ),
  {
    id: 'cozy.q.m2-services',
    kind: 'match',
    prompt: bi('Сопоставьте компонент платформы с его работой.', 'Match each platform component with its job.'),
    pairs: [
      { id: 'linstor', left: 'LINSTOR', right: bi('раскладывает тома по дискам узлов и хранит их копии на нескольких узлах', 'places volumes on the nodes’ disks and keeps their copies on several nodes') },
      { id: 'ovn', left: 'Kube-OVN', right: bi('раздаёт адреса подам и машинам и строит виртуальные сети', 'hands out addresses to pods and machines and builds virtual networks') },
      { id: 'cilium', left: 'Cilium', right: bi('обрабатывает пакеты в ядре и применяет сетевые политики', 'processes packets in the kernel and enforces network policies') },
      { id: 'kubevirt', left: 'KubeVirt', right: bi('запускает виртуальные машины внутри подов', 'runs virtual machines inside pods') },
    ],
    explain: bi(
      'Эти четыре компонента составляют нижние слои платформы: LINSTOR отвечает за тома, Kube-OVN и Cilium вместе отвечают за сеть (адреса и виртуальные сети у первого, обработка пакетов и политики у второго), а KubeVirt превращает поды в виртуальные машины.',
      'These four components make up the platform’s lower layers: LINSTOR handles volumes, Kube-OVN and Cilium together handle the network (addresses and virtual networks for the first, packet processing and policies for the second), and KubeVirt turns pods into virtual machines.',
    ),
    concepts: ['cozy.linstor', 'cozy.kubeovn-cilium', 'cozy.kubevirt'],
  },
  mcq(
    'cozy.q.m2-isolation',
    bi(
      'Под одного клиента пытается подключиться к базе данных соседнего клиента на тех же серверах, но пакеты до неё не доходят. Какая часть платформы их отбрасывает?',
      'A pod of one client tries to connect to a neighboring client’s database on the same servers, but the packets never reach it. Which part of the platform drops them?',
    ),
    options(
      [bi('Cilium: он применяет сетевые политики, которыми клиенты отделены друг от друга', 'Cilium: it enforces the network policies that separate clients from each other'), bi('Kube-OVN и Cilium работают вместе, и именно Cilium проверяет каждый пакет по сетевым политикам в ядре узла.', 'Kube-OVN and Cilium work together, and it is Cilium that checks every packet against the network policies in the node’s kernel.')],
      [bi('Kube-OVN: он не выдал поду адрес в сети соседа', 'Kube-OVN: it gave the pod no address in the neighbor’s network'), bi('Kube-OVN раздаёт адреса и строит виртуальные сети, но запрещает обращения не он: пакеты по сетевым политикам фильтрует Cilium.', 'Kube-OVN hands out addresses and builds virtual networks, but it is not what forbids the connection: Cilium filters packets by network policies.')],
      [bi('LINSTOR: он не отдаёт поду чужой том и не пускает его к дискам соседа', 'LINSTOR: it does not hand a pod someone else’s volume or let it reach the neighbor’s disks'), bi('LINSTOR отвечает за тома, а здесь пакеты не доходят до базы по сети, и до дисков дело не доходит.', 'LINSTOR is responsible for volumes, while here the packets do not reach the database over the network, so disks never come into it.')],
    ),
    ['cozy.kubeovn-cilium'],
  ),
  mcq(
    'cozy.q.m2-cozy-down',
    bi(
      'В облаке остановились cozystack-api и консоль, а Kubernetes, хранилище и сеть работают. Что из этого клиенты заметят?',
      'In the cloud, cozystack-api and the console stopped, while Kubernetes, storage and networking work. Which of these will clients notice?',
    ),
    options(
      [bi('Новые заказы и изменения не проходят, а базы отвечают', 'New orders and changes fail, while databases respond'), bi('Заказы идут через группу `apps.cozystack.io`, которую обслуживает cozystack-api. Базы и машины работают на нижних слоях и от него не зависят.', 'Orders go through the `apps.cozystack.io` group served by cozystack-api. Databases and machines run on the lower layers and do not depend on it.')],
      [bi('Все базы данных и машины клиентов остановятся вместе с ними', 'All clients’ databases and machines stop along with them'), bi('Базы и машины работают в подах на узлах, и cozystack-api им для этого не нужен.', 'Databases and machines run in pods on the nodes and do not need cozystack-api for that.')],
      [bi('Ничего: консоль нужна только администратору', 'Nothing: only the administrator needs the console'), bi('Клиенты заказывают услуги сами, в консоли или через ту же группу API, поэтому остановку они заметят при первом заказе.', 'Clients order services themselves, in the console or through the same API group, so they notice the outage at their first order.')],
    ),
    ['cozy.management-cluster'],
  ),
];

export const layers: Lesson = {
  id: `${C0}.layers`,
  block: C0,
  title: bi('Снизу вверх: серверы, Talos и кластер платформы', 'From the bottom up: servers, Talos and the platform cluster'),
  summary: bi(
    'Установка Cozystack складывается из слоёв: серверы, Talos Linux, кластер платформы, хранилище LINSTOR, сеть Kube-OVN и Cilium, виртуализация KubeVirt, сама платформа и приложения клиентов. Модель «Слоёный пирог» показывает, что перестаёт работать выше, когда останавливается один из слоёв.',
    'A Cozystack installation is made of layers: servers, Talos Linux, the platform cluster, LINSTOR storage, Kube-OVN and Cilium networking, KubeVirt virtualization, the platform itself and the clients’ applications. The “Layer cake” model shows what stops working above when one of the layers stops.',
  ),
  introduces: ['cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.kubeovn-cilium'],
  uses: ['cozy.kubevirt', 'cozy.cozystack', 'cozy.console', 'cozy.apps-api', 'cozy.managed-service', 'k8s.node', 'k8s.control-plane', 'k8s.storageclass', 'k8s.pvc', 'k8s.cni', 'k8s.networkpolicy', 'k8s.pod'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.stack, S.requirements, S.talos, S.talosSite, S.install, S.storage, S.linstor, S.networking, S.kubeovn, S.cilium, S.virtualization, S.kubevirt]),
  sections: [
    text(
      'hook',
      'Половина третьего ночи. Дежурному платформенной команды «Веллума» пишет команда интернет-магазина: база заказов не отвечает. Дежурный пытается открыть консоль Cozystack, но и она не загружается. Что сломалось: сервер, сеть, хранилище, Kubernetes или сама платформа? Если представлять Cozystack одним целым, придётся проверять всё подряд. Если знать, из каких слоёв он сложен и что от чего зависит, уже по двум признакам, «база не отвечает» и «консоль не открывается», можно сузить поиск до одного-двух слоёв.\n\nВ этом уроке вы разберёте установку Cozystack снизу вверх, а в конце остановите каждый слой на модели и посмотрите, что перестаёт работать выше.',
      'It is half past two at night. The online shop team writes to the on-call engineer of Vellum’s platform team: the orders database does not respond. The engineer tries to open the Cozystack console, but it does not load either. What broke: a server, the network, storage, Kubernetes or the platform itself? If you think of Cozystack as one whole, you have to check everything in turn. If you know which layers it is built from and what depends on what, the two symptoms, “the database does not respond” and “the console does not open”, already narrow the search to one or two layers.\n\nIn this lesson you take a Cozystack installation apart from the bottom up, and at the end you stop each layer in a model and see what stops working above it.',
      'hook',
    ),
    text(
      'talos',
      'В самом низу лежат серверы. Минимальная установка по документации Cozystack — три сервера по восемь ядер и 24 ГиБ памяти, у каждого отдельный диск под данные, и такая установка годится для проверки и демонстраций. Для небольшой промышленной установки документация советует от 16 до 32 ядер и 64 ГиБ памяти на каждом из трёх серверов. Все серверы должны стоять в одном сегменте сети. Всё, что облако даст клиентам, складывается из их ресурсов.\n\nНа серверы загружается [[cozy.talos|Talos Linux]]. Это операционная система, собранная только для узлов Kubernetes, и в ней нет того, к чему привык администратор Linux: оболочки, входа по SSH, менеджера пакетов. Корневая файловая система доступна только для чтения. Узел описывается файлом конфигурации, и администратор меняет его через API Talos командой `talosctl` или инструментом Talm, а обновление системы — это загрузка нового образа целиком. Поэтому три узла остаются одинаковыми через год работы так же, как в день установки, и ни один инженер не может незаметно поправить что-то на одном из них. Cozystack можно поставить и на готовый кластер без Talos, но основной путь в документации идёт через Talos.',
      'At the very bottom are the servers. The minimal installation in the Cozystack documentation is three servers with eight cores, 24 GiB of memory and a separate data disk each, and it suits testing and demonstrations. For a small production installation the documentation recommends 16 to 32 cores and 64 GiB of memory on each of three servers. All servers must be in one network segment. Everything the cloud gives its clients is made of their resources.\n\nThe servers boot [[cozy.talos|Talos Linux]]. It is an operating system built only for Kubernetes nodes, and it lacks what a Linux administrator is used to: a shell, an SSH login, a package manager. The root file system is read-only. A node is described by a configuration file, which the administrator changes through the Talos API with `talosctl` or the Talm tool, and upgrading the system means booting a whole new image. So the three nodes stay as identical after a year of work as on the day of installation, and no engineer can patch one of them by hand without the others knowing. Cozystack can also be installed on an existing cluster without Talos, but the main path in the documentation goes through Talos.',
    ),
    quiz('talos-check', 'cozy.q.m2-talos'),
    text(
      'mgmt',
      'Talos запускает на узлах Kubernetes, и получается [[cozy.management-cluster|кластер платформы]]: кластер, в котором работает сама платформа. Его [[k8s.control-plane|control plane]] ([урок об устройстве кластера](/ru/lesson/k8s-1.architecture)) работает на тех же трёх узлах, что и всё остальное. В эталонной установке курса команда `kubectl get nodes -o wide` показывает узел с ролью `control-plane`, версией Kubernetes v1.37.1 и системой `Talos (v1.14.2)` в столбце `OS-IMAGE`. Платформа в лабораторных собрана из той же версии Cozystack 1.8.0, но номера исправлений Kubernetes и Talos в ней могут быть другими, например v1.37.2 и v1.14.4; на устройство платформы это не влияет.\n\nВ кластере платформы работают не только части платформы, но и то, что заказывают клиенты: поды их баз данных, их виртуальные машины, рабочие узлы их кластеров Kubernetes. Клиенты при этом не получают доступа к самому кластеру платформы. Они видят его через API приложений и консоль, и только в пределах своего пространства.\n\nЕсли вы знаете VMware, сравните кластер платформы с кластером хостов ESXi под управлением vCenter. Узлы играют роль хостов, а API Kubernetes вместе с консолью Cozystack — роль vCenter: через них администратор и команды делают всё остальное.',
      'Talos starts Kubernetes on the nodes, and the result is the [[cozy.management-cluster|platform cluster]]: the cluster in which the platform itself runs. Its [[k8s.control-plane|control plane]] ([the lesson on how a cluster is built](/en/lesson/k8s-1.architecture)) runs on the same three nodes as everything else. On the course’s reference installation, `kubectl get nodes -o wide` shows a node with the `control-plane` role, Kubernetes v1.37.1 and the system `Talos (v1.14.2)` in the `OS-IMAGE` column. The platform in the labs is built from the same Cozystack 1.8.0, but its Kubernetes and Talos patch numbers may differ, for example v1.37.2 and v1.14.4; this does not change how the platform works.\n\nThe platform cluster runs not only the parts of the platform but also what clients order: the pods of their databases, their virtual machines, the worker nodes of their Kubernetes clusters. Clients get no access to the platform cluster itself, though. They see it through the application API and the console, and only within their own space.\n\nIf you know VMware, compare the platform cluster with a cluster of ESXi hosts run by vCenter. The nodes play the hosts, and the Kubernetes API together with the Cozystack console plays vCenter: the administrator and the teams do everything else through them.',
    ),
    text(
      'services',
      'В кластере Kubernetes без дополнений негде хранить диски машин, нечем разделять сети клиентов и не на чем запускать виртуальные машины. Службы, которые это делают, Cozystack ставит поверх него.\n\nХранилище строится на [[cozy.linstor|LINSTOR]]. Он раскладывает тома по дискам узлов и вместе с модулем ядра Linux DRBD повторяет каждую запись тома на дисках соседних узлов, так что у тома есть копии на нескольких узлах. Поды и машины получают тома обычным путём, через PersistentVolumeClaim и [[k8s.storageclass|StorageClass]] ([урок о хранилище](/ru/lesson/k8s-1.storage)). Какие тома получает приложение, на одном узле или с копиями на нескольких, решает класс хранения; классы, которые создаёт администратор Cozystack, вы найдёте и разберёте в лабораторной этого модуля.\n\nСеть по умолчанию строят [[cozy.kubeovn-cilium|Kube-OVN и Cilium]], работающие вместе. Kube-OVN раздаёт адреса подам и машинам и строит виртуальные сети, а Cilium обрабатывает пакеты в ядре, заменяет kube-proxy и применяет сетевые политики, которыми клиенты отделены друг от друга. Виртуальные машины запускает [[cozy.kubevirt|KubeVirt]], о котором шла речь в модуле 1: каждая машина работает внутри пода. Рядом с этими службами Cozystack ставит операторы баз данных, очередей и кэшей, которые обслуживают заказанные приложения.',
      'A Kubernetes cluster without add-ons has nowhere to keep machine disks, nothing to separate clients’ networks with and nothing to run virtual machines on. Cozystack installs the services that do this on top of Kubernetes.\n\nStorage is built on [[cozy.linstor|LINSTOR]]. It places volumes on the nodes’ disks and, together with DRBD, a Linux kernel module, repeats every write of a volume on the disks of neighboring nodes, so the volume has copies on several nodes. Pods and machines get volumes the usual way, through a PersistentVolumeClaim and a [[k8s.storageclass|StorageClass]] ([the lesson on storage](/en/lesson/k8s-1.storage)). Whether an application gets a volume on one node or one with copies on several depends on the storage class; you find and examine the classes a Cozystack administrator creates in this module’s lab.\n\nThe default network is built by [[cozy.kubeovn-cilium|Kube-OVN and Cilium]] working together. Kube-OVN hands out addresses to pods and machines and builds virtual networks, while Cilium processes packets in the kernel, replaces kube-proxy and enforces the network policies that separate clients from each other. Virtual machines are run by [[cozy.kubevirt|KubeVirt]], mentioned in module 1: each machine runs inside a pod. Next to these services Cozystack installs the operators of databases, queues and caches that look after ordered applications.',
    ),
    quiz('services-check', 'cozy.q.m2-services', 'cozy.q.m2-isolation'),
    text(
      'look-intro',
      'Над службами лежит сама платформа Cozystack. Её собственный оператор вместе с Flux, набором контроллеров для установки Helm-чартов, ставит и обновляет все слои ниже, cozystack-api принимает заказы клиентов, а консоль показывает им каталог; как платформа ставит саму себя, подробно разбирает следующий урок. Выше всего лежат приложения клиентов. Чтобы увидеть, как эти слои зависят друг от друга, соберите их в модели ниже и останавливайте по одному. Модель показывает стопку слоёв от серверов внизу до приложений клиентов наверху, а над стопкой две проверки: клиент читает данные из своей базы, и команда заказывает новую базу. Первая проверка идёт по пути данных сверху вниз до диска, вторая по пути управления через консоль, API и операторы. Самое интересное в модели — разница между слоем, который остановился, и слоем, который продолжает работать, но изменить его уже нельзя.',
      'Above the services lies the Cozystack platform itself. Its own operator, together with Flux, a set of controllers that install Helm charts, installs and upgrades every layer below, cozystack-api takes clients’ orders, and the console shows them the catalog; the next lesson covers in detail how the platform installs itself. At the very top lie the clients’ applications. To see how these layers depend on each other, build them in the model below and stop them one at a time. The model shows a stack of layers from the servers at the bottom to the clients’ applications at the top, and above the stack two probes: a client reads data from its database, and a team orders a new database. The first probe follows the data path from the top down to a disk, the second follows the control path through the console, the API and the operators. The most interesting thing in the model is the difference between a layer that stopped and a layer that keeps running but can no longer be changed.',
      'look',
    ),
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'cozy.x.cake',
      howto: bi(
        'Нажмите «Проиграть» или проходите шаги кнопкой «Шаг вперёд»: каждый шаг кладёт на пирог следующий слой, а на последнем появляются две проверки. Щёлкните по любому слою или по детали внутри него, и откроется карточка: что это, кто это обслуживает и какой командой на это посмотреть. Когда пирог собран, откроется группа «Остановить слой»: выберите в ней один слой, а чтобы вернуть всё как было, выберите «Все слои работают». Перед некоторыми остановками модель спросит, что, по-вашему, случится. После выбора схема переходит на шаг, где слой останавливается: проходите дальше кнопкой «Шаг вперёд» и смотрите, что стало со слоями над ним. Строка «Что изменилось» коротко называет итог, а на последнем шаге под схемой появится сообщение, которое в этот момент увидит администратор.',
        'Press “Play” or walk through the steps with “Step forward”: each step lays the next layer on the cake, and the last one shows two probes. Click any layer or a part inside it to open a card: what it is, who runs it and which command shows it. Once the cake is built, the “Stop a layer” group opens: choose one layer in it, and to put everything back, choose “All layers work”. Before some of the stops the model asks what you think will happen. After you choose, the diagram moves to the step where the layer stops: go on with “Step forward” and see what became of the layers above it. The “What changed” line names the result briefly, and on the last step the message the administrator would see at that moment appears under the diagram.',
      ),
      caption: bi(
        'Вернитесь к ночному сообщению из начала урока. База не отвечает и консоль не открывается одновременно, а на модели так ведут себя только два случая: питание серверов и сеть подов. Первый дежурный проверит командой `kubectl get nodes`, и если узлы отвечают, искать нужно в сети.',
        'Go back to the night message from the start of the lesson. The database does not respond and the console does not open at the same time, and in the model only two cases behave like that: the servers’ power and the pod network. The on-call engineer checks the first with `kubectl get nodes`, and if the nodes respond, the cause is in the network.',
      ),
    },
    text(
      'after',
      'Модель показала главное различие между слоями. Нижние слои — серверы, Talos, хранилище и сеть — лежат на пути данных: когда останавливаются сами серверы, тома или сеть подов, приложения клиентов перестают отвечать. У хранилища, правда, есть и своя управляющая часть, контроллер LINSTOR, и его остановка не прерывает работу уже подключённых томов, а только не даёт создавать новые; модель останавливает сами тома. Kubernetes и сам Cozystack лежат на пути управления: когда они останавливаются, работающие базы и машины продолжают обслуживать клиентов, но заказать, изменить или восстановить после сбоя ничего нельзя. Поэтому остановка управляющих слоёв часто остаётся незамеченной клиентами до первого заказа, а остановка томов или сети заметна сразу. На настоящей установке те же два признака, что в ночном сообщении, даёт ещё и отказ общего ingress или внешнего адреса, через который приходят запросы; о нём рассказывает модуль 6. В лабораторной этого модуля вы посмотрите на слои командами: найдёте классы хранения и объекты, из которых платформа собирает себя.',
      'The model showed the main difference between the layers. The lower layers (the servers, Talos, storage and networking) lie on the data path: when the servers themselves, the volumes or the pod network stop, the clients’ applications stop responding. Storage does have a control part of its own, the LINSTOR controller, and stopping it does not interrupt volumes already attached but only prevents creating new ones; the model stops the volumes themselves. Kubernetes and Cozystack itself lie on the control path: when they stop, running databases and machines keep serving clients, but nothing can be ordered, changed or recovered after a failure. That is why clients often do not notice that a control layer stopped until their next order, while an outage of the volumes or the network is visible at once. On a real installation the two symptoms of the night message also come from a failure of the shared ingress or the external address requests arrive at; module 6 covers it. In this module’s lab you look at the layers with commands: you find the storage classes and the objects the platform assembles itself from.',
      'explain',
    ),
    quiz('cake-check', 'cozy.q.m2-cozy-down'),
    ...more(
      text(
        'variants-18',
        'Слои, которые разобрал урок, — путь по умолчанию, и в версии 1.8 у двух из них появились экспериментальные замены. На варианте `isp-full` вместо пары Kube-OVN и Cilium можно выбрать сеть `cozyplane`, одну программу на eBPF, которая заменяет обе и kube-proxy вместе с ними. Документация предупреждает, что `cozyplane` не предназначен для промышленных кластеров и что сетевые политики на нём пока не применяются, поэтому сетевая изоляция тенантов на такой установке не действует. Вместо LINSTOR можно попробовать экспериментальное хранилище Blockstor, а LINSTOR остаётся хранилищем по умолчанию. Остальные слои от этого не меняются, и модель пирога для таких установок выглядит так же.',
        'The layers this lesson covered are the default path, and version 1.8 added experimental replacements for two of them. On the `isp-full` variant you can choose the `cozyplane` network instead of the Kube-OVN and Cilium pair: one eBPF program that replaces both of them and kube-proxy too. The documentation warns that `cozyplane` is not meant for production clusters and that network policies are not enforced on it yet, so tenant network isolation does not work on such an installation. Instead of LINSTOR you can try the experimental Blockstor storage, while LINSTOR stays the default. The other layers do not change, and the cake model looks the same for such installations.',
      ),
    ),
    text(
      'summary',
      'Установка Cozystack складывается снизу вверх из серверов, Talos Linux, кластера платформы, служб хранилища, сети и виртуализации, самой платформы и приложений клиентов. Talos управляется только через API, а хранилище LINSTOR хранит копии томов на дисках нескольких узлов. Остановка слоёв на пути данных останавливает приложения, а остановка Kubernetes или Cozystack замораживает их: они работают, но меняться не могут.',
      'A Cozystack installation is built from the bottom up out of servers, Talos Linux, the platform cluster, the storage, networking and virtualization services, the platform itself and the clients’ applications. Talos is managed only through its API, and LINSTOR storage keeps copies of volumes on the disks of several nodes. Stopping a layer on the data path stops the applications, while stopping Kubernetes or Cozystack freezes them: they run but cannot change.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
