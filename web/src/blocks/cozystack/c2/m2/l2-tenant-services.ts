// Module 2, lesson 2 «Что включить тенанту». The tenant's services
// (packages/apps/tenant/values.yaml:8–43): etcd, monitoring, ingress, gateway,
// seaweedfs, computeplane. Each one that is on is installed as a tenant module,
// a HelmRelease in the tenant's own namespace (templates/ingress.yaml,
// monitoring.yaml, etcd.yaml, seaweedfs.yaml, gateway.yaml: labelled
// internal.cozystack.io/tenantmodule), so its pods run in that namespace and
// count against the tenant's quota. A tenant that does not run a service uses
// the nearest ancestor's: the namespace labels namespace.cozystack.io/{etcd,
// ingress,gateway,monitoring,seaweedfs} name that ancestor
// (templates/namespace.yaml:29–60, :97–103; stand-c2-2026-12-24/01: every
// child of c2rec shows INGRESS and MONITORING tenant-root; transcripts/02).
// The tenant's etcd: in v1.8.0 every new Kubernetes cluster runs an etcd of its own (EtcdCluster <release>-etcd and
// the Kamaji DataStore <namespace>.<release>, packages/apps/kubernetes/README.md:59, templates/etcd.yaml,
// _helpers.tpl:290–314); a cluster that already runs on its tenant's shared etcd keeps it (persona p36 Ханна,
// 31.12.2026: module 9 said «own etcd», this lesson said the tenant's etcd is what clusters need).
// The living model «Дерево тенантов» of C0 (c0/m3/explainers/tree.ts).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, look, mcq, options, quiz, S, src, summary, text } from '../shared';

export const SERVICES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-svc-inherit',
    bi('У `vellum` нет своего ingress, а у `nordline` его включили. Через чей ingress пойдут запросы к сайтам тенанта `dev` внутри Nordline?', '`vellum` has no ingress of its own, while `nordline` got one switched on. Through whose ingress do requests to the sites of the `dev` tenant inside Nordline go?'),
    options(
      [bi('Через ingress `nordline`, ближайшего предка со своим ingress', 'Through the ingress of `nordline`, the nearest ancestor with an ingress of its own'), bi('Метка `namespace.cozystack.io/ingress` дочернего тенанта называет ближайшего предка, у которого ingress включён. Для `dev` это `tenant-vellum-nordline`.', 'The label `namespace.cozystack.io/ingress` of a child tenant names the nearest ancestor that has an ingress switched on. For `dev` it is `tenant-vellum-nordline`.')],
      [bi('Через ingress корневого тенанта', 'Through the root tenant’s ingress'), bi('Корень обслуживает только тех, у кого по пути вверх нет своего ingress. У `dev` он есть у родителя.', 'The root serves only those with no ingress of their own on the way up. `dev` has one at its parent.')],
      [bi('Ни через чей, пока у самого `dev` не включён свой ingress в его тенанте', 'Through none at all, until `dev` itself has an ingress of its own switched on in its tenant'), bi('Своего сервиса дочернему тенанту не нужно, потому что он пользуется сервисом ближайшего предка.', 'A child tenant needs no service of its own: it uses the nearest ancestor’s.')],
    ),
    ['cozy.inherited-service'],
  ),
  mcq(
    'cozy.q.c2-svc-cost',
    bi('Nordline просит включить своему тенанту мониторинг. Что изменится для квоты клиента?', 'Nordline asks for monitoring to be switched on for its tenant. What changes for the customer’s quota?'),
    options(
      [bi('Поды мониторинга будут работать в пространстве имён `tenant-vellum-nordline` и займут часть квоты Nordline', 'The monitoring pods run in the namespace `tenant-vellum-nordline` and take part of Nordline’s quota'), bi('Свой сервис ставится модулем тенанта, то есть отдельным HelmRelease в пространстве имён тенанта, поэтому ResourceQuota тенанта считает и его поды. Квоту для мониторинга закладывают заранее.', 'A tenant’s own service is installed as a tenant module, a HelmRelease in its namespace, so the tenant’s ResourceQuota counts its pods too. Quota for monitoring is planned in advance.')],
      [bi('Ничего не изменится, потому что сервисы тенанта платформа оплачивает из собственных ресурсов в `tenant-root`', 'Nothing changes for the customer: the platform pays for tenant services from its own resources in `tenant-root`'), bi('Поды модуля работают в пространстве имён тенанта, а значит, под его квотой.', 'The module’s pods run in the tenant’s namespace, and so under its quota.')],
      [bi('Квота перейдёт к ближайшему предку со своим мониторингом', 'The quota moves to the nearest ancestor with monitoring of its own'), bi('Квота тенанта никуда не переходит. К ближайшему предку переходит только обслуживание тех, у кого своего сервиса нет.', 'A tenant’s quota does not move anywhere. Only tenants without a service of their own are served by the nearest ancestor.')],
    ),
    ['cozy.inherited-service', 'cozy.tenant-quota'],
  ),
  {
    id: 'cozy.q.c2-svc-match',
    kind: 'match',
    prompt: bi('Сопоставьте сервис тенанта с тем, зачем его включают.', 'Match each tenant service with why it is switched on.'),
    pairs: [
      { id: 'gateway', left: 'gateway', right: bi('клиенту нужен свой вход через Gateway API со своим адресом и сертификатом', 'the customer needs an entry of its own through the Gateway API, with its own address and certificate') },
      { id: 'ingress', left: 'ingress', right: bi('клиенту нужен свой адрес для входящих запросов к его сайтам', 'the customer needs its own address for incoming requests to its sites') },
      { id: 'monitoring', left: 'monitoring', right: bi('клиент хочет свою Grafana и свои метрики, отдельные от метрик родителя', 'the customer wants its own Grafana and metrics, separate from the parent’s') },
      { id: 'seaweedfs', left: 'seaweedfs', right: bi('бакеты тенанта должны храниться в его собственном хранилище S3', 'the tenant’s buckets have to be kept in an S3 store of its own') },
    ],
    explain: bi('Каждый включённый сервис ставится в пространство имён тенанта и обслуживает его поддерево, а тенант, у которого сервис выключен, пользуется сервисом ближайшего предка.', 'Each service that is switched on is installed in the tenant’s namespace and serves its subtree, while a tenant with it off takes it from the nearest ancestor.'),
    concepts: ['cozy.inherited-service'],
  },
];

