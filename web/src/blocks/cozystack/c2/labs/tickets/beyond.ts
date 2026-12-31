// The exam's pool `ticket` (C2-DESIGN «Итоговый урок и экзамен»): tickets
// beyond the course. Each asks for a setting of an application that no lesson
// of courses C0–C2 names; the learner finds the field in the order's own
// description, which the API server serves (`kubectl explain`, the
// ApplicationDefinition's openAPISchema). The fields and their descriptions
// are those of v1.8.0:
//  - Postgres audit.enabled / audit.log: packages/apps/postgres/values.yaml:171–180
//    («Enable PostgreSQL auditing. Loads the pgaudit extension … turns on
//    log_connections/log_disconnections»; default log "write, ddl, role");
//  - Postgres postgresql.sharedPreloadLibraries: values.yaml:120–131
//    (allowlist pg_stat_statements, auto_explain, pgaudit, pg_prewarm;
//    shared_preload_libraries is BLOCKED in postgresql.parameters);
//  - Redis tls.enabled: packages/apps/redis/values.yaml:104–110 («Enable TLS
//    for Redis and Sentinel connections. Disabled unless set»).
// None of them repeats a ticket of the lab c2.tickets: the symptom is a
// request, and the cause is a field the learner has not met.

import { bi, type Bi } from '../../../../../core/i18n';
import type { CozyFacts } from '../../../../../engine/cozystack-kw/lab-types';
import { saw, tenantYaml, type TicketDef } from './kit';

