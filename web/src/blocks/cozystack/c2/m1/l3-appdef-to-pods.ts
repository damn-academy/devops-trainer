// Module 1, lesson 3 «От ApplicationDefinition к подам». The package of an
// application kind (packages/core/platform/sources/postgres-application.yaml):
// the component postgres has no install section and becomes only a chart
// artifact (ExternalArtifact cozystack-postgres-application-default-postgres,
// transcripts/01), the component postgres-rd installs the ApplicationDefinition
// in cozy-system; the operator of the kind comes from another package
// (sources/postgres-operator.yaml: HelmRelease postgres-operator in
// cozy-postgres-operator). cozystack-api serves the kind in apps.cozystack.io
// and turns an object into a HelmRelease named prefix + name
// (pkg/registry/apps/application/rest.go:719) with the object's labels under
// the prefix apps.cozystack.io- and the labels apps.cozystack.io/application.kind,
// .group and .name (rest.go:265–272); the Tenant kind has the prefix tenant-
// (packages/system/tenant-rd/cozyrds/tenant.yaml:25–32). Outputs:
// transcripts/01-platform-overview.txt and transcripts/03-postgres.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const APPDEF_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-appdef-prefix',
    bi('Команда «Заказы» заказала в тенанте `orders` компании «Веллум» базу Postgres с именем `orders`. Какой командой оператор платформы найдёт её HelmRelease?', 'The Orders team ordered a Postgres database named `orders` in Vellum’s `orders` tenant. Which command does the platform operator use to find its HelmRelease?'),
    options(
      ['kubectl get hr -n tenant-vellum-orders postgres-orders', bi('cozystack-api называет HelmRelease по префиксу из `release.prefix` ApplicationDefinition и имени объекта. У Postgres префикс `postgres-`, а пространство имён тенанта `orders` под `vellum` — `tenant-vellum-orders`.', 'cozystack-api names the HelmRelease from the `release.prefix` of the ApplicationDefinition and the object’s name. Postgres has the prefix `postgres-`, and the namespace of the `orders` tenant under `vellum` is `tenant-vellum-orders`.')],
      ['kubectl get hr -n tenant-vellum-orders orders', bi('HelmRelease с именем `orders` нет, потому что к имени объекта cozystack-api добавляет префикс вида.', 'There is no HelmRelease named `orders`: cozystack-api adds the kind’s prefix to the object’s name.')],
      ['kubectl get hr -n cozy-postgres-operator orders', bi('В `cozy-postgres-operator` стоит HelmRelease самого оператора CloudNativePG, а HelmRelease базы лежит в пространстве имён тенанта.', '`cozy-postgres-operator` holds the HelmRelease of the CloudNativePG operator itself, while the database’s HelmRelease lives in the tenant’s namespace.')],
    ),
    ['cozy.release-prefix', 'cozy.application-definition'],
  ),
  {
    id: 'cozy.q.c2-appdef-path',
    kind: 'order',
    prompt: bi('Расставьте по порядку звенья, через которые проходит заказ базы Postgres, от описания вида до работающего экземпляра.', 'Put in order the links an order of a Postgres database passes through, from the description of the kind to a running instance.'),
    steps: [
      { id: 'appdef', text: bi('ApplicationDefinition `postgres` описывает вид Postgres, его схему и `chartRef`', 'The ApplicationDefinition `postgres` describes the Postgres kind, its schema and `chartRef`') },
      { id: 'api', text: bi('cozystack-api принимает объект Postgres в группе `apps.cozystack.io`', 'cozystack-api accepts the Postgres object in the `apps.cozystack.io` group') },
      { id: 'hr', text: bi('cozystack-api создаёт HelmRelease `postgres-<имя>` с чартом из ExternalArtifact', 'cozystack-api creates the HelmRelease `postgres-<name>` with the chart from an ExternalArtifact') },
      { id: 'cluster', text: bi('Чарт создаёт объект Cluster для оператора CloudNativePG', 'The chart creates a Cluster object for the CloudNativePG operator') },
      { id: 'pods', text: bi('Оператор CloudNativePG создаёт поды экземпляров', 'The CloudNativePG operator creates the instance pods') },
    ],
    explain: bi('Каждое звено создаёт следующее: описание вида даёт API, API создаёт HelmRelease, чарт создаёт объект для оператора вида, а оператор вида создаёт поды. Поэтому неисправность ищут, идя по звеньям в этом порядке.', 'Each link creates the next one: the kind’s description adds the kind to the API, the API creates the HelmRelease, the chart creates the object for the kind’s operator, and that operator creates the pods. So you look for a fault by walking the links in this order.'),
    concepts: ['cozy.application-definition', 'cozy.release-prefix'],
  },
  mcq(
    'cozy.q.c2-appdef-operator',
    bi('По какому пакету ставится оператор CloudNativePG, который обслуживает все базы Postgres платформы, и где лежит его HelmRelease?', 'Which package installs the CloudNativePG operator that serves every Postgres database of the platform, and where is its HelmRelease?'),
    options(
      [bi('Пакет `cozystack.postgres-operator`, HelmRelease `postgres-operator` в `cozy-postgres-operator`', 'The package `cozystack.postgres-operator`, HelmRelease `postgres-operator` in `cozy-postgres-operator`'), bi('Оператор вида ставится отдельным пакетом. Пакет самого вида, `cozystack.postgres-application`, зависит от него и ставит только ApplicationDefinition.', 'The kind’s operator is installed by a separate package. The package of the kind itself, `cozystack.postgres-application`, depends on it and installs only the ApplicationDefinition.')],
      [bi('Пакет `cozystack.postgres-application` вместе с описанием вида, HelmRelease `postgres-rd` в `cozy-system`', 'The package `cozystack.postgres-application` together with the kind’s description, HelmRelease `postgres-rd` in `cozy-system`'), bi('`postgres-rd` ставит описание вида, ApplicationDefinition, а не оператор CloudNativePG.', '`postgres-rd` installs the kind’s description, the ApplicationDefinition, not the CloudNativePG operator.')],
      [bi('Его ставит HelmRelease каждой базы в пространстве имён тенанта', 'The HelmRelease of each database installs it in the tenant’s namespace'), bi('Оператор CloudNativePG один на всю платформу, а HelmRelease базы создаёт только объекты этой базы.', 'There is one CloudNativePG operator for the whole platform, and a database’s HelmRelease creates only that database’s objects.')],
    ),
    ['cozy.application-definition', 'cozy.package-helmrelease'],
  ),
];

