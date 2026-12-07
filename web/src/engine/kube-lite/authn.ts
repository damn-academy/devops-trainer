// Who a kubectl request is (module 7 of Kubernetes Deep Dive): the
// credentials of a kubeconfig user, service-account tokens (TokenRequest),
// client certificates signed through a CertificateSigningRequest, `kubectl
// auth whoami`, `kubectl config set-cluster|set-credentials` and `kubectl
// certificate approve|deny`.
//
// Nothing here is real cryptography. A token is a JWT-shaped string with the
// claims kube-apiserver puts there and a signature the simulator computes
// with its own key; a certificate is a DER structure with the subject of the
// request and the public key of the CSR, "signed" the same way. That is
// enough for what the lessons show: a decoded token reads like the real one,
// a token of a deleted account stops working, a certificate needs its key.

import YAML from 'yaml';
import { ApiError, type Cluster } from './cluster';
import { identity } from './rbac';
import { age, hex, iso, pad, sha256, type Obj } from './util';
import type { Principal } from './audit';

const AUDIENCE = 'https://kubernetes.default.svc.cluster.local';
const UNAUTHORIZED = 'error: You must be logged in to the server (Unauthorized)';
/** The admin certificate of the default kubeconfig (state.ts kubeconfigYaml). */
const ADMIN_CERT = 'LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUJrVENDQVRlZ0F3SUJBZ0lJUkVEQUNURUQKLS0tLS1FTkQgQ0VSVElGSUNBVEUtLS0tLQo=';

export const ADMIN: Principal = { user: 'admin', uid: 'admin', groups: ['system:masters', 'system:authenticated'] };
/** Whom kube-apiserver (--anonymous-auth=true, the default) makes of a request no authenticator recognises and that carries no bearer token or client certificate. */
/**
 * Engines that issue client certificates of their own (module 9's kubeadm
 * node) recognise them here: a hook returns the principal of a certificate
 * it issued, or null to leave it to the simulator's own check.
 */
export const CERT_AUTHENTICATORS: ((c: Cluster, certPem: string) => Principal | null)[] = [];
export const ANONYMOUS: Principal = { user: 'system:anonymous', groups: ['system:unauthenticated'] };

/** A principal from a plain user name and groups (impersonation, the trainer's named users). */
export function principalOf(user: string, groups: string[] = []): Principal {
  if (user === 'default' || user === 'admin') return groups.length ? { user: 'admin', groups: identity('admin', groups).groups } : ADMIN;
  return { user, groups: identity(user, groups).groups };
}

// ── bytes ──

