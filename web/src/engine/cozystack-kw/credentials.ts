// The account side of the Cozystack credentials API (new in 1.8), as
// cozystack-controller's CredentialTemplate controller does it
// (internal/controller/credentialtemplate_controller.go of the release):
//
// - a release the API created carries credentials.cozystack.io/seed=true, so
//   the controller seeds each account Secret <template>.account with a random
//   password nobody holds, stored as a SCRAM-SHA-256 verifier, origin NotIssued;
// - it mirrors the Secret's record (origin, who, when, history) into the
//   template's status, which is all cozystack-api reads: the Credential view
//   (`kubectl get credentials.core.cozystack.io`) and the mint and revoke
//   subresources are served by the real cozystack-api in cozy.wasm, which
//   writes the Secret itself and returns the new password once.
//
// psql in the tab checks a password against the stored verifier (verify()).

import { apiPath, Kube, type Obj } from './client';
import { registerFacts, registerState } from './ext';
import { emitFailure } from './obs/logs';

const TEMPLATES = '/apis/cozystack.io/v1alpha1/credentialtemplates';
const ACTOR = 'system:serviceaccount:cozy-system:cozystack-controller';
const SUFFIX = '.account';
const ANN = {
  origin: 'credentials.cozystack.io/origin',
  at: 'credentials.cozystack.io/at',
  by: 'credentials.cozystack.io/by',
  history: 'credentials.cozystack.io/history',
  format: 'credentials.cozystack.io/format',
  seed: 'credentials.cozystack.io/seed',
  release: 'meta.helm.sh/release-name',
};
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ITERATIONS = 4096;

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const at = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

/** account.MapName: the user name lowercased, every character outside [a-z0-9-] replaced by "-". */
export const accountName = (user: string) => user.toLowerCase().replace(/[^a-z0-9-]/g, '-');

/** The account Secret of a user of a release: <release>.<account>.account. */
export const accountSecret = (release: string, user: string) => `${release}.${accountName(user)}${SUFFIX}`;

function randomPassword(): string {
  const out: string[] = [];
  const buf = new Uint8Array(64);
  while (out.length < 32) {
    crypto.getRandomValues(buf);
    for (const b of buf) if (b < 248 && out.length < 32) out.push(ALPHABET[b % ALPHABET.length]);
  }
  return out.join('');
}

async function hmac(key: Uint8Array, data: string | Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, (typeof data === 'string' ? new TextEncoder().encode(data) : data) as BufferSource));
}

async function salted(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, k, 256));
}

/** format.Encode("scram-sha-256"): SCRAM-SHA-256$<iterations>:<salt>$<StoredKey>:<ServerKey>, as PostgreSQL stores it. */
export async function scramVerifier(password: string, salt = crypto.getRandomValues(new Uint8Array(16)), iterations = ITERATIONS): Promise<string> {
  const s = await salted(password, salt, iterations);
  const stored = new Uint8Array(await crypto.subtle.digest('SHA-256', (await hmac(s, 'Client Key')) as BufferSource));
  const server = await hmac(s, 'Server Key');
  return `SCRAM-SHA-256$${iterations}:${b64(salt)}$${b64(stored)}:${b64(server)}`;
}

/** Whether a password matches a stored SCRAM-SHA-256 verifier (the check PostgreSQL makes at login). */
export async function verify(password: string, verifier: string): Promise<boolean> {
  const m = /^SCRAM-SHA-256\$(\d+):([^$]+)\$([^:]+):(.+)$/.exec(verifier.trim());
  if (!m) return false;
  return (await scramVerifier(password, unb64(m[2]), Number(m[1]))) === verifier.trim();
}

/** The stored value of a user's account, or undefined when the account has no Secret (nobody can log in). */
export async function storedVerifier(kube: Kube, ns: string, release: string, user: string): Promise<string | undefined> {
  const sec = await kube.getOr(apiPath('v1', 'secrets', ns, accountSecret(release, user)));
  const v = sec?.data?.password;
  return v ? atob(v) : undefined;
}

export interface CredentialController { stop(): void }

