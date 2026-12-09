// Recordings on the learner's device: a separate IndexedDB database, so the
// progress log stays small and a progress export never carries audio. Only
// the last few takes of each item are kept. Without IndexedDB (private mode
// in some browsers) the takes live in memory for the tab.

import { openDB, type IDBPDatabase } from 'idb';
import type { Recording } from './recorder';

export const RECORDINGS_DB = 'dt-recordings';
/** Takes kept per item; older ones are deleted when a new one is saved. */
export const TAKES_PER_KEY = 3;

let db: Promise<IDBPDatabase> | null = null;
const memory = new Map<string, Recording[]>();

function open(): Promise<IDBPDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  db ??= openDB(RECORDINGS_DB, 1, {
    upgrade(d) {
      const s = d.createObjectStore('takes', { keyPath: 'id' });
      s.createIndex('key', 'key');
    },
  });
  return db;
}

export async function saveTake(r: Recording): Promise<void> {
  const d = open();
  if (!d) {
    memory.set(r.key, [...(memory.get(r.key) ?? []), r].slice(-TAKES_PER_KEY));
    return;
  }
  try {
    const conn = await d;
    await conn.put('takes', { ...r, samples: r.samples.buffer.slice(0) });
    const old = (await conn.getAllFromIndex('takes', 'key', r.key)).sort((a, b) => (a.at < b.at ? -1 : 1));
    for (const x of old.slice(0, Math.max(0, old.length - TAKES_PER_KEY))) await conn.delete('takes', x.id);
  } catch {
    memory.set(r.key, [...(memory.get(r.key) ?? []), r].slice(-TAKES_PER_KEY));
  }
}

export async function takes(key: string): Promise<Recording[]> {
  const d = open();
  if (!d) return memory.get(key) ?? [];
  try {
    const rows = await (await d).getAllFromIndex('takes', 'key', key);
    return rows.sort((a, b) => (a.at < b.at ? -1 : 1)).map((x) => ({ ...x, samples: new Float32Array(x.samples as ArrayBuffer) }));
  } catch {
    return memory.get(key) ?? [];
  }
}

/** Delete every take of the learner (Settings, or the "delete my recordings" button). */
export async function deleteAllTakes(): Promise<void> {
  memory.clear();
  const d = open();
  if (d) await (await d).clear('takes').catch(() => {});
}
