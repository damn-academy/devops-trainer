// Course C2, engine work items 1 and 2: the cozystack-operator emulator
// (packages.ts), helm-controller's dependency check (helm.ts), the platform
// chart's Packages (helm-render.ts), the Keycloak component and the
// ApplicationDefinition hash. Each assertion quotes the golden line it
// reproduces: goldens/1.8.0/stand-c2-2026-12-24/06-package-dependencies.txt
// and 07-bundles-disable-enable.txt, or the v1.8.0 source it follows.

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import chart from '../src/engine/cozystack-kw/platform-chart.json';
import { definitionsHash } from '../src/engine/cozystack-kw/cozy-restart';
import { dependencyBlock } from '../src/engine/cozystack-kw/helm';
import { componentChart, componentVersion, ownerOf, packageStatus, platformPackageSource, reconcilePackage, releasePatch, sourceStatus } from '../src/engine/cozystack-kw/packages';
import { definitionsByRelease, keycloakObjects, keycloakPodStatus, STUCK_KEYCLOAK_PREPARE } from '../src/engine/cozystack-kw/platform-components';
import { platformObjects } from '../src/engine/cozystack-kw/platform';
import type { Obj } from '../src/engine/cozystack-kw/client';

const files = (chart as { files: Record<string, string> }).files;
const decode = (b64: string) => Buffer.from(b64, 'base64').toString('utf8');
const sources = new Map<string, Obj>();
for (const [f, b64] of Object.entries(files)) {
  if (!f.startsWith('sources/')) continue;
  for (const d of decode(b64).split(/^---\s*$/m).map((t) => parse(t)).filter(Boolean)) if (d.kind === 'PackageSource') sources.set(d.metadata.name, d);
}
const readyCond = [{ type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message: 'x' }];
const pkg = (name: string, variant = 'default', extra: Obj = {}): Obj => ({ metadata: { name, uid: `uid-${name}` }, spec: { variant, ...extra }, status: { conditions: readyCond } });
// The OIDC stand of golden 06: networking kubeovn-cilium, engine oidc, Keycloak packages.
const golden06 = () => new Map<string, Obj>([
  ['cozystack.networking', pkg('cozystack.networking', 'kubeovn-cilium')],
  ['cozystack.cert-manager', pkg('cozystack.cert-manager')],
  ['cozystack.keycloak', pkg('cozystack.keycloak')],
  ['cozystack.keycloak-operator', pkg('cozystack.keycloak-operator')],
  ['cozystack.postgres-operator', pkg('cozystack.postgres-operator')],
  ['cozystack.gateway-api-crds', pkg('cozystack.gateway-api-crds')],
  ['cozystack.cozystack-engine', pkg('cozystack.cozystack-engine', 'oidc')],
]);

