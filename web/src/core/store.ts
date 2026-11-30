// Local-first progress store (09 §3, 00 §6.8). The event log in IndexedDB is
// the single source; progress is replayed from it. Every event is written as
// it happens — there is no save button, a closed tab loses nothing.
// Machine snapshots and small per-viewer state go to a key-value store.
// Export/import moves the log between devices without an account; the
// account and sync come later through `setAccount`.

import { openDB, type IDBPDatabase } from 'idb';
import { apply, emptyProgress, replay, reminderDue, type Progress } from './progress';
import type { NewEvent, StoreEvent } from './types';

export interface Backend {
  load(): Promise<StoreEvent[]>;
  append(e: StoreEvent): Promise<void>;
  replace(events: StoreEvent[]): Promise<void>;
  getKV<T>(key: string): Promise<T | undefined>;
  setKV(key: string, value: unknown): Promise<void>;
  clear(): Promise<void>;
}

export class MemoryBackend implements Backend {
  events: StoreEvent[] = [];
  kv = new Map<string, unknown>();
  async load() {
    return [...this.events];
  }
  async append(e: StoreEvent) {
    this.events.push(e);
  }
  async replace(events: StoreEvent[]) {
    this.events = [...events];
  }
  async getKV<T>(key: string) {
    return this.kv.get(key) as T | undefined;
  }
  async setKV(key: string, value: unknown) {
    this.kv.set(key, value);
  }
  async clear() {
    this.events = [];
    this.kv.clear();
  }
}

/** The learner's progress database. Renaming it or changing its stores loses progress: a new version needs an upgrade step that keeps 'events' and 'kv' (tests/storage-compat.test.ts). */
export const DB = 'devops-trainer';
export const DB_VERSION = 1;

export class IdbBackend implements Backend {
  private db: Promise<IDBPDatabase>;
  constructor() {
    this.db = openDB(DB, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('events', { keyPath: 'id' });
        db.createObjectStore('kv');
      },
    });
  }
  async load() {
    const all = (await (await this.db).getAll('events')) as StoreEvent[];
    return all.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : 1));
  }
  async append(e: StoreEvent) {
    await (await this.db).put('events', e);
  }
  async replace(events: StoreEvent[]) {
    const db = await this.db;
    const tx = db.transaction('events', 'readwrite');
    await tx.store.clear();
    for (const e of events) await tx.store.put(e);
    await tx.done;
  }
  async getKV<T>(key: string) {
    return (await (await this.db).get('kv', key)) as T | undefined;
  }
  async setKV(key: string, value: unknown) {
    await (await this.db).put('kv', value, key);
  }
  async clear() {
    const db = await this.db;
    await db.clear('events');
    await db.clear('kv');
  }
}

/** Sign-in arrives in a later phase; until then nobody is signed in. */
export interface AccountProvider {
  signedIn(): boolean;
  /** Called after every local event so a provider can sync the log. */
  push?(e: StoreEvent): void;
}

export const EXPORT_FAMILY = 'devops-trainer/progress@';
export const EXPORT_FORMAT = `${EXPORT_FAMILY}1`;

/** Why a progress file was refused: not JSON, not our file, or a version this build cannot read. */
export class ImportError extends Error {
  constructor(readonly code: 'json' | 'format' | 'version', message: string) {
    super(message);
  }
}

/**
 * The fields progress depends on, for the kinds that also carry others
 * (scores, labels, where a page was opened from). Transfer links carry only
 * these; every other kind travels whole.
 */
const ESSENTIAL: Record<string, (e: Record<string, unknown>) => string[]> = {
  'quiz.answer': (e) => (e.context === 'review' ? ['item', 'correct', 'confidence', 'context', 'concepts'] : ['item', 'correct', 'confidence', 'context']),
  'doc.open': () => ['page', 'anchor'],
  'explainer.predict': () => ['explainer', 'correct'],
};

/** The event's own fields (not kind, id or time) that progress depends on. */
export function essentialFields(e: StoreEvent): [string, unknown][] {
  const r = e as unknown as Record<string, unknown>;
  const keys = ESSENTIAL[e.kind]?.(r) ?? Object.keys(r).filter((k) => k !== 'kind' && k !== 'id' && k !== 't');
  return keys.filter((k) => r[k] !== null && r[k] !== undefined).map((k) => [k, r[k]]);
}

/**
 * What identifies an event regardless of its id: kind, the minute and the
 * essential fields. Transfer links restore events with new ids and times
 * rounded to the minute, and this lets the store recognise them.
 */
export function eventSignature(e: StoreEvent): string {
  const fields = essentialFields(e).sort(([a], [b]) => (a < b ? -1 : 1));
  return `${e.kind}\u0000${e.t.slice(0, 16)}\u0000${JSON.stringify(fields)}`;
}

