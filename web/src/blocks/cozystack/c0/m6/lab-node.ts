// Module 6, lab lesson «Лабораторная: обслуживание и отказ узла» (lab
// c0.node-maintenance). Two halves: planned maintenance (drain the node the
// VM `demo` runs on, the VM live-migrates, uncordon) and an unplanned
// failure (power off the node of the Postgres `orders` primary, a replica is
// promoted, power it on). Introduces failover before the lab.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, lab, mcq, options, quiz, src, text } from '../m5/shared';

export const LAB_NODE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m6-failover-rw',
    bi(
      'Приложение клиента пишет в базу `orders` по адресу `postgres-orders-rw`. Узел с основным экземпляром выключился, и CloudNativePG назначил основным реплику на другом узле. Что нужно поменять в настройках приложения?',
      'The client’s application writes to the database `orders` at the address `postgres-orders-rw`. The node with the primary powered off, and CloudNativePG promoted the replica on another node. What must change in the application’s settings?',
    ),
    options(
      [bi('Ничего, потому что сервис `postgres-orders-rw` теперь ведёт к новому основному.', 'Nothing: `postgres-orders-rw` now leads to the new primary.'), bi('Переключая основной экземпляр, CloudNativePG направляет на него сервис `-rw`, а приложение подключается по имени сервиса.', 'When it switches the primary, CloudNativePG points the `-rw` service at it, and the application connects by the service name.')],
      [bi('Адрес на `postgres-orders-ro`, потому что основного экземпляра больше нет.', 'The address, to `postgres-orders-ro`, because there is no primary any more.'), bi('Основной экземпляр есть, им стала бывшая реплика. Сервис `-ro` ведёт к репликам, и записи через него не пройдут.', 'There is a primary: the former replica became it. The `-ro` service leads to replicas, and writes do not pass through it.')],
      [bi('Адрес пода `postgres-orders-2`, пока прежний узел не вернётся.', 'The address of the pod `postgres-orders-2`, until the old node comes back.'), bi('Адреса подов меняются, а сервис `-rw` всегда ведёт к текущему основному экземпляру. Подключаться к поду напрямую не нужно.', 'Pod addresses change, while the `-rw` service always leads to the current primary. There is no need to connect to a pod directly.')],
    ),
    ['cozy.failover', 'cozy.cloudnative-pg'],
  ),
];

