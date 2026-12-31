// tools/cozy-wasm/trim-schemas.mjs: operator CRDs lose the Kubernetes core
// types embedded deep in their schemas and keep everything a lab or a CEL
// rule reads.
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
// @ts-ignore a build script without type declarations
import { trimEmbeddedSchemas } from '../../tools/cozy-wasm/trim-schemas.mjs';

const containers = { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, image: { type: 'string' } } } };
const crd = (name: string, spec: object) => YAML.stringify({
  apiVersion: 'apiextensions.k8s.io/v1', kind: 'CustomResourceDefinition', metadata: { name },
  spec: { group: 'example.io', names: { kind: 'Thing', plural: 'things' }, scope: 'Namespaced', versions: [{ name: 'v1', served: true, storage: true, subresources: { status: {} },
    additionalPrinterColumns: [{ name: 'Ready', type: 'string', jsonPath: '.status.ready' }],
    schema: { openAPIV3Schema: { type: 'object', properties: { spec: { type: 'object', properties: spec }, status: { type: 'object', properties: { ready: { type: 'string' } } } } } } }] },
});
const specOf = (doc: string) => YAML.parse(doc).spec.versions[0].schema.openAPIV3Schema.properties.spec.properties;

describe('trimmed operator CRD schemas', () => {
  it('opens embedded core types below the top level of spec and keeps the rest', () => {
    const out = trimEmbeddedSchemas(crd('things.example.io', {
      replicas: { type: 'integer', minimum: 1 },
      template: { type: 'object', properties: { spec: { type: 'object', properties: { containers } } } },
      broker: { type: 'object', properties: { containers, affinity: { type: 'object', properties: { nodeAffinity: { type: 'object', properties: { x: { type: 'string' } } } } }, size: { type: 'string' } } },
    }));
    const spec = specOf(out);
    expect(spec.replicas).toEqual({ type: 'integer', minimum: 1 });
    expect(spec.broker.properties.containers).toEqual({ type: 'array', items: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } });
    expect(spec.broker.properties.affinity).toEqual({ type: 'object', 'x-kubernetes-preserve-unknown-fields': true });
    expect(spec.broker.properties.size).toEqual({ type: 'string' });
    // The top-level template stays; the containers inside it are nested, so they open.
    expect(spec.template.properties.spec.properties.containers['x-kubernetes-preserve-unknown-fields']).toBeUndefined();
    expect(spec.template.properties.spec.properties.containers.items['x-kubernetes-preserve-unknown-fields']).toBe(true);
    const v = YAML.parse(out).spec.versions[0];
    expect(v.additionalPrinterColumns).toHaveLength(1);
    expect(v.subresources).toEqual({ status: {} });
    expect(/^metadata:\n {2}name: things\.example\.io$/m.test(out)).toBe(true);
  });

  it('keeps a subtree a CEL rule above it reads', () => {
    const out = trimEmbeddedSchemas(crd('etcds.example.io', {
      restore: { type: 'object', 'x-kubernetes-validations': [{ rule: '!has(self.source.pvc) || size(self.source.pvc.subPath) > 0' }],
        properties: { source: { type: 'object', properties: { pvc: { type: 'object', properties: { subPath: { type: 'string' } } } } } } },
    }));
    expect(specOf(out).restore.properties.source.properties.pvc.properties.subPath).toEqual({ type: 'string' });
  });

  it('leaves the CloudNativePG Cluster as it is', () => {
    const doc = crd('clusters.postgresql.cnpg.io', { x: { type: 'object', properties: { affinity: { type: 'object', properties: { y: { type: 'string' } } } } } });
    expect(trimEmbeddedSchemas(doc)).toBe(doc);
  });

  it('keeps an enum of "no" and "yes" strings for the YAML 1.1 parser of kube-apiserver', () => {
    // The RedisFailover tls.authClients enum of the v1.8.0 redis-operator CRD.
    const out = trimEmbeddedSchemas(crd('redisfailovers.databases.spotahome.com', { tls: { type: 'object', properties: { authClients: { type: 'string', enum: ['no', 'optional', 'yes'] } } } }));
    expect(YAML.parse(out, { version: '1.1' }).spec.versions[0].schema.openAPIV3Schema.properties.spec.properties.tls.properties.authClients.enum).toEqual(['no', 'optional', 'yes']);
  });
});
