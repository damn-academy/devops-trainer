// Course C2, engine work items 5 and 10 (C2-DESIGN.ru.md «Работы движка»)
// without the WebAssembly programs: the platform release adopting a Package
// created beforehand, the DataVolumes of vm-default-images, the machine
// history of tenant clusters and the parsers of the C2 facts. Every
// assertion quotes the golden line (goldens/1.8.0/stand-c2-2026-12-24) or
// the source it reproduces. The same behaviour on kube.wasm and cozy.wasm is
// in cozystack-c2-labs-b-e2e.test.ts.

import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { ownershipConflict, threeWayPatch } from '../src/engine/cozystack-kw/helm';
import { defaultImageDataVolumes, DEFAULT_VM_IMAGES } from '../src/engine/cozystack-kw/vm/images';
import { machineHistory, observeMachines } from '../src/engine/cozystack-kw/tenantk8s/history';
import { canIChecks, quotaNumber, sarChecks, words } from '../src/engine/cozystack-kw/facts-c2';
import { COMPONENT_OBJECTS } from '../src/engine/cozystack-kw/platform-components';

function getOnly(objects: Record<string, Obj>): Kube {
  return new Kube((async (path: string) => {
    const o = objects[path.replace(/\?.*$/, '')];
    return new Response(JSON.stringify(o ?? { kind: 'Status', code: 404 }), { status: o ? 200 : 404, headers: { 'content-type': 'application/json' } });
  }) as never);
}

const pkg = (name: string, meta: Obj = {}): Obj => ({ apiVersion: 'cozystack.io/v1alpha1', kind: 'Package', metadata: { name, ...meta }, spec: { variant: 'default' } });
const doc = (o: Obj) => stringify(o);

describe('item 5: the platform release adopts a Package only with Helm ownership metadata', () => {
  const PATH = '/apis/cozystack.io/v1alpha1/packages/cozystack.vm-default-images';
  const rendered = [doc(pkg('cozystack.vm-default-images'))];

  it('adopts the Package the platform team created with the release metadata (golden 08: "was adopted when the package was added to enabledPackages: the platform HelmRelease stayed Ready")', async () => {
    const kube = getOnly({ [PATH]: pkg('cozystack.vm-default-images', { labels: { 'app.kubernetes.io/managed-by': 'Helm' }, annotations: { 'meta.helm.sh/release-name': 'cozystack-platform', 'meta.helm.sh/release-namespace': 'cozy-system', 'helm.sh/resource-policy': 'keep' } }) });
    expect(await ownershipConflict(kube, rendered, [], 'cozystack-platform', 'cozy-system', 'upgrade')).toBeUndefined();
  });

  it('refuses a Package without the metadata with Helm 3.20.1 validate.go text', async () => {
    const kube = getOnly({ [PATH]: pkg('cozystack.vm-default-images') });
    expect(await ownershipConflict(kube, rendered, [], 'cozystack-platform', 'cozy-system', 'upgrade')).toBe(
      'Unable to continue with update: Package "cozystack.vm-default-images" in namespace "" exists and cannot be imported into the current release: invalid ownership metadata; '
      + 'label validation error: missing key "app.kubernetes.io/managed-by": must be set to "Helm"; annotation validation error: missing key "meta.helm.sh/release-name": must be set to "cozystack-platform"; '
      + 'annotation validation error: missing key "meta.helm.sh/release-namespace": must be set to "cozy-system"');
  });

  it('names a wrong value (validate.go requireValue: "key %q must equal %q: current value is %q")', async () => {
    const kube = getOnly({ [PATH]: pkg('cozystack.vm-default-images', { labels: { 'app.kubernetes.io/managed-by': 'Helm' }, annotations: { 'meta.helm.sh/release-name': 'other', 'meta.helm.sh/release-namespace': 'cozy-system' } }) });
    expect(await ownershipConflict(kube, rendered, [], 'cozystack-platform', 'cozy-system', 'install')).toContain('Unable to continue with install: Package "cozystack.vm-default-images"');
    expect(await ownershipConflict(kube, rendered, [], 'cozystack-platform', 'cozy-system', 'install')).toContain('annotation validation error: key "meta.helm.sh/release-name" must equal "cozystack-platform": current value is "other"');
  });

  it('does not check objects the previous manifest already lists (upgrade.go: only the new objects are checked)', async () => {
    const kube = getOnly({ [PATH]: pkg('cozystack.vm-default-images') });
    expect(await ownershipConflict(kube, rendered, rendered, 'cozystack-platform', 'cozy-system', 'upgrade')).toBeUndefined();
  });
});