/** transcripts/01-platform-overview.txt. */
const APPDEF = `$ kubectl get applicationdefinitions postgres -o jsonpath='{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}'
Postgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}
postgres-`;

/** packages/core/platform/sources/postgres-application.yaml at v1.8.0. */
const SOURCE = `apiVersion: cozystack.io/v1alpha1
kind: PackageSource
metadata:
  name: cozystack.postgres-application
spec:
  variants:
    - name: default
      dependsOn:
        - cozystack.networking
        - cozystack.postgres-operator
        - cozystack.cozystack-engine
      components:
        - name: postgres
          path: apps/postgres
        - name: postgres-rd
          path: system/postgres-rd
          install:
            namespace: cozy-system
            releaseName: postgres-rd`;

/** transcripts/03-postgres.txt, cut; the namespace renamed to the course's tenant. */
const ORDER = `$ kubectl get hr -n tenant-vellum-orders postgres-orders
NAME              AGE     READY   STATUS
postgres-orders   2m29s   True    Helm install succeeded for release tenant-vellum-orders/postgres-orders.v1 with chart postgres@0.0.0+746fab0ad290

$ kubectl get clusters.postgresql.cnpg.io -n tenant-vellum-orders
NAME              AGE     INSTANCES   READY   STATUS                     PRIMARY
postgres-orders   2m29s   2           2       Cluster in healthy state   postgres-orders-1

$ kubectl get pods -n tenant-vellum-orders
NAME                                     READY   STATUS      RESTARTS   AGE
postgres-orders-1                        1/1     Running     0          115s
postgres-orders-2                        1/1     Running     0          55s
postgres-orders-collation-repair-2c4tp   0/1     Completed   0          11s`;

