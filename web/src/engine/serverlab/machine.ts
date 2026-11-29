// A machine of a server-lab space, seen through the same window as a v86
// machine: root commands and facts for checks, the learner's terminal with
// the prompt marker, and `cmd.done` events when a command ends. Facts are
// collected with the v86 scripts and parsers (protocol.ts, lab-facts.ts), so
// a goal judges a server machine exactly as one in the browser.

import type { Facts, SimEvent } from '../../core/types';
import { editorScopesOf } from '../v86/editor-facts';
import { labFactsScript, parseLabFacts, scopesOf, LAB_SCOPES } from '../v86/lab-facts';
import { factsScript, hideService, parseFacts, PromptTracker, watchedPaths } from '../v86/protocol';
import type { ServerLab } from './client';

export class ServerMachine {
  readonly bootFrom = 'image' as const;
  readonly tracker = new PromptTracker();
  private watch = new Set<string>();
  private scopes = new Set<string>();
  private listeners = new Set<(ev: SimEvent) => void>();
  private outputs = new Set<(text: string) => void>();

  constructor(readonly lab: ServerLab, readonly space: string, readonly id: string) {}

  get name(): string {
    return this.id;
  }

  async mountTerminal(el: HTMLElement, o: { rows?: number; inputReady?: () => boolean } = {}) {
    const { mountServerConsole } = await import('./console');
    return mountServerConsole(el, this, o);
  }

  /** A root command in the learner's current directory, outside the terminal. */
  async exec(cmd: string): Promise<{ out: string; exit: number }> {
    const cwd = this.tracker.last?.cwd;
    const line = cwd ? `cd '${cwd.replace(/'/g, `'\\''`)}' 2>/dev/null; ${cmd}` : cmd;
    const r = await this.lab.exec(this.space, this.id, line);
    return { out: r.out + r.err, exit: r.exit };
  }

  watchPaths(paths: string[]): void {
    for (const p of paths) this.watch.add(p);
  }

  watchPredicates(predicates: (string | undefined)[]): void {
    this.watchPaths(watchedPaths(predicates));
    for (const s of scopesOf(predicates)) this.scopes.add(s);
    for (const s of editorScopesOf(predicates)) this.scopes.add(s);
  }

  on(fn: (ev: SimEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onOutput(fn: (text: string) => void): () => void {
    this.outputs.add(fn);
    return () => this.outputs.delete(fn);
  }

  /** Terminal output from the server: markers out, records and events in. */
  output(chunk: string): string {
    const before = this.tracker.count;
    const { text, marks } = this.tracker.output(chunk);
    const record = this.tracker.count > before ? this.tracker.records.at(-1) : undefined;
    for (const fn of this.outputs) fn(text);
    for (const mk of marks) this.emit('cmd.done', { exit: mk.exit, cwd: mk.cwd, record });
    return text;
  }

  /** Keystrokes going to the server, for the typed line of the record. */
  input(data: string): void {
    this.tracker.input(data);
  }

  private emit(t: string, data: Record<string, unknown> = {}) {
    const ev: SimEvent = { t, at: Date.now(), machine: this.id, ...data };
    for (const fn of this.listeners) fn(ev);
  }

  async facts(scope?: string[]): Promise<Facts> {
    const scopes = [...new Set([...this.scopes, ...(scope ?? [])])].filter((s) => (LAB_SCOPES as readonly string[]).includes(s));
    // The script's own shell is the service process: its pid goes first, so that
    // it and its children are hidden from the learner's process list.
    const [labOut, main] = await Promise.all([
      scopes.length ? this.lab.exec(this.space, this.id, labFactsScript(scopes)) : Promise.resolve(null),
      this.lab.exec(this.space, this.id, `echo $$; ${factsScript([...this.watch])}`),
    ]);
    const lab = labOut ? parseLabFacts(labOut.out) : {};
    const nl = main.out.indexOf('\n');
    const svcPid = Number(main.out.slice(0, nl)) || undefined;
    const r = parseFacts(main.out.slice(nl + 1));
    const procs = hideService(r.procs, svcPid);
    const shell = procs.find((p) => p.pid === r.shellPid);
    const uid = shell?.uid ?? 0;
    const user = r.users.find((u) => u.uid === uid) ?? { name: 'root', uid: 0, gid: 0 };
    return {
      schema: 'dt.facts/v1',
      env: { kind: 'vm', machine: this.id, kernel: r.kernel, at: new Date().toISOString(), engine: 'server-lab' },
      user: { name: user.name, uid: user.uid, gid: user.gid },
      cwd: this.tracker.last?.cwd ?? r.shellCwd ?? '/',
      hostname: r.hostname,
      vars: { '?': String(this.tracker.last?.exit ?? 0) },
      procs,
      files: r.files,
      term: { main: this.tracker.snapshot().records },
      users: r.users,
      groups: r.groups,
      ...lab,
    } as Facts;
  }
}
