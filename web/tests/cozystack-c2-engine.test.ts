// Course C2, engine work items 3, 4, 6 and 9 (C2-DESIGN.ru.md «Работы движка»)
// without the WebAssembly programs: the Keycloak model and kcadm, the
// deletion guardrail's objects and the quota pools after a parent shrinks.
// Every assertion quotes the line of goldens/1.8.0/stand-c2-2026-12-24 it
// reproduces. The same behaviour on kube.wasm and cozy.wasm is in the
// cozystack-c2-*-e2e tests.

import { beforeEach, describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { GROUP_NOT_FOUND, OIDC_ISSUER, ensureRealm, jacksonPretty, kcadm, realm, realmIdentities, reconcileKeycloak, resetKeycloak } from '../src/engine/cozystack-kw/keycloak';
import { KEYCLOAK_CRDS } from '../src/engine/cozystack-kw/keycloak-crds';
import { COMPONENT_OBJECTS, guardrailObjects } from '../src/engine/cozystack-kw/platform-components';
import { computePools, enforcedHard, formatLike, milliOf } from '../src/engine/cozystack-kw/quota';
import { tenantQuota } from '../src/engine/cozystack-kw/tenant';
import { findIdentity, identitiesFor } from '../src/engine/cozystack-kw/platform';

/** An in-memory API server for the paths the Keycloak operator uses. */
function fakeKube(objects: Obj[]): { kube: Kube; store: Map<string, Obj> } {
  const store = new Map<string, Obj>();
  const plural = (kind: string) => `${kind.toLowerCase()}s`;
  const keyOf = (o: Obj) => {
    const base = o.apiVersion.includes('/') ? `/apis/${o.apiVersion}` : `/api/${o.apiVersion}`;
    return `${base}${o.metadata.namespace ? `/namespaces/${o.metadata.namespace}` : ''}/${plural(o.kind)}/${o.metadata.name}`;
  };
  for (const o of objects) store.set(keyOf(o), structuredClone(o));
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const merge = (a: Obj, b: Obj): Obj => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(out[k] ?? {}, v) : v;
    return out;
  };
  const f = async (path: string, init?: { method?: string; body?: string }) => {
    const p = path.replace(/\?.*$/, '');
    const method = init?.method ?? 'GET';
    const sub = /\/status$/.test(p) ? p.replace(/\/status$/, '') : undefined;
    const key = sub ?? p;
    if (method === 'GET') {
      if (store.has(key)) return json(200, store.get(key));
      // A list: every object whose key is under the path, any namespace.
      const m = /^(\/apis?\/.+?)\/([a-z]+)$/.exec(p);
      if (m) {
        const items = [...store.entries()].filter(([k]) => k.startsWith(m[1]) && k.split('/').at(-2) === m[2]).map(([, v]) => v);
        const labelSel = /labelSelector=([^&]+)/.exec(path)?.[1];
        const want = labelSel ? decodeURIComponent(labelSel).split('=') : undefined;
        const known = items.length || /keycloak|helmreleases/.test(m[2]);
        if (!known) return json(404, {});
        return json(200, { items: want ? items.filter((o) => o.metadata.labels?.[want[0]] === want[1]) : items });
      }
      return json(404, {});
    }
    if (method === 'PATCH') {
      const cur = store.get(key);
      if (!cur) return json(404, {});
      const patch = JSON.parse(init!.body!);
      const next = merge(cur, patch);
      if (patch.metadata?.finalizers) next.metadata.finalizers = patch.metadata.finalizers;
      if (cur.metadata.deletionTimestamp && !(next.metadata.finalizers ?? []).length) { store.delete(key); return json(200, next); }
      store.set(key, next);
      return json(200, next);
    }
    if (method === 'DELETE') {
      const cur = store.get(key);
      if (!cur) return json(404, {});
      if ((cur.metadata.finalizers ?? []).length) store.set(key, { ...cur, metadata: { ...cur.metadata, deletionTimestamp: new Date().toISOString() } });
      else store.delete(key);
      return json(200, {});
    }
    return json(405, {});
  };
  return { kube: new Kube(f as never), store };
}

