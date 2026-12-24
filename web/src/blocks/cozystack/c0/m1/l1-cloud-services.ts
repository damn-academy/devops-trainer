// Module 1, lesson 1 «Что продаёт облако». The learner's first contact with
// the course: what they will be able to do after it, where the labs run, what
// the course builds on, a short route for a decision-maker on a phone and a
// VMware/Proxmox-to-Cozystack word map for a reader without Kubernetes. Then
// the story of the course (the company Vellum, whose platform team builds an
// internal cloud for its product teams), the idea of a cloud as a set of
// services on request, the managed service, and the four properties that turn
// servers into a cloud: self-service, client isolation, quotas and
// accounting. Practice: break a team's request into services.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from './shared';

export const CLOUD_SERVICES_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m1-request-split',
    kind: 'match',
    prompt: bi(
      'Команда интернет-магазина «Веллума» пишет: «Нам нужен Postgres для заказов, виртуальная машина для старого сервиса учёта, место для ночных выгрузок, которые читают по HTTP, и адрес, по которому покупатели откроют сервис». Сопоставьте каждую часть заявки с услугой облака.',
      'The team of Vellum’s online shop writes: “We need Postgres for orders, a virtual machine for the old accounting service, somewhere to put the nightly exports that are read over HTTP, and an address where customers will open the service.” Match each part of the request with a cloud service.',
    ),
    pairs: [
      { id: 'db', left: bi('Postgres для заказов', 'Postgres for orders'), right: bi('управляемая база данных', 'a managed database') },
      { id: 'vm', left: bi('старый сервис учёта, который ставится только на свою операционную систему', 'the old accounting service, which installs only on its own operating system'), right: bi('виртуальная машина с диском', 'a virtual machine with a disk') },
      { id: 's3', left: bi('ночные выгрузки, которые читают по HTTP', 'nightly exports read over HTTP'), right: bi('объектное хранилище, бакет S3', 'object storage, an S3 bucket') },
      { id: 'net', left: bi('адрес, по которому покупатели откроют сервис', 'an address where customers open the service'), right: bi('балансировщик нагрузки с внешним адресом', 'a load balancer with an external address') },
    ],
    explain: bi(
      'Одна заявка почти всегда складывается из нескольких услуг. Облако даёт каждую из них отдельно, а клиент собирает из них свою систему, как из деталей конструктора.',
      'One request almost always consists of several services. A cloud provides each of them separately, and the client assembles its system from them like building blocks.',
    ),
    concepts: ['cozy.managed-service'],
  },
  mcq(
    'cozy.q.m1-managed',
    bi(
      'Клиент заказал в облаке управляемую базу PostgreSQL. Через месяц вышло исправление PostgreSQL, которое закрывает уязвимость. Кто по условиям такой услуги ставит это исправление на базу клиента?',
      'A client ordered a managed PostgreSQL database in a cloud. A month later a PostgreSQL fix for a vulnerability is released. Under the terms of such a service, who applies this fix to the client’s database?',
    ),
    options(
      [bi('Поставщик облака: обновление базы входит в услугу', 'The cloud provider: upgrading the database is part of the service'), bi('В управляемой услуге установка, обновления, резервные копии и восстановление после сбоев остаются заботой поставщика, а клиент описывает только то, что ему нужно.', 'In a managed service, installation, upgrades, backups and recovery after failures stay the provider’s concern, and the client only describes what it needs.')],
      [bi('Клиент: он входит на сервер базы и обновляет пакеты сам', 'The client: it logs in to the database server and upgrades the packages itself'), bi('Так было бы, если бы клиент получил сервер и сам поставил на него базу. Управляемая услуга не даёт клиенту сервера, который надо обслуживать.', 'That would be the case if the client got a server and installed the database itself. A managed service gives the client no server to look after.')],
      [bi('Никто: заказанная база остаётся на той версии, с которой её создали', 'Nobody: an ordered database stays at the version it was created with'), bi('Тогда уязвимость осталась бы в базе навсегда. Обновления входят в то, что поставщик управляемой услуги делает за клиента.', 'Then the vulnerability would stay in the database for good. Upgrades are part of what the provider of a managed service does for the client.')],
    ),
    ['cozy.managed-service'],
  ),
  // The quota concept of the course (cozy.tenant-quota) is introduced in
  // module 3; here a quota is one of the four properties of a cloud, so the
  // item is tagged with the self-service that quotas make safe.
  mcq(
    'cozy.q.m1-quota',
    bi(
      'Один клиент облака заказал двадцать больших баз данных и занял всю память серверов. Сервисы остальных клиентов стали работать медленно. Какого свойства облака здесь не хватило?',
      'One cloud client ordered twenty large databases and took all the servers’ memory. The other clients’ services slowed down. Which property of a cloud was missing here?',
    ),
    options(
      [bi('Квот: предела ресурсов, который клиент не может превысить', 'Quotas: a limit of resources the client cannot exceed'), bi('Квота заранее ограничивает, сколько процессоров, памяти и дисков может занять один клиент, и то, что в неё не помещается, облако не запускает.', 'A quota limits in advance how much CPU, memory and disk one client may take, and the cloud does not start what does not fit into it.')],
      [bi('Самообслуживания: клиент должен был заказывать через инженера', 'Self-service: the client should have ordered through an engineer'), bi('Заявка через инженера замедлила бы каждый заказ, но предела для клиента так и не появилось бы. Предел задаёт квота, и с ней самообслуживание остаётся безопасным.', 'Ordering through an engineer would slow every order down without giving the client a limit. A quota sets the limit, and with it self-service stays safe.')],
      [bi('Учёта потребления: клиенту нужно было выставить счёт', 'Usage accounting: the client should have been billed'), bi('Счёт придёт в конце месяца, а память закончилась сегодня. Учёт говорит, сколько заплатить, но не мешает занять лишнее.', 'The bill arrives at the end of the month, while the memory ran out today. Accounting says how much to pay but does not prevent taking too much.')],
    ),
    ['cozy.self-service'],
  ),
  {
    id: 'cozy.q.m1-four',
    kind: 'multi',
    prompt: bi(
      'Сейчас в «Веллуме» серверы выдают так: команда пишет заявку, через два дня инженер выдаёт ей сервер с доступом по SSH, а раз в квартал финансовый отдел делит стоимость всех серверов между отделами поровну. Чего из того, что даёт облако, в этой схеме нет?',
      'Today Vellum hands out servers like this: a team files a request, two days later an engineer hands over a server with SSH access, and once a quarter the finance department splits the cost of all servers equally between the departments. Which of the things a cloud gives are missing from this setup?',
    ),
    options: [
      { id: 'self', text: bi('Самообслуживания', 'Self-service'), correct: true, why: bi('Команда ждёт инженера два дня, а в облаке она заказала бы сервер сама за минуты.', 'The team waits two days for an engineer, while in a cloud it would order a server itself in minutes.') },
      { id: 'managed', text: bi('Управляемых услуг', 'Managed services'), correct: true, why: bi('Команда получает сервер, на котором ничего не установлено, и всё на нём обслуживает сама, а управляемую базу или очередь ей никто не предлагает.', 'The team gets a server with nothing installed on it and looks after everything on it, and nobody offers it a managed database or queue.') },
      { id: 'bill', text: bi('Учёта потребления', 'Usage accounting'), correct: true, why: bi('Расходы делят поровну, и никто не знает, сколько ресурсов и как долго заняла каждая команда. Облако считало бы потребление каждого клиента.', 'The costs are split equally, and nobody knows how many resources each team used and for how long. A cloud would count each client’s usage.') },
      { id: 'iso', text: bi('Изоляции клиентов друг от друга', 'Isolation of clients from each other'), why: bi('Отдельный сервер у каждой команды уже изолирует команды, только дорого: сервер нельзя поделить между ними.', 'A separate server per team already isolates the teams, only expensively: a server cannot be shared between them.') },
    ],
    concepts: ['cozy.self-service', 'cozy.managed-service'],
  },
  mcq(
    'cozy.q.m1-wait',
    bi(
      'Команда интернет-магазина «Веллума» рассчитывала получить базу и машину за десять минут, а ждёт два дня. На что уходит это время в нынешней схеме компании?',
      'The team of Vellum’s online shop expected to get a database and a machine in ten minutes, but waits two days. What takes this time in the company’s current setup?',
    ),
    options(
      [bi('На ручную работу инженера, через которого проходит каждая заявка', 'The manual work of the engineer every request goes through'), bi('Инженер сам подбирает сервер, ставит систему и выдаёт доступ, а заявки ждут своей очереди. Облако заменяет эту работу программой, которая выполняет заказ сразу.', 'The engineer personally picks a server, installs the system and hands over access, and requests wait in line. A cloud replaces this work with a program that carries out the order at once.')],
      [bi('На покупку новых серверов под каждую заявку', 'Buying new servers for each request'), bi('Серверы у компании уже стоят в арендованных стойках. Задерживает заявку не нехватка серверов, а то, что каждую выполняет человек.', 'The company’s servers already stand in rented racks. What delays a request is not a lack of servers but the fact that a person handles each one.')],
      [bi('На саму установку PostgreSQL, которая занимает сутки', 'Installing PostgreSQL itself, which takes a day'), bi('Установка PostgreSQL занимает минуты, а дни уходят на очередь заявок и ручную подготовку сервера.', 'Installing PostgreSQL takes minutes, while the days go on the queue of requests and preparing the server by hand.')],
    ),
    ['cozy.self-service'],
  ),
  mcq(
    'cozy.q.m1-platform',
    bi(
      'Хостинг-провайдер поставил на свои серверы платформу для построения облаков и продаёт клиентам базы данных и виртуальные машины. Кому принадлежит получившееся облако и кто выставляет клиентам счета?',
      'A hosting provider installed a platform for building clouds on its servers and sells databases and virtual machines to clients. Who owns the resulting cloud, and who bills the clients?',
    ),
    options(
      [bi('Хостинг-провайдеру: он поставил платформу на свои серверы и сам продаёт услуги', 'The hosting provider: it runs the platform on its own servers and sells the services'), bi('Платформа — программа, которую поставщик ставит у себя. Облако, клиенты и деньги остаются у поставщика.', 'The platform is software the provider installs on its own servers. The cloud, the clients and the money stay with the provider.')],
      [bi('Разработчикам платформы: они продают услуги, а хостинг-провайдер их перепродаёт', 'The platform’s developers: they sell the services, and the hosting provider resells them'), bi('Так устроена перепродажа публичного облака. Платформа для построения облаков ничего не продаёт сама и работает на серверах того, кто её поставил.', 'That is how reselling a public cloud works. A platform for building clouds sells nothing itself and runs on the servers of whoever installed it.')],
      [bi('Клиентам: каждый клиент получает свою копию облака', 'The clients: each client gets its own copy of the cloud'), bi('Клиенты получают услуги и своё изолированное пространство, но не облако целиком.', 'Clients get services and their own isolated space, but not the whole cloud.')],
    ),
    ['cozy.cloud-platform'],
  ),
];

