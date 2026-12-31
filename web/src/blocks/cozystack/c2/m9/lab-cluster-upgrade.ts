// Module 9, the lab lesson «Обновить кластер клиента» (lab c2.cluster-upgrade,
// built by the lab task on the C2 engine). Start: Nordline's cluster front on
// v1.34 and the pool front-workers on v1.34 with one node; the customer asks
// for v1.35. Goals: the control plane on v1.35.6 and ready; the pool upgraded
// after it, the new node in before the old one left (by the machine history),
// every node on v1.35.6; an attempt to raise the pool first, if made, refused
// by the chart. Wrong paths: the pool first (the hint shows the refusal and
// the order); v1.35.6 in version (accepted by the API, refused by the chart
// schema, the hint explains the minor). C2-DESIGN «Модуль 9»; golden
// stand-c2-2026-12-24/04.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, src, text } from '../shared';
import { OPS } from '../sources-ops';

export const labClusterUpgrade: Lesson = {
  id: `${BLOCK}.lab-cluster-upgrade`,
  block: BLOCK,
  title: bi('Лабораторная работа «Обновить кластер клиента»', 'Lab: upgrade a customer’s cluster'),
  summary: bi(
    'Вы переводите кластер Nordline и его группу узлов с `v1.34` на `v1.35` в правильном порядке и по истории машин проверяете, что новый узел вошёл в кластер раньше, чем ушёл старый.',
    'You move Nordline’s cluster and its node group from `v1.34` to `v1.35` in the right order and check by the machine history that the new node joined the cluster before the old one left.',
  ),
  introduces: [],
  uses: ['cozy.minor-version', 'cozy.pool-version-check', 'cozy.surge-rollout', 'cozy.kubernetes-nodes', 'cozy.kamaji'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([OPS.k8sValues, OPS.nodesHelpers, OPS.nodesGroup, OPS.versionSkew]),
  sections: [
    text(
      'why',
      'Обновление кластера клиента выглядит как правка одного поля, но клиент замечает его по тому, что поды переехали, а узлы сменились. Поэтому платформенная команда обновляет в порядке, который не оставляет кластер без рабочих узлов, и после работ проверяет версии всех частей, а не только приложения.',
      'Upgrading a customer’s cluster looks like an edit of one field, but the customer notices it by pods moving and nodes changing. So the platform team upgrades in an order that never leaves the cluster without workers, and after the work it checks the versions of all the parts, not only of the application.',
      'hook',
    ),
    text(
      'what',
      'У Nordline кластер `front` и группа узлов `front-workers` с одним узлом работают на `v1.34`, и клиент просит перейти на `v1.35`. Обновите control plane и дождитесь, пока приложение кластера снова станет готово, а KamajiControlPlane покажет `v1.35.6`. Затем обновите группу и проверьте по объектам Machine, что новый узел стал готов раньше, чем старый ушёл, и что все узлы кластера работают на `v1.35.6`.',
      'Nordline’s cluster `front` and its node group `front-workers` with one node run `v1.34`, and the customer asks to move to `v1.35`. Upgrade the control plane and wait until the cluster application is ready again and the KamajiControlPlane shows `v1.35.6`. Then upgrade the node group and check by the Machine objects that the new node became ready before the old one left, and that every node of the cluster runs `v1.35.6`.',
    ),
    lab('c2.cluster-upgrade'),
    ...after(
      text(
        'saw',
        'Если вы начали с группы, HelmRelease `kubernetes-nodes-front-workers` стал `Ready=False` с сообщением «pool version "v1.35" is ahead of parent cluster», а MachineDeployment остался на `v1.34.9`. Если вы записали в `version` полную версию `v1.35.6`, API-сервер принял заказ, но HelmRelease кластера не прошёл проверку по схеме чарта и показал перечень разрешённых значений, и control plane не изменился, пока вы не вернули минорную версию.',
        'If you started with the node group, the HelmRelease `kubernetes-nodes-front-workers` went `Ready=False` with the message “pool version "v1.35" is ahead of parent cluster”, and the MachineDeployment stayed on `v1.34.9`. If you wrote the full version `v1.35.6` into `version`, the API server accepted the order, but the cluster’s HelmRelease failed on the chart schema with the list of allowed values, and the control plane did not change until you returned the minor version.',
        'review',
      ),
      text(
        'saw-next',
        'При правильном порядке control plane обновился за полминуты, а группа заменила узел с запасом: новая машина появилась сразу, старый узел закрылся для подов только после того, как новый стал Ready, и кластер ни в какой момент не остался без готового рабочего узла. В кластере клиента с PodDisruptionBudget, который не разрешает вытеснить ни одного пода, старый узел задержался бы: Cluster API освобождает его перед удалением и ждёт без ограничения времени, поэтому до обновления бюджеты клиента проверяют командой `kubectl get pdb -A`.',
        'In the right order the control plane upgraded in half a minute, and the node group replaced its node with a surge: the new machine appeared at once, the old node was cordoned only after the new one became Ready, and the cluster was never left without a ready worker. In a customer cluster with a PodDisruptionBudget that allows no disruption the old node would have lingered: Cluster API drains it before the deletion and waits without a time limit, so the customer’s budgets are checked with `kubectl get pdb -A` before an upgrade.',
        'review',
      ),
    ),
  ],
};
