// Checks shared by the C1 labs of modules 5-8 (Redis, Kafka, RabbitMQ,
// buckets, backups, virtual machines). They read CozyFacts
// (engine/cozystack-kw/lab-types.ts) the way the C0 labs do.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, LabSetup, PrepareStep, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import { psqlQueries } from '../../labs/cmd';
import { NS as TENANT_NS, TENANT_ACADEMY } from '../../c0/labs/common';

export { NS, TENANT_ACADEMY, app, isTrue, livePods, release, typedOk } from '../../c0/labs/common';

/** A command the learner ran (a plain run, a watch still running, or one stopped with Ctrl+C). */
export const ran = (t: TypedFact) => [0, 130, -1].includes(t.exit);

/**
 * A `kubectl get` of an application kind the learner typed printed the row of
 * `name` with True under READY and WORKLOADS (columns of every
 * apps.cozystack.io kind: NAME READY WORKLOADS AGE VERSION).
 */
/**
 * Not for goals that name a state: «goals tick by themselves once the platform reaches the state», and a
 * Ready goal that waited for a command stayed unticked (personas C1 round 2, 18.12.2026).
 */
export const seenReady = (c: CozyFacts, kind: RegExp, name: string) =>
  c.typed.some((x) => ran(x) && new RegExp(`\\bget\\s+(${kind.source})(\\.apps\\.cozystack\\.io)?\\b`).test(x.line) && new RegExp(`^${name}\\s+True\\s+True\\s`, 'm').test(x.out));

/** Lines the learner typed after the stage-clock moment `at` that match `line`, oldest first. */
export const typedAfter = (c: CozyFacts, at: number, line: RegExp) => c.typed.filter((t) => t.at >= at && line.test(t.line));

/** The connection outcomes the clients recorded (credentialConnections). */
export const connections = (c: CozyFacts) => c.credentialConnections ?? [];

/**
 * The SQL the learner ran through psql to a host matching `host`: lines typed
 * in a psql session (the recorder marks them "psql> ") and queries given with
 * `psql -c` (review round 24.12.2026: a row added with -c did not count), each
 * as a fact whose line is "psql> <query>" and whose output is what psql printed.
 */
export function psqlOutputs(c: CozyFacts, host: RegExp): TypedFact[] {
  return psqlQueries(c, host).map((q) => ({ ...q.fact, line: `psql> ${q.sql}`, out: q.out, at: q.at }));
}

/**
 * Tenant academy created and Ready: its chart has bound the tenant's roles,
 * so the learner's first command as erin is not refused while the tenant is
 * still being installed (a direct link boots a fresh platform).
 */
export const ACADEMY: (string | PrepareStep)[] = [TENANT_ACADEMY, { wait: { args: ['tenants.apps.cozystack.io', '-n', 'tenant-root', 'academy'], match: '^academy\\s+True\\b', timeoutSec: 600 } }];

/**
 * The quota of academy from module 5 on: the platform team raises it before
 * the module. Measured in course order (tests/cozystack-c1-walk-e2e.test.ts):
 * the tenant comes to module 5 with 5.5 CPUs of limits and 43 GiB of claims
 * (Postgres orders, MariaDB billing, ClickHouse analytics); Redis cache adds
 * 3.25 CPUs, Kafka with three brokers and three KRaft controllers 6.5 CPUs
 * (with the entity operator) and 21 GiB (3 × 2Gi data, 3 × 5Gi
 * controllerStorageSize) until its lab frees them, RabbitMQ 3 CPUs and 15 GiB
 * (3 × 5Gi: on 2Gi volumes every node raises the disk free alarm), the tenant's own SeaweedFS of module 6
 * about 7.25 CPUs and 30 GiB, then the restored databases of module 7 and the
 * machine billing of module 8 (u1.small, 20 + 3 GiB of disks, a second pod
 * while it migrates).
 */
export const BROKERS_QUOTA = { cpu: '32', memory: '48Gi', storage: '160Gi' };

const gib = (q: string) => { const m = /^(\d+(?:\.\d+)?)(Gi|Mi|Ti)?$/.exec(q.trim()); return m ? Number(m[1]) * ({ Mi: 1 / 1024, Gi: 1, Ti: 1024 } as Record<string, number>)[m[2] ?? 'Gi'] : 0; };

/** Tenant academy has at least `quota` (raised as the platform administrator, never lowered: module 9 raises it further). */
export async function ensureQuotaAtLeast(s: LabSetup, quota: { cpu: string; memory: string; storage: string }): Promise<void> {
  const r = await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', 'json']);
  if (r.code !== 0) return;
  const cur = (JSON.parse(r.stdout).spec?.resourceQuotas ?? {}) as Record<string, string>;
  const raise: Record<string, string> = {};
  if (Number(cur.cpu ?? 0) < Number(quota.cpu)) raise.cpu = quota.cpu;
  if (gib(String(cur.memory ?? '0')) < gib(quota.memory)) raise.memory = quota.memory;
  if (gib(String(cur.storage ?? '0')) < gib(quota.storage)) raise.storage = quota.storage;
  if (!Object.keys(raise).length) return;
  const p = await s.kubectl(['patch', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '--type', 'merge', '-p', JSON.stringify({ spec: { resourceQuotas: raise } })]);
  if (p.code) throw new Error(`quota of academy: ${p.stderr}`);
  await s.until(bi('увеличенная квота academy', 'the raised quota of academy'), async () => {
    const q = await s.kubectl(['get', 'resourcequota', 'tenant-quota', '-n', TENANT_NS, '-o', 'jsonpath={.status.hard.limits\\.cpu}']);
    return q.code === 0 && Number(q.stdout.trim()) >= Number(raise.cpu ?? 0);
  });
}
