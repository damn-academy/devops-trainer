// Which block modules a page needs, computed at build time from the full
// registry and shipped in the manifest (manifest-build.ts). A lesson, course
// or exam page then downloads the chunk of its own block and of the few
// blocks whose concepts, quiz items, explainers, widgets, exams or
// documentation pages it refers to, instead of every block of the course.
// Engine modules are not listed: every content page loads all of them.

import type { Registry } from './registry';

export interface LoadPlan {
  /** Per block id: the folders under src/blocks whose modules its pages need, its own first. */
  blocks: Record<string, string[]>;
  /** Per explainer id, exam id and lab widget id (`lab:<id>`): the folders its page needs. */
  items: Record<string, string[]>;
  /** Folders that add terminal commands, facts or setup hooks; a simulated machine starts only after them. */
  terminal: string[];
}

/** `../blocks/linux/index.ts` → `linux`; engine files and unknown paths give undefined. */
export function blockFolder(file: string | undefined): string | undefined {
  return file?.match(/\/blocks\/([^/]+)\/index\.ts$/)?.[1];
}

const LINK = /\[\[([a-z0-9][\w.-]*)/g;

export function loadPlan(r: Registry): LoadPlan {
  const everything = [...new Set([...r.origin.values()].map(blockFolder).filter((f): f is string => !!f))].sort();
  // Things a page can refer to by id, with the origin kind buildRegistry records them under.
  const maps: [string, Map<string, object>][] = [
    ['concept', r.concepts],
    ['explainer', r.explainers],
    ['quiz item', r.quiz],
    ['widget', r.widgets],
    ['exam', r.exams],
  ];

  /** The folders whose modules define everything reachable from `roots` by id. */
  const closure = (first: string | undefined, roots: unknown[]): string[] => {
    const folders = new Set<string>(first ? [first] : []);
    const seenObjects = new WeakSet<object>();
    const seenIds = new Set<string>();
    const stack: unknown[] = [...roots];
    let whole = false;
    const visitId = (id: string) => {
      if (seenIds.has(id)) return;
      seenIds.add(id);
      for (const [kind, map] of maps) {
        const item = map.get(id);
        if (!item) continue;
        const f = blockFolder(r.origin.get(`${kind}:${id}`));
        if (f) folders.add(f);
        if (kind === 'widget' && (item as { wholeCourse?: boolean }).wholeCourse) whole = true;
        stack.push(item);
      }
      const page = r.corpus.get(id);
      if (page) {
        const f = blockFolder(r.origin.get(`doc:${id}`));
        if (f) folders.add(f);
        stack.push(page);
      }
    };
    while (stack.length && !whole) {
      const v = stack.pop();
      if (typeof v === 'string') {
        visitId(v);
        for (const m of v.matchAll(LINK)) visitId(m[1]);
      } else if (v && typeof v === 'object' && !seenObjects.has(v)) {
        seenObjects.add(v);
        if (v instanceof Map || v instanceof Set) stack.push(...v.values());
        else stack.push(...Object.values(v));
      }
    }
    if (whole) return [...(first ? [first] : []), ...everything.filter((f) => f !== first)];
    return [...folders];
  };

  const blocks: LoadPlan['blocks'] = {};
  for (const b of r.orderedBlocks(true)) {
    const own = blockFolder(r.origin.get(`block:${b.id}`));
    const roots: unknown[] = [b, ...b.lessons.map((id) => r.lessons.get(id))];
    for (const map of [r.explainers, r.exams, r.quiz]) for (const x of map.values()) if ((x as { block?: string }).block === b.id) roots.push(x);
    if (b.exam) roots.push(b.exam);
    // The lessons of a block may come from other files; those files are needed too.
    const lessonFolders = b.lessons.map((id) => blockFolder(r.origin.get(`lesson:${id}`))).filter((f): f is string => !!f);
    blocks[b.id] = [...new Set([...closure(own, roots), ...lessonFolders])];
  }
  const items: LoadPlan['items'] = {};
  const withBlock = (id: string, kind: string, x: { block?: string }) => {
    const own = blockFolder(r.origin.get(`${kind}:${id}`));
    const roots: unknown[] = [r.explainers.get(id) ?? r.exams.get(id) ?? r.widgets.get(id)];
    const viaBlock = x.block ? blocks[x.block] ?? [] : [];
    items[id] = [...new Set([...closure(own, roots), ...viaBlock])];
  };
  for (const e of r.explainers.values()) withBlock(e.id, 'explainer', e);
  for (const e of r.exams.values()) withBlock(e.id, 'exam', e);
  for (const w of r.widgets.values()) if (w.id.startsWith('lab:')) withBlock(w.id, 'widget', {});
  const terminal = everything.filter((f) => r.origin.has(`terminal:../blocks/${f}/index.ts`));
  return { blocks, items, terminal };
}
