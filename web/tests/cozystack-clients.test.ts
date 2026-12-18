import { describe, expect, it } from 'vitest';
import { redisCommand, redisData } from '../src/engine/cozystack-kw/clients/redis';
import { clientSqlFacts, executeSql, sqlDialect } from '../src/engine/cozystack-kw/clients/sql';
import { awsProfile } from '../src/engine/cozystack-kw/clients/aws';
import { stateParts } from '../src/engine/cozystack-kw/ext';
import { kafkaPoolManifests } from '../src/engine/cozystack-kw/apps/kafka-hooks';
import { isPlatformBucket } from '../src/engine/cozystack-kw/apps/bucket';
import { bucketClaimVerdict } from '../src/engine/cozystack-kw/cnpg';
import { stringify, parse } from 'yaml';

describe('C1 application clients', () => {
  it('Redis expires keys, retains TTL semantics, and restores persisted state', async () => {
    const key = 'tenant-academy/redis-cache'; redisData.clear();
    expect(redisCommand(key, ['GET', 'missing'], 0)).toBe('(nil)\n');
    expect(redisCommand(key, ['SET', 'a', 'hello'], 0)).toBe('OK\n');
    expect(redisCommand(key, ['TTL', 'a'], 0)).toBe('(integer) -1\n');
    expect(redisCommand(key, ['EXPIRE', 'a', '10'], 0)).toBe('(integer) 1\n');
    expect(redisCommand(key, ['TTL', 'a'], 2000)).toBe('(integer) 8\n');
    const saved = structuredClone(await stateParts().get('redis-data')!.save());
    redisData.clear(); await stateParts().get('redis-data')!.load(saved);
    expect(redisCommand(key, ['GET', 'a'], 9999)).toBe('"hello"\n');
    expect(redisCommand(key, ['GET', 'a'], 10000)).toBe('(nil)\n');
    expect(redisCommand(key, ['TTL', 'a'], 10000)).toBe('(integer) -2\n');
  });
  it('executes MariaDB and ClickHouse lab SQL in separate databases and enforces read-only transactions', async () => {
    await executeSql('mariadb/ns/db/orders', 'CREATE TABLE orders (id INT, item VARCHAR(100)); INSERT INTO orders VALUES (1, \'book\');', 'mariadb');
    expect(await executeSql('mariadb/ns/db/orders', 'SELECT count(*) FROM orders;', 'mariadb')).toContain('1');
    await executeSql('clickhouse/ns/reports/default', 'CREATE TABLE orders (id UInt32, item String) ENGINE = MergeTree ORDER BY id; INSERT INTO orders VALUES (2, \'report\');', 'clickhouse');
    expect(await executeSql('clickhouse/ns/reports/default', 'SELECT count() FROM orders;', 'clickhouse')).toContain('1');
    expect(await executeSql('mariadb/ns/db/orders', 'SHOW TABLES;', 'mariadb')).toContain('orders');
    expect(await executeSql('mariadb/ns/db/orders', 'DESCRIBE orders;', 'mariadb')).toContain('character varying');
    await expect(executeSql('mariadb/ns/db/orders', 'INSERT INTO orders VALUES (3, \'forbidden\');', 'mariadb', true)).rejects.toThrow(/read.only/i);
    await expect(executeSql('mariadb/ns/db/orders', 'SET TRANSACTION READ WRITE; INSERT INTO orders VALUES (3, \'forbidden\');', 'mariadb', true)).rejects.toThrow('Unsupported SQL statement');
    await expect(executeSql('mariadb/ns/db/orders', 'SELECT * FROM client_2.orders;', 'mariadb')).rejects.toThrow(/permission denied/i);
    await expect(executeSql('mariadb/ns/db/orders', "SELECT set_config('role', 'postgres', true)", 'mariadb')).rejects.toThrow(/permission denied/i);
    expect(await clientSqlFacts()).toEqual({ 'mariadb/ns/db/orders': { orders: 1 }, 'clickhouse/ns/reports/default': { orders: 1 } });
  }, 30_000);
  it('loads named AWS profiles without leaking another profile into them', () => {
    expect(awsProfile('[default]\naws_access_key_id=one\n[reader]\naws_access_key_id=two\naws_secret_access_key=secret\n', 'reader')).toEqual({ aws_access_key_id: 'two', aws_secret_access_key: 'secret' });
  });
  it('runs ClickHouse DDL ON CLUSTER with a replicated engine as one table of the tab', async () => {
    expect(sqlDialect("CREATE TABLE order_events ON CLUSTER clickhouse (ts DateTime, region String, amount Decimal(10, 2)) ENGINE = ReplicatedMergeTree ORDER BY ts;", 'clickhouse'))
      .toBe('CREATE TABLE order_events (ts TIMESTAMP, region TEXT, amount Decimal(10, 2));');
    await executeSql('clickhouse/ns/analytics/default', "CREATE TABLE order_events ON CLUSTER clickhouse (ts DateTime, region String, amount Decimal(10, 2)) ENGINE = ReplicatedMergeTree ORDER BY ts; INSERT INTO order_events VALUES (now(), 'north', 120.50), (now(), 'south', 80.00);", 'clickhouse');
    expect(await executeSql('clickhouse/ns/analytics/default', 'SELECT count() FROM order_events;', 'clickhouse')).toBe('count\n2\n');
  }, 30_000);
  it('keeps quoted strings intact in simple SQL dialect translation', () => {
    expect(sqlDialect('SELECT count() FROM orders', 'clickhouse')).toBe('SELECT count(*) FROM orders');
    expect(sqlDialect("SELECT 'String count() UInt32'", 'clickhouse')).toBe("SELECT 'String count() UInt32'");
  });
  it('applies Kafka pool manifests carried by the real chart pre hook', () => {
    const pool = 'apiVersion: kafka.strimzi.io/v1\nkind: KafkaNodePool\nmetadata:\n  name: b-12345678\nspec:\n  replicas: 3\n  roles: [broker]\n';
    const hook = stringify({ kind: 'Job', metadata: { name: 'kafka-events-kafka-migration' }, spec: { template: { spec: { containers: [{ env: [{ name: 'BROKER_MANIFEST', value: pool }] }] } } } });
    const [rendered] = kafkaPoolManifests([hook], { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: 'kafka-events', uid: 'release-uid' } });
    expect(parse(rendered).spec).toEqual({ replicas: 3, roles: ['broker'] });
    expect(parse(rendered).metadata.ownerReferences[0].uid).toBe('release-uid');
  });
  it('forces the system release only for the platform bucket, as backupstrategy-controller of 1.8.0 does', () => {
    expect(isPlatformBucket('tenant-root', 'bucket-cozy-backups')).toBe(true);
    expect(isPlatformBucket('tenant-academy', 'bucket-exports')).toBe(false);
    expect(isPlatformBucket('tenant-root', 'bucket-artifacts')).toBe(false);
  });
  it('reports an unprovisioned BucketClaim on the WorkloadMonitor as cozystack-controller 1.8.0 does (golden 06)', () => {
    expect(bucketClaimVerdict({ metadata: { name: 'bucket-artifacts' }, spec: { bucketClassName: 'tenant-root' } })).toEqual({ reason: 'BucketClaimNotReady', message: 'BucketClaim bucket-artifacts of bucket class tenant-root is not provisioned' });
    expect(bucketClaimVerdict({ metadata: { name: 'bucket-artifacts' }, spec: {}, status: { bucketReady: true } })).toEqual({ reason: '', message: '' });
    expect(bucketClaimVerdict(undefined)).toEqual({ reason: '', message: '' });
  });
});
