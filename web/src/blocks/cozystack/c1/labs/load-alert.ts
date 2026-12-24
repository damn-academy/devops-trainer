// Lab c1.load-alert «Нагрузка и оповещение» (module 12, lesson
// lab-load-alert): the learner looks at the database `orders` at rest on the
// Monitoring tab (the training platform's stand-in for the tenant's Grafana
// and Alerta; its waiting chart is cnpg_backends_waiting_total, the series of
// the Blocked Queries panel of dashboards/db/cloudnativepg.json), holds a lock on
// load_requests in psql, runs a load of 400 writing clients in the
// background, watches the waiting connections rise and the CloudNativePG
// rule BackendsWaiting go from pending to firing, ends the transaction so
// the queue drains and the alert resolves, and at the end, without a ready
// command, finds the waiting INSERTs on the console's Logs page.
// Sources: Cozystack v1.8.0 packages/system/postgres-operator/alerts/
// cnpg-default-alerts.yaml (BackendsWaiting: cnpg_backends_waiting_total >
// 300, for 1m, warning), packages/apps/postgres/values.yaml (max_connections
// 100 by default, postgresql.parameters), PostgreSQL 18 log_statement = mod
// (src/backend/tcop/postgres.c exec_simple_query logs a statement before it
// runs, so the line says nothing about a wait) and log_lock_waits = on
// (storage/lmgr/proc.c ProcSleep: «still waiting … after 1000 ms» once a wait
// passes deadlock_timeout, «acquired … after N ms» when it ends; both
// parameters are off by default and CloudNativePG 1.30 sets neither);
// golden 09-access-levels.txt (`get pods/log` refused to every tenant level).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, ensurePostgres, waitPostgres } from './clusters';
import { OWNER_PASSWORD, ownerPgpass } from './common';

const APP = 'postgres-orders';
const academy = (who: string) => who.startsWith('academy-');
const alert = (c: CozyFacts) => (c.alerts ?? []).filter((a) => a.rule === 'BackendsWaiting' && a.ns === NS && a.app === APP);
/** Wall-clock time of a reached goal (facts with `at` from Date.now). */
const wall = (f: { now: number; done: Map<string, number> }, goal: string) => { const at = f.done.get(goal); return at === undefined ? undefined : Date.now() - (f.now - at); };
const psqlLine = (c: CozyFacts, re: RegExp) => c.typed.filter((t) => t.line.startsWith('psql>') && re.test(t.line) && !/^ERROR/m.test(t.out));

