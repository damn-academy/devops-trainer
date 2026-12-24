// Lab c1.three-broken «Три сломанных приложения» (module 12, lesson
// lab-three-broken): the lab breaks three things before the learner starts
// and the learner finds each cause by its trace and fixes it. Redis
// `sessions` with resourcesPreset t1.4xlarge needs 32 CPU of limits and 3.2
// of requests for each of its five pods. academy's quota is set back to the
// 48 CPU of module 9 (4.8 of requests), and cluster front alone takes 17 of
// the limits and 2.345 of the requests, so not even the first pod fits on any
// platform the course reaches: the StatefulSet and Deployment controllers
// record FailedCreate with `exceeded quota`.
// Postgres `reports` has a full volume: the log says `No space left on
// device` and the volume chart sits at 100%; a larger `size` expands the
// claim in place and the rows stay. The frontend `web` in cluster front
// reads the password of user `web` of `orders` from Secret `orders-db`, and
// that password was revoked: its pods log libpq's `password authentication
// failed` and are not ready; a new mint, the Secret updated and a restart
// bring them back. Sources: goldens 08-quota.txt and 10-change-and-events.txt
// (quota refusals), 04-postgres-credentials.txt (Credentials API), 09
// (`get pods/log` refused to tenants); cozy-lib _resourcepresets.tpl (t1.4xlarge
// 32 CPU / 16Gi) and _resources.tpl (requests = limits / cpuAllocationRatio 10);
// redis 1.8.0 values (replicas 2, three Sentinels sized like the data pods);
// CloudNativePG resizeInUseVolumes; kube-controller-manager
// stateful_pod_control.go (FailedCreate).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { POSTGRES_REPORTS } from './db-external';
import { CLUSTER_QUOTA, NS, POSTGRES_ORDERS, app, deployment, ensureFront, ensurePostgres, ensureWeb, front, isTrue, typedIn, waitPostgres } from './clusters';

/** The preset the colleague picked: one pod of it needs more CPU than the whole quota has left next to cluster front. */
export const BROKEN_PRESET = 't1.4xlarge';

const REDIS_SESSIONS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: sessions
  namespace: tenant-academy
spec:
  replicas: 2
  resourcesPreset: ${BROKEN_PRESET}