let seq = 0;
function newId(): string {
  const rnd = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${(seq++).toString(36)}-${rnd}`;
}

export class Store {
  private backend: Backend = new MemoryBackend();
  private events: StoreEvent[] = [];
  private progress: Progress = emptyProgress();
  private listeners = new Set<(p: Progress, e?: StoreEvent) => void>();
  private writes: Promise<unknown> = Promise.resolve();
  private snapTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private account: AccountProvider = { signedIn: () => false };
  persisted: boolean | null = null;
  ready = false;
  /** Set when IndexedDB is not available (private mode in some browsers): progress lives for this tab. */
  volatile = false;

  async init(backend?: Backend): Promise<void> {
    if (backend) this.backend = backend;
    else {
      try {
        if (typeof indexedDB === 'undefined') throw new Error('no IndexedDB');
        this.backend = new IdbBackend();
      } catch {
        this.backend = new MemoryBackend();
        this.volatile = true;
      }
    }
    try {
      this.events = await this.backend.load();
    } catch {
      this.backend = new MemoryBackend();
      this.volatile = true;
      this.events = [];
    }
    this.progress = replay(this.events);
    this.ready = true;
    this.emit();
  }

  get state(): Progress {
    return this.progress;
  }

  get log(): readonly StoreEvent[] {
    return this.events;
  }

  subscribe(fn: (p: Progress, e?: StoreEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(e?: StoreEvent): void {
    for (const fn of this.listeners) fn(this.progress, e);
  }

  /** Record an event: applied at once, written to disk at once (auto-save). */
  record(ev: NewEvent): StoreEvent {
    const full = { ...ev, id: newId(), t: new Date().toISOString() } as StoreEvent;
    this.events.push(full);
    apply(this.progress, full);
    this.writes = this.writes.then(() => this.backend.append(full)).catch(() => {
      this.volatile = true;
    });
    this.account.push?.(full);
    this.emit(full);
    return full;
  }

  /** Resolves when every recorded event has reached the backend. */
  flush(): Promise<unknown> {
    return this.writes;
  }

  // ── snapshots and small values (machine state, drafts) ──
  async getKV<T>(key: string): Promise<T | undefined> {
    try {
      return await this.backend.getKV<T>(key);
    } catch {
      return undefined;
    }
  }

  setKV(key: string, value: unknown): Promise<void> {
    return this.backend.setKV(key, value).catch(() => {});
  }

  /** Save a snapshot shortly after the last change (machines change on every command). */
  saveSnapshot(key: string, value: unknown, delayMs = 300): void {
    clearTimeout(this.snapTimers.get(key));
    this.snapTimers.set(
      key,
      setTimeout(() => {
        this.snapTimers.delete(key);
        void this.setKV(`snap:${key}`, value);
      }, delayMs),
    );
  }

  loadSnapshot<T>(key: string): Promise<T | undefined> {
    return this.getKV<T>(`snap:${key}`);
  }

  // ── export / import ──
  exportJSON(): string {
    this.record({ kind: 'progress.export' });
    return JSON.stringify({ format: EXPORT_FORMAT, exportedAt: new Date().toISOString(), events: this.events }, null, 1);
  }

  /** Merge an exported log into this one (union by event id, sorted by time). */
  async importJSON(text: string): Promise<{ added: number }> {
    let data: { format?: string; events?: StoreEvent[] };
    try {
      data = JSON.parse(text);
    } catch {
      throw new ImportError('json', 'not a JSON file');
    }
    if (typeof data?.format === 'string' && data.format.startsWith(EXPORT_FAMILY) && data.format !== EXPORT_FORMAT) throw new ImportError('version', `unsupported progress file version ${data.format}`);
    if (data?.format !== EXPORT_FORMAT || !Array.isArray(data.events)) throw new ImportError('format', 'not a DevOps Trainer progress file');
    // An event restored from a transfer link has a new id but the same content as its original.
    // Counted, not just collected: two equal answers in one minute are two attempts.
    const known = new Set(this.events.map((e) => e.id));
    const have = new Map<string, number>();
    for (const e of this.events) have.set(eventSignature(e), (have.get(eventSignature(e)) ?? 0) + 1);
    const fresh = data.events.filter((e) => {
      if (!e || typeof e.id !== 'string' || typeof e.t !== 'string' || typeof e.kind !== 'string' || known.has(e.id)) return false;
      known.add(e.id);
      const sig = eventSignature(e);
      const left = have.get(sig) ?? 0;
      if (left > 0) {
        have.set(sig, left - 1);
        return false;
      }
      return true;
    });
    const merged = [...this.events, ...fresh].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : 1));
    this.events = merged;
    await this.backend.replace(merged);
    this.progress = replay(merged);
    this.record({ kind: 'progress.import', added: fresh.length });
    return { added: fresh.length };
  }

  /** Forget all local progress (Settings, after the learner confirms). */
  async reset(): Promise<void> {
    await this.backend.clear();
    this.events = [];
    this.progress = emptyProgress();
    this.emit();
  }

  // ── keeping data alive ──
  /** Ask the browser not to evict our storage (Safari clears sites after 7 days without visits). */
  async requestPersist(): Promise<boolean | null> {
    try {
      if (!navigator.storage?.persist) return (this.persisted = null);
      this.persisted = (await navigator.storage.persisted?.()) || (await navigator.storage.persist());
    } catch {
      this.persisted = null;
    }
    return this.persisted;
  }

  setAccount(p: AccountProvider): void {
    this.account = p;
  }

  signedIn(): boolean {
    return this.account.signedIn();
  }

  /** Whether to show the weekly line "export or sign in". */
  reminderDue(now = new Date()): boolean {
    return reminderDue(this.progress, now, this.signedIn());
  }
}

/** The app-wide store. */
export const store = new Store();
