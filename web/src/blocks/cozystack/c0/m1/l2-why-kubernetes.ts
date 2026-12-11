// Module 1, lesson 2 «Почему облако строят на Kubernetes». A managed service
// is a reconcile loop: the client writes the desired state, an operator keeps
// the database in it (reminder of the profession's lessons on the loop and on
// operators). Kubernetes gives one API with access rules, namespaces and
// quotas, and with KubeVirt it runs virtual machines as well. Cozystack among
// OpenStack, Proxmox VE, VMware vSphere and public clouds; open source under
// Apache 2.0, a CNCF project; a platform for building clouds, not a cloud.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from './shared';

export const WHY_K8S_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m1-reconcile',
    bi(
      'Клиент заказал базу PostgreSQL с двумя копиями, и оператор базы данных запустил их в двух подах на разных узлах. Узел с одним из подов выключился. Что вернёт базе вторую копию?',
      'A client ordered a PostgreSQL database with two copies, and the database operator started them in two pods on different nodes. The node with one of the pods went down. What gives the database its second copy back?',
    ),
    options(
      [bi('Оператор: видит одну копию вместо двух и создаёт новую', 'The operator: it sees one copy instead of two and makes a new one'), bi('Желаемое состояние по-прежнему говорит «две копии», и оператор раз за разом сравнивает его с действительным, пока они не совпадут.', 'The desired state still says “two copies”, and the operator keeps comparing it with the actual state until the two match.')],
      [bi('Инженер поставщика, которого разбудит оповещение о сбое', 'The provider’s engineer, whom an alert about the failure wakes up'), bi('Инженер узнает о сбое, но восстанавливать копию руками ему не придётся: это работа оператора. Человек нужен, если оператор сам не справился.', 'The engineer learns about the failure, but does not have to restore the copy by hand: that is the operator’s job. A person is needed if the operator cannot cope.')],
      [bi('Клиент, который заново отправит заказ', 'The client, by sending the order again'), bi('Заказ уже записан в API как желаемое состояние, и повторять его не нужно.', 'The order is already stored in the API as the desired state and does not need to be repeated.')],
    ),
    ['k8s.operator', 'k8s.desired-state'],
  ),
  {
    id: 'cozy.q.m1-k8s-gives',
    kind: 'multi',
    prompt: bi(
      'Что из перечисленного Kubernetes даёт платформе для построения облаков готовым, так что писать это с нуля не нужно? Отметьте все подходящие пункты.',
      'Which of these does Kubernetes give a platform for building clouds ready-made, so that it does not have to be written from scratch? Select all that apply.',
    ),
    options: [
      { id: 'api', text: bi('Одно API, в котором любой заказ — объект с желаемым состоянием', 'One API in which every order is an object with a desired state'), correct: true, why: bi('Через это API работают и kubectl, и консоль, и Terraform, а правила доступа проверяются в одном месте.', 'kubectl, the console and Terraform all work through this API, and access rules are checked in one place.') },
      { id: 'loop', text: bi('Циклы согласования, которые возвращают систему к описанию после сбоев', 'Reconcile loops that bring the system back to its description after failures'), correct: true, why: bi('Контроллеры и операторы построены на этом цикле, и управляемая услуга держится на нём.', 'Controllers and operators are built on this loop, and a managed service rests on it.') },
      { id: 'rbac', text: bi('Правила доступа, пространства имён и квоты ресурсов', 'Access rules, namespaces and resource quotas'), correct: true, why: bi('Из них платформа собирает изоляцию клиентов и их пределы.', 'From these the platform assembles client isolation and client limits.') },
      { id: 'bill', text: bi('Готовые счета клиентам в валюте', 'Ready-made invoices to clients in a currency'), why: bi('Kubernetes считает ресурсы, но счетов не выставляет. Цены и счета поставщик делает сам по данным учёта.', 'Kubernetes counts resources but issues no invoices. The provider sets prices and makes bills from the accounting data.') },
    ],
    concepts: ['k8s.controller', 'k8s.rbac'],
  },
  {
    id: 'cozy.q.m1-alternatives',
    kind: 'match',
    prompt: bi('Сопоставьте способ построить облако с тем, что он собой представляет', 'Match each way of building a cloud with what it is'),
    pairs: [
      { id: 'os', left: 'OpenStack', right: bi('набор отдельных служб со своими API для машин, сетей, дисков и образов', 'a set of separate services with their own APIs for machines, networks, disks and images') },
      { id: 'pve', left: 'Proxmox VE', right: bi('система виртуализации для машин и контейнеров LXC с веб-интерфейсом администратора', 'a virtualisation system for machines and LXC containers with an administrator’s web interface') },
      { id: 'vmw', left: 'VMware vSphere', right: bi('коммерческая платформа виртуализации, за которую платят лицензиями', 'a commercial virtualisation platform paid for with licences') },
      { id: 'pub', left: bi('публичное облако', 'a public cloud'), right: bi('услуги на чужих серверах, которые арендуют, а не ставят у себя', 'services on someone else’s servers, rented rather than installed at home') },
      { id: 'cozy', left: 'Cozystack', right: bi('платформа на Kubernetes, в каталоге которой машины, кластеры и базы данных', 'a platform on Kubernetes whose catalog holds machines, clusters and databases') },
    ],
    concepts: ['cozy.cozystack'],
  },
  mcq(
    'cozy.q.m1-what-cozystack',
    bi(
      'Руководитель «Веллума» спрашивает: «Если мы поставим Cozystack, наши клиенты станут клиентами Cozystack?» Какой ответ верный?',
      'Vellum’s manager asks: “If we install Cozystack, will our clients become Cozystack’s clients?” Which answer is right?',
    ),
    options(
      [bi('Нет: «Веллум» ставит Cozystack на свои серверы, и облако остаётся его', 'No: Vellum installs Cozystack on its own servers, and the cloud stays its own'), bi('Cozystack — платформа для построения облаков, а не облако. Она работает у того, кто её поставил, и ничего не продаёт сама.', 'Cozystack is a platform for building clouds, not a cloud. It runs at whoever installed it and sells nothing itself.')],
      [bi('Да: клиенты будут заказывать услуги в облаке Cozystack, а «Веллум» получит долю', 'Yes: clients will order services in the Cozystack cloud, and Vellum will get a share'), bi('Так устроена перепродажа публичного облака. У Cozystack нет своего облака, в котором можно что-то заказать.', 'That is how reselling a public cloud works. Cozystack has no cloud of its own where anything could be ordered.')],
      [bi('Да, если «Веллум» купит лицензию на каждого клиента', 'Yes, if Vellum buys a licence per client'), bi('Cozystack распространяется под лицензией Apache 2.0 и не требует платы ни за клиента, ни за сервер.', 'Cozystack is distributed under the Apache License 2.0 and charges nothing per client or per server.')],
    ),
    ['cozy.cozystack', 'cozy.cloud-platform'],
  ),
];

