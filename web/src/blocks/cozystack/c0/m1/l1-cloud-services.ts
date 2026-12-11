// Module 1, lesson 1 «Что продаёт облако». The learner's first contact with
// the course: what they will be able to do after it, where the labs run, what
// the course builds on. Then the idea of a cloud as a set of services on
// request (compute, Kubernetes, databases, storage, networking), the managed
// service, and the four properties that turn servers into a cloud:
// self-service, client isolation, quotas and accounting. Practice: break a
// client's request into services.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from './shared';

export const CLOUD_SERVICES_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m1-request-split',
    kind: 'match',
    prompt: bi(
      'Клиент хостинга пишет: «Нам нужен Postgres для заказов, виртуальная машина для старого сервиса учёта, место для ночных выгрузок, которые читают по HTTP, и адрес, по которому покупатели откроют сервис». Сопоставьте каждую часть заявки с услугой облака.',
      'A hosting client writes: “We need Postgres for orders, a virtual machine for the old accounting service, somewhere to put the nightly exports that are read over HTTP, and an address where customers will open the service.” Match each part of the request with a cloud service.',
    ),
    pairs: [
      { id: 'db', left: bi('Postgres для заказов', 'Postgres for orders'), right: bi('управляемая база данных', 'a managed database') },
      { id: 'vm', left: bi('старый сервис учёта, который ставится только на свою операционную систему', 'the old accounting service, which installs only on its own operating system'), right: bi('виртуальная машина с диском', 'a virtual machine with a disk') },
      { id: 's3', left: bi('ночные выгрузки, которые читают по HTTP', 'nightly exports read over HTTP'), right: bi('объектное хранилище, бакет S3', 'object storage, an S3 bucket') },
      { id: 'net', left: bi('адрес, по которому покупатели откроют сервис', 'an address where customers open the service'), right: bi('балансировщик нагрузки с внешним адресом', 'a load balancer with an external address') },
    ],
    explain: bi(
      'Одна заявка клиента почти всегда складывается из нескольких услуг. Облако продаёт каждую из них отдельно, а клиент собирает из них свою систему, как из деталей.',
      'One client request almost always consists of several services. A cloud sells each of them separately, and the client assembles its system from them like from parts.',
    ),
    concepts: ['cozy.managed-service'],
  },
  mcq(
    'cozy.q.m1-managed',
    bi(
      'Клиент заказал управляемую базу PostgreSQL с двумя копиями. Ночью сервер, на котором работала основная копия, вышел из строя. Кто по условиям такой услуги возвращает базу в рабочее состояние?',
      'A client ordered a managed PostgreSQL database with two copies. At night the server that ran the primary copy failed. Under the terms of such a service, who brings the database back into working order?',
    ),
    options(
      [bi('Поставщик: автоматика переключает базу на вторую копию', 'The provider: automation switches the database to the second copy'), bi('В управляемой услуге копии, обновления и восстановление после сбоев остаются заботой поставщика, а клиент описывает только то, что ему нужно.', 'In a managed service, copies, upgrades and recovery after failures stay the provider’s concern, and the client only describes what it needs.')],
      [bi('Клиент: он входит на сервер базы и переключает её вручную', 'The client: it logs in to the database server and switches it by hand'), bi('Так было бы, если бы клиент арендовал сервер и сам поставил на него базу. Управляемая услуга не даёт клиенту сервера, который надо обслуживать.', 'That would be the case if the client rented a server and installed the database itself. A managed service gives the client no server to look after.')],
      [bi('Никто: база остаётся недоступной, пока сервер не починят', 'Nobody: the database stays down until the server is repaired'), bi('Вторая копия заказана для того, чтобы база пережила отказ одного сервера, и ждать ремонта не нужно.', 'The second copy was ordered precisely so that the database survives the failure of one server, and nobody has to wait for a repair.')],
    ),
    ['cozy.managed-service'],
  ),
  mcq(
    'cozy.q.m1-quota',
    bi(
      'Один клиент облака заказал двадцать больших баз данных и занял всю память серверов. Сервисы остальных клиентов стали работать медленно. Какого свойства облака здесь не хватило?',
      'One cloud client ordered twenty large databases and took all the servers’ memory. The other clients’ services slowed down. Which property of a cloud was missing here?',
    ),
    options(
      [bi('Квот: предела ресурсов, который клиент не может превысить', 'Quotas: a limit of resources the client cannot exceed'), bi('Квота заранее ограничивает, сколько процессоров, памяти и дисков может занять один клиент, и заказ сверх неё облако отклоняет.', 'A quota limits in advance how much CPU, memory and disk one client may take, and the cloud rejects an order beyond it.')],
      [bi('Самообслуживания: клиент должен был заказывать через инженера', 'Self-service: the client should have ordered through an engineer'), bi('Заявка через инженера замедлила бы каждый заказ, но предела для клиента так и не появилось бы. Предел задаёт квота, и с ней самообслуживание остаётся безопасным.', 'Ordering through an engineer would slow every order down without giving the client a limit. A quota sets the limit, and with it self-service stays safe.')],
      [bi('Учёта потребления: клиенту нужно было выставить счёт', 'Usage accounting: the client should have been billed'), bi('Счёт придёт в конце месяца, а память закончилась сегодня. Учёт говорит, сколько заплатить, но не мешает занять лишнее.', 'The bill arrives at the end of the month, while the memory ran out today. Accounting says how much to pay but does not prevent taking too much.')],
    ),
    ['cozy.self-service'],
  ),
  {
    id: 'cozy.q.m1-four',
    kind: 'multi',
    prompt: bi(
      'Хостинг сдаёт серверы в аренду: клиент пишет заявку, через два дня инженер выдаёт ему сервер с доступом по SSH, а в конце месяца бухгалтерия выставляет счёт по договору. Каких свойств облака в этой схеме нет? Отметьте все.',
      'A hosting company rents out servers: the client files a request, two days later an engineer hands over a server with SSH access, and at the end of the month accounting bills the client under the contract. Which properties of a cloud are missing from this setup? Select all that apply.',
    ),
    options: [
      { id: 'self', text: bi('Самообслуживания', 'Self-service'), correct: true, why: bi('Клиент ждёт инженера два дня, а в облаке он заказал бы сервер сам за минуты.', 'The client waits two days for an engineer, while in a cloud it would order a server itself in minutes.') },
      { id: 'managed', text: bi('Управляемых услуг', 'Managed services'), correct: true, why: bi('Клиент получает голый сервер и всё на нём обслуживает сам, а управляемую базу или очередь ему никто не предлагает.', 'The client gets a bare server and looks after everything on it, and nobody offers it a managed database or queue.') },
      { id: 'iso', text: bi('Изоляции клиентов друг от друга', 'Isolation of clients from each other'), why: bi('Отдельный сервер у каждого клиента уже изолирует клиентов, только дорого: сервер нельзя поделить между ними.', 'A separate server per client already isolates the clients, only expensively: a server cannot be shared between them.') },
      { id: 'bill', text: bi('Учёта потребления', 'Usage accounting'), why: bi('Счёт по договору в схеме есть. Облако считало бы точнее, по фактически занятым ресурсам, но учёт как таковой здесь присутствует.', 'The setup has a bill under the contract. A cloud would count more precisely, by the resources actually used, but accounting as such is present.') },
    ],
    concepts: ['cozy.self-service', 'cozy.managed-service'],
  },
  mcq(
    'cozy.q.m1-platform',
    bi(
      'Хостинг поставил на свои серверы платформу для построения облаков и продаёт клиентам базы данных и виртуальные машины. Кому принадлежит получившееся облако и кто выставляет клиентам счета?',
      'A hosting company installed a platform for building clouds on its servers and sells databases and virtual machines to clients. Who owns the resulting cloud, and who bills the clients?',
    ),
    options(
      [bi('Хостингу: он поставил платформу на свои серверы и сам продаёт услуги', 'The hosting company: it runs the platform on its own servers and sells the services'), bi('Платформа — программа, которую поставщик ставит у себя. Облако, клиенты и деньги остаются у поставщика.', 'The platform is software the provider installs at home. The cloud, the clients and the money stay with the provider.')],
      [bi('Разработчикам платформы: они продают услуги, а хостинг их перепродаёт', 'The platform’s developers: they sell the services, and the hosting company resells them'), bi('Так устроена перепродажа публичного облака. Платформа для построения облаков ничего не продаёт сама и работает на серверах того, кто её поставил.', 'That is how reselling a public cloud works. A platform for building clouds sells nothing itself and runs on the servers of whoever installed it.')],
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
      'Этот курс о Cozystack, платформе для построения облаков с открытым исходным кодом. Пройдя его, вы сможете объяснить коллеге или руководителю, что такое Cozystack и из каких слоёв он состоит, как платформа делит ресурсы между клиентами и командами и как устроен её каталог услуг. Кроме того, вы сами закажете базу данных PostgreSQL и виртуальную машину сначала в консоли Cozystack, а потом командой kubectl, а в последнем модуле выведете узел на обслуживание и выключите другой узел, чтобы посмотреть, как платформа переживает отказ.\n\nВсё это вы будете делать в лабораторных работах, которые запускаются прямо во вкладке браузера. В них работает настоящий API Cozystack 1.8 и настоящая консоль Cozystack на трёх узлах, поэтому команды, ответы и сообщения об ошибках будут такими же, как на живой установке. Лабораторным нужен компьютер, а теорию, схемы и тесты можно проходить и с телефона: там вместо лабораторной вы увидите объяснение и записанный вывод настоящей платформы.\n\nКурс рассчитан примерно на десять часов и состоит из шести модулей. Он опирается на блоки [Linux](#/lesson/linux.terminal) и [Kubernetes](#/lesson/k8s-1.why) профессии DevOps-инженера: команды kubectl, поды, Deployment, Service, пространства имён и Helm вы уже знаете, и курс напоминает о них одной фразой со ссылкой на урок, а не объясняет заново.',
      'This course is about Cozystack, an open-source platform for building clouds. After it you will be able to explain to a colleague or a manager what Cozystack is and which layers it consists of, how the platform shares resources between clients and teams, and how its catalog of services works. You will also order a PostgreSQL database and a virtual machine yourself, first in the Cozystack console and then with kubectl, and in the last module you will take one node down for maintenance and power off another to see how the platform survives a failure.\n\nYou will do all of this in labs that start right in your browser tab. They run the real Cozystack 1.8 API and the real Cozystack console on three nodes, so commands, replies and error messages are the same as on a live installation. The labs need a computer, while the theory, the diagrams and the quizzes also work on a phone, where in place of a lab you see an explanation and the recorded output of the real platform.\n\nThe course takes about ten hours and has six modules. It builds on the [Linux](#/lesson/linux.terminal) and [Kubernetes](#/lesson/k8s-1.why) blocks of the DevOps engineer profession: you already know kubectl, pods, Deployments, Services, namespaces and Helm, and the course reminds you of them in a sentence with a link to the lesson instead of teaching them again.',
      'hook',
      ['Чему вы научитесь и как устроен курс', 'What you will learn and how the course works'],
    ),
    text(
      'situation',
      'Представьте, что вы пришли в команду платформы хостинговой компании «Веллум». Компания много лет сдаёт серверы в аренду, и устроено это просто: клиент пишет заявку, инженер подбирает сервер, ставит систему, выдаёт доступ по SSH, а в конце месяца бухгалтерия выставляет счёт по договору. В понедельник приходит письмо от интернет-магазина: «Нам нужен Postgres для заказов и виртуальная машина для старого сервиса учёта». Инженер потратит на это два дня, а клиент рассчитывал получить всё за десять минут, как в большом публичном облаке, и платить только за то, чем пользуется.\n\nРуководство «Веллума» решило, что пора строить своё облако. Прежде чем выбирать, на чём его строить, нужно договориться, что облако продаёт и чем оно отличается от сданного в аренду сервера.',
      'Imagine you have joined the platform team of a hosting company called Vellum. For many years the company has rented out servers, and the process is simple: a client files a request, an engineer picks a server, installs the system and hands over SSH access, and at the end of the month accounting bills the client under the contract. On Monday an online shop writes: “We need Postgres for orders and a virtual machine for the old accounting service.” The engineer will spend two days on it, while the client expected to get everything in ten minutes, as in a big public cloud, and to pay only for what it uses.\n\nVellum’s management has decided it is time to build its own cloud. Before choosing what to build it on, the team has to agree on what a cloud sells and how it differs from a rented server.',
      'hook',
    ),
    text(
      'services',
      'Облако продаёт услуги, которые клиент заказывает по запросу и сам собирает из них свою систему. Набор у разных облаков похож. Вычисления — это виртуальные машины нужного размера с выбранной операционной системой. Кластеры Kubernetes клиент получает готовыми, со своим control plane. Базы данных, очереди сообщений и кэши облако запускает по заказу и обслуживает само. Хранилище бывает двух видов: диски для машин и объектное хранилище, где файлы лежат в бакетах и читаются по HTTP через API, совместимый с S3. Сеть объединяет всё это: частные сети между машинами клиента, балансировщики нагрузки с внешними адресами и правила, кто к кому может обращаться.\n\nБольшая часть этих услуг продаётся как [[cozy.managed-service|управляемая услуга]]. Клиент не получает сервер с базой, за которым надо ухаживать. Он описывает, что ему нужно, например PostgreSQL с двумя копиями и диском на 10 ГиБ, а установку, копирование данных между копиями, обновления, резервные копии и восстановление после сбоев берёт на себя поставщик. Клиенту остаются адрес базы и учётные данные.\n\nПопробуйте разложить на услуги заявку, похожую на ту, что пришла в «Веллум».',
      'A cloud sells services that a client orders on request and assembles into its own system. The set is similar across clouds. Compute means virtual machines of the needed size with the chosen operating system. Kubernetes clusters come ready-made, each with its own control plane. Databases, message queues and caches are started on order and looked after by the cloud. Storage comes in two kinds: disks for machines, and object storage, where files sit in buckets and are read over HTTP through an S3-compatible API. Networking ties it all together: private networks between the client’s machines, load balancers with external addresses and rules about who may talk to whom.\n\nMost of these services are sold as a [[cozy.managed-service|managed service]]. The client does not get a server with a database to look after. It describes what it needs, for example PostgreSQL with two copies and a 10 GiB disk, and the provider takes care of installation, copying data between the copies, upgrades, backups and recovery after failures. The client is left with the database’s address and credentials.\n\nTry breaking a request like the one Vellum received into services.',
    ),
    quiz('split', 'cozy.q.m1-request-split', 'cozy.q.m1-managed'),
    text(
      'properties',
      'Набор услуг ещё не делает серверы облаком. «Веллум» и сейчас может по заявке поставить клиенту PostgreSQL, но это по-прежнему аренда с ручной работой инженера. Облаком набор серверов становится, когда у него появляются четыре свойства.\n\nПервое свойство — [[cozy.self-service|самообслуживание]]. Клиент сам заказывает, меняет и удаляет услуги через консоль или API, и заказ выполняет программа, а не инженер, поэтому он занимает минуты. Второе свойство — изоляция клиентов. Клиенты делят одни и те же серверы, но не видят чужих машин и баз, не могут обратиться к ним по сети и не мешают друг другу работать. Третье свойство — квоты. У каждого клиента есть предел процессоров, памяти и дисков, и заказ сверх предела облако отклоняет; без квот один клиент с двадцатью большими базами займёт память, на которую рассчитывали остальные. Четвёртое свойство — учёт потребления. Облако знает, сколько ресурсов и как долго занимал каждый клиент, и выставляет счёт за то, чем он пользовался.\n\nЭти свойства держатся друг за друга. Самообслуживание без квот опасно, изоляция без учёта не позволяет брать деньги за общие серверы, а квоты без самообслуживания никому не нужны, потому что инженер и так видит каждую заявку.',
      'A set of services does not yet make servers a cloud. Vellum can install PostgreSQL for a client on request even now, but that is still renting with an engineer’s manual work. A set of servers becomes a cloud when it gains four properties.\n\nThe first property is [[cozy.self-service|self-service]]. The client orders, changes and deletes services itself through a console or an API, and a program rather than an engineer carries out the order, so it takes minutes. The second property is client isolation. Clients share the same servers but do not see each other’s machines and databases, cannot reach them over the network and do not disturb each other’s work. The third property is quotas. Each client has a limit of CPU, memory and disk, and the cloud rejects an order beyond the limit; without quotas, one client with twenty large databases takes the memory the others counted on. The fourth property is usage accounting. The cloud knows how many resources each client used and for how long, and bills it for what it used.\n\nThese properties depend on each other. Self-service without quotas is dangerous, isolation without accounting does not let anyone charge for shared servers, and quotas without self-service are pointless, because an engineer sees every request anyway.',
    ),
    quiz('props', 'cozy.q.m1-quota', 'cozy.q.m1-four'),
    text(
      'platform',
      'Большие публичные облака написали программы, которые дают эти свойства, сами, и на это ушли годы работы тысяч инженеров. Хостинговой компании вроде «Веллума» или команде платформы внутри крупной компании такой путь не подходит. Им нужна [[cozy.cloud-platform|платформа для построения облаков]]: программа, которую поставщик ставит на свои серверы и которая превращает их в облако с управляемыми услугами, самообслуживанием, изоляцией, квотами и учётом. Сама платформа ничего не продаёт. Облако, его клиенты и счета остаются у того, кто её поставил, а платформа делает за его инженеров ту работу, которую сейчас в «Веллуме» делают руками.\n\nCozystack, о котором этот курс, и есть такая платформа. В следующем уроке разберёмся, почему её построили на Kubernetes и чем она отличается от других способов построить облако.',
      'The big public clouds wrote the programs that provide these properties themselves, and it took years of work by thousands of engineers. That path does not suit a hosting company like Vellum or a platform team inside a large company. What they need is a [[cozy.cloud-platform|platform for building clouds]]: software that the provider installs on its own servers and that turns them into a cloud with managed services, self-service, isolation, quotas and accounting. The platform itself sells nothing. The cloud, its clients and the bills stay with whoever installed it, and the platform does for their engineers the work that Vellum now does by hand.\n\nCozystack, which this course is about, is such a platform. The next lesson explains why it was built on Kubernetes and how it differs from other ways of building a cloud.',
    ),
    quiz('whose', 'cozy.q.m1-platform'),
    ...more(
      text(
        'inhouse',
        'Облако нужно не только тем, кто продаёт услуги наружу. В крупной компании десятки команд разработки, и каждой нужны базы данных, очереди и машины для тестовых стендов. Если всё это выдаёт отдел эксплуатации по заявкам, команды ждут неделями, а серверы стоят наполовину пустыми. Команда платформы, которая ставит у себя платформу для построения облаков, получает внутреннее облако: команды разработки становятся его клиентами, заказывают услуги сами, каждая в пределах своей квоты, а учёт показывает, какой отдел сколько потребляет. Свойства облака при этом те же четыре, меняется только то, кто платит по счёту.\n\nОпределение облачных вычислений, на которое часто ссылаются, дал американский институт стандартов NIST в 2011 году. В нём пять свойств: самообслуживание по запросу, доступ по сети, общий пул ресурсов, быстрая эластичность и измеряемая услуга. Четыре свойства этого урока ближе к взгляду поставщика: общий пул требует изоляции и квот, а измеряемая услуга означает учёт.',
        'Clouds are not only for those who sell services to outsiders. A large company has dozens of development teams, and each needs databases, queues and machines for test environments. If the operations department hands all of that out on request, teams wait for weeks and servers stand half empty. A platform team that installs a platform for building clouds gets an internal cloud: the development teams become its clients and order services themselves, each within its quota, and accounting shows which department uses how much. The properties of the cloud are the same four, and only who pays the bill changes.\n\nThe definition of cloud computing that people often cite was given by the US standards institute NIST in 2011. It names five characteristics: on-demand self-service, broad network access, resource pooling, rapid elasticity and measured service. The four properties of this lesson are closer to the provider’s view: a shared pool needs isolation and quotas, and a measured service means accounting.',
      ),
    ),
    text(
      'summary',
      'Облако продаёт услуги по запросу, и большая их часть управляемые: клиент описывает, что ему нужно, а поставщик обслуживает. Серверы становятся облаком, когда у них есть самообслуживание, изоляция клиентов, квоты и учёт потребления. Платформа для построения облаков даёт эти свойства тому, кто ставит её на свои серверы, и Cozystack — одна из таких платформ.',
      'A cloud sells services on request, and most of them are managed: the client describes what it needs, and the provider looks after it. Servers become a cloud when they have self-service, client isolation, quotas and usage accounting. A platform for building clouds gives these properties to whoever installs it on their servers, and Cozystack is one such platform.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
