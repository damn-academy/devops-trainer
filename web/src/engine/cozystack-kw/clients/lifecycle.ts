// Release and COSI claim deletion collect data as well as Kubernetes objects.
import { registerEmulator } from '../ext';
import { redisData } from './redis';
import { kafkaMessages } from './kafka';
import { rabbitQueues } from './rabbitmq';
import { dropClientSql } from './sql';
import { s3store } from '../apps/s3store';

registerEmulator('client-data-lifecycle', (env) => {
  const releaseStop = env.client.informer('/apis/helm.toolkit.fluxcd.io/v2/helmreleases', async (event, o) => {
    if (event !== 'DELETED') return;
    const prefix = `${o.metadata.namespace}/${o.metadata.name}`;
    redisData.delete(prefix);
    for (const key of kafkaMessages.keys()) if (key.startsWith(`${prefix}/`)) kafkaMessages.delete(key);
    for (const key of rabbitQueues.keys()) if (key.startsWith(`${prefix}/`)) rabbitQueues.delete(key);
    await dropClientSql(o.metadata.namespace, o.metadata.name);
  });
  const bucketStop = env.client.informer('/apis/objectstorage.k8s.io/v1alpha1/bucketclaims', (event, o) => {
    if (event === 'DELETED' && o.status?.bucketName) s3store.dropBucket(o.status.bucketName);
  });
  return { name: 'client-data-lifecycle', stop() { releaseStop(); bucketStop(); } };
});
