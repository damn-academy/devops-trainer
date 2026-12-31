// Lab c2.quota-tickets «Обращения по квотам» (module 3, lesson
// cozystack-platform-operator.lab-quota-tickets; C2-DESIGN «Модуль 3»). The
// tree of module 2 and three tickets, as the super-admin of vellum:
// - Analytics cannot upgrade its Postgres reports: the preset change stalls on
//   the chart's pre-upgrade Job postgres-reports-preflight, whose pod the quota
//   tenant-quota refuses (transcripts/10-change-and-events.txt; C1 lab
//   c1.upgrade-quota). Three t1.micro instances take 1500m of analytics' 2 CPU,
//   the job asks for limits.cpu=1 (cozy-lib _resourcepresets.tpl: t1.micro
//   500m, t1.small 1).
// - Nordline's disk does not load: the CDI importer pod (limits 750m, 600M;
//   kubevirt.ts, CDI v1.66.1) is refused with ErrExceededQuota because the
//   Postgres shop (two t1.medium instances, 4 CPU) fills Nordline's pool
//   tenant-quota-allocated of 6 − 2 = 4 (stand-luks-2026-12-24/06).
// - Orders' child tenant for a test environment is refused by cozystack-api:
//   «requested 4 exceeds the remaining "cpu" quota of 3 …» (the Postgres orders
//   takes 1 CPU of 4; stand-c2-2026-12-24/01, quota.go:120–194).
// Each is closed by state: reports Ready on t1.small, the DataVolume Succeeded
// 100.0%, the tenant created; no child is left holding more than its parent.
// Wrong paths: raising vellum's own quota in tenant-root (forbidden: the
// Tenant vellum lives in its parent's namespace); deleting and re-ordering
// Analytics' database (its data is lost, and the HelmRelease retries the
// upgrade by itself once the quota has room).

import { bi, t } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlCalls, kubectlTyped, readsEvents, readsResource } from '../../labs/cmd';
import { ANALYTICS_NS, NORDLINE, ORDERS_NS, POSTGRES_ORDERS, TREE_FULL, appIn, clearLeftovers, cores, createMissing, getJson, noticeCleared, ready, untilAppReady } from './vellum';

const ID = 'c2.quota-tickets';

/**
 * Analytics' database. The user and the database matter: the chart renders its pre-upgrade hook
 * postgres-<app>-preflight only for a release with users or databases (templates/hooks/preflight-job.yaml,
 * `if and .Release.IsUpgrade (not .Values.bootstrap.enabled) (or .Values.users .Values.databases)`).
 */
export const POSTGRES_REPORTS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: ${ANALYTICS_NS}
spec:
  replicas: 3
  size: 1Gi
  resourcesPreset: t1.micro
  users:
    analyst: {}
  databases:
    reports:
      roles:
        readonly:
        - analyst
`;

/** Nordline's shop database: two t1.medium instances, 4 CPU, the whole pool Nordline keeps for itself. */
export const POSTGRES_SHOP = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: shop
  namespace: ${NORDLINE}
spec:
  replicas: 2
  size: 1Gi
  resourcesPreset: t1.medium
`;

/** The disk of Nordline's machine legacy (the image of the C0 lab vm, goldens/1.8.0/yaml/vm-disk-cirros.yaml). */
export const VMDISK_LEGACY = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: legacy
  namespace: ${NORDLINE}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;

const STAND = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: stand
  namespace: tenant-vellum-orders
spec:
  resourceQuotas:
    cpu: "4"
    memory: 4Gi
    storage: 20Gi
