// The last lesson of module 1: a recap and the module test (six items, four
// kinds, with an application item on a real command of the lab).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, options, src, text } from './shared';

export const M1_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m1f-api-group',
    kind: 'fill-command',
    prompt: bi(
      'Допишите команду так, чтобы она вывела все виды приложений каталога Cozystack, которые можно заказать через kubectl.',
      'Complete the command so that it lists every kind of Cozystack catalog application that can be ordered with kubectl.',
    ),
    template: 'kubectl api-resources --api-group=___',
    answers: ['apps.cozystack.io'],
    misconceptions: [
      { match: 'api-group=cozystack\\.io\\s*$', why: bi('В группе `cozystack.io` лежат служебные виды платформы, например ApplicationDefinition и Package. Приложения, которые заказывают клиенты, собраны в группе `apps.cozystack.io`.', 'The `cozystack.io` group holds the platform’s own kinds, such as ApplicationDefinition and Package. The applications clients order are in the `apps.cozystack.io` group.') },
      { match: 'api-group=apps\\s*$', why: bi('Группа `apps` — встроенная группа Kubernetes с Deployment и StatefulSet. Приложения Cozystack лежат в группе `apps.cozystack.io`.', 'The `apps` group is the built-in Kubernetes group with Deployments and StatefulSets. Cozystack applications are in the `apps.cozystack.io` group.') },
    ],
    explain: bi(
      'Группу `apps.cozystack.io` обслуживает cozystack-api через API Aggregation Layer. В ней у каждого приложения каталога свой вид: `Postgres`, `VMInstance`, `Tenant` и другие.',
      'cozystack-api serves the `apps.cozystack.io` group through the API Aggregation Layer. Every catalog application has a kind of its own there: `Postgres`, `VMInstance`, `Tenant` and others.',
    ),
    concepts: ['cozy.apps-api'],
  },
  mcq(
    'cozy.q.m1f-catalog-match',
    bi(
      'Администратор вывел список описаний приложений:\n\n```\n$ kubectl get applicationdefinitions\nNAME                  AGE\n...\npostgres              12d\nredis                 12d\n...\nvm-disk               12d\nvm-instance           12d\n```\n\nОн открывает раздел Marketplace в консоли Cozystack под той же учётной записью. Что он там увидит?',
      'An administrator listed the application descriptions:\n\n```\n$ kubectl get applicationdefinitions\nNAME                  AGE\n...\npostgres              12d\nredis                 12d\n...\nvm-disk               12d\nvm-instance           12d\n```\n\nThey open the Marketplace in the Cozystack console with the same account. What will they see there?',
    ),
    options(
      [bi('Карточки тех же приложений, включая `Postgres` и `VMInstance`', 'Cards for the same applications, including `Postgres` and `VMInstance`'), bi('Консоль строит карточки по тем же ApplicationDefinition, поэтому каждая карточка соответствует строке списка. Служебные приложения вроде `tenant` и `monitoring` консоль показывает не в Marketplace, а на страницах тенанта и администратора.', 'The console builds its cards from the same ApplicationDefinitions, so every card matches a row of the list. Service applications such as `tenant` and `monitoring` appear on the tenant and administrator pages rather than in the Marketplace.')],
      [bi('Свой каталог, который консоль хранит в собственной базе данных, отдельно от API', 'A catalog of its own, which the console keeps in its own database, apart from the API'), bi('Своей базы данных у консоли нет: она читает API Kubernetes от имени пользователя.', 'The console has no database of its own: it reads the Kubernetes API on behalf of the user.')],
      [bi('Только приложения, которые кто-то уже заказал', 'Only the applications someone has already ordered'), bi('Каталог показывает то, что можно заказать, а заказанные приложения консоль показывает на другой странице.', 'The catalog shows what can be ordered, and the console shows ordered applications on another page.')],
    ),
    ['cozy.console', 'cozy.catalog'],
  ),
  {
    id: 'cozy.q.m1f-properties',
    kind: 'match',
    prompt: bi('Сопоставьте свойство облака с тем, как его замечает клиент.', 'Match each property of a cloud with how a client notices it.'),
    pairs: [
      { id: 'self', left: bi('самообслуживание', 'self-service'), right: bi('база данных готова через несколько минут после заказа, без заявки инженеру', 'the database is ready a few minutes after the order, without a ticket to an engineer') },
      { id: 'iso', left: bi('изоляция клиентов', 'client isolation'), right: bi('машины соседнего клиента не видны и недоступны по сети', 'the neighboring client’s machines are neither visible nor reachable over the network') },
      { id: 'quota', left: bi('квоты', 'quotas'), right: bi('база сверх предела памяти не запускается, и платформа объясняет, какой предел превышен', 'a database beyond the memory limit does not start, and the platform explains which limit is exceeded') },
      { id: 'acct', left: bi('учёт потребления', 'usage accounting'), right: bi('в счёте указано, сколько часов работали машины и базы', 'the bill shows how many hours the machines and databases ran') },
    ],
    concepts: ['cozy.self-service'],
  },
  {
    id: 'cozy.q.m1f-loop-order',
    kind: 'order',
    prompt: bi(
      'Клиент заказал PostgreSQL с двумя копиями, и позже узел с основной копией выключился. Расставьте события в том порядке, в котором они происходят.',
      'A client ordered PostgreSQL with two copies, and later the node with the primary copy went down. Put the events in the order in which they happen.',
    ),
    steps: [
      { id: 'write', text: bi('Заказ записывается в API как желаемое состояние: две копии', 'The order is written into the API as the desired state: two copies') },
      { id: 'create', text: bi('Оператор базы данных создаёт поды и тома для двух копий и делает одну из них основной', 'The database operator creates pods and volumes for two copies and makes one of them the primary') },
      { id: 'fail', text: bi('Узел с основной копией выключается', 'The node with the primary copy goes down') },
      { id: 'see', text: bi('Оператор сравнивает описание с действительностью и видит, что основная копия не отвечает', 'The operator compares the description with reality and sees that the primary copy does not answer') },
      { id: 'heal', text: bi('Оператор делает основной оставшуюся копию, и Service для записи ведёт на неё', 'The operator makes the remaining copy the primary, and the Service for writes points to it') },
    ],
    explain: bi(
      'Это цикл согласования из блока Kubernetes, применённый к управляемой услуге. Желаемое состояние не меняется после сбоя, поэтому оператор продолжает приводить к нему базу. Вторую копию на месте выключенной он вернёт, когда узел снова включат: том этой копии лежит на его диске.',
      'This is the reconcile loop from the Kubernetes block applied to a managed service. The desired state does not change after the failure, so the operator keeps bringing the database to it. It brings the second copy back once the node is powered on again, because that copy’s volume sits on the node’s disk.',
    ),
    concepts: ['k8s.operator', 'cozy.managed-service'],
  },
  mcq(
    'cozy.q.m1f-not-cloud',
    bi(
      'Какое описание Cozystack верное?',
      'Which description of Cozystack is correct?',
    ),
    options(
      [bi('Открытая платформа, на которой поставщик строит своё облако', 'An open-source platform on which a provider builds its own cloud'), bi('Cozystack — платформа для построения облаков. Облако строит и продаёт тот, кто её поставил.', 'Cozystack is a platform for building clouds. The cloud is built and sold by whoever installed it.')],
      [bi('Публичное облако, в котором можно арендовать базы данных и виртуальные машины', 'A public cloud where databases and virtual machines can be rented'), bi('У Cozystack нет своего облака: он работает только на серверах тех, кто его установил.', 'Cozystack has no cloud of its own: it runs only on the servers of those who installed it.')],
      [bi('Система виртуализации для машин, которой нужна платная лицензия на каждый сервер', 'A virtualization system for machines that needs a paid license for every server'), bi('Cozystack распространяется под Apache 2.0 бесплатно, а в его каталоге не только машины, но и базы данных и кластеры Kubernetes.', 'Cozystack is free under Apache 2.0, and its catalog holds databases and Kubernetes clusters as well as machines.')],
    ),
    ['cozy.cozystack', 'cozy.cloud-platform'],
  ),
  {
    id: 'cozy.q.m1f-k8s-why',
    kind: 'multi',
    prompt: bi(
      'Почему управляемую базу данных удобно строить на Kubernetes? Отметьте все подходящие ответы.',
      'Why is a managed database convenient to build on Kubernetes? Select all that apply.',
    ),
    options: [
      { id: 'op', text: bi('Для PostgreSQL уже есть операторы, которые создают копии и переключаются на них после сбоев', 'PostgreSQL already has operators that create copies and switch over to one after failures'), correct: true, why: bi('Оператор делает работу, которую иначе делал бы дежурный инженер.', 'The operator does the work an on-call engineer would otherwise do.') },
      { id: 'api', text: bi('Заказ — объект API, а значит, его можно сделать и в консоли, и командой kubectl', 'An order is an API object, so it can be placed both in the console and with kubectl'), correct: true, why: bi('Все двери ведут в одно API, и правила доступа проверяются в одном месте.', 'Every entrance leads to one API, and access rules are checked in one place.') },
      { id: 'ssh', text: bi('Клиент может зайти по SSH на узел и поправить базу сам', 'The client can log in to a node over SSH and fix the database itself'), why: bi('В управляемой услуге клиент не получает доступа к узлам, а узлы на Talos Linux входа по SSH не имеют вовсе.', 'In a managed service the client gets no access to the nodes, and nodes on Talos Linux have no SSH login at all.') },
      { id: 'nodb', text: bi('В Kubernetes базы данных не нуждаются в дисках', 'In Kubernetes databases do not need disks'), why: bi('Базе нужны тома, и платформа даёт их через хранилище, о котором рассказывает модуль 2.', 'A database needs volumes, and the platform provides them through storage, which module 2 covers.') },
    ],
    concepts: ['k8s.operator', 'cozy.managed-service'],
  },
];

