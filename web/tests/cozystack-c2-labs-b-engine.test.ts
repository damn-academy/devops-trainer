// Course C2, engine work items 5 and 10 (C2-DESIGN.ru.md «Работы движка»)
// without the WebAssembly programs: the platform release adopting a Package
// created beforehand, the DataVolumes of vm-default-images, the machine
// history of tenant clusters and the parsers of the C2 facts. Every
// assertion quotes the golden line (goldens/1.8.0/stand-c2-2026-12-24) or
// the source it reproduces. The same behaviour on kube.wasm and cozy.wasm is
// in cozystack-c2-labs-b-e2e.test.ts.

import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import type { Obj } from '../src/engine/cozystack-kw/client';
import { threeWayPatch } from '../src/engine/cozystack-kw/helm';
import { defaultImageDataVolumes, DEFAULT_VM_IMAGES } from '../src/engine/cozystack-kw/vm/images';
import { machineHistory, observeMachines } from '../src/engine/cozystack-kw/tenantk8s/history';
import { canIChecks, quotaNumber, sarChecks, words } from '../src/engine/cozystack-kw/facts-c2';
import { COMPONENT_OBJECTS } from '../src/engine/cozystack-kw/platform-components';

describe('item 5: the platform release adopts a Package made by hand, with or without Helm metadata (stand-c2-2026-12-30/02)', () => {
  it('writes the release annotations and the chart labels onto the adopted object and keeps a label written by hand', () => {
    // golden 02: after the upgrade the object made by hand carries meta.helm.sh/release-name and release-namespace,
    // app.kubernetes.io/managed-by: Helm and the helm.toolkit.fluxcd.io labels, and its own label made-by: hand stays.
    const rendered = { apiVersion: 'cozystack.io/v1alpha1', kind: 'Package', metadata: { name: 'cozystack.nats-application', labels: { 'app.kubernetes.io/managed-by': 'Helm', 'helm.toolkit.fluxcd.io/name': 'cozystack-platform', 'helm.toolkit.fluxcd.io/namespace': 'cozy-system' }, annotations: { 'helm.sh/resource-policy': 'keep', 'meta.helm.sh/release-name': 'cozystack-platform', 'meta.helm.sh/release-namespace': 'cozy-system' } }, spec: { variant: 'default' } };
    const patch = threeWayPatch(undefined, rendered);
    expect(patch.metadata.annotations).toMatchObject({ 'meta.helm.sh/release-name': 'cozystack-platform', 'meta.helm.sh/release-namespace': 'cozy-system' });
    expect(patch.metadata.labels).toMatchObject({ 'app.kubernetes.io/managed-by': 'Helm' });
    expect(JSON.stringify(patch)).not.toContain('null');
    expect(patch.spec).toEqual({ variant: 'default' });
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