export const whyKubernetes: Lesson = {
  id: `${C0}.why-kubernetes`,
  block: C0,
  title: bi('Почему облако строят на Kubernetes', 'Why clouds are built on Kubernetes'),
  summary: bi(
    'Управляемая услуга — это цикл согласования: клиент записывает желаемое состояние, а оператор держит базу или машину в этом состоянии. Kubernetes даёт такие циклы, одно API с правилами доступа, пространства имён и квоты, а вместе с KubeVirt запускает и виртуальные машины. Cozystack собирает на нём платформу для построения облаков с открытым кодом.',
    'A managed service is a reconcile loop: the client writes the desired state, and an operator keeps the database or the machine in it. Kubernetes provides such loops, one API with access rules, namespaces and quotas, and with KubeVirt it runs virtual machines too. Cozystack builds an open-source platform for building clouds on top of it.',
  ),
  introduces: ['cozy.cozystack'],
  uses: ['cozy.managed-service', 'cozy.self-service', 'cozy.cloud-platform', 'k8s.desired-state', 'k8s.controller', 'k8s.operator', 'k8s.crd', 'k8s.rbac', 'k8s.namespace', 'k8s.pod', 'k8s.node'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.intro, S.stack, S.operatorPattern, S.license, S.cncf, S.sandbox, S.release]),
  sections: [
    text(
      'hook',
      'Команда «Веллума» собралась выбирать, на чём строить облако. Администратор виртуализации предлагает Proxmox, который он знает много лет. Архитектор вспоминает OpenStack, на котором построены многие облака операторов связи. Финансовый директор спрашивает, почему бы не взять VMware, раз за неё и так уже платят. А вы, только что прошедший блок Kubernetes, предлагаете строить облако на Kubernetes. Чтобы отстоять это предложение, нужно объяснить, что Kubernetes даёт облаку такого, чего нет у остальных.',
      'Vellum’s team has met to choose what to build the cloud on. The virtualisation administrator suggests Proxmox, which he has known for years. The architect recalls OpenStack, on which many telecom clouds are built. The finance director asks why not take VMware, since the company already pays for it. And you, having just finished the Kubernetes block, suggest building the cloud on Kubernetes. To defend that suggestion you need to explain what Kubernetes gives a cloud that the others do not.',
      'hook',
    ),
    text(
      'loop',
      'Вспомните, как работает Kubernetes ([урок о цикле согласования](#/lesson/k8s-1.reconcile)). Вы записываете в API [[k8s.desired-state|желаемое состояние]], например Deployment с тремя подами, а [[k8s.controller|контроллер]] снова и снова сравнивает его с тем, что работает на самом деле, и делает шаг, чтобы разница уменьшилась. [[k8s.operator|Оператор]] ([урок об операторах](#/lesson/k8s-1.operators)) — такой же контроллер для собственного вида объектов: вид объявлен через [[k8s.crd|CustomResourceDefinition]], а оператор знает, как обслуживать, скажем, кластер PostgreSQL.\n\nПрисмотритесь к этому механизму, и вы увидите управляемую услугу из прошлого урока. Клиент описывает, что ему нужно: PostgreSQL, две копии, диск на 10 ГиБ. Это описание ложится в API как желаемое состояние. Оператор базы данных создаёт поды и тома, настраивает копирование данных между копиями, а когда узел с одной из копий выключается, видит, что копий стало меньше, и создаёт новую. Ночного дежурного инженера в этой цепочке нет: восстановлением занимается программа, которая не устаёт и не забывает шагов.',
      'Recall how Kubernetes works ([the lesson on the reconcile loop](#/lesson/k8s-1.reconcile)). You write a [[k8s.desired-state|desired state]] into the API, for example a Deployment with three pods, and a [[k8s.controller|controller]] compares it again and again with what actually runs and takes a step to shrink the difference. An [[k8s.operator|operator]] ([the lesson on operators](#/lesson/k8s-1.operators)) is the same kind of controller for a kind of its own: the kind is declared with a [[k8s.crd|CustomResourceDefinition]], and the operator knows how to look after, say, a PostgreSQL cluster.\n\nLook closely at this mechanism and you will see the managed service from the previous lesson. The client describes what it needs: PostgreSQL, two copies, a 10 GiB disk. The description goes into the API as the desired state. The database operator creates pods and volumes, sets up copying of data between the copies, and when the node with one of the copies goes down, it sees fewer copies than described and creates a new one. There is no night-shift engineer in this chain: recovery is done by a program that does not get tired and does not forget steps.',
    ),
    quiz('loop-check', 'cozy.q.m1-reconcile'),
    text(
      'api',
      'Цикл согласования — не единственное, что облако получает от Kubernetes готовым. Все заказы попадают в одно API, и неважно, сделаны они в веб-консоли, командой kubectl или через Terraform: правила доступа [[k8s.rbac|RBAC]] проверяются в одном месте, а события и состояние любой услуги читаются одними и теми же командами. Из пространств имён, правил доступа и квот ресурсов платформа собирает изоляцию клиентов и их пределы. Наконец, для Kubernetes уже написаны операторы почти для всего, что продаёт облако: для PostgreSQL, MariaDB, Kafka, Redis, ClickHouse и многих других систем.\n\nОстаются виртуальные машины, без которых облако не обходится: клиенту «Веллума» нужна машина для старого сервиса учёта, который не упаковать в контейнер. Их запускает KubeVirt, дополнение к Kubernetes, в котором каждая машина работает внутри пода, а её описание — такой же объект API, как заказ базы данных. Поэтому один кластер Kubernetes обслуживает и контейнеры, и машины, и администратор управляет ими одними и теми же средствами. Подробно машины разбирает модуль 5.',
      'The reconcile loop is not the only thing a cloud gets ready-made from Kubernetes. All orders go into one API, whether they are made in the web console, with kubectl or through Terraform: [[k8s.rbac|RBAC]] access rules are checked in one place, and the events and the state of any service are read with the same commands. From namespaces, access rules and resource quotas the platform assembles client isolation and client limits. Finally, Kubernetes already has operators for almost everything a cloud sells: PostgreSQL, MariaDB, Kafka, Redis, ClickHouse and many other systems.\n\nThat leaves virtual machines, which no cloud does without: Vellum’s client needs a machine for the old accounting service, which cannot be packed into a container. KubeVirt runs them: it is an add-on to Kubernetes in which each machine runs inside a pod, and its description is an API object, like a database order. So one Kubernetes cluster serves both containers and machines, and the administrator manages them with the same tools. Module 5 covers machines in detail.',
    ),
    quiz('api-check', 'cozy.q.m1-k8s-gives'),
    text(
      'compare',
      'Теперь вернёмся к спору в команде. У каждого варианта, который прозвучал на встрече, своё происхождение. OpenStack — большой набор отдельных служб: одна управляет машинами, другая сетями, третья дисками, четвёртая образами, и у каждой своё API и своя база данных. На нём построены крупные облака, но собрать и обновлять его — работа для отдельной команды. Proxmox VE и VMware vSphere — системы виртуализации: они хорошо запускают машины и переносят их между серверами, но каталога управляемых баз данных и самообслуживания для клиентов с квотами в них нет, и его пришлось бы писать сверху. За vSphere к тому же платят лицензиями. Публичное облако даёт всё сразу, но его арендуют: серверы, данные и цены остаются у чужой компании.\n\n| Способ | Что это | Что пришлось бы достраивать «Веллуму» |\n|---|---|---|\n| OpenStack | отдельные службы для машин, сетей, дисков и образов | управляемые базы данных, обслуживание самого OpenStack |\n| Proxmox VE | виртуализация машин и контейнеров LXC | каталог услуг, самообслуживание клиентов, квоты |\n| VMware vSphere | коммерческая виртуализация | каталог услуг, самообслуживание, оплата лицензий |\n| Публичное облако | аренда чужих услуг | ничего, но серверы и цены не свои |\n| Cozystack | платформа на Kubernetes | своё оборудование и цены |\n\n[[cozy.cozystack|Cozystack]] устроен иначе. Он ставится на серверы поставщика, под ним работает Kubernetes, а в его каталоге лежат готовые управляемые услуги: виртуальные машины и их диски, кластеры Kubernetes для клиентов, базы данных PostgreSQL, MariaDB, MongoDB, ClickHouse, очереди Kafka, NATS и RabbitMQ, кэши Redis и Valkey, объектное хранилище, балансировщики и VPN. Клиенты заказывают их сами в консоли, командой kubectl или через Terraform, а изоляцию, квоты и учёт платформа строит на средствах Kubernetes.',
      'Now back to the team’s argument. Each option raised at the meeting has its own origin. OpenStack is a large set of separate services: one manages machines, another networks, a third disks, a fourth images, and each has its own API and its own database. Large clouds are built on it, but assembling and upgrading it is a job for a dedicated team. Proxmox VE and VMware vSphere are virtualisation systems: they run machines well and move them between servers, but they have no catalog of managed databases and no self-service with quotas for clients, which would have to be written on top. vSphere is also paid for with licences. A public cloud gives everything at once, but it is rented: the servers, the data and the prices stay with another company.\n\n| Option | What it is | What Vellum would have to build on top |\n|---|---|---|\n| OpenStack | separate services for machines, networks, disks and images | managed databases, running OpenStack itself |\n| Proxmox VE | virtualisation of machines and LXC containers | a service catalog, client self-service, quotas |\n| VMware vSphere | commercial virtualisation | a service catalog, self-service, licence fees |\n| A public cloud | renting someone else’s services | nothing, but the servers and prices are not its own |\n| Cozystack | a platform on Kubernetes | its own hardware and prices |\n\n[[cozy.cozystack|Cozystack]] works differently. It is installed on the provider’s servers, Kubernetes runs underneath it, and its catalog holds ready managed services: virtual machines and their disks, Kubernetes clusters for clients, PostgreSQL, MariaDB, MongoDB and ClickHouse databases, Kafka, NATS and RabbitMQ queues, Redis and Valkey caches, object storage, load balancers and VPN. Clients order them themselves in the console, with kubectl or through Terraform, and the platform builds isolation, quotas and accounting on Kubernetes features.',
    ),
    quiz('compare-check', 'cozy.q.m1-alternatives'),
    text(
      'open',
      'Cozystack распространяется с открытым исходным кодом под лицензией Apache 2.0: ставить его, менять и использовать в коммерческом облаке можно без платы и без разрешения. Код и выпуски лежат в репозитории `cozystack/cozystack` на GitHub; этот курс сверен с версией 1.8.0, вышедшей в декабре 2026 года. Cozystack — проект фонда CNCF, того же фонда, в который входит Kubernetes: в 2025 году его приняли на уровень Sandbox, а в ноябре 2026 года технический комитет CNCF проголосовал за его переход на уровень Incubation.\n\nИз всего урока важнее всего запомнить одно различение. Cozystack — платформа для построения облаков, а не облако. Нельзя «зайти в Cozystack» и заказать там базу данных: базу заказывают в облаке «Веллума» или любого другого поставщика, который поставил Cozystack на свои серверы.',
      'Cozystack is distributed as open source under the Apache License 2.0: you may install it, change it and use it in a commercial cloud without paying or asking for permission. The code and the releases are in the `cozystack/cozystack` repository on GitHub; this course is checked against version 1.8.0, released in December 2026. Cozystack is a project of the CNCF, the same foundation that hosts Kubernetes: it was accepted at the Sandbox level in 2025, and in November 2026 the CNCF Technical Oversight Committee voted to move it to the Incubation level.\n\nOne distinction matters most in this lesson. Cozystack is a platform for building clouds, not a cloud. Nobody can “go to Cozystack” and order a database there: a database is ordered in the cloud of Vellum or of any other provider that installed Cozystack on its servers.',
    ),
    quiz('open-check', 'cozy.q.m1-what-cozystack'),
    ...more(
      text(
        'ways-in',
        'Cozystack ставят двумя путями. Основной путь — на голые серверы: на них загружают Talos Linux, систему, собранную специально для узлов Kubernetes, и Cozystack приносит с собой всё остальное, от хранилища до виртуализации. Второй путь — на уже работающий кластер Kubernetes, например k3s, kubeadm или RKE2; тогда Cozystack ставит свои слои поверх того, что там есть. Для промышленной установки документация называет минимум три сервера по восемь ядер и 24 ГБ памяти, а лабораторные этого курса обходятся вкладкой браузера, потому что тяжёлые части платформы в них заменены моделями с тем же API. Из каких слоёв состоит установка, разбирает модуль 2.',
        'Cozystack is installed in two ways. The main way is on bare servers: they boot Talos Linux, a system built for Kubernetes nodes, and Cozystack brings everything else, from storage to virtualisation. The second way is on a Kubernetes cluster that is already running, such as k3s, kubeadm or RKE2; Cozystack then installs its layers on top of what is there. For a production installation the documentation names at least three servers with eight cores and 24 GB of memory each, while the labs of this course make do with a browser tab, because the heavy parts of the platform are replaced there with models that have the same API. Module 2 covers the layers of an installation.',
      ),
    ),
    text(
      'summary',
      'Управляемая услуга в облаке на Kubernetes — это объект API с желаемым состоянием и оператор, который держит услугу в этом состоянии. Kubernetes даёт облаку одно API с правилами доступа, пространства имён, квоты и готовые операторы, а KubeVirt добавляет к нему виртуальные машины. Cozystack собирает из этого платформу для построения облаков с каталогом услуг, открытым кодом под Apache 2.0 и местом в CNCF. Облако строит тот, кто ставит Cozystack на свои серверы.',
      'A managed service in a cloud on Kubernetes is an API object with a desired state and an operator that keeps the service in that state. Kubernetes gives a cloud one API with access rules, namespaces, quotas and ready operators, and KubeVirt adds virtual machines to it. Cozystack assembles from this a platform for building clouds with a service catalog, open source under Apache 2.0 and a place in the CNCF. The cloud is built by whoever installs Cozystack on their servers.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
