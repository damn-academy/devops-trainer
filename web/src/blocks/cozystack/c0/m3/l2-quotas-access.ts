// Module 3, lesson 2 «Квоты и уровни доступа». spec.resourceQuotas becomes
// the ResourceQuota tenant-quota (CPU requests at a tenth of the limits, by
// cpuAllocationRatio 10); a child tenant's quota is taken out of its
// parent's (tenant-quota-allocated) and a child larger than what is left is
// refused at admission; four access levels view / use / admin / super-admin
// with the matrix of transcript 09: an admin orders apps but only a
// super-admin creates tenants, nobody reads Secrets, pod logs or execs.
// Outputs: goldens/1.8.0/transcripts/02, 03, 08, 09.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, callout, figure, mcq, more, options, quiz, S, src, summary, text } from './shared';

export const QUOTAS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m3-requests',
    bi('Тенанту задали `resourceQuotas` с `cpu: "4"`, а настройки платформы не меняли. Какой предел запросов процессора окажется в ResourceQuota `tenant-quota`?', 'A tenant was given `resourceQuotas` with `cpu: "4"`, and the platform settings were left as they are. What CPU requests limit will the `tenant-quota` ResourceQuota hold?'),
    options(
      ['requests.cpu: 400m', bi('Лимиты равны квоте, а запросы составляют десятую часть: так работает `cpuAllocationRatio` со значением 10 по умолчанию.', 'The limits equal the quota, and the requests are a tenth of it: that is how `cpuAllocationRatio` works with its default of 10.')],
      ['requests.cpu: 4', bi('Четыре процессора станут пределом лимитов, `limits.cpu`. Запросы платформа по умолчанию ограничивает десятой частью.', 'Four CPUs become the limits ceiling, `limits.cpu`. By default the platform caps the requests at a tenth.')],
      ['requests.cpu: 40', bi('Коэффициент делит квоту, а не умножает: на один виртуальный процессор приходится десятая часть настоящего.', 'The ratio divides the quota rather than multiplying it: one virtual CPU gets a tenth of a real one.')],
    ),
    ['cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.m3-allocated',
    bi('У тенанта academy квота 8 процессоров. Лимиты его приложений вместе составляют 3 процессора, а дочернему тенанту teama выдано 2 процессора. Суперадминистратор создаёт второй дочерний тенант с квотой 4 процессора. Что произойдёт?', 'The academy tenant has a quota of 8 CPUs. The limits of its applications add up to 3 CPUs, and its child tenant teama was given 2 CPUs. A super-admin creates a second child tenant with a quota of 4 CPUs. What happens?'),
    options(
      [bi('Cozystack отклонит тенант, потому что осталось только 3 процессора', 'Cozystack rejects the tenant, because only 3 CPUs are left'), bi('Остаток равен квоте минус выданное детям минус занятое своими приложениями: 8 − 2 − 3 = 3, а 4 больше трёх.', 'What is left is the quota minus what the children got minus what the tenant’s own applications use: 8 − 2 − 3 = 3, and 4 is more than three.')],
      [bi('Тенант создастся, потому что 4 меньше, чем 8 − 2 = 6', 'The tenant is created, because 4 is less than 8 − 2 = 6'), bi('Платформа учитывает и то, что уже заняли приложения самого родителя: в сообщении об отказе это часть «currently in use by its pool».', 'The platform also counts what the parent’s own applications already use: in the rejection message it is the part “currently in use by its pool”.')],
      [bi('Тенант создастся, но его поды не пройдут квоту позже', 'The tenant is created, but its pods fail the quota later'), bi('Так ведут себя приложения. Квоту дочернего тенанта Cozystack проверяет сразу, при создании объекта.', 'That is how applications behave. Cozystack checks a child tenant’s quota at once, when the object is created.')],
      [bi('Тенант создастся, а квоту teama платформа уменьшит до 1 процессора', 'The tenant is created, and the platform reduces the quota of teama to 1 CPU'), bi('Квоты существующих тенантов платформа сама не меняет: их меняет только администратор.', 'The platform never changes the quotas of existing tenants on its own: only an administrator does.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.m3-read-both',
    bi('Прочитайте вывод обеих квот выше. Лимиты процессора скольких ещё процессоров может занять своими приложениями сам тенант academy?', 'Read the output of both quotas above. How many more CPUs in limits can the academy tenant itself take with its own applications?'),
    options(
      [bi('Пять: так показывает `tenant-quota-allocated`', 'Five: that is what `tenant-quota-allocated` shows'), bi('Приложения academy проходят обе квоты, и решает более строгая. В `tenant-quota-allocated` из восьми процессоров уже вычтены два процессора teama, поэтому остаток 6 − 1 = 5.', 'Academy’s applications must pass both quotas, and the stricter one decides. In `tenant-quota-allocated` the two CPUs of teama are already taken out of the eight, so what is left is 6 − 1 = 5.')],
      [bi('Семь: так говорит `tenant-quota`, где занят один процессор из восьми', 'Seven: that is what `tenant-quota` says, where one CPU of eight is used'), bi('В `tenant-quota` не учтены два процессора, выданные teama. Приложение, которое просит семь процессоров, не пройдёт `tenant-quota-allocated`.', 'The two CPUs given to teama are not counted in `tenant-quota`. An application asking for seven CPUs would not pass `tenant-quota-allocated`.')],
      [bi('Шесть: восемь процессоров минус два у teama', 'Six: eight CPUs minus the two of teama'), bi('Один процессор уже занят лимитом базы `orders`, он виден в столбце LIMIT как `limits.cpu: 1/6`.', 'One CPU is already taken by the limit of the `orders` database; the LIMIT column shows it as `limits.cpu: 1/6`.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
  {
    id: 'cozy.q.m3-levels',
    kind: 'match',
    prompt: bi('Сопоставьте уровень доступа к тенанту с самым сильным действием, которое ему разрешено.', 'Match each tenant access level with the strongest action it is allowed.'),
    pairs: [
      { id: 'view', left: 'view', right: bi('читать приложения и поды тенанта', 'read the tenant’s applications and pods') },
      { id: 'use', left: 'use', right: bi('открыть консоль виртуальной машины и прочитать tenantsecrets', 'open a virtual machine’s console and read tenantsecrets') },
      { id: 'admin', left: 'admin', right: bi('заказать или удалить Postgres', 'order or delete a Postgres') },
      { id: 'super', left: 'super-admin', right: bi('создать дочерний тенант', 'create a child tenant') },
    ],
    explain: bi('Уровни вложены: каждый следующий получает права предыдущего. Создавать тенанты в Cozystack 1.8.0 может только `super-admin`.', 'The levels nest: each one gets the permissions of the previous. In Cozystack 1.8.0 only `super-admin` may create tenants.'),
    concepts: ['cozy.access-level'],
  },
  mcq(
    'cozy.q.m3-admin-tenant',
    bi('Пользователь из группы `tenant-academy-admin` выполняет `kubectl apply` с манифестом тенанта `teama` в пространстве имён `tenant-academy`. Что он увидит?', 'A member of the `tenant-academy-admin` group runs `kubectl apply` with the manifest of the `teama` tenant in the `tenant-academy` namespace. What will they see?'),
    options(
      [bi('Ошибку Forbidden: создавать тенанты может только `super-admin`', 'A Forbidden error: only `super-admin` may create tenants'), bi('Роль `cozy:tenant:admin` разрешает заказывать и удалять приложения, но не объекты `Tenant`.', 'The `cozy:tenant:admin` role allows ordering and deleting applications, but not `Tenant` objects.')],
      [bi('Тенант создастся, потому что администратор тенанта может всё внутри него', 'The tenant is created, because a tenant administrator may do anything inside it'), bi('Администратор может многое, но дочерние тенанты в 1.8.0 создаёт только суперадминистратор.', 'An administrator may do a lot, but in 1.8.0 only a super-admin creates child tenants.')],
      [bi('Тенант создастся в `tenant-root`, потому что тенанты хранятся в корне', 'The tenant is created in `tenant-root`, because tenants are kept in the root'), bi('Объект тенанта создаётся в том пространстве имён, которое указано в манифесте, то есть у родителя. В `tenant-root` администратору academy писать нельзя вовсе.', 'A tenant object is created in the namespace given in the manifest, that is, the parent’s. The admin of academy may not write to `tenant-root` at all.')],
    ),
    ['cozy.access-level'],
  ),
];

const TENANT_YAML = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: academy
  namespace: tenant-root
spec:
  resourceQuotas:
    cpu: "8"
    memory: 16Gi
    storage: 60Gi`;

const DESCRIBE = `$ kubectl describe resourcequota -n tenant-academy
Name:             tenant-quota
Namespace:        tenant-academy
Resource          Used  Hard
--------          ----  ----
limits.cpu        0     8
limits.memory     0     16Gi
requests.cpu      0     800m
requests.memory   0     17179869184
requests.storage  0     60Gi`;

const BOTH = `$ kubectl get resourcequota -n tenant-academy
NAME                     REQUEST                                                                                       LIMIT                                        AGE
tenant-quota             requests.cpu: 100m/800m, requests.memory: 536870912/17179869184, requests.storage: 4Gi/60Gi   limits.cpu: 1/8, limits.memory: 512Mi/16Gi   3m12s
tenant-quota-allocated   requests.cpu: 100m/600m, requests.memory: 536870912/12884901888, requests.storage: 4Gi/60Gi   limits.cpu: 1/6, limits.memory: 512Mi/12Gi   3m3s`;

// The refusal of transcript 08 (cozystack-api, pkg/registry/apps/application/quota.go) in the state of BOTH above:
// teama holds 2 CPUs and 4Gi, the pool uses 1 CPU and 536870912 bytes (the database orders), so the numbers of the
// lesson add up (persona round 24.12.2026: the recorded 400m came from a later minute with more applications).
const TOOBIG = `$ kubectl apply -f tenant-toobig.yaml
The Tenant "toobig" is invalid:
* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 5 of the tenant owning namespace tenant-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left
* spec.resourceQuotas[memory]: Forbidden: requested 64Gi exceeds the remaining "memory" quota of 11776Mi of the tenant owning namespace tenant-academy (it allows 16Gi, 4Gi already allocated to other sub-tenants, 512Mi currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left
[exit code 1]`;

const BINDINGS = `$ kubectl get rolebindings -n tenant-academy -o json | jq -r '.items[] | [.metadata.name, .roleRef.name, ([.subjects[]? | .kind+":"+.name] | join(","))] | @tsv' | column -t
cozy:tenant              cozy:tenant              ServiceAccount:tenant-root,ServiceAccount:tenant-academy
cozy:tenant:admin        cozy:tenant:admin        ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin
cozy:tenant:super-admin  cozy:tenant:super-admin  ServiceAccount:tenant-academy,Group:tenant-academy-super-admin,ServiceAccount:tenant-root,Group:tenant-root-super-admin
cozy:tenant:use          cozy:tenant:use          ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,Group:tenant-academy-use,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin,Group:tenant-root-use
cozy:tenant:view         cozy:tenant:view         ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,Group:tenant-academy-use,Group:tenant-academy-view,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin,Group:tenant-root-use,Group:tenant-root-view
postgres-orders          postgres-orders          ServiceAccount:postgres-orders`;

export const MATRIX = `$ bash access-matrix.sh
VERB GROUP/RESOURCE[/SUBRESOURCE] (NAMESPACE)                      view   use    admin  super
get apps.cozystack.io/postgreses (tenant-academy)                  yes    yes    yes    yes
create apps.cozystack.io/postgreses (tenant-academy)               no     no     yes    yes
delete apps.cozystack.io/postgreses (tenant-academy)               no     no     yes    yes
create apps.cozystack.io/tenants (tenant-academy)                  no     no     no     yes
create apps.cozystack.io/vminstances (tenant-academy)              no     no     yes    yes
get subresources.kubevirt.io/virtualmachineinstances/console (tenant-academy) no     yes    yes    yes
get subresources.kubevirt.io/virtualmachineinstances/vnc (tenant-academy) no     yes    yes    yes
update subresources.kubevirt.io/virtualmachines/restart (tenant-academy) no     yes    yes    yes
get pods (tenant-academy)                                          yes    yes    yes    yes
get pods/log (tenant-academy)                                      no     no     no     no
create pods/exec (tenant-academy)                                  no     no     no     no
get secrets (tenant-academy)                                       no     no     no     no
get core.cozystack.io/tenantsecrets (tenant-academy)               no     yes    yes    yes
get core.cozystack.io/credentials (tenant-academy)                 yes    yes    yes    yes
create core.cozystack.io/credentials/mint (tenant-academy)         no     no     yes    yes
create core.cozystack.io/credentials/revoke (tenant-academy)       no     no     yes    yes
create backups.cozystack.io/backupjobs (tenant-academy)            no     no     yes    yes
create backups.cozystack.io/restorejobs (tenant-academy)           no     no     yes    yes
update resourcequotas (tenant-academy)                             no     no     no     no
create helm.toolkit.fluxcd.io/helmreleases (tenant-academy)        no     no     no     no
get apps.cozystack.io/postgreses (tenant-academy-teama)            yes    yes    yes    yes
create apps.cozystack.io/postgreses (tenant-academy-teama)         no     no     yes    yes
get apps.cozystack.io/postgreses (tenant-root)                     no     no     no     no`;

export const quotasAccess: Lesson = {
  id: 'cozystack-fundamentals.quotas-access',
  block: BLOCK,
  title: bi('Квоты и уровни доступа', 'Quotas and access levels'),
  summary: bi(
    'Квота тенанта задаётся полем `spec.resourceQuotas` и превращается в ResourceQuota `tenant-quota`. Квота дочернего тенанта вычитается из квоты родителя, и тенант, который просит больше остатка, Cozystack отклоняет при создании. У каждого тенанта четыре уровня доступа: `view`, `use`, `admin` и `super-admin`; приложения заказывает `admin`, а дочерние тенанты создаёт только `super-admin`.',
    'A tenant quota is set with the `spec.resourceQuotas` field and becomes the `tenant-quota` ResourceQuota. A child tenant’s quota is taken out of its parent’s, and a tenant that asks for more than is left is rejected by Cozystack at creation. Every tenant has four access levels: `view`, `use`, `admin` and `super-admin`; `admin` orders applications, and only `super-admin` creates child tenants.',
  ),
  introduces: ['cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.access-level'],
  uses: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.console', 'k8s.resources', 'k8s.rbac', 'k8s.serviceaccount', 'k8s.secret', 'k8s.pod'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantApp, S.resources, S.roles, S.quota, S.rbac, S.canI]),
  sections: [
    text(
      'hook',
      'Тенант academy работает неделю, и в платформенную команду «Веллума» приходят три вопроса. Финансовый отдел спрашивает, сколько ресурсов может занять академия, чтобы не вытеснить продуктовые команды компании. Руководитель академии хочет выделить отдельный тенант для команды teama внутри академии, но так, чтобы эта команда не заняла всю квоту академии. Стажёрам академии нужно смотреть на свои базы, но удалять их стажёры не должны. На первые два вопроса отвечает квота тенанта, на третий — уровни доступа.',
      'The academy tenant has been running for a week, and three questions reach Vellum’s platform team. The finance department asks how many resources the academy may take without squeezing out the company’s product teams. The head of the academy wants a separate tenant for teama, a team inside the academy, but such that this team cannot take the whole of the academy’s quota. The academy’s interns need to look at their databases, but they must not delete them. The tenant quota answers the first two questions, and the access levels answer the third.',
      'hook',
    ),
    text(
      'quota',
      '[[cozy.tenant-quota|Квоту тенанта]] задают полем `spec.resourceQuotas` объекта `Tenant`. Тенант academy создан с квотой в восемь процессоров, 16 ГиБ памяти и 60 ГиБ дискового пространства:',
      'A [[cozy.tenant-quota|tenant quota]] is set with the `spec.resourceQuotas` field of the `Tenant` object. The academy tenant was created with a quota of eight CPUs, 16 GiB of memory and 60 GiB of disk space:',
    ),
    figure('tenant-yaml', TENANT_YAML),
    text(
      'quota-object',
      'Cozystack превращает это поле в объект Kubernetes ResourceQuota с именем `tenant-quota` в пространстве имён тенанта. В профессии этого объекта не было, поэтому коротко о нём. ResourceQuota задаёт предел для суммы ресурсов всех подов одного пространства имён. Когда новый под не помещается в остаток, API-сервер Kubernetes отказывается его создать, и тот, кто создавал под, получает ошибку со словами `exceeded quota`; подробно этот объект описывает [документация Kubernetes](https://kubernetes.io/docs/concepts/policy/resource-quotas/). Вспомните из профессии, что у пода есть запросы (requests), по которым скедулер выбирает узел, и лимиты (limits), выше которых под ресурсов не получит ([урок о здоровье приложения](/ru/lesson/k8s-1.health)). Квота тенанта ограничивает сумму и тех и других по всем подам тенанта:',
      'Cozystack turns this field into a Kubernetes ResourceQuota named `tenant-quota` in the tenant’s namespace. The profession did not cover this object, so here it is in brief. A ResourceQuota sets a ceiling on the total resources of all the pods in one namespace. When a new pod does not fit into what is left, the Kubernetes API server rejects it, and whoever was creating the pod gets an error with the words `exceeded quota`; the [Kubernetes documentation](https://kubernetes.io/docs/concepts/policy/resource-quotas/) describes the object in detail. Recall from the profession that a pod has requests, by which the scheduler picks a node, and limits, above which the pod gets no more resources ([the lesson on application health](/en/lesson/k8s-1.health)). The tenant quota caps the sum of both over all the tenant’s pods:',
    ),
    figure('describe', DESCRIBE),
    quiz('check-requests', 'cozy.q.m3-requests'),
    text(
      'ratio',
      'Лимит процессора равен квоте, восьми ядрам, а запросы ограничены значением 800m, то есть 0,8 процессора, десятой частью квоты. Так платформа выделяет процессор по умолчанию: на один виртуальный процессор приложение запрашивает десятую долю настоящего, а это соотношение, один к десяти, задаёт параметр `cpuAllocationRatio` пакета платформы. Память выделяется один к одному, поэтому запросы памяти равны тем же 16 ГиБ, только записаны в байтах: 17 179 869 184. Квота `storage` превращается в `requests.storage` и ограничивает суммарный объём томов, которые могут запросить приложения тенанта.',
      'The CPU limit equals the quota, eight cores, while the requests are capped at 800m, that is 0.8 of a CPU, a tenth of the quota. This is how the platform shares out CPU by default: an application requests a tenth of a real CPU for each virtual one, and this one-to-ten ratio is set by the `cpuAllocationRatio` parameter of the platform package. Memory is allocated one to one, so the memory requests equal the same 16 GiB, only written in bytes: 17,179,869,184. The `storage` quota becomes `requests.storage` and caps the total size of the volumes the tenant’s applications may request.',
    ),
    text(
      'hierarchy',
      'Когда у тенанта появляется дочерний тенант, квота ребёнка вычитается из квоты родителя. Это правило называют [[cozy.hierarchical-quota|иерархической квотой]]. Тенант teama получил два процессора и 4 ГиБ памяти, и в пространстве имён academy рядом с `tenant-quota` появился второй объект, `tenant-quota-allocated`. Он показывает, сколько осталось самой academy: восемь процессоров минус два у teama дают шесть, а 16 ГиБ памяти минус четыре дают двенадцать. Вот обе квоты в ту минуту, когда в academy уже работает база `orders`, которой выделен лимит в один процессор:',
      'When a tenant gets a child tenant, the child’s quota is taken out of the parent’s. This rule is called a [[cozy.hierarchical-quota|hierarchical quota]]. The teama tenant was given two CPUs and 4 GiB of memory, and a second object, `tenant-quota-allocated`, appeared in academy’s namespace next to `tenant-quota`. It shows what is left for academy itself: eight CPUs minus two for teama make six, and 16 GiB of memory minus four make twelve. These are both quotas at the moment when the `orders` database, with a limit of one CPU, is already running in academy:',
    ),
    figure('both', BOTH),
    quiz('check-both', 'cozy.q.m3-read-both'),
    text(
      'stricter',
      'Приложения тенанта проходят обе квоты сразу, поэтому решает более строгая. В разборе из следующего модуля обновление базы остановится, хотя в `tenant-quota` процессора будет оставаться больше, чем нужно: места не хватит в `tenant-quota-allocated`. Если же дочерний тенант просит больше, чем у родителя осталось, Cozystack отказывает ещё при создании объекта и в ответе на `kubectl apply` называет остаток:',
      'A tenant’s applications must pass both quotas at once, so the stricter one decides. In a case study of the next module an upgrade of a database will stop although `tenant-quota` still has more CPU left than needed: there will not be room in `tenant-quota-allocated`. And if a child tenant asks for more than its parent has left, Cozystack rejects it at creation and names what is left in its reply to `kubectl apply`:',
    ),
    figure('toobig', TOOBIG),
    text(
      'toobig-read',
      'Тенант `toobig` попросил 20 процессоров, а у academy оставалось пять: из восьми процессоров два выданы тенанту teama, а один занят базой `orders`, и это совпадает с тем, что показывает `tenant-quota-allocated` выше. С памятью так же: из 16 ГиБ четыре выданы teama, 512 МиБ заняты базой, а остаток API называет в мебибайтах: 11776Mi, то есть 11,5 ГиБ. После такого отказа нет ни объекта `Tenant`, ни его HelmRelease. С приложениями платформа поступает иначе: Postgres, которому нужно больше процессоров, чем есть у тенанта, она примет, а отказ появится позже, когда Kubernetes не даст создать его поды. Как найти такой отказ, разберём в модуле о каталоге.',
      'The `toobig` Tenant asked for 20 CPUs, while academy had five left: of eight CPUs, two went to the teama tenant and one is used by the `orders` database, which matches what `tenant-quota-allocated` shows above. Memory works the same way: of 16 GiB, four went to teama, 512 MiB are used by the database, and the API gives the remainder in mebibytes: 11776Mi, that is, 11.5 GiB. After such a rejection there is neither a `Tenant` object nor its HelmRelease. The platform treats applications differently: a Postgres that needs more CPU than the tenant has is accepted, and the rejection comes later, when Kubernetes does not let its pods be created. The module on the catalog shows how to find such a rejection.',
    ),
    quiz('check-allocated', 'cozy.q.m3-allocated'),
    text(
      'levels',
      'Теперь третий вопрос: кто что может делать в тенанте. Для каждого тенанта Cozystack заводит четыре [[cozy.access-level|уровня доступа]]: `view`, `use`, `admin` и `super-admin`. Каждому уровню соответствует группа пользователей с именем вида `tenant-academy-admin`, и к этой группе в пространстве имён тенанта привязана роль Kubernetes `cozy:tenant:<уровень>` ([урок профессии о правах доступа](/ru/lesson/k8s-1.access)). Имя группы стоит в привязке роли всегда, а сами группы с пользователями ведёт Keycloak, сервис учётных записей, который ставится вместе с платформой, если администратор включил вход через OIDC. По умолчанию такой вход выключен, и тогда в консоль входят токеном служебной учётной записи тенанта. Уровни вложены друг в друга, и каждый следующий получает права предыдущего:\n\n| Уровень | Что он добавляет к предыдущему |\n| --- | --- |\n| `view` | читает приложения тенанта, их условия, поды, события и квоты |\n| `use` | открывает консоль виртуальной машины и читает секреты тенанта через ресурс `tenantsecrets`, например kubeconfig тенанта |\n| `admin` | заказывает, меняет и удаляет приложения и выдаёт пароли пользователей баз |\n| `super-admin` | создаёт дочерние тенанты |\n\nНи один уровень не читает объекты Secret напрямую, не открывает журналы подов через API Kubernetes и не заходит в контейнеры командой `kubectl exec`, а журналы приложений тенанта смотрят в консоли Cozystack. Вложенность видна в привязках ролей: группа `tenant-academy-admin` стоит и в привязке роли `use`, и в привязке роли `view`. Привязки ролей в `tenant-academy` выглядят так:',
      'The third question is who may do what in a tenant. For every tenant Cozystack sets up four [[cozy.access-level|access levels]]: `view`, `use`, `admin` and `super-admin`. Each level is a user group named like `tenant-academy-admin`, and a Kubernetes role `cozy:tenant:<level>` is bound to that group in the tenant’s namespace ([the profession’s lesson on access permissions](/en/lesson/k8s-1.access)). The group name is always in the role binding, while the groups and their members are kept by Keycloak, a user account service that is installed with the platform when the administrator has turned on sign-in through OIDC. Such sign-in is off by default, and then the console is entered with a token of the tenant’s service account. The levels nest, and each one gets the permissions of the previous one:\n\n| Level | What it adds to the previous one |\n| --- | --- |\n| `view` | reads the tenant’s applications, their conditions, pods, events and quotas |\n| `use` | opens a virtual machine’s console and reads the tenant’s secrets through the `tenantsecrets` resource, such as the tenant’s kubeconfig |\n| `admin` | orders, changes and deletes applications and issues passwords of database users |\n| `super-admin` | creates child tenants |\n\nNo level reads Secret objects directly, opens pod logs through the Kubernetes API or enters containers with `kubectl exec`; the logs of a tenant’s applications are read in the Cozystack console. The nesting shows in the role bindings: the `tenant-academy-admin` group is in the binding of the `use` role and in the binding of the `view` role as well. These are the role bindings in `tenant-academy`:',
    ),
    figure('bindings', BINDINGS),
    quiz('check-levels', 'cozy.q.m3-levels'),
    text(
      'inherit',
      'В каждой привязке, кроме групп самой academy, стоят и группы корневого тенанта, например `tenant-root-admin` и `tenant-root-super-admin`. Так права родителя действуют в дочерних тенантах, а обратного нет: администратор academy не видит приложений в `tenant-root`.',
      'Besides academy’s own groups, every binding also lists the root tenant’s groups, such as `tenant-root-admin` and `tenant-root-super-admin`. This is how a parent’s permissions hold in its child tenants, while the reverse does not: academy’s admin does not see the applications in `tenant-root`.',
    ),
    text(
      'can-i',
      'Права можно проверить, ничего не создавая и не удаляя. Kubernetes принимает запрос SubjectAccessReview: в нём указаны пользователь, его группы и действие, например «создать `postgreses` в `tenant-academy`», а API-сервер отвечает, разрешил бы он это действие. Самый простой способ отправить такой запрос — команда `kubectl auth can-i`. Флаг `--as` подставляет имя пользователя, а `--as-group` его группу, так что команда `kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-academy --as=alice --as-group=tenant-academy-view` отвечает `no`, а с группой `tenant-academy-admin` отвечает `yes`. Выдавать себя за другого пользователя может только тот, кому разрешено действие impersonate, обычно администратор платформы. В профессии этой команды не было, а подробно её разбирает урок об авторизации курса Kubernetes Deep Dive ([урок](/ru/lesson/deep.authorization)). Скрипт эталонной записи курса задал такой вопрос для каждого уровня и двух десятков действий, и полная таблица ответов лежит в разделе «Подробнее» под этим уроком.',
      'You can check permissions without creating or deleting anything. Kubernetes accepts a SubjectAccessReview request: it names a user, their groups and an action, such as “create `postgreses` in `tenant-academy`”, and the API server reports whether it would allow that action. The simplest way to send such a request is the `kubectl auth can-i` command. The `--as` flag sets the user name to impersonate and `--as-group` sets their group, so `kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-academy --as=alice --as-group=tenant-academy-view` responds `no`, and with the `tenant-academy-admin` group it responds `yes`. Only someone allowed the impersonate action may act as another user, usually the platform administrator. The profession did not cover this command; the lesson on authorization of the Kubernetes Deep Dive course covers it in detail ([lesson](/en/lesson/deep.authorization)). A script of the course’s reference recording asked this for every level and about twenty actions, and the full table of answers is under “More detail” below this lesson.',
    ),
    callout(
      'docs-differ',
      'warn',
      ['Документация и версия 1.8.0 расходятся', 'The documentation and version 1.8.0 differ'],
      'В описании тенанта в документации сказано, что вложенные тенанты создаёт администратор тенанта. В Cozystack 1.8.0 роль `admin` создавать объекты `Tenant` не может, это право есть только у `super-admin`, и в лабораторной этого модуля вы увидите отказ сами.',
      'The tenant page of the documentation says that a tenant administrator creates nested tenants. In Cozystack 1.8.0 the `admin` role may not create `Tenant` objects, only `super-admin` may, and you will see the rejection yourself in this module’s lab.',
    ),
    quiz('check-admin', 'cozy.q.m3-admin-tenant'),
    ...more(
      text(
        'matrix-intro',
        'Полная таблица прав из эталонной записи. Скрипт отправил по одному запросу SubjectAccessReview на каждую клетку: пользователь `alice`, группа `tenant-academy-<уровень>`. Часть строк касается того, что курс разбирает позже или не разбирает вовсе: консоль и экран машины (модуль 5), выпуск и отзыв паролей и резервное копирование (курс [«Cozystack для команд приложений»](/ru/course/cozystack-app-teams)). Последние строки показывают наследование: права из academy действуют в `tenant-academy-teama`, а в `tenant-root` не действуют.',
        'The full table of permissions from the reference recording. The script sent one SubjectAccessReview per cell: The `alice` user, the `tenant-academy-<level>` group. Some rows concern things the course covers later or not at all: a machine’s console and screen (module 5), issuing and revoking passwords and backups (the course [Cozystack for Application Teams](/en/course/cozystack-app-teams)). The last rows show the inheritance: permissions in academy hold in `tenant-academy-teama` and do not hold in `tenant-root`.',
      ),
      figure('matrix', MATRIX),
      text(
        'can-i-trap',
        'У команды `kubectl auth can-i` есть ловушка: `kubectl auth can-i get pods/log` kubectl понимает как вопрос про под с именем `log`, а не про журналы подов, и ответ получается про другое. Чтобы спросить про журналы, добавьте флаг `--subresource=log` или отправьте SubjectAccessReview, как это делал скрипт эталонной записи. Список всего, что разрешено уровню `view`, выводит `kubectl auth can-i --list`:',
        'The `kubectl auth can-i` command has a trap: kubectl reads `kubectl auth can-i get pods/log` as a question about a pod named `log`, not about pod logs, and the response is about something else. To ask about logs, add the `--subresource=log` flag or send a SubjectAccessReview, as the script of the reference recording did. `kubectl auth can-i --list` prints everything the `view` level is allowed:',
      ),
      figure('can-i-list', `$ kubectl auth can-i --list -n tenant-academy --as=alice --as-group=tenant-academy-view --as-group=system:authenticated | grep -E 'apps.cozystack.io|core.cozystack.io|^pods|^secrets|kubevirt'
pods                                                          []                  []                                     [get list watch]
*.apps.cozystack.io                                           []                  []                                     [get list watch]
cdiconfigs.cdi.kubevirt.io                                    []                  []                                     [get list watch]
storageprofiles.cdi.kubevirt.io                               []                  []                                     [get list watch]
options.core.cozystack.io                                     []                  []                                     [get list watch]
taps.core.cozystack.io                                        []                  []                                     [get list watch]
tenantnamespaces.core.cozystack.io                            []                  []                                     [get list watch]
virtualmachineclusterinstancetypes.instancetype.kubevirt.io   []                  []                                     [get list watch]
virtualmachineclusterpreferences.instancetype.kubevirt.io     []                  []                                     [get list watch]
credentials.core.cozystack.io                                 []                  []                                     [get list]
kubevirts.kubevirt.io                                         []                  []                                     [get list]
guestfs.subresources.kubevirt.io                              []                  []                                     [get list]
version.subresources.kubevirt.io                              []                  []                                     [get list]`),
    ),
    summary(
      'Квота тенанта из поля `spec.resourceQuotas` становится ResourceQuota `tenant-quota`: лимиты процессора равны квоте, запросы составляют десятую часть, память делится один к одному. Квота дочернего тенанта вычитается из квоты родителя, остаток показывает `tenant-quota-allocated`, а тенант, который просит больше остатка, отклоняется при создании. Уровни доступа `view`, `use`, `admin` и `super-admin` вложены друг в друга и наследуются вниз по дереву; приложения заказывает `admin`, тенанты создаёт `super-admin`, а секреты тенанта читают через `tenantsecrets`. Проверить, разрешено ли действие, можно командой `kubectl auth can-i` с флагами `--as` и `--as-group`. В лабораторной вы создадите тенант с квотой и проверите эти правила сами.',
      'The tenant quota from `spec.resourceQuotas` becomes the `tenant-quota` ResourceQuota: the CPU limits equal the quota, the requests are a tenth of it, and memory is allocated one to one. A child tenant’s quota is taken out of its parent’s, `tenant-quota-allocated` shows what is left, and a tenant that asks for more than is left is rejected at creation. The access levels `view`, `use`, `admin` and `super-admin` nest inside each other and are inherited down the tree; `admin` orders applications, `super-admin` creates tenants, and the tenant’s secrets are read through `tenantsecrets`. Whether an action is allowed can be checked with `kubectl auth can-i` and the flags `--as` and `--as-group`. In the lab you will create a tenant with a quota and check these rules yourself.',
    ),
  ],
};
