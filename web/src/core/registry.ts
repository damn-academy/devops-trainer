// Discovery of content and engines. Every src/blocks/<folder>/index.ts and
// every src/engine/<name>/module.ts default-exports a BlockModule (via
// defineModule); the registry merges them, so builders never edit a shared
// list. Duplicate ids are collected in `errors` (the lint test fails on them).

import { corpus as globalCorpus, Corpus } from '../engine/docs/corpus';
import { createTerminalRegistry, setTerminalReady, terminalRegistry, type TerminalRegistry } from '../engine/terminal/registry';
import type { LoadPlan } from './load-plan';
import { fromManifest, type Manifest } from './manifest';
import { retryImport } from './chunk-load';
import { addClusterEvidence } from './placement-evidence';
import { ROUTE, type RouteEntry } from './route';
import type { Block, BlockModule, Concept, Exam, ExplainerReg, Lesson, Mentor, QuizItem, SettingsSectionReg, WidgetReg } from './types';

export interface Registry {
  blocks: Map<string, Block>;
  lessons: Map<string, Lesson>;
  concepts: Map<string, Concept>;
  quiz: Map<string, QuizItem>;
  explainers: Map<string, ExplainerReg>;
  exams: Map<string, Exam>;
  widgets: Map<string, WidgetReg>;
  settings: SettingsSectionReg[];
  mentor?: Mentor;
  /**
   * True once every engine and block module is loaded. While false the
   * registry holds only the manifest: blocks and lesson stubs without bodies.
   */
  complete: boolean;
  /** Number of placement tasks of a block (known from the manifest too). */
  placementCount(blockId: string): number;
  /** Which module file delivered each id, for error messages. */
  origin: Map<string, string>;
  errors: string[];
  terminal: TerminalRegistry;
  corpus: Corpus;
  /** Blocks in route order. Hidden blocks are included only when asked. */
  orderedBlocks(includeHidden?: boolean): Block[];
  /** All lessons in route order (block order, then the block's lesson list). */
  orderedLessons(): Lesson[];
  /** Position of a lesson on the route, -1 if unknown. */
  position(lessonId: string): number;
  blockOf(lessonId: string): Block | undefined;
  /** The route map: delivered blocks, and placeholders from ROUTE for blocks not delivered yet. */
  routeMap(): ({ kind: 'block'; block: Block; entry?: RouteEntry } | { kind: 'placeholder'; entry: RouteEntry })[];
}

type ModuleMap = Record<string, { default?: BlockModule } | BlockModule>;

export interface BuildOptions {
  terminal?: TerminalRegistry;
  corpus?: Corpus;
  /**
   * Files whose commands, facts, setup hooks and documentation are already in
   * the terminal registry and corpus. Their side effects are skipped and the
   * newly built files are added, so the registry can be rebuilt as more
   * modules arrive.
   */
  registered?: Set<string>;
}

