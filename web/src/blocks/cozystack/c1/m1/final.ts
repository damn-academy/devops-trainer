// Module 1, the final lesson: a recap and the module test. Items mix the three
// theory lessons and the lab; the outputs are those of goldens/1.8.0
// transcripts 08 (quota refusals) and 09 (access matrix).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from './shared';

/** The message of transcript 08 with another application and other numbers (a database `audit` asking for 3 CPUs and 6Gi), so the item checks reading, not recall. */
const EVENT = '2m03s   Warning   FailedCreate   job/postgres-audit-1-initdb   Error creating: pods "postgres-audit-1-initdb-p5k8d" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=3,limits.memory=6Gi,requests.cpu=300m,requests.memory=6442450944, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4294967296';

export const M1_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m1f-order',
    kind: 'order',
    prompt: bi('Администратор academy выполнил `kubectl apply` с манифестом Postgres, экземпляр которого просит больше процессора, чем осталось в квоте тенанта. Расставьте по порядку то, что происходит дальше.', 'The administrator of academy ran `kubectl apply` with a Postgres manifest whose instance asks for more CPU than the tenant’s quota has left. Put what happens next in order.'),
    steps: [
      { id: 'api', text: bi('cozystack-api принимает объект Postgres, не сверяя его с квотой', 'cozystack-api accepts the Postgres object without checking it against the quota') },
      { id: 'hr', text: bi('HelmRelease устанавливает чарт, и появляется объект Cluster для CloudNativePG', 'the HelmRelease installs the chart, and a Cluster object for CloudNativePG appears') },
      { id: 'job', text: bi('оператор создаёт задание initdb и пытается создать его под', 'the operator creates the initdb job and tries to create its pod') },
      { id: 'quota', text: bi('ResourceQuota не пропускает под, и в событиях появляется FailedCreate с текстом exceeded quota', 'the ResourceQuota does not let the pod in, and a FailedCreate event with the text exceeded quota appears') },
      { id: 'timeout', text: bi('через 10 минут установка завершается ошибкой, и приложение получает Ready=False с причиной InstallFailed', 'after 10 minutes the install fails, and the application gets Ready=False with reason InstallFailed') },
    ],
    explain: bi('Квота приложения проверяется не при заказе, а у каждого пода в момент его создания. Поэтому заказ сначала проходит весь путь до оператора, а отказ появляется только в событиях, и лишь через 10 минут о нём косвенно сообщает ошибка установки.', 'An application’s quota is checked each time one of its pods is created, not when the order is placed. So the order first goes all the way to the operator, the rejection appears only in the events, and only after 10 minutes does the install error hint at it.'),
    concepts: ['cozy.pod-quota-refusal'],
  },
  {
    id: 'cozy.q.c1-m1f-bug',
    kind: 'bugfind',
    prompt: bi('У дочернего тенанта teama квота 2 процессора и 4 ГиБ памяти, и своих приложений у него пока нет. Администратор заказал там базу по этому манифесту, объект создался, но ни одного пода не появилось. Найдите строку, из-за которой поды не проходят квоту.', 'The child tenant teama has a quota of 2 CPUs and 4 GiB of memory and runs no applications yet. The administrator ordered a database there with this manifest; the object was created, but no pod appeared. Find the line that keeps the pods out of the quota.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy-teama
spec:
  replicas: 1
  size: 10Gi
  resources:
    cpu: "4"
    memory: 2Gi`,
    bug: [10],
    why: {
      10: bi('Лимит процессора экземпляра равен 4, а квота teama разрешает только 2. Под задания initdb получает тот же лимит, и ResourceQuota его не пропускает.', 'The instance’s CPU limit is 4, while teama’s quota allows only 2. The initdb job’s pod gets the same limit, and the ResourceQuota does not let it in.'),
      8: bi('Своей квоты на хранилище у teama нет, поэтому том берёт место из запаса родительского тенанта academy, а там 10 ГиБ помещаются. Объём тома здесь ни при чём.', 'The teama tenant has no storage quota of its own, so the volume takes space from the pool of its parent tenant academy, and 10 GiB fit there. The volume size is not the cause here.'),
      11: bi('Два гибибайта памяти помещаются в квоту 4 ГиБ.', 'Two gibibytes of memory fit into the 4 GiB quota.'),
      5: bi('Права администратора academy действуют и в дочернем teama, поэтому заказ туда принят.', 'Academy’s administrator permissions hold in the child teama as well, so the order there was accepted.'),
    },
    concepts: ['cozy.pod-quota-refusal', 'cozy.tenant-quota'],
  },
  mcq(
    'cozy.q.c1-m1f-event',
    bi(`Через минуту после заказа администратор нашёл в событиях тенанта такую строку. Что из неё следует?\n\n\`\`\`\n${EVENT}\n\`\`\``, `A minute after the order the administrator found this line in the tenant’s events. What follows from it?\n\n\`\`\`\n${EVENT}\n\`\`\``),
    options(
      [bi('Экземпляр не помещается в квоту тенанта ни по процессору, ни по памяти', 'The instance fits the tenant’s quota in neither CPU nor memory'), bi('Часть `requested` показывает, что просит под (3 процессора и 6 ГиБ), `used` — что уже занято, `limited` — предел квоты (2 процессора и 4 ГиБ). Задание initdb со старым размером оператор не заменит, поэтому пустую базу удаляют и заказывают заново меньшего размера или просят большую квоту.', 'The `requested` part shows what the pod asks for (3 CPUs and 6 GiB), `used` what is already taken, `limited` the quota’s ceiling (2 CPUs and 4 GiB). The operator does not replace the initdb job of the old size, so the empty database is deleted and ordered again smaller, or a bigger quota is requested.')],
      [bi('Квоту заняли другие приложения тенанта, и нужно удалить одно из них', 'Other applications of the tenant used up the quota, and one of them has to be deleted'), bi('В части `used` стоят нули, значит, тенант пуст и квоту превышает сам заказ.', 'The `used` part shows zeros: the tenant is empty, and the order itself exceeds the quota.')],
      [bi('Платформа отклонила заказ, и объекта Postgres больше нет', 'The platform rejected the order, and the Postgres object is gone'), bi('Объект приложения остаётся, потому что отказ получил под задания initdb, а не сам заказ.', 'The application object stays: the initdb job’s pod was rejected, not the order.')],
      [bi('Оператор CloudNativePG сломался и создаёт поды с ошибкой', 'The CloudNativePG operator broke and creates pods with an error'), bi('Оператор работает правильно и повторяет попытки, а под не создаёт Kubernetes, сверив его с ResourceQuota `tenant-quota`.', 'The operator works correctly and keeps retrying; Kubernetes does not create the pod after checking it against the `tenant-quota` ResourceQuota.')],
    ),
    ['cozy.pod-quota-refusal'],
  ),
  {
    id: 'cozy.q.c1-m1f-forbidden',
    kind: 'multi',
    prompt: bi('Разработчик с уровнем `admin` в тенанте academy выполняет команды в `tenant-academy`. Какие из них получат Forbidden?', 'A developer with the `admin` level in the academy tenant runs commands in `tenant-academy`. Which of them get Forbidden? Select all that apply.'),
    options: [
      { id: 'logs', text: 'kubectl logs postgres-orders-1', correct: true, why: bi('Журналы подов через API не читает ни один уровень тенанта.', 'No tenant level reads pod logs through the API.') },
      { id: 'secrets', text: 'kubectl get secrets', correct: true, why: bi('Объекты Secret закрыты для всех уровней тенанта.', 'Secret objects are closed to every tenant level.') },
      { id: 'tenant', text: 'kubectl apply -f tenant-sandbox.yaml', correct: true, why: bi('Дочерние тенанты создаёт только `super-admin`.', 'Only `super-admin` creates child tenants.') },
      { id: 'tsecrets', text: 'kubectl get tenantsecrets', why: bi('`tenantsecrets` читают уровни `use`, `admin` и `super-admin`.', '`tenantsecrets` are read by the `use`, `admin` and `super-admin` levels.') },
      { id: 'mint', text: 'kubectl create --raw …/credentials/postgres-orders.web/mint', why: bi('Выдавать пароли может уровень `admin` и выше.', 'The `admin` level and above may issue passwords.') },
    ],
    concepts: ['cozy.access-level', 'cozy.tenantsecrets'],
  },
  {
    id: 'cozy.q.c1-m1f-where',
    kind: 'match',
    prompt: bi('Сопоставьте сообщение об отказе с тем, кто и когда его выдал.', 'Match each rejection message with who issued it and when.'),
    pairs: [
      { id: 'rbac', left: '…cannot create resource "tenants" in API group "apps.cozystack.io"…', right: bi('RBAC API-сервера в момент запроса, если у пользователя нет права', 'the API server’s RBAC at the moment of the request, when the user lacks the permission') },
      { id: 'tenant', left: '…requested 20 exceeds the remaining "cpu" quota of 400m…', right: bi('cozystack-api при создании дочернего тенанта', 'cozystack-api when a child tenant is created') },
      { id: 'pod', left: '…is forbidden: exceeded quota: tenant-quota…', right: bi('ResourceQuota при создании пода приложения', 'the ResourceQuota when an application’s pod is created') },
      { id: 'helm', left: '…timeout waiting for: [Cluster/…/postgres-big status: \'InProgress\']', right: bi('контроллер Helm через 10 минут ожидания', 'the Helm controller after 10 minutes of waiting') },
    ],
    explain: bi('По тексту отказа видно, где искать: Forbidden со словом resource пришёл от прав, остаток квоты в ответе на заказ тенанта посчитал cozystack-api, exceeded quota в событии написал Kubernetes, а сообщение об истечении времени ожидания говорит только, что ждать перестали.', 'The rejection text tells where to look: Forbidden with the word resource came from the permissions, the remaining quota in the reply to a tenant order was computed by cozystack-api, exceeded quota in an event was written by Kubernetes, and a timeout only says that the waiting stopped.'),
    concepts: ['cozy.access-level', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal'],
  },
  {
    id: 'cozy.q.c1-m1f-tsecrets',
    kind: 'fill-command',
    prompt: bi('Новому участнику команды нужен kubeconfig тенанта, а `kubectl get secrets` отвечает Forbidden. Допишите команду, которая покажет секреты, доступные тенанту.', 'A new team member needs the tenant kubeconfig, and `kubectl get secrets` returns Forbidden. Complete the command that shows the secrets available to the tenant.'),
    template: 'kubectl get ___ -n tenant-academy',
    answers: ['tenantsecrets', 'tenantsecrets.core.cozystack.io', 'tenantsecret'],
    misconceptions: [
      { match: '^\\s*secrets?\\b', why: bi('Объекты Secret не читает ни один уровень тенанта. Секреты тенанта отдаёт отдельный ресурс.', 'No tenant level reads Secret objects. A separate resource serves the tenant’s secrets.') },
      { match: 'credentials', why: bi('Credentials API выдаёт пароли пользователей Postgres, а kubeconfig лежит среди секретов тенанта.', 'The Credentials API issues Postgres user passwords, while the kubeconfig is among the tenant’s secrets.') },
    ],
    explain: bi('`tenantsecrets` показывает Secret, которые платформа пометила как принадлежащие тенанту: `kubeconfig-tenant-academy`, сертификат базы и kubeconfig, который платформенная команда выдала конвейеру CI.', '`tenantsecrets` shows the Secrets the platform marked as belonging to the tenant: `kubeconfig-tenant-academy`, a database certificate and the kubeconfig the platform team issued to the CI pipeline.'),
    concepts: ['cozy.tenantsecrets'],
  },
  mcq(
    'cozy.q.c1-m1f-allocated',
    bi('Платформенная команда увеличила квоту тенанта academy до 10 процессоров. Дочернему тенанту teama выдано 3 процессора, а лимиты процессора подов самого academy вместе составляют 6,2 процессора. Суперадминистратор academy отправляет объект Tenant с квотой в 1 процессор для тенанта стенда. Что ответит платформа?', 'The platform team raised the quota of the academy tenant to 10 CPUs. The child tenant teama got 3 CPUs, and the CPU limits of academy’s own pods add up to 6.2 CPUs. A super-admin of academy sends a Tenant object with a 1 CPU quota for a test-environment tenant. What will the platform respond?'),
    options(
      [bi('Отклонит объект Tenant сразу и назовёт остаток 800m', 'It rejects the Tenant object at once and names a remainder of 800m'), bi('Остаток равен 10 − 3 − 6,2 = 0,8 процессора, а запрошен целый процессор, поэтому cozystack-api не создаёт тенант.', 'What is left is 10 − 3 − 6.2 = 0.8 CPU, while a whole CPU was asked for, so cozystack-api does not create the tenant.')],
      [bi('Создаст тенант, потому что в `tenant-quota` свободно 3,8 процессора', 'It creates the tenant, because 3.8 CPUs are free in `tenant-quota`'), bi('Три процессора из этих 3,8 уже выданы teama. Остаток считается без них.', 'Three of those 3.8 CPUs are already given to teama. The remainder is counted without them.')],
      [bi('Создаст тенант, а отказ получат его будущие поды', 'It creates the tenant, and its future pods get the rejection'), bi('Так квота останавливает приложение, потому что его поды сверяются с ней позже. Квоту дочернего тенанта cozystack-api проверяет сразу.', 'That is how the quota stops an application: its pods are checked against it later. cozystack-api checks a child tenant’s quota at once.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
];

export const m1Final: Lesson = {
  id: `${BLOCK}.m1-final`,
  block: BLOCK,
  title: finalTitle(1),
  summary: bi('Тест модуля проверяет, как вместе работают уровни доступа команды, способы входа в тенант, `tenantsecrets` и квоты с двумя местами отказа.', 'The module quiz checks how the team’s access levels, the ways into a tenant, `tenantsecrets` and the quotas with their two places of rejection work together.'),
  introduces: [],
  uses: ['cozy.access-level', 'cozy.tenantsecrets', 'cozy.tenant-kubeconfig', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.roles, S.resources, S.tenantSecretsRest, S.quota]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» прошла по границам своего тенанта. Права в тенанте выдаются одним из четырёх вложенных уровней: `view` смотрит, `use` вдобавок открывает консоль машины и читает `tenantsecrets`, `admin` заказывает и удаляет приложения и выдаёт пароли, а `super-admin` создаёт ещё и дочерние тенанты, меняет их квоты и заказывает модули тенанта. Журналов подов, `exec` и объектов Secret через API нет ни у одного уровня, поэтому журналы команда читает в консоли, а свои секреты, в том числе kubeconfig тенанта, берёт из `tenantsecrets`. Человек входит через Keycloak, и в kubeconfig тенанта нет секрета. Программам платформенная команда создаёт сервисную учётную запись, привязанную к роли нужного уровня, и её kubeconfig хранят только в хранилище секретов CI, потому что он сам даёт права. Квота останавливает заказ в двух местах: дочерний тенант, который просит больше остатка, cozystack-api отклоняет сразу, а приложение принимает, и уже его поды и служебные задания чарта по одному не проходят ResourceQuota, о чём говорит событие exceeded quota. Тест ниже проверяет всё это вместе, а в следующем модуле команда будет заказывать и менять приложения.',
      'In this module the Orders team walked the boundaries of its tenant. Permissions in a tenant come as one of four nested levels: `view` looks, `use` also opens a machine’s console and reads `tenantsecrets`, `admin` orders and deletes applications and issues passwords, and `super-admin` also creates child tenants, changes their quotas and orders tenant modules. No level has pod logs, `exec` or Secret objects through the API, so the team reads logs in the console and takes its own secrets, the tenant kubeconfig included, from `tenantsecrets`. A person signs in through Keycloak, so the tenant kubeconfig holds no secret. For programs the platform team creates a service account bound to the role of the needed level, and its kubeconfig is kept only in the CI secret store, because it grants permissions by itself. The quota stops an order in two places: cozystack-api rejects a child tenant larger than the remainder at once, while it accepts an application, and then its pods and the chart’s service jobs fail the ResourceQuota one by one, as the exceeded quota event says. The quiz below checks all of this together, and in the next module the team will order and change applications.',
      'review',
    ),
    moduleQuiz(1, M1_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, приложите модуль к своей работе. Кому в вашей команде хватило бы уровня `view` или `use`, а кому действительно нужен `admin`, который может удалить рабочую базу? Где сейчас хранятся токены ваших конвейеров CI и кто сможет ими воспользоваться, если человек, видевший токен, уйдёт из команды? И сколько процессора осталось бы у вашей команды для следующего заказа, если посчитать его по меньшей из двух квот?',
      'Before you go on, apply the module to your own work. Who in your team would be fine with the `view` or `use` level, and who really needs `admin`, which can delete a production database? Where are the tokens of your CI pipelines kept now, and who could use them if a person who saw a token left the team? And how much CPU would your team have left for its next order if you counted it by the smaller of the two quotas?',
      'review',
    ),
  ],
};
