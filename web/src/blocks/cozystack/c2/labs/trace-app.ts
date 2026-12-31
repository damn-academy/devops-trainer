// Lab c2.trace-app «Путь одного приложения» (module 1, lesson
// cozystack-platform-operator.lab-trace-app; C2-DESIGN «Модуль 1»). As the
// platform administrator the learner walks the order of the Orders team's
// Postgres backwards: the ApplicationDefinition postgres and its chartRef
// (ExternalArtifact cozystack-postgres-application-default-postgres, release
// prefix postgres-; transcripts/01-platform-overview.txt), the HelmRelease
// postgres-orders and its labels apps.cozystack.io/application.* (code:
// pkg/registry/apps/application/rest.go:270–272, :719), the Package
// cozystack.postgres-operator and its HelmRelease cozy-postgres-operator/
// postgres-operator (packages/core/platform/templates/bundles/system.yaml;
// package_reconciler.go), and the pod of the primary instance (the PRIMARY
// column of the CNPG Cluster, transcripts/03-postgres.txt). The goals that read
// something count by the commands typed and the answers in the step fields.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlTyped, readsResource } from '../../labs/cmd';
import { field, filled } from './field';
import { ORDERS_NS, POSTGRES_ORDERS, TREE_BASE } from './vellum';

const ID = 'c2.trace-app';
const APPDEF = ['applicationdefinitions', 'applicationdefinition', 'applicationdefinitions.cozystack.io'];
const HR = ['hr', 'helmrelease', 'helmreleases', 'helmreleases.helm.toolkit.fluxcd.io'];
const CHART = 'cozystack-postgres-application-default-postgres';

/** The learner read the ApplicationDefinition postgres and saw its chartRef. */
const sawChart = (c: CozyFacts) => kubectlTyped(c, (k) => readsResource(k, APPDEF) && (k.args.includes('postgres') || k.args.some((a) => a.endsWith('/postgres')) || !k.args[1]), [CHART]).length > 0;
const readDefinition = (c: CozyFacts) => kubectlTyped(c, (k) => readsResource(k, APPDEF)).length > 0;
/** The learner read the HelmRelease of orders with its labels. */
// ПРА-4/1: the label in any output form (--show-labels, describe, -o yaml, -o json or a jsonpath of the labels),
// or a selection by the application's name or kind label whose output names the HelmRelease postgres-orders
// (persona p32 Нино: `-l apps.cozystack.io/application.kind=Postgres` did not count).
const sawLabels = (c: CozyFacts) => kubectlTyped(c, (k) => readsResource(k, HR) && (k.ns === ORDERS_NS || k.flags.has('all-namespaces')), [/apps\.cozystack\.io\/application\.name"?\s*[=:]\s*"?orders\b/]).length > 0
  || kubectlTyped(c, (k) => readsResource(k, HR) && (k.ns === ORDERS_NS || k.flags.has('all-namespaces')) && (k.flags.get('selector') ?? []).some((l) => /(^|,)apps\.cozystack\.io\/application\.(name=orders|kind=Postgres)(,|$)/.test(l)), [/\bpostgres-orders\b/]).length > 0;
/** A read of a HelmRelease named orders, without the prefix: kubectl answers NotFound. */
const unprefixed = (c: CozyFacts) => kubectlTyped(c, (k) => readsResource(k, HR) && k.args.slice(1).some((a) => a === 'orders' || a.endsWith('/orders')), [/NotFound|not found/]).length > 0;
const sawOperatorRelease = (c: CozyFacts) => kubectlTyped(c, (k) => readsResource(k, HR) && (k.ns === 'cozy-postgres-operator' || k.flags.has('all-namespaces')), [/postgres-operator\s+.*True/]).length > 0
  || kubectlTyped(c, (k) => readsResource(k, HR) && k.ns === 'cozy-postgres-operator', [/postgres-operator/]).length > 0;
const primary = (f: CozyStepFacts | null) => f?.c.postgres.find((p) => p.ns === ORDERS_NS && p.name === 'orders')?.primary ?? '';