export function buildRegistry(mods: ModuleMap, opts: BuildOptions = {}): Registry {
  const errors: string[] = [];
  const origin = new Map<string, string>();
  const terminal = opts.terminal ?? terminalRegistry;
  const corpus = opts.corpus ?? globalCorpus;
  const blocks = new Map<string, Block>();
  const lessons = new Map<string, Lesson>();
  const concepts = new Map<string, Concept>();
  const quiz = new Map<string, QuizItem>();
  const explainers = new Map<string, ExplainerReg>();
  const exams = new Map<string, Exam>();
  const widgets = new Map<string, WidgetReg>();
  const settings: SettingsSectionReg[] = [];
  let mentor: Mentor | undefined;

  const put = <T extends { id: string }>(map: Map<string, T>, kind: string, item: T, file: string) => {
    const key = `${kind}:${item.id}`;
    if (map.has(item.id)) errors.push(`${kind} "${item.id}" is defined twice: ${origin.get(key)} and ${file}`);
    else {
      map.set(item.id, item);
      origin.set(key, file);
    }
  };

  // Engines first (they provide the basic commands blocks may override), then blocks; each group sorted by path.
  const files = Object.keys(mods).sort((a, b) => {
    const ea = a.includes('/engine/') ? 0 : 1;
    const eb = b.includes('/engine/') ? 0 : 1;
    return ea - eb || a.localeCompare(b);
  });

  for (const file of files) {
    const raw = mods[file] as { default?: BlockModule };
    const m: BlockModule | undefined = raw && 'default' in raw ? raw.default : (raw as BlockModule);
    if (!m) {
      errors.push(`${file} has no default export (use export default defineModule({...}))`);
      continue;
    }
    for (const b of m.blocks ?? []) put(blocks, 'block', b, file);
    for (const l of m.lessons ?? []) put(lessons, 'lesson', l, file);
    for (const c of m.concepts ?? []) put(concepts, 'concept', c, file);
    for (const q of m.quiz ?? []) put(quiz, 'quiz item', q, file);
    for (const e of m.explainers ?? []) put(explainers, 'explainer', e, file);
    for (const e of m.exams ?? []) put(exams, 'exam', e, file);
    for (const w of m.widgets ?? []) put(widgets, 'widget', w, file);
    for (const s of m.settings ?? []) settings.push(s);
    for (const p of m.docs ?? []) origin.set(`doc:${p.id}`, file);
    if (m.commands?.length || m.facts?.length || m.setup?.length) origin.set(`terminal:${file}`, file);
    if (m.mentor) {
      if (mentor) errors.push(`a second AI mentor is registered in ${file}`);
      else mentor = m.mentor;
    }
    if (opts.registered?.has(file)) continue;
    opts.registered?.add(file);
    for (const c of m.commands ?? []) {
      try {
        terminal.commands.add(c);
      } catch (e) {
        errors.push(`${(e as Error).message} (${file})`);
      }
    }
    terminal.facts.push(...(m.facts ?? []));
    terminal.setup.push(...(m.setup ?? []));
    for (const p of m.docs ?? []) {
      try {
        corpus.add(p);
      } catch (e) {
        errors.push(`${(e as Error).message} (${file})`);
      }
    }
  }
  for (const c of terminal.commands.list()) {
    try {
      corpus.addCommand(c);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  for (const block of blocks.values()) {
    if (block.modules) {
      const ids = block.modules.flatMap(m => m.lessons);
      const owned = [...lessons.values()].filter(l => l.block === block.id).map(l => l.id);
      if (new Set(ids).size !== ids.length || ids.length !== owned.length || owned.some(id => !ids.includes(id))) {
        errors.push(`block "${block.id}" modules must include every lesson exactly once`);
      }
      block.lessons = ids;
    }
    addClusterEvidence(block, exams);
    const minutes = [...lessons.values()].filter(l => l.block === block.id).reduce((sum, l) => sum + (l.minutes ?? 0), 0);
    const hours = minutes / 60;
    block.hours = { beginner: hours, intermediate: hours, experienced: hours };
  }
  settings.sort((a, b) => a.order - b.order);

  const orderedBlocks = (includeHidden = true) =>
    [...blocks.values()].filter((b) => includeHidden || !b.hidden).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  let orderCache: Lesson[] | null = null;
  const orderedLessons = () => {
    if (orderCache) return orderCache;
    const out: Lesson[] = [];
    for (const b of orderedBlocks(true)) for (const id of b.lessons) {
      const l = lessons.get(id);
      if (l) out.push(l);
    }
    orderCache = out;
    return out;
  };
  const posCache = new Map<string, number>();
  const position = (id: string) => {
    if (!posCache.size) orderedLessons().forEach((l, i) => posCache.set(l.id, i));
    return posCache.get(id) ?? -1;
  };
  const blockOf = (lessonId: string) => {
    const l = lessons.get(lessonId);
    return l ? blocks.get(l.block) : undefined;
  };
  const routeMap: Registry['routeMap'] = () => {
    const entries = new Map(ROUTE.map((e) => [e.id, e]));
    const items: ReturnType<Registry['routeMap']> = [];
    for (const b of orderedBlocks(false)) items.push({ kind: 'block', block: b, entry: entries.get(b.id) });
    for (const e of ROUTE) if (!blocks.has(e.id)) items.push({ kind: 'placeholder', entry: e });
    const order = (x: (typeof items)[number]) => (x.kind === 'block' ? x.block.order : x.entry.order);
    return items.sort((a, b) => order(a) - order(b));
  };

  const placementCount = (id: string) => blocks.get(id)?.placement.length ?? 0;

  return { blocks, lessons, concepts, quiz, explainers, exams, widgets, settings, mentor, complete: false, placementCount, origin, errors, terminal, corpus, orderedBlocks, orderedLessons, position, blockOf, routeMap };
}

/** A registry with only the manifest's blocks and lesson stubs. Touches no shared terminal or corpus. */
export function registryFromManifest(m: Manifest): Registry {
  const { blocks, lessons, placements } = fromManifest(m);
  const r = buildRegistry({ manifest: { blocks, lessons } }, { terminal: createTerminalRegistry(), corpus: new Corpus() });
  // Hidden courses omit lesson durations; retain the authored aggregate instead
  // of the zero computed from their stubs by buildRegistry.
  for (const b of m.blocks) r.blocks.get(b.id)!.hours = b.hours;
  r.placementCount = (id) => placements.get(id) ?? 0;
  return r;
}

// Every engine and block module is its own chunk (dynamic import), so the
// entry chunk holds only the shell and the core; the chunks download in
// parallel and are cached one by one, and a change to one block re-downloads
// only that block. The registry object is created empty and filled in place,
// first from the manifest (useManifest: blocks and lesson stubs, enough for
// the route map, the profession page and the course lists), then by
// loadBlocks() with the engines and the blocks a page needs (the other blocks
// stay stubs), and by loadRegistry() with every module. Every import of
// `registry` sees the loaded content.
const engineLoaders = import.meta.glob<{ default: BlockModule }>('../engine/*/module.ts');
const blockLoaders = import.meta.glob<{ default: BlockModule }>('../blocks/*/index.ts');
const blockFile = (folder: string) => `../blocks/${folder}/index.ts`;

/** The registry of this build. Empty until useManifest() or a loader fills it. */
export const registry: Registry = buildRegistry({});

let manifest: Manifest | null = null;
/** Modules downloaded so far, by file. */
const loaded = new Map<string, { default: BlockModule }>();
/** Files whose commands and documentation are in the shared terminal registry and corpus. */
const registered = new Set<string>();
/** Downloads in flight, by file; a failed one is forgotten so the next call tries again. */
const pending = new Map<string, Promise<void>>();

function rebuild(): void {
  const r = buildRegistry(Object.fromEntries(loaded), { registered });
  const complete = Object.keys({ ...engineLoaders, ...blockLoaders }).every((f) => loaded.has(f));
  if (!complete && manifest) {
    // Blocks and lessons not downloaded yet stay manifest stubs.
    const stubs = fromManifest(manifest);
    const hours = new Map(manifest.blocks.map((b) => [b.id, b.hours]));
    for (const b of stubs.blocks) {
      if (r.blocks.has(b.id)) continue;
      r.blocks.set(b.id, { ...b, hours: hours.get(b.id) });
    }
    for (const l of stubs.lessons) if (!r.lessons.has(l.id)) r.lessons.set(l.id, l);
    const full = r.placementCount;
    r.placementCount = (id) => (r.origin.has(`block:${id}`) ? full(id) : stubs.placements.get(id) ?? 0);
  }
  Object.assign(registry, r, { complete });
}

/** Fill `registry` from the manifest until content is loaded. Keeps whatever content is already there. */
export function useManifest(m: Manifest): Registry {
  manifest = m;
  if (loaded.size) rebuild();
  else Object.assign(registry, registryFromManifest(m));
  return registry;
}

/** The manifest's plan of which block modules each page needs, if this build has one. */
export function loadPlanOf(): LoadPlan | undefined {
  return manifest?.load;
}

/** Download the given module files and every engine, then rebuild `registry` once. Each download is retried. */
async function loadFiles(files: string[]): Promise<Registry> {
  const loaders: Record<string, () => Promise<{ default: BlockModule }>> = { ...engineLoaders, ...blockLoaders };
  const wanted = [...new Set([...Object.keys(engineLoaders), ...files])].filter((f) => loaders[f]);
  const missing = wanted.filter((f) => !loaded.has(f));
  if (!missing.length) return registry;
  await Promise.all(
    missing.map((file) => {
      let p = pending.get(file);
      if (!p) {
        p = retryImport(() => loaders[file]()).then(
          (mod) => {
            loaded.set(file, mod);
            pending.delete(file);
          },
          (e: unknown) => {
            pending.delete(file); // a failed chunk download can be retried by the next call
            throw e;
          },
        );
        pending.set(file, p);
      }
      return p;
    }),
  );
  if (missing.some((f) => !registered.has(f))) rebuild();
  return registry;
}

const engineFilesLoaded = () => Object.keys(engineLoaders).every((f) => loaded.has(f));

/** Load the engines and the block folders the plan names for these blocks. Without a plan, load everything. */
export function loadBlocks(blockIds: string[]): Promise<Registry> {
  const folders = blockIds.map((id) => manifest?.load?.blocks[id]);
  if (folders.some((f) => !f)) return loadRegistry();
  return loadFiles((folders as string[][]).flat().map(blockFile));
}

/** Load what the page of an explainer, exam or lab (`lab:<id>`) needs; everything when the plan does not know it. */
export function loadItem(id: string): Promise<Registry> {
  const folders = manifest?.load?.items[id];
  return folders ? loadFiles(folders.map(blockFile)) : loadRegistry();
}

/** True once the engines and every module these blocks need are loaded. */
export function blocksLoaded(blockIds: string[]): boolean {
  if (registry.complete) return true;
  const plan = manifest?.load;
  return !!plan && engineFilesLoaded() && blockIds.every((id) => plan.blocks[id]?.every((f) => loaded.has(blockFile(f))));
}

/** True once the page of this explainer, exam or lab can render. */
export function itemLoaded(id: string): boolean {
  if (registry.complete) return true;
  const folders = manifest?.load?.items[id];
  return !!folders && engineFilesLoaded() && folders.every((f) => loaded.has(blockFile(f)));
}

/** Load every engine and block module (in parallel) and fill `registry`. Idempotent. */
export function loadRegistry(): Promise<Registry> {
  return loadFiles(Object.keys(blockLoaders));
}

// A simulated machine needs every command, fact provider and setup hook of
// the course, wherever they are defined; it waits for the blocks that add them.
setTerminalReady(() => loadFiles(manifest?.load ? manifest.load.terminal.map(blockFile) : Object.keys(blockLoaders)));