export function startCredentials(kube: Kube, onLog: (s: string) => void = () => {}, everyMs = 1500): CredentialController {
  const seed = async (tmpl: Obj) => {
    const record = { origin: 'NotIssued', at: at(), by: ACTOR, history: [{ operation: 'Create', at: at(), by: ACTOR }] };
    await kube.ensure(apiPath('v1', 'secrets', tmpl.metadata.namespace), {
      apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/basic-auth',
      metadata: {
        name: `${tmpl.metadata.name}${SUFFIX}`, namespace: tmpl.metadata.namespace,
        labels: { ...(tmpl.spec?.secret?.labels ?? {}), 'credentials.cozystack.io/account': 'true' },
        annotations: { [ANN.format]: tmpl.spec?.format?.name ?? 'scram-sha-256', [ANN.origin]: record.origin, [ANN.at]: record.at, [ANN.by]: record.by, [ANN.history]: JSON.stringify(record.history) },
        ownerReferences: [{ apiVersion: 'cozystack.io/v1alpha1', kind: 'CredentialTemplate', name: tmpl.metadata.name, uid: tmpl.metadata.uid, controller: true, blockOwnerDeletion: true }],
      },
      data: { username: btoa(tmpl.spec?.username ?? ''), password: btoa(await encodePassword(tmpl.spec?.format?.name ?? 'scram-sha-256', randomPassword())) },
    });
  };

  // mirror(): the template's status follows the account Secret's record.
  const mirror = async (tmpl: Obj, sec: Obj | undefined) => {
    const a = sec?.metadata?.annotations ?? {};
    let history: Obj[] = [];
    try { history = JSON.parse(a[ANN.history] ?? '[]') ?? []; } catch { history = []; }
    const status: Obj = sec
      ? { secretResourceVersion: sec.metadata.resourceVersion, password: { origin: a[ANN.origin] || 'NotIssued', by: a[ANN.by] ?? '', ...(a[ANN.at] ? { at: a[ANN.at] } : {}) }, history, observedGeneration: tmpl.metadata.generation ?? 1 }
      : { secretResourceVersion: '', password: { origin: 'NotIssued' }, history: null, observedGeneration: tmpl.metadata.generation ?? 1 };
    const cur = tmpl.status ?? {};
    if (cur.secretResourceVersion === status.secretResourceVersion && cur.password?.origin === status.password.origin && JSON.stringify(cur.history ?? null) === JSON.stringify(status.history ?? null) && cur.observedGeneration === status.observedGeneration) return;
    await kube.merge(apiPath('cozystack.io/v1alpha1', 'credentialtemplates', tmpl.metadata.namespace, tmpl.metadata.name, 'status'), { status });
  };

  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const templates = ((await kube.get(TEMPLATES)).items ?? []) as Obj[];
      const secrets = ((await kube.get(`/api/v1/secrets?labelSelector=${encodeURIComponent('credentials.cozystack.io/account=true')}`)).items ?? []) as Obj[];
      // An account cannot outlive its template, even while the tab's GC is delayed.
      for (const sec of secrets) {
        const owner = sec.metadata.ownerReferences?.find((o: Obj) => o.kind === 'CredentialTemplate');
        if (owner && !templates.some((t) => t.metadata.namespace === sec.metadata.namespace && t.metadata.uid === owner.uid)) {
          await kube.del(apiPath('v1', 'secrets', sec.metadata.namespace, sec.metadata.name));
        }
      }
      for (const tmpl of templates) {
        if (tmpl.metadata.deletionTimestamp) continue;
        const ns = tmpl.metadata.namespace;
        let sec = secrets.find((s) => s.metadata.namespace === ns && s.metadata.name === `${tmpl.metadata.name}${SUFFIX}` && !s.metadata.deletionTimestamp && s.metadata.ownerReferences?.some((o: Obj) => o.uid === tmpl.metadata.uid));
        if (!sec) {
          const release = tmpl.metadata.annotations?.[ANN.release];
          const hr = release ? await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, release)) : undefined;
          if (hr?.metadata?.annotations?.[ANN.seed] === 'true') {
            await seed(tmpl);
            sec = await kube.getOr(apiPath('v1', 'secrets', ns, `${tmpl.metadata.name}${SUFFIX}`));
          }
        }
        if (sec) observeAccount(sec);
        await mirror(tmpl, sec).catch((e) => onLog(`credential ${ns}/${tmpl.metadata.name}: ${String(e)}`));
      }
    } catch (e) {
      onLog(`credentials: ${String(e)}`);
    } finally {
      busy = false;
    }
  };
  const unwatch = kube.informer('/api/v1/secrets?labelSelector=credentials.cozystack.io%2Faccount%3Dtrue', (type, sec) => {
    if (type !== 'DELETED') observeAccount(sec);
  });
  const timer = setInterval(() => void tick(), everyMs);
  void tick();
  return { stop: () => { clearInterval(timer); unwatch(); } };
}

