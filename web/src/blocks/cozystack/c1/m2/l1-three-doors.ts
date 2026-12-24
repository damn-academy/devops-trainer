// Module 2, lesson 1 «Три двери к одному API». C0 introduced the doors
// (cozystack-fundamentals.order-path); here the team learns what follows from
// one object behind them: the API returns the whole spec with the chart's
// defaults, every door changes the same object, the object does not record
// who changed it, and Terraform's kubernetes_manifest proposes to return the
// fields of its file when another door changed them. Outputs:
// goldens/1.8.0/yaml/live/postgres-orders.yaml (trimmed) and transcript 10
// (kubectl patch; the figure shows the application, which a tenant user reads,
// not `get hr`, which only the cluster admin who recorded it reads). The plan
// and the field manager conflict come from the live run of 23.12.2026
// (goldens/1.8.0/workshop-2026-12-23/08-terraform-drift.txt, Terraform 1.9.8,
// hashicorp/kubernetes 2.38.0): without `field_manager { force_conflicts =
// true }` every apply that changes a field fails with a conflict against
// `before-first-apply`, with or without a manual change.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from '../m1/shared';

export const DOORS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-doors-revert',
    bi('Базу `orders` команда описала в Terraform с `replicas: 2`, и, как советует этот урок, в ресурсе `kubernetes_manifest` стоит блок `field_manager { force_conflicts = true }`. Дежурный ночью увеличил в консоли число экземпляров до трёх, чтобы разгрузить основной экземпляр. Утром разработчик запускает `terraform apply` для другой правки в том же репозитории. Что станет с базой?', 'The team described the `orders` database in Terraform with `replicas: 2`, and, as this lesson advises, the `kubernetes_manifest` resource has the block `field_manager { force_conflicts = true }`. At night the on-call engineer raised the number of instances to three in the console to take load off the primary. In the morning a developer runs `terraform apply` for another change in the same repository. What happens to the database?'),
    options(
      [bi('Число экземпляров вернётся к двум, и план покажет это изменение', 'The number of instances goes back to two, and the plan shows that change'), bi('План сравнивает поля файла с объектом и предлагает вернуть `replicas` к 2. С `force_conflicts = true` применение забирает поле себе, и ночная правка дежурного пропадает, если разработчик не заметит её в плане: объект не хранит, кто и зачем её сделал. Поэтому команде нужна договорённость об одной двери для каждого приложения.', 'The plan compares the fields of the file with the object and proposes to set `replicas` back to 2. With `force_conflicts = true` the apply takes the field over, and the on-call engineer’s night change is lost unless the developer notices it in the plan: the object does not keep who made it or why. That is why the team needs an agreement on one door for each application.')],
      [bi('`terraform apply` завершится ошибкой конфликта владельцев полей, и экземпляров останется три', '`terraform apply` fails with a field manager conflict, and three instances remain'), bi('Так было бы без блока `field_manager`: тогда любое применение, которое меняет поле, получает конфликт владельцев полей с `before-first-apply`. Блок `force_conflicts = true` в ресурсе этот конфликт снимает.', 'That would happen without the `field_manager` block: then every apply that changes a field gets a field manager conflict with `before-first-apply`. The block `force_conflicts = true` in the resource removes that conflict.')],
      [bi('Останется три, потому что консоль и Terraform меняют разные объекты', 'It stays at three, because the console and Terraform change different objects'), bi('Объект один, `postgreses.apps.cozystack.io/orders`, и обе двери пишут в него, поэтому Terraform вернёт в него значение из своего файла.', 'There is one object, `postgreses.apps.cozystack.io/orders`, and both doors write to it, so Terraform puts the value from its file back into it.')],
    ),
    ['iac.drift', 'cozy.three-doors'],
  ),
  {
    id: 'cozy.q.c1-doors-patch',
    kind: 'fill-command',
    prompt: bi('Нужно поменять у базы `orders` только размер экземпляра на `t1.small`, не трогая остальные поля и не открывая редактор. Допишите команду так, как это сделали на эталонной платформе.', 'You need to change only the instance size of the `orders` database to `t1.small`, without touching the other fields and without opening an editor. Complete the command as it was done on the reference platform.'),
    template: 'kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p ___',
    // Spacing inside the JSON does not matter to kubectl, so the usual spellings count (review round 23.12.2026, ЗАД-11/2).
    answers: [`'{"spec":{"resourcesPreset":"t1.small"}}'`, `'{"spec": {"resourcesPreset": "t1.small"}}'`, `'{"spec": {"resourcesPreset":"t1.small"}}'`, `'{"spec":{"resourcesPreset": "t1.small"}}'`, `'{ "spec": { "resourcesPreset": "t1.small" } }'`, `"{\\"spec\\":{\\"resourcesPreset\\":\\"t1.small\\"}}"`],
    misconceptions: [
      { match: 'preset"\\s*:', why: bi('Поле называется `resourcesPreset`, а не `preset`.', 'The field is called `resourcesPreset`, not `preset`.') },
      { match: '^\\s*\'?\\{\\s*"resourcesPreset"', why: bi('Поле лежит внутри `spec`, поэтому патч начинается с `{"spec":…}`.', 'The field is inside `spec`, so the patch starts with `{"spec":…}`.') },
    ],
    explain: bi('Патч `--type=merge` меняет только названные в нём поля, а остальные оставляет как есть. В ответ kubectl печатает `postgres.apps.cozystack.io/orders patched`, платформа начинает обновление, и условие Ready приложения становится Unknown.', 'A `--type=merge` patch changes only the fields it names and leaves the rest alone. kubectl responds `postgres.apps.cozystack.io/orders patched`, the platform starts an upgrade, and the application’s Ready condition becomes Unknown.'),
    concepts: ['cozy.three-doors'],
  },
  mcq(
    'cozy.q.c1-doors-who',
    bi('Размер экземпляра базы `orders` вчера сменился, и никто в команде не признаётся. Где команда найдёт, кто это сделал?', 'Yesterday the instance size of the `orders` database changed, and nobody on the team admits to it. Where will the team find who did it?'),
    options(
      [bi('Нигде в самом объекте: он не хранит, кто и через какую дверь его менял', 'Nowhere in the object itself: it does not keep who changed it or through which door'), bi('`cozystack-api` собирает объект приложения из HelmRelease при каждом чтении и не хранит `managedFields`. Поэтому каждую базу меняют только через одну дверь, а договорённость о владельце и история в Git заменяют журнал правок.', '`cozystack-api` builds the application object from the HelmRelease on every read and keeps no `managedFields`. So each database is changed through one door only, and an agreement on the owner and the Git history stand in for a change log.')],
      [bi('В поле `managedFields` объекта Postgres, где записано, кто менял поля', 'In the `managedFields` field of the Postgres object, which records who changed the fields'), bi('У объектов `apps.cozystack.io` этого поля нет.', 'Objects of `apps.cozystack.io` do not have this field.')],
      [bi('В событиях HelmRelease: там записано имя пользователя, менявшего базу', 'In the HelmRelease events: they record the name of the user who changed the database'), bi('События HelmRelease говорят, что обновление прошло или не прошло, но не говорят, кто его вызвал.', 'HelmRelease events say whether an upgrade succeeded or failed, but not who caused it.')],
    ),
    ['cozy.three-doors'],
  ),
];

