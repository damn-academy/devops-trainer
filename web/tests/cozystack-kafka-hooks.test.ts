import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { kafkaPoolManifests } from '../src/engine/cozystack-kw/apps/kafka-hooks';

// The pool manifests go to kube.wasm, whose YAML reader is YAML 1.1: a value
// "on" written plain by a YAML 1.2 serialiser would come back as true.
describe('Kafka migration hook manifests', () => {
  it('keep strings that YAML 1.1 reads as booleans quoted', () => {
    const pool = { apiVersion: 'kafka.strimzi.io/v1', kind: 'KafkaNodePool', metadata: { name: 'events-broker', labels: { flag: 'on', other: 'yes' } }, spec: { replicas: 3 } };
    const job = { kind: 'Job', metadata: { name: 'kafka-events-kafka-migration' }, spec: { template: { spec: { containers: [{ name: 'm', env: [{ name: 'BROKER_MANIFEST', value: stringify(pool) }] }] } } } };
    const hr = { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: 'kafka-events', uid: 'u1' } };
    const [out] = kafkaPoolManifests([stringify(job)], hr);
    expect(out).toMatch(/flag: "on"/);
    expect(out).toMatch(/other: "yes"/);
    expect(out).toMatch(/name: kafka-events\n/);
  });
});
