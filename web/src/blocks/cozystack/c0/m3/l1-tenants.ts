// Module 3, lesson 1 «Тенант — единица изоляции». A tenant is a separate
// space for a client or a team, ordered like any catalog application. The
// tenants form a tree from the root tenant; every tenant gets a namespace
// named after its parent's, which is why a tenant name has no dashes; the
// namespace labels name the ancestors, the domain and whose shared services
// (ingress, monitoring, etcd, seaweedfs) the tenant uses. The living model
// «Дерево тенантов». Outputs: goldens/1.8.0/transcripts/02-tenants.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, look, mcq, more, options, quiz, S, src, summary, text } from './shared';

export const TENANTS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m3-child-ns',
    bi('Суперадминистратор создаёт тенант `lab` в пространстве имён `tenant-academy`. Какое пространство имён получит новый тенант?', 'A super-admin creates the `lab` tenant in the `tenant-academy` namespace. Which namespace will the new tenant get?'),
    options(
      ['tenant-academy-lab', bi('Имя пространства имён складывается из имени пространства родителя и имени тенанта.', 'The namespace name joins the parent’s namespace name and the tenant’s name.')],
      ['tenant-lab', bi('Такое имя получил бы тенант `lab`, созданный в корневом тенанте, в `tenant-root`.', 'That name would go to a `lab` tenant created in the root tenant, in `tenant-root`.')],
      ['tenant-root-academy-lab', bi('Имя строится от пространства имён родителя, `tenant-academy`, а не от всей цепочки тенантов от корня.', 'The name is built on the parent’s namespace, `tenant-academy`, not on the whole line of tenants from the root.')],
      ['tenant-academy', bi('В `tenant-academy` лежит сам объект `Tenant`, ведь это пространство родителя. Приложения нового тенанта работают в его собственном пространстве имён.', 'The `Tenant` object itself is in `tenant-academy`, since that is the parent’s namespace. The new tenant’s applications run in a namespace of its own.')],
    ),
    ['cozy.tenant-namespace'],
  ),
  mcq(
    'cozy.q.m3-dash',
    bi('Команда просит назвать свой тенант `team-a`. Что произойдёт, если создать тенант с таким именем?', 'A team asks to name its `team-a` tenant. What happens if a tenant is created with that name?'),
    options(
      [bi('API отклонит объект при создании, и тенант не появится', 'The API rejects the object at creation, and no tenant appears'), bi('cozystack-api проверяет имя и отвечает `metadata.name: Invalid value: "team-a": … dashes are not allowed`, так что ни объекта `Tenant`, ни HelmRelease не возникает. По имени пространства `tenant-team-a` нельзя было бы понять, где кончается имя родителя.', 'cozystack-api checks the name and responds `metadata.name: Invalid value: "team-a": … dashes are not allowed`, so neither a `Tenant` object nor a HelmRelease appears. From the namespace name `tenant-team-a` one could not tell where the parent’s name ends.')],
      [bi('Тенант заработает в пространстве имён `tenant-team-a`, и дефис ничему не помешает', 'The tenant will work in the `tenant-team-a` namespace, and the dash will not get in the way'), bi('По такому имени нельзя отличить тенант `team-a` в корне от тенанта `a` внутри тенанта `team`, поэтому дефис в имени тенанта запрещён.', 'Such a name cannot tell a `team-a` tenant in the root from a `a` tenant inside a `team` tenant, so a dash is not allowed in a tenant name.')],
      [bi('Платформа заменит дефис на подчёркивание и создаст `team_a`', 'The platform replaces the dash with an underscore and creates `team_a`'), bi('Имена объектов Kubernetes не допускают подчёркивания, и Cozystack ничего в именах не заменяет.', 'Kubernetes object names do not allow underscores, and Cozystack replaces nothing in names.')],
    ),
    ['cozy.tenant'],
  ),
  mcq(
    'cozy.q.m3-own-ingress',
    bi('Ingress есть у корневого тенанта и у тенанта academy. Его дочерний тенант teama включает свой ingress полем `ingress: true`. На что укажет метка `namespace.cozystack.io/ingress` пространства имён `tenant-academy-teama`?', 'Both the root tenant and the academy tenant have an ingress. Its child tenant teama turns on its own with `ingress: true`. What will the `namespace.cozystack.io/ingress` label of the `tenant-academy-teama` namespace point to?'),
    options(
      ['tenant-academy-teama', bi('Метка указывает на ближайший тенант со своим сервисом, а ближе самого teama никого нет.', 'The label points to the nearest tenant with a service of its own, and nothing is nearer than teama itself.')],
      ['tenant-academy', bi('Так было бы, пока у teama нет своего ingress: тогда ближайший предок с ingress — academy.', 'That holds while teama has no ingress of its own: then the nearest ancestor with one is academy.')],
      ['tenant-root', bi('Корневой тенант дальше всех: его ingress обслуживает только те тенанты, у которых в цепочке предков нет более близкого ingress.', 'The root tenant is the farthest away: its ingress serves only tenants with no nearer ingress up their line.')],
    ),
    ['cozy.inherited-service'],
  ),
  mcq(
    'cozy.q.m3-root-object',
    bi('Платформу Cozystack только что установили, и тенантов ещё никто не создавал. Что покажет `kubectl get tenants.apps.cozystack.io -A`?', 'Cozystack has just been installed, and nobody has created any tenants yet. What will `kubectl get tenants.apps.cozystack.io -A` show?'),
    options(
      [bi('Один тенант `root` в пространстве имён `tenant-root`: его платформа создала при установке', 'One `root` tenant in the `tenant-root` namespace: the platform created it at install time'), bi('Корневой тенант — вершина дерева, и его объект лежит в его же пространстве имён `tenant-root`, потому что родителя у него нет.', 'The root tenant is the top of the tree, and its object lives in its own `tenant-root` namespace, because it has no parent.')],
      [bi('Пустой список: корневой тенант администратор создаёт сам, первым же манифестом после установки', 'An empty list: the administrator creates the root tenant with the very first manifest after the install'), bi('Корневой тенант создаёт сама платформа при установке, и все остальные тенанты растут из него.', 'The platform itself creates the root tenant at install time, and all other tenants grow from it.')],
      [bi('Один тенант `root` в пространстве имён `default`, потому что родителя у него нет', 'One `root` tenant in the `default` namespace, because it has no parent'), bi('Объект корневого тенанта лежит в `tenant-root`, как видно в первом столбце вывода дерева в уроке.', 'The root tenant’s object is in `tenant-root`, as the first column of the tree output in the lesson shows.')],
    ),
    ['cozy.root-tenant'],
  ),
  mcq(
    'cozy.q.m3-root-child',
    bi('Администратор платформы создаёт тенант `analytics` прямо в корневом тенанте и не включает в нём своих сервисов. Какое пространство имён получит analytics и чей ingress будет принимать запросы к его сайтам?', 'The platform administrator creates the `analytics` tenant right in the root tenant and turns on no services of its own in it. Which namespace will analytics get, and whose ingress will accept requests to its sites?'),
    options(
      [bi('`tenant-analytics`, а запросы примет ingress корневого тенанта', '`tenant-analytics`, and the root tenant’s ingress accepts the requests'), bi('Пространство имён родителя — `tenant-root`, но у корневого тенанта к имени добавляется только имя ребёнка: так academy получила `tenant-academy`. Ingress analytics наследует у ближайшего предка, у которого он есть, то есть у корневого тенанта.', 'The parent’s namespace is `tenant-root`, but for children of the root only the child’s name is added: that is how academy got `tenant-academy`. Analytics inherits the ingress from its nearest ancestor that has one, the root tenant.')],
      [bi('`tenant-root-analytics`, а запросы примет ingress корневого тенанта', '`tenant-root-analytics`, and the root tenant’s ingress accepts the requests'), bi('Дети корневого тенанта получают имя `tenant-<имя>`, как academy получила `tenant-academy`, а не `tenant-root-academy`.', 'The children of the root tenant get the name `tenant-<name>`, as academy got `tenant-academy`, not `tenant-root-academy`.')],
      [bi('`tenant-analytics`, а запросы принимать некому, пока analytics не включит свой ingress', '`tenant-analytics`, and nobody accepts the requests until analytics turns on its own ingress'), bi('Тенант без своего ingress пользуется ingress ближайшего предка, а у корневого тенанта он есть.', 'A tenant without an ingress of its own uses the nearest ancestor’s, and the root tenant has one.')],
    ),
    ['cozy.root-tenant', 'cozy.inherited-service'],
  ),
  mcq(
    'cozy.q.m3-descendants',
    bi('Руководителю академии нужен список пространств имён всех тенантов внутри academy, включая детей её детей. Какая команда его выведет?', 'The head of the academy needs a list of the namespaces of all tenants inside academy, including the children of its children. Which command prints it?'),
    options(
      ['kubectl get namespaces -l tenant.cozystack.io/tenant-academy', bi('Метку `tenant.cozystack.io/tenant-academy` несут пространство имён самой academy и пространства имён всех её потомков, на любой глубине дерева.', 'The `tenant.cozystack.io/tenant-academy` label is carried by academy’s own namespace and by the namespaces of all its descendants, at any depth of the tree.')],
      ['kubectl get tenants.apps.cozystack.io -n tenant-academy', bi('В `tenant-academy` лежат объекты только прямых детей academy. Объект внука лежит в пространстве имён его родителя, например в `tenant-academy-teama`.', 'Only the objects of academy’s direct children are in `tenant-academy`. A grandchild’s object is in its own parent’s namespace, such as `tenant-academy-teama`.')],
      ['kubectl get namespaces -l namespace.cozystack.io/ingress=tenant-academy', bi('Эта метка говорит, чьим ingress пользуется тенант. Пока у academy нет своего ingress, такой метки нет ни у одного пространства имён.', 'This label says whose ingress a tenant uses. While academy has no ingress of its own, no namespace carries such a label.')],
    ),
    ['cozy.tenant-namespace'],
  ),
  mcq(
    'cozy.q.m3-host',
    bi('Суперадминистратор teama создаёт в `tenant-academy-teama` дочерний тенант `lab` и не задаёт поле `host`. Какой домен получат приложения тенанта lab?', 'A super-admin of teama creates a child tenant `lab` in `tenant-academy-teama` and does not set the `host` field. Which domain will the applications of the lab tenant get?'),
    options(
      ['lab.teama.academy.example.org', bi('Домен складывается из имени тенанта и домена родителя, а у teama это `teama.academy.example.org`.', 'The domain joins the tenant’s name and its parent’s domain, and teama’s is `teama.academy.example.org`.')],
      ['lab.example.org', bi('Так было бы, если бы тенант lab создали прямо в корневом тенанте, чей домен `example.org`.', 'That would be the case if the lab tenant were created right in the root tenant, whose domain is `example.org`.')],
      ['tenant-academy-teama-lab.example.org', bi('Это имя пространства имён тенанта, а домен строится из имён тенантов через точку, без префикса `tenant-`.', 'That is the tenant’s namespace name, while the domain is built from tenant names joined by dots, without the `tenant-` prefix.')],
    ),
    ['cozy.tenant'],
  ),
];

