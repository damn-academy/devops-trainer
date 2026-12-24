// Module 2, lab lesson «Лабораторная: изменить работающее приложение» (lab
// c1.change-app, steps in ../labs/change-app.ts): the learner
// raises the preset and the volume of Postgres orders, watches CloudNativePG
// replace the instances one at a time (replicas first, the primary last,
// restarted in place by default) and the volume grow in place, then tries to
// shrink the volume and finds the refusal of the CloudNativePG webhook in the
// application's Released condition (tenants cannot read the HelmRelease; in
// transcript 10 a failing upgrade left Ready=Unknown during retries and the
// error in Released=False). With two instances the -ro Service has no
// endpoint while the single replica is recreated. Sources: transcript 10 (patch and upgrade), CloudNativePG
// rolling updates and storage docs; the refusal text is the webhook's
// (internal/webhook/v1/cluster_webhook.go) as the in-tab engine renders it.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, after, figure, lab, mcq, options, quiz, S, src, text } from '../m1/shared';

export const LAB_CHANGE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-lab-change-shrink',
    bi('Разработчик уменьшил `size` базы `orders` с 4Gi до 2Gi. Объект Postgres принят. Что через минуту покажут условия приложения `orders`?', 'A developer reduced `size` of the `orders` database from 4Gi to 2Gi. The Postgres object was accepted. What will the conditions of the `orders` application show a minute later?'),
    options(
      [bi('Released=False с отказом webhook CloudNativePG', 'Released=False with a rejection from the CloudNativePG webhook'), bi('В ошибке обновления webhook пишет `can\'t shrink existing storage from 4Gi to 2Gi`. cozystack-api размер тома не сверяет, поэтому заказ принят. Отказ приходит позже, когда Helm пытается обновить объект Cluster, а база продолжает работать на томах прежнего размера.', 'In the upgrade error the webhook says `can\'t shrink existing storage from 4Gi to 2Gi`. cozystack-api does not check the volume size, so the order is accepted. The rejection comes later, when Helm tries to update the Cluster object, and the database keeps working on volumes of the old size.')],
      [bi('Released=True, и тома уменьшились до 2\u00a0ГиБ', 'Released=True, and the volumes shrank to 2 GiB'), bi('Том PersistentVolumeClaim в Kubernetes нельзя уменьшить, и CloudNativePG запрещает это заранее.', 'A PersistentVolumeClaim in Kubernetes cannot shrink, and CloudNativePG forbids it in advance.')],
      [bi('Ничего: kubectl сразу отказал, и объект не изменился', 'Nothing: kubectl rejected at once, and the object did not change'), bi('Объект приложения принят без ошибки, потому что проверки размера на этом шаге нет.', 'The application object was accepted with no error: there is no size check at that step.')],
    ),
    ['cozy.cloudnative-pg', 'k8s.helm-release'],
  ),
];

const SHRINK = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{.status.conditions[?(@.type=="Released")].message}'
Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: cannot patch "postgres-orders" with kind Cluster: admission webhook "vcluster.cnpg.io" denied the request: Cluster.cluster.cnpg.io "postgres-orders" is invalid: spec.storage: Invalid value: "2Gi": can't shrink existing storage from 4Gi to 2Gi`;