/**
 * goldens/1.8.0/yaml/live/postgres-orders.yaml, the spec trimmed to the fields of the order and a few defaults.
 * The reference order named its database `shop`; the course's orders (labs/common.ts POSTGRES_ORDERS, the
 * lesson on users and databases of module 3) name it `orders`, so the database is renamed here to match.
 */
const LIVE = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  backup:
    enabled: false
    …
  databases:
    orders:
      roles:
        admin:
          - web
        readonly:
          - report
  external: false
  flavor: postgresql
  …
  replicas: 2
  resources: {}
  resourcesPreset: t1.micro
  size: 2Gi
  storageClass: ""
  users:
    report: {}
    web: {}
  version: v18
status:
  conditions:
    …`;

const PATCH = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{.spec.resourcesPreset}{"\\n"}'
t1.micro

$ kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'
postgres.apps.cozystack.io/orders patched

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders
NAME     READY     WORKLOADS   AGE   VERSION
orders   Unknown   True        14m   746fab0ad290`;

const TERRAFORM = `resource "kubernetes_manifest" "orders" {
  field_manager {
    force_conflicts = true
  }
  manifest = {
    "apiVersion" = "apps.cozystack.io/v1alpha1"
    "kind"       = "Postgres"
    "metadata" = {
      "name"      = "orders"
      "namespace" = "tenant-academy"
    }
    "spec" = {
      "replicas"        = 2
      "size"            = "2Gi"
      "resourcesPreset" = "t1.small"
    }
  }
}`;

