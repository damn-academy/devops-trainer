// Shrinks the operator CRD schemas the bundle carries into the tab.
//
// kube-apiserver keeps every CRD schema several times (the stored object,
// its internal version, the structural schema, the OpenAPI v2 and v3
// models): with the 70 CRDs of the C1 catalog the live Go heap after boot
// was 484 MB, with the 38 platform CRDs alone 252 MB
// (web/src/engine/cozystack-kw/C1-STATUS.md).
// Most of an operator's schema is copies of Kubernetes core types embedded
// in its pod templates: containers, volumes, affinity, probes, security
// contexts. Those subtrees are replaced with
// `x-kubernetes-preserve-unknown-fields`, which keeps every value written
// into them (Helm and the emulators read them back unchanged) and drops only
// the API server's validation and `kubectl explain` text below these keys.
// Kept as they are:
//   - the top level of `spec` and `status` (only nested keys are trimmed);
//   - a subtree whose field a CEL rule above it reads (x-kubernetes-validations);
//   - the CloudNativePG Cluster, whose spec the C0 and C1 labs read and edit.
// The CRD's names, versions, printer columns and subresources stay.

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The yaml package of the site (web/node_modules), as the other build scripts use it.
const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/package.json'));
const YAML = require('yaml');

export const EMBEDDED_CORE_KEYS = new Set([
  'affinity', 'nodeAffinity', 'podAffinity', 'podAntiAffinity', 'tolerations', 'topologySpreadConstraints',
  'containers', 'initContainers', 'ephemeralContainers', 'sidecars',
  'volumes', 'volumeMounts', 'sidecarVolumes', 'sidecarPVCs',
  'securityContext', 'podSecurityContext', 'containerSecurityContext',
  'livenessProbe', 'readinessProbe', 'startupProbe', 'lifecycle', 'env', 'envFrom',
  'podTemplate', 'template', 'podSpec',
  'volumeClaimTemplates', 'volumeClaimTemplate', 'volumeSpec', 'dataVolumeClaimSpec', 'persistentVolumeClaim', 'pvc',
]);
export const KEEP_CRDS = new Set(['clusters.postgresql.cnpg.io']);

const open = (schema) => schema.type === 'array'
  ? { type: 'array', items: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } }
  : { type: 'object', 'x-kubernetes-preserve-unknown-fields': true };

function trim(schema, depth, rules) {
  if (!schema || typeof schema !== 'object') return;
  const here = rules + (schema['x-kubernetes-validations'] ?? []).map((r) => ` ${r.rule}`).join('');
  if (schema.properties) {
    for (const [key, sub] of Object.entries(schema.properties)) {
      const nested = sub && typeof sub === 'object' && (sub.properties || sub.items);
      if (depth > 1 && nested && EMBEDDED_CORE_KEYS.has(key) && !here.includes(`.${key}`)) schema.properties[key] = open(sub);
      else trim(sub, depth + 1, here);
    }
  }
  if (schema.items) trim(schema.items, depth + 1, here);
  if (schema.additionalProperties && typeof schema.additionalProperties === 'object') trim(schema.additionalProperties, depth + 1, here);
  for (const k of ['allOf', 'anyOf', 'oneOf']) if (Array.isArray(schema[k])) for (const s of schema[k]) trim(s, depth + 1, here);
}

/** One CRD document (YAML text) with its embedded core types opened. */
export function trimEmbeddedSchemas(doc) {
  const crd = YAML.parse(doc);
  if (!crd || crd.kind !== 'CustomResourceDefinition' || KEEP_CRDS.has(crd.metadata?.name)) return doc;
  for (const v of crd.spec?.versions ?? []) if (v.schema?.openAPIV3Schema) trim(v.schema.openAPIV3Schema, 0, '');
  // YAML 1.1 quoting: kube-apiserver reads the bundle with a YAML 1.1 parser, where a bare
  // `no` or `yes` is a boolean, so the enum `["no", "optional", "yes"]` of the RedisFailover
  // field tls.authClients (v1.8.0 redis-operator CRD) came back as false and true, and every
  // Redis with tls.enabled was refused (exam e2e 30.12.2026).
  return YAML.stringify(crd, { lineWidth: 0, version: '1.1' }).trimEnd();
}