export const appdefToPods: Lesson = {
  id: `${BLOCK}.appdef-to-pods`,
  block: BLOCK,
  title: bi('Путь приложения от ApplicationDefinition до подов', 'An application’s path from the ApplicationDefinition to the pods'),
  summary: bi(
    'Пакет вида приложения ставит его ApplicationDefinition и готовит чарт, а оператор вида ставится другим пакетом. cozystack-api обслуживает вид в `apps.cozystack.io`, называет HelmRelease заказа префиксом вида и именем объекта и ставит на него метки `apps.cozystack.io/application.*`. Чарт создаёт объект для оператора вида, а оператор вида создаёт поды.',
    'An application kind’s package installs its ApplicationDefinition and prepares the chart, while the kind’s operator comes from another package. cozystack-api serves the kind in `apps.cozystack.io`, names an order’s HelmRelease by the kind’s prefix and the object’s name and puts the `apps.cozystack.io/application.*` labels on it. The chart creates the object for the kind’s operator, and that operator creates the pods.',
  ),
  introduces: ['cozy.release-prefix'],
  uses: ['cozy.application-definition', 'cozy.apps-api', 'cozy.package', 'cozy.package-helmrelease', 'cozy.cloudnative-pg', 'cozy.application', 'k8s.helm-release', 'k8s.label', 'k8s.pod', 'k8s.operator'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.appDefs, S.appRest, S.tenantRd, S.packageSourceTypes, S.cnpg]),
  sections: [
    text(
      'hook',
      'Обращение команды «Заказы» о пропавшем Postgres оператор платформы начнёт разбирать с того, что пройдёт путь одного заказа: от описания вида в каталоге до пода базы. Каждое звено этого пути создаёт следующее, и неисправность прячется в том звене, где цепочка оборвалась. Путь вы уже видели со стороны команды: в [уроке о пути заказа](' + c0Link('order-path') + ') курса «Основы Cozystack» заказ шёл от консоли через cozystack-api и HelmRelease к оператору CloudNativePG. Теперь тот же путь виден со стороны платформы, со всеми объектами, которых команда не видит.',
      'The platform operator will start working on the Orders team’s ticket about the missing Postgres by walking the path of one order: from the kind’s description in the catalog to the database’s pod. Each link of this path creates the next one, and the fault hides in the link where the chain broke. You have already seen the path from the team’s side: in [the lesson on the order path](' + c0Link('order-path') + ') of the Cozystack Fundamentals course an order went from the console through cozystack-api and a HelmRelease to the CloudNativePG operator. Now the same path shows from the platform’s side, with all the objects the team does not see.',
      'hook',
    ),
    text(
      'kind-package',
      'Каждый вид приложения каталога ставит свой пакет. У Postgres это `cozystack.postgres-application`, и в его варианте два компонента. Компонент `postgres` раздела `install` не имеет: оператор Cozystack не ставит его, а только готовит из него чарт, объект ExternalArtifact, по которому потом будут ставиться заказы. Компонент `postgres-rd` ставится в `cozy-system` и создаёт ApplicationDefinition вида. Сам оператор CloudNativePG в этот пакет не входит: его ставит пакет `cozystack.postgres-operator` в пространство имён `cozy-postgres-operator`, и пакет вида зависит от него.',
      'Every application kind of the catalog is installed by a package of its own. For Postgres it is `cozystack.postgres-application`, and its variant has two components. The `postgres` component has no `install` section: the Cozystack operator does not install it but only prepares a chart from it, an ExternalArtifact object from which orders will later be installed. The `postgres-rd` component installs into `cozy-system` and creates the kind’s ApplicationDefinition. The CloudNativePG operator itself is not part of this package: the package `cozystack.postgres-operator` installs it into the `cozy-postgres-operator` namespace, and the kind’s package depends on it.',
    ),
    figure('source', SOURCE),
    quiz('check-operator', 'cozy.q.c2-appdef-operator'),
    text(
      'appdef',
      'ApplicationDefinition, которое вы встречали в курсе «Основы Cozystack», говорит cozystack-api три вещи: как называется вид в группе `apps.cozystack.io`, какой чарт ставить на каждый заказ и какой [[cozy.release-prefix|префикс]] ставить перед именем его HelmRelease. Имя ExternalArtifact в `chartRef` собрано из имени источника, варианта и компонента:',
      'The ApplicationDefinition you met in the Cozystack Fundamentals course tells cozystack-api three things: the kind’s name in the `apps.cozystack.io` group, the chart to install for each order and the [[cozy.release-prefix|prefix]] to put in front of the name of its HelmRelease. The ExternalArtifact name in `chartRef` is made of the source name, the variant and the component:',
    ),
    figure('appdef-out', APPDEF),
    text(
      'labels',
      'Когда команда заказывает базу `orders`, cozystack-api создаёт HelmRelease `postgres-orders` в пространстве имён тенанта. На этот HelmRelease он ставит три метки, по которым от HelmRelease можно вернуться к приложению: `apps.cozystack.io/application.kind` с видом, `apps.cozystack.io/application.group` с группой и `apps.cozystack.io/application.name` с именем объекта. Метки, которые команда поставила на сам объект приложения, переходят на HelmRelease с приставкой `apps.cozystack.io-`. У тенантов префикс свой, `tenant-`, поэтому тенант `analytics` в `tenant-vellum` ставится HelmRelease `tenant-analytics`. Остальной путь вы знаете: чарт создаёт объект Cluster, а оператор CloudNativePG по этому объекту создаёт поды экземпляров.',
      'When the team orders the `orders` database, cozystack-api creates the HelmRelease `postgres-orders` in the tenant’s namespace. On this HelmRelease it puts three labels that lead back to the application: `apps.cozystack.io/application.kind` with the kind, `apps.cozystack.io/application.group` with the group and `apps.cozystack.io/application.name` with the object’s name. Labels the team put on the application object itself move to the HelmRelease with the prefix `apps.cozystack.io-`. Tenants have a prefix of their own, `tenant-`, so the `analytics` tenant in `tenant-vellum` is installed by the HelmRelease `tenant-analytics`. You know the rest of the path: the chart creates a Cluster object, and the CloudNativePG operator creates the instance pods.',
    ),
    figure('order', ORDER),
    quiz('check-path', 'cozy.q.c2-appdef-prefix', 'cozy.q.c2-appdef-path'),
    summary(
      'Пакет вида приложения готовит его чарт как ExternalArtifact и ставит ApplicationDefinition через HelmRelease `*-rd` в `cozy-system`, а оператор вида ставится отдельным пакетом: у CloudNativePG это `cozystack.postgres-operator` в `cozy-postgres-operator`. cozystack-api называет HelmRelease заказа префиксом из `release.prefix` и именем объекта, например `postgres-orders` или `tenant-analytics`, и ставит на него метки `apps.cozystack.io/application.kind`, `.group` и `.name`. Дальше чарт создаёт объект для оператора вида, а оператор вида создаёт поды.',
      'An application kind’s package prepares its chart as an ExternalArtifact and installs the ApplicationDefinition through a `*-rd` HelmRelease in `cozy-system`, while the kind’s operator is installed by a separate package: for CloudNativePG it is `cozystack.postgres-operator` in `cozy-postgres-operator`. cozystack-api names an order’s HelmRelease by the prefix from `release.prefix` and the object’s name, such as `postgres-orders` or `tenant-analytics`, and puts the labels `apps.cozystack.io/application.kind`, `.group` and `.name` on it. Then the chart creates the object for the kind’s operator, and that operator creates the pods.',
    ),
  ],
};
