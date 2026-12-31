// The HelmReleases the package operator generates, written by the tab the way
// internal/operator/package_reconciler.go (v1.8.0) builds them, so that a
// package's «generated N helmrelease(s)» matches `kubectl get hr -A` (persona
// round 24.12.2026, lab c0.inspect), plus the root tenant's monitoring with
// its dependsOn from lesson 6; and the exam lab lays out only the files of the
// tasks its attempt drew.
import { describe, expect, it } from 'vitest';
import { packageStatus, plannedReleases, platformPackageSource } from '../src/engine/cozystack-kw/packages';
import { drawnFiles } from '../src/engine/cozystack-kw/lab';
import { C0_LABS } from '../src/blocks/cozystack/c0/labs';

const linstor = {
  metadata: { name: 'cozystack.linstor' },
  spec: { variants: [{ name: 'default', dependsOn: ['cozystack.networking'], components: [
    { name: 'piraeus-operator-crds', install: { namespace: 'cozy-linstor', releaseName: 'piraeus-operator-crds' } },
    { name: 'piraeus-operator', install: { namespace: 'cozy-linstor', releaseName: 'piraeus-operator', dependsOn: ['piraeus-operator-crds'] } },
    { name: 'linstor', install: { namespace: 'cozy-linstor', releaseName: 'linstor', dependsOn: ['piraeus-operator'] } },
    { name: 'docs' },
  ] }] },
};
const networking = { metadata: { name: 'cozystack.networking' }, spec: { variants: [{ name: 'default', components: [{ name: 'cilium', install: { namespace: 'cozy-cilium' } }] }] } };
const vmo = { metadata: { name: 'cozystack.victoria-metrics-operator' }, spec: { variants: [{ name: 'default', components: [{ name: 'victoria-metrics-operator', install: { namespace: 'cozy-victoria-metrics-operator' } }] }] } };
const pkg = (name: string) => ({ metadata: { name }, spec: { variant: 'default' } });

describe('platform releases', () => {
  const sources = [linstor, networking, vmo, platformPackageSource()];
  const packages = [pkg('cozystack.linstor'), pkg('cozystack.networking'), pkg('cozystack.victoria-metrics-operator'), pkg('cozystack.cozystack-platform')];
  const planned = plannedReleases(sources, packages);
  it('one release per installed component, as the package status counts', () => {
    const mine = planned.filter((r) => r.labels['cozystack.io/package'] === 'cozystack.linstor');
    expect(mine.map((r) => `${r.ns}/${r.name}`)).toEqual(['cozy-linstor/piraeus-operator-crds', 'cozy-linstor/piraeus-operator', 'cozy-linstor/linstor']);
    const msg = packageStatus(packages[0], linstor).conditions[0].message;
    expect(msg).toContain(`generated ${mine.length} helmrelease(s)`);
  });
  it('chartRef and dependsOn as the operator builds them', () => {
    const l = planned.find((r) => r.name === 'linstor')!;
    expect(l.spec.chartRef).toEqual({ kind: 'ExternalArtifact', name: 'cozystack-linstor-default-linstor', namespace: 'cozy-system' });
    expect(l.spec.dependsOn).toEqual([{ name: 'piraeus-operator', namespace: 'cozy-linstor' }, { name: 'cilium', namespace: 'cozy-cilium' }]);
  });
  it('the platform package and the root tenant monitoring', () => {
    expect(planned.some((r) => r.ns === 'cozy-system' && r.name === 'cozystack-platform')).toBe(true);
    const m = planned.find((r) => r.ns === 'tenant-root' && r.name === 'monitoring')!;
    expect(m.spec.dependsOn).toEqual([{ name: 'victoria-metrics-operator', namespace: 'cozy-victoria-metrics-operator' }]);
  });
});

describe('exam home files', () => {
  it('only the manifest of the drawn diagnosis task is laid out', () => {
    const exam = C0_LABS['c0.exam'];
    expect(Object.keys(drawnFiles(exam, ['stuck-cpu', 'ports-alt']).files ?? {})).toEqual(['payroll.yaml']);
    expect(Object.keys(drawnFiles(exam, ['stuck-memory']).files ?? {})).toEqual(['invoices.yaml']);
  });
});
