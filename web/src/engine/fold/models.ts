// Every ModelDef of the course, found by file: blocks/origami/models/<category>/<slug>.ts
// exports constants whose `id` starts with 'origami.' and that have `steps`.
// Each model file is its own chunk. A page loads only the files of the models
// it shows: model-index.gen.ts says which file holds a model and which other
// models it needs (the bases its `use()` steps name, the unit of a modular
// model), and loadModels() fetches that closure and registers it for use()
// (seq.ts registerModels). loadAllModels() fetches every file; the tests and
// the fallback for a model missing from the index use it.

import { MODEL_DEPS, MODEL_FILES } from './model-index.gen';
import { getModel, registerModels } from './seq';
import type { ModelDef } from './types';

const PREFIX = '../../blocks/origami/models/';
const loaders = import.meta.glob<Record<string, unknown>>('../../blocks/origami/models/**/*.ts');

export const isModel = (x: unknown): x is ModelDef =>
  !!x && typeof x === 'object' && typeof (x as ModelDef).id === 'string' && (x as ModelDef).id.startsWith('origami.') && Array.isArray((x as ModelDef).steps);

const files = new Map<string, Promise<ModelDef[]>>();
let fullLoads = 0;

/** Loads one model file (a path under blocks/origami/models/) once and registers its models. */
function loadFile(file: string): Promise<ModelDef[]> {
  let p = files.get(file);
  if (!p) {
    const load = loaders[PREFIX + file];
    p = (load ? load() : Promise.reject(new Error(`fold: no model file '${file}'`))).then((mod) => {
      const list = Object.values(mod)
        .filter(isModel)
        .map((m) => Object.assign(m, { file: `models/${file}` }));
      registerModels(list);
      return list;
    });
    files.set(file, p);
  }
  return p;
}

let all: Promise<ModelDef[]> | null = null;

/** Loads every model file once, registers the models for use(), and returns them with the file each came from. */
export function loadAllModels(): Promise<ModelDef[]> {
  if (!all) {
    fullLoads++;
    all = Promise.all(Object.keys(loaders).map((path) => loadFile(path.slice(PREFIX.length)))).then((lists) => {
      const out = [...new Map(lists.flat().map((m) => [m.id, m] as const)).values()].sort((a, b) => a.id.localeCompare(b.id));
      registerModels(out);
      return out;
    });
  }
  return all;
}

/** The ids a model needs besides itself, with theirs, as the index lists them. */
export function modelClosure(ids: Iterable<string>): Set<string> {
  const out = new Set<string>();
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    stack.push(...(MODEL_DEPS[id] ?? []));
  }
  return out;
}

/**
 * Loads the files of these models and of every model they need, and registers
 * them. A model the index does not know (a file added without regenerating the
 * index) makes it load every file, so the page still works.
 */
export async function loadModels(ids: Iterable<string>): Promise<void> {
  const need = new Set<string>();
  for (const id of modelClosure(ids)) {
    if (getModel(id)) continue;
    const file = MODEL_FILES[id];
    if (!file || !loaders[PREFIX + file]) {
      await loadAllModels();
      return;
    }
    need.add(file);
  }
  await Promise.all([...need].map(loadFile));
}

/** A model by id with everything it needs registered, or undefined. */
export async function loadModel(id: string): Promise<ModelDef | undefined> {
  await loadModels([id]);
  return getModel(id);
}

/**
 * The other models a definition refers to: every string in it, outside its
 * catalogue card and origin, that names a model of the index. This catches the
 * `use()` steps of the model and of its alternatives and the unit of a modular
 * model; model-index.gen.ts is built with it, and inline definitions in lessons
 * are resolved with it.
 */
export function modelRefs(def: unknown, isId: (s: string) => boolean = (s) => s in MODEL_FILES): string[] {
  const out = new Set<string>();
  const seen = new Set<unknown>();
  const own = (def as { id?: unknown } | null)?.id;
  const walk = (x: unknown, key: string, depth: number) => {
    if (typeof x === 'string') {
      if (x !== own && x.startsWith('origami.') && isId(x)) out.add(x);
      return;
    }
    if (!x || typeof x !== 'object' || seen.has(x) || depth > 40) return;
    if (depth === 1 && (key === 'catalog' || key === 'origin')) return;
    seen.add(x);
    for (const [k, v] of Object.entries(x)) walk(v, k, depth + 1);
  };
  walk(def, '', 0);
  return [...out].sort();
}

/** How many model files were fetched and how many times every file was requested; the tests read it. */
export function modelLoadStats(): { files: number; fullLoads: number } {
  return { files: files.size, fullLoads };
}

/** The model file of a slug: models/<category>/<slug>.ts. */
export const slugOf = (m: ModelDef): string => m.id.split('.').pop() ?? m.id;
