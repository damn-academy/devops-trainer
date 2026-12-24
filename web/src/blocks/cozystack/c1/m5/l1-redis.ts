// Module 5, lesson «Кэш Redis перед медленным сервисом». A cache in front of
// a slow service, Redis with two data pods and three Sentinels, the Services
// rfrm/rfrs/rfs, the password in redis-<name>-auth read through tenantsecrets,
// and what happens when the primary is lost (Sentinel majority, asynchronous
// replication, minReplicasToWrite). Outputs: golden 05-redis.txt (trimmed:
// the duplicated pod list and the -o wide columns are dropped). Values and
// their meaning: packages/apps/redis/values.yaml and templates; the Services a
// tenant sees: packages/system/redis-rd/cozyrds/redis.yaml.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, more, options, quiz, S, src, summary, text } from '../m4/shared';

export const REDIS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m5-redis-pods',
    bi('В выводе `kubectl get pods` у Redis `cache` пять подов: `rfr-redis-cache-0`, `rfr-redis-cache-1` и три пода, имена которых начинаются с `rfs-redis-cache-74d474fd-`. Сколько из них хранят ключи кэша?', 'The `kubectl get pods` output of Redis `cache` has five pods: `rfr-redis-cache-0`, `rfr-redis-cache-1` and three pods whose names start with `rfs-redis-cache-74d474fd-`. How many of them hold the cache keys?'),
    options(
      [bi('два пода `rfr-…`, основной экземпляр и его реплика', 'the two `rfr-…` pods, the primary and its replica'), bi('Поды `rfr` хранят данные, а поды `rfs` — это Sentinel, который следит за ними и данных не хранит.', 'The `rfr` pods hold the data, and the `rfs` pods are Sentinel, which watches them and holds no data.')],
      [bi('все пять подов, и каждый из них хранит полную копию ключей', 'all five pods, and each of them keeps a full copy of the keys'), bi('В подах `rfs` работает Sentinel, и эти поды хранят только свои настройки и сведения о том, какой экземпляр основной.', 'The `rfs` pods are Sentinel. They keep only their settings and what they know about which instance is the primary.')],
      [bi('три пода `rfs-…`, по числу реплик', 'the three `rfs-…` pods, one per replica'), bi('Число подов `rfs` не связано с числом экземпляров: при двух экземплярах и больше Sentinel работает в трёх экземплярах, чтобы решать большинством голосов, а экземпляров с данными столько, сколько задано в `replicas`.', 'The number of `rfs` pods is not tied to the number of instances: with two instances or more, Sentinel runs three instances so that it can decide by majority, while there are as many data instances as `replicas` says.')],
    ),
    ['cozy.redis-sentinel'],
  ),
  mcq(
    'cozy.q.c1-m5-redis-addr',
    bi('Сервис заказов будет и записывать ответы склада в кэш, и читать их оттуда. К какому Service Redis `cache` его подключить?', 'The order service will both write the warehouse’s responses to the cache and read them back. Which Service of Redis `cache` should it connect to?'),
    options(
      ['rfrm-redis-cache.tenant-academy:6379', bi('Этот Service ведёт к основному экземпляру, единственному, который принимает запись, и после переключения начинает вести к новому основному экземпляру.', 'This Service points to the primary, the only instance that accepts writes, and after a failover it starts pointing to the new primary.')],
      ['rfrs-redis-cache.tenant-academy:6379', bi('Этот Service ведёт к репликам. Реплика отвечает на чтение, а запись отклоняет.', 'This Service points to the replicas. A replica serves reads and rejects writes.')],
      ['rfs-redis-cache.tenant-academy:26379', bi('На порту 26379 отвечает Sentinel. Клиент с поддержкой Sentinel спрашивает у него адрес основного экземпляра, но ключи там не хранятся.', 'Sentinel responds on port 26379. A Sentinel-aware client asks it for the primary’s address, but no keys are kept there.')],
      ['redis-cache-metrics.tenant-academy:9121', bi('Порт 9121 отдаёт метрики для мониторинга, а не протокол Redis.', 'Port 9121 serves metrics for monitoring, not the Redis protocol.')],
    ),
    ['cozy.redis-sentinel'],
  ),
  mcq(
    'cozy.q.c1-m5-redis-failover',
    bi('Основной экземпляр Redis `cache` работает в поде `rfr-redis-cache-0`. Этот под удалили, а сервис заказов подключён к `rfrm-redis-cache`. Что увидит сервис?', 'The primary of Redis `cache` is the `rfr-redis-cache-0` pod. It was deleted, and the order service is connected to `rfrm-redis-cache`. What will the service see?'),
    options(
      [bi('обрыв соединения, затем новый основной экземпляр по тому же адресу; последние ключи могут пропасть', 'a dropped connection, then a new primary at the same address; the last keys may be gone'), bi('Через несколько секунд Sentinel большинством голосов назначает основным экземпляром бывшую реплику, а Service переходит к ней. Репликация асинхронная, поэтому ключи, записанные перед самым сбоем, могли не дойти до реплики.', 'A few seconds later the Sentinels vote by majority to make the former replica the primary, and the Service moves to it. Replication is asynchronous, so keys written just before the failure may not have reached the replica.')],
      [bi('ничего: Redis переключится без обрыва соединений и без потери ключей', 'nothing: Redis fails over without dropped connections and without losing keys'), bi('Соединение с удалённым подом обрывается, и клиент должен переподключиться. Без `minReplicasToWrite` потеря последних записей возможна.', 'The connection to the deleted pod drops, and the client must reconnect. Without `minReplicasToWrite` the last writes can be lost.')],
      [bi('ошибки до тех пор, пока удалённый под не создадут заново и он снова не станет основным', 'errors until the deleted pod is recreated and becomes the primary again'), bi('Ждать пересозданный под не нужно: основным становится уже работающая реплика, а новый под вернётся репликой.', 'There is no need to wait for the recreated pod: the replica that is already running becomes the primary, and the new pod comes back as a replica.')],
    ),
    ['cozy.redis-sentinel'],
  ),
];