// Cozystack v1.8.0 pkg/credentials/format/format.go: these are the four
// supported formats. Only the Postgres chart currently emits templates;
// MariaDB, ClickHouse, RabbitMQ, Redis, Bucket and MongoDB retain Secrets.
export type PasswordFormat = 'scram-sha-256' | 'mysql-native' | 'sha256' | 'plaintext';
export async function encodePassword(format: string, password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
  switch (format) {
    case 'scram-sha-256': return scramVerifier(password);
    case 'plaintext': return password;
    case 'sha256': return hex(await crypto.subtle.digest('SHA-256', bytes));
    case 'mysql-native': return '*' + hex(await crypto.subtle.digest('SHA-1', await crypto.subtle.digest('SHA-1', bytes))).toUpperCase();
    default: throw new Error(`unknown password format "${format}"`);
  }
}

export interface ConnectionAttempt {
  ns: string;
  app: string;
  kind: string;
  user: string;
  result: string;
  at: number;
  /** Whether the client used TLS, when the client reports it (psql). */
  tls?: boolean;
  /** The address the client connected to (a Service name or an external address). */
  address?: string;
}
export interface PasswordCheck {
  ns: string;
  /** Application name, without the chart prefix. */
  app: string;
  kind: string;
  user: string;
  password: string;
  /** Optional explicit reference for operator-owned or custom-user Secrets. */
  secret?: { name: string; key: string; format?: PasswordFormat; usernameKey?: string };
  /** The client's native refusal text, recorded verbatim in facts. */
  error: string;
  tls?: boolean;
  address?: string;
}
const connections: ConnectionAttempt[] = [];
export function recordConnection(attempt: Omit<ConnectionAttempt, 'at'>, at = Date.now()): void {
  connections.push({ ...attempt, at });
  if (connections.length > 1000) connections.splice(0, connections.length - 1000);
}

