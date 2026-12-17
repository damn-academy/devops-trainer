// The platform scopes of the Cozystack labs (state/checkpoint.ts): the course
// labs share one saved platform, a lab with `platform: 'own'` (the C1
// capstone) keeps its checkpoint apart from the course's, and an exam runs on
// a fresh platform that is neither restored nor saved.

import { afterEach, describe, expect, it } from 'vitest';
import { indexedDBStore, platformScope, type Checkpoint } from '../src/engine/cozystack-kw/state/checkpoint';

/** The few IndexedDB calls checkpoint.ts makes, over a Map, committing on the next tick. */
function fakeIndexedDB() {
  const data = new Map<IDBValidKey, unknown>();
  const request = <T>(fn: () => T) => {
    const r = { result: undefined as T | undefined, onsuccess: null as null | (() => void), error: null };
    queueMicrotask(() => { r.result = fn(); r.onsuccess?.(); });
    return r;
  };
  const store = {
    get: (k: IDBValidKey) => request(() => data.get(k)),
    put: (v: unknown, k: IDBValidKey) => request(() => { data.set(k, v); return k; }),
    delete: (k: IDBValidKey) => request(() => { data.delete(k); }),
    getAllKeys: () => request(() => [...data.keys()]),
  };
  const db = {
    transaction: () => {
      const tx = { objectStore: () => store, oncomplete: null as null | (() => void), onabort: null, onerror: null, error: null };
      setTimeout(() => tx.oncomplete?.(), 0);
      return tx;
    },
  };
  return {
    data,
    open: () => {
      const r = { result: db, onsuccess: null as null | (() => void), onupgradeneeded: null, onerror: null, onblocked: null };
      queueMicrotask(() => r.onsuccess?.());
      return r;
    },
  };
}

const checkpoint = (key: string) => ({ schema: 1, key, savedAt: 1, kube: { pki: {}, etcd: new Uint8Array([1]) }, parts: {} }) as unknown as Checkpoint;

describe('platform scopes', () => {
  const saved = (globalThis as { indexedDB?: unknown }).indexedDB;
  afterEach(() => { (globalThis as { indexedDB?: unknown }).indexedDB = saved; });

  it('maps a lab to the course platform, its own platform or a fresh exam platform', () => {
    expect(platformScope({ id: 'c1.redis-cache' }, false)).toBe('course');
    expect(platformScope({ id: 'c1.capstone', platform: 'own' }, false)).toBe('lab:c1.capstone');
    expect(platformScope({ id: 'c1.exam' }, true)).toBeNull();
    expect(platformScope({ id: 'c1.capstone', platform: 'own' }, true)).toBeNull();
  });

  it('keeps the checkpoint of the course when a lab of its own saves and clears its platform', async () => {
    const idb = fakeIndexedDB();
    (globalThis as { indexedDB?: unknown }).indexedDB = idb;
    // A checkpoint of the single-slot layout, keyed by its version key.
    idb.data.set('cozystack:1:v1.8.0:old', checkpoint('cozystack:1:v1.8.0:old'));
    const course = indexedDBStore('course');
    const own = indexedDBStore('lab:c1.capstone');
    await course.write(checkpoint('k-course'));
    expect(idb.data.has('cozystack:1:v1.8.0:old')).toBe(false);
    await own.write(checkpoint('k-own'));
    expect((await course.read())?.key).toBe('k-course');
    expect((await own.read())?.key).toBe('k-own');
    await own.clear();
    expect(await own.read()).toBeUndefined();
    expect((await course.read())?.key).toBe('k-course');
  });
});
