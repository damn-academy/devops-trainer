// The sandbox terminal's interpreter: the version's CLI (kubecfg, kubectl or
// both) runs inside the control plane's Go program; a few built-ins (help,
// clear, history, ls, cat, echo) and the pipes into grep/head/tail/wc/sort of
// the cloudlab shell work around it. `~` expands to /root, where the example
// manifests of the version lie, and `< file` feeds a file to stdin.

import { filter, splitPipes, type ShellIO } from '../cloudlab/shell';
import { splitArgs } from '../kube-wasm/loader';
import type { TimeMachineRuntime } from './types';
import { examples, type Example } from './examples';

const HOME = '/root';

export class TMShell {
  readonly history: string[] = [];
  readonly files: Example[];
  /** Every line typed, newest last, with its exit code (the page and the tests read it). */
  readonly typed: { line: string; exit?: number; out?: string }[] = [];
  onCommand: (line: string, code: number) => void = () => {};

  /** files replace the version's example manifests (a task stop writes its own). */
  constructor(private rt: TimeMachineRuntime, files?: Example[]) {
    this.files = files ?? examples(rt.version);
    for (const f of this.files) rt.memfs.writeFile(`${HOME}/${f.name}`, f.text);
  }

  prompt(): string {
    return `\x1b[32mroot@time-machine-${this.rt.version}\x1b[0m:\x1b[34m~\x1b[0m# `;
  }

  private clis(): string[] {
    return this.rt.info().clis;
  }

  complete(line: string): string[] {
    const words = line.split(/\s+/);
    const word = words.at(-1) ?? '';
    const pool = words.length <= 1
      ? [...this.clis(), 'help', 'clear', 'history', 'ls', 'cat', 'echo']
      : ['get', 'list', 'describe', 'delete', 'create', 'pods', 'nodes', 'minions', 'replicationControllers', 'services', 'events', '-f', '-o', 'wide', 'yaml', 'json', ...this.files.map((f) => `~/${f.name}`)];
    return [...new Set(pool)].filter((w) => w.startsWith(word) && word.length > 0);
  }

  help(): string {
    const cli = this.clis();
    return [
      `${cli.join(', ')}  the command-line tool${cli.length > 1 ? 's' : ''} of Kubernetes ${this.rt.version}, running inside this tab`,
      'ls, cat <file>     the example manifests in ~ (' + this.files.map((f) => f.name).join(', ') + ')',
      'history, clear     the commands typed so far; clear the screen',
      '| grep, head, tail, wc, sort  filter the output; < file  read stdin from a file',
      '',
    ].join('\n');
  }

  private expand(a: string): string {
    return a === '~' ? HOME : a.startsWith('~/') ? `${HOME}/${a.slice(2)}` : a;
  }

  private read(path: string): string | undefined {
    const p = this.expand(path);
    const abs = p.startsWith('/') ? p : `${HOME}/${p}`;
    const b = this.rt.memfs.readFile(abs);
    return b ? new TextDecoder().decode(b) : undefined;
  }

  async run(line: string, io: ShellIO): Promise<number> {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return 0;
    if (trimmed !== this.history.at(-1)) this.history.push(trimmed);
    const rec: { line: string; exit?: number; out?: string } = { line: trimmed, out: '' };
    this.typed.push(rec);
    // The output is kept too: a task page compares it with the error a version gave.
    const code = await this.pipeline(trimmed, { ...io, out: (x) => { rec.out += x; io.out(x); }, err: (x) => { rec.out += x; io.err(x); } });
    rec.exit = code;
    this.onCommand(trimmed, code);
    return code;
  }

  /** Runs a line without recording it in the history: the task page's command checks. */
  async exec(line: string): Promise<{ code: number; out: string; err: string }> {
    let out = '';
    let err = '';
    const code = await this.pipeline(line.trim(), { out: (s) => { out += s; }, err: (s) => { err += s; }, clear: () => {}, signal: new AbortController().signal, cols: 200, rows: 50 });
    return { code, out, err };
  }

  private async pipeline(trimmed: string, io: ShellIO): Promise<number> {
    const stages = splitPipes(trimmed);
    let code: number;
    if (stages.length === 1) code = await this.one(stages[0], io);
    else {
      let buf = '';
      code = await this.one(stages[0], { ...io, out: (s) => { buf += s; }, clear: () => {} });
      for (const st of stages.slice(1)) {
        const r = filter(splitArgs(st), buf);
        if (r === null) {
          io.err(`${splitArgs(st)[0]}: only grep, head, tail, wc and sort work after a pipe here\n`);
          code = 127;
          break;
        }
        buf = r;
      }
      io.out(buf);
    }
    return code;
  }

  private async one(stage: string, io: ShellIO): Promise<number> {
    let stdin: string | undefined;
    const redirect = /\s<\s*(\S+)\s*$/.exec(stage);
    if (redirect) {
      stdin = this.read(redirect[1]);
      if (stdin === undefined) {
        io.err(`${redirect[1]}: No such file or directory\n`);
        return 1;
      }
      stage = stage.slice(0, redirect.index);
    }
    const [cmd, ...rest] = splitArgs(stage);
    const args = rest.map((a) => this.expand(a));
    switch (cmd) {
      case 'help':
        io.out(this.help());
        return 0;
      case 'clear':
        io.clear();
        return 0;
      case 'history':
        io.out(this.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') + '\n');
        return 0;
      case 'echo':
        io.out(`${rest.join(' ')}\n`);
        return 0;
      case 'ls':
        io.out(`${this.files.map((f) => f.name).join('  ')}\n`);
        return 0;
      case 'cat': {
        let code = 0;
        for (const a of rest) {
          const text = this.read(a);
          if (text === undefined) { io.err(`cat: ${a}: No such file or directory\n`); code = 1; } else io.out(text.endsWith('\n') ? text : `${text}\n`);
        }
        return code;
      }
    }
    if (cmd === 'kubectl' || cmd === 'kubecfg') {
      if (!this.clis().includes(cmd)) {
        const other = this.clis().join(' and ');
        io.err(`${cmd}: command not found. Kubernetes ${this.rt.version} ships ${other}.\n`);
        return 127;
      }
      const r = await this.rt.cli(args, stdin ?? '', cmd);
      if (r.stdout) io.out(r.stdout);
      if (r.stderr) io.err(r.stderr);
      return r.code;
    }
    io.err(`${cmd}: command not found (type help)\n`);
    return 127;
  }
}