const VELLUM = 'tenant-vellum';
const appIn = (c: CozyFacts, kind: string, name: string, ns: string) => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns && !a.deleting);
const ready = (a: ReturnType<typeof appIn>) => a?.ready?.status === 'True';
const spec = (c: CozyFacts, kind: string, name: string, ns: string) => (appIn(c, kind, name, ns)?.spec ?? {}) as Record<string, any>;
const tenant = (name: string) => tenantYaml(VELLUM, name, '  resourceQuotas:\n    cpu: "4"\n    memory: 8Gi\n    storage: 40Gi\n');
const postgres = (ns: string, name: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  replicas: 1
  size: 1Gi
  resourcesPreset: t1.micro
`;

/** Whether pgaudit's class list records `cls` ("all" holds every class unless subtracted). */
const logs = (log: string, cls: string) => { const parts = log.split(',').map((x) => x.trim()); return parts.includes(cls) || (parts.includes('all') && !parts.includes(`-${cls}`)); };

export interface AuditNames { id: string; tenant: string; app: string; who: Bi }
/** A PostgreSQL boolean parameter that is on (on, true, yes, 1, as PostgreSQL reads them). */
const pgOn = (v: unknown) => /^(?:on|true|yes|1|t|y)$/i.test(String(v ?? '').trim());

export function auditTicket(n: AuditNames): TicketDef {
  const ns = `${VELLUM}-${n.tenant}`;
  const audit = (c: CozyFacts) => (spec(c, 'Postgres', n.app, ns).audit ?? {}) as { enabled?: boolean; log?: string };
  const pg = (c: CozyFacts) => (spec(c, 'Postgres', n.app, ns).postgresql ?? {}) as { sharedPreloadLibraries?: string[]; parameters?: Record<string, unknown> };
  // The server configuration the chart renders (v1.8.0 packages/apps/postgres/templates/db.yaml:396–427): audit.enabled
  // adds pgaudit to the preload list and seeds pgaudit.log, log_connections and log_disconnections unless
  // postgresql.parameters sets them (names compared case-insensitively). The same audit can be set by hand: pgaudit in
  // sharedPreloadLibraries, or any pgaudit.* parameter, which makes CloudNativePG preload it (values.yaml:127), and the
  // parameters themselves. Both ways give the auditors what they asked for (persona round 29.12.2026, p35 №12).
  const effective = (c: CozyFacts) => {
    const on = audit(c).enabled === true;
    const params = Object.fromEntries(Object.entries(pg(c).parameters ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    const loaded = on || (pg(c).sharedPreloadLibraries ?? []).includes('pgaudit') || Object.keys(params).some((k) => k.startsWith('pgaudit.'));
    const log = 'pgaudit.log' in params ? String(params['pgaudit.log']) : on ? audit(c).log ?? 'write, ddl, role' : 'none';
    const connections = 'log_connections' in params ? pgOn(params.log_connections) : on;
    return { loaded, log, connections };
  };
  return {
    row: 1, id: n.id, goldens: [],
    touches: [ns],
    title: bi('«Аудиторам нужно видеть, кто подключался к базе и кто менял её схему»', '“The auditors need to see who connected to the database and who changed its schema”'),
    message: bi(
      `${n.who.ru} пишет: «Пришедшим к нам аудиторам нужно, чтобы по базе \`${n.app}\` в тенанте \`${n.tenant}\` было видно, кто к ней подключался, кто менял её таблицы и кто раздавал права. Журналы платформы мы уже читаем, но о самой базе в них ничего такого нет. Включите, пожалуйста, это для \`${n.app}\`; базу при этом пересоздавать нельзя».`,
      `${n.who.en} writes: “The auditors who have come to us need to see, for the database \`${n.app}\` in the tenant \`${n.tenant}\`, who connected to it, who changed its tables and who granted permissions. We already read the platform’s logs, but there is nothing like that about the database itself in them. Please turn this on for \`${n.app}\`; the database must not be recreated for it.”`,
    ),
    prepare: { prepare: [tenant(n.tenant), postgres(ns, n.app)] },
    // The order's description of auditing, or of the preload list that loads pgaudit by hand.
    read: (c, since) => saw(c, since, /Enable PostgreSQL auditing|pgaudit session audit classes|Libraries loaded at server start/),
    fixed: (c) => { const e = effective(c); return ready(appIn(c, 'Postgres', n.app, ns)) && e.loaded && e.connections && logs(e.log, 'ddl') && logs(e.log, 'role'); },
    why: (c) => {
      const e = effective(c);
      if (!e.loaded && (audit(c).log !== undefined || Object.keys(pg(c).parameters ?? {}).some((k) => /^log_(dis)?connections$/i.test(k)))) return bi('Классы аудита или журнал подключений заданы, но модуль pgaudit не загружается при старте, поэтому изменения схемы и раздача прав в журнал не попадут.', 'Audit classes or connection logging are set, but the pgaudit module is not loaded at start-up, so schema changes and grants will not reach the log.');
      if (e.loaded && !(logs(e.log, 'ddl') && logs(e.log, 'role'))) return bi('Аудит включён, но в списке классов нет изменений схемы или раздачи прав, о которых просили аудиторы.', 'Auditing is on, but the list of classes lacks schema changes or permission grants, which the auditors asked about.');
      if (e.loaded && !e.connections) return bi('Аудит записывает изменения схемы и раздачу прав, но журнал подключений выключен, а аудиторы просили видеть и тех, кто подключался.', 'Auditing records schema changes and grants, but connection logging is off, while the auditors also asked to see who connected.');
      return undefined;
    },
    solution: bi(
      `В заказе Postgres \`${n.app}\` включают аудит полем \`audit.enabled: true\`. Классы по умолчанию поля \`audit.log\`, \`write, ddl, role\`, уже записывают изменения схемы и раздачу прав, а вместе с аудитом чарт включает журнал подключений и отключений (\`log_connections\`, \`log_disconnections\`). Поле описывает команда \`kubectl explain postgres.spec.audit\`. Тот же результат даёт и ручная настройка: модуль \`pgaudit\` в \`postgresql.sharedPreloadLibraries\` и параметры \`pgaudit.log\` и \`log_connections\` в \`postgresql.parameters\`. Базу при этом не пересоздают, PostgreSQL только перезапускается.`,
      `In the Postgres order \`${n.app}\`, auditing is turned on with the field \`audit.enabled: true\`. The default classes of the field \`audit.log\`, \`write, ddl, role\`, already record schema changes and grants, and with auditing the chart turns on logging of connections and disconnections (\`log_connections\`, \`log_disconnections\`). The command \`kubectl explain postgres.spec.audit\` describes the field. Setting it up by hand gives the same result: the module \`pgaudit\` in \`postgresql.sharedPreloadLibraries\` and the parameters \`pgaudit.log\` and \`log_connections\` in \`postgresql.parameters\`. The database is not recreated; PostgreSQL only restarts.`,
    ),
    goal: bi(`Аудит базы \`${n.app}\` включён, и в журнал попадают подключения, изменения схемы и раздача прав`, `Auditing of the database \`${n.app}\` is on, and connections, schema changes and grants go into the log`),
    hint: bi('В уроках такой настройки не было. Описание каждого поля заказа есть у самого API-сервера, и найти в нём нужное поле можно по словам из просьбы клиента.', 'The lessons did not show this setting. The API server itself describes every field of an order, and you can find the field by searching that description for words from the customer’s request.'),
  };
}