export const loadAlert: CozyLab = {
  id: 'c1.load-alert',
  title: bi('Нагрузка и оповещение', 'Load and an alert'),
  intro: bi(
    'Частая причина медленного оформления заказа — транзакция, которую забыли завершить: она удерживает блокировку, и запись встаёт за ней в очередь. Вы сами устроите такой затор в базе `orders`, увидите на панели мониторинга, как растёт очередь ждущих подключений, дождётесь оповещения `BackendsWaiting`, снимете блокировку и найдёте в журналах консоли запросы, которые ждали.',
    'A common cause of slow checkout is a transaction someone forgot to finish: it holds a lock, and writes queue up behind it. You will cause such a jam in the `orders` database yourself, see on the monitoring dashboard how the queue of waiting connections grows, wait for the `BackendsWaiting` alert, release the lock and find in the console’s logs the queries that waited.',
  ),
  identity: 'academy-admin',
  panel: 'monitoring',
  async setup(s) {
    await ensurePostgres(s, 'orders', POSTGRES_ORDERS);
    // The team's values: every data-changing query and every lock wait in the log, and room for 400 connections (the chart's default is 100).
    const params = await s.kubectl(['get', 'postgreses.apps.cozystack.io', 'orders', '-n', NS, '-o', 'jsonpath={.spec.postgresql.parameters.log_statement} {.spec.postgresql.parameters.log_lock_waits} {.spec.postgresql.parameters.max_connections}']);
    if (params.stdout.trim() !== 'mod on 500') {
      const r = await s.kubectl(['patch', 'postgreses.apps.cozystack.io', 'orders', '-n', NS, '--type', 'merge', '-p', JSON.stringify({ spec: { postgresql: { parameters: { log_statement: 'mod', log_lock_waits: 'on', max_connections: '500' } } } })]);
      if (r.code) throw new Error(`orders parameters: ${r.stderr}`);
      await waitPostgres(s, 'orders');
    }
    await s.sql(NS, 'orders', 'CREATE TABLE IF NOT EXISTS load_requests (at timestamptz DEFAULT now());');
    await ownerPgpass(s);
  },
  // golden 09-access-levels.txt: no tenant level reads pods/log, so logs are read in the console.
  sample: { command: 'kubectl auth can-i get pods/log -n tenant-academy', output: 'no' },
  parts: [
    {
      id: 'rest',
      title: bi('База в покое', 'The database at rest'),
      minutes: '0–5',
      body: [
        bi(
          'Вкладка «Мониторинг» над консолью заменяет в учебной платформе Grafana и Alerta тенанта. Выберите в списке приложение `tenant-academy/postgres-orders` и посмотрите на графики обоих экземпляров базы: процессор и память почти не заняты, а у основного экземпляра есть ещё график подключений, которые ждут чужую блокировку, и сейчас он стоит на нуле. В Grafana тенанта тот же ряд `cnpg_backends_waiting_total` показывает график Blocked Queries на панели `db/cloudnativepg`. В список оповещений Alerta тенанта приходят правила CloudNativePG; среди них `BackendsWaiting`, которое срабатывает, когда больше 300 подключений ждут блокировку дольше минуты.',
          'The Monitoring tab above the console stands in for the tenant’s Grafana and Alerta in the training platform. Pick the `tenant-academy/postgres-orders` application in the list and look at the charts of both database instances: CPU and memory are almost idle, and the primary also has a chart of connections waiting for someone else’s lock, which stays at zero now. In the tenant’s Grafana the same series, `cnpg_backends_waiting_total`, is the Blocked Queries panel of the `db/cloudnativepg` dashboard. The CloudNativePG rules reach the tenant’s Alerta; among them is `BackendsWaiting`, which fires when more than 300 connections wait for a lock for longer than a minute.',
        ),
      ],
      goals: [
        {
          id: 'idle-seen',
          text: bi('Графики базы orders открыты на вкладке «Мониторинг»', 'The charts of the `orders` database are open on the Monitoring tab'),
          hint: bi('Откройте вкладку «Мониторинг» и выберите в списке `tenant-academy/postgres-orders`.', 'Open the Monitoring tab and pick `tenant-academy/postgres-orders` in the list.'),
          // Only a look at the charts in this lab counts, not one an earlier lab left (personas C1 round 2).
          // The lab opens on this tab with «All applications»: the goal asks for the database picked in the list (personas 24.12.2026).
          check: (f) => (f.c.monitoring ?? []).some((v) => v.app === `${NS}/${APP}` && v.picked && academy(v.who) && v.at >= Date.now() - (f.now - (f.since ?? 0))),
        },
      ],
    },
    {
      id: 'jam',
      title: bi('Затор и оповещение', 'A jam and an alert'),
      minutes: '5–20',
      body: [
        bi(
          'Перейдите на вкладку «Терминал» и запустите нагрузку в фоне, поставив знак `&` в конце команды: `load postgres orders --clients 400 --for 180s &`. Четыреста клиентов будут три минуты писать строки в таблицу `load_requests`, а терминал останется свободным. Команда «Заказы» увеличила в значениях базы `max_connections` до 500: при стандартных 100 подключениях сервер отказал бы четырёмстам клиентам сразу. Значение увеличено ради порога учебного правила: каждое подключение PostgreSQL занимает отдельный процесс и память, поэтому в рабочем сервисе число подключений ограничивают пулом (например, PgBouncer), а не открывают сотни прямых подключений к маленькому экземпляру.',
          'Go to the Terminal tab and start the load in the background with `&` at the end of the command: `load postgres orders --clients 400 --for 180s &`. Four hundred clients will write rows into the `load_requests` table for three minutes, and the terminal stays free. The team raised `max_connections` to 500 in the database’s values: with the default 100 connections the server would reject four hundred clients at once. The value is raised for the threshold of the training rule: every PostgreSQL connection takes a separate process and memory, so a production service limits connections with a pool (PgBouncer, for example) rather than keeping hundreds of direct connections to a small instance.',
        ),
        OWNER_PASSWORD,
        bi(
          'Теперь откройте psql владельцем базы: `psql -h postgres-orders-rw.tenant-academy app` и заблокируйте таблицу так, как это сделала бы забытая транзакция: `BEGIN;`, затем `LOCK TABLE load_requests;`. Не завершайте транзакцию и вернитесь на вкладку «Мониторинг»: каждый клиент встаёт в очередь, как только отправляет следующую запись, поэтому за полминуты с небольшим число ждущих подключений вырастет до четырёхсот, а правило `BackendsWaiting` появится в списке в состоянии pending. Через минуту оно перейдёт в firing. Если нагрузка закончится раньше, запустите её снова, не покидая psql, иначе блокировка снимется: команда psql `\\!` выполняет команду оболочки и возвращает в тот же сеанс, поэтому наберите ту же команду нагрузки после `\\! `.',
          'Now open psql as the database owner: `psql -h postgres-orders-rw.tenant-academy app` and lock the table the way a forgotten transaction would: `BEGIN;`, then `LOCK TABLE load_requests;`. Do not end the transaction and go back to the Monitoring tab: every client joins the queue as soon as it sends its next write, so in a little over half a minute the number of waiting connections rises to four hundred, and the `BackendsWaiting` rule appears in the list as pending. A minute later it goes to firing. If the load ends earlier, start it again without leaving psql, or the lock is released: the psql command `\\!` runs a shell command and returns to the same session, so type the same load command after `\\! `.',
        ),
      ],
      goals: [
        {
          id: 'locked',
          text: bi('Таблица load_requests заблокирована открытой транзакцией', 'The `load_requests` table is locked by an open transaction'),
          hint: bi('В psql наберите `BEGIN;`, затем `LOCK TABLE load_requests;`.', 'In psql type `BEGIN;`, then `LOCK TABLE load_requests;`.'),
          check: (f) => psqlLine(f.c, /\block\s+(table\s+)?load_requests\b/i).length > 0,
        },
        {
          id: 'waiting',
          text: bi('Больше 300 подключений ждут блокировку', 'More than 300 connections wait for the lock'),
          hint: bi('Нагрузка должна идти, пока таблица заблокирована: `load postgres orders --clients 400 --for 180s &`.', 'The load must run while the table is locked: `load postgres orders --clients 400 --for 180s &`.'),
          check: (f) => (f.c.metrics ?? []).some((m) => m.ns === NS && m.app === APP && (m.peakWaiting ?? 0) > 300)
            && f.c.typed.some((t) => /^load\s+postgres\s+orders\b.*--clients\s+\d+/.test(t.line) && t.exit === 0),
        },
        {
          id: 'fired',
          text: bi('Правило BackendsWaiting сработало (firing)', 'The `BackendsWaiting` rule fired'),
          hint: bi('Правило ждёт минуту, пока условие выполняется. Не завершайте транзакцию и следите за списком оповещений на вкладке «Мониторинг».', 'The rule waits a minute while the condition holds. Keep the transaction open and watch the alert list on the Monitoring tab.'),
          check: (f) => { const at = wall(f, 'locked'); return at !== undefined && alert(f.c).some((a) => (a.firedAt ?? 0) >= at - 60_000); },
        },
        {
          id: 'released',
          text: bi('Транзакция завершена, очередь разошлась, оповещение закрылось', 'The transaction is ended, the queue drained, the alert resolved'),
          hint: bi('В psql наберите `COMMIT;` и посмотрите, как исчезает очередь на графике.', 'In psql type `COMMIT;` and watch the queue disappear from the chart.'),
          check: (f) => {
            const fired = wall(f, 'fired');
            return fired !== undefined && psqlLine(f.c, /^psql>\s*(commit|end|rollback)\b/i).length > 0
              && alert(f.c).some((a) => a.state === 'resolved' && (a.resolvedAt ?? 0) >= (a.firedAt ?? Infinity));
          },
        },
      ],
    },
    {
      id: 'logs',
      title: bi('Запросы в журнале', 'The queries in the log'),
      minutes: '20–30',
      body: [
        bi(
          'Найдите в журналах строки запросов, которые ждали блокировку, и сравните их время с моментом, когда вы завершили транзакцию. Строка `statement:` от `log_statement: mod` здесь не поможет: PostgreSQL пишет её, как только получил запрос, ещё до того, как запрос встанет за блокировкой, и по ней не видно, ждал ли он. Ожидание показывает `log_lock_waits: on`. Когда запрос ждёт блокировку дольше `deadlock_timeout`, то есть секунды, PostgreSQL пишет строку `process … still waiting for RowExclusiveLock on relation … after 1000.… ms`. В поле detail этой строки указан процесс, который удерживает блокировку, и очередь ждущих, а в поле `query` записан сам запрос. Когда блокировка снята, появляется вторая строка, `process … acquired … after … ms`, со временем ожидания. Каждый клиент нагрузки работает в своём подключении, поэтому у его строк свой `process_id`. Готовой команды здесь нет: вспомните, где команда тенанта читает журналы и каким фильтром оставить только эти строки.',
          'Find in the logs the lines of the queries that waited for the lock and compare their time with the moment you ended the transaction. The `statement:` line of `log_statement: mod` does not help here: PostgreSQL writes it as soon as it receives a query, before the query queues up behind the lock, so it does not show whether the query waited. Waits are shown by `log_lock_waits: on`. When a query waits for a lock longer than `deadlock_timeout`, one second, PostgreSQL writes the line `process … still waiting for RowExclusiveLock on relation … after 1000.… ms`. The field detail of that line names the process that holds the lock and the queue of waiting ones, and the field query holds the query itself. Once the lock is released, a second line follows, `process … acquired … after … ms`, with the time the query waited. Every client of the load works over its own connection, so its lines carry their own `process_id`. No command is given here: remember where a tenant’s team reads logs and which filter keeps only these lines.',
        ),
      ],
      goals: [
        {
          id: 'logs-found',
          text: bi('Строки об ожидании блокировки найдены в журналах консоли', 'You found the lines about lock waits in the console’s logs'),
          hint: bi('Терминал здесь не поможет, потому что ни один уровень доступа тенанта не разрешает читать журналы подов. Вспомните, где команда тенанта смотрит журналы своих приложений, и ищите строки со словами `still waiting`: их пишет `log_lock_waits`.', 'The terminal does not help here, because no tenant access level may read pod logs. Remember where a tenant’s team looks at its applications’ logs, and look for lines with the words `still waiting`: `log_lock_waits` writes them.'),
          check: (f) => {
            const at = wall(f, 'locked');
            // What the query returned, when the console reported it: a filter that found no lines did not show the
            // lock waits (review round 24.12.2026, ПРА-5/3).
            return at !== undefined && (f.c.logs ?? []).some((l) => l.ns === NS && academy(l.who) && l.at >= at
              && (l.lines ? l.lines.some((x) => /still waiting for|acquired \w+Lock/.test(x)) : /still waiting|acquired|waiting|load_requests|insert/i.test(l.query)));
          },
        },
      ],
    },
  ],
};
