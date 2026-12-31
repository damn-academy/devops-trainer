// Keycloak of a platform that signs people in through OIDC
// (authentication.oidc.enabled), as far as the course C2 needs it: the realm
// `cozy` with its groups, users and the client `kubernetes`, and the EDP
// keycloak-operator 1.32.0 (the version Cozystack v1.8.0 ships,
// packages/system/keycloak-operator) that fills the realm from
// KeycloakRealmGroup and KeycloakRealmUser objects.
//
// What the operator does here follows its sources
// (github.com/epam/edp-keycloak-operator v1.32.0):
// - KeycloakRealmGroup: the finalizer keycloak.realmgroup.operator.finalizer.name,
//   the group created in the realm, status {id, value: OK}; deleting the object
//   deletes the group (internal/controller/keycloakrealmgroup).
// - KeycloakRealmUser: the user created or updated, its groups synced to
//   spec.groups (groups not listed are removed unless reconciliationStrategy is
//   addOnly), status value OK; a group missing from the realm fails the sync with
//   «error during realm user chain: failed to serve handler: unable to sync user
//   groups: unable to get groups: failed to get groups by names: group not found»
//   (chain/sync_user_groups.go, adapter/gocloak_adapter_groups.go). With
//   keepResource (default true) the finalizer
//   keycloak.realmuser.operator.finalizer.name deletes the user with the
//   object; keepResource: false deletes the object once the user exists
//   (chain/cleanup_resource.go). Golden 09 (stand-c2-2026-12-24): ann and bob
//   created with STATUS OK within 30 s, bob moved by patching spec.groups, ann
//   deleted from Keycloak with her object.
// - Keycloak must answer first: while the StatefulSet cozy-keycloak/keycloak has
//   no ready replica the operator requeues and changes nothing
//   (helper.ErrKeycloakIsNotAvailable).
//
// The tenant chart renders the four KeycloakRealmGroups of a tenant only when
// the API server has v1.edp.epam.com/v1 (packages/apps/tenant/templates/
// keycloakgroups.yaml), so tenants installed before the operator's CRDs get
// them on Flux's next reconcile; here that reconcile is asked for once, when
// the CRDs appear.
//
// A user of the realm becomes an identity of the stage: the API server of a
// platform with OIDC takes the user name from preferred_username and, without
// --oidc-username-prefix, prefixes it with the issuer URL; the groups claim
// carries the user's groups (client scope `groups` of keycloak-configure,
// mapper oidc-group-membership-mapper with full.path false). RBAC then answers
// for those groups, as golden 02 shows through impersonation.

import { apiPath, Kube, now, type Obj } from './client';
import { registerEmulator, registerFacts, registerState } from './ext';
import type { Identity } from './platform';

const EDP = 'v1.edp.epam.com/v1';
const EDP_ALPHA = 'v1.edp.epam.com/v1alpha1';
const GROUP_FINALIZER = 'keycloak.realmgroup.operator.finalizer.name';
const USER_FINALIZER = 'keycloak.realmuser.operator.finalizer.name';
const PRESERVE = 'edp.epam.com/preserve-resources-on-deletion';
export const GROUP_NOT_FOUND = 'error during realm user chain: failed to serve handler: unable to sync user groups: unable to get groups: failed to get groups by names: group not found';
/** The issuer of the platform's realm in the tab (root host example.org, realm cozy). */
export const OIDC_ISSUER = 'https://keycloak.example.org/realms/cozy';

export interface KcGroup { id: string; name: string; path: string; owner?: string }
export interface KcUser {
  id: string; username: string; email?: string; firstName?: string; lastName?: string;
  enabled: boolean; emailVerified: boolean; createdTimestamp: number;
  /** Group ids. */
  groups: string[];
  /** `<namespace>/<name>` of the KeycloakRealmUser that manages the user, if any. */
  owner?: string;
  /** Who added the user: the KeycloakRealmUser, or the identity that ran kcadm. */
  by: string;
}
export interface KcClient { id: string; clientId: string; publicClient: boolean; defaultClientScopes: string[]; owner?: string }
export interface Realm { name: string; groups: KcGroup[]; users: KcUser[]; clients: KcClient[]; scopes: string[] }

const realms = new Map<string, Realm>();
const listeners = new Set<() => void>();
let rerendered = false;