`;

const REQUEST = '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n';
const CRED = `/apis/core.cozystack.io/v1alpha1/namespaces/${NS}/credentials/postgres-orders.web`;

/** Deployment web of module 9 that reads the orders password through libpq variables (Recreate: every pod gets the new environment). */
const WEB_WITH_DB = (replicas: number) => JSON.stringify({
  apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'web', namespace: 'default' },
  spec: { replicas, strategy: { type: 'Recreate' }, selector: { matchLabels: { app: 'web' } }, template: { metadata: { labels: { app: 'web' } }, spec: { containers: [{
    name: 'web', image: 'nginx:1.27', ports: [{ containerPort: 80 }],
    env: [{ name: 'PGHOST', value: `postgres-orders-rw.${NS}.svc.cozy.local` }, { name: 'PGUSER', value: 'web' }, { name: 'PGDATABASE', value: 'orders' }, { name: 'PGPASSWORD', valueFrom: { secretKeyRef: { name: 'orders-db', key: 'password' } } }],
  }] } } },
});

async function origin(s: LabSetup): Promise<string> {
  const r = await s.kubectl(['get', '--raw', CRED]);
  try { return JSON.parse(r.stdout)?.status?.password?.origin ?? ''; } catch { return ''; }
}

const web = (c: CozyFacts) => (c.credentials ?? []).find((x) => x.ns === NS && x.app === 'orders' && x.user === 'web');
const academy = (who: string) => who.startsWith('academy-');

export const threeBroken: CozyLab = {
  id: 'c1.three-broken',
  title: bi('Три сломанных приложения', 'Three broken applications'),
  intro: bi(
    'В тенанте academy сломаны три вещи: новый Redis `sessions` не запускается, база отчётов `reports` перестала принимать запись, а фронтенд в кластере `front` не может подключиться к базе заказов. Вы найдёте причину каждого сбоя по следу, который она оставила, и средствами команды вернёте приложение в работу.',
    'Three things are broken in the academy tenant: the new Redis `sessions` does not start, the reports database `reports` stopped accepting writes, and the frontend in the `front` cluster cannot connect to the orders database. You will find the cause of each failure by its trace and fix it with the team’s own tools.',
  ),
  identity: 'academy-admin',
  panel: 'console',
  files: { 'credential-request.json': REQUEST },
  async setup(s) {
    await ensureFront(s);
    await ensurePostgres(s, 'orders', POSTGRES_ORDERS);
    await ensurePostgres(s, 'reports', POSTGRES_REPORTS);
    await s.sql(NS, 'reports', `CREATE TABLE IF NOT EXISTS db_reports.daily_totals (day date PRIMARY KEY, orders integer, revenue numeric(12,2));
      INSERT INTO db_reports.daily_totals VALUES ('2026-12-14', 412, 18240.50), ('2026-12-15', 389, 17115.00), ('2026-12-16', 451, 20310.75) ON CONFLICT DO NOTHING;`);
    if (s.reached.length) return;
    // 1. Redis sessions too big for what the quota has left. The quota goes back to the one of module 9,
    // which the goal compares with, in case an earlier lab left it higher.
    const quota = await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', 'jsonpath={.spec.resourceQuotas.cpu} {.spec.resourceQuotas.memory}']);
    if (quota.stdout.trim() !== `${CLUSTER_QUOTA.cpu} ${CLUSTER_QUOTA.memory}`) {
      const r = await s.kubectl(['patch', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '--type', 'merge', '-p', JSON.stringify({ spec: { resourceQuotas: CLUSTER_QUOTA } })]);
      if (r.code) throw new Error(`quota of academy: ${r.stderr}`);
    }
    if ((await s.kubectl(['get', 'redises.apps.cozystack.io', 'sessions', '-n', NS, '-o', 'name'])).code === 0) {
      await s.kubectl(['patch', 'redises.apps.cozystack.io', 'sessions', '-n', NS, '--type', 'merge', '-p', JSON.stringify({ spec: { resourcesPreset: BROKEN_PRESET, resources: null } })]);
    } else await s.kubectl(['create', '--save-config', '-f', '-'], REDIS_SESSIONS);
    // 2. The volume of reports is full.
    await waitPostgres(s, 'reports');
    await s.fillVolume(NS, 'postgres-reports-1');
    // 3. The frontend holds a password of web that is then revoked.
    await ensureWeb(s, 2);
    // The platform administrator mints a password for the frontend, the Secret gets it, then the password is revoked.
    const minted = await s.kubectl(['create', '--raw', `${CRED}/mint`, '-f', '-'], REQUEST);
    const password: string | undefined = JSON.parse(minted.stdout || '{}')?.status?.password;
    if (minted.code || !password) throw new Error(`mint web: ${minted.stderr}`);
    const secret = await s.clusterKubectl('front', ['apply', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'Secret', metadata: { name: 'orders-db', namespace: 'default' }, type: 'Opaque', stringData: { password } }));
    if (secret.code) throw new Error(`orders-db: ${secret.stderr}`);
    // Server-side apply under its own manager: Flux (module 11) keeps owning the replicas it applies from Git.
    const current = Number((await s.clusterKubectl('front', ['get', 'deployment', 'web', '-n', 'default', '-o', 'jsonpath={.spec.replicas}'])).stdout.trim() || 2);
    // Recreate first (a merge patch can drop the default rollingUpdate), so that every pod gets the new environment.
    const strategy = await s.clusterKubectl('front', ['patch', 'deployment', 'web', '-n', 'default', '--type', 'merge', '-p', '{"spec":{"strategy":{"type":"Recreate","rollingUpdate":null}}}']);
    if (strategy.code) throw new Error(`web strategy: ${strategy.stderr}`);
    const applied = await s.clusterKubectl('front', ['apply', '--server-side', '--force-conflicts', '--field-manager=vellum-ops', '-f', '-'], WEB_WITH_DB(current));
    if (applied.code) throw new Error(`web with the database: ${applied.stderr}`);
    await s.until(bi('выдан пароль web', 'the password of web minted'), async () => (await origin(s)) === 'Minted', 120_000);
    const r = await s.kubectl(['create', '--raw', `${CRED}/revoke`, '-f', '-'], REQUEST);
    if (r.code) throw new Error(`revoke web: ${r.stderr}`);
    await s.until(bi('отозван пароль web', 'the password of web revoked'), async () => (await origin(s)) === 'Revoked', 120_000);
  },
  // golden 08-quota.txt: a quota refusal in the tenant's events.
  sample: {
    command: "kubectl get events -n tenant-academy-teama --sort-by=.lastTimestamp | grep -iE 'quota|forbidden|exceeded' | tail -1",
    output: '16s         Warning   FailedCreate                  job/postgres-big-1-initdb                  (combined from similar events): Error creating: pods "postgres-big-1-initdb-n9qjv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=8Gi,requests.cpu=400m,requests.memory=8589934592, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4294967296',
  },
  parts: [
    {
      id: 'redis',
      title: bi('Redis sessions не готов', 'Redis sessions is not ready'),
      minutes: '0–15',
      body: [
        bi(
          'Redis `sessions` со вчерашнего дня не готов. Найдите причину: начните с условий приложения и событий пространства имён, а потом верните Redis в работу, не трогая квоту тенанта: квоту меняет платформенная команда, а ваша задача — уложить приложение в то, что есть.',
          'Redis `sessions` has not been ready since yesterday. Find out why, starting from the application’s conditions and the namespace’s events, and fix it without touching the tenant’s quota: the platform team changes the quota, and your task is to fit the application into what there is.',
        ),
      ],
      goals: [
        {
          id: 'redis-cause-read',
          text: bi('Причина найдена в событиях тенанта', 'You found the cause in the tenant’s events'),
          hint: bi('Подов у приложения нет. Кто и почему отказался их создавать, записано в событиях пространства имён.', 'The application has no pods. Who prevented their creation, and why, is written in the namespace’s events.'),
          // The refusal of sessions' pods, not one an earlier lab left in the events.
          check: (f) => !!typedIn(f.c, 'platform', /\b(get\s+(events?|ev)\b|events\b|describe\b)/, (t) => t.exit === 0 && academy(t.who) && /redis-sessions.*exceeded quota|exceeded quota.*redis-sessions/.test(t.out)),
        },
        {
          id: 'redis-fixed',
          text: bi('Redis sessions готов, квота тенанта прежняя', 'Redis `sessions` is ready, the tenant quota is unchanged'),
          hint: bi('Размер подов задаёт пресет приложения; выберите меньший, такой, чтобы пять подов поместились в остаток квоты.', 'The application’s preset sets the size of its pods; pick a smaller one so that five pods fit into what is left of the quota.'),
          check: (f) => {
            const r = app(f.c, 'Redis', 'sessions');
            const t = f.c.tenants.find((x) => x.name === 'academy' && x.parentNs === 'tenant-root');
            return isTrue(r) && isTrue(r, 'workloadsReady') && r!.spec.resourcesPreset !== BROKEN_PRESET
              && !!t && t.quotas.cpu === CLUSTER_QUOTA.cpu && t.quotas.memory === CLUSTER_QUOTA.memory;
          },
        },
      ],
    },
    {
      id: 'reports',
      title: bi('Отчёты перестали сохраняться', 'Reports stopped being saved'),
      minutes: '15–30',
      body: [
        bi(
          'База `reports` работала, но отчёты перестали сохраняться. Найдите причину на вкладке «Мониторинг» и в журналах консоли и верните базу в работу так, чтобы данные в ней остались. В Alerta тенанта об этом сбое оповещения нет: правило, которое срабатывает на такую причину, считается в мониторинге корневого тенанта, и оповещение получает платформенная команда.',
          'The `reports` database worked, but reports stopped being saved. Find the cause on the Monitoring tab and in the console’s logs, and fix the database so that its data stays. The tenant’s Alerta has no alert about this failure: the rule that fires on such a cause is evaluated in the root tenant’s monitoring, and the platform team gets the alert.',
        ),
      ],
      goals: [
        {
          id: 'disk-cause-read',
          text: bi('След найден на графике тома и в журнале базы', 'You found the trace on the volume chart and in the database’s log'),
          hint: bi('Откройте графики `tenant-academy/postgres-reports` на вкладке «Мониторинг» и найдите в журнале этой базы на странице «Logs» консоли запись об отказе записи.', 'Open the charts of `tenant-academy/postgres-reports` on the Monitoring tab, and find the record of the rejected write in this database’s log on the console’s Logs page.'),
          // The part asks for both: the chart shows the volume full, the log says why writes fail
          // (final pass, 18.12.2026: picking the application alone was enough before).
          check: (f) => (f.c.monitoring ?? []).some((v) => v.app === `${NS}/postgres-reports` && academy(v.who))
            // The log of the database by any way the console offers: its page, a filter, the pod picked in the
            // stream picker, or a query whose result had the failed write (review round 24.12.2026, ПРА-4/4).
            && (f.c.logs ?? []).some((l) => l.ns === NS && academy(l.who) && (/space|could not extend|ENOSPC/i.test(l.query) || l.app === 'postgres-reports'
              || (l.pods ?? []).some((p) => /^postgres-reports-\d+$/.test(p)) || (l.lines ?? []).some((x) => /No space left on device/.test(x)))),
        },
        {
          id: 'disk-fixed',
          text: bi('Том базы reports увеличен, база готова, данные на месте', 'The volume of `reports` is larger, the database is ready, the data is in place'),
          hint: bi('Том базы задаёт поле `size` приложения. Удалить и заказать базу заново — плохой выход: вместе с томом пропадут отчёты; уменьшить том тоже нельзя.', 'The application’s `size` field sets the database volume. Deleting and ordering the database again is a poor way out: the reports go with the volume; shrinking the volume is rejected too.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            const m = (f.c.metrics ?? []).find((x) => x.ns === NS && x.app === 'postgres-reports');
            const rows = Object.entries(f.c.sql[`${NS}/postgres-reports`] ?? {}).find(([k]) => /daily_totals$/.test(k))?.[1] ?? 0;
            return isTrue(a) && isTrue(a, 'workloadsReady') && !!m && (m.currentDisk ?? 1) < 1 && rows >= 3;
          },
        },
      ],
    },
    {
      id: 'frontend',
      title: bi('Фронтенд не видит базу', 'The frontend cannot reach the database'),
      minutes: '30–45',
      body: [
        bi(
          'Поды фронтенда `web` в кластере `front` не могут подключиться к базе `orders`. Найдите причину и верните подключение. Готовую команду даёт только подсказка о новом пароле, а остальное вспомните сами: где в своём кластере вы читаете журнал пода, где в тенанте видно состояние пароля и как передать сервису новый пароль.',
          'The pods of the frontend `web` in the `front` cluster cannot connect to the `orders` database. Find the cause and bring the connection back. Only the hint for minting a new password gives the command itself; remember the rest yourself: where in your own cluster you read a pod’s log, where the tenant shows the state of a password, and how to hand a new password to a service.',
        ),
      ],
      goals: [
        {
          id: 'cred-cause-read',
          text: bi('Найдено, что причиной сбоя стал отозванный пароль пользователя web', 'You found the cause, and it is the revoked password of `web`'),
          hint: bi('Журнал пода фронтенда читают в кластере front, а состояние пароля показывает список Credential тенанта: отозванный пароль отмечен там словом Revoked. Если вы уже выдали новый пароль, оба этих следа пропали: новые поды не получают отказов, а Credential снова в состоянии Minted. Отказы входа остаются в журнале базы `orders` на странице «Logs» консоли: найдите там строки `password authentication failed`.', 'A frontend pod’s log is read in the front cluster, and the state of a password is in the tenant’s list of Credentials: a revoked password is marked Revoked there. If you have already minted a new password, both traces are gone: the new pods get no rejections, and the Credential is Minted again. The failed logins stay in the log of the `orders` database on the console’s Logs page: find the lines `password authentication failed` there.'),
          // The goal names the revoked password, so it wants the Credential's state seen while it is Revoked.
          // The log of the frontend is not required (persona round 24.12.2026: a learner who saw Revoked and
          // fixed the password first could never read the failed login any more, and the goal stayed out of reach).
          // A learner who read the failed login and then minted a new password found the cause as well.
          check: (f) => !!typedIn(f.c, 'platform', /\bget\s+credentials?(\.core\.cozystack\.io)?\b/, (t) => t.exit === 0 && /postgres-orders\.web\s.*Revoked/.test(t.out))
            || ((!!typedIn(f.c, 'cluster', /\blogs\b/, (t) => t.exit === 0 && /password authentication failed/.test(t.out))
                || (f.c.logs ?? []).some((l) => l.ns === NS && academy(l.who) && (/password|FATAL/i.test(l.query) || (l.lines ?? []).some((x) => /password authentication failed/.test(x)))))
              && !!typedIn(f.c, 'platform', /postgres-orders\.web\/mint\b/, (t) => t.exit === 0 && academy(t.who))),
        },
        {
          id: 'cred-minted',
          text: bi('Для пользователя web выдан новый пароль', 'A new password is minted for the `web` user'),
          hint: bi(
            'Новый пароль выдаёт подресурс `mint` объекта Credential, а тело запроса уже лежит в файле `credential-request.json` в домашней папке: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json`. Новый пароль будет в поле `status.password` ответа.',
            'The subresource `mint` of the Credential mints a password, and the request body is already in the `credential-request.json` file in the home directory: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json`. The new password is in the `status.password` field of the response.',
          ),
          check: (f) => { const w = web(f.c); return !!w && w.state === 'Minted' && w.revokes >= 1; },
        },
        {
          id: 'cred-fixed',
          text: bi('Фронтенд снова подключается к orders, все его поды готовы', 'The frontend connects to `orders` again, all its pods are ready'),
          hint: bi('Выдайте новый пароль, положите его в Secret, из которого Deployment берёт пароль, и перезапустите Deployment: переменные окружения под читает при старте.', 'Mint a new password, put it into the Secret the Deployment takes the password from, and restart the Deployment: a pod reads its environment at start.'),
          check: (f) => {
            const w = web(f.c);
            const d = deployment(f.c, 'web');
            const pods = (front(f.c)?.inside.pods ?? []).filter((p) => p.ns === 'default' && p.name.startsWith('web-') && p.phase === 'Running');
            // The pods' latest connection got through (earlier ones were refused after the revoke).
            const fromPods = (w?.connections ?? []).filter((x) => (x.address ?? '').startsWith('pod '));
            // Flux may keep the number of pods Git records (module 11): every pod the Deployment wants is ready.
            return !!w && w.state === 'Minted' && w.revokes >= 1 && fromPods.some((x) => x.result !== 'ok') && fromPods.at(-1)?.result === 'ok'
              && !!d && d.replicas >= 2 && d.ready === d.replicas && pods.length >= d.replicas && pods.every((p) => p.ready);
          },
        },
      ],
    },
  ],
};
