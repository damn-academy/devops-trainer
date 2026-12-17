// Kube.ensure looks before it creates: a create that ends in 409 still
// charges the namespace's ResourceQuota (tests/cozystack-quota-e2e.test.ts).
import { describe, expect, it } from 'vitest';
import { Kube } from '../src/engine/cozystack-kw/client';

describe('Kube.ensure', () => {
  it('sends no create for an object that exists, and creates a missing one', async () => {
    const calls: string[] = [];
    const existing = new Set(['/api/v1/namespaces/ns/persistentvolumeclaims/data-a']);
    const kube = new Kube(async (path, init) => {
      calls.push(`${init?.method ?? 'GET'} ${path}`);
      if ((init?.method ?? 'GET') === 'GET') return existing.has(path) ? new Response('{"metadata":{"name":"data-a"}}', { status: 200 }) : new Response('{}', { status: 404 });
      return new Response('{"metadata":{"name":"data-b"}}', { status: 201 });
    });
    expect(await kube.ensure('/api/v1/namespaces/ns/persistentvolumeclaims', { metadata: { name: 'data-a' } })).toBeUndefined();
    expect(calls).toEqual(['GET /api/v1/namespaces/ns/persistentvolumeclaims/data-a']);
    expect(await kube.ensure('/api/v1/namespaces/ns/persistentvolumeclaims', { metadata: { name: 'data-b' } })).toEqual({ metadata: { name: 'data-b' } });
    expect(calls.at(-1)).toBe('POST /api/v1/namespaces/ns/persistentvolumeclaims');
    // generateName objects have no name to look up.
    await kube.ensure('/api/v1/namespaces/ns/pods', { metadata: { generateName: 'x-' } });
    expect(calls.at(-1)).toBe('POST /api/v1/namespaces/ns/pods');
  });
});