const PACKAGE = field('c2-trace-package', bi('Какой пакет ставит оператор CloudNativePG?', 'Which package installs the CloudNativePG operator?'), {
  placeholder: 'cozystack.…',
  accept: (v) => v.replace(/^packages?\.cozystack\.io\//, '').replace(/^package\//, '') === 'cozystack.postgres-operator',
  right: bi('Пакет `cozystack.postgres-operator` оператор Cozystack (`cozystack-operator`) превратил в HelmRelease `postgres-operator` в пространстве имён `cozy-postgres-operator`.', 'The Cozystack operator (`cozystack-operator`) turned the package `cozystack.postgres-operator` into the HelmRelease `postgres-operator` in the namespace `cozy-postgres-operator`.'),
  wrong: bi('Ищите среди объектов Package платформы тот, в имени которого есть слова `postgres` и `operator`. Имя пакета начинается с `cozystack.`.', 'Look among the platform’s Package objects for the one whose name has the words `postgres` and `operator`. A package name starts with `cozystack.`.'),
});

const PRIMARY = field('c2-trace-primary', bi('Как называется под основного экземпляра базы `orders`?', 'What is the name of the pod of the primary instance of the `orders` database?'), {
  placeholder: 'postgres-orders-…',
  accept: (v, f) => !!primary(f) && v.replace(/^pod\//, '') === primary(f),
  right: (f) => bi(`Сейчас основной экземпляр — \`${primary(f)}\`, а во втором поде работает реплика. Основной может смениться при переключении, поэтому его каждый раз читают из столбца PRIMARY.`, `The primary instance is \`${primary(f)}\` now; the other pod holds a replica. The primary can change on a switchover, so it is read from the PRIMARY column every time.`),
  wrong: bi('Под основного экземпляра называет столбец PRIMARY объекта Cluster оператора CloudNativePG в пространстве имён `tenant-vellum-orders`.', 'The PRIMARY column of the CloudNativePG Cluster object in the namespace `tenant-vellum-orders` names the primary instance’s pod.'),
});

export const traceApp: CozyLab = {
  id: ID,
  title: bi('Путь одного приложения', 'The path of one application'),
  intro: bi(
    'Вы проходите путь базы Postgres команды «Заказы» от описания вида в ApplicationDefinition до пода основного экземпляра: находите чарт вида, затем HelmRelease базы, по меткам которого видно приложение, потом пакет оператора CloudNativePG с его HelmRelease и в конце под основного экземпляра.',
    'You walk the path of the Orders team’s Postgres database from the kind’s description in the ApplicationDefinition to the pod of the primary instance: you find the kind’s chart, then the database’s HelmRelease, whose labels show the application, then the CloudNativePG operator’s package with its HelmRelease, and finally the primary pod.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  prepare: [...TREE_BASE, POSTGRES_ORDERS, { wait: { args: ['clusters.postgresql.cnpg.io', '-n', ORDERS_NS, 'postgres-orders'], match: 'Cluster in healthy state', timeoutSec: 600 } }],
  sample: {
    command: `kubectl get applicationdefinitions postgres -o jsonpath='{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}'`,
    output: 'Postgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-',
  },
  parts: [
    {
      id: 'definition',
      title: bi('Описание вида', 'The kind’s description'),
      minutes: '0–7',
      body: [
        bi(
          'Вы работаете оператором платформы «Веллума», в этой лабораторной в роли администратора кластера. В тенанте `orders` работает база Postgres `orders`, и вы пройдёте её путь сверху вниз, начиная с того, как платформа описывает сам вид Postgres. Это описание лежит в объекте ApplicationDefinition с именем `postgres`. Его таблица в выводе `kubectl get applicationdefinitions` показывает только имя и возраст, поэтому прочтите объект целиком с ключом `-o yaml` и найдите в разделе `spec.release` две вещи: ссылку `chartRef` на чарт, по которому ставятся заказы, и префикс `prefix`, с которого начинается имя HelmRelease каждого заказа.',
          'You work as Vellum’s platform operator, in this lab in the role of the cluster administrator. The Postgres database `orders` runs in the tenant `orders`, and you will walk its path from the top down, starting with how the platform describes the Postgres kind itself. That description lives in the ApplicationDefinition object named `postgres`. Its table in the output of `kubectl get applicationdefinitions` shows only the name and the age, so read the whole object with `-o yaml` and find two things in the section `spec.release`: the reference `chartRef` to the chart the orders are installed from, and the `prefix` that the HelmRelease of every order gets in its name.',
        ),
      ],
      goals: [
        {
          id: 'chart',
          text: bi('Найден чарт вида Postgres', 'The chart of the Postgres kind is found'),
          hint: bi('Наберите `kubectl get applicationdefinitions postgres -o yaml` и найдите в выводе `chartRef`.', 'Type `kubectl get applicationdefinitions postgres -o yaml` and find `chartRef` in the output.'),
          why: (f) => (readDefinition(f.c) ? bi('Вывод, который вы получили, не показал `chartRef`: таблица называет только имя объекта. Добавьте `-o yaml`.', 'The output you got did not show `chartRef`: the table names only the object. Add `-o yaml`.') : undefined),
          check: (f) => sawChart(f.c),
        },
      ],
    },
    {
      id: 'release',
      title: bi('HelmRelease заказа', 'The order’s HelmRelease'),
      minutes: '7–15',
      body: [
        bi(
          'По этому описанию `cozystack-api` создал для заказа `orders` объект HelmRelease Flux в пространстве имён тенанта `tenant-vellum-orders`. Найдите его и выведите вместе с метками, например ключом `--show-labels`. Метки `apps.cozystack.io/application.kind` и `apps.cozystack.io/application.name` связывают HelmRelease с приложением, и по ним вы найдёте приложение, даже если имя HelmRelease вам ничего не говорит.',
          'From this description `cozystack-api` created a Flux HelmRelease object for the order `orders` in the tenant’s namespace `tenant-vellum-orders`. Find it and print it with its labels, for example with `--show-labels`. The labels `apps.cozystack.io/application.kind` and `apps.cozystack.io/application.name` link the HelmRelease to the application, and they lead you to the application even when the HelmRelease’s name tells you nothing.',
        ),
      ],
      goals: [
        {
          id: 'labels',
          text: bi('HelmRelease базы `orders` найден, и по меткам видно его приложение', 'The HelmRelease of `orders` is found, and its labels show the application'),
          hint: bi('Выведите HelmRelease в пространстве имён `tenant-vellum-orders` командой `kubectl get hr -n tenant-vellum-orders --show-labels`.', 'Print the HelmReleases in the namespace `tenant-vellum-orders` with `kubectl get hr -n tenant-vellum-orders --show-labels`.'),
          why: (f) => (unprefixed(f.c) && !kubectlTyped(f.c, (k) => readsResource(k, HR), [/\bpostgres-orders\b/]).length
            ? bi('HelmRelease с именем `orders` нет: его имя начинается с префикса вида из `spec.release.prefix` описания, который вы нашли в первой части.', 'There is no HelmRelease named `orders`: its name starts with the kind’s prefix from `spec.release.prefix` of the description you found in the first part.')
            : undefined),
          check: (f) => sawLabels(f.c),
        },
      ],
    },
    {
      id: 'operator',
      title: bi('Пакет оператора CloudNativePG', 'The CloudNativePG operator’s package'),
      minutes: '15–23',
      body: [
        bi(
          'Объект Cluster создаёт чарт базы, а поды экземпляров по этому объекту создаёт оператор CloudNativePG, и этот оператор платформа поставила из своего пакета. Выведите пакеты платформы командой `kubectl get packages`, найдите пакет оператора CloudNativePG и впишите его имя в поле ниже. Затем найдите HelmRelease, который из этого пакета создал оператор Cozystack (`cozystack-operator`): он лежит в пространстве имён `cozy-postgres-operator`.',
          'The database’s chart creates the Cluster object, the CloudNativePG operator creates the instance pods from that object, and the platform installed this operator from one of its packages. List the platform’s packages with `kubectl get packages`, find the package of the CloudNativePG operator and type its name into the field below. Then find the HelmRelease the Cozystack operator (`cozystack-operator`) created from this package: it lives in the namespace `cozy-postgres-operator`.',
        ),
        PACKAGE,
      ],
      goals: [
        {
          id: 'package',
          text: bi('Назван пакет оператора CloudNativePG, и найден его HelmRelease', 'The package of the CloudNativePG operator is named, and its HelmRelease is found'),
          hint: bi('Впишите имя пакета из `kubectl get packages` в поле и выведите HelmRelease командой `kubectl get hr -n cozy-postgres-operator`.', 'Type the package name from `kubectl get packages` into the field and print the HelmRelease with `kubectl get hr -n cozy-postgres-operator`.'),
          why: (f) => (filled('c2-trace-package') && !sawOperatorRelease(f.c) ? bi('Пакет назван верно. Осталось вывести его HelmRelease в пространстве имён `cozy-postgres-operator`.', 'The package is named right. Now print its HelmRelease in the namespace `cozy-postgres-operator`.') : undefined),
          check: (f) => filled('c2-trace-package') && sawOperatorRelease(f.c),
        },
      ],
    },
    {
      id: 'primary',
      title: bi('Под основного экземпляра', 'The primary pod'),
      minutes: '23–30',
      body: [
        bi(
          'Последним звеном пути служат поды. Оператор CloudNativePG поддерживает у базы `orders` два экземпляра, и запись принимает только основной. Найдите его под и впишите имя в поле.',
          'The last link of the path is the pods. The CloudNativePG operator keeps two instances of the `orders` database, and only the primary accepts writes. Find its pod and type the name into the field.',
        ),
        PRIMARY,
      ],
      goals: [
        {
          id: 'primary',
          text: bi('Назван под основного экземпляра', 'The primary pod is named'),
          hint: bi('Выведите кластеры CloudNativePG в пространстве имён `tenant-vellum-orders` и впишите имя из столбца PRIMARY.', 'List the CloudNativePG clusters in the namespace `tenant-vellum-orders` and type the name from the PRIMARY column.'),
          check: () => filled('c2-trace-primary'),
        },
      ],
    },
  ],
};
