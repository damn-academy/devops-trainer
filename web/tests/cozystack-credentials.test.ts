import { beforeEach, describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { checkPassword, credentialFacts, encodePassword, observeAccount, scramVerifier, wasManagedAccount } from '../src/engine/cozystack-kw/credentials';
import { stateParts } from '../src/engine/cozystack-kw/ext';

const ns = 'tenant-academy';
const template = { metadata: { name: 'postgres-orders.web' }, spec: { username: 'web' } };
function client(objects: Record<string, Obj>) {
  return new Kube(async (path) => new Response(JSON.stringify(objects[path] ?? {}), { status: path in objects ? 200 : 404 }));
}
const tp = `/apis/cozystack.io/v1alpha1/namespaces/${ns}/credentialtemplates/postgres-orders.web`;
const sp = `/api/v1/namespaces/${ns}/secrets/postgres-orders.web.account`;
const origin = 'credentials.cozystack.io/origin';
const historyKey = 'credentials.cozystack.io/history';
beforeEach(async () => { await stateParts().get('credentials')!.load(undefined); });

describe('C1 credentials: v1.8.0 format and account contracts', () => {
  it('matches the native server encodings from pkg/credentials/format', async () => {
    expect(await encodePassword('mysql-native', 'test')).toBe('*94BDCEBE19083CE2A1F959FD02F964C7AF4CFC29');
    expect(await encodePassword('sha256', 'test')).toBe('9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');
    expect(await encodePassword('plaintext', 'test')).toBe('test');
    await expect(encodePassword('unknown', 'test')).rejects.toThrow('unknown password format');
  });
  it('refuses revoked passwords immediately and removed users even with an orphan Secret', async () => {
    const sec = { metadata: { annotations: { [origin]: 'Minted' } }, data: { password: btoa(await scramVerifier('first')) } };
    const objects = { [tp]: template, [sp]: sec };
    const kube = client(objects);
    const request = { ns, kind: 'Postgres', app: 'orders', user: 'web', password: 'first', error: 'FATAL:  password authentication failed for user "web"' };
    expect(await checkPassword(kube, request)).toBe(true);
    sec.metadata.annotations[origin] = 'Revoked';
    expect(await checkPassword(kube, request)).toBe(false);
    sec.metadata.annotations[origin] = 'Minted';
    sec.data.password = btoa(await scramVerifier('second'));
    expect(await checkPassword(kube, request)).toBe(false);
    expect(await checkPassword(kube, { ...request, password: 'second' })).toBe(true);
    delete (objects as Record<string, Obj>)[tp];
    expect(await checkPassword(kube, { ...request, password: 'second' })).toBe(false);
    const saved = await stateParts().get('credentials')!.save();
    expect(JSON.stringify(saved)).not.toContain('second');
  });
  it.each([
    ['MariaDB', 'mariadb-orders-credentials', 'web'],
    ['ClickHouse', 'clickhouse-orders-credentials', 'web'],
    ['Redis', 'redis-orders-auth', 'password'],
    ['RabbitMQ', 'rabbitmq-orders-web-credentials', 'password'],
    ['MongoDB', 'mongodb-orders-credentials', 'password'],
    ['Bucket', 'bucket-orders-web-credentials', 'secretKey'],
  ])('checks %s legacy tenant Secret without inventing Credential objects', async (kind, secret, key) => {
    const kube = client({ [`/api/v1/namespaces/${ns}/secrets/${secret}`]: { data: { [key]: btoa('pass'), username: btoa('web') } } });
    const request = { ns, app: 'orders', kind, user: 'web', password: 'pass', error: 'access denied' };
    expect(await checkPassword(kube, request)).toBe(true);
    expect(await checkPassword(kube, { ...request, password: 'wrong' })).toBe(false);
  });
  it('counts repeated same-second mints without counting unrelated Secret updates', async () => {
    const history = Array.from({ length: 10 }, () => ({ operation: 'Mint', at: 'same-second', by: 'user' }));
    const sec = { metadata: { namespace: ns, name: 'postgres-orders.web.account', uid: 'one', resourceVersion: '1', annotations: { [historyKey]: JSON.stringify(history) } }, data: { password: 'verifier-one' } };
    observeAccount(sec);
    sec.metadata.resourceVersion = '2'; sec.data.password = 'verifier-two'; observeAccount(sec);
    sec.metadata.resourceVersion = '3'; observeAccount(sec);
    expect(wasManagedAccount(ns, 'postgres-orders', 'web')).toBe(true);
    const saved = await stateParts().get('credentials')!.save() as { counts: [string, { mints: number }][] };
    expect(saved.counts[0][1].mints).toBe(11);
  });
  it('preserves counters beyond the ten-entry API history and through state reload', async () => {
    let history: Obj[] = [{ operation: 'Create', at: '0', by: 'controller' }];
    const sec = (rv: number) => ({ metadata: { namespace: ns, name: 'postgres-orders.web.account', uid: 'one', resourceVersion: String(rv), annotations: { [historyKey]: JSON.stringify(history) } } });
    observeAccount(sec(0));
    for (let n = 1; n <= 24; n++) {
      history = [{ operation: n % 2 ? 'Mint' : 'Revoke', at: String(n), by: 'user' }, ...history].slice(0, 10);
      observeAccount(sec(n));
      observeAccount(sec(n));
      observeAccount(sec(n - 1));
    }
    const part = stateParts().get('credentials')!;
    const snapshot = await part.save();
    await part.load(undefined);
    await part.load(snapshot);
    const kube = client({ '/apis/cozystack.io/v1alpha1/credentialtemplates': { items: [{ metadata: { namespace: ns } }] }, [`/apis/core.cozystack.io/v1alpha1/namespaces/${ns}/credentials`]: { items: [{ metadata: { namespace: ns, name: 'postgres-orders.web' }, spec: { application: { name: 'orders', kind: 'Postgres' }, user: 'web' }, status: { password: { origin: 'Revoked' } } }] } });
    expect(await credentialFacts(kube)).toEqual([{ ns, app: 'orders', kind: 'Postgres', user: 'web', state: 'Revoked', mints: 12, revokes: 12, connections: [] }]);
  });
});