const uuid = () => (globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(16).slice(2, 10)}-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`);

export function realm(name: string): Realm | undefined { return realms.get(name); }
export function ensureRealm(name: string): Realm {
  let r = realms.get(name);
  if (!r) {
    r = { name, groups: [], users: [], clients: [], scopes: [] };
    realms.set(name, r);
    changed();
  }
  return r;
}
export function onRealmChange(fn: () => void): () => void { listeners.add(fn); return () => listeners.delete(fn); }
export function changed(): void {
  for (const fn of listeners) { try { fn(); } catch { /* a listener's failure is its own */ } }
  const w = (globalThis as { dispatchEvent?: (e: Event) => boolean }).dispatchEvent;
  if (typeof w === 'function' && typeof Event !== 'undefined') { try { w.call(globalThis, new Event('cozystack-identities')); } catch { /* not a window */ } }
}
/** Forget every realm (tests). */
export function resetKeycloak(): void { realms.clear(); rerendered = false; changed(); }

export function groupNamesOf(r: Realm, u: KcUser): string[] {
  return u.groups.map((id) => r.groups.find((g) => g.id === id)?.name).filter((n): n is string => !!n).sort();
}

/**
 * The identities the users of realm cozy sign in as: user `<issuer>#<username>`, their groups and
 * system:authenticated. A user switched off with `enabled: false` stays in the list marked
 * `disabled`: the stage keeps acting as them, and their commands fail at the login, as kubectl
 * oidc-login fails for a disabled Keycloak account (persona p32 Нино, 31.12.2026: the list showed
 * tomas while the terminal had fallen back to the cluster administrator).
 */
export function realmIdentities(): Identity[] {
  const r = realms.get('cozy');
  if (!r) return [];
  return [...r.users].sort((a, b) => a.username.localeCompare(b.username)).map((u) => ({
    id: `kc:${u.username}`, user: `${OIDC_ISSUER}#${u.username}`, name: u.username,
    groups: [...groupNamesOf(r, u), 'system:authenticated'],
    ...(u.enabled ? {} : { disabled: true }),
  }));
}

registerState('keycloak', {
  async save() { return { realms: [...realms.values()], rerendered }; },
  async load(data: unknown) {
    const d = data as { realms?: Realm[]; rerendered?: boolean } | undefined;
    realms.clear();
    for (const r of d?.realms ?? []) realms.set(r.name, { ...r, scopes: r.scopes ?? [], clients: r.clients ?? [] });
    rerendered = !!d?.rerendered;
    changed();
  },
});

registerFacts('keycloak', async () => {
  const r = realms.get('cozy');
  return { identities: (r?.users ?? []).map((u) => ({ realm: 'cozy', username: u.username, enabled: u.enabled, groups: groupNamesOf(r!, u), by: u.by })) };
});

// ── the operator ──

const list = async (kube: Kube, apiVersion: string, plural: string): Promise<Obj[] | undefined> => {
  try { return (await kube.get(apiPath(apiVersion, plural))).items ?? []; } catch { return undefined; }
};
const path = (o: Obj, plural: string, sub?: string) => apiPath(o.apiVersion, plural, o.metadata.namespace, o.metadata.name, sub);

/** keycloak-configure's ClusterKeycloakRealm name → realm name (spec.realmName). */
async function realmOf(kube: Kube, ref: Obj | undefined): Promise<string | undefined> {
  if (!ref?.name) return undefined;
  if ((ref.kind ?? 'KeycloakRealm') === 'ClusterKeycloakRealm') return (await kube.getOr(apiPath(EDP_ALPHA, 'clusterkeycloakrealms', undefined, ref.name)))?.spec?.realmName;
  return undefined;
}

async function setStatus(kube: Kube, o: Obj, plural: string, status: Obj): Promise<void> {
  const cur = o.status ?? {};
  if (Object.entries(status).every(([k, v]) => JSON.stringify(cur[k]) === JSON.stringify(v))) return;
  await kube.merge(path(o, plural, 'status'), { status }).catch(() => {});
}

async function dropFinalizer(kube: Kube, o: Obj, plural: string, finalizer: string): Promise<void> {
  if (!(o.metadata.finalizers ?? []).includes(finalizer)) return;
  await kube.merge(path(o, plural), { metadata: { finalizers: o.metadata.finalizers.filter((f: string) => f !== finalizer), resourceVersion: o.metadata.resourceVersion } }).catch(() => {});
}
async function addFinalizer(kube: Kube, o: Obj, plural: string, finalizer: string): Promise<void> {
  if ((o.metadata.finalizers ?? []).includes(finalizer)) return;
  await kube.merge(path(o, plural), { metadata: { finalizers: [...(o.metadata.finalizers ?? []), finalizer] } }).catch(() => {});
}