const TENANTS_ALL = `$ kubectl get tenants.apps.cozystack.io -A
NAMESPACE        NAME          READY   WORKLOADS   AGE     VERSION
tenant-academy   teama         True    <none>      8s      9aa47a033229
tenant-root      academy       True    <none>      18s     9aa47a033229
tenant-root      root          True    <none>      12d     9aa47a033229
tenant-root      uncontained   True    <none>      5d23h   9aa47a033229`;

const TEAMA_LABELS = `$ kubectl get namespace tenant-academy-teama -o jsonpath='{.metadata.labels}' | jq .
{
  "alpha.kubevirt.io/auto-memory-limits-ratio": "1.0",
  "app.kubernetes.io/managed-by": "Helm",
  "helm.toolkit.fluxcd.io/name": "tenant-teama",
  "helm.toolkit.fluxcd.io/namespace": "tenant-academy",
  "internal.cozystack.io/flux-shard": "shard0",
  "kubernetes.io/metadata.name": "tenant-academy-teama",
  "namespace.cozystack.io/etcd": "tenant-root",
  "namespace.cozystack.io/gateway": "",
  "namespace.cozystack.io/host": "teama.academy.example.org",
  "namespace.cozystack.io/ingress": "tenant-root",
  "namespace.cozystack.io/monitoring": "tenant-root",
  "namespace.cozystack.io/seaweedfs": "tenant-root",
  "tenant.cozystack.io/tenant-academy": "",
  "tenant.cozystack.io/tenant-academy-teama": "",
  "tenant.cozystack.io/tenant-root": ""
}`;

