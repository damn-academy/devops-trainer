// Extension points of the in-tab Cozystack, so that emulators, terminal
// commands and lab facts can live in their own files instead of growing
// platform.ts, shell.ts and facts.ts. A module registers itself on import;
// extensions.ts imports every module once, so the order of registration is
// the order of the imports there.

import type { ShellIO } from '../cloudlab/shell';
import type { Kube } from './client';
import type { CozystackTab, Identity } from './platform';
import type { Recorder } from './record';

/** What an emulator gets when the platform has booted. */
export interface EmulatorEnv {
  client: Kube;
  /** kubectl as the platform administrator: argv, optional stdin. */
  kubectl: (args: string[], stdin?: string) => Promise<{ code: number; stdout: string; stderr: string }>;
  log: (line: string) => void;
  /** Speed-up for tests: the emulators' step in ms (undefined: real pace). */
  stepMs?: number;
}

export interface Emulator {
  name: string;
  stop(): void;
}

/** What a terminal command gets: the tab, the identity it runs as, the home files and the recorder. */
export interface CommandCtx {
  tab: CozystackTab;
  identity: () => Identity;
  files: () => Record<string, string>;
  record: Recorder;
  /** A SubjectAccessReview for the chosen identity. */
  allowed: (attrs: { verb: string; resource: string; subresource?: string; group?: string; namespace: string; name?: string }) => Promise<boolean>;
  /** Run kubectl as the chosen identity, printing to io like the terminal does. */
  kubectl: (args: string[], io: ShellIO) => Promise<number>;
}

export type CommandRun = (ctx: CommandCtx, args: string[], io: ShellIO, env: Record<string, string>) => Promise<number>;

export interface CommandDef {
  names: string[];
  /** Lines for `help`: [usage, description]. */
  help?: [string, string][];
  /** Words for tab completion after the command name. */
  complete?: string[];
  run: CommandRun;
}

/** A collector adds fields to CozyFacts; it reads the API, an emulator's bookkeeping or the recorder. */
export type FactsCollector = (tab: CozystackTab, rec: Recorder) => Promise<Record<string, unknown>>;

const emulators: { name: string; start: (env: EmulatorEnv) => Emulator }[] = [];
const commands = new Map<string, CommandDef>();
const collectors: { name: string; collect: FactsCollector }[] = [];

export function registerEmulator(name: string, start: (env: EmulatorEnv) => Emulator): void {
  if (!emulators.some((e) => e.name === name)) emulators.push({ name, start });
}

export function registerCommand(def: CommandDef): void {
  for (const n of def.names) commands.set(n, def);
}

export function registerFacts(name: string, collect: FactsCollector): void {
  if (!collectors.some((c) => c.name === name)) collectors.push({ name, collect });
}

export function startExtensions(env: EmulatorEnv): Emulator[] {
  return emulators.map((e) => e.start(env));
}

export function extensionCommand(name: string): CommandDef | undefined {
  return commands.get(name);
}

export function extensionCommands(): CommandDef[] {
  return [...new Set(commands.values())];
}

export async function collectExtensionFacts(tab: CozystackTab, rec: Recorder): Promise<Record<string, unknown>> {
  const parts = await Promise.all(collectors.map((c) => c.collect(tab, rec).catch(() => ({}))));
  return Object.assign({}, ...parts);
}

/**
 * State that lives outside the Kubernetes API (PGlite databases, objects in
 * buckets, messages in queues, Git repositories, emulator bookkeeping) and
 * must survive a page reload with the rest of the lab. save() returns
 * something structured-cloneable; load() gets it back after a restore.
 */
export interface StatePart {
  save(): Promise<unknown>;
  load(data: unknown): Promise<void>;
}

const states = new Map<string, StatePart>();

export function registerState(name: string, part: StatePart): void {
  states.set(name, part);
}

export function stateParts(): Map<string, StatePart> {
  return states;
}

/** Capture every extension, failing the entire checkpoint if one part fails. */
export async function saveStateParts(): Promise<Record<string, unknown>> {
  const result: Record<string, unknown> = {};
  // Physical database dumps await I/O. Capture the synchronous archive/S3 maps
  // together afterwards, while the checkpoint holds the shared mutation gate.
  const database = states.get('pglite');
  if (database) result.pglite = structuredClone(await database.save());
  const rest = [...states].filter(([name]) => name !== 'pglite');
  const values = await Promise.all(rest.map(([, part]) => part.save()));
  rest.forEach(([name], i) => { result[name] = structuredClone(values[i]); });
  return result;
}

/** Called before starting controllers, so no history is replayed on reload. */
export async function restoreStateParts(data: Record<string, unknown>): Promise<void> {
  for (const [name, part] of states) {
    if (Object.hasOwn(data, name)) await part.load(data[name]);
  }
}
