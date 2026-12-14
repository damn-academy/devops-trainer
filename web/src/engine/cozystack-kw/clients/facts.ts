import { registerFacts } from '../ext';
import { s3store } from '../apps/s3store';
import { connectionAttempts } from './common';
import { redisData, redisKeys } from './redis';
import { kafkaMessages } from './kafka';
import { rabbitQueues } from './rabbitmq';
import { clientSqlFacts } from './sql';

registerFacts('clients', async () => ({ clients: {
  sql: await clientSqlFacts(),
  redis: Object.fromEntries([...redisData.keys()].map((key) => [key, redisKeys(key)])),
  kafka: Object.fromEntries([...kafkaMessages].map(([key, messages]) => [key, structuredClone(messages)])),
  rabbitmq: Object.fromEntries([...rabbitQueues].map(([key, messages]) => [key, [...messages]])),
  buckets: Object.fromEntries(s3store.bucketNames().map((bucket) => [bucket, s3store.list(bucket).map(({ key, size }) => ({ key, size }))])),
  connections: connectionAttempts.map((attempt) => ({ ...attempt })),
} }));
