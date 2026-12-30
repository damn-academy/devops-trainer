// Module 7, the lab lesson «Шторм оповещений» (simulator lab c2.alert-storm,
// c2/sim/alert-storm.ts). The background is golden
// stand-c2-2026-12-24/11-platform-alerts.txt line for line; the twenty-two new
// alerts follow the rule texts of packages/system/monitoring-agents/alerts/
// of v1.8.0 and three causes: the OVN member on the node srv3 cut off from the
// others (OVN, the node's interface, etcd), the keycloak chain of stand-c2-2026-12-24/06 and a child
// namespace holding its parent's deletion as in stand-c2-2026-12-24/12.
// C2-DESIGN «Модуль 7», lab «Шторм оповещений».

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, src, text } from '../shared';
import { simLab } from '../sim/section';
import { HEALTH } from '../sources-health';

export const labAlertStorm: Lesson = {
  id: `${BLOCK}.lab-alert-storm`,
  block: BLOCK,
  title: bi('Лабораторная работа «Шторм оповещений»', 'Lab: an alert storm'),
  summary: bi(
    'Вы дежурите ночью и разбираете двадцать два новых оповещения поверх фона долго работающей платформы: откладываете фон, находите три причины и места, где они лежат, назначаете каждому оповещению действие и пишете запись в журнал дежурства.',
    'You are on call at night and work twenty-two new alerts on top of the background of a long-running platform: you set the background aside, find three causes and the places where they lie, give every alert an action and write a shift log entry.',
  ),
  introduces: [],
  uses: ['cozy.alert-background', 'cozy.root-alert', 'cozy.vmrule', 'cozy.alerta', 'cozy.dependencies-not-ready', 'cozy.offboarding', 'k8s.node'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.alerts, HEALTH.fluxAlerts, HEALTH.ovnAlerts, HEALTH.etcdAlerts, HEALTH.generalAlerts, HEALTH.nsAlerts]),
  sections: [
    text(
      'why',
      'Шторм оповещений страшен не числом строк, а тем, что дежурный начинает разбирать их по одной, сверху вниз, и к утру чинит следствия, пока причина продолжает их порождать. Эта лабораторная учит сначала понять, сколько причин стоит за штормом и где каждая из них лежит, и только потом действовать.',
      'An alert storm is dangerous not for its number of lines but because the on-call operator starts working them one by one, from the top, and by morning is fixing consequences while the cause keeps producing them. This lab teaches you first to work out how many causes lie behind the storm and where each of them lies, and only then to act.',
      'hook',
    ),
    text(
      'what',
      'В модели Alerta платформы «Веллума» горит фон долго работающей платформы и двадцать два новых оповещения за девять минут. Отложите фон, разложите новые оповещения по трём причинам и назовите, где лежит каждая: на узле, в HelmRelease или в пространстве имён. Затем назначьте каждому оповещению действие и напишите запись, которую утром прочитают смена и администратор платформы.',
      'In the model of the Alerta on Vellum’s platform, the background of a long-running platform is firing, together with twenty-two new alerts that arrived within nine minutes. Set the background aside, sort the new alerts into three causes and name where each lies: on a node, in a HelmRelease or in a namespace. Then give every alert an action and write the entry the morning shift and the platform administrator will read.',
    ),
    simLab('c2.alert-storm'),
    ...after(
      text(
        'saw',
        'Тринадцать оповещений из двадцати двух пришли с одного узла: `OVNMemberNotConnected` с адресом `10.0.0.13` сработало первым, потому что у него самое короткое `for`, а оповещения о кластере баз OVN, о сетевом интерфейсе и об etcd в трёх тенантах — следствия того, что у участника кластера баз OVN на узле `srv3` пропала связь с остальными участниками. Эту причину вы передали администратору платформы. HelmRelease `keycloak` не готов по собственной ошибке, и пакеты в `cozy-system` ждут его, как в первом модуле: корень чинит оператор платформы, а остальное проходит само. Родительское пространство имён клиента `pilot` ждёт удаления дочернего пространства имён, а в дочернем пространстве имён остался объект с финализатором. Работа оператора платформы — найти контроллер, который должен снять этот финализатор, и выяснить, почему он этого не делает. Снимать финализатор вручную можно, только убедившись, что внешний ресурс уже удалён: иначе том, бакет или адрес балансировщика останутся без владельца и продолжат занимать пул.',
        'Thirteen of the twenty-two alerts came from one node: `OVNMemberNotConnected` with the address `10.0.0.13` fired first because it has the shortest `for`, while the alerts about the OVN database cluster, the network interface and etcd in three tenants are consequences of the OVN database cluster member on the node `srv3` losing its connection to the other members. You handed this cause to the platform administrator. The HelmRelease `keycloak` is not ready because of its own error, and the packages in `cozy-system` wait for it, as in the first module: the platform operator fixes the root, and the rest recovers on its own. The customer `pilot`’s parent namespace waits for its child namespace to be deleted, and an object with a finalizer is left in that namespace. The platform operator’s work is to find the controller that should remove this finalizer and to find out why it does not. Remove a finalizer by hand only once you are sure the external resource is already gone: otherwise a volume, a bucket or a load balancer address is left without an owner and keeps taking up space in the pool.',
        'review',
      ),
      text(
        'saw-next',
        'Запись в журнале дежурства важнее раскладки в Alerta: утром её читают люди, которые шторма не видели. Хорошая запись называет каждую причину, место, время начала, что сделано и что передано и кому, и по ней следующая смена продолжает работу, не перечитывая триста строк.',
        'The shift log entry matters more than the sorting in Alerta: in the morning it is read by people who did not see the storm. A good entry names every cause, its place, its start time, what was done and what was handed over and to whom, and from it the next shift carries on without rereading three hundred lines.',
        'review',
      ),
    ),
  ],
};
