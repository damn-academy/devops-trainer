// An operator's data pod refused by the tenant quota leaves the Warning event
// a StatefulSet controller records (stateful_pod_control.go), so a tenant
// that cannot read the StatefulSet still finds the cause among its events.

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { ensureObjects, pod } from '../src/engine/cozystack-kw/apps/operator';

describe('FailedCreate events for refused operator pods', () => {
  it('records the admission message on the StatefulSet and counts repeats', async () => {
    const events = new Map<string, Obj>();
    const refusal = 'pods "rfr-redis-sessions-0" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4, used: limits.cpu=30, limited: limits.cpu=32';
    const kube = new Kube(async (path, init) => {
      const method = init?.method ?? 'GET';
      if (path.includes('/events')) {
        const name = path.split('/events')[1]?.replace(/^\//, '');
        if (method === 'GET') return events.has(name) ? Response.json(events.get(name)) : new Response('{}', { status: 404 });
        const body = JSON.parse(String(init!.body));
        if (method === 'POST') { events.set(body.metadata.name, body); return Response.json(body); }
        events.set(name, { ...events.get(name), ...body }); return Response.json(events.get(name));
      }
      if (method === 'GET' && path.endsWith('/pods')) return Response.json({ items: [] });
      if (method === 'GET') return new Response('{}', { status: 404 });
      if (method === 'POST' && path.endsWith('/pods')) return new Response(JSON.stringify({ kind: 'Status', message: refusal }), { status: 403 });
      return Response.json({});
    });
    const owner = { apiVersion: 'databases.spotahome.com/v1', kind: 'RedisFailover', metadata: { name: 'redis-sessions', namespace: 'tenant-academy', uid: 'u1' } };
    const env = { client: kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {} };
    const objects = [pod(owner, 'rfr-redis-sessions-0', {}, [{ name: 'redis', image: 'redis' }]), pod(owner, 'rfr-redis-sessions-1', {}, [{ name: 'redis', image: 'redis' }])];
    await ensureObjects(env, objects);
    await ensureObjects(env, objects);
    const e = events.get('rfr-redis-sessions.failedcreate.rfr-redis-sessions-0')!;
    expect(e).toMatchObject({ type: 'Warning', reason: 'FailedCreate', involvedObject: { kind: 'StatefulSet', name: 'rfr-redis-sessions' }, count: 2 });
    expect(e.message).toBe(`create Pod rfr-redis-sessions-0 in StatefulSet rfr-redis-sessions failed error: ${refusal}`);
    // The set waits for its first pod: the next ordinal is not tried.
    expect(events.has('rfr-redis-sessions.failedcreate.rfr-redis-sessions-1')).toBe(false);
  });
});
