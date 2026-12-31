// Every ModelDef of the course, found by file: blocks/origami/models/<category>/<slug>.ts
// exports one constant (the camelCase slug) whose `id` starts with 'origami.'.
// The catalogue and the fold test load them through here; `use()` resolves
// against the same registry (seq.ts registerModels).

import { registerModels } from './seq';
import type { ModelDef } from './types';

const loaders = import.meta.glob<Record<string, unknown>>('../../blocks/origami/models/**/*.ts');

const isModel = (x: unknown): x is ModelDef =>
  !!x && typeof x === 'object' && typeof (x as ModelDef).id === 'string' && (x as ModelDef).id.startsWith('origami.') && Array.isArray((x as ModelDef).steps);

let all: Promise<ModelDef[]> | null = null;

/** Loads every model file once, registers the models for use(), and returns them with the file each came from. */
export function loadAllModels(): Promise<ModelDef[]> {
  if (!all)
    all = Promise.all(
      Object.entries(loaders).map(async ([path, load]) => {
        const mod = await load();
        return Object.values(mod)
          .filter(isModel)
          .map((m) => Object.assign(m, { file: path.replace('../../blocks/origami/', '') }));
      }),
    ).then((lists) => {
      const out = lists.flat().sort((a, b) => a.id.localeCompare(b.id));
      registerModels(out);
      return out;
    });
  return all;
}

/** The model file of a slug: models/<category>/<slug>.ts. */
export const slugOf = (m: ModelDef): string => m.id.split('.').pop() ?? m.id;