export const m1Final: Lesson = {
  id: `${C0}.m1-final`,
  block: C0,
  title: bi('Итоги модуля 1 и тест', 'Module 1 summary and quiz'),
  summary: bi(
    'Тест модуля проверяет, как складываются вместе услуги облака, его четыре свойства, цикл согласования и то, что вы увидели в лабораторной.',
    'The module quiz checks how a cloud’s services, its four properties, the reconcile loop and what you saw in the lab fit together.',
  ),
  introduces: [],
  uses: ['cozy.managed-service', 'cozy.self-service', 'cozy.cloud-platform', 'cozy.cozystack', 'cozy.console', 'cozy.catalog', 'cozy.apps-api', 'k8s.operator'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: VERIFIED,
  sources: src([S.intro, S.apps, S.api]),
  sections: [
    text(
      'recap',
      'Модуль начался с вопроса, что продаёт облако, и закончился тем, что вы своими глазами увидели его каталог. Облако продаёт услуги по запросу, большая часть которых управляемые: клиент описывает, что ему нужно, а поставщик держит услугу в рабочем состоянии. Серверы становятся облаком, когда у них есть самообслуживание, изоляция клиентов, квоты и учёт. На Kubernetes такую услугу собирают из объекта API с желаемым состоянием и оператора, который держит её в этом состоянии. Cozystack — платформа для построения облаков с открытым кодом, которая собирает всё это вместе, и в лабораторной вы видели, что её каталог состоит из объектов ApplicationDefinition, заказы делаются через группу `apps.cozystack.io`, а консоль показывает тот же каталог через то же API. Тест ниже состоит из шести заданий и занимает около десяти минут.',
      'The module began with the question of what a cloud sells and ended with you seeing its catalog with your own eyes. A cloud sells services on request, most of them managed: the client describes what it needs, and the provider keeps the service working. Servers become a cloud when they have self-service, client isolation, quotas and accounting. On Kubernetes such a service is made of an API object with a desired state and an operator that keeps the service in that state. Cozystack is an open-source platform for building clouds that puts all of this together, and in the lab you saw that its catalog consists of ApplicationDefinition objects, orders go through the `apps.cozystack.io` group, and the console shows the same catalog through the same API. The quiz below has six items and takes about ten minutes.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 1', 'Module 1 quiz'), items: M1_FINAL_QUIZ.map((q) => q.id) },
    text(
      'next',
      'В модуле 2 вы разберёте Cozystack на слои снизу вверх: серверы и Talos Linux, управляющий кластер Kubernetes, хранилище, сеть и виртуализацию, а над ними пакеты, из которых платформа ставит сама себя. Это пригодится каждый раз, когда что-то перестанет работать и нужно будет понять, в каком слое искать причину.',
      'In module 2 you take Cozystack apart into layers from the bottom up: the servers and Talos Linux, the management Kubernetes cluster, storage, networking and virtualization, and above them the packages from which the platform installs itself. This will help every time something stops working and you need to know which layer to look for the cause in.',
      'review',
      ['Что дальше', 'What comes next'],
    ),
  ],
};
