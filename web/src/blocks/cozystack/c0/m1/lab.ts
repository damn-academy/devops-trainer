// Module 1, lab lesson «Первая встреча с платформой» (lab c0.first-look). The
// learner lists the three nodes and their capacity, the ApplicationDefinitions
// (postgres, vm-instance), the kinds of the apps.cozystack.io group
// (postgreses, tenants) and opens the catalog in the console. The lesson
// introduces the console, the catalog and the application API; after the lab
// a folded section explains the result with the real 1.8.0 output from
// cozystack/goldens/1.8.0/transcripts/01-platform-overview.txt, and one
// question checks what the learner saw.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, lab, mcq, more, options, quiz, src, text } from './shared';

export const LAB_FIRST_LOOK_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m1-lab-namespaced',
    bi(
      'В выводе `kubectl api-resources --api-group=apps.cozystack.io` у видов `Postgres`, `VMInstance` и `Tenant` в столбце `NAMESPACED` стоит `true`. Что это значит для облака «Веллума»?',
      'In the output of `kubectl api-resources --api-group=apps.cozystack.io` the kinds `Postgres`, `VMInstance` and `Tenant` have `true` in the `NAMESPACED` column. What does this mean for Vellum’s cloud?',
    ),
    options(
      [bi('Заказы создаются в пространствах имён, поэтому заказы разных команд можно разложить по разным пространствам', 'Orders are created in namespaces, so the orders of different teams can be kept in different namespaces'), bi('Пространство имён — граница, по которой Kubernetes применяет права и квоты. На ней платформа строит изоляцию команд, о которой рассказывает модуль 3.', 'A namespace is the boundary at which Kubernetes applies access permissions and quotas. The platform builds team isolation on it, which module 3 covers.')],
      [bi('Каждое приложение получает свой кластер Kubernetes', 'Every application gets a Kubernetes cluster of its own'), bi('Столбец говорит только о том, где лежит объект. Приложения команд работают в одном кластере платформы, и заказы каждой команды лежат в пространстве имён этой команды.', 'The column only says where the object lives. The teams’ applications run in one platform cluster, and each team’s orders live in that team’s namespace.')],
      [bi('Эти виды доступны только администратору платформы', 'These kinds are available only to the platform administrator'), bi('Кто может создавать объекты, решают права доступа, а не столбец `NAMESPACED`. Команды заказывают приложения в своих пространствах имён сами.', 'Access permissions decide who may create objects, not the `NAMESPACED` column. Teams order applications in their own namespaces themselves.')],
    ),
    ['cozy.apps-api'],
  ),
  {
    id: 'cozy.q.m1-lab-console',
    kind: 'multi',
    prompt: bi(
      'Команда «Веллума» заказала базу данных в консоли Cozystack, а администратор потом нашёл тот же заказ командой kubectl. Что из этого верно о консоли?',
      'A Vellum team ordered a database in the Cozystack console, and the administrator later found the same order with kubectl. Which of these is true of the console?',
    ),
    options: [
      { id: 'api', text: bi('Консоль отправила заказ в тот же API, от имени вошедшего пользователя', 'The console sent the order to the same API, on behalf of the signed-in user'), correct: true, why: bi('Своей базы данных у консоли нет, поэтому заказ из консоли виден и в kubectl, а права проверяются те же.', 'The console has no database of its own, so an order made in the console is visible in kubectl too, and the same permissions are checked.') },
      { id: 'form', text: bi('Форму заказа консоль построила по описанию приложения в API', 'The console built the order form from the application description in the API'), correct: true, why: bi('Карточки и формы консоль строит по объектам ApplicationDefinition, которые выводит и kubectl.', 'The console builds its cards and forms from the ApplicationDefinition objects that kubectl lists too.') },
      { id: 'own-db', text: bi('Консоль сначала записала заказ в свою базу и только потом передала его в Kubernetes', 'The console first wrote the order into its own database and only then passed it to Kubernetes'), why: bi('Отдельной базы заказов у консоли нет: единственное место, где лежит заказ, — API Kubernetes.', 'The console has no separate order database: the Kubernetes API is the only place where the order lives.') },
      { id: 'admin', text: bi('Через консоль заказ проходит с правами администратора платформы, кто бы ни вошёл', 'An order made in the console goes through with the platform administrator’s permissions, whoever signed in'), why: bi('Консоль действует от имени вошедшего пользователя, поэтому пользователь с меньшими правами и карточек видит меньше.', 'The console acts on behalf of the signed-in user, so a user with fewer permissions also sees fewer cards.') },
    ],
    concepts: ['cozy.console'],
  },
  {
    id: 'cozy.q.m1-lab-catalog',
    kind: 'multi',
    prompt: bi(
      'Что из этого команда «Веллума» найдёт в каталоге приложений Cozystack и сможет заказать сама?',
      'Which of these will a Vellum team find in the Cozystack application catalog and be able to order itself?',
    ),
    options: [
      { id: 'pg', text: bi('Базу данных PostgreSQL', 'A PostgreSQL database'), correct: true, why: bi('Postgres описан объектом ApplicationDefinition `postgres` и заказывается как вид `Postgres`.', 'Postgres is described by the `postgres` ApplicationDefinition and is ordered as the `Postgres` kind.') },
      { id: 'vm', text: bi('Виртуальную машину и её диск', 'A virtual machine and its disk'), correct: true, why: bi('Для них в каталоге есть описания `vm-instance` и `vm-disk`.', 'The catalog has the `vm-instance` and `vm-disk` descriptions for them.') },
      { id: 'k8s', text: bi('Свой кластер Kubernetes', 'A Kubernetes cluster of its own'), correct: true, why: bi('Кластер Kubernetes для клиента — тоже приложение каталога, о нём рассказывает модуль 5.', 'A Kubernetes cluster for a client is also a catalog application; module 5 covers it.') },
      { id: 'node', text: bi('Ещё один узел `srv4` в кластере платформы', 'Another node, `srv4`, in the platform cluster'), why: bi('Узлы — нижний слой платформы, их добавляет администратор платформы. Клиент заказывает услуги, которые работают на этих узлах.', 'Nodes are the platform’s lowest layer, and the platform administrator adds them. A client orders services that run on those nodes.') },
    ],
    concepts: ['cozy.catalog'],
  },
];