const ORDER = `$ cat redis-cache.yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: tenant-academy
spec:
  replicas: 2
  size: 1Gi
  resourcesPreset: t1.nano

$ kubectl apply -f redis-cache.yaml
redis.apps.cozystack.io/cache created

$ kubectl get redis.apps.cozystack.io -n tenant-academy cache
NAME    READY   WORKLOADS   AGE     VERSION
cache   True    True        6m36s   6abda7469b6f

$ kubectl get pods -n tenant-academy | grep -E 'NAME|redis'
NAME                             READY   STATUS    RESTARTS   AGE
rfr-redis-cache-0                2/2     Running   0          6m37s
rfr-redis-cache-1                2/2     Running   0          6m37s
rfs-redis-cache-74d474fd-6wpml   1/1     Running   0          6m37s
rfs-redis-cache-74d474fd-mb62x   1/1     Running   0          6m37s
rfs-redis-cache-74d474fd-vf95g   1/1     Running   0          6m37s`;

// The Services of golden 05-redis.txt in narrow columns, so that the ports fit a phone screen (personas C1 round 2).
const SERVICES = `$ kubectl get svc -n tenant-academy -o custom-columns=NAME:.metadata.name,CLUSTER-IP:.spec.clusterIP,PORT:.spec.ports[*].port | grep -E 'NAME|redis'
NAME                  CLUSTER-IP     PORT
redis-cache-metrics   10.96.29.196   9121
rfr-redis-cache       None           9121
rfrm-redis-cache      10.96.12.171   6379
rfrs-redis-cache      10.96.66.230   6379
rfs-redis-cache       10.96.118.35   26379

$ kubectl get tenantsecrets.core.cozystack.io -n tenant-academy | grep -E 'NAME|redis'
NAME                        TYPE                                  AGE
redis-cache-auth            Opaque                                6m39s`;