export const cloudServices: Lesson = {
  id: `${C0}.cloud-services`,
  block: C0,
  title: bi('Что продаёт облако', 'What a cloud sells'),
  summary: bi(
    'Облако продаёт не серверы, а услуги по запросу: виртуальные машины, кластеры Kubernetes, базы данных, хранилище и сеть. Облаком набор серверов делают четыре свойства: самообслуживание, изоляция клиентов, квоты и учёт потребления. Платформа для построения облаков даёт эти свойства тому, кто ставит её на свои серверы.',
    'A cloud sells services on request rather than servers: virtual machines, Kubernetes clusters, databases, storage and networking. Four properties turn a set of servers into a cloud: self-service, client isolation, quotas and usage accounting. A platform for building clouds gives these properties to whoever installs it on their servers.',
  ),
  introduces: ['cozy.managed-service', 'cozy.self-service', 'cozy.cloud-platform'],
  uses: ['k8s.cluster', 'k8s.namespace'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.intro, S.concepts, S.useCases, S.nist]),
  sections: [
    text(
      'course',
      'Этот курс о Cozystack, платформе для построения облаков с открытым исходным кодом. Пройдя его, вы сможете объяснить коллеге или руководителю, что такое Cozystack и из каких слоёв он состоит, как платформа делит ресурсы между командами с помощью тенантов и квот и как устроен её каталог приложений. Кроме того, вы сами заведёте тенант для команды, закажете в нём базу данных PostgreSQL и виртуальную машину в консоли Cozystack и манифестом через kubectl, научитесь находить незнакомое поле заказа в схеме приложения командой `kubectl explain` и применять его, а когда приложение не станет готовым, найдёте причину по его состоянию и исправите заказ. В последнем модуле вы выведете узел на обслуживание так, что машина на нём не остановится, и выключите другой узел, чтобы посмотреть, как платформа справляется с отказом узла. Экзамен в конце курса проверяет эти же умения.\n\nВсё это вы будете делать в лабораторных работах, которые запускаются во вкладке браузера. В них работает настоящий API Cozystack 1.8 и настоящая консоль Cozystack на трёх узлах, поэтому команды, ответы и сообщения об ошибках будут такими же, как на настоящей установке. Лабораторные запускаются и на телефоне, но проходить их удобнее на компьютере, а теорию, схемы и тесты телефон показывает так же, как компьютер. На телефоне под кнопкой лабораторной показан ещё и записанный вывод настоящей платформы.\n\nКурс рассчитан примерно на двенадцать часов и состоит из шести модулей. Он опирается на блоки [Linux](/ru/lesson/linux.terminal) и [Kubernetes](/ru/lesson/k8s-1.why) профессии DevOps-инженера: команды kubectl, поды, Deployment, Service, пространства имён и Helm вы уже знаете, и курс напоминает о них одной фразой со ссылкой на урок, а не объясняет заново.',
      'This course is about Cozystack, an open-source platform for building clouds. After it you will be able to explain to a colleague or a manager what Cozystack is and which layers it consists of, how the platform shares resources between teams with tenants and quotas, and how its application catalog works. You will also set up a tenant for a team, order a PostgreSQL database and a virtual machine in it, both in the Cozystack console and from a manifest with kubectl, learn to find an unfamiliar order field in the application schema with `kubectl explain` and use it, and, when an application does not become ready, find the cause from its state and fix the order. In the last module you will drain a node so that the machine on it keeps running, and power off another node to see how the platform handles a node failure. The exam at the end of the course checks these same skills.\n\nYou will do all of this in labs that start in your browser tab. They run the real Cozystack 1.8 API and the real Cozystack console on three nodes, so commands, replies and error messages are the same as on a real installation. The labs start on a phone as well, but they are more comfortable on a computer, while the theory, the diagrams and the quizzes work on a phone just as on a computer. On a phone the lab also shows the recorded output of the real platform under its button.\n\nThe course takes about twelve hours and has six modules. It builds on the [Linux](/en/lesson/linux.terminal) and [Kubernetes](/en/lesson/k8s-1.why) blocks of the DevOps engineer profession: you already know kubectl, pods, Deployments, Services, namespaces and Helm, and the course reminds you of them in a sentence with a link to the lesson instead of teaching them again.',
      'hook',
      ['Чему вы научитесь и как устроен курс', 'What you will learn and how the course works'],
    ),
    ...more(
      text(
        'routes',
        'Если вы решаете, брать ли Cozystack, и читаете с телефона, на решение хватит двадцати минут. Дочитайте этот урок, затем прочитайте урок [«Почему облако строят на Kubernetes»](/ru/lesson/cozystack-fundamentals.why-kubernetes): в нём Cozystack сравнивается с OpenStack, Proxmox, VMware и публичным облаком и для каждого выбора сказано, чего он стоит. После этого откройте итоговый урок [«Курс в одной картине и экзамен»](/ru/lesson/cozystack-fundamentals.course-final), где вся платформа собрана вместе, от серверов до отказа узла. Лабораторные, выводы команд и тесты для такого решения не нужны, их можно оставить инженерам. Разработчику, которому нужно только заказать базу данных для своего сервиса, модули о слоях и тенантах тоже можно пропустить и начать с модуля 4, с урока [«От карточки каталога до пода»](/ru/lesson/cozystack-fundamentals.order-path) и лабораторной [«Тот же заказ через kubectl»](/ru/lesson/cozystack-fundamentals.lab-postgres-kubectl). Без двух вещей из пропущенных модулей модуль 4 всё же не читается: в нём заказ делает администратор тенанта, поэтому перед ним прочитайте урок [«Тенант как единица изоляции»](/ru/lesson/cozystack-fundamentals.tenants) и раздел об уровнях доступа урока [«Квоты и уровни доступа»](/ru/lesson/cozystack-fundamentals.quotas-access). О Flux, который ставит заказанное приложение, урок модуля 4 напомнит сам.\n\nЕсли вы администрировали VMware или Proxmox и с Kubernetes не работали, сначала пройдите [блок Kubernetes](/ru/lesson/k8s-1.why) профессии: без него слова «под», «пространство имён» и «оператор» в этом курсе останутся непонятными. Привычные вам вещи в Cozystack есть, только называются они иначе:\n\n| VMware или Proxmox | Cozystack |\n|---|---|\n| виртуальная машина | приложение VMInstance |\n| шаблон машины | тип экземпляра, например `u1.small`, и диск VMDisk из образа |\n| datastore или хранилище Proxmox | класс хранения: `local` на одном узле или `replicated` с копиями на нескольких |\n| кластер хостов ESXi или узлов Proxmox | кластер Kubernetes из узлов на Talos Linux |\n| vMotion | живая миграция KubeVirt |\n\nКаждое из этих соответствий курс разбирает подробно: хранилище и узлы в модуле 2, машины в модуле 5, а живую миграцию при обслуживании узла в модулях 5 и 6.',
        'If you are deciding whether to adopt Cozystack and are reading on a phone, twenty minutes is enough to decide. Finish this lesson, then read the lesson [“Why clouds are built on Kubernetes”](/en/lesson/cozystack-fundamentals.why-kubernetes): it compares Cozystack with OpenStack, Proxmox, VMware and a public cloud and says what each choice costs. Then open the final lesson [“The course in one picture and the exam”](/en/lesson/cozystack-fundamentals.course-final), which puts the whole platform together, from the servers to a node failure. You do not need the labs, the command outputs or the quizzes for this decision; leave them to the engineers. A developer who only needs to order a database for a service can also skip the modules on layers and tenants and start at module 4, with the lesson [“From a catalog card to a pod”](/en/lesson/cozystack-fundamentals.order-path) and the lab [“The same order with kubectl”](/en/lesson/cozystack-fundamentals.lab-postgres-kubectl). Module 4 still needs two things from the skipped modules: a tenant administrator places the order there, so read the lesson [“The tenant, the unit of isolation”](/en/lesson/cozystack-fundamentals.tenants) and the part on access levels in the lesson [“Quotas and access levels”](/en/lesson/cozystack-fundamentals.quotas-access) first. The module 4 lesson itself recalls Flux, which installs the ordered application.\n\nIf you have run VMware or Proxmox and have not worked with Kubernetes, take the [Kubernetes block](/en/lesson/k8s-1.why) of the profession first: without it, words such as “pod”, “namespace” and “operator” in this course will stay unclear. The things you know are all in Cozystack, under other names:\n\n| VMware or Proxmox | Cozystack |\n|---|---|\n| virtual machine | a VMInstance application |\n| VM template | an instance type such as `u1.small` and a VMDisk made from an image |\n| datastore or Proxmox storage | a storage class: `local` on one node or `replicated` with copies on several |\n| cluster of ESXi hosts or Proxmox nodes | a Kubernetes cluster of Talos Linux nodes |\n| vMotion | KubeVirt live migration |\n\nThe course covers each of these in detail: storage and nodes in module 2, machines in module 5, and live migration during node maintenance in modules 5 and 6.',
        'hook',
        ['Короткий путь для руководителя и для администратора VMware', 'A short route for a decision-maker and for a VMware administrator'],
      ),
    ),
    text(
      'situation',
      'Представьте, что вы пришли в платформенную команду компании «Веллум». «Веллум» делает несколько онлайн-сервисов, среди них интернет-магазин, службу доставки и платёжный шлюз, и над ними работают два десятка продуктовых команд. Серверы у компании свои, они стоят в арендованных стойках центра обработки данных, а раздаёт их отдел эксплуатации. Устроено это просто: команда пишет заявку, инженер подбирает сервер, ставит систему и выдаёт доступ по SSH, а раз в квартал финансовый отдел делит стоимость серверов между отделами поровну. В понедельник приходит заявка от команды интернет-магазина: «Нам нужен Postgres для заказов и виртуальная машина для старого сервиса учёта». Инженер потратит на это два дня, а команда рассчитывала получить всё за десять минут, как в большом публичном облаке.\n\nРуководство «Веллума» решило построить на своих серверах внутреннее облако. Платформенная команда станет в нём поставщиком, а продуктовые команды — клиентами, которые заказывают услуги сами. Поэтому дальше в курсе слово «клиент» означает того, кто заказывает услуги облака: у «Веллума» это его собственные команды, а у хостинг-провайдера — чужие компании. Первым клиентом облака станет учебная команда «Веллума», которая обучает новых инженеров, и в модуле 3 вы заведёте для неё отдельное пространство с именем `academy`. Но прежде чем выбирать, на чём строить облако, нужно договориться, что облако продаёт и чем оно отличается от сервера, выданного по заявке.',
      'Imagine you have joined the platform team of a company called Vellum. Vellum runs several online services, among them an online shop, a delivery service and a payment gateway, and about twenty product teams work on them. The company has its own servers in racks it rents in a data center, and the operations department hands them out. The process is simple: a team files a request, an engineer picks a server, installs the system and hands over SSH access, and once a quarter the finance department splits the cost of the servers equally between the departments. On Monday a request comes from the online shop team: “We need Postgres for orders and a virtual machine for the old accounting service.” The engineer will spend two days on it, while the team expected to get everything in ten minutes, as in a big public cloud.\n\nVellum’s management has decided to build an internal cloud on its own servers. The platform team will be its provider, and the product teams will be its clients, who order services themselves. So from here on, the word “client” in this course means whoever orders the cloud’s services: for Vellum these are its own teams, and for a hosting provider they are other companies. The cloud’s first client will be Vellum’s training team, which trains new engineers, and in module 3 you will set up a separate space for it named `academy`. But before choosing what to build the cloud on, the team has to agree on what a cloud sells and how it differs from a server handed out on request.',
      'hook',
    ),
    quiz('wait', 'cozy.q.m1-wait'),
    text(
      'services',
      'Облако продаёт услуги, которые клиент заказывает по запросу и сам собирает из них свою систему. Набор услуг у разных облаков похож. Вычисления — это виртуальные машины нужного размера с выбранной операционной системой. Кластеры Kubernetes клиент получает готовыми, со своим control plane. Базы данных, очереди сообщений и кэши облако запускает по заказу и обслуживает само. Хранилище бывает двух видов: диски для машин и объектное хранилище, где файлы лежат в бакетах и читаются по HTTP через API, совместимый с S3. Сеть объединяет всё это: частные сети между машинами клиента, балансировщики нагрузки с внешними адресами и правила, кто к кому может обращаться.\n\nБольшая часть этих услуг продаётся как [[cozy.managed-service|управляемая услуга]]. Клиент не получает сервер с базой, за которым надо ухаживать. Он описывает, что ему нужно, например PostgreSQL с двумя экземплярами и диском на 10 ГиБ, а установку, передачу данных между экземплярами, обновления, резервные копии и восстановление после сбоев берёт на себя поставщик. Клиенту остаются адрес базы и учётные данные.\n\nПопробуйте разложить на услуги заявку, похожую на ту, что пришла в отдел эксплуатации «Веллума».',
      'A cloud sells services that a client orders on request and assembles into its own system. The set of services is similar across clouds. Compute means virtual machines of the needed size with the chosen operating system. Kubernetes clusters come ready-made, each with its own control plane. Databases, message queues and caches are started on order and looked after by the cloud. Storage comes in two kinds: disks for machines, and object storage, where files sit in buckets and are read over HTTP through an S3-compatible API. Networking ties it all together: private networks between the client’s machines, load balancers with external addresses and rules about who may talk to whom.\n\nMost of these services are sold as a [[cozy.managed-service|managed service]]. The client does not get a server with a database to look after. It describes what it needs, for example PostgreSQL with two instances and a 10 GiB disk, and the provider takes care of installation, copying data between the instances, upgrades, backups and recovery after failures. The client is left with the database’s address and credentials.\n\nTry breaking a request like the one Vellum’s operations department received into services.',
    ),
    quiz('split', 'cozy.q.m1-request-split', 'cozy.q.m1-managed'),
    text(
      'properties',
      'Набор услуг ещё не делает серверы облаком. Отдел эксплуатации «Веллума» и сейчас может по заявке поставить команде PostgreSQL, но это по-прежнему ручная работа инженера. Облаком набор серверов становится, когда у него появляются четыре свойства.\n\nПервое свойство — [[cozy.self-service|самообслуживание]]. Клиент сам заказывает, меняет и удаляет услуги через консоль или API, и заказ выполняет программа, а не инженер, поэтому он занимает минуты. Второе свойство — изоляция клиентов. Клиенты делят одни и те же серверы, но не видят чужих машин и баз, не могут обратиться к ним по сети и не мешают друг другу работать. Третье свойство — квоты. У каждого клиента есть предел процессоров, памяти и дисков, и заказ сверх предела облако не выполняет, а объясняет, какой предел превышен; без квот один клиент с двадцатью большими базами займёт память, на которую рассчитывали остальные. Четвёртое свойство — учёт потребления. Облако знает, сколько ресурсов и как долго занимал каждый клиент, поэтому может выставить ему счёт или отнести на его отдел расходы за то, чем он пользовался.\n\nЭти свойства опираются друг на друга. Самообслуживание без квот опасно, изоляция без учёта не позволяет справедливо делить расходы на общие серверы, а квоты без самообслуживания никому не нужны, потому что инженер и так видит каждую заявку.',
      'A set of services does not yet make servers a cloud. Vellum’s operations department can install PostgreSQL for a team on request even now, but that is still an engineer’s manual work. A set of servers becomes a cloud when it gains four properties.\n\nThe first property is [[cozy.self-service|self-service]]. The client orders, changes and deletes services itself through a console or an API, and a program rather than an engineer carries out the order, so it takes minutes. The second property is client isolation. Clients share the same servers but do not see each other’s machines and databases, cannot reach them over the network and do not disturb each other’s work. The third property is quotas. Each client has a limit of CPU, memory and disk, and the cloud does not carry out an order beyond the limit but explains which limit is exceeded; without quotas, one client with twenty large databases takes the memory the others counted on. The fourth property is usage accounting. The cloud knows how many resources each client used and for how long, so it can bill the client or charge its department for what it used.\n\nThese properties depend on each other. Self-service without quotas is dangerous, isolation without accounting gives no fair way to split the cost of shared servers, and quotas without self-service are pointless, because an engineer sees every request anyway.',
    ),
    quiz('props', 'cozy.q.m1-quota', 'cozy.q.m1-four'),
    text(
      'platform',
      'Большие публичные облака сами написали программы, которые дают эти свойства, и на это ушли годы работы тысяч инженеров. Компании вроде «Веллума» или хостинг-провайдеру такой путь не подходит. Им нужна [[cozy.cloud-platform|платформа для построения облаков]]: программа, которую поставщик ставит на свои серверы и которая превращает их в облако с управляемыми услугами, самообслуживанием, изоляцией, квотами и учётом. Сама платформа ничего не продаёт. Облако, его клиенты и счета остаются у того, кто её поставил, а платформа делает за его инженеров ту работу, которую сейчас в «Веллуме» делают руками.\n\nCozystack, о котором этот курс, и есть такая платформа. В следующем уроке разберёмся, почему её построили на Kubernetes и чем она отличается от других способов построить облако.',
      'The big public clouds wrote the programs that provide these properties themselves, and it took years of work by thousands of engineers. That path does not suit a company like Vellum or a hosting provider. What they need is a [[cozy.cloud-platform|platform for building clouds]]: software that the provider installs on its own servers and that turns them into a cloud with managed services, self-service, isolation, quotas and accounting. The platform itself sells nothing. The cloud, its clients and the bills stay with whoever installed it, and the platform does for their engineers the work that Vellum now does by hand.\n\nCozystack, which this course is about, is such a platform. The next lesson explains why it was built on Kubernetes and how it differs from other ways of building a cloud.',
    ),
    quiz('whose', 'cozy.q.m1-platform'),
    ...more(
      text(
        'hosting',
        'Облако «Веллума» внутреннее: его клиенты — собственные команды компании, а учёт показывает, какой отдел сколько потребляет. Ту же платформу ставит и хостинг-провайдер, который продаёт услуги наружу. Тогда клиентами становятся чужие компании, а учёт превращается в счета в деньгах. Свойства облака в обоих случаях те же четыре, меняется только то, кто платит по счёту.\n\nОпределение облачных вычислений, на которое часто ссылаются, дал американский Национальный институт стандартов и технологий (NIST) в 2011 году. В нём пять свойств: самообслуживание по запросу, доступ по сети, общий пул ресурсов, быстрая эластичность и измеряемая услуга. Четыре свойства этого урока ближе к взгляду поставщика: общий пул требует изоляции и квот, а измеряемая услуга означает учёт.',
        'Vellum’s cloud is internal: its clients are the company’s own teams, and accounting shows which department uses how much. A hosting provider that sells services to outsiders installs the same platform. Its clients are then other companies, and accounting turns into bills in money. The properties of the cloud are the same four in both cases, and only who pays the bill changes.\n\nThe definition of cloud computing that people often cite was given by the US National Institute of Standards and Technology (NIST) in 2011. It names five characteristics: on-demand self-service, broad network access, resource pooling, rapid elasticity and measured service. The four properties of this lesson are closer to the provider’s view: a shared pool needs isolation and quotas, and a measured service means accounting.',
      ),
    ),
    text(
      'summary',
      'Облако продаёт услуги по запросу, и большая их часть управляемые: клиент описывает, что ему нужно, а поставщик обслуживает. Серверы становятся облаком, когда у них есть самообслуживание, изоляция клиентов, квоты и учёт потребления. Платформа для построения облаков даёт эти свойства тому, кто ставит её на свои серверы, и Cozystack — одна из таких платформ. На ней «Веллум» построит внутреннее облако для своих команд.',
      'A cloud sells services on request, and most of them are managed: the client describes what it needs, and the provider looks after it. Servers become a cloud when they have self-service, client isolation, quotas and usage accounting. A platform for building clouds gives these properties to whoever installs it on their servers, and Cozystack is one such platform. Vellum will build its internal cloud for its teams on it.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
