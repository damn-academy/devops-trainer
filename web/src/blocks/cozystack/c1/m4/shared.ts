// Helpers of the lessons of modules 4–6 of the course «Cozystack для команд
// приложений»: the section builders and quiz helpers of C0 (c0/m3/shared.ts)
// under this course's block id, and the sources the lessons cite. Facts are
// checked on Cozystack 1.8.0: the goldens (cozystack/goldens/1.8.0), the
// charts in packages/apps/<app> and their ApplicationDefinitions in
// packages/system/<app>-rd of the v1.8.0 source.

import type { SourceLink } from '../../../../core/types';

export { after, callout, figure, finalTitle, howto, lab, mcq, more, moduleQuiz, options, quiz, src, summary, text } from '../../c0/m3/shared';

export const BLOCK = 'cozystack-app-teams';
export const VERIFIED = 'Cozystack 1.8.0';

const docs = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack documentation v1.8`, url: `https://cozystack.io/docs/v1.8/${path}` });
const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  deployApp: docs('Deploy Managed Applications', 'getting-started/deploy-app/'),
  tenantsGuide: docs('Tenant System', 'guides/tenants/'),
  postgres: docs('Managed PostgreSQL Service', 'applications/postgres/'),
  mariadb: docs('Managed MariaDB Service', 'applications/mariadb/'),
  clickhouse: docs('Managed ClickHouse Service', 'applications/clickhouse/'),
  mongodb: docs('Managed MongoDB Service', 'applications/mongodb/'),
  redis: docs('Managed Redis Service', 'applications/redis/'),
  kafka: docs('Managed Kafka Service', 'applications/kafka/'),
  rabbitmq: docs('Managed RabbitMQ Service', 'applications/rabbitmq/'),
  nats: docs('Managed NATS Service', 'applications/nats/'),
  bucket: docs('S3 Bucket', 'applications/bucket/'),
  harbor: docs('Managed Harbor Container Registry', 'applications/harbor/'),
  objectStorage: docs('Object Storage', 'operations/services/object-storage/'),
  mariadbChart: gh('The mariadb chart', 'packages/apps/mariadb'),
  clickhouseChart: gh('The clickhouse chart', 'packages/apps/clickhouse'),
  mongodbChart: gh('The mongodb chart', 'packages/apps/mongodb'),
  redisChart: gh('The redis chart', 'packages/apps/redis'),
  kafkaChart: gh('The kafka chart', 'packages/apps/kafka'),
  rabbitmqChart: gh('The rabbitmq chart', 'packages/apps/rabbitmq'),
  bucketChart: gh('The bucket chart', 'packages/apps/bucket'),
  bucketSystemChart: gh('The bucket system chart', 'packages/system/bucket'),
  appDefs: gh('ApplicationDefinitions of the catalog', 'packages/system'),
  mariadbOperator: ext('mariadb-operator documentation', 'https://github.com/mariadb-operator/mariadb-operator/tree/main/docs'),
  altinity: ext('Altinity clickhouse-operator documentation', 'https://github.com/Altinity/clickhouse-operator/tree/master/docs'),
  replicatedMergeTree: ext('Data Replication — ClickHouse documentation', 'https://clickhouse.com/docs/engines/table-engines/mergetree-family/replication'),
  redisSentinel: ext('High availability with Redis Sentinel — Redis documentation', 'https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/'),
  redisOperator: ext('freshworks-oss redis-operator', 'https://github.com/freshworks-oss/redis-operator'),
  strimzi: ext('Strimzi documentation', 'https://strimzi.io/documentation/'),
  kafkaIntro: ext('Introduction — Apache Kafka documentation', 'https://kafka.apache.org/documentation/#introduction'),
  rabbitmqOperator: ext('RabbitMQ Cluster Kubernetes Operator', 'https://www.rabbitmq.com/kubernetes/operator/operator-overview'),
  rabbitmqAccess: ext('Authentication, Authorisation, Access Control — RabbitMQ documentation', 'https://www.rabbitmq.com/docs/access-control'),
  cosi: ext('Container Object Storage Interface (COSI) — Kubernetes documentation', 'https://kubernetes.io/blog/2022/09/02/cosi-kubernetes-object-storage-management/'),
  seaweedfs: ext('SeaweedFS', 'https://github.com/seaweedfs/seaweedfs'),
  awsS3: ext('aws s3 — AWS CLI Command Reference', 'https://docs.aws.amazon.com/cli/latest/reference/s3/'),
};
