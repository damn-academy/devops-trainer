// Module 1, the lab lesson «Путь одного приложения» (lab c2.trace-app, built
// by the lab agent on the C2 engine): as platform administrator the learner
// finds the ApplicationDefinition of Postgres and its chartRef, the HelmRelease
// postgres-orders in tenant-vellum-orders and, by its labels, the application,
// the package that installs the CloudNativePG operator and its HelmRelease in
// cozy-postgres-operator, and the pod of the primary instance. The goals that
// read something count by the typed commands and the answer in the step field
// (C2-DESIGN «Модуль 1»). Outputs after the lab: transcripts/01 and 03.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, S, src, text } from '../shared';

/** transcripts/01-platform-overview.txt and transcripts/03-postgres.txt, cut; the namespace renamed from tenant-academy to the course's tenant. */
const SAW = `$ kubectl get applicationdefinitions postgres -o jsonpath='{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}'
Postgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}
postgres-

$ kubectl get clusters.postgresql.cnpg.io -n tenant-vellum-orders
NAME              AGE     INSTANCES   READY   STATUS                     PRIMARY
postgres-orders   2m29s   2           2       Cluster in healthy state   postgres-orders-1`;

export const labTraceApp: Lesson = {
  id: `${BLOCK}.lab-trace-app`,
  block: BLOCK,
  title: bi('Лабораторная работа «Путь одного приложения»', 'Lab: the path of one application'),
  summary: bi(
    'В роли администратора кластера вы проходите путь базы Postgres команды «Заказы»: находите ApplicationDefinition вида и его чарт, затем HelmRelease базы, по меткам которого видно приложение, потом пакет оператора CloudNativePG с его HelmRelease и в конце под основного экземпляра.',
    'As the cluster administrator you walk the path of the Orders team’s Postgres database: you find the kind’s ApplicationDefinition and its chart, then the database’s HelmRelease, whose labels show the application, then the CloudNativePG operator’s package with its HelmRelease, and finally the pod of the primary instance.',
  ),
  introduces: [],
  uses: ['cozy.application-definition', 'cozy.release-prefix', 'cozy.package', 'cozy.package-helmrelease', 'cozy.cloudnative-pg', 'cozy.application', 'k8s.helm-release', 'k8s.label', 'k8s.pod'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.appDefs, S.appRest, S.packageReconciler, S.cnpg]),
  sections: [
    text(
      'why',
      'Когда команда пишет, что её база не работает, оператор платформы проходит путь заказа звено за звеном и смотрит, где он оборвался. Один раз пройти этот путь на исправной базе стоит до первого настоящего обращения: тогда вы будете знать, как выглядит каждое звено в порядке, и сразу заметите то, которое выглядит иначе.',
      'When a team writes that its database does not work, the platform operator walks the order’s path link by link and looks for where it broke. Walking the path once on a healthy database is worth doing before the first real ticket: then you know what each link looks like when it is fine and notice at once the one that looks different.',
      'hook',
    ),
    text(
      'what',
      'Платформа «Веллума» уже установлена. В тенанте `vellum` есть дочерний тенант `orders`, а в нём работает база Postgres `orders`. Вы работаете в роли администратора кластера. Найдите ApplicationDefinition вида Postgres и чарт, по которому ставятся его заказы, затем HelmRelease базы `orders` и по его меткам убедитесь, что он принадлежит этому приложению. После этого назовите пакет, который ставит оператор CloudNativePG, и его HelmRelease, а в конце найдите под основного экземпляра базы. Два последних шага спрашивают ответ в поле шага слева, а первые два засчитываются по командам, которые вы наберёте.',
      'Vellum’s platform is already installed. The `vellum` tenant has a child tenant `orders`, and the Postgres database `orders` runs in it. You work as the cluster administrator. Find the ApplicationDefinition of the Postgres kind and the chart its orders are installed from, then the HelmRelease of the `orders` database, and check by its labels that it belongs to this application. Then name the package that installs the CloudNativePG operator and its HelmRelease, and finally find the pod of the database’s primary instance. The last two steps ask for an answer in the step’s field on the left, and the first two count by the commands you type.',
    ),
    lab('c2.trace-app'),
    ...after(
      text(
        'saw',
        'Вы прошли путь заказа сверху вниз, от описания вида к поду, в том же порядке, в каком его проходит платформа. Если HelmRelease с именем `orders` не нашёлся, это ожидаемо: его имя начинается с префикса вида, `postgres-`. На платформе Cozystack 1.8.0 начало и конец этого пути выглядят так:',
        'You walked the order’s path from the top down, from the kind’s description to the pod, in the same order the platform follows. If a HelmRelease named `orders` did not turn up, that is expected: its name starts with the kind’s prefix, `postgres-`. On Cozystack 1.8.0 the start and the end of this path look like this:',
        'review',
      ),
      figure('saw-path', SAW),
      text(
        'saw-next',
        'Основной экземпляр называет столбец PRIMARY объекта Cluster. Оператор CloudNativePG и пакет, который его ставит, на этой платформе одни на все базы всех тенантов. Поэтому, если HelmRelease `postgres-operator` в `cozy-postgres-operator` не готов, перестают создаваться и меняться базы всех клиентов сразу, и такое обращение уже не про одну команду.',
        'The PRIMARY column of the Cluster object names the primary instance. The CloudNativePG operator and the package that installs it serve every database of every tenant on this platform. So if the `postgres-operator` HelmRelease in `cozy-postgres-operator` is not ready, the databases of all customers stop being created and changed at once, and such a ticket is no longer about one team.',
        'review',
      ),
    ),
  ],
};
