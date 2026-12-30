// Concepts of module 8 «Ёмкость» of course C2: what the nodes are taken by
// (requests against allocatable, CPU overcommit by the allocation ratio,
// memory without it), the room to free one node and the room in a tenant
// quota for a migration pod. Checked on Cozystack 1.8.0
// (packages/library/cozy-lib/templates/_resources.tpl:1–9; packages/core/
// platform/values.yaml:942–945; goldens live-2026-12-17/claim2 and
// stand-luks-2026-12-24/05, 11; packages/system/monitoring-agents/alerts/
// kubernetes-resources.yaml for KubeMemoryOvercommit).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M8_CONCEPTS: Concept[] = [
  c('cozy.node-allocation', 'node-load', ['занятость узла по запросам', 'node allocation by requests'], [
    'Занятость узла по запросам — сумма запросов процессора и памяти всех подов узла по сравнению с тем, что узел может отдать подам (allocatable). Скедулер ставит под только на узел, где его запросы ещё помещаются, а лимиты при этом не учитывает, поэтому сумма лимитов на узле может превышать его ёмкость во много раз. Платформа делает запрос процессора в 10\u00a0раз меньше лимита, а запрос памяти равным лимиту, поэтому процессор узлов перепродаётся, а память нет.',
    'Node allocation by requests is the sum of the CPU and memory requests of all pods on a node compared with what the node can give to pods (allocatable). The scheduler puts a pod only on a node where its requests still fit and ignores limits, so the sum of limits on a node can exceed its capacity many times over. The platform makes the CPU request ten times smaller than the limit and the memory request equal to the limit, so the nodes’ CPU is overcommitted while their memory is not.',
  ], { ru: ['занятости узла по запросам', 'занятость узла', 'занятости узла'], en: ['node allocation'] }),
  c('cozy.n-minus-one', 'node-load', ['запас на один узел', 'room for one node'], [
    'Запас на один узел означает, что поды всех узлов помещаются по запросам на остальные узлы, когда один из них освобождают для обслуживания или он выходит из строя. Для одинаковых узлов это сумма запросов, которая не превышает ёмкость всех узлов без одного; это необходимое, но не достаточное условие, потому что самый большой под должен целиком поместиться на один из оставшихся узлов, а поды с томами в классе `local` не переезжают вовсе. Правила `KubeMemoryOvercommit` и `KubeCPUOvercommit` платформы срабатывают как раз тогда, когда этот запас исчерпан.',
    'Room for one node means that the pods of all nodes fit by requests onto the remaining nodes when one of them is freed for maintenance or fails. For nodes of the same size this is a sum of requests that does not exceed the capacity of all nodes but one; this is necessary but not sufficient, because the largest pod has to fit whole on one of the remaining nodes, and pods with volumes in the `local` class do not move at all. The platform’s `KubeMemoryOvercommit` and `KubeCPUOvercommit` rules fire exactly when this room is used up.',
  ], { ru: ['запаса на один узел', 'запас на узел', 'запаса на узел'], en: ['room for a node', 'N-1'] }),
  c('cozy.migration-headroom', 'node-load', ['место под миграцию', 'migration headroom'], [
    'Местом под миграцию называют свободную часть квоты тенанта, в которую помещается ещё один под самой большой машины клиента. Во время живой миграции работают два пода virt-launcher, и второй просит столько же, сколько первый, поэтому квота, заполненная машинами доверху, не даёт перенести ни одну из них при обслуживании узла.',
    'Migration headroom is the free part of a tenant quota that holds one more pod of the customer’s largest machine. During a live migration two virt-launcher pods run, and the second asks as much as the first, so a quota filled to the brim with machines lets none of them move during node maintenance.',
  ], { ru: ['места под миграцию', 'место под миграцию'], en: ['room for a migration'] }),
];
