// Checks shared by the C1 labs of modules 5-8 (Redis, Kafka, RabbitMQ,
// buckets, backups, virtual machines). They read CozyFacts
// (engine/cozystack-kw/lab-types.ts) the way the C0 labs do.

import type { CozyFacts, PrepareStep, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import { TENANT_ACADEMY } from '../../c0/labs/common';

export { NS, TENANT_ACADEMY, app, isTrue, livePods, release, typedOk } from '../../c0/labs/common';

/** A command the learner ran (a plain run, a watch still running, or one stopped with Ctrl+C). */
export const ran = (t: TypedFact) => [0, 130, -1].includes(t.exit);

/**
 * A `kubectl get` of an application kind the learner typed printed the row of
 * `name` with True under READY and WORKLOADS (columns of every
 * apps.cozystack.io kind: NAME READY WORKLOADS AGE VERSION).
 */
export const seenReady = (c: CozyFacts, kind: RegExp, name: string) =>
  c.typed.some((x) => ran(x) && new RegExp(`\\bget\\s+(${kind.source})(\\.apps\\.cozystack\\.io)?\\b`).test(x.line) && new RegExp(`^${name}\\s+True\\s+True\\s`, 'm').test(x.out));

/** Lines the learner typed after the stage-clock moment `at` that match `line`, oldest first. */
export const typedAfter = (c: CozyFacts, at: number, line: RegExp) => c.typed.filter((t) => t.at >= at && line.test(t.line));

/** The connection outcomes the clients recorded (credentialConnections). */
export const connections = (c: CozyFacts) => c.credentialConnections ?? [];

/**
 * The outputs of the SQL lines the learner typed in psql sessions opened to a
 * host matching `host` (the recorder marks lines typed inside psql with "psql> ").
 */
export function psqlOutputs(c: CozyFacts, host: RegExp): TypedFact[] {
  const out: TypedFact[] = [];
  let inside = false;
  for (const t of [...c.typed].sort((a, b) => a.at - b.at)) {
    if (t.line.startsWith('psql> ')) { if (inside) out.push(t); continue; }
    inside = /^psql\b/.test(t.line) && host.test(t.line) && t.exit === 0;
  }
  return out;
}

/**
 * Tenant academy created and Ready: its chart has bound the tenant's roles,
 * so the learner's first command as erin is not refused while the tenant is
 * still being installed (a direct link boots a fresh platform).
 */
export const ACADEMY: (string | PrepareStep)[] = [TENANT_ACADEMY, { wait: { args: ['tenants.apps.cozystack.io', '-n', 'tenant-root', 'academy'], match: '^academy\\s+True\\b', timeoutSec: 600 } }];
