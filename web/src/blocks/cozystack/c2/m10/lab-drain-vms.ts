// Module 10, the lab lesson «Освободить узел с машинами клиентов» (lab
// c2.drain-vms, built by the lab task on the C2 engine). Start: on the node
// srv2 machines of Nordline and of the Orders team, Nordline's quota has no
// room for a second virt-launcher pod. Goals: one machine moved by hand with
// the source and target nodes shown; srv2 drained, the machine that did not
// move found (migrationRejectedByResourceQuota), Nordline's quota raised for a
// while within the pool of vellum, the node empty; the node uncordoned after
// the work. Wrong paths: deleting the virt-launcher pod (the machine
// restarts, the check shows the stop); drain --disable-eviction (the hint
// explains it bypasses the eviction and stops machines). C2-DESIGN «Модуль
// 10»; goldens stand-c2-2026-12-24/05 and
// stand-luks-2026-12-24/05-drain-quota-migration.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, src, text } from '../shared';
import { OPS } from '../sources-ops';

export const labDrainVms: Lesson = {
  id: `${BLOCK}.lab-drain-vms`,
  block: BLOCK,
  title: bi('Лабораторная работа «Освободить узел с машинами клиентов»', 'Lab: free a node of customers’ machines'),
  summary: bi(
    'Вы переносите машину клиента вручную, находите машины, которые не могут переехать, освобождаете узел `srv2`, находите машину, которой не хватило квоты на под назначения, договариваетесь с клиентом о квоте и после работ открываете узел.',
    'You move a customer’s machine by hand, find the machines that cannot move, free the node `srv2`, find the machine whose tenant lacked quota for the target pod, agree on the quota with the customer and uncordon the node after the work.',
  ),
  introduces: [],
  uses: ['cozy.vmim', 'cozy.eviction-strategy', 'cozy.eviction-interceptor', 'cozy.live-migration', 'cozy.quota-pool', 'k8s.drain'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([OPS.kubevirtCr, OPS.evictionAdmitter, OPS.kubevirtMigration, OPS.drain]),
  sections: [
    text(
      'why',
      'Работы на узле назначает администратор платформы, но клиенты узнают о них по своим машинам. Если оператор платформы уводит нагрузку переносом, клиенты не замечают работ, а если обходит вытеснение, их машины перезапускаются без предупреждения. Эта лабораторная учит освобождать узел первым способом и находить, что ему мешает.',
      'Work on a node is scheduled by the platform administrator, but customers learn about it through their machines. If the platform operator moves the load away by migration, customers do not notice the work, and if the platform operator goes around the eviction, their machines restart without warning. This lab teaches freeing a node the first way and finding what stands in its way.',
      'hook',
    ),
    text(
      'what',
      'На узле `srv2` работают машины Nordline и команды «Заказы». Сначала перенесите одну машину вручную и покажите, с какого узла на какой она переехала. Затем, ещё до освобождения узла, найдите машины `srv2`, которые не могут переехать, чтобы их владельцев можно было предупредить. После этого освободите `srv2`, найдите машину, которая не переехала, и выясните причину. Договоритесь с клиентом: в лабораторной это значит временно увеличить квоту Nordline в пределах пула `vellum`. Когда узел опустеет, откройте его снова.',
      'Machines of Nordline and of the Orders team run on the node `srv2`. First move one machine by hand and show from which node to which it moved. Then, before freeing the node, find the machines on `srv2` that cannot move, so that their owners can be warned. After that free `srv2`, find the machine that did not move and find out why. Reach an agreement with the customer: in the lab that means raising Nordline’s quota for a while within the pool of `vellum`. When the node is empty, open it again.',
    ),
    lab('c2.drain-vms'),
    ...after(
      text(
        'saw',
        'Машина Nordline не переехала, потому что её миграция осталась в фазе Pending с условием `migrationRejectedByResourceQuota`: поду назначения не хватило квоты, а `kubectl drain` показывал только отказы проверки вытеснения. После того как квоту увеличили, миграция, которая продолжала ждать, сама дошла до Succeeded. Если вы удалили под virt-launcher, проверка показала остановку машины вместо переноса, а ключ `--disable-eviction` остановил бы все машины узла.',
        'Nordline’s machine did not move because its migration stayed in the Pending phase with the condition `migrationRejectedByResourceQuota`: the target pod lacked quota, while `kubectl drain` showed only the webhook’s refusals. Once the quota was raised, the migration, which had kept waiting, reached Succeeded by itself. If you deleted the virt-launcher pod, the check showed the machine stopping instead of moving, and the `--disable-eviction` flag would have stopped every machine on the node.',
        'review',
      ),
      text(
        'saw-next',
        'Временно увеличенную квоту клиента после работ возвращают к прежнему значению, иначе пул родителя останется меньше, чем рассчитывали. Узел, который забыли открыть, не принимает новых подов, и это всплывает позже нехваткой места на остальных узлах.',
        'The customer’s temporarily raised quota is returned to its former value after the work, otherwise the parent’s pool stays smaller than planned. A node someone forgot to open takes no new pods, and that surfaces later as a lack of room on the other nodes.',
        'review',
      ),
    ),
  ],
};