`;

const typedIn = (c: CozyFacts, ns: string, out: RegExp) => kubectlTyped(c, (k) => (k.ns === ns || k.flags.has('all-namespaces')) && (readsEvents(k) || k.verb === 'describe' || readsResource(k, ['dv', 'datavolume', 'datavolumes', 'datavolumes.cdi.kubevirt.io', 'postgreses', 'postgres', 'postgreses.apps.cozystack.io', 'vmdisks', 'vmdisk', 'vmdisks.apps.cozystack.io', 'pvc', 'persistentvolumeclaims'])), [out]).length > 0;
/** The learner deleted the database reports of Analytics. */
const deletedReports = (c: CozyFacts) => c.typed.some((x) => x.exit === 0 && kubectlCalls(x.line).some((k) => k.verb === 'delete' && /postgres/.test(k.args[0] ?? '') && k.args.some((a) => a === 'reports' || a.endsWith('/reports'))));
/** The learner tried to raise vellum's own quota (its Tenant in tenant-root). */
const raisedVellum = (c: CozyFacts) => c.typed.some((x) => x.who === 'vellum-super-admin' && /tenant-root/.test(x.line) && /\bvellum\b/.test(x.line) && /forbidden/i.test(x.out));
/** Every child holds at most what its parent allows (no parent shrunk below its children). */
const fair = (c: CozyFacts) => c.tenants.filter((x) => x.namespace.startsWith('tenant-vellum')).every((parent) => {
  const kids = c.tenants.filter((k) => k.parentNs === parent.namespace);
  return !kids.length || !parent.quotas.cpu || kids.reduce((n, k) => n + (cores(k.quotas.cpu) || 0), 0) <= cores(parent.quotas.cpu);
});

const wrongPath = (f: CozyStepFacts) => {
  if (deletedReports(f.c)) return bi('Удалив базу `reports`, вы удалили и данные «Аналитики». Пересоздавать базу не нужно было: HelmRelease сам повторит обновление, как только у задания preflight будет место в квоте. Квоту «Аналитики» вы можете увеличить из пула `vellum`.', 'By deleting the database `reports` you deleted Analytics’ data too. There was no need to recreate the database: the HelmRelease retries the upgrade by itself as soon as the preflight job has room in the quota. You can raise Analytics’ quota from the pool of `vellum`.');
  if (raisedVellum(f.c)) return bi('Квоту `vellum` задаёт объект Tenant в пространстве имён `tenant-root`, и меняют его в роли администратора кластера, а у суперадминистратора `vellum` прав на него нет. Раздавайте то, что осталось в пуле `vellum`: его показывает `kubectl get resourcequota -n tenant-vellum`.', 'The quota of `vellum` is set by the Tenant object in the namespace `tenant-root`, which is changed in the cluster administrator role, while the `vellum` super-admin has no permission to change it. Hand out what is left in the pool of `vellum`: `kubectl get resourcequota -n tenant-vellum` shows it.');
  return undefined;
};

/** The databases the tickets must not touch: Orders' orders (one instance) and Nordline's shop (two t1.medium), Ready. */
const ordersKept = (c: CozyFacts) => ready(appIn(c, 'Postgres', 'orders', ORDERS_NS));
const shopKept = (c: CozyFacts) => { const a = appIn(c, 'Postgres', 'shop', NORDLINE); return ready(a) && a!.spec.resourcesPreset === 't1.medium' && Number(a!.spec.replicas) === 2; };
/** Nordline's CPU quota once the ticket is closed: the 6 the setup leaves plus the one CPU the account manager agreed on. */
const NORDLINE_AGREED = 7;
const quotaOf = (c: CozyFacts, ns: string) => cores(c.tenants.find((x) => x.namespace === ns)?.quotas.cpu);

const reportsUpgraded = (c: CozyFacts) => {
  const a = appIn(c, 'Postgres', 'reports', ANALYTICS_NS);
  const r = c.releases.find((x) => x.ns === ANALYTICS_NS && x.name === 'postgres-reports');
  return ready(a) && a!.spec.resourcesPreset === 't1.small' && r?.ready?.status === 'True' && /upgrade succeeded/i.test(r.ready.message ?? '');
};
const diskLoaded = (c: CozyFacts) => c.dataVolumes.some((d) => d.ns === NORDLINE && d.name === 'vm-disk-legacy' && d.phase === 'Succeeded' && d.progress === '100.0%');

export const quotaTickets: CozyLab = {
  id: ID,
  title: bi('Обращения по квотам', 'Quota tickets'),
  intro: bi(
    'В очереди три обращения: у «Аналитики» не обновляется Postgres, у Nordline не загружается диск машины, а «Заказам» не дают создать тенант для стенда. Вы находите место отказа в каждом и закрываете обращение, не выдав никому больше, чем осталось у его родителя.',
    'Three tickets wait in the queue: Analytics cannot upgrade its Postgres, Nordline’s machine disk never finishes importing, and the Orders team cannot create a tenant for a test environment. You find the place of refusal in each and close the ticket without giving anyone more than its parent has left.',
  ),
  identity: 'vellum-super-admin',
  panel: 'terminal',
  prepare: [...TREE_FULL, POSTGRES_ORDERS],
  files: { 'stand.yaml': STAND },
  async setup(s) {
    // The tickets as they arrived: each is set up only while its goal is not reached, so a reopened lab keeps the learner's fix.
    // The chart's post-install job postgres-<app>-init-job asks for limits.cpu=1 as the preflight job
    // does (_postgresjobs.tpl), so each database is installed while its tenant has a CPU of room and
    // the tenant's quota is set back afterwards: then the instances fill it and the next job is refused.
    const quota = (tenant: string, cpu: string) => s.kubectl(['patch', 'tenants.apps.cozystack.io', '-n', 'tenant-vellum', tenant, '--type=merge', '-p', JSON.stringify({ spec: { resourceQuotas: { cpu } } })]);
    // What later labs left in the three tenants of the tickets (the machines web and jobs of module 10, the
    // database shop of one t1.micro instance and the machine legacy of module 6, the cluster of module 9) takes the
    // room the refusals are built on: the lab did not start after module 10 (review round 30.12.2026, Н-3). Each
    // ticket not solved yet keeps only its own objects; the disk legacy is kept only while it is still refused.
    const gone: string[] = [];
    if (!s.reached.includes('reports-upgraded')) gone.push(...await clearLeftovers(s, ANALYTICS_NS, (kind, o) => kind === 'Postgres' && o.metadata.name === 'reports'));
    if (!s.reached.includes('disk-loaded')) {
      const dv = await getJson(s, 'datavolumes.cdi.kubevirt.io', '-n', NORDLINE, 'vm-disk-legacy');
      gone.push(...await clearLeftovers(s, NORDLINE, (kind, o) => (kind === 'Postgres' && o.metadata.name === 'shop' && o.spec?.resourcesPreset === 't1.medium' && Number(o.spec?.replicas) === 2)
        || (kind === 'VMDisk' && o.metadata.name === 'legacy' && !!dv && dv.status?.phase !== 'Succeeded')));
    }
    if (!s.reached.includes('stand-created')) gone.push(...await clearLeftovers(s, ORDERS_NS, (kind, o) => kind === 'Postgres' && o.metadata.name === 'orders'));
    noticeCleared(s, gone);
    if (!s.reached.includes('reports-upgraded')) {
      const reports = await getJson(s, 'postgreses.apps.cozystack.io', '-n', ANALYTICS_NS, 'reports');
      if (reports?.spec?.resourcesPreset !== 't1.small') {
        if (!reports) { await quota('analytics', '3'); await createMissing(s, POSTGRES_REPORTS); }
        await untilAppReady(s, 'postgreses', 'reports', ANALYTICS_NS, 600_000);
        await quota('analytics', '2');
        // The preset change must meet the reduced quota, not the room left for the install.
        await s.until(t(bi('квота analytics уменьшена до 2\u00a0процессоров', 'the quota of analytics is down to 2 CPUs')), async () => cores((await getJson(s, 'resourcequotas', '-n', ANALYTICS_NS, 'tenant-quota'))?.spec?.hard?.['limits.cpu']) === 2, 300_000);
        // The team's own upgrade, which stops on the quota (transcript 10).
        await s.kubectl(['patch', 'postgreses.apps.cozystack.io', '-n', ANALYTICS_NS, 'reports', '--type=merge', '-p', '{"spec":{"resourcesPreset":"t1.small"}}']);
      }
    }
    if (!s.reached.includes('disk-loaded')) {
      if (!(await getJson(s, 'postgreses.apps.cozystack.io', '-n', NORDLINE, 'shop'))) { await quota('nordline', '7'); await createMissing(s, POSTGRES_SHOP); }
      await untilAppReady(s, 'postgreses', 'shop', NORDLINE, 600_000);
      if (!(await getJson(s, 'vmdisks.apps.cozystack.io', '-n', NORDLINE, 'legacy'))) {
        await quota('nordline', '6');
        // ПРА-2/1: the importer must meet the reduced pool (6 − 2 for dev = 4, all of it taken by shop),
        // not the room left for shop's install, or the ticket closes itself before the learner's first command.
        await s.until(t(bi('пул nordline уменьшен до 4\u00a0процессоров', 'the pool of nordline is down to 4 CPUs')), async () => cores((await getJson(s, 'resourcequotas', '-n', NORDLINE, 'tenant-quota-allocated'))?.spec?.hard?.['limits.cpu']) === 4, 300_000);
        await createMissing(s, VMDISK_LEGACY);
        await s.until(t(bi('квота отказывает загрузчику диска `legacy`', 'the quota refuses the importer of the `legacy` disk')), async () => ((await getJson(s, 'events', '-n', NORDLINE))?.items ?? []).some((e: { reason?: string }) => e.reason === 'ErrExceededQuota'), 600_000);
      }
    }
    s.say(t(bi('обращения готовы', 'the tickets are ready')));
  },
  // stand-luks-2026-12-24/06: the Warning events of the namespace, which a tenant role may read.
  sample: {
    command: "kubectl get events -n tenant-cozystand-academy-teama --field-selector type=Warning -o custom-columns=LAST:.lastTimestamp,COUNT:.count,REASON:.reason,KIND:.involvedObject.kind,NAME:.involvedObject.name,MESSAGE:.message",
    output: "LAST                   COUNT   REASON               KIND                    NAME                                         MESSAGE\n2026-12-24T07:30:02Z   1       ProvisioningFailed   PersistentVolumeClaim   prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7   Error saving claim: Operation cannot be fulfilled on persistentvolumeclaims \"prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7\": the object has been modified; please apply your changes to the latest version and try again\n2026-12-24T07:30:16Z   16      ErrExceededQuota     PersistentVolumeClaim   prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7   Error starting pod 'importer-prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7': For more information, request access to cdi-deploy logs from your sysadmin\n2026-12-24T07:30:02Z   1       ProvisioningFailed   PersistentVolumeClaim   vm-disk-cirros                               [prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7] : Error saving claim: Operation cannot be fulfilled on persistentvolumeclaims \"prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7\": the object has been modified; please apply your changes to the latest version and try again\n2026-12-24T07:30:02Z   1       ErrExceededQuota     PersistentVolumeClaim   vm-disk-cirros                               [prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7] : Error starting pod 'importer-prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7': For more information, request access to cdi-deploy logs from your sysadmin\n2026-12-24T07:30:08Z   10      importFailed         PersistentVolumeClaim   vm-disk-cirros                               import into vm-disk-cirros failed",
  },

  parts: [
    {
      id: 'analytics',
      title: bi('«Аналитика» не может обновить базу', 'Analytics cannot upgrade its database'),
      minutes: '0–15',
      body: [
        bi(
          'Дерево «Веллума» из прошлого модуля уже построено, и вы работаете его суперадминистратором. «Аналитика» пишет: «Сменили пресет базы `reports` на `t1.small` полчаса назад, а база так и работает на старом». Найдите, где обновление остановилось. Начните с условий приложения: `kubectl get postgreses.apps.cozystack.io -n tenant-vellum-analytics reports -o yaml`, затем прочтите события пространства имён `tenant-vellum-analytics` и квоты тенанта. Закройте обращение так, чтобы база стала Ready уже на новом пресете. После проверки preflight чарт запускает ещё задание `postgres-reports-init-job` с тем же запросом в один процессор, поэтому запас в квоте нужен и для него. Увеличить собственную квоту вы не можете, но можете выделить «Аналитике» часть того, что осталось в пуле `vellum`.',
          'Vellum’s tree from the previous module is already built, and you work as the `vellum` super-admin. Analytics writes: “We changed the preset of the database `reports` to `t1.small` half an hour ago, and the database still runs on the old one.” Find where the upgrade stopped. Start with the application’s conditions: `kubectl get postgreses.apps.cozystack.io -n tenant-vellum-analytics reports -o yaml`, then read the events of the namespace `tenant-vellum-analytics` and the tenant’s quotas. Close the ticket so that the database is Ready on the new preset. After the preflight check the chart runs one more job, `postgres-reports-init-job`, with the same request of one CPU, so the quota needs room for it as well. You cannot raise your own quota, but you can give Analytics some of what is left in the pool of `vellum`.',
        ),
      ],
      goals: [
        {
          id: 'reports-found',
          text: bi('Найдено, что квота отказала заданию preflight', 'You found that the quota refused the preflight job'),
          hint: bi('Наберите `kubectl get events -n tenant-vellum-analytics --sort-by=.lastTimestamp` и найдите событие о задании `postgres-reports-preflight`.', 'Type `kubectl get events -n tenant-vellum-analytics --sort-by=.lastTimestamp` and find the event about the job `postgres-reports-preflight`.'),
          why: wrongPath,
          check: (f) => typedIn(f.c, ANALYTICS_NS, /preflight[\s\S]*exceeded quota|exceeded quota[\s\S]*preflight/),
        },
        {
          id: 'reports-upgraded',
          text: bi('База `reports` готова на пресете `t1.small`', 'The database `reports` is ready on the preset t1.small'),
          hint: bi('Посмотрите, сколько процессоров осталось в пуле `vellum`, и увеличьте квоту `analytics` правкой объекта Tenant `analytics` в пространстве имён `tenant-vellum`. После этого HelmRelease сам повторит обновление.', 'See how many CPUs are left in the pool of `vellum` and raise the quota of `analytics` by editing the Tenant object `analytics` in the namespace `tenant-vellum`. The HelmRelease then repeats the upgrade by itself.'),
          answer: bi('Наберите `kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"4"}}}\'`.', 'Type `kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"4"}}}\'`.'),
          why: (f) => wrongPath(f) ?? (!reportsUpgraded(f.c) && quotaOf(f.c, ANALYTICS_NS) === 3
            // ПРА-9/1: three t1.small instances take the 3 CPU, and the chart's post-upgrade job postgres-reports-init-job asks for one more (_postgresjobs.tpl).
            ? bi('Квоты в 3\u00a0процессора хватает трём экземплярам `t1.small`, но после проверки preflight чарт запускает ещё задание `postgres-reports-init-job` с тем же запросом в один процессор, и квота отказывает уже ему. Прочтите события `tenant-vellum-analytics`: в квоте нужен запас и на это задание.', 'A quota of 3\u00a0CPUs fits three `t1.small` instances, but after the preflight check the chart runs one more job, `postgres-reports-init-job`, with the same request of one CPU, and now the quota refuses that one. Read the events of `tenant-vellum-analytics`: the quota needs room for this job as well.')
            : undefined),
          check: (f) => !deletedReports(f.c) && reportsUpgraded(f.c),
        },
      ],
    },
    {
      id: 'disk',
      title: bi('У Nordline не загружается диск', 'Nordline’s disk never finishes importing'),
      minutes: '15–30',
      body: [
        bi(
          'Суперадминистратор Nordline пишет: «Заказали диск `legacy` для машины, он уже десять минут не загружается». Образ диска в том загружает CDI: он создаёт DataVolume `vm-disk-legacy`, заявку на том и под загрузчика `importer-…`. Роли тенанта не дают читать сами DataVolume, зато события пространства имён `tenant-vellum-nordline` вам видны, и CDI пишет туда о каждой неудачной попытке. Прочтите эти события, найдите, кто и почему не дал загрузчику запуститься, и закройте обращение так, чтобы диск загрузился до конца. Квоту клиента увеличивают только по решению владельца пула: менеджер Nordline в «Веллуме» уже согласовал с клиентом ещё один процессор по договору.',
          'Nordline’s super-admin writes: “We ordered the disk `legacy` for a machine, and it has not loaded for ten minutes.” CDI loads the disk image into the volume: it creates the DataVolume `vm-disk-legacy`, a claim for the volume and the importer pod `importer-…`. The tenant roles do not let you read DataVolumes themselves, but you can read the events of the namespace `tenant-vellum-nordline`, and CDI records every failed attempt there. Read those events, find who kept the importer from starting and why, and close the ticket so that the disk loads completely. A customer’s quota is raised only by the decision of the pool’s owner: Nordline’s account manager at Vellum has already agreed on one more CPU with the customer under the contract.',
        ),
      ],
      goals: [
        {
          id: 'disk-found',
          text: bi('Найден отказ квоты загрузчику диска', 'The quota’s refusal of the disk importer is found'),
          hint: bi('Наберите `kubectl get events -n tenant-vellum-nordline --sort-by=.lastTimestamp` и найдите предупреждение с причиной `ErrExceededQuota`.', 'Type `kubectl get events -n tenant-vellum-nordline --sort-by=.lastTimestamp` and find the warning with the reason `ErrExceededQuota`.'),
          why: wrongPath,
          check: (f) => typedIn(f.c, NORDLINE, /ErrExceededQuota|exceeded quota/),
        },
        {
          id: 'disk-loaded',
          text: bi('Диск `legacy` загрузился: Succeeded 100.0%', 'The disk `legacy` has loaded: Succeeded 100.0%'),
          hint: bi('Пул Nordline для его собственных подов — `tenant-quota-allocated` в `tenant-vellum-nordline`. Его целиком занимает база `shop`. Квота клиента ограничена договором, и увеличивают её только по решению владельца пула `vellum`; менеджер уже согласовал с Nordline ещё один процессор. Выдайте его из пула `vellum`, и загрузчик запустится при следующей попытке CDI.', 'Nordline’s pool for its own pods is `tenant-quota-allocated` in `tenant-vellum-nordline`. The database `shop` takes all of it. A customer’s quota is a limit of its contract, and only the owner of the `vellum` pool can decide to raise it; the account manager has already agreed on one more CPU with Nordline. Give it from the pool of `vellum`, and the importer starts on CDI’s next try.'),
          why: (f) => wrongPath(f) ?? (!shopKept(f.c)
            ? bi('База `shop` — рабочая база клиента. Квоту освобождают из пула `vellum`, а не уменьшением или удалением приложений клиента: верните `shop` на два экземпляра `t1.medium`.', 'The database `shop` is the customer’s working database. The quota comes from the pool of `vellum`, not from shrinking or deleting the customer’s applications: put `shop` back on two `t1.medium` instances.')
            : quotaOf(f.c, NORDLINE) > NORDLINE_AGREED
              ? bi(`Менеджер согласовал с Nordline один процессор, то есть квоту ${NORDLINE_AGREED}, а у Nordline сейчас ${quotaOf(f.c, NORDLINE)}. Лишние процессоры клиент получил без договора: верните квоте значение ${NORDLINE_AGREED}.`, `The account manager agreed on one CPU with Nordline, that is a quota of ${NORDLINE_AGREED}, and Nordline now has ${quotaOf(f.c, NORDLINE)}. The customer got the extra CPUs without a contract: set the quota back to ${NORDLINE_AGREED}.`)
              : undefined),
          // Persona p32 Нино (31.12.2026): six CPUs instead of the agreed one counted; the quota must be the agreed 6 + 1.
          check: (f) => diskLoaded(f.c) && shopKept(f.c) && quotaOf(f.c, NORDLINE) === NORDLINE_AGREED,
        },
      ],
    },
    {
      id: 'stand',
      title: bi('«Заказам» нужен стенд', 'The Orders team needs a test environment'),
      minutes: '30–45',
      body: [
        bi(
          '«Заказы» просят дочерний тенант `stand` на 4 процессора и пишут, что их заказ отклонён. Заказ лежит в файле `stand.yaml`. Примените его, прочтите отказ и разберите три слагаемых, которые он называет. Затем закройте обращение: тенант `stand` должен быть создан, а квота «Заказов» не должна стать больше, чем осталось у `vellum`.',
          'The Orders team asks for a child tenant `stand` with 4 CPUs and writes that its order was refused. The order is in the file `stand.yaml`. Apply it, read the refusal and work out the three terms it names. Then close the ticket: the tenant `stand` must be created, and the quota of the Orders team must not grow beyond what `vellum` has left.',
        ),
      ],
      goals: [
        {
          id: 'stand-refused',
          text: bi('Прочитан отказ cozystack-api', 'The refusal of cozystack-api is read'),
          hint: bi('Наберите `kubectl apply -f stand.yaml`.', 'Type `kubectl apply -f stand.yaml`.'),
          check: (f) => f.c.typed.some((x) => /exceeds the remaining "cpu" quota of \S+ of the tenant owning namespace tenant-vellum-orders/.test(x.out)),
        },
        {
          id: 'stand-created',
          text: bi('Тенант `stand` создан, и ни один дочерний тенант не получил больше, чем есть у родителя', 'The tenant `stand` is created, and no child tenant holds more than its parent'),
          hint: bi('Отказ назвал, сколько осталось у «Заказов». Увеличьте квоту `orders` из пула `vellum` или создайте `stand` не больше остатка, если команде этого хватит.', 'The refusal named what the Orders team has left. Raise the quota of `orders` from the pool of `vellum`, or create `stand` no bigger than the remainder if that is enough for the team.'),
          why: (f) => (!ordersKept(f.c)
            ? bi('База `orders` — рабочая база «Заказов». Место для `stand` дают из пула `vellum`, а не удалением приложений команды: закажите `orders` снова и восстановите её данные из резервной копии.', 'The database `orders` is the Orders team’s production database. Room for `stand` comes from the pool of `vellum`, not from deleting the team’s applications: order `orders` again and restore its data from a backup.')
            : fair(f.c) ? wrongPath(f) : bi('Сумма квот дочерних тенантов одного из тенантов больше его собственной квоты: так бывает, если уменьшить квоту родителя после того, как дочерние тенанты получили свои квоты. Сначала уменьшают квоты дочерних тенантов, потом квоту родителя.', 'The child tenants of one tenant hold more quota than the tenant itself: this happens when a parent’s quota is cut after its child tenants got their quotas. Cut the child tenants’ quotas first, then the parent’s.')),
          check: (f) => { const s = f.c.tenants.find((x) => x.namespace === `${ORDERS_NS}-stand`); return !!s && s.ready && fair(f.c) && ordersKept(f.c); },
        },
      ],
    },
  ],
};
