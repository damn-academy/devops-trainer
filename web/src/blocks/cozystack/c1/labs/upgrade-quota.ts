// Lab c1.upgrade-quota «Обновление остановилось из-за квоты» (module 2,
// lesson lab-upgrade-quota). It repeats goldens/1.8.0 transcript 10: a preset
// change of Postgres orders stalls on the chart's pre-upgrade hook Job
// postgres-orders-preflight, whose pod the quota tenant-quota-allocated
// refuses; the learner goes from the application's conditions to the events
// and the quotas, frees quota and sees the HelmRelease retry on its own
// (RetryOnFailure) and become Ready. No tenant level reads HelmReleases or
// Jobs, so the trail goes through the application's conditions and the
// events; only super-admin writes tenants, so academy's super-admin cuts
// teama and the platform team (or the root tenant's super-admin) raises
// academy (review-03-expert-m1-m3). Used limits at the start, as in the
// transcript: orders 2 x 500m, Redis cache 3.25, VM demo 1 = 5.25 of 6.

import { bi, t } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, TENANT_ACADEMY, TENANT_TEAMA, answered, app, choice, ensureAbsent, ensureOrders, ensureSpec, getJson, isTrue, release, untilReady, type ChoiceOption } from './common';
import { kubectlCalls, readsEvents, readsQuota } from '../../labs/cmd';
import { VM_INSTANCE_DEMO } from '../../c0/labs/common';
import { academyQuota, milli } from './own-tenant';

const ID = 'c1.upgrade-quota';
const WHO = 'academy-admin';
const PATCH = `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'`;
const CONDITIONS = `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'`;

/** goldens/1.8.0/yaml/redis-cache.yaml */
const REDIS_CACHE = `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: tenant-academy
spec:
  replicas: 2
  size: 1Gi
  resourcesPreset: t1.nano
`;

/** The disk of the C0 lab vm (goldens/1.8.0/yaml/vm-disk-cirros.yaml); the CDI emulator imports it inside the tab. */
const VM_DISK = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: cirros
  namespace: tenant-academy
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;

const orders = (c: CozyFacts) => app(c, 'Postgres', 'orders');
const isPatch = (x: CozyFacts['typed'][number]) => x.exit === 0 && x.who === WHO && /\b(patch|apply|edit)\b/.test(x.line) && /\borders\b|orders-/.test(x.line) && /patched|configured|edited/.test(x.out);
/**
 * When the learner changed the preset in this lab. The terminal's history
 * spans the earlier labs of the course platform, so this is the last change of
 * orders typed before the goal `patched` was reached (setup brings orders back
 * to t1.micro, so that goal is reached only by a change made in this lab).
 */
const patchedAt = (f: CozyStepFacts) => {
  const reached = f.done.get('patched');
  return reached === undefined ? undefined : f.c.typed.filter((x) => x.at <= reached && isPatch(x)).at(-1)?.at;
};
/** Seconds in an event's LAST SEEN column (`27s`, `8m49s`, `2h`). */
const ageSeconds = (age: string) => [...age.matchAll(/(\d+)([dhms])/g)].reduce((n, [, v, u]) => n + Number(v) * { d: 86400, h: 3600, m: 60, s: 1 }[u as 'd' | 'h' | 'm' | 's'], 0);
/** An event line of the preflight job's quota refusal that was seen after the preset change, not one left from an earlier lab. */
const freshRefusal = (x: CozyFacts['typed'][number], since: number) => x.out.split('\n').some((line) => {
  if (!/postgres-orders-preflight.*exceeded quota: tenant-quota-allocated, requested: limits\.cpu=1/.test(line)) return false;
  const age = /^\s*(\d+[dhms](?:\d+[dhms])?)\s/.exec(line)?.[1];
  return age !== undefined && ageSeconds(age) <= (x.at - since) / 1000 + 5;
});

/**
 * The quota at the moment of the question: on a clean run as in transcript
 * 10 (5250m of 6 used), on a continued platform whatever the learner's
 * orders take (interactives review of C1, 17.12.2026: the numbers differed
 * from the learner's output).
 */