const DESCENDANTS = `$ kubectl get namespaces -l tenant.cozystack.io/tenant-academy
NAME                   STATUS   AGE
tenant-academy         Active   25s
tenant-academy-teama   Active   14s`;

const RELEASES = `$ kubectl get hr -n tenant-root tenant-academy
NAME             AGE   READY   STATUS
tenant-academy   8s    True    Helm install succeeded for release tenant-root/tenant-academy.v1 with chart tenant@0.0.0+9aa47a033229

$ kubectl get hr -n tenant-academy
NAME   AGE   READY   STATUS
info   8s    True    Helm install succeeded for release tenant-academy/info.v1 with chart info@0.0.0+9292d850349d`;

export const tenants: Lesson = {
  id: 'cozystack-fundamentals.tenants',
  block: BLOCK,
  title: bi('Тенант как единица изоляции', 'The tenant, the unit of isolation'),
  summary: bi(
    'Тенант — отдельное пространство для клиента или команды со своими пользователями, квотой, доменом и приложениями. Тенанты образуют дерево от корневого тенанта `root`; каждый получает пространство имён, имя которого складывается из имени родителя и своего, поэтому в имени тенанта нет дефисов. Метки пространства имён перечисляют предков и говорят, чьими общими сервисами тенант пользуется.',
    'A tenant is a separate space for a client or a team, with its own users, quota, domain and applications. Tenants form a tree from the root tenant `root`; each gets a namespace whose name joins its parent’s and its own, which is why a tenant name has no dashes. The namespace labels list the ancestors and say whose shared services the tenant uses.',
  ),
  introduces: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.inherited-service'],
  uses: ['cozy.cozystack', 'cozy.catalog', 'cozy.console', 'cozy.apps-api', 'cozy.flux', 'k8s.namespace', 'k8s.label', 'k8s.helm-release', 'k8s.ingress'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantsGuide, S.tenantApp, S.createTenant, S.tenantChart]),
  sections: [
    text(
      'hook',
      'Платформенная команда «Веллума», в которой вы работаете, поставила Cozystack на серверы компании, и первой место на платформе просит учебная команда, которая обучает новых инженеров. В компании её называют академией, и ей нужны стенды для занятий: базы данных, виртуальные машины, иногда целый кластер Kubernetes. Через неделю такую же просьбу пришлёт отдел аналитики, потом продуктовые команды «Веллума». Выдать каждой команде отдельный кластер дорого, а пустить всех в одно пространство имён опасно: команды увидят чужие приложения и смогут их удалить, а одна база с неудачными настройками займёт процессоры соседей. Cozystack решает эту задачу тенантами, и в этом уроке вы разберёте, как они устроены.',
      'The platform team of Vellum, where you work, has installed Cozystack on the company’s servers, and the first to ask for room on the platform is the training team that trains new engineers. In the company it is called the academy, and it needs labs for its classes: databases, virtual machines, sometimes a whole Kubernetes cluster. A week later the analytics department will send the same request, then Vellum’s product teams. A separate cluster for every team is expensive, and putting everyone into one namespace is dangerous: the teams would see each other’s applications and could delete them, and one badly configured database would take its neighbors’ CPUs. Cozystack solves this with tenants, and in this lesson you will see how they work.',
      'hook',
    ),
    text(
      'idea',
      '[[cozy.tenant|Тенант]] — главная единица изоляции в Cozystack: отдельное пространство для клиента провайдера или для команды внутри компании. У тенанта есть свои пользователи, своя квота ресурсов, свой домен и свои приложения, и пользователи одного тенанта не видят приложений соседнего. Документация платформы сравнивает тенанты с пространствами имён ядра Linux: процессы в разных пространствах не видят друг друга, хотя работают на одной машине. Создают тенант так же, как заказывают любое приложение [[cozy.catalog|каталога]]: объектом `Tenant` в API `apps.cozystack.io` или карточкой Tenant в [[cozy.console|консоли]].',
      'A [[cozy.tenant|tenant]] is the main unit of isolation in Cozystack: a separate space for a provider’s client or for a team inside a company. A tenant has its own users, its own resource quota, its own domain and its own applications, and the users of one tenant do not see the applications of the next. The platform’s documentation compares tenants with Linux kernel namespaces: processes in different namespaces do not see each other, although they run on one machine. A tenant is created the same way as any application of the [[cozy.catalog|catalog]] is ordered: with a `Tenant` object in the `apps.cozystack.io` API or with the Tenant card in the [[cozy.console|console]].',
    ),
    text(
      'tree',
      'Тенанты образуют дерево. Его корень, [[cozy.root-tenant|корневой тенант]] `root`, платформа создаёт при установке, и все остальные тенанты растут из него. Каждому тенанту Cozystack выдаёт своё [[cozy.tenant-namespace|пространство имён]], а сам объект `Tenant` кладёт в пространство имён родителя. Корневой тенант получает `tenant-root`. Тенант `academy`, созданный в `tenant-root`, получает `tenant-academy`, а его дочерний тенант `teama`, созданный в `tenant-academy`, получает `tenant-academy-teama`: имя складывается из имени пространства родителя и имени тенанта.\n\nПоэтому в имени тенанта дефис запрещён. По имени `tenant-foo-bar` нельзя было бы понять, тенант ли это `foo-bar` в корне или тенант `bar` внутри тенанта `foo`. Имя тенанта состоит из строчных латинских букв и цифр и начинается с буквы. Тенант с дефисом в имени API платформы не принимает уже при создании: на манифест тенанта `team-c` cozystack-api отвечает ошибкой `The Tenant "team-c" is invalid: metadata.name: Invalid value: "team-c": tenant names must start with a lowercase letter and contain only lowercase letters and digits; dashes are not allowed`, и в кластере не появляется ни объект `Tenant`, ни его HelmRelease. Вот как выглядит дерево этого урока на настоящей платформе. Первый столбец показывает, в чьём пространстве имён лежит объект тенанта, то есть кто его родитель; тенант `uncontained` относится к самой установке, на которой делали запись, и к уроку отношения не имеет.',
      'Tenants form a tree. Its root, the [[cozy.root-tenant|root tenant]] `root`, is created by the platform at install time, and all other tenants grow from it. Cozystack gives every tenant a [[cozy.tenant-namespace|namespace]] of its own, while the `Tenant` object itself goes into the parent’s namespace. The root tenant gets `tenant-root`. The `academy` Tenant, created in `tenant-root`, gets `tenant-academy`, and its child tenant `teama`, created in `tenant-academy`, gets `tenant-academy-teama`: the name joins the parent’s namespace name and the tenant’s name.\n\nThat is why a tenant name may not contain a dash. From the name `tenant-foo-bar` one could not tell whether it is a `foo-bar` tenant in the root or a `bar` tenant inside a `foo` tenant. A tenant name consists of lowercase letters and digits and starts with a letter. The platform API rejects a tenant with a dash in its name right at creation: for the manifest of the `team-c` tenant, cozystack-api responds `The Tenant "team-c" is invalid: metadata.name: Invalid value: "team-c": tenant names must start with a lowercase letter and contain only lowercase letters and digits; dashes are not allowed`, and neither the `Tenant` object nor its HelmRelease appears in the cluster. This is the tree of this lesson on a real platform. The first column shows in whose namespace the tenant object is, that is, who its parent is; the `uncontained` tenant belongs to the installation the recording was made on and has nothing to do with the lesson.',
    ),
    figure('tree-out', TENANTS_ALL),
    quiz('check-names', 'cozy.q.m3-root-object', 'cozy.q.m3-child-ns', 'cozy.q.m3-dash'),
    text(
      'labels',
      'Пространство имён тенанта несёт метки, по которым и платформа, и вы узнаёте, как тенант связан с остальными. Вот метки пространства имён `tenant-academy-teama`:',
      'A tenant’s namespace carries labels that tell both the platform and you how the tenant is related to the others. These are the labels of the `tenant-academy-teama` namespace:',
    ),
    figure('labels-out', TEAMA_LABELS),
    text(
      'labels-read',
      'Метки `tenant.cozystack.io/…` перечисляют сам тенант и всех его предков. По ним родитель находит пространства имён всех своих потомков, а в документации сказано, что тенант видит и может обслуживать приложения своих дочерних тенантов:',
      'The labels `tenant.cozystack.io/…` list the tenant itself and all its ancestors. A parent finds the namespaces of all its descendants by them, and the documentation says that a tenant sees, and can manage, the applications of its child tenants:',
    ),
    figure('descendants', DESCENDANTS),
    quiz('check-descendants', 'cozy.q.m3-descendants'),
    text(
      'host',
      'Метка `namespace.cozystack.io/host` хранит домен тенанта. Если его не задали полем `host`, домен складывается из имени тенанта и домена родителя, поэтому у teama это `teama.academy.example.org`, а приложения тенанта получают имена внутри этого домена. Остальные метки вида `namespace.cozystack.io/<сервис>` отвечают на вопрос, чьими общими сервисами пользуется тенант, и о них рассказывает следующий раздел. Метка `gateway` пуста, потому что своего Gateway нет ни у teama, ни у её предков.',
      'The `namespace.cozystack.io/host` label keeps the tenant’s domain. Unless it was set with the `host` field, the domain joins the tenant’s name and its parent’s domain, so for teama it is `teama.academy.example.org`, and the tenant’s applications get names inside that domain. The remaining labels of the form `namespace.cozystack.io/<service>` answer the question of whose shared services the tenant uses, and the next section is about them. The `gateway` label is empty because neither teama nor any of its ancestors runs a Gateway of its own.',
    ),
    quiz('check-host', 'cozy.q.m3-host'),
    text(
      'inherited',
      'Некоторые сервисы дорого запускать в каждом тенанте: ingress, который принимает запросы к сайтам ([урок профессии об Ingress](/ru/lesson/k8s-1.ingress)), стек мониторинга, etcd для кластеров Kubernetes, которые заказывает тенант, и объектное хранилище S3 (сервис `seaweedfs`). Тенант может запустить свою копию любого из них полями `ingress`, `monitoring`, `etcd` и `seaweedfs` объекта `Tenant`, но по умолчанию все они выключены. Тогда тенант пользуется сервисом ближайшего предка, у которого он есть, и такой сервис называют [[cozy.inherited-service|наследуемым]]. Метка `namespace.cozystack.io/ingress=tenant-root` у teama означает, что запросы к сайтам этой команды принимает ingress из `tenant-root`, а метка `namespace.cozystack.io/monitoring=tenant-root` — что метрики её приложений собирает мониторинг корневого тенанта. В Grafana эти метрики видит тот тенант, которому принадлежит мониторинг, а соседи teama их не видят; сама teama читает журналы и метрики своих приложений на своей странице в консоли.',
      'Some services are expensive to run in every tenant: the ingress that accepts requests to sites ([the profession’s lesson on Ingress](/en/lesson/k8s-1.ingress)), the monitoring stack, etcd for the Kubernetes clusters the tenant orders, and S3 object storage (the `seaweedfs` service). A tenant can run its own copy of any of them with the fields `ingress`, `monitoring`, `etcd` and `seaweedfs` of the `Tenant` object, but by default they are all off. The tenant then uses the service of its nearest ancestor that has one, and such a service is called [[cozy.inherited-service|inherited]]. The `namespace.cozystack.io/ingress=tenant-root` label on teama means that requests to this team’s sites are accepted by the ingress in `tenant-root`, and `namespace.cozystack.io/monitoring=tenant-root` means that the metrics of its applications are collected by the root tenant’s monitoring. In Grafana these metrics are seen by the tenant that owns the monitoring, and teama’s neighbors do not see them; teama itself reads the logs and metrics of its applications on its own page in the console.',
    ),
    ...look(
      'tree-model',
      'cozy.x.tenant-tree',
      bi(
        'Схема ниже собирает дерево этого урока: корневой тенант, тенант academy и его дочерний тенант teama. Она показывает две вещи, которые трудно разглядеть в выводе kubectl. Первая — через чей ingress проходит запрос клиента к сайту дочернего тенанта и что меняется, когда у промежуточного тенанта появляется свой сервис. Вторая — как ресурсы родителя делятся между ним и детьми: у каждого тенанта есть шкала процессоров, которая заполняется, когда тенант заказывает приложения. Квотам посвящён следующий урок, а здесь достаточно заметить, что процессоры дочернего тенанта вычитаются из шкалы родителя, а заказ, который не помещается в квоту, платформа отклоняет на том уровне дерева, где квоты не хватило.',
        'The diagram below builds the tree of this lesson: the root tenant, the academy tenant and its child tenant teama. It shows two things that are hard to see in kubectl output. The first is whose ingress a client’s request to a child tenant’s site goes through, and what changes when a tenant in between gets a service of its own. The second is how a parent’s resources are shared between it and its children: every tenant has a CPU bar that fills as the tenant orders applications. The next lesson is about quotas; here it is enough to notice that a child tenant’s CPUs come out of the parent’s bar, and an order that does not fit into a quota is rejected at the level of the tree where the quota ran short.',
      ),
      bi(
        'Нажмите «Проиграть», и схема пройдёт историю от корневого тенанта до заказа в тенанте teama. Щёлкните по тенанту, шкале или сервису, чтобы открыть карточку с объяснением и командой kubectl. Потом включите «Тенант academy запускает свой ingress» и проследите, куда переместится конверт запроса. Затем выдайте тенанту teama восемь процессоров и посмотрите, что ответит платформа. Верните teama три процессора и закажите в нём большую базу Postgres `big`, которой нужно четыре процессора. Наконец, в разделе «Сломать» попробуйте создать тенант toobig, который просит больше процессоров, чем осталось у academy, и сравните, на каком уровне платформа отказывает в каждом случае.',
        'Press “Play”: the diagram walks the story from the root tenant to an order in the teama tenant. Click a tenant, a bar or a service to open a card with an explanation and a kubectl command. Then turn on “The academy tenant runs its own ingress” and watch where the request envelope moves. Next, give the teama tenant eight CPUs and see how the platform replies. Set teama back to three CPUs and order the large Postgres database `big` in it, which needs four CPUs. Finally, under “Break it”, try to create the toobig tenant, which asks for more CPUs than academy has left, and compare at which level the platform rejects in each case.',
      ),
      bi('Под схемой показан вывод kubectl для текущего шага. Метку ingress и объекты квоты вы найдёте сами в лабораторной этого модуля.', 'Under the diagram is the kubectl output for the current step. You will find the ingress label and the quota objects yourself in this module’s lab.'),
    ),
    quiz('check-ingress', 'cozy.q.m3-own-ingress', 'cozy.q.m3-root-child'),
    ...more(
      text(
        'what-is-created',
        'Тенант — такое же приложение каталога, как база данных, поэтому за ним стоит HelmRelease, который устанавливает helm-controller, контроллер Helm из [[cozy.flux|Flux]]. Для тенанта academy это `tenant-academy` в пространстве имён родителя с чартом `tenant`: чарт создаёт пространство имён, его метки, квоту, роли и сетевые политики. В новом пространстве имён сразу появляется ещё один HelmRelease, `info`, который хранит сведения о тенанте для консоли, например его kubeconfig. Условие Ready тенанта повторяет условие его HelmRelease, как и у любого приложения.',
        'A tenant is a catalog application like a database, so it is backed by a HelmRelease, installed by the Helm controller of [[cozy.flux|Flux]]. For the academy tenant it is `tenant-academy` in the parent’s namespace with the `tenant` chart: the chart creates the namespace, its labels, the quota, the roles and the network policies. Another HelmRelease, `info`, appears in the new namespace at once and keeps information about the tenant for the console, such as its kubeconfig. The tenant’s Ready condition repeats that of its HelmRelease, as with any application.',
      ),
      figure('releases', RELEASES),
    ),
    summary(
      'Тенант — отдельное пространство клиента или команды со своими пользователями, квотой, доменом и приложениями. Тенанты растут деревом от корневого тенанта `root`; объект тенанта лежит в пространстве имён родителя, а сам тенант получает пространство имён из имени родителя и своего имени, поэтому в имени тенанта нет дефисов. Метки `tenant.cozystack.io/…` перечисляют предков, `namespace.cozystack.io/host` хранит домен, а метки `namespace.cozystack.io/<сервис>` говорят, чьими ingress, мониторингом, etcd и хранилищем тенант пользуется. В следующем уроке разберём, как тенанту выдают ресурсы и кто что может в нём делать.',
      'A tenant is a separate space of a client or a team, with its own users, quota, domain and applications. Tenants grow as a tree from the root tenant `root`; a tenant object lives in its parent’s namespace, while the tenant gets a namespace built from its parent’s name and its own, which is why a tenant name has no dashes. The labels `tenant.cozystack.io/…` list the ancestors, `namespace.cozystack.io/host` keeps the domain, and the labels `namespace.cozystack.io/<service>` say whose ingress, monitoring, etcd and storage the tenant uses. The next lesson shows how a tenant is given resources and who may do what in it.',
    ),
  ],
};
