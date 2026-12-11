// Module 2, lesson 1 «Снизу вверх: серверы, Talos и управляющий Kubernetes».
// The layers of an installation from the bottom: servers, Talos Linux (no
// shell, no SSH, an API), the management cluster where the platform itself
// runs, then storage (LINSTOR with replicated volumes, the classes local and
// replicated), networking (Kube-OVN and Cilium) and virtualization (KubeVirt).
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
      [bi('Изменит конфигурацию узлов и применит её через API Talos', 'Change the configuration and apply it through the Talos API'), bi('Talos настраивается только через свой API: администратор правит конфигурацию машины, и все узлы получают одно и то же.', 'Talos is configured only through its API: the administrator edits the machine configuration, and all nodes get the same thing.')],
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
      { id: 'linstor', left: 'LINSTOR', right: bi('раскладывает тома по дискам узлов и держит их копии на нескольких узлах', 'places volumes on the nodes’ disks and keeps their copies on several nodes') },
      { id: 'ovn', left: 'Kube-OVN', right: bi('раздаёт адреса подам и машинам и строит виртуальные сети', 'hands out addresses to pods and machines and builds virtual networks') },
      { id: 'cilium', left: 'Cilium', right: bi('обрабатывает пакеты в ядре и применяет сетевые политики', 'processes packets in the kernel and enforces network policies') },
      { id: 'kubevirt', left: 'KubeVirt', right: bi('запускает виртуальные машины внутри подов', 'runs virtual machines inside pods') },
    ],
    concepts: ['cozy.linstor', 'cozy.kubeovn-cilium', 'cozy.kubevirt'],
  },
  mcq(
    'cozy.q.m2-replicated',
    bi(
      'Виртуальная машина клиента должна продолжить работу на другом узле, если её узел выключат. Какой класс хранения подходит для её диска?',
      'A client’s virtual machine must carry on on another node if its node is shut down. Which storage class suits its disk?',
    ),
    options(
      [bi('`replicated`: копии тома лежат на нескольких узлах', '`replicated`: copies of the volume sit on several nodes'), bi('Копия на другом узле позволяет запустить машину там с теми же данными.', 'A copy on another node lets the machine start there with the same data.')],
      [bi('`local`: том лежит на диске того узла, где работает машина', '`local`: the volume sits on the disk of the node where the machine runs'), bi('Том класса `local` остаётся на одном узле, и, когда узел выключен, данные машины недоступны.', 'A `local` volume stays on one node, and when that node is off, the machine’s data is unavailable.')],
      [bi('Любой: Kubernetes сам скопирует диск на другой узел при выключении', 'Either: Kubernetes copies the disk to another node itself on shutdown'), bi('Kubernetes не копирует данные томов. Копии держит хранилище, и только для томов класса `replicated`.', 'Kubernetes does not copy volume data. Storage keeps the copies, and only for `replicated` volumes.')],
    ),
    ['cozy.storage-class-local-replicated'],
  ),
  mcq(
    'cozy.q.m2-cozy-down',
    bi(
      'В облаке остановились cozystack-api и консоль, а Kubernetes, хранилище и сеть работают. Что из этого клиенты заметят?',
      'In the cloud, cozystack-api and the console stopped, while Kubernetes, storage and networking work. Which of these will clients notice?',
    ),
    options(
      [bi('Новые заказы и изменения не проходят, а базы отвечают', 'New orders and changes fail, while databases answer'), bi('Заказы идут через группу `apps.cozystack.io`, которую обслуживает cozystack-api. Базы и машины работают на нижних слоях и от него не зависят.', 'Orders go through the `apps.cozystack.io` group served by cozystack-api. Databases and machines run on the lower layers and do not depend on it.')],
      [bi('Все базы данных и машины клиентов остановятся вместе с ним', 'All clients’ databases and machines stop along with it'), bi('Базы и машины работают в подах на узлах, и cozystack-api им для этого не нужен.', 'Databases and machines run in pods on the nodes and do not need cozystack-api for that.')],
      [bi('Ничего: консоль нужна только администратору', 'Nothing: only the administrator needs the console'), bi('Клиенты заказывают услуги сами, в консоли или через ту же группу API, поэтому остановку они заметят при первом заказе.', 'Clients order services themselves, in the console or through the same API group, so they notice the outage at their first order.')],
    ),
    ['cozy.management-cluster'],
  ),
];