export const labChangeApp: Lesson = {
  id: `${BLOCK}.lab-change-app`,
  block: BLOCK,
  title: bi('Лабораторная работа «Изменить работающее приложение»', 'Lab: change a running application'),
  summary: bi(
    'Вы увеличиваете размер экземпляра и тома у работающей базы `orders`, следите, как CloudNativePG по одному заменяет экземпляры и расширяет тома, проверяете, что база отвечала всё это время, а потом пробуете уменьшить том и находите, где и почему это отклонено.',
    'You raise the instance size and the volume of the running `orders` database, watch CloudNativePG replace the instances one at a time and grow the volumes, check that the database responded all along, and then try to shrink the volume and find where and why that is rejected.',
  ),
  introduces: [],
  uses: ['cozy.resources-preset', 'cozy.cloudnative-pg', 'cozy.app-conditions', 'cozy.three-doors', 'k8s.helm-release', 'k8s.pvc', 'k8s.rolling-update'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.postgres, S.presets, S.cnpgRolling, S.cnpgStorage, S.helmRelease]),
  sections: [
    text(
      'why',
      'База заказов уже работает, и в ней лежат настоящие заказы, поэтому заказать её заново с другими параметрами нельзя. Команде нужно убедиться на учебной платформе, что смена размера экземпляра и тома проходит без остановки сервиса, и узнать заранее, что платформа ответит на правку, которую сделать нельзя.',
      'The orders database is already running and holds real orders, so it cannot be ordered again with other parameters. The team needs to make sure on the training platform that changing the instance size and the volume goes through without stopping the service, and to learn in advance what the platform responds to a change that cannot be made.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. В тенанте работает база `orders` из двух экземпляров `t1.micro` с томами по 2 ГиБ, и в ней уже есть таблица с заказами. Вы запустите в терминале проверку, которая раз в секунду пишет в базу строку через Service `postgres-orders-rw` и печатает ответ, и оставите её работать. Этот адрес всегда ведёт к основному экземпляру базы, а подробно о таких адресах рассказывает [урок об отказе основного экземпляра](' + c1Link('primary-failure') + '). Потом допишете в заготовку манифеста больший размер экземпляра и том в 4 ГиБ, примените правку и будете следить за подами, условиями приложения и томами, пока база снова не станет Ready. Затем проверите по числу строк, сколько записей база приняла за время обновления. В конце без готовой команды попробуете уменьшить том до 2 ГиБ и найдёте, кто и с каким сообщением отклонил эту правку.',
      'In this lab you work as the administrator of the academy tenant. The tenant runs the `orders` database with two `t1.micro` instances and 2 GiB volumes, and it already holds a table with orders. You will start a check in the terminal that writes a row to the database every second through the `postgres-orders-rw` Service and prints the response, and leave it running. This address always points to the database’s primary instance, and [the lesson on a primary failure](' + c1Link('primary-failure') + ') explains such addresses in detail. Then you will fill a larger instance size and a 4 GiB volume into a draft manifest, apply the change and watch the pods, the application’s conditions and the volumes until the database is Ready again. After that you will count the rows to see how many writes the database took during the upgrade. Finally, without a command given to you, you will try to shrink the volume to 2 GiB and find who refused that change and with what message.',
    ),
    lab('c1.change-app'),
    ...after(
      text(
        'saw',
        'Правка пресета прошла по тому же пути, что и заказ: объект Postgres изменился, HelmRelease выполнил обновление чарта, и объект Cluster получил новые ресурсы. Дальше работал оператор CloudNativePG. Сначала он по одному пересоздал реплики с новыми лимитами, дожидаясь, пока каждая догонит основной экземпляр, и только потом перезапустил основной экземпляр. По умолчанию CloudNativePG перезапускает его на месте, поэтому запись через `postgres-orders-rw` прерывалась на несколько секунд, пока перезапускался основной экземпляр. Чтение через `postgres-orders-ro`, который ведёт только к репликам, тоже прерывалось, пока пересоздавалась единственная реплика, а без перерывов читать можно только при трёх и более экземплярах. Проверка в терминале показала этот перерыв несколькими ошибками подряд, после которых записи пошли снова.',
        'The preset change went along the same path as the order: the Postgres object changed, the HelmRelease ran a chart upgrade, and the Cluster object got the new resources. Then the CloudNativePG operator took over. First it recreated the replicas one at a time with the new limits, waiting until each caught up with the primary, and only then restarted the primary. By default CloudNativePG restarts it in place, so writes through `postgres-orders-rw` stopped for a few seconds while the primary restarted. Reads through `postgres-orders-ro`, which points only to the replicas, stopped too while the single replica was being recreated, and reads go on without interruption only with three or more instances. The check in the terminal showed this interruption as a few errors in a row, after which the writes resumed.',
        'review',
      ),
      text(
        'saw-volume',
        'Том вырос без пересоздания подов: класс хранения платформы разрешает расширять тома, и CloudNativePG увеличил заявки PersistentVolumeClaim на месте. Уменьшить том нельзя, и тут важно, в каком месте приходит отказ. Сервер cozystack-api размер тома не сверяет, поэтому `kubectl apply` ответил без ошибки. Отказ пришёл позже, когда контроллер Helm попытался обновить объект Cluster, а проверяющий webhook CloudNativePG его отклонил. Пользователь тенанта видит это сообщение в условии Released приложения:',
        'The volume grew without recreating the pods: the platform’s storage class allows volume expansion, and CloudNativePG enlarged the PersistentVolumeClaims in place. A volume cannot shrink, and what matters is where exactly the rejection comes from. cozystack-api does not check the volume size, so `kubectl apply` responded without an error. The rejection came later, when the Helm controller tried to update the Cluster object and the CloudNativePG validating webhook rejected it. A tenant user sees this message in the application’s Released condition:',
        'review',
      ),
      figure('saw-shrink', SHRINK),
      text(
        'saw-after',
        'При этом база продолжала работать на томах прежнего размера, а условие Released приложения стало False. Чтобы привести приложение в порядок, верните в `size` нынешний размер тома, 4Gi: обновление пройдёт, и приложение снова станет Ready. В следующем уроке разберём, что происходит, когда приложение удаляют совсем.',
        'Meanwhile the database kept working on volumes of the old size, while the application’s Released condition became False. To put the application right, set `size` back to the current volume size, 4Gi: the upgrade goes through, and the application is Ready again. The next lesson looks at what happens when an application is deleted altogether.',
        'review',
      ),
      quiz('check-lab', 'cozy.q.c1-lab-change-shrink'),
    ),
  ],
};