/** stand-c2-2026-12-24/01; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const LABELS = `$ kubectl get ns -l tenant.cozystack.io/tenant-vellum -L namespace.cozystack.io/ingress,namespace.cozystack.io/monitoring
NAME                      STATUS   AGE     INGRESS       MONITORING
tenant-vellum             Active   3m12s   tenant-root   tenant-root
tenant-vellum-analytics   Active   38s     tenant-root   tenant-root
tenant-vellum-nordline    Active   38s     tenant-root   tenant-root
tenant-vellum-orders      Active   38s     tenant-root   tenant-root`;

/** packages/apps/tenant/values.yaml at v1.8.0, an excerpt: the switches without their comments; tracingCentral and gatewayClass are left out. */
const VALUES = `host: ""
etcd: false
monitoring: false
ingress: false
gateway: false
seaweedfs: false
computeplane: false
schedulingClass: ""
allowedSchedulingClasses: []
resourceQuotas: {}
…`;

export const tenantServices: Lesson = {
  id: `${BLOCK}.tenant-services`,
  block: BLOCK,
  title: bi('Какие сервисы включить тенанту', 'Which services to switch on for a tenant'),
  summary: bi(
    'Шесть переключателей сервисов тенанта называются `etcd`, `monitoring`, `ingress`, `gateway`, `seaweedfs` и `computeplane`. Включённый сервис ставится модулем тенанта в его пространство имён и занимает его квоту, а тенант без своего сервиса пользуется сервисом ближайшего предка, которого называет метка `namespace.cozystack.io/*` пространства имён.',
    'A tenant has six service switches: `etcd`, `monitoring`, `ingress`, `gateway`, `seaweedfs` and `computeplane`. A service that is on is installed as a tenant module in the tenant’s namespace and takes its quota, while a tenant without its own service uses the nearest ancestor’s, named by a `namespace.cozystack.io/*` label of the namespace.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.root-tenant', 'cozy.tenant-host', 'k8s.helm-release', 'k8s.label'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.installGuide]),
  sections: [
    text(
      'hook',
      'Nordline спрашивает, получит ли он свою Grafana, свой адрес для сайтов и свои кластеры Kubernetes, и сколько это будет стоить. Ответ зависит от того, какие сервисы включены в его тенанте и у его предков. Неудачный выбор дорог в обе стороны: лишний сервис занимает квоту клиента, а недостающий заставляет клиента делить адрес или Grafana с «Веллумом».',
      'Nordline asks whether it will get its own Grafana, its own address for its sites and its own Kubernetes clusters, and what that will cost. The answer depends on which services are switched on in its tenant and in its ancestors. A poor choice is expensive both ways: a needless service takes the customer’s quota, while a missing one makes the customer share an address or a Grafana with Vellum.',
      'hook',
    ),
    text(
      'switches',
      'Переключатели сервисов лежат в спецификации объекта Tenant рядом с хостом и квотами. `etcd` ставит общее хранилище etcd тенанта для control plane его кластеров Kubernetes; в версии 1.8.0 каждый новый кластер получает собственный etcd, и общий нужен только кластерам, которые уже работают на нём. `monitoring` даёт свою Grafana и свои хранилища метрик и журналов. `ingress` ставит свой ingress-контроллер со своим адресом, а `gateway` — свой Gateway API Gateway со своим адресом и сертификатом. `seaweedfs` даёт тенанту своё хранилище S3 для бакетов. `computeplane` в версии 1.8.0 создаёт отдельный кластер для недоверенного кода, но приложения каталога в этот кластер пока не размещаются. Ниже переключатели показаны по файлу `packages/apps/tenant/values.yaml` версии 1.8.0 в сокращённом виде: комментарии и поля `tracingCentral` и `gatewayClass` из него убраны.',
      'The service switches sit in the Tenant object’s spec next to the host and the quotas. `etcd` installs a shared etcd of the tenant for the control plane of its Kubernetes clusters; in version 1.8.0 every new cluster gets an etcd of its own, and the shared one is needed only by clusters that already run on it. `monitoring` gives the tenant its own Grafana and its own metric and log stores. `ingress` installs an ingress controller of its own with its own address, and `gateway` a Gateway API Gateway of its own with its own address and certificate. `seaweedfs` gives the tenant its own S3 store for buckets. In version 1.8.0 `computeplane` creates a separate cluster for untrusted code, but catalog applications are not placed in that cluster yet. Below the switches are shown from `packages/apps/tenant/values.yaml` of version 1.8.0, shortened: the comments and the fields `tracingCentral` and `gatewayClass` are left out.',
    ),
    figure('values', VALUES),
    text(
      'inherit',
      'Сервис, который выключен, тенант берёт у ближайшего предка, где он включён. Шаблон тенанта записывает имя этого предка в метки пространства имён `namespace.cozystack.io/etcd`, `ingress`, `gateway`, `monitoring` и `seaweedfs`, и по этим меткам сетевые политики пускают поды тенанта к чужому сервису. Сразу после установки ни у кого в дереве «Веллума» своих сервисов не было, поэтому все дочерние тенанты пользовались сервисами корневого тенанта `tenant-root`:',
      'When a service is switched off, the tenant takes it from the nearest ancestor where it is on. The tenant template writes that ancestor’s name into the namespace labels `namespace.cozystack.io/etcd`, `ingress`, `gateway`, `monitoring` and `seaweedfs`, and by these labels the network policies let the tenant’s pods reach the other tenant’s service. Right after the install nobody in Vellum’s tree had services of their own, so every child tenant used the services of the root tenant `tenant-root`:',
    ),
    figure('labels', LABELS),
    quiz('check-inherit', 'cozy.q.c2-svc-inherit'),
    text(
      'cost',
      'Включённый сервис ставится модулем тенанта, отдельным HelmRelease в пространстве имён самого тенанта. Его поды работают там же, поэтому ResourceQuota тенанта считает их наравне с приложениями. Значит, у сервиса есть цена в квоте самого клиента, и прежде чем включать Nordline мониторинг или ingress, ему выдают квоту, в которую поместятся и сервис, и его приложения. На свежей платформе Cozystack 1.8.0 корневой тенант работает без своего мониторинга, пока его не включит шаг 5.1 инструкции по установке.',
      'A service that is switched on is installed as a tenant module, a separate HelmRelease in the tenant’s own namespace. Its pods run there too, so the tenant’s ResourceQuota counts them alongside the applications. A service therefore has a price in the customer’s own quota, so before the platform team switches monitoring or ingress on for Nordline, it gives Nordline a quota that fits both the service and its applications. On a fresh Cozystack 1.8.0 platform the root tenant runs without monitoring until step 5.1 of the install guide switches it on.',
    ),
    quiz('check-cost', 'cozy.q.c2-svc-cost', 'cozy.q.c2-svc-match'),
    ...look(
      'tree-model',
      'cozy.x.tenant-tree',
      bi(
        'Эту модель вы видели в курсе «Основы Cozystack»: в ней под корневым тенантом стоит тенант academy, который играет роль «Веллума», а под ним дочерний тенант команды teama. Теперь смотрите на неё глазами платформенной команды. Каждый сервис показан там, где он запущен, а запрос клиента к сайту teama идёт через ingress ближайшего предка, у которого он есть. Шкала процессоров родителя показывает, сколько он выдал дочерним тенантам.',
        'You saw this model in the Cozystack Fundamentals course: under the root tenant stands the academy tenant, which plays the part of Vellum, and under it the child tenant of the team teama. Now look at it through the eyes of the platform team. Each service is drawn where it runs, and a client’s request to a site of teama goes through the ingress of the nearest ancestor that has one. The parent’s CPU bar shows how much it handed to its child tenants.',
      ),
      bi(
        'Нажмите «Проиграть», затем включите «Тенант academy запускает свой ingress» и проследите, куда переместится конверт запроса к сайту teama. Щелчок по тенанту или сервису открывает карточку с командой kubectl, которая показывает метку `namespace.cozystack.io/ingress`.',
        'Press “Play”, then switch on “The academy tenant runs its own ingress” and watch where the envelope of a request to a site of teama moves. A click on a tenant or a service opens a card with the kubectl command that shows the `namespace.cozystack.io/ingress` label.',
      ),
      // p34 Горан (31.12.2026): the fault «toobig» shows «in use by its pool» and «limits.cpu: 1/6», which module 2 did not explain.
      bi('В лабораторной этого модуля вы прочтёте те же метки в дереве «Веллума». Если включите поломку с тенантом, которому не хватает квоты, отказ упомянет пул родителя, а под схемой появится строка `tenant-quota-allocated` с дробью вида `1/6`. Пул — это квота родителя за вычетом квот его дочерних тенантов, дробь показывает занятое и весь лимит, а подробно их разбирает урок «Квота, пул и коэффициенты» модуля 3.', 'In this module’s lab you will read the same labels in Vellum’s tree. If you switch on the fault with a tenant that lacks quota, the refusal mentions the parent’s pool, and a line `tenant-quota-allocated` with a fraction such as `1/6` appears under the diagram. The pool is the parent’s quota less the quotas of its child tenants, the fraction shows what is used and the whole limit, and the lesson “Quota, pool and ratios” of module 3 covers both in detail.'),
    ),
    summary(
      'Шесть переключателей тенанта (`etcd`, `monitoring`, `ingress`, `gateway`, `seaweedfs`, `computeplane`) ставят свои сервисы модулями в пространство имён тенанта, и их поды занимают квоту тенанта. Выключенный сервис тенант берёт у ближайшего предка, имя которого записано в метках `namespace.cozystack.io/*`. Поэтому сервис включают клиенту, когда ему нужен свой адрес, своя Grafana или своё хранилище, и закладывают его в квоту.',
      'The tenant’s six switches (`etcd`, `monitoring`, `ingress`, `gateway`, `seaweedfs`, `computeplane`) install their services as modules in the tenant’s namespace, and their pods take the tenant’s quota. When a service is off, the tenant takes it from the nearest ancestor, whose name is written in the `namespace.cozystack.io/*` labels. So a service is switched on for a customer when it needs its own address, its own Grafana or its own store, and it is planned into the quota.',
    ),
  ],
};