/** One pass of the operator over every object of the realm's kinds. */
export async function reconcileKeycloak(kube: Kube, log: (s: string) => void = () => {}): Promise<void> {
  const clusterRealms = await list(kube, EDP_ALPHA, 'clusterkeycloakrealms');
  if (!clusterRealms) return;
  // Flux reconciles the tenants again once the operator's API is served: the tenant chart then renders the groups.
  if (!rerendered) {
    rerendered = true;
    const hrs = (await kube.get('/apis/helm.toolkit.fluxcd.io/v2/helmreleases?labelSelector=apps.cozystack.io%2Fapplication.kind%3DTenant').catch(() => ({ items: [] }))).items ?? [];
    const at = now();
    for (const hr of hrs) await kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name), { metadata: { annotations: { 'reconcile.fluxcd.io/requestedAt': at, 'reconcile.fluxcd.io/forceAt': at } } }).catch(() => {});
  }
  const sts = await kube.getOr(apiPath('apps/v1', 'statefulsets', 'cozy-keycloak', 'keycloak'));
  if (!((sts?.status?.readyReplicas ?? 0) > 0)) return;
  let dirty = false;
  for (const ck of (await list(kube, EDP_ALPHA, 'clusterkeycloaks')) ?? []) await setStatus(kube, ck, 'clusterkeycloaks', { connected: true });
  const live = new Set<string>();
  for (const cr of clusterRealms) {
    if (cr.metadata.deletionTimestamp) continue;
    const name = cr.spec?.realmName;
    if (!name) continue;
    live.add(cr.metadata.name);
    if (!realms.has(name)) { ensureRealm(name); dirty = true; log(`keycloak: realm ${name} created`); }
    await setStatus(kube, cr, 'clusterkeycloakrealms', { available: true });
  }
  // Client scopes marked default become default scopes of the realm's new clients.
  for (const s of (await list(kube, EDP, 'keycloakclientscopes')) ?? []) {
    const rn = await realmOf(kube, s.spec?.realmRef);
    const r = rn ? realms.get(rn) : undefined;
    if (!r) continue;
    if (s.spec?.default && !r.scopes.includes(s.spec.name)) { r.scopes.push(s.spec.name); dirty = true; }
    await setStatus(kube, s, 'keycloakclientscopes', { value: 'OK' });
  }
  for (const c of (await list(kube, EDP, 'keycloakclients')) ?? []) {
    const rn = await realmOf(kube, c.spec?.realmRef);
    const r = rn ? realms.get(rn) : undefined;
    if (!r || c.metadata.deletionTimestamp) continue;
    if (!r.clients.some((x) => x.clientId === c.spec.clientId)) {
      // Keycloak's built-in default scopes, the realm's default scopes, then the client's own (golden 09 order).
      const scopes = ['web-origins', 'acr', 'roles', 'profile'];
      for (const s of ['kubernetes-client', ...r.scopes, ...(c.spec.defaultClientScopes ?? [])]) if (r.scopes.includes(s) && !scopes.includes(s)) scopes.push(s);
      scopes.push('basic', 'email');
      r.clients.push({ id: uuid(), clientId: c.spec.clientId, publicClient: !!c.spec.public, defaultClientScopes: scopes, owner: `${c.metadata.namespace}/${c.metadata.name}` });
      dirty = true;
    }
    await setStatus(kube, c, 'keycloakclients', { value: 'OK' });
  }
  for (const g of (await list(kube, EDP, 'keycloakrealmgroups')) ?? []) {
    const owner = `${g.metadata.namespace}/${g.metadata.name}`;
    const rn = await realmOf(kube, g.spec?.realmRef);
    const r = rn ? realms.get(rn) : undefined;
    if (g.metadata.deletionTimestamp) {
      if (r && g.metadata.annotations?.[PRESERVE] !== 'true') {
        const gone = r.groups.find((x) => x.name === g.spec?.name);
        if (gone) {
          r.groups = r.groups.filter((x) => x !== gone);
          for (const u of r.users) u.groups = u.groups.filter((id) => id !== gone.id);
          dirty = true;
          log(`keycloak: group ${gone.name} deleted`);
        }
      }
      await dropFinalizer(kube, g, 'keycloakrealmgroups', GROUP_FINALIZER);
      continue;
    }
    if (!r) {
      // The realm object is gone: the operator only lets go of its finalizer.
      if (g.spec?.realmRef?.name && !live.has(g.spec.realmRef.name)) await dropFinalizer(kube, g, 'keycloakrealmgroups', GROUP_FINALIZER);
      continue;
    }
    await addFinalizer(kube, g, 'keycloakrealmgroups', GROUP_FINALIZER);
    let group = r.groups.find((x) => x.name === g.spec.name);
    if (!group) {
      group = { id: uuid(), name: g.spec.name, path: `/${g.spec.name}`, owner };
      r.groups.push(group);
      dirty = true;
      log(`keycloak: group ${group.name} created`);
    }
    await setStatus(kube, g, 'keycloakrealmgroups', { id: group.id, value: 'OK' });
  }
  for (const u of (await list(kube, EDP, 'keycloakrealmusers')) ?? []) {
    const owner = `${u.metadata.namespace}/${u.metadata.name}`;
    const rn = await realmOf(kube, u.spec?.realmRef);
    const r = rn ? realms.get(rn) : undefined;
    const keep = u.spec?.keepResource !== false;
    if (u.metadata.deletionTimestamp) {
      if (r && keep && u.metadata.annotations?.[PRESERVE] !== 'true') {
        const before = r.users.length;
        r.users = r.users.filter((x) => x.username !== u.spec?.username);
        if (r.users.length !== before) { dirty = true; log(`keycloak: user ${u.spec.username} deleted`); }
      }
      await dropFinalizer(kube, u, 'keycloakrealmusers', USER_FINALIZER);
      continue;
    }
    if (!r) {
      if (u.spec?.realmRef?.name && !live.has(u.spec.realmRef.name)) await dropFinalizer(kube, u, 'keycloakrealmusers', USER_FINALIZER);
      continue;
    }
    if (keep) await addFinalizer(kube, u, 'keycloakrealmusers', USER_FINALIZER);
    let user = r.users.find((x) => x.username === u.spec.username);
    if (!user) {
      user = { id: uuid(), username: u.spec.username, enabled: !!u.spec.enabled, emailVerified: !!u.spec.emailVerified, createdTimestamp: Date.now(), groups: [], owner, by: `KeycloakRealmUser ${owner}` };
      r.users.push(user);
      dirty = true;
      log(`keycloak: user ${user.username} created`);
    }
    const fields: Partial<KcUser> = { email: u.spec.email || undefined, firstName: u.spec.firstName || undefined, lastName: u.spec.lastName || undefined, enabled: !!u.spec.enabled, emailVerified: !!u.spec.emailVerified };
    for (const [k, v] of Object.entries(fields)) if ((user as unknown as Obj)[k] !== v) { (user as unknown as Obj)[k] = v; dirty = true; }
    // SyncUserGroups: every listed group must exist before any is added.
    const wanted: string[] = u.spec.groups ?? [];
    const found = wanted.map((n) => r.groups.find((g) => g.name === n));
    if (found.some((g) => !g)) {
      await setStatus(kube, u, 'keycloakrealmusers', { value: GROUP_NOT_FOUND, failureCount: (u.status?.failureCount ?? 0) + (u.status?.value === GROUP_NOT_FOUND ? 0 : 1) });
      continue;
    }
    const ids = found.map((g) => g!.id);
    const next = u.spec.reconciliationStrategy === 'addOnly' ? [...new Set([...user.groups, ...ids])] : [...new Set(ids)];
    if (JSON.stringify([...next].sort()) !== JSON.stringify([...user.groups].sort())) { user.groups = next; dirty = true; }
    await setStatus(kube, u, 'keycloakrealmusers', { value: 'OK' });
    if (!keep) await kube.del(path(u, 'keycloakrealmusers')).catch(() => {});
  }
  if (dirty) changed();
}