describe('item 5: the platform release patches an adopted Package as Helm does (pkg/kube/client.go createPatch)', () => {
  it('keeps the components the platform team wrote (golden 08: "the list stayed one image") and drops what the chart dropped', () => {
    const rendered = { apiVersion: 'cozystack.io/v1alpha1', kind: 'Package', metadata: { name: 'cozystack.vm-default-images', annotations: { 'helm.sh/resource-policy': 'keep', 'meta.helm.sh/release-name': 'cozystack-platform' } }, spec: { variant: 'default' } };
    // Adopted: the object is its own original, nothing is deleted, components are not named.
    expect(threeWayPatch(undefined, rendered)).toEqual(rendered);
    expect(threeWayPatch(undefined, rendered).spec).not.toHaveProperty('components');
    // A later render that dropped a field the previous one had deletes it.
    expect(threeWayPatch({ ...rendered, spec: { variant: 'default', components: { a: { values: { x: 1 } } } } }, rendered).spec).toEqual({ variant: 'default', components: null });
  });
});

describe('item 5: vm-default-images renders a DataVolume per image (packages/system/vm-default-images/templates/dv.yaml)', () => {
  const alpine = { name: 'alpine-3.21', url: 'https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2', storage: '1Gi', storageClass: 'replicated', os: { family: 'Linux', name: 'Alpine', version: '3.21' }, architecture: 'amd64' };

  it('golden 08: one image → datavolume.cdi.kubevirt.io/vm-default-images-alpine-3.21 in cozy-public, 1Gi on replicated', () => {
    const [dv, ...rest] = COMPONENT_OBJECTS['cozy-system/vm-default-images']({ spec: { values: { images: [alpine] } } } as Obj);
    expect(rest).toEqual([]);
    expect(dv.metadata).toMatchObject({ name: 'vm-default-images-alpine-3.21', namespace: 'cozy-public', labels: { 'app.kubernetes.io/managed-by': 'cozystack' } });
    expect(dv.metadata.annotations).toMatchObject({ 'vm-default-images.cozystack.io/name': 'alpine-3.21', 'vm-default-images.cozystack.io/os-name': 'Alpine', 'cdi.kubevirt.io/storage.usePopulator': 'true' });
    expect(dv.spec).toEqual({ contentType: 'kubevirt', source: { http: { url: alpine.url } }, storage: { resources: { requests: { storage: '1Gi' } }, storageClassName: 'replicated' } });
  });

  it('golden 08: "left alone, enabling it imports all 16 images (about 320Gi)"', () => {
    const dvs = defaultImageDataVolumes({});
    expect(dvs.map((d) => d.metadata.name)).toEqual(DEFAULT_VM_IMAGES.map((n) => `vm-default-images-${n}`));
    expect(dvs).toHaveLength(16);
    expect(dvs.reduce((s, d) => s + Number.parseInt(d.spec.storage.resources.requests.storage, 10), 0)).toBe(320);
  });

  it('dv.yaml:2–6: an image without a url fails the render', () => {
    expect(() => defaultImageDataVolumes({ images: [{ name: 'x', url: '' }] })).toThrow("A valid .url entry required for image 'x'!");
  });
});