/**
 * goldens/1.8.0/workshop-2026-12-23/08-terraform-drift.txt (Terraform 1.9.8, hashicorp/kubernetes 2.38.0),
 * the resource `tfdb` in tenant `cozycourse` renamed to the course's `orders` in `tenant-academy`, the plan trimmed.
 */
const CONFLICT = `$ terraform apply -no-color
…
  ~ resource "kubernetes_manifest" "orders" {
      ~ object   = {
          ~ spec       = {
              ~ resourcesPreset      = "t1.medium" -> "t1.small"
…
kubernetes_manifest.orders: Modifying...

Error: There was a field manager conflict when trying to apply the manifest for "tenant-academy/orders"

The API returned the following conflict: "Apply failed with 1 conflict:
conflict with \"before-first-apply\" using apps.cozystack.io/v1alpha1:
.spec.resourcesPreset"

You can override this conflict by setting "force_conflicts" to true in the
"field_manager" block.`;

export const threeDoors: Lesson = {
  id: `${BLOCK}.three-doors`,
  block: BLOCK,
  title: bi('Три двери к одному API', 'Three doors to one API'),
  summary: bi(
    'Консоль, kubectl и Terraform меняют один и тот же объект приложения, а API возвращает его целиком, со всеми значениями по умолчанию. Объект не помнит, кто и через какую дверь его поменял, а Terraform с блоком `field_manager { force_conflicts = true }`, который урок советует ставить сразу, при следующем запуске вернёт полям своего файла их значения из файла, если их изменили через другую дверь; без этого блока `terraform apply` завершится конфликтом владельцев полей. Поэтому у каждого приложения команды должна быть одна дверь, через которую его меняют.',
    'The console, kubectl and Terraform change one and the same application object, and the API returns it whole, with every default value. The object does not remember who changed it or through which door, and on its next run Terraform with the block `field_manager { force_conflicts = true }`, which the lesson advises adding from the start, resets the fields in its file to the file’s values if another door changed them; without that block `terraform apply` fails with a field manager conflict. So each of the team’s applications needs one door through which it is changed.',
  ),
  introduces: [],
  uses: ['cozy.three-doors', 'cozy.application', 'cozy.apps-api', 'cozy.console', 'iac.provider', 'iac.plan', 'iac.drift', 'k8s.helm-release'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.api, S.postgres, S.tfManifest]),
  sections: [
    text(
      'hook',
      'В команде «Заказы» базы заказывают по-разному. Стажёр нажимает кнопки в консоли, разработчик хранит описание базы заказов в Terraform, а дежурный ночью исправляет что-нибудь одной командой kubectl. Всё это работает, пока три человека не поменяют одну базу каждый своим способом: тогда ночная правка дежурного утром пропадает без следа, и никто не понимает почему. Этот урок объясняет, как три двери сходятся в одном объекте и как договориться, чтобы правки не терялись.',
      'The Orders team orders databases in different ways. An intern clicks buttons in the console, a developer keeps the orders database in Terraform, and the on-call engineer fixes something at night with a single kubectl command. All of this works until three people change one database, each in their own way: then the on-call engineer’s night fix is gone by the morning without a trace, and nobody understands why. This lesson explains how the three doors meet in one object and how to agree so that changes are not lost.',
      'hook',
    ),
    text(
      'one-object',
      'Вы уже знаете из [урока о пути заказа курса «Основы Cozystack»](' + c0Link('order-path') + '), что консоль, kubectl и Terraform отправляют один и тот же объект в API `apps.cozystack.io`. Посмотрите, каким этот объект возвращается из API. Он содержит не только поля, которые команда задала при заказе, но и все значения по умолчанию из чарта: резервное копирование выключено, внешнего адреса нет, версия PostgreSQL 18. Форма в консоли показывает те же поля, потому что её строит та же схема из ApplicationDefinition. Вот база `orders` с эталонной платформы, у которой оставлена часть полей:',
      'You already know from [the Cozystack Fundamentals lesson on the order path](' + c0Link('order-path') + ') that the console, kubectl and Terraform send one and the same object to the `apps.cozystack.io` API. Look at how this object comes back from the API. It holds not only the fields the team set when ordering but also every default value of the chart: backups off, no external address, PostgreSQL version 18. The console form shows the same fields, because the same schema from the ApplicationDefinition builds it. This is the `orders` database from the reference platform, with part of its fields kept:',
    ),
    figure('live', LIVE),
    text(
      'patch',
      'Любая дверь меняет этот объект целиком или по полям, и результат один. Дежурному на эталонной платформе нужно было поменять только размер экземпляра, и он отправил патч из одного поля командой `kubectl patch`. Остальные поля остались прежними, а через несколько секунд платформа начала обновление базы, и условие Ready приложения стало Unknown:',
      'Any door changes this object, whole or field by field, and the result is the same. On the reference platform the on-call engineer needed to change only the instance size, so they sent a one-field patch with `kubectl patch`. The other fields stayed as they were, and a few seconds later the platform started upgrading the database, and the application’s Ready condition became Unknown:',
    ),
    figure('patch-out', PATCH),
    quiz('check-patch', 'cozy.q.c1-doors-patch'),
    text(
      'terraform',
      'Terraform работает с тем же объектом по-своему. Если вы с ним не работали, хватит трёх понятий из блока об инфраструктуре как коде: [[iac.provider|провайдер]] — плагин Terraform, который переводит описание в файле в вызовы одного API; [[iac.plan|план]] — список изменений, которые Terraform собирается сделать; [[iac.drift|дрейф]] — расхождение между файлом и настоящим объектом. Ресурс `kubernetes_manifest` провайдера `kubernetes` хранит в файле те поля, которые команда считает своими:',
      'Terraform works with the same object in its own way. If you have not used it, three ideas from the infrastructure-as-code block are enough: a [[iac.provider|provider]] is a Terraform plugin that turns what the file describes into calls to one API; the [[iac.plan|plan]] is the list of changes Terraform is about to make; [[iac.drift|drift]] is the difference between the file and the real object. The `kubernetes_manifest` resource of the `kubernetes` provider keeps in a file the fields the team considers its own:',
    ),
    figure('terraform-file', TERRAFORM),
    text(
      'plan',
      'Перед каждым изменением команда `terraform plan` читает объект из API и сравнивает с файлом поля, которые в нём записаны. Если дежурный ночью поменял в консоли `resourcesPreset` на `t1.medium`, план покажет, что ресурс `kubernetes_manifest.orders` будет изменён на месте (`will be updated in-place`), а напротив поля будет стоять стрелка от нынешнего значения к значению из файла: `"t1.medium" -> "t1.small"`. Terraform считает правильным свой файл, поэтому `terraform apply` вернёт старый размер, и ночная правка пропадёт, если её не перенести в файл. Но сделает он это, только если в ресурсе есть блок `field_manager { force_conflicts = true }`, как в файле выше. `kubernetes_manifest` отправляет файл как server-side apply, а на объекте приложения Cozystack такое применение всегда получает конфликт владельцев полей, даже без чужой правки: `cozystack-api` не хранит, кто менял поля, и Terraform видит владельцем всех полей `before-first-apply`. Без этого блока `terraform apply` завершается ошибкой, и значение в API остаётся прежним. Так это выглядело на настоящей платформе, где `resourcesPreset` поменяли командой `kubectl patch`:',
      'Before every change, `terraform plan` reads the object from the API and compares the fields written in the file. If the on-call engineer changed `resourcesPreset` to `t1.medium` in the console at night, the plan shows that the `kubernetes_manifest.orders` resource will be updated in-place, and next to the field there is an arrow from the current value to the value in the file: `"t1.medium" -> "t1.small"`. Terraform treats its file as right, so `terraform apply` brings the old size back, and the night fix is lost unless it is moved into the file. But it does so only if the resource has the block `field_manager { force_conflicts = true }`, as in the file above. `kubernetes_manifest` sends the file as a server-side apply, and on a Cozystack application object such an apply always gets a field manager conflict, even without anyone else’s change: `cozystack-api` does not keep who changed the fields, so Terraform sees `before-first-apply` as the owner of every field. Without this block `terraform apply` fails, and the value in the API stays as it was. This is how it looked on a real platform where `resourcesPreset` had been changed with `kubectl patch`:',
    ),
    figure('conflict', CONFLICT),
    text(
      'force',
      'Поэтому в ресурс `kubernetes_manifest` для приложений Cozystack блок `field_manager { force_conflicts = true }` добавляют сразу. С ним `terraform apply` на том же объекте завершился строкой `Apply complete!`, и `resourcesPreset` снова стал таким, как в файле.',
      'So a `kubernetes_manifest` resource for Cozystack applications gets the block `field_manager { force_conflicts = true }` from the start. With it, `terraform apply` on the same object ended with `Apply complete!`, and `resourcesPreset` was again what the file says.',
    ),
    quiz('check-revert', 'cozy.q.c1-doors-revert'),
    text(
      'owner',
      'Узнать задним числом, кто поменял базу, по самому объекту нельзя. `cozystack-api` собирает объект приложения из HelmRelease при каждом чтении и не хранит поле `managedFields`, в котором Kubernetes обычно записывает, какая программа меняла поля, а события HelmRelease говорят только о том, прошло ли обновление. Поэтому команде нужна договорённость о том, что у каждого приложения одна дверь, через которую его меняют. Базу заказов, описанную в Terraform, меняют только правкой файла в Git, где видно, кто и когда её сделал, а консоль и kubectl служат для того, чтобы смотреть. Если ночью без ручной правки не обойтись, утром её переносят в файл до первого `terraform apply`.',
      'You cannot tell afterwards from the object itself who changed a database. `cozystack-api` builds the application object from the HelmRelease on every read and does not keep the `managedFields` field, where Kubernetes usually records which program changed which fields, and the HelmRelease events only say whether an upgrade succeeded. So the team needs an agreement: each application has one door through which it is changed. The orders database described in Terraform is changed only by editing the file in Git, where everyone sees who made the change and when, while the console and kubectl are for looking. If a manual change at night cannot be avoided, it is moved into the file in the morning, before the first `terraform apply`.',
    ),
    quiz('check-who', 'cozy.q.c1-doors-who'),
    summary(
      'Консоль, kubectl и Terraform меняют один объект приложения, и API возвращает его со всеми значениями по умолчанию из чарта. `kubectl patch --type=merge` меняет только названные поля, а платформа сразу начинает обновление. Terraform сравнивает поля своего файла с объектом, а `apply` на объекте приложения проходит только с `field_manager { force_conflicts = true }` и тогда возвращает полям значения из файла, даже если их поменяли через другую дверь. Объект не помнит, кто его менял, поэтому у каждого приложения команды одна дверь для правок, а остальные служат для чтения.',
      'The console, kubectl and Terraform change one application object, and the API returns it with every default value of the chart. `kubectl patch --type=merge` changes only the fields it names, and the platform starts an upgrade at once. Terraform compares the fields of its file with the object, and `apply` on an application object succeeds only with `field_manager { force_conflicts = true }`, which then reverts the fields to the file even if another door changed them. The object does not remember who changed it, so each of the team’s applications has one door for changes, and the others are for reading.',
    ),
  ],
};