const bytesOf = (s: string) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
const latin1 = (b: Uint8Array) => String.fromCharCode(...b);
const b64bytes = (b: Uint8Array) => btoa(latin1(b));
const unb64bytes = (s: string) => bytesOf(atob(s.replace(/\s+/g, '')));
const b64url = (b: Uint8Array) => b64bytes(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => unb64bytes(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
const utf8 = (s: string) => new TextEncoder().encode(s);
const fromUtf8 = (b: Uint8Array) => new TextDecoder().decode(b);
const digest = (...parts: (string | Uint8Array)[]) => sha256(parts.map((p) => (typeof p === 'string' ? p : hex(p))).join('\u0000'));

/** The simulator's signing key, kept with the cluster (snapshots carry it). */
function key(c: Cluster): string {
  const auth = (c.ext.auth ??= {}) as Obj;
  auth.key ??= hex(sha256(`kube-lite-signer:${Math.random()}:${Date.now()}`));
  return auth.key;
}

let serial = 0;
function uuid(c: Cluster): string {
  const h = hex(digest(key(c), 'uuid', String(++serial), String(c.now)));
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// ── service-account tokens ──

/** TokenRequest: a JWT for the service account, valid `seconds` from the cluster's now. */
export function issueToken(c: Cluster, sa: Obj, seconds: number, audiences: string[]): { token: string; expires: number } {
  const now = Math.floor(c.now / 1000);
  const header = { alg: 'ES256', kid: b64url(digest(key(c), 'kid')) };
  const claims = {
    aud: audiences,
    exp: now + seconds,
    iat: now,
    iss: AUDIENCE,
    jti: uuid(c),
    'kubernetes.io': { namespace: sa.metadata.namespace, serviceaccount: { name: sa.metadata.name, uid: sa.metadata.uid } },
    nbf: now,
    sub: `system:serviceaccount:${sa.metadata.namespace}:${sa.metadata.name}`,
  };
  const body = `${b64url(utf8(JSON.stringify(header)))}.${b64url(utf8(JSON.stringify(claims)))}`;
  return { token: `${body}.${signature(c, body)}`, expires: (now + seconds) * 1000 };
}

function signature(c: Cluster, body: string): string {
  const k = key(c);
  return b64url(new Uint8Array([...digest(k, '1', body), ...digest(k, '2', body)]));
}

/** The principal of a token the simulator issued, or null: bad signature, expired, wrong audience, account gone or re-created. */
export function verifyToken(c: Cluster, token: string): Principal | null {
  const parts = token.split('.');
  if (parts.length !== 3 || signature(c, `${parts[0]}.${parts[1]}`) !== parts[2]) return null;
  let claims: Obj;
  try {
    claims = JSON.parse(fromUtf8(unb64url(parts[1])));
  } catch {
    return null;
  }
  const now = c.now / 1000;
  if (claims.iss !== AUDIENCE || !(claims.aud ?? []).includes(AUDIENCE) || claims.exp <= now || claims.nbf > now + 60) return null;
  const ref = claims['kubernetes.io'] ?? {};
  const sa = c.get('ServiceAccount', ref.namespace, ref.serviceaccount?.name ?? '');
  if (!sa || sa.metadata.uid !== ref.serviceaccount?.uid || sa.metadata.deletionTimestamp) return null;
  const ns = ref.namespace;
  return {
    user: `system:serviceaccount:${ns}:${sa.metadata.name}`,
    uid: sa.metadata.uid,
    groups: ['system:serviceaccounts', `system:serviceaccounts:${ns}`, 'system:authenticated'],
    extra: { 'authentication.kubernetes.io/credential-id': [`JTI=${claims.jti}`] },
  };
}

/** `kubectl create token SA`: the TokenRequest the API server answers, or the error kubectl prints. */
export function tokenRequest(c: Cluster, ns: string, name: string, duration: string | undefined, audiences: string[]): Obj {
  const sa = c.get('ServiceAccount', ns, name);
  if (!sa) throw new ApiError(404, 'NotFound', `serviceaccounts "${name}" not found`);
  let seconds = 3600;
  if (duration !== undefined) {
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(duration);
    if (!m || !duration) throw new ApiError(400, 'BadRequest', `invalid argument "${duration}" for "--duration" flag: time: invalid duration "${duration}"`, true);
    seconds = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
    if (seconds < 600) throw new ApiError(422, 'Invalid', `TokenRequest.authentication.k8s.io "${name}" is invalid: spec.expirationSeconds: Invalid value: ${seconds}: may not specify a duration less than 10 minutes`);
  }
  const aud = audiences.length ? audiences : [AUDIENCE];
  const { token, expires } = issueToken(c, sa, seconds, aud);
  return {
    apiVersion: 'authentication.k8s.io/v1',
    kind: 'TokenRequest',
    metadata: { creationTimestamp: iso(c.now), name, namespace: ns, uid: sa.metadata.uid },
    spec: { audiences: aud, boundObjectRef: null, expirationSeconds: seconds },
    status: { expirationTimestamp: iso(expires), token },
  };
}

/** Tokens a scenario hands out as they are (K8sSetup.deployerKey): token → the kubeconfig user it belongs to. */
export function registerStaticTokens(c: Cluster, kubeconfig: string | undefined): void {
  if (!kubeconfig) return;
  try {
    const raw = YAML.parse(kubeconfig) as Obj;
    const auth = (c.ext.auth ??= {}) as Obj;
    auth.static ??= {};
    for (const u of raw?.users ?? []) if (u?.user?.token) auth.static[u.user.token] = u.name;
  } catch {
    // Not a kubeconfig: nothing to register.
  }
}

// ── certificates ──

/** DER: tag, length, content. */
function der(tag: number, content: Uint8Array | number[]): Uint8Array {
  const body = content instanceof Uint8Array ? content : new Uint8Array(content);
  const n = body.length;
  const len = n < 0x80 ? [n] : n < 0x100 ? [0x81, n] : [0x82, n >> 8, n & 0xff];
  return new Uint8Array([tag, ...len, ...body]);
}
const seq = (...items: Uint8Array[]) => der(0x30, items.flatMap((i) => [...i]));
const set = (...items: Uint8Array[]) => der(0x31, items.flatMap((i) => [...i]));
function oid(s: string): Uint8Array {
  const [a, b, ...rest] = s.split('.').map(Number);
  const out = [a * 40 + b];
  for (const n of rest) {
    const chunk = [n & 0x7f];
    for (let v = n >> 7; v; v >>= 7) chunk.unshift((v & 0x7f) | 0x80);
    out.push(...chunk);
  }
  return der(0x06, out);
}
const utf8Str = (s: string) => der(0x0c, utf8(s));
const OID_CN = '2.5.4.3';
const OID_O = '2.5.4.10';
const OID_ECDSA_SHA256 = '1.2.840.10045.4.3.2';
function name(cn: string, orgs: string[]): Uint8Array {
  return seq(...orgs.map((o) => set(seq(oid(OID_O), utf8Str(o)))), set(seq(oid(OID_CN), utf8Str(cn))));
}
function utcTime(ms: number): Uint8Array {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return der(0x17, utf8(`${p(d.getUTCFullYear() % 100)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`));
}

interface Asn { tag: number; start: number; body: Uint8Array; raw: Uint8Array; kids?: Asn[] }
/** Reads one DER element at `at`. */
function read(b: Uint8Array, at = 0): Asn & { end: number } {
  const tag = b[at];
  let len = b[at + 1];
  let off = at + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = (len << 8) | b[off + i];
    off += n;
  }
  if (tag === undefined || off + len > b.length) throw new Error('truncated DER');
  const body = b.slice(off, off + len);
  const el: Asn & { end: number } = { tag, start: at, body, raw: b.slice(at, off + len), end: off + len };
  if (tag & 0x20) {
    el.kids = [];
    for (let i = 0; i < body.length; ) {
      const k = read(body, i);
      el.kids.push(k);
      i = k.end;
    }
  }
  return el;
}
function oidText(b: Uint8Array): string {
  const out = [Math.floor(b[0] / 40), b[0] % 40];
  let v = 0;
  for (const x of b.slice(1)) {
    v = (v << 7) | (x & 0x7f);
    if (!(x & 0x80)) { out.push(v); v = 0; }
  }
  return out.join('.');
}
/** CN and O of an X.509 Name. */
function subject(n: Asn): { cn: string; orgs: string[] } {
  const out = { cn: '', orgs: [] as string[] };
  for (const rdn of n.kids ?? []) for (const atv of rdn.kids ?? []) {
    const [o, v] = atv.kids ?? [];
    if (!o || !v) continue;
    const id = oidText(o.body);
    if (id === OID_CN) out.cn = fromUtf8(v.body);
    if (id === OID_O) out.orgs.push(fromUtf8(v.body));
  }
  return out;
}

/** The DER of the first PEM block of `type` in a text, or null. */
export function pemBlock(text: string, type: string): Uint8Array | null {
  const m = new RegExp(`-----BEGIN ${type}-----([\\s\\S]*?)-----END ${type}-----`).exec(text);
  if (!m) return null;
  try {
    return unb64bytes(m[1]);
  } catch {
    return null;
  }
}
const pem = (type: string, b: Uint8Array) => `-----BEGIN ${type}-----\n${b64bytes(b).replace(/(.{64})/g, '$1\n').replace(/\n$/, '')}\n-----END ${type}-----\n`;

/** What a PKCS#10 request asks for: the subject and the public key (SubjectPublicKeyInfo). */
export function parseCsr(request: string): { cn: string; orgs: string[]; spki: Uint8Array } | null {
  try {
    const blob = pemBlock(fromUtf8(unb64bytes(request)), 'CERTIFICATE REQUEST');
    if (!blob) return null;
    const info = read(blob).kids![0];
    const [, subj, spki] = info.kids!;
    return { ...subject(subj), spki: spki.raw };
  } catch {
    return null;
  }
}

/** The public key bit string of a SubjectPublicKeyInfo. */
const spkiKey = (spki: Uint8Array) => read(spki).kids![1].body;

/** The public key an EC private key (SEC 1 or PKCS#8) carries, or null. */
function privateKeyPublic(text: string): Uint8Array | null {
  try {
    const sec1 = pemBlock(text, 'EC PRIVATE KEY') ?? (() => {
      const p8 = pemBlock(text, 'PRIVATE KEY');
      return p8 ? read(p8).kids![2].body : null;
    })();
    if (!sec1) return null;
    const pub = read(sec1).kids!.find((k) => k.tag === 0xa1);
    return pub ? pub.kids![0].body : null;
  } catch {
    return null;
  }
}

/** The certificate the kube-apiserver-client signer issues for a CSR: PEM text. */
export function signCertificate(c: Cluster, csr: { cn: string; orgs: string[]; spki: Uint8Array }, seconds: number): string {
  const serialNo = digest(key(c), 'serial', String(++serial)).slice(0, 16);
  serialNo[0] &= 0x7f;
  const tbs = seq(
    der(0xa0, der(0x02, [2])),
    der(0x02, serialNo),
    seq(oid(OID_ECDSA_SHA256)),
    name('kube-lite-ca', []),
    seq(utcTime(c.now - 60_000), utcTime(c.now + seconds * 1000)),
    name(csr.cn, csr.orgs),
    csr.spki,
  );
  const sig = new Uint8Array([0, ...digest(key(c), 'cert', tbs), ...digest(key(c), 'cert2', tbs)]);
  return pem('CERTIFICATE', seq(tbs, seq(oid(OID_ECDSA_SHA256)), der(0x03, sig)));
}

function utcMs(b: Uint8Array): number {
  const s = fromUtf8(b);
  const y = Number(s.slice(0, 2));
  return Date.UTC(y < 50 ? 2000 + y : 1900 + y, Number(s.slice(2, 4)) - 1, Number(s.slice(4, 6)), Number(s.slice(6, 8)), Number(s.slice(8, 10)), Number(s.slice(10, 12)));
}

/** The principal of a client certificate and its key, or the error kubectl or the API server gives. */
export function certificatePrincipal(c: Cluster, certPem: string, keyPem: string | undefined): Principal | { error: string } {
  const blob = pemBlock(certPem, 'CERTIFICATE');
  if (!blob) return { error: 'error: tls: failed to find any PEM data in certificate input' };
  if (keyPem === undefined) return { error: 'error: tls: failed to find any PEM data in key input' };
  try {
    const [tbs, , sig] = read(blob).kids!;
    const pub = privateKeyPublic(keyPem);
    const f = tbs.kids!;
    if (!pub || hex(pub) !== hex(spkiKey(f[6].raw))) return { error: 'error: tls: private key does not match public key' };
    const want = new Uint8Array([0, ...digest(key(c), 'cert', tbs.raw), ...digest(key(c), 'cert2', tbs.raw)]);
    const [from, to] = f[4].kids!.map((t) => utcMs(t.body));
    if (hex(sig.body) !== hex(want) || c.now < from || c.now > to) return { error: UNAUTHORIZED };
    const s = subject(f[5]);
    return { user: s.cn, groups: [...s.orgs, 'system:authenticated'], extra: { 'authentication.kubernetes.io/credential-id': [`X509SHA256=${hex(sha256(hex(blob)))}`] } };
  } catch {
    return { error: 'error: tls: failed to parse certificate' };
  }
}

// ── the kubeconfig user of a request ──

/**
 * The principal of a kubeconfig user. A user the kubeconfig does not list,
 * or one the trainer named (token `kube-lite-user:NAME`, or only `as:`), is
 * the user of that name, as before credentials were modelled; the default
 * admin certificate is the cluster admin; tokens and certificates are
 * checked. On an https cluster (`server`) kubectl asks for a user name and a
 * password for a listed user with no credentials at all, and the terminal
 * has none to give (`prompt`, then `error: EOF`); a user name and a password
 * (basic authentication, which kube-apiserver no longer checks) reach the
 * server as no credentials, so the request is ANONYMOUS (kube.wasm recording
 * 08-anonymous).
 */
export function authenticate(c: Cluster, raw: Obj | undefined, userName: string | undefined, readFile: (p: string) => string, server?: string): Principal | { error: string; prompt?: string } {
  const entry = ((raw?.users ?? []) as Obj[]).find((u) => u?.name === userName)?.user as Obj | undefined;
  const legacy = () => principalOf(userName ?? 'default');
  if (!entry) return legacy();
  const has = (k: string) => entry[k] !== undefined && entry[k] !== '';
  const CREDENTIALS = ['token', 'tokenFile', 'client-certificate', 'client-certificate-data', 'client-key', 'client-key-data', 'username', 'password', 'exec', 'auth-provider'];
  if (!CREDENTIALS.some(has)) {
    if (server?.startsWith('https://') && !has('as')) return { prompt: 'Please enter Username: ', error: 'error: EOF' };
    return legacy();
  }
  if (!['token', 'tokenFile', 'client-certificate', 'client-certificate-data'].some(has) && (has('username') || has('password'))) return ANONYMOUS;
  const file = (p: string) => {
    try {
      return { text: readFile(p) };
    } catch {
      return { error: `error: open ${p}: no such file or directory` };
    }
  };
  if (typeof entry.token === 'string' || typeof entry.tokenFile === 'string') {
    let token = entry.token as string | undefined;
    if (token === undefined) {
      const f = file(entry.tokenFile);
      if ('error' in f) return { error: f.error! };
      token = f.text!.trim();
    }
    if (token.startsWith('kube-lite-user:')) return principalOf(token.slice('kube-lite-user:'.length));
    const known = (c.ext.auth as Obj | undefined)?.static?.[token];
    if (known) return principalOf(known);
    return verifyToken(c, token) ?? { error: UNAUTHORIZED };
  }
  const certData = entry['client-certificate-data'] as string | undefined;
  const certFile = entry['client-certificate'] as string | undefined;
  if (certData !== undefined || certFile !== undefined) {
    if (certData === ADMIN_CERT) return ADMIN;
    let cert: string, keyText: string | undefined;
    if (certData !== undefined) {
      try { cert = fromUtf8(unb64bytes(certData)); } catch { return { error: 'error: tls: failed to find any PEM data in certificate input' }; }
    } else {
      const f = file(certFile!);
      if ('error' in f) return { error: f.error! };
      cert = f.text!;
    }
    for (const hook of CERT_AUTHENTICATORS) {
      const who = hook(c, cert);
      if (who) return who;
    }
    if (entry['client-key-data'] !== undefined) {
      try { keyText = fromUtf8(unb64bytes(entry['client-key-data'])); } catch { keyText = ''; }
    } else if (entry['client-key'] !== undefined) {
      const f = file(entry['client-key']);
      if ('error' in f) return { error: f.error! };
      keyText = f.text!;
    } else return { error: `error: client-key-data or client-key must be specified for ${userName} to use the clientCert authentication method` };
    return certificatePrincipal(c, cert, keyText);
  }
  return legacy();
}

/** `kubectl auth whoami`: the SelfSubjectReview table. */
export function whoamiTable(p: Principal): string {
  const rows = [['ATTRIBUTE', 'VALUE'], ['Username', p.user]];
  if (p.uid) rows.push(['UID', p.uid]);
  if (p.groups.length) rows.push(['Groups', `[${p.groups.join(' ')}]`]);
  for (const [k, v] of Object.entries(p.extra ?? {}).sort(([a], [b]) => a.localeCompare(b))) rows.push([`Extra: ${k}`, `[${v.join(' ')}]`]);
  return pad(rows);
}

// ── kubectl config set-cluster / set-credentials ──

/**
 * `kubectl config set-cluster` and `set-credentials` on the raw kubeconfig;
 * returns the line kubectl prints, or null for another verb.
 */
export function configSet(verb: string, nameArg: string | undefined, flag: (n: string) => string | undefined, raw: Obj, fs: { readFile: (p: string) => string; resolve: (p: string) => string }): string | null {
  if (verb !== 'set-cluster' && verb !== 'set-credentials') return null;
  if (!nameArg) throw new ApiError(0, '', `error: Unexpected args: []\nSee 'kubectl config ${verb} -h' for help and examples`, true);
  const embed = flag('embed-certs') === 'true';
  const listKey = verb === 'set-cluster' ? 'clusters' : 'users';
  const field = verb === 'set-cluster' ? 'cluster' : 'user';
  raw[listKey] ??= [];
  let entry = (raw[listKey] as Obj[]).find((x) => x.name === nameArg);
  if (!entry) {
    entry = { name: nameArg, [field]: {} };
    raw[listKey].push(entry);
  }
  const body = (entry[field] ??= {}) as Obj;
  const fileFlag = (flagName: string, dataKey: string, pathKey: string) => {
    const v = flag(flagName);
    if (v === undefined) return;
    if (embed) {
      let text: string;
      try {
        text = fs.readFile(v);
      } catch {
        throw new ApiError(0, '', `error: could not read ${pathKey} data from ${v}: open ${v}: no such file or directory`, true);
      }
      body[dataKey] = b64bytes(utf8(text));
      delete body[pathKey];
    } else {
      body[pathKey] = fs.resolve(v);
      delete body[dataKey];
    }
  };
  if (verb === 'set-cluster') {
    if (flag('server') !== undefined) body.server = flag('server');
    if (flag('insecure-skip-tls-verify') !== undefined) {
      if (flag('insecure-skip-tls-verify') === 'true') body['insecure-skip-tls-verify'] = true;
      else delete body['insecure-skip-tls-verify'];
    }
    fileFlag('certificate-authority', 'certificate-authority-data', 'certificate-authority');
    if (flag('tls-server-name') !== undefined) body['tls-server-name'] = flag('tls-server-name');
    return `Cluster "${nameArg}" set.\n`;
  }
  if (flag('token') !== undefined) body.token = flag('token');
  if (flag('username') !== undefined) body.username = flag('username');
  if (flag('password') !== undefined) body.password = flag('password');
  fileFlag('client-certificate', 'client-certificate-data', 'client-certificate');
  fileFlag('client-key', 'client-key-data', 'client-key');
  return `User "${nameArg}" set.\n`;
}

// ── CertificateSigningRequest ──

/** The CONDITION column of `kubectl get csr`. */
export function csrCondition(o: Obj): string {
  const types = ((o.status?.conditions ?? []) as Obj[]).filter((x) => x.status !== 'False').map((x) => x.type);
  if (o.status?.certificate) types.push('Issued');
  return types.length ? types.join(',') : 'Pending';
}

/** `kubectl get csr` columns. */
export function csrRow(o: Obj, ago: (ts: string | undefined) => string): string[] {
  const secs = o.spec?.expirationSeconds;
  return [o.metadata.name, ago(o.metadata.creationTimestamp), o.spec?.signerName ?? '', o.spec?.username ?? '', secs ? age(secs * 1000) : '<none>', csrCondition(o)];
}

/** Server-side fields of a new CSR: who asked (spec.username, groups, uid, extra), and a request that parses. */
export function admitCsr(o: Obj, requester: Principal | undefined): void {
  const who = requester ?? ADMIN;
  o.spec ??= {};
  o.spec.username = who.user;
  o.spec.groups = who.groups;
  if (who.uid) o.spec.uid = who.uid;
  else delete o.spec.uid;
  if (who.extra) o.spec.extra = who.extra;
  o.spec.usages ??= ['digital signature', 'key encipherment'];
  const errs: string[] = [];
  if (!o.spec.request || !parseCsr(o.spec.request)) errs.push('spec.request: Invalid value: []byte{...}: PEM block type must be CERTIFICATE REQUEST');
  if (!o.spec.signerName) errs.push('spec.signerName: Required value');
  if (o.spec.expirationSeconds !== undefined && o.spec.expirationSeconds < 600) errs.push(`spec.expirationSeconds: Invalid value: ${o.spec.expirationSeconds}: may not specify a duration less than 600 seconds (10 minutes)`);
  if (errs.length) throw new ApiError(422, 'Invalid', `The CertificateSigningRequest "${o.metadata.name}" is invalid: ${errs.length === 1 ? errs[0] : `[${errs.join(', ')}]`}`, true);
}

/** The signing controller: an approved CSR for kubernetes.io/kube-apiserver-client gets its certificate. */
export function runSigner(c: Cluster): void {
  for (const o of c.list('CertificateSigningRequest')) {
    const conds: Obj[] = o.status?.conditions ?? [];
    if (o.status?.certificate || !conds.some((x) => x.type === 'Approved') || conds.some((x) => x.type === 'Denied' || x.type === 'Failed')) continue;
    if (o.spec?.signerName !== 'kubernetes.io/kube-apiserver-client') continue;
    const req = parseCsr(o.spec.request);
    if (!req || !(o.spec.usages ?? []).includes('client auth')) {
      c.putStatus(o, { ...o.status, conditions: [...conds, { type: 'Failed', status: 'True', reason: 'SignerValidationFailure', message: 'invalid usage for client certificate', lastUpdateTime: iso(c.now), lastTransitionTime: iso(c.now) }] });
      continue;
    }
    const cert = signCertificate(c, req, o.spec.expirationSeconds ?? 365 * 86_400);
    c.putStatus(o, { ...o.status, certificate: btoa(cert) });
  }
}

/** `kubectl certificate approve|deny NAME…` through the learner's API client. */
export function certificateCommand(api: Cluster, args: string[], out: (s: string) => void): void {
  const [verb, ...names] = args;
  if (verb !== 'approve' && verb !== 'deny') throw new ApiError(0, '', verb ? `error: unknown command "${verb}" for "kubectl certificate"` : 'Modify certificate resources.\n\nAvailable Commands:\n  approve       Approve a certificate signing request\n  deny          Deny a certificate signing request\n', true);
  if (!names.length) throw new ApiError(0, '', `error: one or more resources must be specified as <resource> <name> or <resource>/<name>\nSee 'kubectl certificate ${verb} -h' for help and examples`, true);
  for (const raw of names) {
    const n = raw.replace(/^(csr|certificatesigningrequests?(\.certificates\.k8s\.io)?)\//, '');
    const o = api.get('CertificateSigningRequest', undefined, n);
    if (!o) throw new ApiError(404, 'NotFound', `certificatesigningrequests.certificates.k8s.io "${n}" not found`);
    const conds: Obj[] = o.status?.conditions ?? [];
    const type = verb === 'approve' ? 'Approved' : 'Denied';
    const other = conds.find((x) => x.type === (verb === 'approve' ? 'Denied' : 'Approved'));
    if (other) throw new ApiError(0, '', `error: certificate signing request "${n}" is already ${other.type}`, true);
    if (!conds.some((x) => x.type === type)) {
      const cond = { type, status: 'True', reason: verb === 'approve' ? 'KubectlApprove' : 'KubectlDeny', message: `This CSR was ${verb === 'approve' ? 'approved' : 'denied'} by kubectl certificate ${verb}.`, lastUpdateTime: iso(api.now), lastTransitionTime: iso(api.now) };
      api.patch('CertificateSigningRequest', undefined, n, { status: { ...(o.status ?? {}), conditions: [...conds, cond] } }, { status: true, subresource: 'approval' });
    }
    out(`certificatesigningrequest.certificates.k8s.io/${n} ${verb === 'approve' ? 'approved' : 'denied'}\n`);
  }
}