registerEmulator('keycloak-operator', ({ client, log, stepMs }) => {
  const every = Math.max(1000, (stepMs ?? 1500) * 4);
  let busy = false;
  const timer = setInterval(() => {
    if (busy) return;
    busy = true;
    void reconcileKeycloak(client, log).catch((e) => log(`keycloak-operator: ${String(e)}`)).finally(() => { busy = false; });
  }, every);
  return { name: 'keycloak-operator', stop: () => clearInterval(timer) };
});

// ── kcadm.sh, Keycloak's admin CLI, run inside the pod keycloak-0 ──

/** Jackson's default pretty printer, as kcadm prints: objects on lines, arrays inline, `"key" : value`. */
export function jacksonPretty(v: unknown, indent = ''): string {
  if (Array.isArray(v)) {
    if (!v.length) return '[ ]';
    return `[ ${v.map((x) => jacksonPretty(x, indent)).join(', ')} ]`;
  }
  if (v && typeof v === 'object') {
    const entries = Object.entries(v as Obj).filter(([, x]) => x !== undefined);
    if (!entries.length) return '{ }';
    const inner = `${indent}  `;
    return `{\n${entries.map(([k, x]) => `${inner}${JSON.stringify(k)} : ${jacksonPretty(x, inner)}`).join(',\n')}\n${indent}}`;
  }
  return JSON.stringify(v);
}

