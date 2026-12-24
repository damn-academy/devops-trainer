// Course C2, engine work items 1 and 2 (C2-DESIGN.ru.md «Работы движка»):
// the cozystack-operator emulator, bundles and the Keycloak stall, on the
// real kube.wasm and cozy.wasm under Node. Each assertion quotes the golden
// line it reproduces (goldens/1.8.0/stand-c2-2026-12-24/06 and 07).
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-packages-e2e.test.ts --maxWorkers=1
//
// with kube.wasm, wasm_exec.js, cozy.wasm and cozystack-bundle.json in that directory.

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import { STUCK_KEYCLOAK_PREPARE } from '../src/engine/cozystack-kw/platform-components';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-packages-e2e', 60 * 60_000);

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));

describe.skipIf(!enabled)('C2: packages, bundles and the Keycloak stall in the tab', () => {
  let tab: CozystackTab;
  const t0 = performance.now();
  const ms = () => Math.round(performance.now() - t0);
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('LOG\n' + log.slice(-400).join('\n'));
  });
  const k = async (...args: string[]) => {
    const r = await tab.kubectl(args);
    return { ...r, out: r.stdout + r.stderr };
  };
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  };
  const ready = (ns: string, name: string) => k('get', 'hr', '-n', ns, name, '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].status}|{.status.conditions[?(@.type=="Ready")].message}');

  it('boots with every Package Ready and the releases of the operator', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' }, cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => { log.push(`${ms()} ${l}`); console.log('LOG', ms(), l); }, stepMs: 300,
    });
    await until('package operator', async () => tab.packageOperator, 240_000);
    await tab.packageOperator!.idle();
    // transcript 01: «cozystack.cozystack-engine default True reconciliation succeeded, generated 5 helmrelease(s)»
    const pk = await k('get', 'packages');
    expect(pk.out).toMatch(/cozystack\.cozystack-engine\s+default\s+True\s+reconciliation succeeded, generated 5 helmrelease\(s\)/);
    // golden 06: «cozystack.cozystack-platform isp-full True reconciliation succeeded, generated 1 helmrelease(s)»
    expect(pk.out).toMatch(/cozystack\.cozystack-platform\s+isp-full\s+True\s+reconciliation succeeded, generated 1 helmrelease\(s\)/);
    expect(pk.out).not.toMatch(/\sFalse\s/);
    // golden 07: «dependencies: cozystack.cozystack-engine: ready: true / cozystack.networking: ready: true» (for nats)
    const st = await k('get', 'package', 'cozystack.postgres-application', '-o', 'jsonpath={.status.dependencies}');
    // (postgres-application also depends on cozystack.postgres-operator: sources/postgres-application.yaml)
    expect(JSON.parse(st.stdout)).toEqual({ 'cozystack.cozystack-engine': { ready: true }, 'cozystack.networking': { ready: true }, 'cozystack.postgres-operator': { ready: true } });
    // The operator's first pass over a healthy platform changes no release (no generation 2).
    const gens = await k('get', 'hr', '-A', '-l', 'cozystack.io/package', '-o', 'jsonpath={range .items[*]}{.metadata.namespace}/{.metadata.name}={.metadata.generation} {end}');
    expect(gens.stdout.split(' ').filter((x) => x && !x.endsWith('=1'))).toEqual([]);
    // package_reconciler.go: the release is owned by its Package and labelled with it.
    const own = await k('get', 'hr', '-n', 'cozy-system', 'postgres-rd', '-o', 'jsonpath={.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name} {.metadata.labels.cozystack\\.io/package}');
    expect(own.stdout).toBe('Package/cozystack.postgres-application cozystack.postgres-application');
  }, 400_000);

  it('keeps a disabled Package, removes the kind only when the Package is deleted, and brings both back', async () => {
    const order = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'events' }, spec: { replicas: 1, size: '5Gi' } }) });
    expect(order.status).toBe(201);
    await until('postgres-events Ready', async () => (await ready('tenant-root', 'postgres-events')).stdout.startsWith('True'), 300_000);

    // golden 07: «kubectl patch package cozystack.cozystack-platform --type merge -p '{…"bundles":{"disabledPackages":["cozystack.nats-application"]}…}'»
    const p1 = await k('patch', 'package', 'cozystack.cozystack-platform', '--type', 'merge', '-p', '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":["cozystack.postgres-application"]}}}}}}');
    expect(p1.code, p1.out).toBe(0);
    // golden 07: «cozystack-platform 30m True Helm upgrade succeeded for release cozy-system/cozystack-platform.v2 with chart cozy-platform@0.0.0+17515699007d»
    await until('platform upgrade', async () => /^True\|Helm upgrade succeeded for release cozy-system\/cozystack-platform\.v2 with chart cozy-platform@0\.0\.0\+17515699007d$/.test((await ready('cozy-system', 'cozystack-platform')).stdout), 180_000);
    await tab.packageOperator!.idle();
    await new Promise((r) => setTimeout(r, 8000));
    // golden 07: «annotations: helm.sh/resource-policy: keep … labels: app.kubernetes.io/managed-by: Helm»; the Package, its release, the definition and the kind stay.
    const kept = await k('get', 'package', 'cozystack.postgres-application', '-o', 'jsonpath={.metadata.annotations.helm\\.sh/resource-policy} {.metadata.labels.app\\.kubernetes\\.io/managed-by} {.status.conditions[0].status}');
    expect(kept.stdout).toBe('keep Helm True');
    expect((await k('get', 'applicationdefinition', 'postgres')).code).toBe(0);
    expect((await ready('cozy-system', 'postgres-rd')).stdout).toMatch(/^True/);
    expect((await k('api-resources', '--api-group=apps.cozystack.io')).out).toMatch(/postgreses\s+apps\.cozystack\.io\/v1alpha1\s+true\s+Postgres/);

    // golden 07: «kubectl delete package cozystack.nats-application» → «package.cozystack.io "cozystack.nats-application" deleted»
    const del = await k('delete', 'package', 'cozystack.postgres-application');
    expect(del.out).toContain('package.cozystack.io "cozystack.postgres-application" deleted');
    // golden 07: «+15s appdef: Error from server (NotFound) … | nats-rd: Error from server (NotFound)»
    await until('definition and release gone', async () => (await k('get', 'applicationdefinition', 'postgres')).out.includes('NotFound') && (await k('get', 'hr', '-n', 'cozy-system', 'postgres-rd')).out.includes('NotFound'), 120_000);
    // golden 07: «kubectl get nats -n tenant-root» → «error: the server doesn't have a resource type "nats"»
    let last = '';
    await until('kind gone', async () => (last = (await k('get', 'postgres', '-n', 'tenant-root')).out).includes('the server doesn\'t have a resource type "postgres"'), 120_000)
      .catch(async (e) => { throw new Error(`${(e as Error).message}: ${last} | ${(await k('get', '--raw', '/apis/apps.cozystack.io/v1alpha1')).out.slice(0, 600)}`); });
    expect((await k('api-resources', '--api-group=apps.cozystack.io')).out).not.toMatch(/postgreses/);
    // golden 07: «nats-events 8m38s Unknown Running 'install' …» and «nats-events-0 2/3 Running»: the order's release and pods keep running.
    expect((await ready('tenant-root', 'postgres-events')).stdout).toMatch(/^True/);
    expect((await k('get', 'pods', '-n', 'tenant-root', '-l', 'cnpg.io/cluster=postgres-events', '-o', 'jsonpath={.items[*].status.phase}')).stdout).toContain('Running');

    // golden 07: «"disabledPackages":[]» → «cozystack.nats-application default True reconciliation succeeded, generated 1 helmrelease(s)» and the order under its name
    await k('patch', 'package', 'cozystack.cozystack-platform', '--type', 'merge', '-p', '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":[]}}}}}}');
    await until('package back', async () => /cozystack\.postgres-application\s+default\s+True\s+reconciliation succeeded, generated 1 helmrelease\(s\)/.test((await k('get', 'package', 'cozystack.postgres-application')).out), 180_000);
    await until('kind back with the order', async () => /events\s+True/.test((await k('get', 'postgres', '-n', 'tenant-root')).out), 180_000);
  }, 1_200_000);

  it('stalls the platform behind Keycloak without a default storage class, and recovers', async () => {
    for (const step of STUCK_KEYCLOAK_PREPARE) {
      if ('kubectl' in step) expect((await k(...step.kubectl)).code).toBe(0);
    }
    // golden 06: «cozy-keycloak keycloak 12m False Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']»
    await until('keycloak upgrade failed', async () => (await ready('cozy-keycloak', 'keycloak')).stdout === "False|Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']", 400_000);
    // golden 06: «cozy-keycloak keycloak-operator 12m False dependency 'cozy-keycloak/keycloak' is not ready»
    expect((await ready('cozy-keycloak', 'keycloak-operator')).stdout).toBe("False|dependency 'cozy-keycloak/keycloak' is not ready");
    expect((await ready('cozy-keycloak', 'keycloak-configure')).stdout).toBe("False|dependency 'cozy-keycloak/keycloak' is not ready");
    // golden 06: «cozy-system application-definition-crd 12m False dependency 'cozy-keycloak/keycloak' is not ready»
    expect((await ready('cozy-system', 'application-definition-crd')).stdout).toBe("False|dependency 'cozy-keycloak/keycloak' is not ready");
    // golden 06: «cozy-system cozystack-controller 12m False dependency 'cozy-system/application-definition-crd' is not ready»
    await until('controller waits on the CRD', async () => (await ready('cozy-system', 'cozystack-controller')).stdout === "False|dependency 'cozy-system/application-definition-crd' is not ready", 60_000);
    // golden 06: «cozy-system postgres-rd 12m False dependency 'cozy-system/application-definition-crd' is not ready»
    await until('rd waits on the CRD', async () => (await ready('cozy-system', 'postgres-rd')).stdout === "False|dependency 'cozy-system/application-definition-crd' is not ready", 60_000);
    // golden 06: «[{"name":"cilium","namespace":"cozy-cilium"},…,{"name":"keycloak","namespace":"cozy-keycloak"},{"name":"keycloak-operator","namespace":"cozy-keycloak"}]»
    const deps = await k('get', 'hr', '-n', 'cozy-system', 'application-definition-crd', '-o', 'jsonpath={.spec.dependsOn}');
    expect(JSON.parse(deps.stdout)).toEqual([{ name: 'cilium', namespace: 'cozy-cilium' }, { name: 'cilium-networkpolicy', namespace: 'cozy-cilium' }, { name: 'kubeovn', namespace: 'cozy-kubeovn' }, { name: 'cert-manager-crds', namespace: 'cozy-cert-manager' }, { name: 'cert-manager', namespace: 'cozy-cert-manager' }, { name: 'cert-manager-issuers', namespace: 'cozy-cert-manager' }, { name: 'keycloak', namespace: 'cozy-keycloak' }, { name: 'keycloak-operator', namespace: 'cozy-keycloak' }]);
    // golden 06: «cozystack.cozystack-engine oidc True reconciliation succeeded, generated 6 helmrelease(s)»
    expect((await k('get', 'package', 'cozystack.cozystack-engine')).out).toMatch(/cozystack-engine\s+oidc\s+True\s+reconciliation succeeded, generated 6 helmrelease\(s\)/);
    // golden 06: «FailedBinding keycloak-db-1 no persistent volumes available for this claim and no storage class is set»
    await until('claim without a class', async () => (await k('get', 'events', '-n', 'cozy-keycloak', '--field-selector', 'involvedObject.name=keycloak-db-1')).out.includes('no persistent volumes available for this claim and no storage class is set'), 120_000);
    expect((await k('get', 'pvc', '-n', 'cozy-keycloak', 'keycloak-db-1', '-o', 'jsonpath={.status.phase}')).stdout).toBe('Pending');
    // golden 06: «Back-off restarting failed container keycloak in pod keycloak-0_cozy-keycloak(…)» and «Startup probe failed: Get "http://…:9000/health/ready": dial tcp …:9000: connect: connection refused»
    const ev = (await k('get', 'events', '-n', 'cozy-keycloak', '--field-selector', 'involvedObject.name=keycloak-0')).out;
    expect(ev).toMatch(/Back-off restarting failed container keycloak in pod keycloak-0_cozy-keycloak\(/);
    expect(ev).toMatch(/Startup probe failed: Get "http:\/\/[\d.]+:9000\/health\/ready": dial tcp [\d.]+:9000: connect: connection refused/);

    // The repair of the stand (golden 06, 18:45): a default storage class.
    expect((await k('annotate', 'storageclass', 'local', 'storageclass.kubernetes.io/is-default-class=true', '--overwrite')).code).toBe(0);
    // golden 06: «persistentvolumeclaim/keycloak-db-1 Bound … local»
    await until('claim bound to local', async () => (await k('get', 'pvc', '-n', 'cozy-keycloak', 'keycloak-db-1', '-o', 'jsonpath={.status.phase} {.spec.storageClassName}')).stdout === 'Bound local', 240_000);
    // golden 06: «"conditions":[{"type":"Ready","status":"True","reason":"ReconciliationSucceeded",…}]» and the chain completes
    await until('keycloak ready', async () => (await ready('cozy-keycloak', 'keycloak')).stdout.startsWith('True|Helm upgrade succeeded'), 300_000);
    await until('all releases ready', async () => {
      const r = await k('get', 'hr', '-A', '--no-headers');
      return r.code === 0 && !r.stdout.split('\n').some((l) => l.trim() && !/\sTrue\s/.test(l));
    }, 300_000);
    // golden 06: «kubectl get packages | grep -v True» prints only the header
    expect((await k('get', 'packages')).out).not.toMatch(/\sFalse\s/);
  }, 1_200_000);
});