export const labFirstLook: Lesson = {
  id: `${C0}.lab-first-look`,
  block: C0,
  title: bi('Лабораторная работа «Первая встреча с платформой»', 'Lab: a first look at the platform'),
  summary: bi(
    'Вы запускаете Cozystack во вкладке браузера, смотрите на три его узла и их ёмкость, находите в API описания приложений каталога и группу `apps.cozystack.io`, а потом открываете тот же каталог в консоли Cozystack.',
    'You start Cozystack in a browser tab, look at its three nodes and their capacity, find the catalog’s application descriptions and the `apps.cozystack.io` group in the API, and then open the same catalog in the Cozystack console.',
  ),
  introduces: ['cozy.console', 'cozy.catalog', 'cozy.apps-api'],
  uses: ['cozy.cozystack', 'cozy.managed-service', 'cozy.self-service', 'k8s.node', 'k8s.crd', 'k8s.namespace'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.intro, S.apps, S.api, S.aggregation]),
  sections: [
    text(
      'why',
      'Прежде чем спорить о Cozystack на встрече в «Веллуме», полезно один раз посмотреть на него своими глазами. Платформа, о которой говорили два прошлых урока, состоит из обычных объектов Kubernetes, и почти всё о ней можно узнать командами kubectl ([урок «Первый под»](/ru/lesson/k8s-1.first-pod) показывает, как ими пользоваться). В этой лабораторной вы найдёте три вещи, на которых построено самообслуживание: узлы с их ресурсами, каталог услуг и API, через который эти услуги заказывают.\n\nКаталог услуг платформы называется [[cozy.catalog|каталогом приложений]]. В нём перечислено всё, что клиент может заказать: базы данных, очереди, виртуальные машины и их диски, кластеры Kubernetes. Каждое приложение каталога описано объектом ApplicationDefinition, о котором подробно рассказывает модуль 2. По этим описаниям платформа добавляет в API Kubernetes группу [[cozy.apps-api|`apps.cozystack.io`]], где у каждого приложения свой вид объектов, например `Postgres` или `VMInstance`. Её обслуживает программа cozystack-api, подключённая к API-серверу через API Aggregation Layer, то есть механизм Kubernetes, который передаёт запросы к отдельной группе API другой программе. Поэтому заказ базы данных выглядит для kubectl так же, как создание Deployment. Тот же каталог показывает [[cozy.console|консоль Cozystack]], веб-приложение для клиентов и администраторов. Своей базы данных у консоли нет: она обращается к тому же API от имени вошедшего пользователя и строит карточки и формы по тем же описаниям приложений.',
      'Before arguing about Cozystack at Vellum’s meeting, it helps to see it with your own eyes once. The platform the previous two lessons talked about is made of ordinary Kubernetes objects, and you can learn almost everything about it with kubectl commands ([the lesson “The first pod”](/en/lesson/k8s-1.first-pod) shows how to use them). In this lab you will find three things self-service rests on: the nodes with their resources, the service catalog, and the API through which the services are ordered.\n\nThe platform’s service catalog is called the [[cozy.catalog|application catalog]]. It lists everything a client can order: databases, queues, virtual machines and their disks, Kubernetes clusters. Each application of the catalog is described by an ApplicationDefinition object, which module 2 covers in detail. From these descriptions the platform adds the group [[cozy.apps-api|`apps.cozystack.io`]] to the Kubernetes API, where every application has a kind of its own, for example `Postgres` or `VMInstance`. The cozystack-api program serves the group, plugged into the API server through the API Aggregation Layer, the Kubernetes mechanism that hands the requests for one API group to another program. That is why, for kubectl, ordering a database looks the same as creating a Deployment. The [[cozy.console|Cozystack console]], the web application for clients and administrators, shows the same catalog. The console has no database of its own: it calls the same API on behalf of the signed-in user and builds its cards and forms from the same application descriptions.',
      'hook',
      ['Зачем эта лабораторная', 'Why this lab'],
    ),
    text(
      'plan',
      'Кнопка «Запустить лабораторную» разворачивает платформу на весь экран. Первый запуск занимает около минуты, а на медленном компьютере или при медленной сети и дольше. Пока вкладка открыта, платформа остаётся в её памяти, и следующие лабораторные открываются за несколько секунд. Если перезагрузить страницу или вернуться к курсу позже, платформа запускается заново и восстанавливает сохранённое состояние, и это снова занимает около минуты. Слева будут шаги с командами, по которым можно щёлкнуть, справа терминал и консоль, а над ними строка, где выбирается, от чьего имени работают kubectl и консоль; в этой лабораторной достаточно администратора платформы. Сначала вы выведете узлы `srv1`, `srv2` и `srv3` и посмотрите, сколько процессоров и памяти у одного из них. Затем найдёте в списке ApplicationDefinition описания `postgres` и `vm-instance`, выведете виды группы `apps.cozystack.io` и откроете каталог в консоли. Цели отмечаются сами, когда платформа видит нужное состояние, а кнопка «Вернуться к уроку» сворачивает лабораторную, не останавливая платформу. Клавиша Tab в терминале дополняет команду, поэтому, чтобы выйти из терминала с клавиатуры к шагам и кнопкам, нажмите Esc и сразу за ней Tab (Shift+Tab ведёт к предыдущему элементу); это сочетание написано и в заголовке терминала.',
      'The “Start the lab” button opens the platform full screen. The first start takes about a minute, and longer on a slow computer or a slow network. While the tab stays open, the platform stays in its memory, and the next labs open in a few seconds. If you reload the page or come back to the course later, the platform starts again and restores its saved state, which again takes about a minute. On the left are the steps with commands you can click, on the right the terminal and the console, and above them a bar where you choose who kubectl and the console act as; the platform administrator is enough for this lab. First you list the nodes `srv1`, `srv2` and `srv3` and see how much CPU and memory one of them has. Then you find the `postgres` and `vm-instance` descriptions in the list of ApplicationDefinitions, list the kinds of the `apps.cozystack.io` group and open the catalog in the console. The goals tick themselves when the platform sees the needed state, and the “Back to the lesson” button folds the lab away without stopping the platform. In the terminal the Tab key completes a command, so to leave the terminal for the steps and buttons with the keyboard, press Esc and then Tab (Shift+Tab goes to the previous control); the terminal’s header names this combination too.',
      'try',
      ['Что вы сделаете', 'What you will do'],
    ),
    lab('c0.first-look'),
    ...more(
      text(
        'seen',
        'Узлы платформы работают под Talos Linux, и это видно в столбце `OS-IMAGE`. Вот как выглядит та же команда на настоящей установке Cozystack 1.8.0 с одним узлом, где записаны эталонные выводы этого курса:\n\n```\n$ kubectl get nodes -o wide\nNAME      STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE          KERNEL-VERSION          CONTAINER-RUNTIME\ncozy-01   Ready    control-plane   12d   v1.37.1   10.43.250.10   <none>        Talos (v1.14.2)   6.18.54-talos (amd64)   containerd://2.3.6\n```\n\nВ лабораторной узлов три, и `kubectl describe node` показывает у каждого раздел `Allocatable` с процессорами и памятью, которые скедулер может раздать подам, а ниже, в `Allocated resources`, сколько из них уже заняли поды. Из этих чисел складывается всё, что платформа может дать клиентам: квоты команд в модуле 3 будут делить эту ёмкость.\n\nСписок ApplicationDefinition — это каталог приложений в виде объектов API. На эталонной установке в нём 29 строк, и среди них те, что понадобятся в курсе:\n\n```\n$ kubectl get applicationdefinitions\nNAME                  AGE\nbucket                12d\nclickhouse            12d\n...\npostgres              12d\n...\ntenant                12d\n...\nvm-disk               12d\nvm-instance           12d\nvpn                   12d\n```\n\nКаждому описанию соответствует вид объектов в группе `apps.cozystack.io`. Команда `kubectl api-resources` показывает, что `postgres` превратился в ресурс `postgreses` вида `Postgres`, а `vm-instance` в `vminstances` вида `VMInstance`. Обратите внимание на столбец `NAMESPACED`: все эти объекты создаются в пространствах имён, поэтому заказы разных клиентов разложены по разным пространствам. Вид `Tenant` из той же группы описывает такое пространство клиента, и ему посвящён весь модуль 3.\n\n```\n$ kubectl api-resources --api-group=apps.cozystack.io\nNAME                   SHORTNAMES   APIVERSION                   NAMESPACED   KIND\nbuckets                             apps.cozystack.io/v1alpha1   true         Bucket\n...\npostgreses                          apps.cozystack.io/v1alpha1   true         Postgres\n...\ntenants                             apps.cozystack.io/v1alpha1   true         Tenant\n...\nvmdisks                             apps.cozystack.io/v1alpha1   true         VMDisk\nvminstances                         apps.cozystack.io/v1alpha1   true         VMInstance\n```\n\nВ консоли тот же каталог называется Marketplace и разбит на разделы IaaS, PaaS и NaaS: в IaaS лежат машины, диски, кластеры Kubernetes, бакеты и частные сети, в PaaS базы данных и очереди, в NaaS сетевые услуги. Консоль строит карточки по тем же ApplicationDefinition, которые выводит команда, поэтому каждой карточке соответствует строка списка. Обратного соответствия нет: служебные приложения вроде `tenant`, `monitoring` и `ingress` консоль показывает не в Marketplace, а на страницах тенанта и администратора, а пользователь с меньшими правами видит меньше карточек. Главное, что стоит вынести из лабораторной: консоль, kubectl и Terraform обращаются к одному и тому же API, и в модуле 4 вы закажете базу данных сначала в консоли, а потом через kubectl.',
        'The platform’s nodes run Talos Linux, as the `OS-IMAGE` column shows. Here is the same command on the real single-node Cozystack 1.8.0 installation where this course’s reference outputs were recorded:\n\n```\n$ kubectl get nodes -o wide\nNAME      STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE          KERNEL-VERSION          CONTAINER-RUNTIME\ncozy-01   Ready    control-plane   12d   v1.37.1   10.43.250.10   <none>        Talos (v1.14.2)   6.18.54-talos (amd64)   containerd://2.3.6\n```\n\nThe lab has three nodes, and `kubectl describe node` shows for each an `Allocatable` section with the CPU and memory the scheduler may hand out to pods and, further down under `Allocated resources`, how much of it pods already take. Everything the platform can give its clients is made of these numbers: the team quotas of module 3 divide this capacity.\n\nThe list of ApplicationDefinitions is the application catalog in the form of API objects. On the reference installation it has 29 rows, among them the ones this course needs:\n\n```\n$ kubectl get applicationdefinitions\nNAME                  AGE\nbucket                12d\nclickhouse            12d\n...\npostgres              12d\n...\ntenant                12d\n...\nvm-disk               12d\nvm-instance           12d\nvpn                   12d\n```\n\nEach description has a matching kind in the `apps.cozystack.io` group. `kubectl api-resources` shows that `postgres` became the `postgreses` resource of kind `Postgres`, and `vm-instance` became `vminstances` of kind `VMInstance`. Note the `NAMESPACED` column: all these objects are created in namespaces, so the orders of different clients are kept in different namespaces. The `Tenant` kind of the same group describes such a client space, and all of module 3 is about it.\n\n```\n$ kubectl api-resources --api-group=apps.cozystack.io\nNAME                   SHORTNAMES   APIVERSION                   NAMESPACED   KIND\nbuckets                             apps.cozystack.io/v1alpha1   true         Bucket\n...\npostgreses                          apps.cozystack.io/v1alpha1   true         Postgres\n...\ntenants                             apps.cozystack.io/v1alpha1   true         Tenant\n...\nvmdisks                             apps.cozystack.io/v1alpha1   true         VMDisk\nvminstances                         apps.cozystack.io/v1alpha1   true         VMInstance\n```\n\nIn the console the same catalog is called Marketplace and is split into the IaaS, PaaS and NaaS sections: IaaS holds machines, disks, Kubernetes clusters, buckets and private networks, PaaS holds databases and queues, and NaaS holds network services. The console builds its cards from the same ApplicationDefinitions the command lists, so every card matches a row of the list. The reverse does not hold: the console shows system applications such as `tenant`, `monitoring` and `ingress` on the tenant and administrator pages rather than in the Marketplace, and a user with fewer permissions sees fewer cards. The main thing to take from this lab is that the console, kubectl and Terraform all talk to the same API, and in module 4 you will order a database first in the console and then with kubectl.',
        'review',
        ['После лабораторной: что вы увидели', 'After the lab: what you saw'],
      ),
    ),
    quiz('seen-check', 'cozy.q.m1-lab-namespaced', 'cozy.q.m1-lab-console', 'cozy.q.m1-lab-catalog'),
  ],
};