const userRep = (u: KcUser) => ({ id: u.id, username: u.username, firstName: u.firstName, lastName: u.lastName, email: u.email, emailVerified: u.emailVerified, createdTimestamp: u.createdTimestamp, enabled: u.enabled, totp: false, disableableCredentialTypes: [], requiredActions: [], notBefore: 0 });
const groupRep = (g: KcGroup) => ({ id: g.id, name: g.name, path: g.path, subGroupCount: 0, subGroups: [], attributes: {}, realmRoles: [], clientRoles: {}, access: { view: true, viewMembers: true, manageMembers: true, manage: true, manageMembership: true } });
const clientRep = (c: KcClient) => ({ id: c.id, clientId: c.clientId, name: c.clientId, enabled: true, publicClient: c.publicClient, protocol: 'openid-connect', defaultClientScopes: c.defaultClientScopes });

function pick(obj: Obj, fields: string[] | undefined): Obj {
  if (!fields) return obj;
  return Object.fromEntries(fields.filter((f) => f in obj).map((f) => [f, obj[f]]));
}

export interface KcadmResult { code: number; out: string; err: string }

/**
 * kcadm.sh <get|create|update|delete> <endpoint> -r <realm> [-q k=v] [-s k=v] [--fields a,b]
 * and `config credentials`, over the tab's realms. `who` is the identity that
 * runs it (kept as the user's `by`). The answers are Keycloak's representations
 * printed by Jackson, as golden 09 shows them.
 */