describe('cozystack-operator: Package reconciliation (package_reconciler.go v1.8.0)', () => {
  it('builds dependsOn from the component and from every installed component of the dependency packages', () => {
    const packages = golden06();
    const r = reconcilePackage(packages.get('cozystack.cozystack-engine')!, sources, packages);
    // golden 06 line 48: «cozystack.cozystack-engine oidc True reconciliation succeeded, generated 6 helmrelease(s)»
    expect(r.status.conditions[0].message).toBe('reconciliation succeeded, generated 6 helmrelease(s)');
    const by = new Map((r.releases ?? []).map((d) => [`${d.ns}/${d.name}`, d]));
    // golden 06 line 173: application-definition-crd dependsOn
    expect(by.get('cozy-system/application-definition-crd')!.spec.dependsOn).toEqual([{ name: 'cilium', namespace: 'cozy-cilium' }, { name: 'cilium-networkpolicy', namespace: 'cozy-cilium' }, { name: 'kubeovn', namespace: 'cozy-kubeovn' }, { name: 'cert-manager-crds', namespace: 'cozy-cert-manager' }, { name: 'cert-manager', namespace: 'cozy-cert-manager' }, { name: 'cert-manager-issuers', namespace: 'cozy-cert-manager' }, { name: 'keycloak', namespace: 'cozy-keycloak' }, { name: 'keycloak-operator', namespace: 'cozy-keycloak' }]);
    // golden 06 line 176: cozystack-api dependsOn, its own components first
    expect(by.get('cozy-system/cozystack-api')!.spec.dependsOn).toEqual([{ name: 'cozystack-controller', namespace: 'cozy-system' }, { name: 'application-definition-crd', namespace: 'cozy-system' }, { name: 'cilium', namespace: 'cozy-cilium' }, { name: 'cilium-networkpolicy', namespace: 'cozy-cilium' }, { name: 'kubeovn', namespace: 'cozy-kubeovn' }, { name: 'cert-manager-crds', namespace: 'cozy-cert-manager' }, { name: 'cert-manager', namespace: 'cozy-cert-manager' }, { name: 'cert-manager-issuers', namespace: 'cozy-cert-manager' }, { name: 'keycloak', namespace: 'cozy-keycloak' }, { name: 'keycloak-operator', namespace: 'cozy-keycloak' }]);
    // package_reconciler.go: chartRef ExternalArtifact <source>-<variant>-<component>, values from cozystack-values, label of the package
    const api = by.get('cozy-system/cozystack-api')!;
    expect(api.spec.chartRef).toEqual({ kind: 'ExternalArtifact', name: 'cozystack-cozystack-engine-oidc-cozystack-api', namespace: 'cozy-system' });
    expect(api.spec.valuesFrom).toEqual([{ kind: 'Secret', name: 'cozystack-values' }]);
    expect(api.labels['cozystack.io/package']).toBe('cozystack.cozystack-engine');
  });

  it('reports the dependencies of a Package in its status', () => {
    const packages = golden06();
    const r = reconcilePackage(packages.get('cozystack.keycloak')!, sources, packages);
    // golden 06 line 170: {"dependencies":{"cozystack.networking":{"ready":true},"cozystack.postgres-operator":{"ready":true}},"conditions":[…"reconciliation succeeded, generated 1 helmrelease(s)"…]}
    expect(r.status.dependencies).toEqual({ 'cozystack.networking': { ready: true }, 'cozystack.postgres-operator': { ready: true } });
    expect(r.status.conditions[0]).toMatchObject({ type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message: 'reconciliation succeeded, generated 1 helmrelease(s)' });
  });

  it('creates no release while a dependency Package is not Ready', () => {
    const packages = golden06();
    packages.get('cozystack.keycloak')!.status = { conditions: [{ type: 'Ready', status: 'False', reason: 'X', message: 'x' }] };
    const r = reconcilePackage(packages.get('cozystack.keycloak-operator')!, sources, packages);
    // package_reconciler.go updateDependenciesStatus: Ready False DependenciesNotReady «One or more dependencies are not ready»
    expect(r.status.conditions[0]).toMatchObject({ status: 'False', reason: 'DependenciesNotReady', message: 'One or more dependencies are not ready' });
    expect(r.status.dependencies).toEqual({ 'cozystack.networking': { ready: true }, 'cozystack.keycloak': { ready: false } });
    expect(r.releases).toBeUndefined();
  });

  it('fails a Package without its PackageSource or variant', () => {
    // package_reconciler.go: «PackageSource <name> not found», «Variant <v> not found in PackageSource <name>»
    expect(reconcilePackage(pkg('cozystack.nope'), sources, new Map()).status.conditions[0]).toMatchObject({ reason: 'PackageSourceNotFound', message: 'PackageSource cozystack.nope not found' });
    expect(reconcilePackage(pkg('cozystack.keycloak', 'nope'), sources, new Map()).status.conditions[0]).toMatchObject({ reason: 'VariantNotFound', message: 'Variant nope not found in PackageSource cozystack.keycloak' });
  });

  it('writes the platform release with its values files and without cozystack-values', () => {
    const src = platformPackageSource();
    const r = reconcilePackage(pkg('cozystack.cozystack-platform', 'isp-full'), new Map([[src.metadata.name, src]]), new Map());
    // golden 06: «cozystack.cozystack-platform isp-full True reconciliation succeeded, generated 1 helmrelease(s)»
    expect(r.status.conditions[0].message).toBe('reconciliation succeeded, generated 1 helmrelease(s)');
    const hr = r.releases![0];
    expect(`${hr.ns}/${hr.name}`).toBe('cozy-system/cozystack-platform');
    // main.go installPlatformPackageSource: skip-cozystack-values and the variant's values files
    expect(hr.spec.valuesFrom).toBeUndefined();
    expect(hr.annotations?.['cozyhr.cozystack.io/values-files']).toContain('values-isp-full.yaml');
    // transcript 01: the platform release has no dependsOn
    expect(hr.spec.dependsOn).toBeUndefined();
    expect(sourceStatus(src).conditions[0].status).toBe('True');
  });

  it('counts the releases of a healthy platform for the boot status', () => {
    // golden 07: «cozystack.nats-application default True reconciliation succeeded, generated 1 helmrelease(s)»
    expect(packageStatus(pkg('cozystack.nats-application'), sources.get('cozystack.nats-application')).conditions[0].message).toBe('reconciliation succeeded, generated 1 helmrelease(s)');
  });

  it('patches only what the operator manages, and nothing on a healthy release', () => {
    const packages = golden06();
    const p = packages.get('cozystack.keycloak')!;
    const want = reconcilePackage(p, sources, packages).releases![0];
    const existing = { metadata: { name: want.name, namespace: want.ns, labels: want.labels, annotations: want.annotations, ownerReferences: [ownerOf(p)] }, spec: { ...want.spec, suspend: false } };
    expect(releasePatch(existing, want, ownerOf(p))).toBeUndefined();
    const patch = releasePatch({ ...existing, spec: { ...existing.spec, dependsOn: [] } }, want, ownerOf(p));
    expect(patch?.spec?.dependsOn).toEqual(want.spec.dependsOn);
  });

  it('names charts and versions as the published packages do', () => {
    // golden 07: «nats-rd@0.0.0+e4f0d0efaf58»; golden 06: «cozy-keycloak@0.0.0+4c67e0f165c9»
    expect(componentChart({ path: 'system/nats-rd' })).toBe('nats-rd');
    expect(componentChart({ path: 'system/keycloak' })).toBe('cozy-keycloak');
    expect(componentVersion('nats-rd', 'x')).toBe('0.0.0+e4f0d0efaf58');
    expect(componentVersion('cozy-keycloak', 'x')).toBe('0.0.0+4c67e0f165c9');
  });
});