export const layers: Lesson = {
  id: `${C0}.layers`,
  block: C0,
  title: bi('Снизу вверх: серверы, Talos и управляющий Kubernetes', 'From the bottom up: servers, Talos and the management Kubernetes'),
  summary: bi(
    'Установка Cozystack складывается из слоёв: серверы, Talos Linux, управляющий кластер Kubernetes, хранилище LINSTOR, сеть Kube-OVN и Cilium, виртуализация KubeVirt, сама платформа и приложения клиентов. Модель «Слоёный пирог» показывает, что перестаёт работать выше, когда останавливается один из слоёв.',
    'A Cozystack installation is made of layers: servers, Talos Linux, the management Kubernetes cluster, LINSTOR storage, Kube-OVN and Cilium networking, KubeVirt virtualization, the platform itself and the clients’ applications. The “Layer cake” model shows what stops working above when one of the layers stops.',
  ),
  introduces: ['cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.storage-class-local-replicated', 'cozy.kubeovn-cilium', 'cozy.kubevirt'],
  uses: ['cozy.cozystack', 'cozy.console', 'cozy.apps-api', 'cozy.managed-service', 'k8s.node', 'k8s.control-plane', 'k8s.storageclass', 'k8s.pvc', 'k8s.cni', 'k8s.networkpolicy', 'k8s.pod'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.stack, S.requirements, S.talos, S.talosSite, S.install, S.storage, S.linstor, S.networking, S.kubeovn, S.cilium, S.virtualization, S.kubevirt]),
  sections: [
    text(
      'hook',
      'Половина третьего ночи. Дежурному команды платформы «Веллума» пишет команда интернет-магазина: база заказов не отвечает. Дежурный пытается открыть консоль Cozystack, но и она не загружается. Что сломалось: сервер, сеть, хранилище, Kubernetes или сама платформа? Если представлять Cozystack одним целым, придётся проверять всё подряд. Если знать, из каких слоёв он сложен и что от чего зависит, уже по двум признакам, «база не отвечает» и «консоль не открывается», можно сузить поиск до одного-двух слоёв.\n\nВ этом уроке вы разберёте установку Cozystack снизу вверх, а в конце остановите каждый слой на модели и посмотрите, что перестаёт работать выше.',
      'It is half past two at night. The online shop team writes to the on-call engineer of Vellum’s platform team: the orders database does not answer. The engineer tries to open the Cozystack console, but it does not load either. What broke: a server, the network, storage, Kubernetes or the platform itself? If you think of Cozystack as one whole, you have to check everything in turn. If you know which layers it is built from and what depends on what, the two symptoms, “the database does not answer” and “the console does not open”, already narrow the search to one or two layers.\n\nIn this lesson you take a Cozystack installation apart from the bottom up, and at the end you stop each layer in a model and see what stops working above it.',
      'hook',
    ),
    text(
      'talos',
      'В самом низу лежат серверы. Для промышленной установки документация Cozystack называет не меньше трёх серверов, у каждого из которых восемь ядер, 24 ГБ памяти и отдельный диск под данные; все серверы должны стоять в одном сегменте сети. Всё, что облако даст клиентам, складывается из их ресурсов.\n\nНа серверы загружается [[cozy.talos|Talos Linux]]. Это операционная система, собранная только для узлов Kubernetes, и в ней нет того, к чему привык администратор Linux: оболочки, входа по SSH, менеджера пакетов. Корневая файловая система доступна только для чтения. Узел описывается файлом конфигурации, и администратор меняет его через API Talos командой `talosctl` или инструментом Talm, а обновление системы — это загрузка нового образа целиком. Поэтому три узла остаются одинаковыми через год работы так же, как в день установки, и ни один инженер не может незаметно поправить что-то на одном из них. Cozystack можно поставить и на готовый кластер без Talos, но основной путь в документации идёт через Talos.',
      'At the very bottom are the servers. For a production installation the Cozystack documentation names at least three servers with eight cores, 24 GB of memory and a separate data disk each, in one network segment. Everything the cloud gives its clients is made of their resources.\n\nThe servers boot [[cozy.talos|Talos Linux]]. It is an operating system built only for Kubernetes nodes, and it lacks what a Linux administrator is used to: a shell, an SSH login, a package manager. The root file system is read-only. A node is described by a configuration file, which the administrator changes through the Talos API with `talosctl` or the Talm tool, and upgrading the system means booting a whole new image. So the three nodes stay as identical after a year of work as on the day of installation, and no engineer can patch one of them by hand without the others knowing. Cozystack can also be installed on an existing cluster without Talos, but the main path in the documentation goes through Talos.',
    ),
    quiz('talos-check', 'cozy.q.m2-talos'),
    text(
      'mgmt',
      'Talos запускает на узлах Kubernetes, и получается [[cozy.management-cluster|управляющий кластер]]: кластер, в котором работает сама платформа. Его [[k8s.control-plane|control plane]] ([урок об устройстве кластера](#/lesson/k8s-1.architecture)) работает на тех же трёх узлах, что и всё остальное. В эталонной установке курса команда `kubectl get nodes -o wide` показывает узел с ролью `control-plane`, версией Kubernetes v1.37.1 и системой `Talos (v1.14.2)` в столбце `OS-IMAGE`. Платформа в лабораторных собрана из той же версии Cozystack 1.8.0, но номера исправлений Kubernetes и Talos в ней могут быть другими, например v1.37.2 и v1.14.4; на устройство платформы это не влияет.\n\nВ управляющем кластере работают не только части платформы, но и то, что заказывают клиенты: поды их баз данных, их виртуальные машины, рабочие узлы их кластеров Kubernetes. Клиенты при этом не получают доступа к самому управляющему кластеру. Они видят его через API приложений и консоль, и только в пределах своего пространства.\n\nЕсли вы знаете VMware, сравните управляющий кластер с кластером хостов ESXi под управлением vCenter. Узлы играют роль хостов, а API Kubernetes вместе с консолью Cozystack — роль vCenter: через них администратор и команды делают всё остальное.',
      'Talos starts Kubernetes on the nodes, and the result is the [[cozy.management-cluster|management cluster]]: the cluster in which the platform itself runs. Its [[k8s.control-plane|control plane]] ([the lesson on how a cluster is built](#/lesson/k8s-1.architecture)) runs on the same three nodes as everything else. On the course’s reference installation, `kubectl get nodes -o wide` shows a node with the `control-plane` role, Kubernetes v1.37.1 and the system `Talos (v1.14.2)` in the `OS-IMAGE` column. The platform in the labs is built from the same Cozystack 1.8.0, but its Kubernetes and Talos patch numbers may differ, for example v1.37.2 and v1.14.4; this does not change how the platform works.\n\nThe management cluster runs not only the parts of the platform but also what clients order: the pods of their databases, their virtual machines, the worker nodes of their Kubernetes clusters. Clients get no access to the management cluster itself, though. They see it through the application API and the console, and only within their own space.\n\nIf you know VMware, compare the management cluster with a cluster of ESXi hosts run by vCenter. The nodes play the hosts, and the Kubernetes API together with the Cozystack console plays vCenter: the administrator and the teams do everything else through them.',
    ),
    text(
      'services',
      'Голый кластер Kubernetes ещё не умеет хранить диски машин, разделять сети клиентов и запускать виртуальные машины. Службы, которые это умеют, Cozystack ставит поверх него.\n\nХранилище строится на [[cozy.linstor|LINSTOR]]. Он раскладывает тома по дискам узлов и вместе с модулем ядра Linux DRBD повторяет каждую запись тома на дисках соседних узлов, так что у тома есть копии на нескольких узлах. Поды и машины получают тома обычным путём, через PersistentVolumeClaim и [[k8s.storageclass|StorageClass]] ([урок о хранилище](#/lesson/k8s-1.storage)). При установке администратор создаёт по документации [[cozy.storage-class-local-replicated|два класса хранения]], `local` и `replicated`. Том класса `local` лежит на диске одного узла рядом с подом: он быстрый, но, когда узел выключен, данные недоступны. Том класса `replicated` держит копии на нескольких узлах, поэтому машина может продолжить работу на другом узле. Базы данных обычно получают тома `local`, потому что копии данных держит сама база, а машинам нужен `replicated`, и диск виртуальной машины получает этот класс по умолчанию; подробнее об этом рассказывает модуль 6.\n\nСеть по умолчанию строят [[cozy.kubeovn-cilium|Kube-OVN и Cilium]], работающие вместе. Kube-OVN раздаёт адреса подам и машинам и строит виртуальные сети, а Cilium обрабатывает пакеты в ядре, заменяет kube-proxy и применяет сетевые политики, которыми клиенты отделены друг от друга. Виртуальные машины запускает [[cozy.kubevirt|KubeVirt]], о котором шла речь в модуле 1: каждая машина работает внутри пода. Рядом с этими службами Cozystack ставит операторы баз данных, очередей и кэшей, которые обслуживают заказанные приложения.',
      'A bare Kubernetes cluster cannot yet keep machine disks, separate clients’ networks or run virtual machines. Cozystack installs these services on top of it.\n\nStorage is built on [[cozy.linstor|LINSTOR]]. It places volumes on the nodes’ disks and, together with DRBD, a Linux kernel module, repeats every write of a volume on the disks of neighboring nodes, so the volume has copies on several nodes. Pods and machines get volumes the usual way, through a PersistentVolumeClaim and a [[k8s.storageclass|StorageClass]] ([the lesson on storage](#/lesson/k8s-1.storage)). During installation the administrator follows the documentation and creates [[cozy.storage-class-local-replicated|two storage classes]], `local` and `replicated`. A `local` volume sits on one node’s disk next to the pod: it is fast, but when the node is off, the data is unavailable. A `replicated` volume keeps copies on several nodes, so a machine can carry on on another node. Databases usually get `local` volumes, because the database keeps copies of its data itself, while machines need `replicated`, and a virtual machine’s disk gets this class by default; module 6 explains this in more detail.\n\nThe default network is built by [[cozy.kubeovn-cilium|Kube-OVN and Cilium]] working together. Kube-OVN hands out addresses to pods and machines and builds virtual networks, while Cilium processes packets in the kernel, replaces kube-proxy and enforces the network policies that separate clients from each other. Virtual machines are run by [[cozy.kubevirt|KubeVirt]], mentioned in module 1: each machine runs inside a pod. Next to these services Cozystack installs the operators of databases, queues and caches that look after ordered applications.',
    ),
    quiz('services-check', 'cozy.q.m2-services', 'cozy.q.m2-replicated'),
    text(
      'look-intro',
      'Над службами лежит сама платформа Cozystack, о которой рассказывает следующий урок: её оператор, cozystack-api и консоль. Выше всего лежат приложения клиентов. Чтобы увидеть, как эти слои зависят друг от друга, соберите их в модели ниже и останавливайте по одному. Модель показывает стопку слоёв от серверов внизу до приложений клиентов наверху, а над стопкой две проверки: клиент читает данные из своей базы, и команда заказывает новую базу. Первая проверка идёт по пути данных сверху вниз до диска, вторая по пути управления через консоль, API и операторы. Самое интересное в модели — разница между слоем, который остановился, и слоем, который продолжает работать, но изменить его уже нельзя.',
      'Above the services lies the Cozystack platform itself, the subject of the next lesson: its operator, cozystack-api and the console. At the very top lie the clients’ applications. To see how these layers depend on each other, build them in the model below and stop them one at a time. The model shows a stack of layers from the servers at the bottom to the clients’ applications at the top, and above the stack two probes: a client reads data from its database, and a team orders a new database. The first probe follows the data path from the top down to a disk, the second follows the control path through the console, the API and the operators. The most interesting thing in the model is the difference between a layer that stopped and a layer that keeps running but can no longer be changed.',
      'look',
    ),
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'cozy.x.cake',
      howto: bi(
        'Нажмите «Проиграть» или проходите шаги кнопкой «Шаг вперёд»: каждый шаг кладёт на пирог следующий слой, а на последнем появляются две проверки. Щёлкните по любому слою или по детали внутри него, и откроется карточка: что это, кто это обслуживает и какой командой на это посмотреть. Когда пирог собран, откроется группа «Остановить слой»: выберите в ней один слой, а чтобы вернуть всё как было, выберите «Все слои работают». Перед некоторыми остановками модель спросит, что, по-вашему, случится. После каждой остановки схема покажет, какой слой остановился и что стало со слоями над ним, а под схемой появится сообщение, которое в этот момент увидит администратор.',
        'Press “Play” or walk through the steps with “Step forward”: each step lays the next layer on the cake, and the last one shows two probes. Click any layer or a part inside it to open a card: what it is, who runs it and which command shows it. Once the cake is built, the “Stop a layer” group opens: choose one layer in it, and to put everything back, choose “All layers work”. Before some of the stops the model asks what you think will happen. After each stop the diagram shows which layer stopped and what became of the layers above, and under it appears the message the administrator would see at that moment.',
      ),
      caption: bi(
        'Вернитесь к ночному сообщению из начала урока. База не отвечает и консоль не открывается одновременно, а на модели так ведут себя только два случая: питание серверов и сеть подов. Первый дежурный проверит командой `kubectl get nodes`, и если узлы отвечают, искать нужно в сети.',
        'Go back to the night message from the start of the lesson. The database does not answer and the console does not open at the same time, and in the model only two cases behave like that: the servers’ power and the pod network. The on-call engineer checks the first with `kubectl get nodes`, and if the nodes answer, the cause is in the network.',
      ),
    },
    text(
      'after',
      'Модель показала главное различие между слоями. Нижние слои — серверы, Talos, хранилище и сеть — лежат на пути данных: если останавливается любой из них, приложения клиентов перестают отвечать. Kubernetes и сам Cozystack лежат на пути управления: когда они останавливаются, работающие базы и машины продолжают обслуживать клиентов, но заказать, изменить или восстановить после сбоя ничего нельзя. Поэтому остановка управляющих слоёв часто остаётся незамеченной клиентами до первого заказа, а остановка хранилища или сети заметна сразу. В лабораторной этого модуля вы посмотрите на слои командами: найдёте классы хранения и объекты, из которых платформа собирает себя.',
      'The model showed the main difference between the layers. The lower layers (the servers, Talos, storage and networking) lie on the data path: if any of them stops, the clients’ applications stop answering. Kubernetes and Cozystack itself lie on the control path: when they stop, running databases and machines keep serving clients, but nothing can be ordered, changed or recovered after a failure. That is why clients often do not notice that a control layer stopped until their next order, while a storage or network outage is visible at once. In this module’s lab you look at the layers with commands: you find the storage classes and the objects the platform assembles itself from.',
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
      'Установка Cozystack складывается снизу вверх из серверов, Talos Linux, управляющего кластера Kubernetes, служб хранилища, сети и виртуализации, самой платформы и приложений клиентов. Talos управляется только через API, а хранилище LINSTOR даёт два класса, `local` на одном узле и `replicated` с копиями на нескольких. Остановка слоёв на пути данных останавливает приложения, а остановка Kubernetes или Cozystack замораживает их: они работают, но меняться не могут.',
      'A Cozystack installation is built from the bottom up out of servers, Talos Linux, the management Kubernetes cluster, the storage, networking and virtualization services, the platform itself and the clients’ applications. Talos is managed only through its API, and LINSTOR storage provides two classes, `local` on one node and `replicated` with copies on several. Stopping a layer on the data path stops the applications, while stopping Kubernetes or Cozystack freezes them: they run but cannot change.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