describe('item 10: the machine history of a pool rollout (lab c2.cluster-upgrade)', () => {
  it('records the new machine running before the old one goes (controller.ts maxSurge 1)', () => {
    const m = (name: string, version: string, phase: string, extra: Obj = {}): Obj => ({ metadata: { name, namespace: 'tenant-x', ownerReferences: [{ kind: 'MachineDeployment', name: 'kubernetes-front-workers' }], ...extra }, spec: { clusterName: 'kubernetes-front', version }, status: { phase } });
    observeMachines([m('old', 'v1.34.9', 'Running')], 1000);
    observeMachines([m('old', 'v1.34.9', 'Running'), m('new', 'v1.35.6', 'Provisioning')], 2000);
    observeMachines([m('old', 'v1.34.9', 'Running'), m('new', 'v1.35.6', 'Running')], 3000);
    observeMachines([m('new', 'v1.35.6', 'Running')], 4000);
    const h = machineHistory().filter((r) => r.ns === 'tenant-x');
    expect(h).toEqual([
      { ns: 'tenant-x', cluster: 'kubernetes-front', name: 'old', pool: 'kubernetes-front-workers', version: 'v1.34.9', created: 1000, running: 1000, deleted: 4000 },
      { ns: 'tenant-x', cluster: 'kubernetes-front', name: 'new', pool: 'kubernetes-front-workers', version: 'v1.35.6', created: 2000, running: 3000 },
    ]);
  });
});

describe('item 10: access checks and quota numbers of the C2 facts', () => {
  const me = () => ({ user: 'admin', groups: ['system:masters'] });

  it('reads kubectl auth can-i with --as and -n, and its answer', () => {
    const typed = [
      { line: 'kubectl auth can-i create virtualmachineinstancemigrations.kubevirt.io -n tenant-vellum-nordline --as ops@nordline.example.net --as-group tenant-vellum-nordline-super-admin', out: 'no\n', code: 1, who: 'platform-admin', at: 5 },
      { line: 'kubectl auth can-i list packages', out: 'yes\n', code: 0, who: 'platform-admin', at: 6 },
    ];
    expect(canIChecks(typed as never, me)).toEqual([
      { via: 'can-i', user: 'ops@nordline.example.net', groups: ['tenant-vellum-nordline-super-admin'], verb: 'create', resource: 'virtualmachineinstancemigrations.kubevirt.io', namespace: 'tenant-vellum-nordline', allowed: false, who: 'platform-admin', at: 5 },
      { via: 'can-i', user: 'admin', groups: ['system:masters'], verb: 'list', resource: 'packages', namespace: '', allowed: true, who: 'platform-admin', at: 6 },
    ]);
  });

  it('reads a printed SubjectAccessReview', () => {
    const out = stringify({ apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview', spec: { user: 'viewer@vellum.example.org', groups: ['tenant-vellum-orders-view'], resourceAttributes: { verb: 'delete', group: 'apps.cozystack.io', resource: 'postgreses', namespace: 'tenant-vellum-orders' } }, status: { allowed: false } });
    expect(sarChecks([{ line: 'kubectl create -f sar.yaml -o yaml', out, code: 0, who: 'platform-admin', at: 1 }] as never)).toEqual([
      { via: 'sar', user: 'viewer@vellum.example.org', groups: ['tenant-vellum-orders-view'], verb: 'delete', resource: 'postgreses.apps.cozystack.io', namespace: 'tenant-vellum-orders', allowed: false, who: 'platform-admin', at: 1 },
    ]);
  });

  it('splits quoted words and sums quotas in canonical units (golden 01: cpu "44", memory 100Gi)', () => {
    expect(words(`kubectl patch x -p '{"a": 1}'`)).toEqual(['kubectl', 'patch', 'x', '-p', '{"a": 1}']);
    expect(quotaNumber('cpu', '44')).toBe(44);
    expect(quotaNumber('cpu', '500m')).toBe(0.5);
    expect(quotaNumber('memory', '100Gi')).toBe(100 * 2 ** 30);
  });
});