describe('helm-controller: dependencies (Flux checkDependencies)', () => {
  const hr = (ns: string, name: string, ready: boolean, deps: Obj[] = []): Obj => ({ metadata: { namespace: ns, name, generation: 1 }, spec: { dependsOn: deps }, status: { observedGeneration: 1, conditions: [{ type: 'Ready', status: ready ? 'True' : 'False' }] } });
  it('names the first dependency that is not ready', () => {
    const releases = new Map<string, Obj>([['cozy-keycloak/keycloak', hr('cozy-keycloak', 'keycloak', false)], ['cozy-cilium/cilium', hr('cozy-cilium', 'cilium', true)]]);
    const op = hr('cozy-keycloak', 'keycloak-operator', false, [{ name: 'cilium', namespace: 'cozy-cilium' }, { name: 'keycloak' }]);
    // golden 06 line 101: «keycloak-operator … False dependency 'cozy-keycloak/keycloak' is not ready»
    expect(dependencyBlock(op, releases)).toBe("dependency 'cozy-keycloak/keycloak' is not ready");
    releases.get('cozy-keycloak/keycloak')!.status.conditions[0].status = 'True';
    expect(dependencyBlock(op, releases)).toBeUndefined();
    // a dependency that has not observed its generation is not ready either
    releases.get('cozy-cilium/cilium')!.metadata.generation = 2;
    // golden 06 line 89: «keycloak-operator 10s False dependency 'cozy-cilium/cilium' is not ready»
    expect(dependencyBlock(op, releases)).toBe("dependency 'cozy-cilium/cilium' is not ready");
  });
  it('reports a missing dependency', () => {
    expect(dependencyBlock(hr('a', 'b', false, [{ name: 'c' }]), new Map())).toBe('unable to get \'a/c\' dependency: helmreleases.helm.toolkit.fluxcd.io "c" not found');
  });
});