export interface PreloadNames { id: string; tenant: string; app: string; who: Bi }
export function preloadTicket(n: PreloadNames): TicketDef {
  const ns = `${VELLUM}-${n.tenant}`;
  const pgConf = (c: CozyFacts) => (spec(c, 'Postgres', n.app, ns).postgresql ?? {}) as { sharedPreloadLibraries?: string[]; parameters?: Record<string, unknown> };
  return {
    row: 2, id: n.id, goldens: [],
    touches: [ns],
    title: bi('«После каждого перезапуска база долго работает медленно»', '“After every restart the database is slow for a long time”'),
    message: bi(
      `${n.who.ru} пишет: «После каждого перезапуска база \`${n.app}\` в тенанте \`${n.tenant}\` полчаса отвечает медленно, пока снова не наберёт в память горячие данные. Наш администратор баз данных хочет, чтобы PostgreSQL при старте сам загружал модуль pg_prewarm и после перезапуска возвращал в память то, что было там до него. Сами мы такое включить не можем; сделайте это, пожалуйста, в заказе».`,
      `${n.who.en} writes: “After every restart the database \`${n.app}\` in the tenant \`${n.tenant}\` is slow for half an hour, until it gets the hot data back into memory. Our database administrator wants PostgreSQL to load the module pg_prewarm at start-up and, after a restart, bring back into memory what was there before it. We cannot turn this on ourselves; please do it in the order.”`,
    ),
    prepare: { prepare: [tenant(n.tenant), postgres(ns, n.app)] },
    read: (c, since) => saw(c, since, /Libraries loaded at server start|pg_prewarm/i) && saw(c, since, /sharedPreloadLibraries/),
    fixed: (c) => ready(appIn(c, 'Postgres', n.app, ns)) && (pgConf(c).sharedPreloadLibraries ?? []).includes('pg_prewarm') && !Object.keys(pgConf(c).parameters ?? {}).includes('shared_preload_libraries'),
    why: (c) => {
      if (Object.keys(pgConf(c).parameters ?? {}).includes('shared_preload_libraries')) return bi('Модуль задан через параметры сервера, а описание этого поля называет `shared_preload_libraries` среди запрещённых параметров. Для загружаемых модулей у заказа есть отдельный список.', 'The module is set through the server parameters, while the description of that field lists `shared_preload_libraries` among the blocked parameters. The order has a separate list for the modules to load.');
      return undefined;
    },
    goal: bi(`База \`${n.app}\` загружает pg_prewarm при старте`, `The database \`${n.app}\` loads pg_prewarm at start-up`),
    solution: bi(
      `Модуль добавляют в список \`postgresql.sharedPreloadLibraries\` заказа Postgres \`${n.app}\`: \`sharedPreloadLibraries: [pg_prewarm]\`. Описание поля, которое печатает \`kubectl explain postgres.spec.postgresql\`, говорит, что pg_prewarm загружается только через этот список, а параметр \`shared_preload_libraries\` в \`postgresql.parameters\` запрещён. После изменения списка PostgreSQL перезапускается на каждом экземпляре.`,
      `The module goes into the list \`postgresql.sharedPreloadLibraries\` of the Postgres order \`${n.app}\`: \`sharedPreloadLibraries: [pg_prewarm]\`. The description of the field that \`kubectl explain postgres.spec.postgresql\` prints says that pg_prewarm is loaded only through this list, while the parameter \`shared_preload_libraries\` in \`postgresql.parameters\` is blocked. After the list changes, PostgreSQL restarts on every instance.`,
    ),
    hint: bi('В уроках такой настройки не было. Описание каждого поля заказа есть у самого API-сервера, и в разделе о настройках сервера PostgreSQL сказано, какие модули можно загружать при старте и как.', 'The lessons did not show this setting. The API server itself describes every field of an order, and the part about the PostgreSQL server’s configuration says which modules may be loaded at start-up and how.'),
  };
}

