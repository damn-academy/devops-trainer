// Course C2, engine work item 3 (C2-DESIGN.ru.md «Keycloak и группы
// доступа»): the realm groups the tenant chart creates, KeycloakRealmUser,
// kcadm in the Keycloak pod, and RBAC answering for the groups of a Keycloak
// user, on the real kube.wasm and cozy.wasm under Node. Every assertion
// quotes the line of goldens/1.8.0/stand-c2-2026-12-24/02-access-groups.txt
// or 09-keycloak-onboarding.txt it reproduces (customer acme of the goldens
// is the tenant tree vellum → nordline → dev of the course).
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-keycloak-e2e.test.ts --maxWorkers=1

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-keycloak-e2e', 60 * 60_000);

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const KC = 'kubectl exec -n cozy-keycloak keycloak-0 -- /opt/keycloak/bin/kcadm.sh';

describe.skipIf(!enabled)('C2: Keycloak groups and users in the tab', () => {
  let tab: CozystackTab;
  let sh: CozyShell;
  let who: Identity;
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('LOG\n' + log.slice(-300).join('\n'));
  });
  const k = async (...args: string[]) => {
    const r = await tab.kubectl(args);
    return { ...r, out: r.stdout + r.stderr };
  };
  const run = async (line: string, as?: Identity) => {
    const before = who;
    if (as) who = as;
    try { return (await sh.exec(line)).out; } finally { who = before; }
  };
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  };
  const ready = (ns: string, name: string) => k('get', 'hr', '-n', ns, name, '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].status}');
  const tenant = (ns: string, name: string, quota: string) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  resourceQuotas: ${quota}\n`;

  it('boots and turns OIDC on: Keycloak, its operator and keycloak-configure', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const platform = await import('../src/engine/cozystack-kw/platform');
    tab = await platform.bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' }, cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => log.push(l), stepMs: 300,
    });
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    who = platform.IDENTITIES[0];
    sh = new CozyShell(tab, () => who, splitArgs);
    await until('package operator', async () => tab.packageOperator, 240_000);
    await tab.packageOperator!.idle();
    // The tenant tree of the course before OIDC: vellum under root, nordline and orders under vellum, dev under nordline.
    expect((await tab.kubectl(['apply', '-f', '-'], tenant('tenant-root', 'vellum', '{cpu: "20", memory: 40Gi, storage: 200Gi}'))).code).toBe(0);
    await until('tenant-vellum', async () => (await k('get', 'ns', 'tenant-vellum')).code === 0, 180_000);
    expect((await tab.kubectl(['apply', '-f', '-'], tenant('tenant-vellum', 'nordline', '{cpu: "6", memory: 12Gi, storage: 60Gi}') + '---\n' + tenant('tenant-vellum', 'orders', '{cpu: "4", memory: 8Gi, storage: 40Gi}'))).code).toBe(0);
    await until('tenant-vellum-nordline', async () => (await k('get', 'ns', 'tenant-vellum-nordline')).code === 0, 180_000);
    // golden 06 turns OIDC on with authentication.oidc.enabled in the platform Package.
    const p = await k('patch', 'package', 'cozystack.cozystack-platform', '--type', 'merge', '-p', '{"spec":{"components":{"platform":{"values":{"authentication":{"oidc":{"enabled":true}}}}}}}');
    expect(p.code, p.out).toBe(0);
    await until('keycloak-configure Ready', async () => (await ready('cozy-keycloak', 'keycloak-configure')).stdout === 'True', 900_000);
    // golden 09: «kubectl get keycloakrealmgroups -n tenant-acme» → four groups with STATUS OK (tenants made before OIDC get them on the next reconcile)
    await until('groups of nordline', async () => /tenant-vellum-nordline-view\s+OK/.test((await k('get', 'keycloakrealmgroups', '-n', 'tenant-vellum-nordline')).out), 300_000);
  }, 1_500_000);

  it('gives every tenant four realm groups, and kcadm lists them (goldens 02 and 09)', async () => {
    expect((await tab.kubectl(['apply', '-f', '-'], tenant('tenant-vellum-nordline', 'dev', '{cpu: "2", memory: 4Gi, storage: 20Gi, pods: "10"}'))).code).toBe(0);
    // golden 02: «tenant-c2rec-acme-dev-admin OK / …-super-admin OK / …-use OK / …-view OK»
    const groups = await until('groups of dev', async () => { const r = await k('get', 'keycloakrealmgroups', '-n', 'tenant-vellum-nordline-dev'); return (r.out.match(/\sOK\b/g) ?? []).length === 4 && r.out; }, 300_000);
    expect(groups).toMatch(/^NAME\s+STATUS\n/);
    for (const l of ['admin', 'super-admin', 'use', 'view']) expect(groups).toMatch(new RegExp(`tenant-vellum-nordline-dev-${l}\\s+OK`));
    // golden 02: «{"name":"tenant-c2rec-acme-dev-admin","realmRef":{"kind":"ClusterKeycloakRealm","name":"keycloakrealm-cozy"}}»
    expect(JSON.parse((await k('get', 'keycloakrealmgroup', '-n', 'tenant-vellum-nordline-dev', 'tenant-vellum-nordline-dev-admin', '-o', 'jsonpath={.spec}')).stdout)).toEqual({ name: 'tenant-vellum-nordline-dev-admin', realmRef: { kind: 'ClusterKeycloakRealm', name: 'keycloakrealm-cozy' } });
    // golden 09: «{"id":"c52d3c08-…","value":"OK"}»
    expect(JSON.parse((await k('get', 'keycloakrealmgroup', '-n', 'tenant-vellum-nordline-dev', 'tenant-vellum-nordline-dev-admin', '-o', 'jsonpath={.status}')).stdout)).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), value: 'OK' });
    // golden 09: «kcadm.sh get groups -r cozy --fields name» lists cozystack-cluster-admin and the tenant groups
    const names = await run(`${KC} get groups -r cozy --fields name`);
    expect(names).toMatch(/^\[ \{\n {2}"name" : "cozystack-cluster-admin"\n\}, \{/);
    for (const g of ['tenant-root-super-admin', 'tenant-vellum-view', 'tenant-vellum-nordline-admin', 'tenant-vellum-nordline-dev-use']) expect(names).toContain(`"name" : "${g}"`);
    // golden 09: «"clientId" : "kubernetes", "publicClient" : true, "defaultClientScopes" : [ "web-origins", "acr", "roles", "profile", "kubernetes-client", "groups", "basic", "email" ]»
    expect(await run(`${KC} get clients -r cozy -q clientId=kubernetes --fields clientId,publicClient,defaultClientScopes`)).toBe('[ {\n  "clientId" : "kubernetes",\n  "publicClient" : true,\n  "defaultClientScopes" : [ "web-origins", "acr", "roles", "profile", "kubernetes-client", "groups", "basic", "email" ]\n} ]\n');
    // A tenant cannot exec into the Keycloak pod.
    expect(await run(`${KC} get groups -r cozy`, (await import('../src/engine/cozystack-kw/platform')).findIdentity('vellum-super-admin'))).toContain('cannot create resource "pods/exec" in API group "" in the namespace "cozy-keycloak"');
  }, 600_000);

  it('binds rights down the tree and never up or sideways (golden 02)', async () => {
    // golden 02: «kubectl get rolebinding -n tenant-c2rec-acme-dev cozy:tenant:admin» lists the admin and super-admin groups of every ancestor
    const subjects = (await k('get', 'rolebinding', '-n', 'tenant-vellum-nordline-dev', 'cozy:tenant:admin', '-o', 'jsonpath={range .subjects[*]}{.kind}  {.name}{"\\n"}{end}')).stdout;
    for (const s of ['Group  tenant-vellum-admin', 'Group  tenant-vellum-super-admin', 'Group  tenant-vellum-nordline-admin', 'Group  tenant-vellum-nordline-dev-super-admin', 'ServiceAccount  tenant-vellum-nordline-dev', 'Group  tenant-root-admin']) expect(subjects).toContain(s);
    expect(subjects).not.toContain('tenant-vellum-nordline-dev-use');
    const can = async (group: string, ns: string, ...what: string[]) => (await k('auth', 'can-i', '--as=u@example.org', `--as-group=${group}`, '--as-group=system:authenticated', '-n', ns, ...what)).stdout.trim();
    const dev = 'tenant-vellum-nordline-dev';
    // golden 02 matrix: view no/no/no, admin yes yes no, super-admin yes yes yes; secrets no for all
    expect([await can(`${dev}-view`, dev, 'create', 'postgreses.apps.cozystack.io'), await can(`${dev}-admin`, dev, 'create', 'postgreses.apps.cozystack.io'), await can(`${dev}-admin`, dev, 'create', 'tenants.apps.cozystack.io'), await can(`${dev}-super-admin`, dev, 'create', 'tenants.apps.cozystack.io'), await can(`${dev}-super-admin`, dev, 'get', 'secrets')]).toEqual(['no', 'yes', 'no', 'yes', 'no']);
    // golden 02: the parent's super-admin «tenant-c2rec-acme-super-admin yes yes yes no no no» in the child
    expect(await can('tenant-vellum-nordline-super-admin', dev, 'create', 'tenants.apps.cozystack.io')).toBe('yes');
    // golden 02: «tenant-c2rec-orders-super-admin no no no no no no» — a sibling gets nothing
    expect(await can('tenant-vellum-orders-super-admin', dev, 'create', 'postgreses.apps.cozystack.io')).toBe('no');
    // golden 02: up the tree, acme's super-admin in tenant-c2rec and in tenant-c2rec-orders: «no» everywhere
    expect([await can('tenant-vellum-nordline-super-admin', 'tenant-vellum', 'create', 'postgreses.apps.cozystack.io'), await can('tenant-vellum-nordline-super-admin', 'tenant-vellum-orders', 'create', 'postgreses.apps.cozystack.io')]).toEqual(['no', 'no']);
    // golden 02 matrix column vmcons: «no» for every level — can-i asked in that resource form
    expect(await can(`${dev}-use`, dev, 'get', 'virtualmachineinstances.subresources.kubevirt.io', '--subresource=console')).toBe('no');
    // golden 02: «VM console: a SubjectAccessReview with the console subresource» → view «false», use «true», admin «true»
    const sar = async (group: string) => (await tab.kubectl(['create', '--validate=false', '-o', 'jsonpath={.status.allowed}', '-f', '-'], `apiVersion: authorization.k8s.io/v1\nkind: SubjectAccessReview\nspec:\n  user: u@example.org\n  groups: [${group}, system:authenticated]\n  resourceAttributes: {namespace: ${dev}, verb: get, group: subresources.kubevirt.io, resource: virtualmachineinstances, subresource: console}\n`)).stdout.trim();
    expect([await sar(`${dev}-view`), await sar(`${dev}-use`), await sar(`${dev}-admin`)]).toEqual(['false', 'true', 'true']);
  }, 300_000);

  it('creates users with KeycloakRealmUser, and their identities get what RBAC grants their groups (golden 09)', async () => {
    const users = (name: string, group: string) => `apiVersion: v1.edp.epam.com/v1\nkind: KeycloakRealmUser\nmetadata: {name: ${name}, namespace: cozy-keycloak}\nspec:\n  realmRef: {kind: ClusterKeycloakRealm, name: keycloakrealm-cozy}\n  username: ${name}\n  email: ${name}@nordline.example.net\n  enabled: true\n  emailVerified: true\n  groups: [${group}]\n`;
    // golden 09: «keycloakrealmuser.v1.edp.epam.com/ann created», «…/bob created»
    const applied = await tab.kubectl(['apply', '-f', '-'], users('ann', 'tenant-vellum-nordline-view') + '---\n' + users('bob', 'tenant-vellum-nordline-admin'));
    expect(applied.stdout).toBe('keycloakrealmuser.v1.edp.epam.com/ann created\nkeycloakrealmuser.v1.edp.epam.com/bob created\n');
    // golden 09: «ann OK», «bob OK» within 30 s
    await until('users OK', async () => /ann\s+OK\nbob\s+OK/.test((await k('get', 'keycloakrealmusers', '-n', 'cozy-keycloak')).out), 60_000);
    const { findIdentity, identitiesFor, OIDC_ISSUER } = { ...(await import('../src/engine/cozystack-kw/platform')), ...(await import('../src/engine/cozystack-kw/keycloak')) };
    expect(identitiesFor('c2.onboard-team').map((i) => i.id)).toEqual(expect.arrayContaining(['kc:ann', 'kc:bob']));
    const ann = findIdentity('kc:ann')!;
    const bob = findIdentity('kc:bob')!;
    expect(ann.user).toBe(`${OIDC_ISSUER}#ann`);
    // golden 09: ann (view) «no» to orders, tenants and secrets; bob (admin) «yes» to orders, «no» to tenants and secrets
    const ns = 'tenant-vellum-nordline';
    const canI = (as: Identity, what: string) => run(`kubectl auth can-i ${what} -n ${ns}`, as);
    expect([await canI(ann, 'create postgreses.apps.cozystack.io'), await canI(ann, 'create tenants.apps.cozystack.io'), await canI(ann, 'get secrets')].map((s) => s.trim())).toEqual(['no', 'no', 'no']);
    expect([await canI(bob, 'create postgreses.apps.cozystack.io'), await canI(bob, 'create tenants.apps.cozystack.io'), await canI(bob, 'get secrets')].map((s) => s.trim())).toEqual(['yes', 'no', 'no']);
    // The terminal acts as the identity: bob may order a database, ann is refused by cozystack-api.
    expect(await run(`kubectl get postgreses -n ${ns}`, ann)).toContain('No resources found');
    const order = await tab.fetch(`/apis/apps.cozystack.io/v1alpha1/namespaces/${ns}/postgreses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'shop' }, spec: { replicas: 1, size: '1Gi' } }) }, ann);
    expect(order.status).toBe(403);
    expect(JSON.parse(await order.text()).message).toContain(`User "${OIDC_ISSUER}#ann" cannot create resource "postgreses" in API group "apps.cozystack.io" in the namespace "${ns}"`);
    // golden 09: «kcadm.sh get users/<id of bob>/groups -r cozy --fields name» → tenant-acme-admin
    const id = /"id" : "([^"]+)"/.exec(await run(`${KC} get users -r cozy -q username=bob -q exact=true --fields id`))![1];
    expect(await run(`${KC} get users/${id}/groups -r cozy --fields name`)).toBe('[ {\n  "name" : "tenant-vellum-nordline-admin"\n} ]\n');
    // golden 09: «kubectl patch keycloakrealmuser -n cozy-keycloak bob --type merge -p '{"spec":{"groups":["tenant-acme-use"]}}'» → «… patched»
    expect((await k('patch', 'keycloakrealmuser', '-n', 'cozy-keycloak', 'bob', '--type', 'merge', '-p', '{"spec":{"groups":["tenant-vellum-nordline-use"]}}')).out).toContain('keycloakrealmuser.v1.edp.epam.com/bob patched');
    // golden 09: «kubectl delete keycloakrealmuser -n cozy-keycloak ann» → «… "ann" deleted from cozy-keycloak namespace»
    expect((await run('kubectl delete keycloakrealmuser -n cozy-keycloak ann'))).toContain('keycloakrealmuser.v1.edp.epam.com "ann" deleted');
    // golden 09: «bob OK» only, bob in tenant-acme-use, «kcadm.sh get users -r cozy -q username=ann» → «[ ]»
    await until('bob moved', async () => (await run(`${KC} get users/${id}/groups -r cozy --fields name`)) === '[ {\n  "name" : "tenant-vellum-nordline-use"\n} ]\n', 60_000);
    expect((await k('get', 'keycloakrealmusers', '-n', 'cozy-keycloak')).out).toMatch(/^NAME\s+STATUS\nbob\s+OK\n$/);
    expect(await run(`${KC} get users -r cozy -q username=ann --fields username,enabled`)).toBe('[ ]\n');
    expect(findIdentity('kc:ann')).toBeUndefined();
    expect(findIdentity('kc:bob')!.groups).toEqual(['tenant-vellum-nordline-use', 'system:authenticated']);
    expect((await canI(findIdentity('kc:bob')!, 'create postgreses.apps.cozystack.io')).trim()).toBe('no');
  }, 300_000);

  it('removes the realm groups of a deleted tenant (golden 12)', async () => {
    expect((await k('delete', 'tenant', '-n', 'tenant-vellum-nordline', 'dev', '--wait=false')).code).toBe(0);
    // golden 12: «no keycloak groups of acme left»
    await until('dev gone', async () => (await k('get', 'ns', 'tenant-vellum-nordline-dev')).out.includes('NotFound'), 300_000);
    expect((await k('get', 'keycloakrealmgroups', '-A')).out).not.toContain('tenant-vellum-nordline-dev');
    expect(await run(`${KC} get groups -r cozy --fields name`)).not.toContain('tenant-vellum-nordline-dev');
  }, 400_000);
});