describe('the platform chart and the bundle', () => {
  it('marks the chart Packages as kept and Helm-managed, but not the installer Package', () => {
    const packages = 'apiVersion: cozystack.io/v1alpha1\nkind: Package\nmetadata:\n  name: cozystack.cozystack-platform\nspec:\n  variant: isp-full\n---\napiVersion: cozystack.io/v1alpha1\nkind: Package\nmetadata:\n  name: cozystack.nats-application\n  annotations:\n    helm.sh/resource-policy: keep\nspec: {}\n';
    const docs = platformObjects(packages).map((t) => JSON.parse(t));
    expect(docs.map((d) => `${d.kind}/${d.metadata.name}`)).toEqual(['Package/cozystack.cozystack-platform', 'Package/cozystack.nats-application', 'PackageSource/cozystack.cozystack-platform']);
    // golden 07: «labels: app.kubernetes.io/managed-by: Helm, helm.toolkit.fluxcd.io/name: cozystack-platform … annotations: helm.sh/resource-policy: keep, meta.helm.sh/release-name: cozystack-platform»
    expect(docs[1].metadata.labels).toMatchObject({ 'app.kubernetes.io/managed-by': 'Helm', 'helm.toolkit.fluxcd.io/name': 'cozystack-platform', 'helm.toolkit.fluxcd.io/namespace': 'cozy-system' });
    expect(docs[1].metadata.annotations).toMatchObject({ 'helm.sh/resource-policy': 'keep', 'meta.helm.sh/release-name': 'cozystack-platform', 'meta.helm.sh/release-namespace': 'cozy-system' });
    expect(docs[0].metadata.labels).toBeUndefined();
  });
  it('renders optional packages behind bundles enabledPackages/disabledPackages with keep (templates/_helpers.tpl)', () => {
    const helpers = decode(files['templates/_helpers.tpl']);
    expect(helpers).toContain('disabledPackages');
    expect(helpers).toContain('helm.sh/resource-policy: keep');
  });
  it('maps every *-rd release to its ApplicationDefinition', () => {
    const defs = 'apiVersion: cozystack.io/v1alpha1\nkind: ApplicationDefinition\nmetadata:\n  name: nats\nspec: {}\n---\napiVersion: cozystack.io/v1alpha1\nkind: ApplicationDefinition\nmetadata:\n  name: postgres\nspec: {}\n';
    const m = definitionsByRelease(defs);
    // golden 07: deleting the nats Package removes nats-rd and with it the ApplicationDefinition nats
    expect(m.get('nats-rd')?.map((d) => d.metadata.name)).toEqual(['nats']);
    expect(m.get('postgres-rd')?.map((d) => d.metadata.name)).toEqual(['postgres']);
  });
  it('hashes the ApplicationDefinitions as cozystack-controller does, order-independent', async () => {
    const a = { metadata: { name: 'a', annotations: { 'release.cozystack.io/x': '1', other: 'y' } }, spec: { n: 1 } };
    const b = { metadata: { name: 'b' }, spec: { n: 2 } };
    expect(await definitionsHash([a, b])).toBe(await definitionsHash([b, a]));
    expect(await definitionsHash([a])).not.toBe(await definitionsHash([a, b]));
    // annotations outside release.cozystack.io/* do not roll cozystack-api
    expect(await definitionsHash([{ ...a, metadata: { ...a.metadata, annotations: { 'release.cozystack.io/x': '1' } } }])).toBe(await definitionsHash([a]));
  });
});

describe('Keycloak without a storage class (golden 06)', () => {
  it('asks for a volume without a class, as the chart renders it', () => {
    const db = keycloakObjects().find((o) => o.kind === 'Cluster')!;
    // golden 06: «persistentvolumeclaim/keycloak-db-1 Bound … 20Gi RWO local» after the fix; before it the claim has no class
    expect(db.spec.storage).toEqual({ size: '20Gi' });
    expect(db.spec.instances).toBe(2);
    const sts = keycloakObjects().find((o) => o.kind === 'StatefulSet')!;
    expect(sts.spec.replicas).toBe(2);
  });
  it('keeps the Keycloak pod restarting while its database is not ready', () => {
    const pod = { metadata: { name: 'keycloak-0', namespace: 'cozy-keycloak', uid: 'u1' }, status: { phase: 'Running', containerStatuses: [{ name: 'keycloak', restartCount: 2, ready: false }] } };
    const st = keycloakPodStatus(pod, false, '2026-12-24T18:30:00Z');
    // golden 06: «Back-off restarting failed container keycloak in pod keycloak-0_cozy-keycloak(…)»; «pod/keycloak-0 1/1 Running 6 (9m43s ago)» counts the restarts
    expect(st.containerStatuses[0].state.waiting.reason).toBe('CrashLoopBackOff');
    expect(st.containerStatuses[0].restartCount).toBe(3);
    expect(st.containerStatuses[0].ready).toBe(false);
    const ok = keycloakPodStatus(pod, true, '2026-12-24T18:45:00Z');
    expect(ok.containerStatuses[0].ready).toBe(true);
  });
  it('prepares the lab by removing the default class and enabling OIDC', () => {
    const cmds = STUCK_KEYCLOAK_PREPARE.filter((s) => 'kubectl' in s).map((s) => (s as { kubectl: string[] }).kubectl.join(' '));
    expect(cmds[0]).toContain('storageclass.kubernetes.io/is-default-class=false');
    expect(cmds[1]).toContain('"oidc":{"enabled":true}');
  });
});
