// Cozystack 1.8.0 kafka/templates/migration-hook.yaml: the Job applies these
// two rendered env manifests before the Kafka CR. No shell runs in the tab.
import { parse, stringify } from 'yaml';
import type { Obj } from '../client';

export function kafkaPoolManifests(hooks: string[], hr: Obj): string[] {
  return hooks.flatMap((doc) => {
    const job = parse(doc);
    if (job.kind !== 'Job' || !job.metadata.name.endsWith('-kafka-migration')) return [];
    return (job.spec.template.spec.containers ?? []).flatMap((container: Obj) => (container.env ?? [])
      .filter((v: Obj) => ['BROKER_MANIFEST', 'CONTROLLER_MANIFEST'].includes(v.name))
      .map((v: Obj) => {
        const pool = parse(v.value);
        if (pool.kind !== 'KafkaNodePool' || pool.apiVersion !== 'kafka.strimzi.io/v1') throw new Error('Unexpected Kafka migration hook manifest');
        pool.metadata.ownerReferences = [{ apiVersion: hr.apiVersion, kind: hr.kind, name: hr.metadata.name, uid: hr.metadata.uid, controller: true }];
        // YAML 1.1, as kube.wasm reads it: a quoted "on" or "yes" stays a string.
        return stringify(pool, { version: '1.1' });
      }));
  });
}