const realmRef = { kind: 'ClusterKeycloakRealm', name: 'keycloakrealm-cozy' };
const group = (ns: string, name: string): Obj => ({ apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakRealmGroup', metadata: { name, namespace: ns }, spec: { name, realmRef } });
const user = (name: string, groups: string[], extra: Obj = {}): Obj => ({ apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakRealmUser', metadata: { name, namespace: 'cozy-keycloak' }, spec: { realmRef, username: name, email: `${name}@acme.example.net`, enabled: true, emailVerified: true, groups, ...extra } });
const platform = (): Obj[] => [
  ...COMPONENT_OBJECTS['cozy-keycloak/keycloak-configure'](),
  { apiVersion: 'apps/v1', kind: 'StatefulSet', metadata: { name: 'keycloak', namespace: 'cozy-keycloak' }, status: { readyReplicas: 2 } },
  ...['view', 'use', 'admin', 'super-admin'].map((l) => group('tenant-root', `tenant-root-${l}`)),
  ...['view', 'use', 'admin', 'super-admin'].map((l) => group('tenant-acme', `tenant-acme-${l}`)),
];

describe('C2 item 3: Keycloak groups, users and kcadm', () => {
  beforeEach(() => resetKeycloak());

  it('ships the CRDs of the EDP keycloak-operator 1.32.0 with the printer column STATUS', () => {
    const names = KEYCLOAK_CRDS.map((c) => (c as Obj).metadata.name);
    expect(names).toEqual(['clusterkeycloaks.v1.edp.epam.com', 'clusterkeycloakrealms.v1.edp.epam.com', 'keycloakclients.v1.edp.epam.com', 'keycloakclientscopes.v1.edp.epam.com', 'keycloakrealmgroups.v1.edp.epam.com', 'keycloakrealmusers.v1.edp.epam.com']);
    // golden 02: «kubectl get keycloakrealmgroups» prints «NAME  STATUS» from .status.value
    const g = KEYCLOAK_CRDS.find((c) => (c as Obj).metadata.name === 'keycloakrealmgroups.v1.edp.epam.com') as Obj;
    expect(g.spec.versions[0].additionalPrinterColumns).toEqual([{ jsonPath: '.status.value', name: 'Status', type: 'string' }]);
  });

  it('fills realm cozy from keycloak-configure and the tenant groups, as kcadm shows them', async () => {
    const { kube, store } = fakeKube(platform());
    await reconcileKeycloak(kube);
    await reconcileKeycloak(kube);
    // golden 09: «{"id":"c52d3c08-…","value":"OK"}» in the status of KeycloakRealmGroup tenant-acme-admin
    const st = store.get('/apis/v1.edp.epam.com/v1/namespaces/tenant-acme/keycloakrealmgroups/tenant-acme-admin')!;
    expect(st.status.value).toBe('OK');
    expect(st.status.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(st.metadata.finalizers).toEqual(['keycloak.realmgroup.operator.finalizer.name']);
    // golden 09: «kcadm.sh get groups -r cozy --fields name»
    expect(kcadm(['get', 'groups', '-r', 'cozy', '--fields', 'name']).out).toBe(`[ {
  "name" : "cozystack-cluster-admin"
}, {
  "name" : "tenant-acme-admin"
}, {
  "name" : "tenant-acme-super-admin"
}, {
  "name" : "tenant-acme-use"
}, {
  "name" : "tenant-acme-view"
}, {
  "name" : "tenant-root-admin"
}, {
  "name" : "tenant-root-super-admin"
}, {
  "name" : "tenant-root-use"
}, {
  "name" : "tenant-root-view"
} ]
`);
    // golden 09: «kcadm.sh get clients -r cozy -q clientId=kubernetes --fields clientId,publicClient,defaultClientScopes»
    expect(kcadm(['get', 'clients', '-r', 'cozy', '-q', 'clientId=kubernetes', '--fields', 'clientId,publicClient,defaultClientScopes']).out).toBe(`[ {
  "clientId" : "kubernetes",
  "publicClient" : true,
  "defaultClientScopes" : [ "web-origins", "acr", "roles", "profile", "kubernetes-client", "groups", "basic", "email" ]
} ]
`);
  });

  it('creates, moves and deletes users with KeycloakRealmUser objects (golden 09)', async () => {
    const { kube, store } = fakeKube([...platform(), user('ann', ['tenant-acme-view']), user('bob', ['tenant-acme-admin'])]);
    await reconcileKeycloak(kube);
    await reconcileKeycloak(kube);
    // golden 09: «ann OK», «bob OK»
    expect(store.get('/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/ann')!.status.value).toBe('OK');
    const ann = realm('cozy')!.users.find((u) => u.username === 'ann')!;
    const bob = realm('cozy')!.users.find((u) => u.username === 'bob')!;
    // golden 09: «kcadm.sh get users/<id of ann>/groups -r cozy --fields name» → tenant-acme-view
    expect(kcadm(['get', `users/${ann.id}/groups`, '-r', 'cozy', '--fields', 'name']).out).toBe('[ {\n  "name" : "tenant-acme-view"\n} ]\n');
    expect(kcadm(['get', `users/${bob.id}/groups`, '-r', 'cozy', '--fields', 'name']).out).toBe('[ {\n  "name" : "tenant-acme-admin"\n} ]\n');
    // The identities the stage offers: the issuer-prefixed user and the groups of the token.
    expect(realmIdentities()).toEqual([
      { id: 'kc:ann', user: `${OIDC_ISSUER}#ann`, name: 'ann', groups: ['tenant-acme-view', 'system:authenticated'] },
      { id: 'kc:bob', user: `${OIDC_ISSUER}#bob`, name: 'bob', groups: ['tenant-acme-admin', 'system:authenticated'] },
    ]);
    expect(identitiesFor('c2.onboard-team').map((i) => i.id)).toEqual(['platform-admin', 'vellum-super-admin', 'nordline-super-admin', 'nordline-admin', 'orders-view', 'kc:ann', 'kc:bob']);
    expect(findIdentity('kc:bob')?.groups).toEqual(['tenant-acme-admin', 'system:authenticated']);
    // golden 09: «kubectl patch keycloakrealmuser -n cozy-keycloak bob --type merge -p '{"spec":{"groups":["tenant-acme-use"]}}'»
    const bobPath = '/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/bob';
    store.set(bobPath, { ...store.get(bobPath)!, spec: { ...store.get(bobPath)!.spec, groups: ['tenant-acme-use'] } });
    // golden 09: «kubectl delete keycloakrealmuser -n cozy-keycloak ann»
    await kube.del('/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/ann');
    await reconcileKeycloak(kube);
    // golden 09: «kcadm.sh get users/<id of bob>/groups -r cozy --fields name» → tenant-acme-use
    expect(kcadm(['get', `users/${bob.id}/groups`, '-r', 'cozy', '--fields', 'name']).out).toBe('[ {\n  "name" : "tenant-acme-use"\n} ]\n');
    // golden 09: «kcadm.sh get users -r cozy -q username=ann --fields username,enabled» → «[ ]»
    expect(kcadm(['get', 'users', '-r', 'cozy', '-q', 'username=ann', '--fields', 'username,enabled']).out).toBe('[ ]\n');
    expect(store.has('/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/ann')).toBe(false);
    expect(findIdentity('kc:ann')).toBeUndefined();
  });

  it('fails a user whose group is not in the realm, and keepResource: false lets the object go', async () => {
    const { kube, store } = fakeKube([...platform(), user('cid', ['tenant-acme-view', 'tenant-nope-view']), user('dee', ['tenant-acme-use'], { keepResource: false })]);
    await reconcileKeycloak(kube);
    await reconcileKeycloak(kube);
    // chain/sync_user_groups.go → adapter getGroupsByNames: «group not found», wrapped by the chain
    expect(store.get('/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/cid')!.status.value).toBe(GROUP_NOT_FOUND);
    expect(realm('cozy')!.users.find((u) => u.username === 'cid')!.groups).toEqual([]);
    // chain/cleanup_resource.go: the object is deleted, the user stays in Keycloak.
    expect(store.has('/apis/v1.edp.epam.com/v1/namespaces/cozy-keycloak/keycloakrealmusers/dee')).toBe(false);
    expect(realm('cozy')!.users.some((u) => u.username === 'dee')).toBe(true);
  });

  it('removes a tenant group from the realm and from its members when the tenant goes (golden 12)', async () => {
    const { kube } = fakeKube([...platform(), user('ann', ['tenant-acme-view'])]);
    await reconcileKeycloak(kube);
    await reconcileKeycloak(kube);
    for (const l of ['view', 'use', 'admin', 'super-admin']) await kube.del(`/apis/v1.edp.epam.com/v1/namespaces/tenant-acme/keycloakrealmgroups/tenant-acme-${l}`);
    await reconcileKeycloak(kube);
    // golden 12: «no keycloak groups of acme left»
    expect(realm('cozy')!.groups.map((g) => g.name).filter((n) => n.startsWith('tenant-acme'))).toEqual([]);
    expect(realmIdentities()[0].groups).toEqual(['system:authenticated']);
  });

  it('adds and removes a membership with kcadm, as an administrator does in the Keycloak pod', () => {
    const r = ensureRealm('cozy');
    r.groups.push({ id: 'g1', name: 'tenant-acme-admin', path: '/tenant-acme-admin' });
    const created = kcadm(['create', 'users', '-r', 'cozy', '-s', 'username=Eve', '-s', 'enabled=true'], 'admin');
    expect(created.err).toMatch(/^Created new user with id '[0-9a-f-]{36}'\n$/);
    const id = /'(.+)'/.exec(created.err)![1];
    expect(kcadm(['update', `users/${id}/groups/g1`, '-r', 'cozy', '-s', 'realm=cozy', '-s', `userId=${id}`, '-s', 'groupId=g1', '-n']).code).toBe(0);
    expect(findIdentity('kc:eve')?.groups).toEqual(['tenant-acme-admin', 'system:authenticated']);
    expect(kcadm(['delete', `users/${id}/groups/g1`, '-r', 'cozy']).code).toBe(0);
    expect(findIdentity('kc:eve')?.groups).toEqual(['system:authenticated']);
    expect(jacksonPretty({ a: { b: [1, 2] } })).toBe('{\n  "a" : {\n    "b" : [ 1, 2 ]\n  }\n}');
  });
});

describe('C2 item 6: the deletion guardrail', () => {
  it('is the policy and binding of deletion-protection.yaml (golden 10)', () => {
    const [policy, binding] = guardrailObjects();
    // golden 10: «[{"expression":"false","message":"Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label \u003ckind\u003e …"}]»
    expect(policy.spec.validations).toEqual([{ expression: 'false', message: 'Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)' }]);
    // golden 10: «cozystack-no-delete-guardrail  cozystack-no-delete-guardrail  [Deny]  map[platform.cozystack.io/no-delete:true]»
    expect(binding.spec).toEqual({ policyName: 'cozystack-no-delete-guardrail', validationActions: ['Deny'], matchResources: { objectSelector: { matchLabels: { 'platform.cozystack.io/no-delete': 'true' } } } });
  });
});

describe('C2 item 9: a parent shrunk below what its children hold', () => {
  // golden 01: c2rec got 44 CPU, 100Gi, 600Gi; children orders 4/8Gi/40Gi, analytics 2/4Gi/20Gi, acme 6/12Gi/60Gi; acme's child dev 2/4Gi/20Gi.
  const decl = (q: Record<string, string>) => Object.fromEntries(Object.entries(tenantQuota(q)).map(([k, v]) => [k, milliOf(v)]));
  const tree = (acmeCpu: string) => new Map([
    ['tenant-c2rec', decl({ cpu: '44', memory: '100Gi', storage: '600Gi' })],
    ['tenant-c2rec-orders', decl({ cpu: '4', memory: '8Gi', storage: '40Gi' })],
    ['tenant-c2rec-analytics', decl({ cpu: '2', memory: '4Gi', storage: '20Gi', 'services.loadbalancers': '0' })],
    ['tenant-c2rec-acme', decl({ cpu: acmeCpu, memory: '12Gi', storage: '60Gi' })],
    ['tenant-c2rec-acme-dev', decl({ cpu: '2', memory: '4Gi', storage: '20Gi', pods: '10' })],
  ]);
  const ns = ['tenant-c2rec', 'tenant-c2rec-orders', 'tenant-c2rec-analytics', 'tenant-c2rec-acme', 'tenant-c2rec-acme-dev'];

  it('gives the parent its quota minus the children as its own pool', () => {
    const pools = computePools(ns, tree('6'));
    const own = enforcedHard(pools.get('tenant-c2rec')!, 'tenant-c2rec', new Map());
    // golden 01: «tenant-quota-allocated … limits.cpu: 1750m/32, limits.memory: 1673741824/76Gi», «requests.storage: …/480Gi»
    expect(formatLike(own['limits.cpu'], '44')).toBe('32');
    expect(formatLike(own['limits.memory'], '100Gi')).toBe('76Gi');
    expect(formatLike(own['requests.storage'], '600Gi')).toBe('480Gi');
    // golden 01: acme «tenant-quota-allocated requests.cpu: 0/400m, requests.memory: 0/8589934592, requests.storage: 0/40Gi  limits.cpu: 0/4, limits.memory: 0/8Gi»
    const acme = enforcedHard(pools.get('tenant-c2rec-acme')!, 'tenant-c2rec-acme', new Map());
    expect([formatLike(acme['requests.cpu'], '600m'), formatLike(acme['requests.memory'], '12884901888'), formatLike(acme['requests.storage'], '60Gi'), formatLike(acme['limits.cpu'], '6'), formatLike(acme['limits.memory'], '12Gi')]).toEqual(['400m', '8589934592', '40Gi', '4', '8Gi']);
  });

  it('leaves the shrunk parent a zero pool and the child its quota', () => {
    const pools = computePools(ns, tree('1'));
    const acme = enforcedHard(pools.get('tenant-c2rec-acme')!, 'tenant-c2rec-acme', new Map());
    // golden 01 after «patch tenant -n tenant-c2rec acme … {"cpu":"1",…}»:
    // «tenant-quota-allocated requests.cpu: 0/0, requests.memory: 0/8589934592, requests.storage: 0/40Gi  limits.cpu: 0/0, limits.memory: 0/8Gi»
    expect([formatLike(acme['requests.cpu'], '100m'), formatLike(acme['requests.memory'], '12884901888'), formatLike(acme['requests.storage'], '60Gi'), formatLike(acme['limits.cpu'], '1'), formatLike(acme['limits.memory'], '12Gi')]).toEqual(['0', '8589934592', '40Gi', '0', '8Gi']);
    // golden 01: the child keeps «limits.cpu: 0/2» (its own chart quota, untouched by the pool).
    expect(tenantQuota({ cpu: '2', memory: '4Gi', storage: '20Gi', pods: '10' })['limits.cpu']).toBe('2');
    // and the grandparent's pool counts acme at 1 CPU now: 44 - 4 - 2 - 1 = 37
    expect(formatLike(enforcedHard(pools.get('tenant-c2rec')!, 'tenant-c2rec', new Map())['limits.cpu'], '44')).toBe('37');
  });
});
