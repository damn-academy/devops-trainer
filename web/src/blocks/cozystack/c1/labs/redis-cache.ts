// Lab c1.redis-cache «Кэш для каталога» (module 5, lesson
// cozystack-app-teams.lab-redis), as the administrator of tenant academy.
// Facts: golden 05-redis.txt (objects and names), packages/apps/redis of
// v1.8.0 (replicas, size, Secret redis-cache-auth key password), the
// freshworks/spotahome redis-operator of 1.8.0 (role label redisfailovers-role,
// Service rfrm selects the master), Redis 8 replies (WRONGPASS, NOAUTH,
// READONLY, INFO replication without pod names). The tenant role `admin` may
// delete pods (cozystack-basics clusterroles.yaml).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, isTrue, typedAfter, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';
import { ensureAbsent } from './common';

/** A command typed in this lab: earlier labs' commands (lab-upgrade-quota also had a Redis cache) do not count (personas 24.12.2026). */
const own = (f: CozyStepFacts) => ({ ...f.c, typed: f.c.typed.filter((t) => t.at >= (f.since ?? 0)) });

const REDIS_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: tenant-academy
spec:
  replicas: ""        # впишите: два экземпляра с данными, число без кавычек
  size: ""            # впишите: том 1 ГиБ для каждого экземпляра
  resourcesPreset: t1.nano
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: tenant-academy
spec:
  replicas: ""        # fill in: two data instances, a number without quotes
  size: ""            # fill in: a 1 GiB volume for each instance
  resourcesPreset: t1.nano
