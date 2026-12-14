#!/usr/bin/env node
// Offline real-chart fixture for E4 tests until E1's runtime renderer is merged.
// Only _cluster/_namespace facts are supplied; the release checkout is never edited.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tenantCRDs } from './tenant-bundle.mjs';
const [source, output] = process.argv.slice(2);
if (!source || !output) throw new Error('usage: tenant-fixture.mjs <v1.8 checkout> <output-dir>');
fs.mkdirSync(output, { recursive: true });
const values = `${output}/tenant-values.json`;
fs.writeFileSync(values, JSON.stringify({ _cluster: { 'root-host': 'example.org', 'cluster-domain': 'cozy.local', 'etcd-storage-class-local': 'local', 'etcd-storage-class-replicated': 'replicated', scheduling: {} }, _namespace: { host: 'academy.example.org', ingress: 'tenant-root', etcd: 'tenant-root', monitoring: 'tenant-root' }, oidc: { mode: 'None' }, controlPlane: { replicas: 1 }, cluster: 'front', minReplicas: 1, maxReplicas: 3, resources: { cpu: '2', memory: '4Gi' } }));
for (const [chart, name] of [['kubernetes', 'kubernetes-front'], ['kubernetes-nodes', 'kubernetes-nodes-front-workers']]) {
  const text = execFileSync('helm', ['template', name, `${source}/packages/apps/${chart}`, '-n', 'tenant-academy', '-f', values], { encoding: 'utf8', maxBuffer: 32 << 20 });
  fs.writeFileSync(`${output}/${chart}.yaml`, text);
}
fs.writeFileSync(`${output}/tenant-crds.yaml`, tenantCRDs(source));