export const labNodeMaintenance: Lesson = {
  id: 'cozystack-fundamentals.lab-node-maintenance',
  block: BLOCK,
  title: bi('Лабораторная: обслуживание и отказ узла', 'Lab: node maintenance and node failure'),
  summary: bi(
    'Вы выводите на обслуживание узел, на котором работает виртуальная машина, и видите, как она переезжает живой миграцией, а потом выключаете узел с основным экземпляром Postgres и видите, как CloudNativePG назначает основной реплику.',
    'You drain the node a virtual machine runs on and watch it leave by live migration, then power off the node with the Postgres primary and watch CloudNativePG promote a replica.',
  ),
  introduces: ['cozy.failover'],
  uses: ['cozy.live-migration', 'cozy.vminstance', 'cozy.virt-launcher', 'cozy.cloudnative-pg', 'cozy.app-conditions', 'cozy.storage-class-local-replicated', 'cozy.drbd', 'k8s.drain', 'k8s.node', 'k8s.service'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.kubevirtMigration, S.srcKubevirt, S.cnpgFailover, S.postgres, S.drain]),
  sections: [
    text(
      'why',
      'Через неделю на сервере, где работает машина клиента, нужно заменить модуль памяти, и клиент просит, чтобы его программа расчёта счетов в это время не останавливалась. Заодно вы хотите проверить, что база клиента переживёт внезапную потерю сервера, прежде чем это случится однажды ночью без предупреждения. Это два разных случая. При обслуживании вы предупреждаете платформу заранее, и она успевает переселить нагрузку без простоя. При отказе платформа узнаёт о беде последней и восстанавливает работу после короткого перерыва. В этой лабораторной вы проведёте оба случая своими руками.',
      'In a week a memory module has to be replaced on the server the client’s machine runs on, and the client asks that its billing program keep running meanwhile. At the same time you want to check that the client’s database survives a sudden loss of a server before that happens one night without warning. These are two different cases. During maintenance you warn the platform in advance, and it has time to move the load away without downtime. In a failure the platform is the last to learn about the trouble and restores the service after a short break. In this lab you will go through both cases yourself.',
      'hook',
    ),
    text(
      'failover',
      'С первым случаем справляется живая миграция из модуля 5: при выводе узла KubeVirt переносит работающую машину на другой узел. Второй случай берёт на себя оператор базы данных CloudNativePG. У базы `orders` два экземпляра: основной принимает запись, а реплика на другом узле получает от него журнал изменений. Когда узел с основным экземпляром выключается, CloudNativePG замечает, что основной экземпляр не отвечает, назначает основным реплику с самыми свежими данными и направляет на неё сервис `postgres-orders-rw`, через который приложения пишут в базу. Это [[cozy.failover|переключение на реплику]]. Приложения клиента подключаются по имени сервиса, поэтому после переключения они пишут уже в новый основной экземпляр, и менять адрес в их настройках не нужно. Пока переключение идёт, запись в базу недоступна, и приложение `orders` на это время перестаёт быть Ready. Когда выключенный узел возвращается, CloudNativePG подключает прежний основной экземпляр обратно, уже как реплику.',
      'The first case is handled by live migration from module 5: when a node is drained, KubeVirt moves the running machine to another node. The second case is taken over by the database operator CloudNativePG. The database `orders` has two instances: the primary takes writes, and the replica on another node gets the change log from it. When the node with the primary powers off, CloudNativePG notices that the primary does not answer, promotes the replica with the freshest data and points the service `postgres-orders-rw`, through which applications write to the database, at it. This is [[cozy.failover|failover]]. The client’s applications connect by the service name, so after the failover they write to the new primary, and their settings need no new address. While the failover is in progress, writes to the database are unavailable, and the application `orders` stops being Ready for that time. When the powered-off node comes back, CloudNativePG brings the former primary back in, now as a replica.',
    ),
    quiz('q-failover', 'cozy.q.m6-failover-rw'),
    text(
      'plan',
      'Лабораторная сама готовит базу `orders` и машину `demo` в тенанте `academy`, если их ещё нет. Сначала вы находите узел, на котором работает машина, и выводите его на обслуживание командой `kubectl drain` с флагами `--ignore-daemonsets` и `--delete-emptydir-data`. На панели узлов видно, как узел закрывается для подов и как с него уходят поды приложений, а машина тем временем переезжает на другой узел и продолжает работать: у её экземпляра тот же идентификатор, другой узел и выросший счётчик миграций. Затем вы возвращаете узел в работу командой `kubectl uncordon`. Во второй части вы находите узел, на котором работает основной экземпляр Postgres, и выключаете его кнопкой на панели узлов или командой `node fail`. Через некоторое время основным становится реплика на другом узле, и приложение снова Ready. В конце вы включаете узел обратно, и все три узла снова Ready.',
      'The lab prepares the database `orders` and the machine `demo` in tenant `academy` itself if they are not there yet. First you find the node the machine runs on and drain it with `kubectl drain` and the flags `--ignore-daemonsets` and `--delete-emptydir-data`. The nodes panel shows the node closing to pods and the application pods leaving it, while the machine moves to another node and keeps running: its instance has the same identifier, another node and a higher migration count. Then you bring the node back with `kubectl uncordon`. In the second part you find the node the Postgres primary runs on and power it off with the button on the nodes panel or with the command `node fail`. After a while the replica on another node becomes the primary, and the application is Ready again. At the end you power the node back on, and all three nodes are Ready again.',
    ),
    lab('c0.node-maintenance'),
    text(
      'seen',
      'В первой части машина `demo` пережила обслуживание узла, не остановившись. Команда `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` показывала до и после вывода узла один и тот же экземпляр `vm-instance-demo`: его возраст не сбросился, а в столбце `NODENAME` сменился узел. Так работает стратегия выселения `LiveMigrateIfPossible`, и сработала она потому, что диск машины лежит в классе `replicated` и доступен с любого узла.\n\nВо второй части предупреждения не было. Пока CloudNativePG не назначил новый основной экземпляр, приложение `orders` не было Ready, а потом в столбце `PRIMARY` команды `kubectl get clusters.postgresql.cnpg.io -n tenant-academy` появилось имя бывшей реплики:\n\n```\nNAME              AGE   INSTANCES   READY   STATUS                     PRIMARY\npostgres-orders   …     2           2       Cluster in healthy state   postgres-orders-2\n```\n\nКогда узел включили обратно, прежний основной экземпляр вернулся в кластер базы как реплика, и база снова держит две копии данных на двух узлах. Обратите внимание, что ни в одной из частей вы не трогали ни машину, ни базу: всю работу сделали контроллеры, которые следят за желаемым состоянием, а вы только сообщили платформе, что узел уходит на обслуживание.',
      'In the first part the machine `demo` survived the node maintenance without stopping. The command `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` showed the same instance `vm-instance-demo` before and after the drain: its age did not reset, and the node in the `NODENAME` column changed. This is how the eviction strategy `LiveMigrateIfPossible` works, and it worked because the machine’s disk is in the `replicated` class and reachable from any node.\n\nIn the second part there was no warning. Until CloudNativePG promoted a new primary, the application `orders` was not Ready, and then the `PRIMARY` column of `kubectl get clusters.postgresql.cnpg.io -n tenant-academy` showed the name of the former replica:\n\n```\nNAME              AGE   INSTANCES   READY   STATUS                     PRIMARY\npostgres-orders   …     2           2       Cluster in healthy state   postgres-orders-2\n```\n\nWhen the node was powered back on, the former primary rejoined the database cluster as a replica, and the database again keeps two copies of the data on two nodes. Note that in neither part did you touch the machine or the database: the controllers that watch the desired state did all the work, and you only told the platform that the node was going down for maintenance.',
      'review',
    ),
  ],
};
