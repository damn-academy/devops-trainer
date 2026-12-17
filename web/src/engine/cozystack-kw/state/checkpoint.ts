// Browser checkpoints contain the actual memetcd snapshot, never an API export:
// tools/kube-wasm/src/state.go and memetcd/store.go preserve UIDs and revisions.
import type { ClusterState } from '../../kube-wasm/loader';
import type { CozystackTab } from '../platform';
import { saveStateParts } from '../ext';
import { withStateSnapshot } from './barrier';

export interface Checkpoint {
  schema: 1;
  key: string;
  savedAt: number;
  kube: ClusterState;
  parts: Record<string, unknown>;
}
export interface CheckpointStore {
  read(): Promise<Checkpoint | undefined>;
  write(value: Checkpoint): Promise<void>;
  clear(): Promise<void>;
}

/** Bundle bytes are hashed, including rendered charts and CRDs, not just version. */
export async function checkpointKey(version: string, bundle: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bundle));
  return `cozystack:1:${version}:${Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Where a lab's platform lives: the course's shared platform ('course'), a
 * platform of the lab's own (`lab:<id>`, CozyLab.platform 'own'), or, for an
 * exam, a fresh platform that is never restored or saved (null).
 */
export type PlatformScope = string | null;
export function platformScope(lab: { id: string; platform?: 'course' | 'own' }, exam: boolean): PlatformScope {
  if (exam) return null;
  return lab.platform === 'own' ? `lab:${lab.id}` : 'course';
}

/** One checkpoint per scope: a lab with a platform of its own keeps the course's checkpoint intact. */
export function indexedDBStore(scope = 'course'): CheckpointStore {
  let opening: Promise<IDBDatabase> | undefined;
  const open = () => opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('damn-academy-cozystack', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('checkpoints');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Checkpoint database upgrade is blocked'));
  });
  async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('checkpoints', mode);
      const request = action(tx.objectStore('checkpoints'));
      // Resolve on commit, not request success: quota errors can abort afterwards.
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error ?? request.error ?? new Error('Checkpoint transaction failed'));
    });
  }
  return {
    async read() { return (await transaction('readonly', (s) => s.get(scope))) as Checkpoint | undefined; },
    async write(value) {
      await transaction('readwrite', (s) => {
        // Checkpoints of the single-slot layout were keyed by their version key (cozystack:1:…).
        const keys = s.getAllKeys();
        keys.onsuccess = () => { for (const k of keys.result) if (typeof k === 'string' && k.startsWith('cozystack:')) s.delete(k); };
        return s.put(value, scope);
      });
    },
    async clear() { await transaction('readwrite', (s) => s.delete(scope)); },
  };
}

export async function readCheckpoint(store: CheckpointStore, key: string, discarded: (reason: 'version' | 'invalid') => void): Promise<Checkpoint | undefined> {
  const value = await store.read();
  if (value && (value.schema !== 1 || value.key !== key)) {
    await store.clear();
    discarded('version');
    return undefined;
  }
  if (value && (!(value.kube?.etcd instanceof Uint8Array) || !value.kube.pki || !value.parts || typeof value.parts !== 'object')) {
    await store.clear();
    discarded('invalid');
    return undefined;
  }
  return value;
}

/** Serialize writes; reset also waits for an in-flight save before deleting it. */
export function checkpoints(tab: Pick<CozystackTab, 'kube'>, key: string, store: CheckpointStore) {
  let pending: Promise<void> = Promise.resolve();
  let resetting = false;
  return {
    save(): Promise<void> {
      if (resetting) return pending;
      pending = pending.catch(() => {}).then(async () => {
        if (resetting) return;
        const value = await withStateSnapshot(async () => {
          const parts = await saveStateParts();
          const kube = await tab.kube.saveState();
          return { schema: 1 as const, key, savedAt: Date.now(), kube, parts };
        });
        await store.write(value);
      });
      return pending;
    },
    async reset(): Promise<void> {
      resetting = true;
      await pending.catch(() => {});
      try { await store.clear(); }
      catch (e) { resetting = false; throw e; }
    },
  };
}