const AT_START = { allocated: 6, allocatedUsed: 5.25, quota: 8, quotaUsed: 5.25, requests: 0.6, requestsUsed: 0.525 };
const q = (f: { c: CozyFacts } | null) => academyQuota(f?.c, AT_START);
/** CPU as kubectl prints a quota: whole cores as a number, the rest in millicores. */
const k = (x: number) => { const r = Math.max(0, Math.round(x * 1000) / 1000); return Number.isInteger(r) ? String(r) : milli(r); };
const m = (x: number) => bi(k(x), k(x));
const LEFT: ChoiceOption[] = [
  {
    text: (f) => m(q(f).allocated - q(f).allocatedUsed),
    right: true,
    why: (f) => {
      const x = q(f), left = k(x.allocated - x.allocatedUsed);
      return bi(
        `В \`tenant-quota-allocated\` лимит ${k(x.allocated)}, занято ${k(x.allocatedUsed)}: база, кэш, машина и всё, что ещё работает в тенанте. Заданию preflight нужен целый процессор, а остаётся ${left}.`,
        `The limit in \`tenant-quota-allocated\` is ${k(x.allocated)}, and ${k(x.allocatedUsed)} are used by the database, the cache, the machine and whatever else runs in the tenant. The preflight job needs a whole CPU, and ${left} is left.`,
      );
    },
  },
  { text: (f) => m(q(f).quota - q(f).quotaUsed), right: false, why: bi('Это остаток в `tenant-quota`. Два процессора из него выданы teama, и поды academy их занять не могут, поэтому квота отказала заданию, хотя здесь места хватает.', 'That is what `tenant-quota` has left. Two CPUs of it are given to teama, and academy’s pods cannot take them, so the quota rejected the job even though there seems to be room here.') },
  { text: (f) => m(q(f).requests - q(f).requestsUsed), right: false, why: bi('Это остаток запросов процессора. Отказ в событии назвал лимиты, `limits.cpu=1`, поэтому сравнивать нужно со строкой LIMIT.', 'That is what is left of CPU requests. The rejection in the event named the limits, `limits.cpu=1`, so compare it with the LIMIT column.') },
];

async function create(p: LabSetup, manifest: string): Promise<void> {
  const r = await p.kubectl(['create', '--save-config', '-f', '-'], manifest);
  if (r.code !== 0 && !/AlreadyExists|already exists/.test(r.stderr)) throw new Error(r.stderr || r.stdout);
}

