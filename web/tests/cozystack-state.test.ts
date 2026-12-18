import { describe, expect, it } from 'vitest';
import { checkpoints, checkpointKey, readCheckpoint, type Checkpoint, type CheckpointStore } from '../src/engine/cozystack-kw/state/checkpoint';
import { registerState, restoreStateParts } from '../src/engine/cozystack-kw/ext';
import { withStateMutation } from '../src/engine/cozystack-kw/state/barrier';

function memoryStore() {
  let value: Checkpoint | undefined;
  return {
    read: async () => value,
    write: async (v: Checkpoint) => { value = structuredClone(v); },
    clear: async () => { value = undefined; },
  } satisfies CheckpointStore;
}
const kube = { saveState: async () => ({ pki: { 'ca.crt': new Uint8Array([1, 2]) }, etcd: new Uint8Array([3, 4]) }) };

describe('Cozystack checkpoints', () => {
  it('hashes all bundle contents and the platform version', async () => {
    expect(await checkpointKey('v1.8', 'a')).toBe(await checkpointKey('v1.8', 'a'));
    expect(await checkpointKey('v1.8', 'a')).not.toBe(await checkpointKey('v1.8', 'b'));
    expect(await checkpointKey('v1.8', 'a')).not.toBe(await checkpointKey('v1.9', 'a'));
  });
  it('round trips native store bytes and extension data without recreating objects', async () => {
    let records = new Map([['tenant/pg', { rows: [1, 2], failovers: 3 }]]);
    registerState('test-checkpoint', {
      save: async () => [...records],
      load: async (data) => { records = new Map(data as typeof records extends Map<infer K, infer V> ? [K, V][] : never); },
    });
    const store = memoryStore();
    await checkpoints({ kube } as never, 'v1', store).save();
    records.clear();
    const saved = await readCheckpoint(store, 'v1', () => { throw new Error('unexpected discard'); });
    expect(saved!.kube.etcd).toEqual(new Uint8Array([3, 4]));
    await restoreStateParts(saved!.parts);
    expect(records.get('tenant/pg')).toEqual({ rows: [1, 2], failovers: 3 });
  });
  it('discards a version mismatch with one notice', async () => {
    const store = memoryStore();
    await checkpoints({ kube } as never, 'old', store).save();
    let notices = 0;
    expect(await readCheckpoint(store, 'new', () => notices++)).toBeUndefined();
    expect(notices).toBe(1);
    expect(await store.read()).toBeUndefined();
  });
  it('reset wins against pending saves and prevents pagehide from saving again', async () => {
    const store = memoryStore();
    const saver = checkpoints({ kube } as never, 'v1', store);
    const saving = saver.save();
    await saver.reset();
    await saving;
    await saver.save();
    expect(await store.read()).toBeUndefined();
  });

  it('discards a damaged envelope before attempting to start WASM', async () => {
    const store = memoryStore();
    await store.write({ schema: 1, key: 'v1', kube: {}, parts: null } as unknown as Checkpoint);
    const reasons: string[] = [];
    expect(await readCheckpoint(store, 'v1', (reason) => reasons.push(reason))).toBeUndefined();
    expect(reasons).toEqual(['invalid']);
    expect(await store.read()).toBeUndefined();
  });
  it('keeps the last committed snapshot if a write fails and can retry', async () => {
    const store = memoryStore();
    const saver = checkpoints({ kube } as never, 'v1', store);
    await saver.save();
    const previous = await store.read();
    const write = store.write;
    store.write = async () => { throw new Error('QuotaExceededError'); };
    await expect(saver.save()).rejects.toThrow('QuotaExceededError');
    expect(await store.read()).toEqual(previous);
    store.write = write;
    await saver.save();
    expect((await store.read())!.key).toBe('v1');
  });

  it('waits for an archive transaction before capturing metadata and native storage', async () => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => { release = resolve; });
    const events: string[] = [];
    const writing = withStateMutation(async () => {
      events.push('payload');
      await wait;
      events.push('completed');
    });
    const store = memoryStore();
    const native = { saveState: async () => { events.push('snapshot'); return kube.saveState(); } };
    const saving = checkpoints({ kube: native } as never, 'v1', store).save();
    await Promise.resolve();
    expect(events).toEqual(['payload']);
    release();
    await Promise.all([writing, saving]);
    expect(events).toEqual(['payload', 'completed', 'snapshot']);
  });
});