`);

const KEY = 'stock:42';
const failover = (c: CozyFacts) => c.redis?.find((r) => r.ns === NS && r.name === 'redis-cache');
/** The primary pod the learner deleted: a typed delete of a pod that the operator's history shows as a former primary. */
const killedPrimary = (c: CozyFacts) => {
  const history = failover(c)?.history ?? [];
  return c.typed.find((t) => t.exit === 0 && t.who === 'academy-admin' && /\bdelete\s+(pods?|po)\b/.test(t.line) && history.slice(0, -1).some((p) => new RegExp(`\\b${p}\\b`).test(t.line)) && history.at(-1) && !new RegExp(`\\b${history.at(-1)}\\b`).test(t.line));
};
const value = (c: CozyFacts) => c.clients?.redis?.[`${NS}/redis-cache`]?.[KEY];

export const redisCache: CozyLab = {
  id: 'c1.redis-cache',
  title: bi('Кэш для каталога', 'A cache for the catalog'),
  intro: bi(
    'Команда «Заказы» хочет запоминать ответы склада в Redis. Вы закажете Redis `cache` из двух экземпляров, достанете пароль через `tenantsecrets`, запишете и прочитаете ключ клиентом `redis-cli`, а затем удалите под основного экземпляра и проверите, что ключ по-прежнему читается по тому же адресу.',
    'The Orders team wants to keep the warehouse’s responses in Redis. You will order Redis `cache` with two instances, get its password through `tenantsecrets`, write and read a key with the `redis-cli` client, then delete the primary’s pod and check that the key can still be read at the same address.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  // The lab starts without Redis: an earlier lab (lab-upgrade-quota) leaves a Redis cache of its own, and its
  // goals would count before the learner filled in the draft (personas 24.12.2026).
  async setup(s) {
    await ensureQuotaAtLeast(s, BROKERS_QUOTA);
    if (!s.reached.length) await ensureAbsent(s, 'redises', 'cache');
  },
  files: { 'redis-cache.yaml': REDIS_BLANK },
  sample: {
    command: 'kubectl get pods -n tenant-academy',
    output: 'NAME                                READY   STATUS    RESTARTS   AGE\nrfr-redis-cache-0                   2/2     Running   0          2m10s\nrfr-redis-cache-1                   2/2     Running   0          2m10s\nrfs-redis-cache-74d474fd-6x2ls      1/1     Running   0          2m10s\nrfs-redis-cache-74d474fd-9kqbn      1/1     Running   0          2m10s\nrfs-redis-cache-74d474fd-zv7f4      1/1     Running   0          2m10s',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ Redis', 'The Redis order'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. В домашней папке лежит заготовка `redis-cache.yaml`: Redis `cache`, у которого не заполнены число экземпляров с данными `replicas` и размер тома `size`. Откройте её командой `nano redis-cache.yaml`, впишите два экземпляра (`2`) и том 1 ГиБ (`1Gi`) и сохраните файл. Отправьте заказ командой `kubectl apply -f redis-cache.yaml`.',
          'You work as `erin@example.org`, the administrator of the academy tenant. Your home directory has a draft, `redis-cache.yaml`: Redis `cache` with the number of data instances `replicas` and the volume size `size` left empty. Open it with `nano redis-cache.yaml`, fill in two instances (`2`) and a 1 GiB volume (`1Gi`), and save the file. Send the order with `kubectl apply -f redis-cache.yaml`.',
        ),
        bi(
          'Следите за приложением командой `kubectl get redis.apps.cozystack.io -n tenant-academy cache -w`. Цель засчитывается, когда в строке `cache` оба столбца, READY и WORKLOADS, покажут True. Наблюдение останавливает Ctrl+C.',
          'Watch the application with `kubectl get redis.apps.cozystack.io -n tenant-academy cache -w`. The goal counts once the `cache` row shows True in both columns, READY and WORKLOADS. Ctrl+C stops the watch.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Redis cache заказан с двумя экземплярами и томом 1 ГиБ', 'Redis `cache` is ordered with two instances and a 1 GiB volume'),
          hint: bi('Впишите в `redis-cache.yaml` значения `replicas: 2` и `size: 1Gi`, затем наберите `kubectl apply -f redis-cache.yaml`.', 'Put `replicas: 2` and `size: 1Gi` into `redis-cache.yaml`, then type `kubectl apply -f redis-cache.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Redis', 'cache');
            return !!a && Number(a.spec.replicas) === 2 && a.spec.size === '1Gi';
          },
        },
        {
          id: 'ready',
          text: bi('Приложение cache готово, его условия Ready и WorkloadsReady равны True', 'The `cache` application is Ready and WorkloadsReady'),
          hint: bi('Наберите `kubectl get redis.apps.cozystack.io -n tenant-academy cache -w` и дождитесь строки, где READY и WORKLOADS равны True.', 'Type `kubectl get redis.apps.cozystack.io -n tenant-academy cache -w` and wait for the row with True under READY and WORKLOADS.'),
          check: (f) => {
            const a = app(f.c, 'Redis', 'cache');
            return isTrue(a) && isTrue(a, 'workloadsReady');
          },
        },
      ],
    },
    {
      id: 'pods',
      title: bi('Поды, Service и пароль', 'Pods, Services and the password'),
      minutes: '8–15',
      body: [
        bi(
          'Выведите поды тенанта командой `kubectl get pods -n tenant-academy`. Два пода `rfr-redis-cache-0` и `rfr-redis-cache-1` хранят данные, а три пода `rfs-redis-cache-…` — это Sentinel, которые следят за основным экземпляром и при его потере выбирают новый. Команда `kubectl get svc -n tenant-academy` покажет Service `rfrm-redis-cache`, который ведёт к основному экземпляру, и `rfrs-redis-cache`, который ведёт к репликам.',
          'List the tenant’s pods with `kubectl get pods -n tenant-academy`. The two pods `rfr-redis-cache-0` and `rfr-redis-cache-1` hold the data, and the three pods `rfs-redis-cache-…` are the Sentinels, which watch the primary and choose a new one when it is lost. The `kubectl get svc -n tenant-academy` command shows the `rfrm-redis-cache` Service, which points to the primary, and `rfrs-redis-cache`, which points to the replicas.',
        ),
        bi(
          'Чарт создал пароль Redis и положил его в секрет `redis-cache-auth`. Сам секрет администратору тенанта не виден, а его копию отдаёт `tenantsecrets`: `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d`. Пароль понадобится клиенту Redis в следующей части.',
          'The chart created the Redis password and put it into the `redis-cache-auth` secret. A tenant administrator cannot see the secret itself, and `tenantsecrets` gives its copy: `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d`. The Redis client will need the password in the next part.',
        ),
      ],
      goals: [
        {
          id: 'pods',
          text: bi('Найдены поды с данными и поды Sentinel', 'You found the data pods and the Sentinel pods'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy`.', 'Type `kubectl get pods -n tenant-academy`.'),
          check: (f) => !!typedOk(own(f), /\bget\s+(pods?|po)\b/, ['rfr-redis-cache-', 'rfs-redis-cache-']),
        },
        {
          id: 'password',
          text: bi('Пароль Redis прочитан через tenantsecrets', 'You read the Redis password through `tenantsecrets`'),
          hint: bi('Наберите `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d`.', 'Type `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d`.'),
          check: (f) => !!typedOk(own(f), /\bget\s+tenantsecrets?(\.core\.cozystack\.io)?\b.*redis-cache-auth/),
        },
      ],
    },
    {
      id: 'key',
      title: bi('Ключ в кэше', 'A key in the cache'),
      minutes: '15–20',
      body: [
        bi(
          'Клиент `redis-cli` берёт пароль из переменной окружения `REDISCLI_AUTH`. Если передать пароль флагом `-a`, он останется в истории оболочки и в списке процессов, и `redis-cli` сам предупредит об этом. Поэтому положите пароль в переменную прямо из `tenantsecrets`: `export REDISCLI_AUTH=$(kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d)`, а затем подключитесь к основному экземпляру командой `redis-cli -h rfrm-redis-cache.tenant-academy`. Без пароля Redis ответит на любую команду `NOAUTH Authentication required.`, а с неверным паролем — `WRONGPASS`. Запишите ответ склада командой `SET stock:42 "in stock: 7" EX 600`: ключ проживёт десять минут, в настоящем сервисе было бы пять, но лабораторной нужен запас. Прочитайте его командой `GET stock:42` и посмотрите, сколько секунд ему осталось, командой `TTL stock:42`.',
          'The `redis-cli` client takes the password from the environment variable `REDISCLI_AUTH`. A password passed with the `-a` flag stays in the shell history and in the process list, and `redis-cli` warns about it itself. So put the password into the variable straight from `tenantsecrets`: `export REDISCLI_AUTH=$(kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath=\'{.data.password}\' | base64 -d)`, and then connect to the primary with `redis-cli -h rfrm-redis-cache.tenant-academy`. Without a password Redis responds to any command with `NOAUTH Authentication required.`, and with a wrong one with `WRONGPASS`. Write the warehouse response with `SET stock:42 "in stock: 7" EX 600`: the key lives ten minutes; the real service would use five, but the lab needs a margin. Read it with `GET stock:42` and see how many seconds it has left with `TTL stock:42`.',
        ),
        bi(
          'Команда `INFO replication` покажет роль экземпляра, к которому вы подключены, `role:master`, и адрес реплики в строке `slave0:ip=…`. Имени пода Redis не сообщает, поэтому основной под проще найти по метке, которую оператор ставит основному экземпляру. Выйдите из `redis-cli` командой `quit` и наберите `kubectl get pods -n tenant-academy -L redisfailovers-role`.',
          'The `INFO replication` command shows the role of the instance you are connected to, `role:master`, and the replica’s address in the line `slave0:ip=…`. Redis does not report pod names, so the primary’s pod is easier to find by the label the operator puts on the primary. Leave `redis-cli` with `quit` and type `kubectl get pods -n tenant-academy -L redisfailovers-role`.',
        ),
      ],
      goals: [
        {
          id: 'key',
          text: bi('Ключ stock:42 записан и прочитан через rfrm-redis-cache', 'The `stock:42` key is written and read through `rfrm-redis-cache`'),
          hint: bi('Положите пароль в `REDISCLI_AUTH`, в `redis-cli -h rfrm-redis-cache.tenant-academy` наберите `SET stock:42 "in stock: 7" EX 600`, затем `GET stock:42`.', 'Put the password into `REDISCLI_AUTH`, and in `redis-cli -h rfrm-redis-cache.tenant-academy` type `SET stock:42 "in stock: 7" EX 600`, then `GET stock:42`.'),
          check: (f) => {
            const v = value(f.c);
            return v !== undefined && !!typedOk(own(f), /^redis-cli\b.*rfrm-redis-cache/, [JSON.stringify(v)]);
          },
        },
      ],
    },
    {
      id: 'kill',
      title: bi('Потеря основного экземпляра', 'Losing the primary'),
      minutes: '20–25',
      body: [
        bi(
          'Узнайте имя основного пода по столбцу REDISFAILOVERS-ROLE команды `kubectl get pods -n tenant-academy -L redisfailovers-role` и удалите этот под командой `kubectl delete pod -n tenant-academy` с его именем. Уровень доступа `admin` разрешает удалять поды своего тенанта. Приложение, у которого в этот момент было открыто соединение с этим подом, получило бы от `redis-cli` ответ `Error: Server closed the connection`: сервер на другом конце остановился.',
          'Find the name of the primary’s pod in the REDISFAILOVERS-ROLE column of `kubectl get pods -n tenant-academy -L redisfailovers-role` and delete that pod with `kubectl delete pod -n tenant-academy` and its name. The `admin` access level allows deleting the pods of your tenant. A client that held a connection to that pod at this moment would get `Error: Server closed the connection` from `redis-cli`: the server at the other end has stopped.',
        ),
        bi(
          'Sentinel заметят, что основной экземпляр пропал, и сделают основной бывшую реплику, а оператор переставит на неё метку роли, и Service `rfrm-redis-cache` поведёт к ней. Удалённый под контроллер StatefulSet создаст заново, и тот вернётся репликой. Посмотрите на роли той же командой с `-L redisfailovers-role`.',
          'The Sentinels notice that the primary is gone and promote the former replica, the operator moves the role label to it, and the `rfrm-redis-cache` Service starts pointing there. The StatefulSet controller recreates the deleted pod, and it comes back as a replica. Look at the roles with the same command with `-L redisfailovers-role`.',
        ),
      ],
      goals: [
        {
          id: 'killed',
          text: bi('Под основного экземпляра удалён, основным стал другой экземпляр', 'The primary’s pod is deleted, and another instance became the primary'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy -L redisfailovers-role`, найдите под со значением master и удалите этот под командой `kubectl delete pod -n tenant-academy` с его именем.', 'Type `kubectl get pods -n tenant-academy -L redisfailovers-role`, find the pod with the value master and delete exactly that pod with `kubectl delete pod -n tenant-academy` and the pod’s name.'),
          check: (f) => !!killedPrimary(f.c),
        },
      ],
    },
    {
      id: 'survived',
      title: bi('Ключ после переключения', 'The key after the failover'),
      minutes: '25–30',
      body: [
        bi(
          'Сами, без подсказки команды, убедитесь, что по тому же адресу, что и раньше, теперь отвечает основной экземпляр, и для этого спросите у Redis его роль, как в части «Ключ в кэше», а потом прочитайте ключ `stock:42` с его значением. Цель засчитывается, когда в выводе есть и роль, и значение.',
          'On your own, with no command given, make sure that the same address as before now responds as the primary, asking Redis for its role as in the part “A key in the cache”, and then read the `stock:42` key with its value. The goal counts once the output shows both the role and the value.',
        ),
      ],
      goals: [
        {
          id: 'survived',
          text: bi('После переключения адрес rfrm-redis-cache отвечает как основной экземпляр, и ключ читается', 'After the failover the address `rfrm-redis-cache` responds as the primary, and the key reads'),
          hint: bi('Подключитесь тем же клиентом и с тем же паролем в `REDISCLI_AUTH`, что в части «Ключ в кэше», спросите у Redis его роль и прочитайте ключ. Если ключ пропал, вспомните, на сколько секунд вы его записывали.', 'Connect with the same client and password as in the part “A key in the cache”, ask Redis for its role and read the key. If the key is gone, recall for how many seconds you wrote it.'),
          check: (f) => {
            const at = f.done.get('killed');
            const v = value(f.c);
            if (at === undefined || v === undefined) return false;
            const after = typedAfter(f.c, at, /^redis-cli\b.*rfrm-redis-cache/);
            // INFO replication prints role:master, ROLE prints 1) "master" (Redis 8.4.0 on the stand, workshop-labs-2026-12-24/03-redis-role.txt).
            return after.some((t) => /role:master|^(1\) )?"?master"?\s*$/m.test(t.out)) && after.some((t) => t.out.includes(JSON.stringify(v)));
          },
        },
      ],
    },
  ],
};