export interface TlsNames { id: string; tenant: string; app: string; who: Bi }
export function redisTlsTicket(n: TlsNames): TicketDef {
  const ns = `${VELLUM}-${n.tenant}`;
  const tls = (c: CozyFacts) => (spec(c, 'Redis', n.app, ns).tls ?? {}) as { enabled?: boolean };
  return {
    row: 3, id: n.id, goldens: [],
    touches: [ns],
    title: bi('«Соединения с Redis должны быть зашифрованы»', '“Connections to Redis must be encrypted”'),
    message: bi(
      `${n.who.ru} пишет: «Служба безопасности нашла, что приложения ходят в наш Redis \`${n.app}\` в тенанте \`${n.tenant}\` без шифрования, и требует это исправить до конца недели. В нём лежат только токены входа: если они пропадут, пользователям придётся войти заново, а свои приложения на шифрованные соединения мы переключим сами в тот же день. Сделайте, пожалуйста, так, чтобы соединения с \`${n.app}\` были зашифрованы».`,
      `${n.who.en} writes: “The security team found that our applications reach our Redis \`${n.app}\` in the tenant \`${n.tenant}\` without encryption and demands that we fix it by the end of the week. It holds only sign-in tokens: if they are lost, users will have to sign in again, and we will switch our applications to encrypted connections ourselves the same day. Please make the connections to \`${n.app}\` encrypted.”`,
    ),
    prepare: {
      prepare: [tenant(n.tenant), `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: ${n.app}
  namespace: ${ns}
spec:
  replicas: 2
  size: 1Gi
`],
    },
    read: (c, since) => saw(c, since, /Enable TLS for Redis and Sentinel connections|TLS is opt-in/),
    // v1.8.0: the RedisFailover CRD refuses to turn TLS on for an existing instance
    // (x-kubernetes-validations «TLS cannot be enabled or disabled on an existing
    // RedisFailover; create a new one», redis-operator crds; README «TLS is chosen when
    // the instance is created»). The Redis order takes the change, its release fails, and
    // only a Redis ordered anew with tls.enabled comes up encrypted.
    fixed: (c) => ready(appIn(c, 'Redis', n.app, ns)) && tls(c).enabled === true,
    why: (c) => {
      if (tls(c).enabled === true && !ready(appIn(c, 'Redis', n.app, ns))) return bi('Заказ принял `tls.enabled`, но Redis не готов. Посмотрите, что сообщает его релиз: включить шифрование у работающего Redis нельзя.', 'The order accepted `tls.enabled`, but the Redis is not ready. Look at what its release reports: encryption cannot be turned on for a running Redis.');
      return undefined;
    },
    goal: bi(`Соединения с Redis \`${n.app}\` зашифрованы`, `Connections to the Redis \`${n.app}\` are encrypted`),
    solution: bi(
      `Шифрование включает поле \`tls.enabled: true\` заказа Redis (\`kubectl explain redis.spec.tls\`). У работающего Redis его включить нельзя: релиз сообщает «TLS cannot be enabled or disabled on an existing RedisFailover; create a new one». Клиент разрешил потерять токены, поэтому заказ \`${n.app}\` удаляют и заказывают заново, сразу с \`tls.enabled: true\`.`,
      `Encryption is turned on by the field \`tls.enabled: true\` of the Redis order (\`kubectl explain redis.spec.tls\`). It cannot be turned on for a running Redis: the release reports “TLS cannot be enabled or disabled on an existing RedisFailover; create a new one”. The customer allowed the tokens to be lost, so the order \`${n.app}\` is deleted and ordered again, with \`tls.enabled: true\` from the start.`,
    ),
    hint: bi('В уроках такой настройки не было. Описание каждого поля заказа есть у самого API-сервера, и в нём сказано, как включить шифрование. Если после изменения Redis не готов, прочтите сообщение его релиза: оно говорит, как быть дальше.', 'The lessons did not show this setting. The API server itself describes every field of an order, and it says how to turn encryption on. If the Redis is not ready after the change, read the message of its release: it says what to do next.'),
  };
}

/** The exam's tickets, one row each (the pool draws two of them). */
export const BEYOND_TICKETS: TicketDef[] = [
  auditTicket({ id: 'e-audit', tenant: 'treasury', app: 'journal', who: bi('Казначейство «Веллума»', 'Vellum’s treasury') }),
  preloadTicket({ id: 'e-prewarm', tenant: 'reporting', app: 'warehouse', who: bi('Команда отчётности «Веллума»', 'Vellum’s reporting team') }),
  redisTlsTicket({ id: 'e-redis-tls', tenant: 'sessions', app: 'tokens', who: bi('Команда входа «Веллума»', 'Vellum’s sign-in team') }),
];
