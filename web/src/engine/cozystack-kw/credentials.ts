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
      data: { username: btoa(tmpl.spec?.username ?? ''), password: btoa(await scramVerifier(randomPassword())) },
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
      if (!templates.length) return;
      const secrets = ((await kube.get(`/api/v1/secrets?labelSelector=${encodeURIComponent('credentials.cozystack.io/account=true')}`)).items ?? []) as Obj[];
      for (const tmpl of templates) {
        if (tmpl.metadata.deletionTimestamp) continue;
        const ns = tmpl.metadata.namespace;
        let sec = secrets.find((s) => s.metadata.namespace === ns && s.metadata.name === `${tmpl.metadata.name}${SUFFIX}`);
        if (!sec) {
          const release = tmpl.metadata.annotations?.[ANN.release];
          const hr = release ? await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, release)) : undefined;
          if (hr?.metadata?.annotations?.[ANN.seed] === 'true') {
            await seed(tmpl);
            sec = await kube.getOr(apiPath('v1', 'secrets', ns, `${tmpl.metadata.name}${SUFFIX}`));
          }
        }
        await mirror(tmpl, sec).catch((e) => onLog(`credential ${ns}/${tmpl.metadata.name}: ${String(e)}`));
      }
    } catch (e) {
      onLog(`credentials: ${String(e)}`);
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(() => void tick(), everyMs);
  void tick();
  return { stop: () => clearInterval(timer) };
}