export const upgradeQuota: CozyLab = {
  id: ID,
  title: bi('Обновление остановилось из-за квоты', 'An upgrade stopped by the quota'),
  intro: bi(
    'Команде «Заказы» нужен более быстрый экземпляр базы, а в квоте тенанта почти нет запаса. Вы смените пресет базы orders, увидите, что обновление стоит, пройдёте от условий приложения к событиям и квотам тенанта, найдёте причину и освободите квоту так, чтобы обновление прошло само.',
    'The Orders team needs a faster database instance, while the tenant’s quota has almost no headroom. You will change the preset of the database orders, see that the upgrade is stuck, go from the application’s conditions to the events and the tenant’s quotas, find the cause and free quota so that the upgrade goes through on its own.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY, TENANT_TEAMA, POSTGRES_ORDERS],
  async setup(p) {
    // The start of transcript 10: academy 8 CPUs, teama 2, orders on t1.micro, Redis cache and a VM, nothing else.
    // A second run comes after the learner's own fix (orders on t1.small, teama cut, academy raised, the cache
    // shrunk or the machine halted): academy's own applications go back first, and teama gets its 2 CPUs only
    // once academy has room for them (personas C1 round 2, 18.12.2026: the tenant webhook refused teama with
    // «exceeds the remaining cpu quota», and a halted machine kept the preparation waiting).
    await ensureSpec(p, 'tenants', 'academy', (s) => String(s.resourceQuotas?.cpu) !== '8', JSON.stringify({ spec: { resourceQuotas: { cpu: '8', memory: '16Gi', storage: '60Gi' } } }), 'tenant-root');
    await ensureAbsent(p, 'postgreses', 'reports');
    await ensureAbsent(p, 'postgreses', 'audit');
    await ensureOrders(p);
    if (await ensureSpec(p, 'postgreses', 'orders', (s) => s.resourcesPreset !== 't1.micro' || !!s.resources, JSON.stringify({ spec: { resourcesPreset: 't1.micro', resources: null } }))) {
      await p.until(t(bi('база orders возвращается на пресет t1.micro', 'the database orders goes back to the preset t1.micro')), async () => {
        const hr = await getJson(p, 'hr', '-n', NS, 'postgres-orders');
        return (hr?.status?.conditions ?? []).some((c: { type: string; status: string; message?: string }) => c.type === 'Ready' && c.status === 'True' && /upgrade succeeded/.test(c.message ?? ''));
      });
    }
    await untilReady(p, 'postgreses', 'orders');
    await create(p, REDIS_CACHE);
    await ensureSpec(p, 'redises', 'cache', (s) => Number(s.replicas) !== 2 || s.resourcesPreset !== 't1.nano', JSON.stringify({ spec: { replicas: 2, resourcesPreset: 't1.nano' } }));
    await create(p, VM_DISK);
    await create(p, VM_INSTANCE_DEMO);
    await ensureSpec(p, 'vminstances', 'demo', (s) => s.runStrategy !== 'Always', JSON.stringify({ spec: { runStrategy: 'Always' } }));
    // A machine stopped with `virtctl stop` keeps its order as it was, and its VirtualMachine Halted: start it, as `virtctl start` does.
    const vm = await getJson(p, 'virtualmachines.kubevirt.io', '-n', NS, 'vm-instance-demo');
    if (vm && vm.spec?.runStrategy !== 'Always') await p.kubectl(['patch', 'virtualmachines.kubevirt.io', '-n', NS, 'vm-instance-demo', '--type=merge', '-p', '{"spec":{"runStrategy":"Always"}}']);
    await untilReady(p, 'redises', 'cache');
    await untilReady(p, 'vminstances', 'demo', NS, 600_000);
    const teama = await getJson(p, 'tenants.apps.cozystack.io', '-n', NS, 'teama');
    if (String(teama?.spec?.resourceQuotas?.cpu) !== '2') {
      let refusal = '';
      await p.until(t(bi('дочерний тенант teama получает обратно 2 процессора', 'child tenant teama gets its 2 CPUs back')), async () => {
        const r = await p.kubectl(['patch', 'tenants.apps.cozystack.io', '-n', NS, 'teama', '--type=merge', '-p', JSON.stringify({ spec: { resourceQuotas: { cpu: '2', memory: '4Gi' } } })]);
        refusal = r.stderr || r.stdout;
        return r.code === 0;
      }, 300_000).catch(() => {
        throw new Error(t(bi(
          `В квоте тенанта academy не хватает места, чтобы вернуть тенанту teama 2 процессора: ${refusal.trim()} Нажмите «Начать с чистой платформы», и лабораторная начнётся заново.`,
          `The academy tenant’s quota has no room to give the teama tenant its 2 CPUs back: ${refusal.trim()} Press “Start from a clean platform”, and the lab starts again.`,
        )));
      });
    }
    // The quota academy keeps for its own pods follows teama's grant a moment later (tenant.ts): the lab starts from 6 CPUs.
    await p.until(t(bi('квота academy для своих подов возвращается к 6 процессорам', 'academy’s quota for its own pods goes back to 6 CPUs')), async () =>
      (await p.kubectl(['get', 'resourcequota', 'tenant-quota-allocated', '-n', NS, '-o', 'jsonpath={.status.hard.limits\\.cpu}'])).stdout.trim() === '6', 300_000);
  },
  sample: {
    command: 'kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight | tail -1',
    // The lab starts from 5250m used (no bucket UI, unlike transcript 10, where it took 500m more).
    output: '27s   Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5250m, limited: limits.cpu=6',
  },
  parts: [
    {
      id: 'patch',
      title: bi('Смена пресета', 'The preset change'),
      minutes: '0–5',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. В тенанте работают база `orders` на пресете `t1.micro`, кэш Redis `cache` и машина `demo`, а дочернему тенанту teama выдано 2 процессора. Поменяйте пресет базы на `t1.small`. Это правка одного поля, и для неё хватит команды `' + PATCH + '`.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. The tenant runs the database `orders` on the `t1.micro` preset, the Redis cache `cache` and the machine `demo`, and the child tenant teama has 2 CPUs. Change the database’s preset to `t1.small`. It is a change of one field, and `' + PATCH + '` is enough for it.',
        ),
      ],
      goals: [
        {
          id: 'patched',
          text: bi('Пресет базы orders сменён на t1.small', 'The preset of `orders` is changed to t1.small'),
          hint: bi('Наберите `' + PATCH + '`.', 'Type `' + PATCH + '`.'),
          check: (f) => orders(f.c)?.spec.resourcesPreset === 't1.small' && f.c.typed.some(isPatch),
        },
      ],
    },
    {
      id: 'stuck',
      title: bi('Обновление стоит', 'The upgrade is stuck'),
      minutes: '5–12',
      body: [
        bi(
          'Посмотрите на приложение командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders`: READY стоит в Unknown, хотя WORKLOADS по-прежнему True. Чем занят контроллер, видно в условиях приложения. Объект HelmRelease администратору тенанта не виден, но cozystack-api переносит его условия в статус приложения, и их можно прочитать командой `' + CONDITIONS + '`. Через пару минут условие Ready всё ещё говорит, что идёт обновление, а поды базы командой `kubectl get pods -n tenant-academy` те же, что были до правки. Условие Released при этом может показывать True и UpgradeSucceeded: оно говорит о прошлом удачном обновлении, а не о вашей правке. Если вы проходили курс по порядку, это обновление сделала подготовка лабораторной, когда вернула базу на пресет `t1.micro`.',
          'Look at the application with `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders`: READY is Unknown, while WORKLOADS is still True. What the controller is busy with shows in the application’s conditions. A tenant administrator does not see the HelmRelease object, but cozystack-api carries its conditions over into the application’s status, and they can be read with `' + CONDITIONS + '`. A couple of minutes later the Ready condition still says an upgrade is running, while `kubectl get pods -n tenant-academy` shows the same database pods as before the change. The Released condition may show True and UpgradeSucceeded meanwhile: it speaks of the last successful upgrade, not of your change. If you took the course in order, that upgrade was made by the lab’s preparation when it brought the database back to the preset `t1.micro`.',
        ),
      ],
      goals: [
        {
          id: 'stuck',
          text: bi('Найдено, что обновление базы не идёт', 'You found that the database upgrade is not moving'),
          hint: bi('Наберите `' + CONDITIONS + '` и найдите условие Ready.', 'Type `' + CONDITIONS + '` and find the Ready condition.'),
          check: (f) => {
            const at = patchedAt(f);
            return at !== undefined && f.c.typed.some((x) => x.at > at && x.who === WHO && /Running 'upgrade' action/.test(x.out));
          },
        },
      ],
    },
    {
      id: 'cause',
      title: bi('Причина в событиях', 'The cause in the events'),
      minutes: '12–20',
      body: [
        bi(
          'Обновление ждёт задания, и задания тоже скрыты от администратора тенанта, зато события пространства имён видны. Найдите отказы создать под командой `kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp`: она сортирует события по времени, и свежие оказываются внизу списка, а строки выше могут остаться от прошлых лабораторных, например отказы базы `reports`. Прочитайте, какое задание не может создать свой под, какая квота его не пропускает и сколько процессора просит под. Затем выведите квоты тенанта командой `kubectl get resourcequota -n tenant-academy` и сравните запрос с остатком в обеих строках. Строк две, потому что academy выдала часть своей квоты дочернему тенанту teama: `tenant-quota` описывает всю квоту academy, а `tenant-quota-allocated` — её без доли teama, то есть то, что остаётся подам самой academy.',
          'The upgrade is waiting for a job, and jobs are hidden from the tenant administrator too, but the namespace’s events are visible. Find the events where creating a pod was rejected with `kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp`: it sorts the events by time, so the newest are at the bottom of the list, while the lines above may be left from earlier labs, such as the rejections of the `reports` database. Read which job cannot create its pod, which quota keeps the pod out and how much CPU the pod asks for. Then list the tenant’s quotas with `kubectl get resourcequota -n tenant-academy` and compare the request with what is left in both lines. There are two lines because academy has given part of its quota to the child tenant teama: `tenant-quota` describes all of academy’s quota, and `tenant-quota-allocated` describes it without teama’s share, that is, what is left for academy’s own pods.',
        ),
        choice(`${ID}/left`, bi('Сколько лимитов процессора осталось для подов academy?', 'How much CPU limit is left for academy’s pods?'), LEFT),
      ],
      goals: [
        {
          id: 'read-event',
          text: bi('Прочитан отказ задания preflight', 'You read the rejection of the preflight job'),
          hint: bi('Наберите `kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp` и смотрите на нижние строки.', 'Type `kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp` and look at the bottom lines.'),
          check: (f) => {
            const at = patchedAt(f);
            return at !== undefined && f.c.typed.some((x) => x.at > at && x.exit === 0 && x.who === WHO && kubectlCalls(x.line).some(readsEvents) && freshRefusal(x, at));
          },
        },
        {
          id: 'read-quota',
          text: bi('Найдено, сколько лимитов процессора осталось для подов academy', 'You found how much CPU limit is left for academy’s pods'),
          hint: bi('Наберите `kubectl get resourcequota -n tenant-academy` и ответьте на вопрос под текстом шага.', 'Type `kubectl get resourcequota -n tenant-academy` and answer the question below the step’s text.'),
          check: (f) => {
            const at = patchedAt(f);
            return at !== undefined && f.c.typed.some((x) => x.at > at && x.exit === 0 && kubectlCalls(x.line).some(readsQuota) && x.out.includes('tenant-quota-allocated')) && answered(`${ID}/left`);
          },
        },
      ],
    },
    {
      id: 'free',
      title: bi('Освободить квоту', 'Free the quota'),
      minutes: '20–32',
      body: [
        bi(
          'Эту задачу решите сами, без готовой команды. Сделайте так, чтобы обновление прошло и база `orders` стала Ready на пресете `t1.small`, не удаляя её и не возвращая прежний пресет. Квоту тенанта меняет только уровень `super-admin`. Уменьшить квоту дочернего тенанта teama может суперадминистратор academy, а увеличить квоту самой academy может платформенная команда. Обе роли есть в списке «Работать как» над терминалом. Администратор academy и сам может освободить место, если уменьшит или удалит другое приложение тенанта. Помните, что выросшие экземпляры займут ещё один процессор, а после обновления чарт запускает ещё одно задание с лимитом в один процессор.',
          'Solve this task yourself, with no command given. Make the upgrade go through so that the `orders` database becomes Ready on the `t1.small` preset, without deleting it and without going back to the old preset. Only the `super-admin` access level changes a tenant’s quota. Academy’s super-admin can cut the quota of the child tenant teama, and the platform team can raise the quota of academy itself. Both roles are in the “Act as” list above the terminal. Academy’s administrator can also free room alone, by shrinking or deleting another application of the tenant. Remember that the grown instances take one more CPU, and after the upgrade the chart runs one more job with a limit of one CPU.',
        ),
      ],
      goals: [
        {
          id: 'upgraded',
          text: bi('База orders обновлена до t1.small и снова в состоянии Ready', 'The `orders` database is upgraded to t1.small and Ready'),
          hint: bi('Посчитайте: выросшие экземпляры займут ещё один процессор, и заданию после обновления нужен ещё один. Повторять обновление руками не нужно, потому что контроллер сам пробует снова.', 'Count: the grown instances take one more CPU, and the job after the upgrade needs one more. There is no need to retry the upgrade by hand: the controller tries again on its own.'),
          answer: bi('Выберите в списке «Работать как» администратора платформы и наберите `kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"10","memory":"16Gi","storage":"60Gi"}}}\'`.', 'Pick the platform administrator in the “Act as” list and type `kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"10","memory":"16Gi","storage":"60Gi"}}}\'`.'),
          check: (f) => {
            const a = orders(f.c);
            const hr = release(f.c, 'postgres-orders');
            const deleted = f.c.typed.some((x) => /\bdelete\b.*\b(postgres|postgreses|pg)\b.*\borders\b/.test(x.line));
            return f.done.has('read-event') && !!a && !deleted && a.spec.resourcesPreset === 't1.small' && isTrue(a) && isTrue(a, 'workloadsReady')
              && hr?.ready?.status === 'True' && /upgrade succeeded/.test(hr.ready.message ?? '');
          },
        },
      ],
    },
  ],
};