export function kcadm(args: string[], who = 'admin'): KcadmResult {
  const ok = (out = ''): KcadmResult => ({ code: 0, out, err: '' });
  const fail = (err: string, code = 1): KcadmResult => ({ code, out: '', err: err.endsWith('\n') ? err : `${err}\n` });
  const opt = (names: string[]) => { const i = args.findIndex((a) => names.includes(a)); return i >= 0 ? args[i + 1] : undefined; };
  const all = (names: string[]) => args.flatMap((a, i) => (names.includes(a) && args[i + 1] !== undefined ? [args[i + 1]] : []));
  const [verb, endpoint] = args;
  if (verb === 'config' && endpoint === 'credentials') {
    const server = opt(['--server']) ?? 'http://localhost:8080';
    return ok(`Logging into ${server} as user ${opt(['--user']) ?? 'admin'} of realm ${opt(['--realm']) ?? 'master'}\n`);
  }
  if (!['get', 'create', 'update', 'delete'].includes(verb ?? '') || !endpoint) return fail(`Usage: kcadm.sh COMMAND [ARGUMENTS]\n\nCommands: config credentials, get, create, update, delete`);
  const realmName = opt(['-r', '--target-realm']) ?? 'master';
  const r = realms.get(realmName);
  if (!r) return fail(`Resource not found for url: http://localhost:8080/admin/realms/${realmName}/${endpoint}`);
  const fieldsArg = opt(['--fields']);
  const fields = fieldsArg ? fieldsArg.split(',').map((f) => f.trim()).filter(Boolean) : undefined;
  const queries = Object.fromEntries(all(['-q', '--query']).map((q) => { const i = q.indexOf('='); return [q.slice(0, i), q.slice(i + 1)]; }));
  const sets = Object.fromEntries(all(['-s', '--set']).map((q) => { const i = q.indexOf('='); return [q.slice(0, i), q.slice(i + 1)]; }));
  const seg = endpoint.replace(/^\/+/, '').split('/');
  const notFound = (what: string) => fail(`Resource not found for url: http://localhost:8080/admin/realms/${realmName}/${endpoint}${what ? '' : ''}`);
  const user = (id: string) => r.users.find((u) => u.id === id);
  const group = (id: string) => r.groups.find((g) => g.id === id);
  const print = (v: unknown) => ok(`${jacksonPretty(Array.isArray(v) ? v.map((x) => pick(x as Obj, fields)) : pick(v as Obj, fields))}\n`);
  if (verb === 'get') {
    if (seg[0] === 'groups' && seg.length === 1) {
      let gs = [...r.groups].sort((a, b) => a.name.localeCompare(b.name));
      if (queries.search) gs = gs.filter((g) => g.name.includes(queries.search));
      return print(gs.map(groupRep));
    }
    if (seg[0] === 'groups' && seg.length === 2) { const g = group(seg[1]); return g ? print(groupRep(g)) : notFound('group'); }
    if (seg[0] === 'groups' && seg[2] === 'members') { const g = group(seg[1]); return g ? print(r.users.filter((u) => u.groups.includes(g.id)).map(userRep)) : notFound('group'); }
    if (seg[0] === 'users' && seg.length === 1) {
      let us = [...r.users].sort((a, b) => a.username.localeCompare(b.username));
      // Keycloak searches by substring unless exact=true.
      const like = (v: string | undefined, q: string) => (queries.exact === 'true' ? v === q : !!v?.includes(q));
      if (queries.username) us = us.filter((u) => like(u.username, queries.username.toLowerCase()));
      if (queries.email) us = us.filter((u) => like(u.email, queries.email));
      return print(us.map(userRep));
    }
    if (seg[0] === 'users' && seg.length === 2) { const u = user(seg[1]); return u ? print(userRep(u)) : fail('User not found'); }
    if (seg[0] === 'users' && seg[2] === 'groups') {
      const u = user(seg[1]);
      if (!u) return fail('User not found');
      return print(u.groups.map(group).filter((g): g is KcGroup => !!g).sort((a, b) => a.name.localeCompare(b.name)).map((g) => ({ id: g.id, name: g.name, path: g.path })));
    }
    if (seg[0] === 'clients' && seg.length === 1) {
      let cs = [...r.clients];
      if (queries.clientId) cs = cs.filter((c) => c.clientId === queries.clientId);
      return print(cs.map(clientRep));
    }
    return notFound('');
  }
  if (verb === 'create') {
    if (seg[0] === 'users' && seg.length === 1) {
      const username = String(sets.username ?? '').toLowerCase();
      if (!username) return fail('[400 Bad Request] User name is missing');
      if (r.users.some((u) => u.username === username)) return fail('[409 Conflict] User exists with same username');
      const u: KcUser = { id: uuid(), username, email: sets.email, firstName: sets.firstName, lastName: sets.lastName, enabled: sets.enabled === 'true', emailVerified: sets.emailVerified === 'true', createdTimestamp: Date.now(), groups: [], by: who };
      r.users.push(u);
      changed();
      return { code: 0, out: '', err: `Created new user with id '${u.id}'\n` };
    }
    if (seg[0] === 'groups' && seg.length === 1) {
      const name = String(sets.name ?? '');
      if (!name) return fail('[400 Bad Request] Group name is missing');
      if (r.groups.some((g) => g.name === name)) return fail(`[409 Conflict] Top level group named '${name}' already exists.`);
      const g: KcGroup = { id: uuid(), name, path: `/${name}` };
      r.groups.push(g);
      changed();
      return { code: 0, out: '', err: `Created new group with id '${g.id}'\n` };
    }
    return notFound('');
  }
  if (seg[0] === 'users' && seg[2] === 'groups' && seg[3]) {
    const u = user(seg[1]);
    if (!u) return fail('User not found');
    const g = group(seg[3]);
    if (!g) return fail('Group not found');
    if (verb === 'update' && !u.groups.includes(g.id)) u.groups.push(g.id);
    if (verb === 'delete') u.groups = u.groups.filter((id) => id !== g.id);
    changed();
    return ok();
  }
  if (seg[0] === 'users' && seg.length === 2) {
    const u = user(seg[1]);
    if (!u) return fail('User not found');
    if (verb === 'delete') r.users = r.users.filter((x) => x !== u);
    else {
      if (sets.enabled !== undefined) u.enabled = sets.enabled === 'true';
      if (sets.email !== undefined) u.email = sets.email;
      if (sets.firstName !== undefined) u.firstName = sets.firstName;
      if (sets.lastName !== undefined) u.lastName = sets.lastName;
    }
    changed();
    return ok();
  }
  return notFound('');
}
