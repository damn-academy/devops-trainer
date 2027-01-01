// `arch.circuit/v1` as JSON: export, import with validation, and a thin
// IndexedDB store (`dt-logic`) that keeps the learner's circuit per course
// and lesson. Outside a browser the store keeps circuits in memory.

import type { Bi } from '../../core/i18n';
import { PRIMS } from './primitives';
import { CIRCUIT_SCHEMA, type ChipDef, type CircuitFile } from './types';

export function exportCircuit(file: CircuitFile): string {
  return JSON.stringify(file, null, 2);
}

export type ImportResult = { ok: true; file: CircuitFile } | { ok: false; errors: Bi[] };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const okWidth = (w: unknown) => w === undefined || (Number.isInteger(w) && (w as number) >= 1 && (w as number) <= 32);

/** Parses and validates a circuit file; the errors name what is wrong. */
export function importCircuit(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: [{ ru: 'Файл не похож на JSON: его нельзя прочитать как схему.', en: 'The file is not JSON, so it cannot be read as a circuit.' }] };
  }
  const errors: Bi[] = [];
  if (!isObj(data) || data.schema !== CIRCUIT_SCHEMA) {
    return { ok: false, errors: [{ ru: `Это не файл схемы: в нём нет отметки ${CIRCUIT_SCHEMA}.`, en: `This is not a circuit file: it lacks the ${CIRCUIT_SCHEMA} mark.` }] };
  }
  if (!Array.isArray(data.chips)) errors.push({ ru: 'В файле нет списка микросхем.', en: 'The file has no list of chips.' });
  const chips = (Array.isArray(data.chips) ? data.chips : []) as unknown[];
  const ids = new Set<string>();
  chips.forEach((c, i) => {
    if (!isObj(c) || typeof c.id !== 'string') { errors.push({ ru: `Микросхема номер ${i + 1} без имени.`, en: `Chip number ${i + 1} has no id.` }); return; }
    ids.add(c.id);
    for (const key of ['inputs', 'outputs', 'parts', 'wires'] as const) {
      if (!Array.isArray(c[key])) errors.push({ ru: `У микросхемы ${c.id} нет поля ${key}.`, en: `Chip ${c.id} lacks the ${key} field.` });
    }
    const ports = [...((c.inputs as unknown[]) ?? []), ...((c.outputs as unknown[]) ?? [])];
    for (const p of ports) {
      if (!isObj(p) || typeof p.name !== 'string' || !okWidth(p.width)) errors.push({ ru: `У микросхемы ${c.id} неверно описан порт.`, en: `Chip ${c.id} has a malformed port.` });
    }
    for (const p of (c.parts as unknown[]) ?? []) {
      if (!isObj(p) || typeof p.id !== 'string' || typeof p.type !== 'string' || !okWidth(p.width)) {
        errors.push({ ru: `У микросхемы ${c.id} неверно описан элемент.`, en: `Chip ${c.id} has a malformed part.` });
      } else if (!p.type.startsWith('chip:') && !PRIMS[p.type]) {
        errors.push({ ru: `Элемент ${p.id} в микросхеме ${c.id} имеет неизвестный тип ${p.type}.`, en: `Part ${p.id} in chip ${c.id} has an unknown type ${p.type}.` });
      }
    }
    for (const w of (c.wires as unknown[]) ?? []) {
      if (!Array.isArray(w) || w.length !== 2 || typeof w[0] !== 'string' || typeof w[1] !== 'string') errors.push({ ru: `У микросхемы ${c.id} неверно описан провод.`, en: `Chip ${c.id} has a malformed wire.` });
    }
  });
  if (typeof data.main !== 'string' || !ids.has(data.main)) errors.push({ ru: 'В файле не указана основная микросхема.', en: 'The file does not name its main chip.' });
  if (errors.length) return { ok: false, errors };
  const verified = isObj(data.verified) ? Object.fromEntries(Object.entries(data.verified).filter(([, v]) => typeof v === 'string')) as Record<string, string> : undefined;
  return { ok: true, file: { schema: CIRCUIT_SCHEMA, main: data.main as string, chips: chips as ChipDef[], ...(verified ? { verified } : {}) } };
}

/** A file with one empty chip. */
export function emptyCircuit(id = 'main'): CircuitFile {
  return { schema: CIRCUIT_SCHEMA, main: id, chips: [{ id, inputs: [], outputs: [], parts: [], wires: [] }] };
}

// ── IndexedDB ────────────────────────────────────────────────────────────

const DB = 'dt-logic';
const memory = new Map<string, string>();
const hasIdb = () => typeof indexedDB !== 'undefined';
let db: Promise<import('idb').IDBPDatabase> | null = null;

async function open() {
  const { openDB } = await import('idb');
  db ??= openDB(DB, 1, { upgrade(d) { d.createObjectStore('circuits'); } });
  return db;
}

export const circuitKey = (course: string, lesson: string, slot = 'main') => `${course}/${lesson}/${slot}`;

export async function saveCircuit(key: string, file: CircuitFile): Promise<void> {
  const text = exportCircuit(file);
  memory.set(key, text);
  if (!hasIdb()) return;
  try { await (await open()).put('circuits', text, key); } catch { /* no IndexedDB (private mode): the circuit lives for this tab */ }
}

export async function loadCircuit(key: string): Promise<CircuitFile | undefined> {
  let text = memory.get(key);
  if (hasIdb()) {
    try { text = ((await (await open()).get('circuits', key)) as string | undefined) ?? text; } catch { /* fall back to memory */ }
  }
  if (!text) return undefined;
  const r = importCircuit(text);
  return r.ok ? r.file : undefined;
}

// ── the learner's chip library ──
// Each chip of the library is a circuit file of its own under
// `<course>/library/<chip>`, and `<course>/library` keeps the list of names.

const libIndex = (course: string) => `${course}/library`;

async function getText(key: string): Promise<string | undefined> {
  let text = memory.get(key);
  if (hasIdb()) {
    try { text = ((await (await open()).get('circuits', key)) as string | undefined) ?? text; } catch { /* fall back to memory */ }
  }
  return text;
}

async function putText(key: string, text: string): Promise<void> {
  memory.set(key, text);
  if (!hasIdb()) return;
  try { await (await open()).put('circuits', text, key); } catch { /* no IndexedDB: this tab only */ }
}

/** The names of the chips in the learner's library of a course. */
export async function libraryNames(course: string): Promise<string[]> {
  try {
    const list = JSON.parse((await getText(libIndex(course))) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Saves a library file (libraryFile in library.ts) under its main chip's name. */
export async function saveLibraryChip(course: string, file: CircuitFile): Promise<void> {
  await saveCircuit(`${libIndex(course)}/${file.main}`, file);
  const names = await libraryNames(course);
  if (!names.includes(file.main)) await putText(libIndex(course), JSON.stringify([...names, file.main]));
}

/** Every library file of a course. */
export async function loadLibrary(course: string): Promise<CircuitFile[]> {
  const out: CircuitFile[] = [];
  for (const n of await libraryNames(course)) {
    const f = await loadCircuit(`${libIndex(course)}/${n}`);
    if (f) out.push(f);
  }
  return out;
}
