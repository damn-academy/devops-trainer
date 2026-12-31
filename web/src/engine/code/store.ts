// Projects of the runner in IndexedDB (`dt-code`): the learner's files per
// editor, kept between visits, with named snapshots (complab saves one per
// passed step) and export to a JSON archive and back. Outside a browser
// (tests, the Node twin) the store keeps projects in memory.

import { openDB, type IDBPDatabase } from 'idb';
import type { LangId } from './types';

export interface Snapshot {
  at: string;
  label: string;
  files: Record<string, string>;
}

export interface Project {
  /** `<lesson id>/<editor id>` or any key a layer chooses. */
  key: string;
  lang: LangId;
  files: Record<string, string>;
  /** The file open in the editor. */
  active: string;
  updatedAt: string;
  snapshots: Snapshot[];
}

const DB = 'dt-code';
let db: Promise<IDBPDatabase> | null = null;
const memory = new Map<string, Project>();
const hasIdb = () => typeof indexedDB !== 'undefined';

function open(): Promise<IDBPDatabase> {
  db ??= openDB(DB, 1, {
    upgrade(d) {
      d.createObjectStore('projects', { keyPath: 'key' });
    },
  });
  return db;
}

export async function loadProject(key: string): Promise<Project | undefined> {
  if (!hasIdb()) return memory.get(key);
  try {
    return (await (await open()).get('projects', key)) as Project | undefined;
  } catch {
    return memory.get(key);
  }
}

export async function saveProject(p: Omit<Project, 'updatedAt' | 'snapshots'> & { snapshots?: Snapshot[] }): Promise<Project> {
  const prev = await loadProject(p.key);
  const next: Project = { ...p, snapshots: p.snapshots ?? prev?.snapshots ?? [], updatedAt: new Date().toISOString() };
  memory.set(p.key, next);
  if (hasIdb()) {
    try {
      await (await open()).put('projects', next);
    } catch {
      /* private mode without IndexedDB: the project lives for this tab */
    }
  }
  return next;
}

/** Keeps the current files under a label; at most 50 snapshots, the oldest dropped. */
export async function snapshotProject(key: string, label: string): Promise<void> {
  const p = await loadProject(key);
  if (!p) return;
  const snapshots = [...p.snapshots, { at: new Date().toISOString(), label, files: { ...p.files } }].slice(-50);
  await saveProject({ ...p, snapshots });
}

export async function deleteProject(key: string): Promise<void> {
  memory.delete(key);
  if (hasIdb()) await (await open()).delete('projects', key).catch(() => undefined);
}

const ARCHIVE = 'dt.code-project/v1';

export function exportProject(p: Project): string {
  return JSON.stringify({ schema: ARCHIVE, ...p }, null, 2);
}

/** Reads an archive made by exportProject; throws on anything else. */
export function parseProjectArchive(text: string): Project {
  const o = JSON.parse(text) as Partial<Project> & { schema?: string };
  if (o.schema !== ARCHIVE || typeof o.key !== 'string' || !o.files || typeof o.files !== 'object') throw new Error('not a project archive');
  for (const v of Object.values(o.files)) if (typeof v !== 'string') throw new Error('not a project archive');
  return { key: o.key, lang: o.lang ?? 'python', files: o.files, active: o.active ?? Object.keys(o.files)[0], updatedAt: o.updatedAt ?? new Date().toISOString(), snapshots: o.snapshots ?? [] };
}
