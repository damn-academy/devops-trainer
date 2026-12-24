// Module 3, the lab lesson «Сервис продолжает работать при переключении» (lab
// c1.failover-service, steps in ../labs/failover-service.ts):
// the learner starts constant writes through postgres-orders-rw with the
// terminal command `writer`, finds the node of the primary, powers it off,
// watches the writes stop and resume on the new primary, counts the rows of
// the table against the confirmed writes, and powers the node back on. The
// Cluster lines after the lab are those of C0's lab-node-maintenance
// (CloudNativePG statuses «Waiting for the instances to become active» and
// «Cluster in healthy state»); the client errors are libpq's.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, S, src, text } from './shared';

const WRITER = `ok 41
ok 42
connection to server at "postgres-orders-rw.tenant-academy" (10.96.165.172), port 5432 failed: timeout expired
connection to server at "postgres-orders-rw.tenant-academy" (10.96.165.172), port 5432 failed: timeout expired
…
ok 97
ok 98`;

const CLUSTER = `$ kubectl get clusters.postgresql.cnpg.io -n tenant-academy
NAME              AGE   INSTANCES   READY   STATUS                                       PRIMARY
postgres-orders   …     2           1       Waiting for the instances to become active   postgres-orders-2`;

export const labFailoverService: Lesson = {
  id: `${BLOCK}.lab-failover-service`,
  block: BLOCK,
  title: bi('Лабораторная работа «Сервис продолжает работать при переключении»', 'Lab: the service keeps working through a failover'),
  summary: bi(
    'Вы запускаете постоянную запись в базу `orders` через `postgres-orders-rw`, выключаете узел с основным экземпляром, следите, как запись прерывается и после короткого перерыва продолжается на новом основном экземпляре, а потом по числу строк в таблице считаете, сколько записей не дошло.',
    'You start constant writes to the `orders` database through `postgres-orders-rw`, power off the node with the primary, watch the writes stop and, after a short interruption, resume on the new primary, and then count the rows in the table to find how many writes did not get through.',
  ),
  introduces: [],
  uses: ['cozy.cnpg-services', 'cozy.failover', 'cozy.cloudnative-pg', 'k8s.node', 'k8s.service'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.cnpgFailover, S.cnpgServices, S.cnpgReplication, S.libpqParams]),
  sections: [
    text(
      'why',
      'Команда обещала отделу продаж, что сервис заказов продолжит работать при потере любого сервера. Проверить это обещание лучше заранее, на учебной платформе и с секундомером в руках, чем в первую ночь, когда сервер откажет на самом деле. В этой лабораторной вы устроите такой отказ сами и посчитаете, во что он обошёлся сервису.',
      'The team promised the sales department that the order service would keep working if any server is lost. It is better to check this promise in advance, on the training platform and with a stopwatch in hand, than on the first night a server really fails. In this lab you cause such a failure yourself and count what it cost the service.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. В тенанте работает база `orders` из двух экземпляров на разных узлах, пароль пользователя `web` уже выдан и лежит в переменной окружения терминала, а в базе есть пустая таблица `ticks`. Вы запустите команду `writer`, которая раз в секунду открывает новое соединение через `postgres-orders-rw` и записывает в `ticks` номер попытки, и оставите её работать. Затем найдёте узел, на котором работает основной экземпляр, и выключите его. На настоящей платформе узлы выключает администратор платформы, потому что у пользователя тенанта прав на узлы нет, а в учебной среде эту роль берёт на себя команда `node fail`. Пока платформа переключает базу, вы будете следить за выводом `writer` и за объектом Cluster. Когда запись пойдёт снова, вы остановите `writer`, сравните число подтверждённых записей с числом строк в таблице и включите узел обратно.',
      'In this lab you work as the administrator of the academy tenant. The tenant runs the `orders` database with two instances on different nodes, the password of the `web` user is already minted and sits in an environment variable of the terminal, and the database has an empty table `ticks`. You will start the `writer` command, which opens a new connection through `postgres-orders-rw` every second and writes the attempt number into `ticks`, and leave it running. Then you will find the node the primary runs on and power it off. On a real platform the platform administrator powers nodes off, because a tenant user has no permissions on nodes, and in the training environment the `node fail` command takes on that role. While the platform fails the database over, you will watch the output of `writer` and the Cluster object. When writes go through again, you will stop `writer`, compare the number of confirmed writes with the number of rows in the table, and power the node back on.',
    ),
    lab('c1.failover-service'),
    ...after(
      text(
        'saw',
        'Вывод `writer` разделился на три части. Сначала шли подтверждённые записи, затем несколько десятков попыток подряд закончились ошибкой, потому что `-rw` вёл на выключенный экземпляр, а потом записи пошли снова, уже на новый основной экземпляр. Адрес в команде вы не меняли:',
        'The output of `writer` fell into three parts. First came confirmed writes, then a few dozen attempts in a row ended in an error, because `-rw` pointed to the powered-off instance, and then writes went through again, now to the new primary. You did not change the address in the command:',
        'review',
      ),
      figure('saw-writer', WRITER),
      text(
        'saw-cluster',
        'Пока узел был выключен, объект Cluster оператора CloudNativePG, который читает администратор платформы, а не тенант, показывал новый основной экземпляр и только один готовый экземпляр из двух, а Service `postgres-orders-ro` оставался без подов:',
        'While the node was off, the CloudNativePG Cluster object, which the platform administrator reads and the tenant does not, showed the new primary and only one ready instance out of two, and the `postgres-orders-ro` Service had no pods:',
        'review',
      ),
      figure('saw-cluster-out', CLUSTER),
      text(
        'saw-count',
        'Число строк в `ticks` совпало с числом строк `ok` в выводе `writer`, оказалось чуть меньше или, реже, чуть больше. Попытки с ошибкой сервис может повторить, но часть из них могла успеть записаться: основной экземпляр выполнил `COMMIT` и передал его реплике, а ответ до клиента не дошёл. Поэтому повтор должен быть безопасным, например со своим ключом заказа. Потеряны только подтверждённые записи, которых нет в таблице: основной экземпляр подтвердил их, а до реплики они не успели дойти. Длину перерыва и число таких записей стоит записать в документацию сервиса, потому что это и есть цена отказа сервера при асинхронной репликации. Когда вы включили узел, прежний основной экземпляр вернулся в базу репликой, и у `-ro` снова появился под.',
        'The number of rows in `ticks` matched the number of `ok` lines in the output of `writer`, came out slightly lower or, more rarely, slightly higher. The service can repeat the attempts that ended in an error, but some of them may have been written: the primary ran `COMMIT` and passed it to the replica, while the response never reached the client. So a retry has to be safe, for example with an order key of its own. Only the confirmed writes missing from the table are lost: the primary confirmed them, but they did not reach the replica in time. The length of the interruption and the number of such writes are worth recording in the service’s documentation, because together they are the price of a server failure with asynchronous replication. When you powered the node back on, the former primary rejoined the database as a replica, and `-ro` got a pod again.',
        'review',
      ),
    ),
  ],
};
