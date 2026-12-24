// A frontend in a tenant cluster that talks to a Postgres of the platform:
// a container with the libpq variables PGHOST (a Service of a Postgres
// application, `postgres-<name>-rw.<tenant namespace>.svc.cozy.local`), PGUSER and
// PGPASSWORD (a value or a secretKeyRef) connects every ten seconds. The
// password is checked by credentials.ts against the application's account,
// as a real server would; a refusal goes to the pod's log in libpq's words
// and makes the pod not ready (its readiness probe connects to the database).

import { apiPath, type Kube, type Obj } from '../client';
import { checkPassword } from '../credentials';
import { appendLog } from '../obs/logs';

const last = new Map<string, { at: number; ok: boolean }>();
/** Environment variables are resolved when the container starts: a changed Secret needs a new pod. */
const started = new Map<string, Record<string, string | undefined>>();
const EVERY = 10_000;

export async function databaseProbe(management: Kube, tenant: Kube, cluster: string, pod: Obj): Promise<boolean | undefined> {
  const container = (pod.spec?.containers ?? []).find((c: Obj) => (c.env ?? []).some((e: Obj) => e.name === 'PGHOST'));
  if (!container) return undefined;
  const key = `${cluster}/${pod.metadata.namespace}/${pod.metadata.name}/${pod.metadata.uid}`;
  const prev = last.get(key);
  if (prev && Date.now() - prev.at < EVERY) return prev.ok;
  const ns = pod.metadata.namespace;
  const value = async (name: string): Promise<string | undefined> => {
    const e = (container.env ?? []).find((x: Obj) => x.name === name);
    if (!e) return undefined;
    if (e.value !== undefined) return String(e.value);
    const ref = e.valueFrom?.secretKeyRef;
    if (!ref) return undefined;
    const secret = await tenant.getOr(apiPath('v1', 'secrets', ns, ref.name));
    const data = secret?.data?.[ref.key];
    return data === undefined ? undefined : atob(data);
  };
  let envs = started.get(key);
  if (!envs) { envs = { PGHOST: await value('PGHOST'), PGUSER: await value('PGUSER'), PGPASSWORD: await value('PGPASSWORD') }; started.set(key, envs); if (started.size > 500) started.delete(started.keys().next().value!); }
  const host = envs.PGHOST ?? '';
  const user = envs.PGUSER ?? 'app';
  const password = envs.PGPASSWORD ?? '';
  // From a pod of a tenant cluster only the full name in the platform's cluster domain resolves: on Cozystack 1.8.0
  // `postgres-orders-rw.<ns>.svc.cozy.local` answered, while `postgres-orders-rw.<ns>` and `….svc` did not
  // (golden workshop-2026-12-23/19-tenant-cluster-to-postgres.txt).
  const m = /^postgres-([a-z0-9-]+?)-(rw|ro|r)\.([a-z0-9-]+)\.svc\.cozy\.local\.?$/.exec(host);
  let ok = false;
  let error = `could not translate host name "${host}" to address: Name or service not known`;
  if (m) {
    error = `FATAL:  password authentication failed for user "${user}"`;
    ok = await checkPassword(management, { ns: m[3], app: m[1], kind: 'Postgres', user, password, error, address: `pod ${cluster}/${ns}/${pod.metadata.name}` });
  }
  // libpq's connection failure as an application prints it.
  if (!ok) appendLog(`${cluster}/${ns}`, pod.metadata.name, container.name, `${new Date().toISOString()} connection to server at "${host}", port 5432 failed: ${error}`);
  last.set(key, { at: Date.now(), ok });
  if (last.size > 500) last.delete(last.keys().next().value!);
  return ok;
}