export const redisCache: Lesson = {
  id: 'cozystack-app-teams.redis-cache',
  block: BLOCK,
  title: bi('Кэш Redis перед медленным сервисом', 'A Redis cache in front of a slow service'),
  summary: bi(
    'Кэш хранит готовые ответы медленного сервиса, чтобы не спрашивать его каждый раз. Урок показывает, как устроен Redis в Cozystack: два пода с данными и три пода Sentinel, Service для записи, пароль в `tenantsecrets` и то, что происходит, когда основной экземпляр пропадает.',
    'A cache keeps responses already received from a slow service so that you do not have to ask it every time. The lesson shows how Redis is built in Cozystack: two data pods and three Sentinel pods, the Service for writes, the password in `tenantsecrets`, and what happens when the primary goes away.',
  ),
  introduces: ['cozy.redis-sentinel'],
  uses: ['cozy.application', 'cozy.app-conditions', 'cozy.app-credentials-secret', 'cozy.access-level', 'k8s.pod', 'k8s.service'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.redis, S.redisChart, S.redisSentinel, S.redisOperator]),
  sections: [
    text(
      'hook',
      'Чтобы показать покупателю страницу заказа, сервис заказов спрашивает у старого сервиса склада, есть ли товар в наличии, и склад отвечает почти секунду на каждый товар. Остатки меняются не каждую секунду, поэтому ответ склада можно запомнить на пять минут и отдавать из памяти. Такое хранилище готовых ответов называют кэшем, и в каталоге Cozystack для него есть Redis. Из урока вы узнаете, что платформа строит по заказу Redis, к какому адресу подключить сервис, где взять пароль и что произойдёт с кэшем, если узел с ним выключится.',
      'To show a customer the order page, the order service asks the old warehouse service whether an item is in stock, and the warehouse takes almost a second to respond for each item. Stock levels do not change every second, so the warehouse’s response can be remembered for five minutes and served from memory. Such a store of ready-made responses is called a cache, and the Cozystack catalog has Redis for it. From the lesson you will learn what the platform builds for a Redis order, which address to connect the service to, where to get the password, and what happens to the cache if its node goes down.',
      'hook',
    ),
    text(
      'idea',
      'Redis работает с данными в оперативной памяти и хранит их как пары «ключ — значение». Сервис заказов записывает ответ склада командой `SET stock:42 "в наличии: 7" EX 300`, и через 300 секунд, то есть через пять минут, Redis удалит ключ сам. Пока ключ на месте, команда `GET stock:42` возвращает ответ за доли миллисекунды, и склад никто не беспокоит. Вот заказ Redis `cache` и то, что построила по нему настоящая платформа, на которой записывали эталон для курса:',
      'Redis keeps all its data in memory and stores it as key-value pairs. The order service writes the warehouse’s response with `SET stock:42 "in stock: 7" EX 300`, and 300 seconds later, that is, five minutes later, Redis deletes the key itself. While the key is there, `GET stock:42` returns the response in a fraction of a millisecond, and no one bothers the warehouse. Here is the order of Redis `cache` and what the real platform where the course reference was recorded built from it:',
    ),
    figure('order', ORDER),
    text(
      'pods',
      'Поды `rfr-redis-cache-0` и `rfr-redis-cache-1` хранят ключи: один из них основной и принимает запись, второй получает его изменения. В каждом из них работают два контейнера, сам Redis и программа, которая отдаёт его метрики мониторингу, отсюда `2/2`. Три пода `rfs-redis-cache-…` — это [[cozy.redis-sentinel|Sentinel]], служба, которая следит за экземплярами Redis и решает, какой из них основной. Данных Sentinel не хранит, а трёх экземпляров ему нужно, чтобы решать большинством голосов: два экземпляра Sentinel из трёх договорятся, даже если третий оказался на выключенном узле.',
      'The pods `rfr-redis-cache-0` and `rfr-redis-cache-1` hold the keys: one of them is the primary and takes writes, and the other receives its changes. Each runs two containers, Redis itself and a program that serves its metrics to monitoring, hence `2/2`. The three pods `rfs-redis-cache-…` are [[cozy.redis-sentinel|Sentinel]], a service that watches the Redis instances and decides which of them is the primary. Sentinel holds no data, and it needs three instances to decide by majority: two out of three agree even if the third is on a node that went down.',
    ),
    quiz('check-pods', 'cozy.q.c1-m5-redis-pods'),
    text(
      'address',
      'Адрес и пароль сервису заказов нужны те же, что любой программе с базой данных. Оператор Redis создаёт несколько Service, и их назначение видно по портам и по буквам в имени. `rfrm-redis-cache` на порту 6379 ведёт к основному экземпляру (m от слова master), `rfrs-redis-cache` ведёт к репликам (s от slave), а `rfs-redis-cache` на порту 26379 ведёт к Sentinel. Два Service на порту 9121 отдают метрики. Пароль чарт генерирует сам и кладёт в секрет `redis-cache-auth` под ключом `password`, а тенант читает его через `tenantsecrets`, как пароли MariaDB из модуля 4:',
      'The order service needs the same address and password as any program with a database. The Redis operator creates several Services, and their purpose shows in the ports and in the letters of the name. `rfrm-redis-cache` on port 6379 points to the primary, and `rfrs-redis-cache` points to the replicas (the operator’s naming: m for master, s for the replicas), and `rfs-redis-cache` on port 26379 points to Sentinel. The two Services on port 9121 serve metrics. The chart generates the password itself and puts it into the `redis-cache-auth` secret under the `password` key, and the tenant reads it through `tenantsecrets`, like the MariaDB passwords of module 4:',
    ),
    figure('services', SERVICES),
    quiz('check-addr', 'cozy.q.c1-m5-redis-addr'),
    text(
      'failover',
      'Теперь о том, что будет, если основной экземпляр пропадёт вместе с узлом или его под удалят. Sentinel перестаёт получать ответы от основного экземпляра, два из трёх Sentinel соглашаются, что он недоступен, и назначают основным экземпляром реплику. Оператор переносит на неё метку основного экземпляра, и Service `rfrm-redis-cache` начинает вести к ней. Открытые соединения сервиса заказов при этом обрываются, и сервису нужно переподключиться. Копирование на реплику идёт асинхронно, поэтому ключи, записанные за мгновение до сбоя, могли до неё не дойти. Для кэша это не страшно: недостающий ответ сервис заказов ещё раз спросит у склада. Чтобы ограничить такую потерю, в заказе задают `minReplicasToWrite: 1`: тогда основной экземпляр отказывает в записи, пока его реплика недоступна. Полностью потерю это не исключает, потому что реплика получает записи асинхронно и последние из них при отказе основного экземпляра всё равно может не успеть получить.',
      'Now look at what happens if the primary goes away with its node or its pod is deleted. Sentinel stops getting responses from the primary, two of the three Sentinels agree that it is unavailable, and they make the replica the primary. The operator moves the primary’s label to it, and the `rfrm-redis-cache` Service starts pointing to it. The order service’s open connections drop, and the service has to reconnect. Copying to the replica is asynchronous, so keys written a moment before the failure may not have reached it. For a cache this is not a problem: the order service asks the warehouse once more for any missing response. To limit such a loss, the order sets `minReplicasToWrite: 1`: the primary then rejects writes while its replica is unavailable. It does not rule the loss out completely, because the replica gets the writes asynchronously and may still miss the last of them when the primary fails.',
    ),
    quiz('check-failover', 'cozy.q.c1-m5-redis-failover'),
    ...more(
      text(
        'cache-only',
        'Redis, который служит только кэшем, можно настроить так, чтобы он не тратил диск и не отказывал в записи, когда память кончается. `snapshots: false` выключает снимки данных на том, а `maxmemory` вместе с `maxmemoryPolicy: allkeys-lru` ограничивают объём данных и велят Redis удалять ключи, к которым дольше всего не обращались, а не отказывать в записи. Значение `maxmemory` чарт принимает, только если оно не больше 90 % памяти, которую запрашивает под Redis.',
        'A Redis that serves only as a cache can be set up so that it does not spend disk and does not reject writes when memory runs out. `snapshots: false` turns off data snapshots on the volume, and `maxmemory` together with `maxmemoryPolicy: allkeys-lru` caps the data size and tells Redis to remove the least recently used keys instead of rejecting writes. The chart accepts a `maxmemory` value only if it is no more than 90% of the memory the Redis pod requests.',
      ),
    ),
    summary(
      'Redis в Cozystack состоит из двух подов с данными `rfr-redis-<имя>-N` и трёх подов Sentinel `rfs-redis-<имя>-…`, которые большинством голосов решают, какой экземпляр основной. Сервис, который пишет, подключается к `rfrm-redis-<имя>` на порт 6379 с паролем из секрета `redis-<имя>-auth`, а секрет читают через `tenantsecrets`. Когда основной экземпляр пропадает, Sentinel назначает основным экземпляром реплику, Service переходит к ней, соединения обрываются, а записи последних мгновений могут не дойти до реплики. Ограничить такую потерю позволяет `minReplicasToWrite`.',
      'Redis in Cozystack consists of two data pods `rfr-redis-<name>-N` and three Sentinel pods `rfs-redis-<name>-…`, which decide by majority which instance is the primary. A service that writes connects to `rfrm-redis-<name>` on port 6379 with the password from the `redis-<name>-auth` secret, read through `tenantsecrets`. When the primary goes away, Sentinel makes the replica the primary, the Service moves to it, connections drop, and the writes of the last moments may not reach the replica. `minReplicasToWrite` bounds such a loss.',
    ),
  ],
};