/** Shared entry point for E1 clients; reads the current Secret on every login. */
export async function checkPassword(kube: Kube, check: PasswordCheck): Promise<boolean> {
  const { ns, app, kind, user, password } = check;
  const release = `${kind.toLowerCase()}-${app}`;
  let ok = false;
  if (kind === 'Postgres' && !check.secret) {
    const template = await kube.getOr(apiPath('cozystack.io/v1alpha1', 'credentialtemplates', ns, `${release}.${accountName(user)}`));
    const secret = template && !template.metadata.deletionTimestamp && template.spec?.username === user
      ? await kube.getOr(apiPath('v1', 'secrets', ns, accountSecret(release, user))) : undefined;
    const stored = secret?.data?.password;
    // Refuse revoked accounts immediately, without waiting for template status mirroring.
    ok = !!stored && !secret?.metadata?.deletionTimestamp && secret?.metadata.annotations?.[ANN.origin] !== 'Revoked' && await verify(password, atob(stored));
  } else {
    // Chart sources: mariadb/users.yaml, clickhouse/clickhouse.yaml,
    // rabbitmq/rabbitmq.yaml, redis/redisfailover.yaml, mongodb/credentials.yaml,
    // system/bucket/templates/user-credentials.yaml at v1.8.0.
    const refs: Record<string, PasswordCheck['secret']> = {
      MariaDB: { name: `${release}-credentials`, key: user },
      ClickHouse: { name: `${release}-credentials`, key: user },
      Redis: { name: `${release}-auth`, key: 'password' },
      RabbitMQ: { name: `${release}-${user.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[_ ]/g, '-').toLowerCase()}-credentials`, key: 'password', usernameKey: 'username' },
      MongoDB: { name: `${release}-credentials`, key: 'password', usernameKey: 'username' },
      Bucket: { name: `${release}-${user}-credentials`, key: 'secretKey' },
    };
    const ref = check.secret ?? refs[kind];
    const secret = ref && await kube.getOr(apiPath('v1', 'secrets', ns, ref.name));
    const value = ref && secret?.data?.[ref.key];
    if (ref && value && !secret?.metadata?.deletionTimestamp && (!ref.usernameKey || atob(secret?.data?.[ref.usernameKey] ?? '') === user)) {
      const stored = atob(value);
      ok = ref.format === 'scram-sha-256' ? await verify(password, stored) : await encodePassword(ref.format ?? 'plaintext', password) === stored;
    }
  }
  recordConnection({ ns, app, kind, user, result: ok ? 'ok' : check.error, ...(check.tls === undefined ? {} : { tls: check.tls }), ...(check.address ? { address: check.address } : {}) });
  if (!ok) {
    const pods: Obj[] = (await kube.get(`/api/v1/namespaces/${ns}/pods`).catch(() => ({ items: [] }))).items ?? [];
    const pod = pods.find((p) => p.metadata.labels?.['cnpg.io/cluster'] === release && p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary')
      ?? pods.find((p) => p.metadata.labels?.['cnpg.io/cluster'] === release || p.metadata.labels?.['app.kubernetes.io/instance'] === release);
    // PostgreSQL logs rejected logins; other clients emit their own native server events.
    if (pod && kind === 'Postgres') emitFailure(ns, pod.metadata.name, 'postgres', 'password', user);
  }
  return ok;
}

interface AccountCount { uid: string; rv: string; value?: string; history: Obj[]; mints: number; revokes: number }
const counts = new Map<string, AccountCount>();
/** A removed managed role must not fall back to C0's unmanaged bootstrap login. */
export function wasManagedAccount(ns: string, release: string, user: string): boolean {
  return counts.has(`${ns}/${accountSecret(release, user)}`);
}

/** The real API caps history at ten entries, newest first (account/account.go). */
export function observeAccount(sec: Obj): void {
  const key = `${sec.metadata.namespace}/${sec.metadata.name}`;
  const old = counts.get(key);
  if (old && old.uid === sec.metadata.uid && /^\d+$/.test(old.rv) && /^\d+$/.test(sec.metadata.resourceVersion) && BigInt(old.rv) >= BigInt(sec.metadata.resourceVersion)) return;
  let history: Obj[];
  try { history = JSON.parse(sec.metadata.annotations?.[ANN.history] ?? '[]'); } catch { return; }
  if (!Array.isArray(history)) return;
  const prev = old?.uid === sec.metadata.uid ? old : undefined;
  let added = history.length;
  if (prev) {
    // Compare overlapping suffix/prefix, preserving duplicate operations in the same second.
    for (let n = 0; n <= history.length; n++) {
      const overlap = history.slice(n);
      if (overlap.length && JSON.stringify(overlap) === JSON.stringify(prev.history.slice(0, overlap.length))) { added = n; break; }
    }
    // A full, identical history can still be a successful repeated operation.
    if (added === 0 && history.length === 10 && sec.data?.password && sec.data.password !== prev.value) added = 1;
  }
  const recent = history.slice(0, added);
  counts.set(key, {
    uid: sec.metadata.uid, rv: sec.metadata.resourceVersion, value: sec.data?.password, history,
    mints: (prev?.mints ?? 0) + recent.filter((h) => h.operation === 'Mint').length,
    revokes: (prev?.revokes ?? 0) + recent.filter((h) => h.operation === 'Revoke').length,
  });
}

export async function credentialFacts(kube: Kube) {
  // Golden 04-postgres-credentials.txt: use the actual Credential projection,
  // including its application mapping, rather than infer one from a name.
  const templates = await kube.get(TEMPLATES);
  const namespaces = [...new Set<string>((templates.items ?? []).map((c: Obj) => c.metadata.namespace))];
  const lists = await Promise.all(namespaces.map((ns) => kube.get(apiPath('core.cozystack.io/v1alpha1', 'credentials', ns))));
  return lists.flatMap((list) => list.items ?? []).map((c: Obj) => {
    const ns = c.metadata.namespace;
    const { name: app, kind } = c.spec.application;
    const user = c.spec.user;
    const count = counts.get(`${ns}/${c.metadata.name}.account`);
    return {
      ns, app, kind, user, state: c.status?.password?.origin ?? 'NotIssued',
      mints: count?.mints ?? 0, revokes: count?.revokes ?? 0,
      connections: connections.filter((x) => x.ns === ns && x.app === app && x.kind === kind && x.user === user).map((x) => ({ ...x })),
    };
  });
}
registerFacts('credentials', async (tab) => ({ credentials: await credentialFacts(tab.client), credentialConnections: connections.map((x) => ({ ...x })) }));
registerState('credentials', {
  async save() { return { counts: [...counts], connections: [...connections] }; },
  async load(value) {
    const data = value as { counts?: [string, AccountCount][]; connections?: ConnectionAttempt[] } | undefined;
    counts.clear();
    for (const [k, v] of data?.counts ?? []) counts.set(k, v);
    connections.splice(0, connections.length, ...(data?.connections ?? []).slice(-1000));
  },
});
