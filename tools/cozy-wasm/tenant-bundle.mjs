// E4 operator schemas from the pinned release. CAPI serves only v1beta1 in
// the tab: its v1beta2 conversion webhook does not run here, and the real
// Cozystack 1.8 application charts use v1beta1. Keep that upstream schema,
// defaults and printer columns; never pretend that a webhook converted it.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { parseAllDocuments, stringify } = createRequire(new URL('../../web/package.json', import.meta.url))('yaml');
export function tenantCRDs(root) {
  const files = [
    'capi-providers-core/files/core-components.yaml',
    'capi-providers-cpprovider/files/control-plane-components.yaml',
    'capi-providers-infraprovider/files/infrastructure-components.yaml',
    'kamaji/charts/kamaji/crds/kamaji.clastix.io_tenantcontrolplanes.yaml',
    'kamaji/charts/kamaji/crds/kamaji.clastix.io_datastores.yaml',
  ];
  const kinds = new Set(['clusters.cluster.x-k8s.io', 'machines.cluster.x-k8s.io', 'machinedeployments.cluster.x-k8s.io', 'machinesets.cluster.x-k8s.io', 'machinehealthchecks.cluster.x-k8s.io', 'kamajicontrolplanes.controlplane.cluster.x-k8s.io', 'kubevirtclusters.infrastructure.cluster.x-k8s.io', 'kubevirtmachines.infrastructure.cluster.x-k8s.io', 'kubevirtmachinetemplates.infrastructure.cluster.x-k8s.io', 'tenantcontrolplanes.kamaji.clastix.io', 'datastores.kamaji.clastix.io']);
  const etcd = execFileSync('helm', ['template', 'etcd-operator-crds', path.join(root, 'packages/system/etcd-operator-crds')], { encoding: 'utf8', maxBuffer: 16 << 20 });
  const crds = files.flatMap((file) => parseAllDocuments(fs.readFileSync(path.join(root, 'packages/system', file), 'utf8')).map((d) => {
    if (d.errors.length) throw d.errors[0];
    return d.toJS();
  })).filter((o) => o?.kind === 'CustomResourceDefinition' && kinds.has(o.metadata.name));
  for (const crd of crds) {
    if (crd.spec.group !== 'cluster.x-k8s.io') continue;
    const version = crd.spec.versions.find((v) => v.name === 'v1beta1');
    if (!version) throw new Error(`${crd.metadata.name}: missing chart-compatible v1beta1 schema`);
    version.storage = true; version.served = true;
    crd.spec.versions = [version]; crd.spec.conversion = { strategy: 'None' };
  }
  return [etcd, ...crds.map((c) => stringify(c))].join('\n---\n');
}
