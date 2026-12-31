// The terminal of the in-tab Cozystack: kubectl against kube.wasm as the
// chosen identity, a psql prompt on PGlite for the emulated Postgres
// clusters, `virtctl console` with the serial console of a CirrOS guest, the
// node controls (power a server off and on), the files of the learner's home
// directory, pipes into grep/head/tail/wc/sort, `watch` and `kubectl get -w`.
//
// It serves two front ends: the terminal widget of the Sandbox route (the
// Machine interface, one line in, the output back) and the panes of the lab
// stage (cloudlab panes.ts: `run(line, io)` with streaming output and raw
// keys, which the serial console needs). Every command line is recorded with
// its output and identity for the lab facts.

import type { ExecResult, Facts, Machine } from '../../core/types';
import { cut, filter, grep, splitPipes, type ShellIO } from '../cloudlab/shell';
import type { CozystackTab, Identity } from './platform';
import type { TypedFact } from './lab-types';
import { configurePostgres, psqlSession, type PsqlSession } from './psql';
import { openVmConsole } from './vm/runtime';
import { launcherEvictionRefusal } from './kubevirt';
import { Editor } from '../cloudlab/gitops/editor';
import { newRecorder, orderedByKubectl, remember, type Recorder } from './record';
import { accountName, checkPassword, recordConnection, wasManagedAccount } from './credentials';
import { allRoutes, findRoute, resolveName } from './net/routes';
import { bi, t, type Bi } from '../../core/i18n';
import { extensionCommand, extensionCommands, type CommandCtx } from './ext';
import './extensions';
import { Contexts, type ClusterEndpoint } from './tenantk8s/contexts';
import { outputRedirect, base64Filter } from './tenantk8s/pipes';
import { workspace } from './gitops/repository';
import { sed, sedArgs, sedFilter } from './sed';
import { jqRun } from './jq';
import { parseAllDocuments } from 'yaml';

const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';
const OFF = '\x1b[0m';

/** The longest `sleep` the terminal waits, in seconds. */
export const SLEEP_CAP_S = 600;

/** Clients of the lab that read their standard input after a pipe (… | kafka-console-producer.sh …). */
const STDIN_CLIENTS = new Set(['kafka-console-producer.sh', 'kafka-console-producer', 'amqp-publish', 'aws', 'cat', 'mysql', 'redis-cli']);

/** The terminal's own explanation for a command it cannot run after a pipe (not a message of bash). */
const afterPipe = bi(
  'после конвейера здесь работают только kubectl, base64, sed, jq, grep, head, tail, wc, sort, cat и клиенты, которые читают ввод (kafka-console-producer.sh, amqp-publish, aws, mysql); ничего не выполнено',
  'only kubectl, base64, sed, jq, grep, head, tail, wc, sort, cat and the clients that read their input (kafka-console-producer.sh, amqp-publish, aws, mysql) work after a pipe here; nothing was run',
);

/** kubectl drain waits forever for a pod a disruption budget protects; one kubectl runs at a time in the tab, so a drain without its own --timeout gets this one. */
export const DRAIN_TIMEOUT = '240s';

const HELP: [string, Bi][] = [
  ['kubectl <args>', bi('kubectl к платформе от имени учётной записи, выбранной выше (k — короткая форма)', 'kubectl against the platform, as the identity chosen above (k is short for it)')],
  ['kubectl get <what> -w', bi('следить, как меняются строки; Ctrl+C останавливает', 'watch the rows change; Ctrl+C stops it')],
  ['watch [-n SEC] <command>', bi('запускать команду каждые 2 секунды; Ctrl+C останавливает', 'run a command every 2 seconds; Ctrl+C stops it')],
  ['psql -h <cluster>-rw[.<namespace>] [-U user] [db]', bi('приглашение psql к Postgres приложения; спрашивает пароль (работают PGPASSWORD, PGUSER и ~/.pgpass); \\q выходит', 'a psql prompt on the Postgres of an application; it asks for the password (PGPASSWORD, PGUSER and ~/.pgpass work); \\q leaves it')],
  ['virtctl console -n <ns> <vmi>', bi('последовательная консоль виртуальной машины; Ctrl+] выходит', 'the serial console of a virtual machine; Ctrl+] leaves it')],
  ['virtctl start|stop|restart -n <ns> <vm>', bi('запустить, остановить или перезапустить виртуальную машину (vm-instance-<имя приложения>)', 'start, stop or restart a virtual machine (vm-instance-<application name>)')],
  ['node fail|recover <srv1|srv2|srv3>', bi('выключить сервер (он перестаёт отвечать) или включить снова', 'power a server off (no more heartbeats) or on again')],
  ['ls, cat <file>', bi('файлы домашней папки', 'the files in your home directory')],
  ['nano <file>', bi('редактировать файл (Ctrl+S сохраняет, Ctrl+X выходит); vi и edit открывают тот же редактор', 'edit a file (Ctrl+S saves, Ctrl+X leaves); vi and edit open the same editor')],
  ['cp <from> <to>', bi('скопировать файл в домашней папке', 'copy a file in your home directory')],
  ["sed [-i] 's/old/new/' <file>", bi('заменить текст в файле (-i записывает обратно); работает и после конвейера', 'replace text in a file (-i writes it back); also after a pipe')],
  ['grep [-inovc] [-A|-B|-C N] <pattern> <file>', bi('найти строки в файле домашней папки; -n печатает номера строк, -o только совпадения', 'find lines in a file of your home directory; -n prints line numbers, -o only the matches')],
  ['<cmd> | grep|head|tail|wc|sort|sed|jq|base64|kubectl', bi('отфильтровать вывод команды; после конвейера работают эти программы и клиенты, которые читают ввод (kafka-console-producer.sh, amqp-publish)', 'filter the output of a command; these programs, and the clients that read their input (kafka-console-producer.sh, amqp-publish), work after a pipe')],
  ['sleep N[s|m]', bi('подождать N секунд (или минут); Ctrl+C прерывает', 'wait N seconds (or minutes); Ctrl+C stops it')],
  ['<cmd> | base64 [-d]', bi('закодировать в base64 (или раскодировать с -d), как данные Secret', 'encode (or decode with -d) base64, as in the data of a Secret')],
  ['<cmd> > <file>, <cmd> >> <file>', bi('записать (или дописать) вывод команды в файл домашней папки', 'write (or append) the output of a command to a file of your home directory')],
  ['export NAME=value, $NAME, $(command)', bi('переменные и подстановка команд, как в bash', 'variables and command substitution, as in bash')],
  ['history, clear, echo, env', bi('обычные встроенные команды оболочки', 'the usual shell built-ins')],
];

/**
 * Help lines of the commands the labs register (ext.ts) without their own:
 * `help` lists every client the course uses, so a learner in the capstone,
 * where hints name no commands, knows what the terminal has.
 */
const COMMAND_HELP: Record<string, [string, Bi][]> = {
  git: [['git clone|add|commit|push|pull|status|log', bi('Git с репозиториями лабораторной (http://git.lab/…)', 'Git against the repositories of the lab (http://git.lab/…)')]],
  cd: [['cd, pwd, mkdir, rm', bi('переходить по папкам и менять файлы домашней папки', 'move around and change the files of your home directory')]],
  flux: [['flux install|create|get|reconcile …', bi('Flux CLI для кластера тенанта (--kubeconfig или --context этого кластера)', 'the Flux CLI on a tenant cluster (--kubeconfig or --context of that cluster)')]],
  'kafka-console-producer.sh': [['kafka-console-producer.sh --bootstrap-server <host:9092> --topic <t>', bi('отправлять набранные строки в топик Kafka; Ctrl+C останавливает', 'send the lines you type to a Kafka topic; Ctrl+C stops it')]],
  'kafka-console-consumer.sh': [['kafka-console-consumer.sh --bootstrap-server <host:9092> --topic <t> [--from-beginning]', bi('читать сообщения топика Kafka', 'read messages of a Kafka topic')]],
  'kafka-topics.sh': [['kafka-topics.sh --bootstrap-server <host:9092> --list|--describe', bi('топики кластера Kafka', 'the topics of a Kafka cluster')]],
  'redis-cli': [['redis-cli -h <host> [-a <password>] <command>', bi('клиент Redis (PING, SET, GET, INFO, SENTINEL …)', 'a Redis client (PING, SET, GET, INFO, SENTINEL …)')]],
  mysql: [['mysql -h <host> -u <user> -p<password> [-D db] [-e "SQL"]', bi('клиент MariaDB', 'a MariaDB client')]],
  'clickhouse-client': [['clickhouse-client --host <host> --user <u> --password <p> [--query "SQL"]', bi('клиент ClickHouse', 'a ClickHouse client')]],
  rabbitmqadmin: [['rabbitmqadmin -H <host> -u <user> -p <password> list queues …', bi('клиент управления RabbitMQ', 'the RabbitMQ management client')]],
  'amqp-publish': [['amqp-declare-queue, amqp-publish, amqp-get --url amqp://…', bi('отправлять и читать сообщения RabbitMQ по AMQP', 'send and read RabbitMQ messages over AMQP')]],
  aws: [['aws --endpoint-url <url> s3 ls|cp|rm …', bi('клиент S3 для бакетов', 'the S3 client for buckets')]],
};
/** The help rows of the terminal: the shell's own, then every command a lab registered. */
export function helpRows(): [string, string][] {
  const rows: [string, string][] = HELP.map(([c, d]) => [c, t(d)]);
  for (const c of extensionCommands()) rows.push(...(c.help ?? c.names.flatMap((n) => (COMMAND_HELP[n] ?? []).map(([cmd, d]): [string, string] => [cmd, t(d)]))));
  return rows;
}

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((res) => {
  if (signal.aborted) return res();
  const t = setTimeout(res, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); res(); }, { once: true });
});

export interface ShellOptions {
  /** Files of the learner's home directory: name → content. */
  files?: () => Record<string, string>;
  record?: Recorder;
  onContext?: (context: string) => void;
  /** Environment variables the lab gives the terminal (a lab's setup, prepare.ts); `export` overrides them. */
  env?: () => Record<string, string>;
  /** Called when a command line has finished (the stage saves the platform soon after a change). */
  onCommand?: (line: string, exit: number) => void;
  /**
   * The labs of the course «Основы Cozystack» let the database owner `app` in
   * without a password and use it as psql's default user, and say so in their
   * text. Everywhere else psql asks for the password a real server asks for.
   */
  trustDatabaseOwner?: boolean;
}

/** The impersonation flags of a kubectl command line: [resource, value] with resource users, groups or uids. */
export function impersonated(args: string[]): [string, string][] {
  const out: [string, string][] = [];
  const kinds: Record<string, string> = { '--as': 'users', '--as-group': 'groups', '--as-uid': 'uids' };
  for (let i = 0; i < args.length; i++) {
    const m = /^(--as(?:-group|-uid)?)(?:=(.*))?$/.exec(args[i]);
    if (!m) continue;
    out.push([kinds[m[1]], m[2] ?? args[++i] ?? '']);
  }
  return out;
}

export class CozyShell implements Machine {
  readonly kind = 'vm' as const;
  readonly id = 'cozystack-kw';
  readonly history: string[] = [];
  readonly record: Recorder;
  private session: PsqlSession | null = null;
  /** Set when the one-line Sandbox terminal drives the shell: no raw keys, so no full-screen editor. */
  private oneLine = false;
  readonly contexts: Contexts;
  private env: Record<string, string> = {};
  /** The context the last kubectl or flux of the running line selected. */
  private ranIn?: string;

  constructor(private tab: CozystackTab, private identity: () => Identity, private split: (line: string) => string[], private o: ShellOptions = {}) {
    this.record = o.record ?? newRecorder();
    workspace.bindFiles(() => this.files());
    this.contexts = new Contexts(o.onContext, (path) => workspace.path(path));
  }

  prompt(): string {
    if (this.session) return this.session.prompt();
    // Inside a here-document bash asks for the next line with its secondary prompt `> `: without
    // it the command looked as if it had ended with no output (review round 23.12.2026, ПРА-6/3).
    if (this.heredoc) return '> ';
    // The folder `cd` went to, as bash shows it (~, ~/team).
    return `\x1b[32m${this.identity().user.split('@')[0]}@cozystack\x1b[0m:\x1b[34m${workspace.fs.pretty()}\x1b[0m$ `;
  }

  private files(): Record<string, string> {
    return this.o.files?.() ?? {};
  }

  /** What `<(command)` printed, under the /dev/fd path bash would give it; cleared before every line. */
  private procFiles = new Map<string, string>();
  /** SubjectAccessReviews the running line created, with the API server's answers (TypedFact.reviews). */
  private reviews: NonNullable<TypedFact['reviews']> = [];

  /** A file a command reads: the output of a process substitution or a file of the home directory. */
  private readFile(name: string): string | undefined {
    return this.procFiles.get(name) ?? this.files()[workspace.path(name)];
  }

  complete(line: string): string[] {
    const words = line.split(/\s+/);
    const word = words.at(-1) ?? '';
    const pool = words.length <= 1
      ? ['kubectl', 'psql', 'virtctl', 'node', 'help', 'clear', 'watch', 'sleep', 'ls', 'cat', 'grep', 'nano', 'cp', 'sed', 'jq', 'export', 'env', 'history', 'echo', ...extensionCommands().flatMap((x) => x.names)]
      : ['get', 'describe', 'delete', 'apply', 'create', 'explain', 'api-resources', 'cordon', 'drain', 'uncordon', 'console', 'nodes', 'pods', 'pvc', 'tenants', 'postgreses', 'vmdisks', 'vminstances', 'applicationdefinitions', 'helmreleases', 'hr', 'resourcequota', 'namespaces', 'storageclasses', 'datavolumes', 'virtualmachines', 'virtualmachineinstances', 'vmi', 'tenant-root', 'tenant-academy', '-n', '-o', 'wide', 'yaml', '-A', '-w', '--ignore-daemonsets', '--delete-emptydir-data', 'srv1', 'srv2', 'srv3', 'fail', 'recover', ...Object.keys(this.files())];
    return [...new Set(pool)].filter((w) => w.startsWith(word) && word.length > 0);
  }

  /** Machine interface (the Sandbox terminal): runs a line, returns everything it printed. */
  async exec(line: string): Promise<ExecResult> {
    this.oneLine = true;
    let out = '';
    let cleared = false;
    const io: ShellIO = {
      out: (s) => { out += s; }, err: (s) => { out += s; }, clear: () => { cleared = true; },
      signal: new AbortController().signal, cols: 120, rows: 40,
      // One line in, the output back: no raw keys, so the serial console connects and leaves at once.
      onKey: () => () => {}, keys: (fn: (d: string) => void) => { queueMicrotask(() => fn('\x1d')); return () => {}; },
    } as ShellIO;
    const exit = await this.run(line, io);
    return { out, exit, effects: cleared ? [{ kind: 'clear' }] : undefined };
  }

  /** Ctrl+C on the prompt: psql clears its query buffer. */
  cancelLine(): void {
    this.heredoc = null;
    this.session?.cancel();
  }

  /** A here-document being typed: the command it feeds, its end word, the lines so far (personas C1 round 2). */
  private heredoc: { command: string; end: string; strip: boolean; lines: string[] } | null = null;

  /** Pane interface (the lab stage): runs one line with streaming output; resolves with the exit code. */
  async run(line: string, io: ShellIO, inList = false): Promise<number> {
    if (this.heredoc && !this.session) {
      const h = this.heredoc;
      const text = h.strip ? line.replace(/^\t+/, '') : line;
      if (text !== h.end) { h.lines.push(text); return 0; }
      this.heredoc = null;
      return this.runLine(h.command, io, inList, h.lines.length ? `${h.lines.join('\n')}\n` : '');
    }
    if (!this.session) {
      const trimmed = line.trim();
      // cmd <<WORD (or <<'WORD', <<-WORD): the next lines up to WORD are the command's stdin.
      if (trimmed.startsWith('#')) return 0;
      const doc = hereDoc(trimmed);
      if (doc) {
        if (trimmed !== this.history.at(-1)) this.history.push(trimmed);
        this.heredoc = { command: doc.command, end: doc.end, strip: doc.strip, lines: [] };
        return 0;
      }
      // cmd1; cmd2, cmd1 && cmd2, cmd1 || cmd2 run one after another, as in bash.
      const list = splitList(trimmed);
      if (list.length > 1) {
        if (!inList && trimmed !== this.history.at(-1)) this.history.push(trimmed);
        let code = 0;
        for (const [i, part] of list.entries()) {
          const op = i ? list[i - 1].op : ';';
          if ((op === '&&' && code !== 0) || (op === '||' && code === 0)) continue;
          code = await this.run(part.command, io, true);
        }
        return code;
      }
    }
    return this.runLine(line, io, inList);
  }

  private async runLine(line: string, io: ShellIO, inList: boolean, stdin?: string): Promise<number> {
    // psql's \! runs a shell command and returns to the same session (the open transaction stays):
    // lab load-alert restarts the load this way (personas C1 round 2, 18.12.2026).
    const bang = this.session ? /^\s*\\!\s*(.*)$/.exec(line) : null;
    if (bang) {
      const session = this.session;
      this.session = null;
      try { return bang[1].trim() ? await this.run(bang[1], io) : 0; }
      finally { this.session = session; }
    }
    if (this.session) {
      const r = await this.session.line(line);
      if (r.quit) this.session = null;
      io.out(r.out);
      this.track(line, 0, r.out, true);
      this.o.onCommand?.(`psql> ${line.trim()}`, 0);
      return 0;
    }
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return 0;
    this.ranIn = undefined;
    this.procFiles.clear();
    this.reviews = [];
    if (!inList && stdin === undefined && trimmed !== this.history.at(-1)) this.history.push(trimmed);
    let captured = '';
    // The command is on record while it runs (exit -1), so a lab can see what a watch has printed so far.
    // A line that only prints its own words (echo, printf without a pipe, a redirection or a
    // command substitution) asks the platform nothing, so it is not on record: goals that look
    // for «get nodes» in a typed line were reached by `echo get nodes` (review round 23.12.2026, ПРА-5/1).
    const words = /^(echo|printf)(\s|$)/.test(trimmed) && !/[|>`]|\$\(/.test(trimmed);
    const fact: TypedFact = words ? { line: trimmed, at: this.record.clock(), exit: -1, out: '', who: this.identity().id } : this.track(trimmed, -1, '', false);
    const seen = (s: string) => {
      captured += s;
      fact.out = clip(captured);
    };
    const tee: ShellIO = { ...io, out: (s) => { seen(s); io.out(s); }, err: (s) => { seen(s); io.err(s); } };
    let expanded: string;
    try { expanded = await this.expand(trimmed, tee); }
    catch (e) { tee.err(`${(e as Error).message}\n`); fact.exit = 2; return 2; }
    const code = await this.pipeline(expanded, tee, io, (w) => { fact.wrote = w; }, stdin);
    this.lastExit = code;
    fact.exit = code;
    fact.out = clip(captured);
    fact.at = this.record.clock();
    // The cluster the command went to: kubectl and flux select it from the kubeconfig (tenantk8s/contexts.ts).
    if (this.ranIn) fact.context = this.ranIn;
    if (this.reviews.length) fact.reviews = this.reviews;
    this.o.onCommand?.(trimmed, code);
    return code;
  }

  /** The exit code of the last command line, for `$?`. */
  private lastExit = 0;

  /**
   * Parameter and command substitution as bash does it before running a line:
   * `$NAME`, `${NAME}`, `$?` and `$(command)`, but not inside single quotes.
   * An unquoted value becomes one word (bash would split it at spaces; the
   * labs pass keys and passwords this way, which have none); an empty
   * unquoted value disappears, as in bash.
   */
  async expand(line: string, io: ShellIO): Promise<string> {
    if (!line.includes('$') && !line.includes('<(')) return line;
    const env = { ...this.o.env?.(), ...this.env };
    let out = '';
    let quote: '' | '"' | "'" = '';
    const put = (value: string) => {
      if (quote === '"') out += value.replace(/(["\\$`])/g, '\\$1');
      else if (value) out += `'${value.replace(/'/g, "'\\''")}'`;
    };
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quote === "'") { out += c; if (c === "'") quote = ''; continue; }
      if (c === '\\' && i + 1 < line.length) { out += c + line[++i]; continue; }
      if (c === '"' || c === "'") { if (!quote) quote = c; else if (quote === c) quote = ''; out += c; continue; }
      const proc = !quote && c === '<' && line[i + 1] === '(';
      if (c !== '$' && !proc) { out += c; continue; }
      const rest = line.slice(i + 1);
      if (rest.startsWith('(')) {
        let depth = 0;
        let q = '';
        let j = i + 1;
        for (; j < line.length; j++) {
          const d = line[j];
          if (q) { if (d === q) q = ''; continue; }
          if (d === '"' || d === "'") q = d;
          else if (d === '(') depth++;
          else if (d === ')' && --depth === 0) break;
        }
        if (j >= line.length) throw new Error('bash: unexpected end of line while looking for matching `)\'');
        const inner = line.slice(i + 2, j);
        let buf = '';
        const cap: ShellIO = { ...io, out: (s) => { buf += s; }, clear: () => {} };
        this.lastExit = await this.pipeline(await this.expand(inner.trim(), io), cap, cap);
        if (proc) {
          // <(command): bash hands the command a pipe named /dev/fd/63.
          const path = `/dev/fd/${63 + this.procFiles.size}`;
          this.procFiles.set(path, buf);
          out += path;
        } else put(buf.replace(/\n+$/, ''));
        i = j;
        continue;
      }
      const m = /^(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*)|(\?))/.exec(rest);
      if (!m || !m[0]) { out += c; continue; }
      put(m[3] ? String(this.lastExit) : env[m[1] ?? m[2]] ?? '');
      i += m[0].length;
    }
    return out;
  }

  /** One command line after substitution: an output redirection, pipes and filters. */
  private async pipeline(line: string, tee: ShellIO, io: ShellIO, onWrote?: (w: { path: string; content: string }) => void, stdin?: string): Promise<number> {
    const redirect = outputRedirect(line);
    const targets = redirect.target === undefined ? [] : this.split(redirect.target);
    if (redirect.target !== undefined && targets.length !== 1) { tee.err('error: expected one output file\n'); return 2; }
    let redirected = '';
    const output: ShellIO = targets.length ? { ...tee, out: (s) => { redirected += s; } } : tee;
    const stages = splitPipes(redirect.line);
    let code: number;
    const fed = (x: ShellIO): ShellIO => (stdin === undefined ? x : { ...x, stdin });
    if (stages.length === 1) code = await this.one(this.split(stages[0]), fed(output), stdin);
    else {
      // A command the terminal cannot run after a pipe is refused before the line starts: otherwise the
      // first command would run (a mint, say) and its output would be lost (personas 24.12.2026).
      const unknown = stages.slice(1).map((st) => this.split(st)[0]).find((c) => !this.runsAfterPipe(c));
      if (unknown !== undefined) {
        tee.err(`${unknown}: ${t(afterPipe)}\n`);
        return 127;
      }
      let buf = '';
      const cap: ShellIO = { ...io, out: (s) => { buf += s; }, err: (s) => tee.err(s), clear: () => {} };
      code = await this.one(this.split(stages[0]), fed(cap), stdin);
      for (const st of stages.slice(1)) {
        const argv = this.split(st);
        // A command that reads stdin: … | kubectl apply -f - (or create --raw … -f -), a client that
        // sends what it reads (… | kafka-console-producer.sh, … | amqp-publish), … | grep -o.
        if (argv[0] === 'kubectl' || argv[0] === 'k' || argv[0] === 'grep' || STDIN_CLIENTS.has(argv[0])) {
          let next = '';
          code = await this.one(argv, { ...cap, out: (s) => { next += s; }, stdin: buf } as ShellIO, buf);
          buf = next;
          continue;
        }
        // jq prints what it produced before an error, then jq's own message, with jq's exit code.
        if (argv[0] === 'jq') {
          const r = jqRun(argv, buf, (name) => this.readFile(name), { ...this.o.env?.(), ...this.env });
          if (r.err) tee.err(r.err);
          code = r.code;
          buf = r.out;
          continue;
        }
        let r: string | null;
        try { r = base64Filter(argv, buf) ?? sedFilter(argv, buf) ?? filter(argv, buf); }
        catch (e) { tee.err(`${(e as Error).message}\n`); code = 1; buf = ''; break; }
        if (r === null) {
          tee.err(`${argv[0]}: ${t(afterPipe)}\n`);
          code = 127;
          buf = '';
          break;
        }
        // The exit code of a pipeline is that of its last command, as in bash.
        code = 0;
        buf = r;
      }
      output.out(buf);
    }
    if (targets.length && code === 0) {
      const path = workspace.path(targets[0]);
      this.files()[path] = (redirect.append ? this.files()[path] ?? '' : '') + redirected;
      // What the line left in the file, so that a goal can judge a saved file by its content, whatever command wrote it.
      onWrote?.({ path, content: this.files()[path].slice(0, 16_384) });
    }
    return code;
  }

  /** Whether the terminal can run this command after a pipe. */
  private runsAfterPipe(c: string | undefined): boolean {
    if (c === undefined) return false;
    if (['kubectl', 'k', 'base64', 'sed', 'jq', 'grep'].includes(c) || STDIN_CLIENTS.has(c)) return true;
    try { return filter([c], '') !== null; } catch { return true; }
  }

  private track(line: string, exit: number, out: string, inPsql: boolean) {
    return remember(this.record.typed, { line: inPsql ? `psql> ${line}` : line, at: this.record.clock(), exit, out: clip(out), who: this.identity().id });
  }

  private async one(argv: string[], io: ShellIO, stdin?: string): Promise<number> {
    // VAR=value before a command sets it for that command only (PGPASSWORD=… psql …).
    const env: Record<string, string> = { ...this.o.env?.(), ...this.env };
    while (argv.length > 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(argv[0])) {
      const [k, ...v] = argv[0].split('=');
      env[k] = v.join('=');
      argv = argv.slice(1);
    }
    // NAME=value alone sets a shell variable (PASSWORD=$(… | jq …) in the lessons), kept like an exported one.
    if (argv.length === 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(argv[0])) {
      const [k, ...v] = argv[0].split('=');
      this.env[k] = v.join('=');
      return 0;
    }
    const [cmd, ...args] = argv;
    if (!cmd) return 0;
    switch (cmd) {
      case 'help':
        io.out(`${BOLD}${t(bi("Команды", "Commands"))}${OFF}\n`);
        for (const [c, d] of helpRows()) io.out(`  ${c.padEnd(40)} ${DIM}${d}${OFF}\n`);
        return 0;
      case 'clear': io.clear(); return 0;
      case 'history': this.history.forEach((h, i) => io.out(`${String(i + 1).padStart(5)}  ${h}\n`)); return 0;
      case 'export':
        if (!args.length || args[0] === '-p') {
          for (const [k, v] of Object.entries({ ...this.o.env?.(), ...this.env }).sort()) io.out(`declare -x ${k}="${v}"\n`);
          return 0;
        }
        for (const a of args) {
          const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/.exec(a);
          if (!m) { io.err(`export: \`${a}': not a valid identifier\n`); return 1; }
          if (m[2] !== undefined) this.env[m[1]] = m[2];
        }
        return 0;
      case 'unset': for (const a of args) delete this.env[a]; return 0;
      case 'env':
      case 'printenv': {
        const all = { ...this.o.env?.(), ...this.env };
        if (args.length) { const v = all[args[0]]; if (v === undefined) return 1; io.out(`${v}\n`); return 0; }
        for (const [k, v] of Object.entries(all).sort()) io.out(`${k}=${v}\n`);
        return 0;
      }
      case 'echo': {
        const noNewline = args[0] === '-n';
        io.out(`${(noNewline ? args.slice(1) : args).join(' ')}${noNewline ? '' : '\n'}`);
        return 0;
      }
      case 'sed': return this.sed(args, io);
      // jq on a saved file (kubectl get … -o json > s.json; jq -r '.data | keys[]' s.json) or on a here-document.
      case 'jq': {
        const r = jqRun([cmd, ...args], stdin, (name) => this.readFile(name), { ...this.o.env?.(), ...this.env });
        io.out(r.out);
        if (r.err) io.err(r.err);
        return r.code;
      }
      case 'sleep': return this.sleepCmd(args, io);
      // head, tail, wc and sort on a home file or on stdin, as after a pipe (personas C1 round 2: tail did not exist).
      case 'head': case 'tail': case 'wc': case 'sort': {
        const files = args.filter((a, i) => !a.startsWith('-') && !(args[i - 1] === '-n'));
        let text = stdin ?? '';
        if (files.length) {
          const t = this.readFile(files[0]);
          if (t === undefined) { io.err(`${cmd}: cannot open '${files[0]}' for reading: No such file or directory\n`); return 1; }
          text = t;
        }
        io.out(filter([cmd, ...args.filter((a) => !files.includes(a))], text) ?? '');
        return 0;
      }
      // printf FORMAT [ARG]…: %s and %d take the arguments in turn, \n and \t are escapes.
      case 'printf': {
        if (!args.length) { io.err('printf: usage: printf format [arguments]\n'); return 2; }
        const rest = args.slice(1);
        let k = 0;
        io.out(args[0].replace(/%([sd%])/g, (_, c: string) => (c === '%' ? '%' : String(rest[k++] ?? (c === 'd' ? '0' : '')))).replace(/\\n/g, '\n').replace(/\\t/g, '\t'));
        return 0;
      }
      // grep on files of the home directory (a pipe goes through filter).
      case 'grep': {
        const r = grep(args, stdin ?? '', (name) => this.readFile(name));
        io.out(r.out);
        if (r.err) io.err(r.err);
        return r.code;
      }
      case 'ls': {
        // p34 Горан (31.12.2026): `ls -l` took the flag for a folder and printed nothing. Flags are read; -l prints one
        // line per entry with its size, as GNU ls does.
        workspace.pullFiles(this.files());
        const long = args.some((x) => /^-[a-zA-Z]*l/.test(x));
        const dir = workspace.fs.resolve(args.find((x) => !x.startsWith('-')) ?? '.');
        const target = args.find((x) => !x.startsWith('-'));
        if (target && workspace.fs.read(dir) !== undefined) { io.out(`${target}\n`); return 0; }
        if (!workspace.fs.isDir(dir)) { io.err(`ls: cannot access '${args.find((x) => !x.startsWith('-'))}': No such file or directory\n`); return 2; }
        const names = workspace.fs.list(dir);
        if (!long) { io.out(names.join('  ') + (names.length ? '\n' : '')); return 0; }
        const rows = names.map((n) => {
          const d = n.endsWith('/');
          const p = `${dir === '/' ? '' : dir}/${n.replace(/\/$/, '')}`;
          return `${d ? 'drwxr-xr-x' : '-rw-r--r--'} 1 student student ${String(d ? 4096 : new TextEncoder().encode(workspace.fs.read(p) ?? '').length).padStart(6)} ${n}`;
        });
        io.out(`total ${names.length}\n${rows.map((r) => `${r}\n`).join('')}`);
        return 0;
      }
      case 'cat': {
        // GNU cat: -n numbers the lines; with no file (or -) it copies stdin (a here-document, a pipe).
        const number = args.includes('-n');
        const names = args.filter((a) => a !== '-n');
        let code = 0;
        let n = 0;
        const put = (t: string) => {
          const body = t.endsWith('\n') ? t : `${t}\n`;
          io.out(number ? body.slice(0, -1).split('\n').map((l) => `${String(++n).padStart(6)}\t${l}`).join('\n') + '\n' : body);
        };
        for (const f of names.length ? names : ['-']) {
          if (f === '-') { if (stdin) put(stdin); continue; }
          const t = this.readFile(f);
          if (t === undefined) {
            io.err(`cat: ${f}: No such file or directory\n`);
            code = 1;
          } else put(t);
        }
        return code;
      }
      case 'cp': {
        // GNU cp: a target that is a directory (or ends with /) receives the file under its own name.
        const raw = args.filter((a) => !a.startsWith('-'));
        const [from, to] = raw.map((f) => workspace.path(f));
        const t = from === undefined ? undefined : this.files()[from];
        if (!from || !to) { io.err('usage: cp <from> <to>\n'); return 1; }
        if (t === undefined) { io.err(`cp: cannot stat '${raw[0]}': No such file or directory\n`); return 1; }
        workspace.pullFiles(this.files());
        const dir = workspace.fs.isDir(workspace.fs.resolve(raw[1]));
        if (!dir && raw[1].endsWith('/')) { io.err(`cp: cannot create regular file '${raw[1]}': Not a directory\n`); return 1; }
        this.files()[dir ? `${to}/${from.split('/').pop()}` : to] = t;
        return 0;
      }
      case 'nano':
      case 'vi':
      case 'vim':
      case 'edit': return this.edit(cmd, args, io);
      case 'watch': return this.watch(args, io);
      case 'node': return this.node(args, io);
      case 'psql': return this.psql(args, io, env);
      case 'virtctl': return this.identity().disabled ? this.loginRefused(io) : this.virtctl(args, io);
      case 'k':
      case 'kubectl': return this.kubectl(args, io, env, stdin);
      default: {
        if (cmd === 'flux') {
          // flux selects its cluster as kubectl does; the probe has no effect on the stage's context.
          try { const probe = new Contexts(undefined, (path) => workspace.path(path)); probe.select(args, env, this.files()); this.ranIn = probe.current; } catch { /* flux reports it */ }
        }
        const ext = extensionCommand(cmd);
        if (ext && this.identity().disabled && (cmd === 'flux' || cmd === 'helm')) return this.loginRefused(io);
        if (ext) return ext.run(this.commandCtx(), args, io, env);
        // `command not found` is bash's; the hint after it is the terminal's own.
        io.err(`${cmd}: command not found ${t(bi('(список команд — help)', '(type help)'))}\n`);
        return 127;
      }
    }
  }

  /** What a command registered through ext.ts gets. */
  private commandCtx(): CommandCtx {
    return {
      tab: this.tab, identity: this.identity, files: () => this.files(), record: this.record,
      allowed: (a) => this.allowed(a), kubectl: (args, io) => this.kubectl(args, io),
    };
  }

  /**
   * A command of a Keycloak user switched off with `enabled: false`. The kubeconfig of an OIDC
   * platform gets the token from `kubectl oidc-login` (packages/apps/kubernetes/templates/NOTES.txt
   * and docs/security/threat-model.md of v1.8.0), and Keycloak 26 refuses a disabled user both the
   * refresh of the token (TokenManager: invalid_grant «User disabled») and a new login
   * (AbstractUsernameFormAuthenticator: «Account is disabled, contact your administrator.»), so the
   * credential plugin fails and client-go reports it (plugin/pkg/client/auth/exec/exec.go:
   * «getting credentials: exec: executable … failed with exit code 1»). A token issued before the
   * switch-off stays valid until it expires; the stage, like the rest of its identities, models
   * a fresh login.
   */
  private loginRefused(io: ShellIO): number {
    io.err('error: get-token: authentication error: Keycloak: Account is disabled, contact your administrator.\n');
    io.err('Unable to connect to the server: getting credentials: exec: executable kubectl failed with exit code 1\n');
    return 1;
  }

  /**
   * The identity's own --as/--as-group for the tab's kubectl. When the learner
   * typed impersonation flags, they stay alone: kubectl sends them, and the
   * API server acts as the impersonated user once impersonationDenied let them.
   */
  private asArgs(args: string[] = []): string[] {
    const who = this.identity();
    return who.groups.includes('system:masters') || impersonated(args).length ? [] : [`--as=${who.user}`, ...who.groups.filter((g) => g !== 'system:authenticated').map((g) => `--as-group=${g}`)];
  }

  /**
   * kubectl --as/--as-group/--as-uid from an identity that is not the cluster
   * administrator: the API server's impersonation filter asks RBAC for the verb
   * `impersonate` on users, then on each group and uid, and refuses the whole
   * request with its own Forbidden when one of them is not allowed
   * (k8s.io/apiserver pkg/endpoints/filters/impersonation.go). No tenant level
   * of Cozystack 1.8.0 grants `impersonate` (packages/system/cozystack-basics/templates/clusterroles.yaml).
   */
  private async impersonationDenied(args: string[]): Promise<string | undefined> {
    const flags = impersonated(args);
    if (!flags.length || this.identity().groups.includes('system:masters')) return undefined;
    for (const [kind, name] of [...flags.filter(([k]) => k === 'users'), ...flags.filter(([k]) => k !== 'users')]) {
      const group = kind === 'uids' ? 'authentication.k8s.io' : '';
      if (await this.allowed({ verb: 'impersonate', resource: kind, group, namespace: '', name })) continue;
      return `Error from server (Forbidden): ${kind} "${name}" is forbidden: User "${this.identity().user}" cannot impersonate resource "${kind}" in API group "${group}" at the cluster scope\n`;
    }
    return undefined;
  }

  /**
   * The answers to the SubjectAccessReviews a line created from a file, whatever its output format
   * printed (`-o jsonpath='{.status.allowed}'` prints only «false»): the same review is asked again as
   * the platform administrator, so a goal knows whose access was checked and what the answer was
   * (review round 31.12.2026, p33 Аушра: a review printed with jsonpath did not count).
   */
  private async rememberReviews(stdin: string): Promise<void> {
    for (const d of parseAllDocuments(stdin)) {
      const o = d.toJSON() as { kind?: string; spec?: { user?: string; groups?: string[]; resourceAttributes?: Record<string, string> } } | null;
      if (o?.kind !== 'SubjectAccessReview' || !o.spec) continue;
      const r = await this.tab.client.create('/apis/authorization.k8s.io/v1/subjectaccessreviews', { apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview', spec: o.spec }).catch(() => undefined);
      if (typeof r?.status?.allowed !== 'boolean') continue;
      this.reviews.push({ user: o.spec.user ?? '', groups: o.spec.groups ?? [], resourceAttributes: o.spec.resourceAttributes ?? {}, allowed: r.status.allowed });
    }
  }

  /** A SubjectAccessReview for the chosen identity, sent as the platform administrator. */
  private async allowed(attrs: { verb: string; resource: string; subresource?: string; group?: string; namespace: string; name?: string }): Promise<boolean> {
    const who = this.identity();
    if (who.groups.includes('system:masters')) return true;
    const r = await this.tab.client.create('/apis/authorization.k8s.io/v1/subjectaccessreviews', {
      apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview',
      spec: { user: who.user, groups: who.groups, resourceAttributes: { verb: attrs.verb, resource: attrs.resource, subresource: attrs.subresource, group: attrs.group ?? '', namespace: attrs.namespace, name: attrs.name } },
    });
    return !!r.status?.allowed;
  }

  private nsOf(args: string[], def = 'default'): string {
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n' || args[i] === '--namespace') return args[i + 1] ?? def;
      if (args[i].startsWith('--namespace=')) return args[i].slice(12);
      if (args[i].startsWith('-n') && args[i].length > 2 && !args[i].startsWith('--')) return args[i].slice(2);
    }
    return def;
  }

  /** The file a -f argument names, as the learner typed it. */
  private fileArg(args: string[], fi: number): string | undefined {
    const a = args[fi];
    return a === '-f' || a === '--filename' ? args[fi + 1] : a.startsWith('--filename=') ? a.slice(11) : a.slice(2);
  }

  /**
   * kubectl's output as the learner's command would print it: a file sent as
   * stdin is named as the learner named it (kubectl in the tab reads it from a
   * temporary file), and the deprecation warning about v1 Endpoints, which the
   * tab's own controllers cause, shows only when the command asked for endpoints.
   */
  private tidy(text: string, args: string[], file?: string): string {
    let out = text;
    if (file) out = out.replace(/\/tmp\/kubectl-stdin\/[^\s"':]+|"STDIN"|STDIN/g, (m) => (m.startsWith('"') ? `"${file}"` : file));
    if (!args.some((a) => /^(endpoints|ep|endpoints\.v1|endpoints\/)/.test(a) || /(^|,)(endpoints|ep)(,|$)/.test(a))) out = out.split('\n').filter((l) => !/^Warning: v1 Endpoints is deprecated/.test(l)).join('\n');
    return out;
  }

  private async kubectl(args: string[], io: ShellIO, env: Record<string, string> = this.env, piped?: string): Promise<number> {
    let selected: ReturnType<Contexts['select']>;
    try {
      selected = this.contexts.select(args, env, this.files());
      args = selected.args;
      this.ranIn = this.contexts.current;
      if (args[0] === 'config') {
        const r = this.contexts.config(args, selected.config, selected.path, this.files());
        io.out(r.stdout); return r.code;
      }
    } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
    const target = selected.endpoint;
    if (!target && this.identity().disabled) return this.loginRefused(io);
    if (!target) {
      const denied = await this.impersonationDenied(args);
      if (denied) { io.err(denied); return 1; }
    }
    if (selected.namespace && !args.some((a) => a === '-n' || a.startsWith('--namespace'))) args = [...args, '-n', selected.namespace];
    // Text home files become literal values for native kubectl create secret/configmap.
    // This preserves the real API's validation and encoding without exposing the host filesystem.
    for (let i = 0; i < args.length; i++) {
      if (args[i] !== '--from-file' && !args[i].startsWith('--from-file=')) continue;
      const separate = args[i] === '--from-file';
      const value = separate ? args[i + 1] : args[i].slice(12);
      if (!value) { io.err('error: --from-file requires a path\n'); return 1; }
      const eq = value.indexOf('=');
      const path = eq < 0 ? value : value.slice(eq + 1);
      const key = eq < 0 ? path.split('/').at(-1)! : value.slice(0, eq);
      const content = this.readFile(path);
      if (content === undefined) { io.err(`error: the path "${path}" does not exist\n`); return 1; }
      args.splice(i, separate ? 2 : 1, `--from-literal=${key}=${content}`);
    }
    if (args[0] === 'version') return this.kubectlVersion(args, io, target);
    const args0 = args;
    const w = args.findIndex((a) => a === '-w' || a === '--watch' || a === '--watch-only');
    if (w >= 0 && args[0] === 'get') return this.kubectlWatch(args.filter((_, i) => i !== w), args[w] === '--watch-only', io, target);
    if (args[0] === 'wait') return this.kubectlWait(args, io, target);
    const dash = args.indexOf('--');
    if (!target && args[0] === 'exec' && dash > 0) return this.kubectlExec(args, dash, io);
    if (args[0] === 'edit') {
      io.err(`${t(bi('kubectl edit нужен редактор; здесь запишите изменение в файл и примените его командой kubectl apply -f или воспользуйтесь kubectl patch', 'kubectl edit needs an editor; here, write the change in a file and kubectl apply -f it, or use kubectl patch'))}\n`);
      return 1;
    }
    if (!target && args[0] === 'logs') {
      const ns = this.nsOf(args);
      const positional = args.slice(1).filter((a, i) => !a.startsWith('-') && !['-n', '--namespace', '-c', '--container', '--tail', '--since'].includes(args[i]));
      const pod = positional[0]?.replace(/^pods?\//, '') ?? '';
      // Golden 09-access-levels: tenant roles cannot read pods/log.
      if (!(await this.allowed({ verb: 'get', resource: 'pods', subresource: 'log', namespace: ns, name: pod }))) {
        io.err(`Error from server (Forbidden): pods "${pod}" is forbidden: User "${this.identity().user}" cannot get resource "pods/log" in API group "" in the namespace "${ns}"\n`);
        return 1;
      }
      const obj = await this.tab.client.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
      if (!obj) { io.err(`Error from server (NotFound): pods "${pod}" not found\n`); return 1; }
      const { readLogs, subscribeLogs } = await import('./obs/logs');
      const ci = args.findIndex((a) => a === '-c' || a === '--container'), container = ci >= 0 ? args[ci + 1] : args.find((a) => a.startsWith('--container='))?.slice(12);
      const ti = args.indexOf('--tail'), tail = Number(ti >= 0 ? args[ti + 1] : args.find((a) => a.startsWith('--tail='))?.slice(7) ?? -1);
      const allLines = readLogs(ns, pod, container), lines = tail >= 0 ? allLines.slice(-tail || allLines.length) : allLines;
      io.out(lines.map((l) => args.includes('--timestamps') ? `${l.at} ${l.line}` : l.line).join('\n') + (lines.length ? '\n' : ''));
      if ((args.includes('-f') || args.includes('--follow')) && !io.signal.aborted) {
        await new Promise<void>((resolve) => {
          const stop = subscribeLogs((l) => { if (l.ns === ns && l.pod === pod && (!container || l.container === container)) io.out(`${args.includes('--timestamps') ? `${l.at} ` : ''}${l.line}\n`); });
          io.signal.addEventListener('abort', () => { stop(); resolve(); }, { once: true });
        });
      }
      return 0;
    }
    if (!target && ['exec', 'attach', 'port-forward', 'proxy', 'cp'].includes(args[0])) {
      io.err(`kubectl ${args[0]}: ${t(bi('в подах этой платформы не работают контейнеры; состояние читайте командами get и describe (список команд — help)', 'the pods of this platform run no containers; read the state with get and describe (type help)'))}\n`);
      return 1;
    }
    if (args[0] === 'drain' && !target && !args.some((a) => a.startsWith('--dry-run'))) return this.kubectlDrain(args, io);
    if (args[0] === 'drain' && !args.some((a) => a === '--timeout' || a.startsWith('--timeout='))) args = [...args, `--timeout=${DRAIN_TIMEOUT}`];
    // Files of the home directory go to kubectl as stdin.
    let stdin: string | undefined;
    let many = false;
    const fi = args.findIndex((a) => a === '-f' || a === '--filename' || a.startsWith('--filename=') || (a.startsWith('-f') && a.length > 2 && !a.startsWith('--')));
    if (fi >= 0) {
      const a = args[fi];
      const path = a === '-f' || a === '--filename' ? args[fi + 1] : a.startsWith('--filename=') ? a.slice(11) : a.slice(2);
      if (path === '-' && piped !== undefined) stdin = piped;
      else if (path && path !== '-' && !/^https?:/.test(path)) {
        const text = this.readFile(path);
        if (text === undefined) {
          io.err(`error: the path "${path}" does not exist\n`);
          return 1;
        }
        stdin = text;
        args = a === '-f' || a === '--filename' ? [...args.slice(0, fi), '-f', '-', ...args.slice(fi + 2)] : [...args.slice(0, fi), '-f', '-', ...args.slice(fi + 1)];
        // kubectl takes several -f: every further file of the home directory joins the same
        // stream as another YAML document (review round 23.12.2026, ПРА-6/2: the second file
        // reached kubectl as a path and was reported missing).
        for (;;) {
          const j = args.findIndex((x, i) => i > fi + 1 && (x === '-f' || x === '--filename' || x.startsWith('--filename=') || (x.startsWith('-f') && x.length > 2 && !x.startsWith('--'))));
          if (j < 0) break;
          const x = args[j];
          const more = x === '-f' || x === '--filename' ? args[j + 1] : x.startsWith('--filename=') ? x.slice(11) : x.slice(2);
          if (!more || more === '-' || /^https?:/.test(more)) break;
          const body = this.readFile(more);
          if (body === undefined) {
            io.err(`error: the path "${more}" does not exist\n`);
            return 1;
          }
          stdin = `${stdin.replace(/\n*$/, '')}\n---\n${body}`;
          many = true;
          args = [...args.slice(0, j), ...args.slice(j + (x === '-f' || x === '--filename' ? 2 : 1))];
        }
      }
    }
    // kubectl delete waits (--wait=true by default) until the objects are gone. The tab's one kubectl
    // would be held by that wait while the controllers that remove the finalizers need it, so the
    // delete itself runs with --wait=false and the terminal waits here (deleteWait).
    const waitDelete = args[0] === 'delete' && !args.includes('--wait=false') && !args.some((a) => a.startsWith('--dry-run'));
    if (args[0] === 'delete') args = [...args.filter((a) => a !== '--wait' && !a.startsWith('--wait=')), '--wait=false'];
    const r = target ? await target.kubectl(args, stdin) : await this.tab.kubectl([...args, ...this.asArgs(args)], stdin);
    const file = fi >= 0 && stdin !== undefined && !many ? this.fileArg(args0, fi) : undefined;
    const err = this.tidy(r.stderr, args, file);
    if (args[0] === 'drain') {
      const [out, rest] = drainOrder(this.tidy(r.stdout, args, file), err);
      io.out(out);
      if (rest) io.err(rest);
    } else {
      // kubectl logs <workload> says which pod it picked (stderr) before it streams that pod's log.
      const before = args[0] === 'logs' && /^Found \d+ pods, using pod\//.test(err);
      if (before) io.err(err);
      io.out(this.tidy(r.stdout, args, file));
      if (err && !before) io.err(err);
    }
    if (!target && r.code === 0 && stdin && (args[0] === 'create' || args[0] === 'apply') && /kind:\s*["']?SubjectAccessReview/.test(stdin)) await this.rememberReviews(stdin);
    if (waitDelete && r.stdout.trim()) {
      const waited = await this.deleteWait(r.stdout, this.nsOf(args, ''), io, target);
      if (waited !== 0) return waited;
    }
    if (r.code === 0 && (args[0] === 'apply' || args[0] === 'create')) {
      const ns = stdin ? /^\s+namespace:\s*(\S+)/m.exec(stdin)?.[1] : undefined;
      for (const o of orderedByKubectl(r.stdout)) remember(this.record.ordered, { plural: o.kind.endsWith('s') ? `${o.kind}es` : `${o.kind}s`, name: o.name, ns: ns ?? this.nsOf(args, ''), via: 'kubectl', who: this.identity().user, at: this.record.clock() });
    }
    return r.code;
  }

  /**
   * The wait of `kubectl delete` (k8s.io/kubectl pkg/cmd/delete, --wait=true by default):
   * after it printed «… deleted», kubectl waits until every deleted object is gone, so a
   * Postgres whose finalizers run for minutes holds the prompt (330 s on a live v1.8.0
   * stand, reviews/round-2026-12-23/fix-c1a-live-initdb-2.log). The objects are those of
   * the printed lines; each is looked up every second. Ctrl+C ends the wait with 130 and
   * the deletion goes on, as when kubectl is interrupted.
   */
  private async deleteWait(stdout: string, defaultNs: string, io: ShellIO, target?: ClusterEndpoint): Promise<number> {
    const objects = [...stdout.matchAll(/^(\S+) "([^"]+)" deleted(?: from (\S+) namespace)?$/gm)].map((m) => ({ resource: m[1], name: m[2], ns: m[3] ?? defaultNs }));
    if (!objects.length) return 0;
    const exists = async (o: { resource: string; name: string; ns: string }) => {
      const get = ['get', o.resource, o.name, ...(o.ns ? ['-n', o.ns] : []), '--ignore-not-found', '-o', 'name'];
      const r = target ? await target.kubectl(get) : await this.tab.kubectl(get);
      return r.code === 0 && r.stdout.trim() !== '';
    };
    let left = objects;
    for (;;) {
      if (io.signal.aborted) return 130;
      const still: typeof objects = [];
      for (const o of left) if (await exists(o)) still.push(o);
      left = still;
      if (!left.length) return 0;
      await sleep(1000, io.signal);
    }
  }

  /**
   * kubectl drain on the platform (persona round 24.12.2026). The tab has one
   * in-process kubectl, and it returns its output only when it ends; kube.wasm's
   * kubectl also keeps retrying a refused eviction long past its --timeout. A
   * drain whose machine could not migrate (a full tenant quota) printed
   * nothing for minutes, held every other kubectl call of the tab and did not
   * stop on Ctrl+C. So the real kubectl closes the node (cordon) and makes the
   * plan (`--dry-run=client`: the DaemonSet warning, the pods to evict and the
   * errors about flags), and the evictions run here as kubectl's drain helper
   * runs them (k8s.io/kubectl pkg/drain, evictPods and waitForDelete): every
   * pod gets «evicting pod», a refused eviction (429) prints kubectl's retry
   * line and is tried again after 5 s, an evicted pod is reported once it is
   * gone or replaced. The learner's --timeout (default 0, no limit) gives
   * kubectl's timeout messages; Ctrl+C ends the command at once. An identity
   * that is not a cluster administrator, and --disable-eviction, keep the
   * real kubectl (kubectlDrainRounds).
   */
  /**
   * kubectl version. kube.wasm is built without the version ldflags, so kubectl printed «v0.0.0-master+$Format:%H$»
   * and failed to parse its own version (review round 30.12.2026, Н-5). The lab platform runs Kubernetes v1.37.2
   * (nodes.ts KUBELET); a tenant cluster answers with its control plane's version. The form follows golden
   * stand-c2-2026-12-24/04: «Client Version: v1.37.4», «Server Version: v1.34.9» and the skew warning.
   */
  private async kubectlVersion(args: string[], io: ShellIO, target?: ClusterEndpoint): Promise<number> {
    const { KUBELET } = await import('./nodes');
    const client = KUBELET;
    if (args.includes('--client') || args.includes('--client=true')) { io.out(`Client Version: ${client}\n`); return 0; }
    let server = KUBELET;
    if (target) {
      const { tenantClusters } = await import('./tenantk8s/controller');
      const c = [...tenantClusters.values()].find((x) => x.endpoint === target);
      const kcp = c ? await this.tab.client.getOr(`/apis/controlplane.cluster.x-k8s.io/v1alpha1/namespaces/${c.ns}/kamajicontrolplanes/kubernetes-${c.name}`) : undefined;
      server = String(kcp?.status?.version ?? kcp?.spec?.version ?? '');
      if (!server) { io.out(`Client Version: ${client}\n`); io.err('The connection to the server was refused - did you specify the right host or port?\n'); return 1; }
    }
    io.out(`Client Version: ${client}\nServer Version: ${server}\n`);
    const minor = (v: string) => Number(/^v\d+\.(\d+)/.exec(v)?.[1] ?? NaN);
    if (Math.abs(minor(client) - minor(server)) > 1) io.err(`Warning: version difference between client (${client.replace(/^v(\d+\.\d+).*/, '$1')}) and server (${server.replace(/^v(\d+\.\d+).*/, '$1')}) exceeds the supported minor version skew of +/-1\n`);
    return 0;
  }

  private async kubectlDrain(args: string[], io: ShellIO): Promise<number> {
    if (!this.identity().groups.includes('system:masters') || args.includes('--disable-eviction')) return this.kubectlDrainRounds(args, io);
    const ti = args.findIndex((a) => a === '--timeout' || a.startsWith('--timeout='));
    const raw = ti < 0 ? '0s' : args[ti] === '--timeout' ? args[ti + 1] ?? '' : args[ti].slice(10);
    const limitMs = waitTimeoutMs(raw);
    if (limitMs === undefined) { io.err(`error: invalid argument "${raw}" for "--timeout" flag: time: invalid duration "${raw}"\n`); return 1; }
    const base = ti < 0 ? args : args.filter((_, i) => i !== ti && !(args[ti] === '--timeout' && i === ti + 1));
    const valued = new Set(['-n', '--namespace', '--selector', '-l', '--pod-selector', '--grace-period', '--skip-wait-for-delete-timeout', '--chunk-size', '-o', '--output']);
    const isNode = (a: string, i: number) => i > 0 && !a.startsWith('-') && !valued.has(base[i - 1]);
    const nodes = base.filter(isNode);
    const flags = base.filter((a, i) => i > 0 && !isNode(a, i));
    const run = async (extra: string[]) => {
      const r = await this.tab.kubectl([...extra, ...this.asArgs()]);
      return { code: r.code, out: this.tidy(r.stdout, args), err: this.tidy(r.stderr, args) };
    };
    const c = await run(['cordon', ...nodes, ...flags.filter((a, i) => a === '--selector' || a === '-l' || flags[i - 1] === '--selector' || flags[i - 1] === '-l')]);
    if (c.out) io.out(c.out);
    if (c.code !== 0) { if (c.err) io.err(c.err); return c.code; }
    const named = /^node\/(\S+) (?:cordoned|already cordoned)$/gm;
    const targets = nodes.length ? nodes : [...c.out.matchAll(named)].map((m) => m[1]);
    const gi = flags.findIndex((a) => a === '--grace-period' || a.startsWith('--grace-period='));
    const grace = gi < 0 ? -1 : Number(flags[gi] === '--grace-period' ? flags[gi + 1] : flags[gi].slice(15));
    const body = (ns: string, name: string) => ({ apiVersion: 'policy/v1', kind: 'Eviction', metadata: { name, namespace: ns }, ...(grace >= 0 ? { deleteOptions: { gracePeriodSeconds: grace } } : {}) });
    const message = (text: string) => { try { return (JSON.parse(text) as { message?: string }).message ?? text; } catch { return text; } };
    const end = limitMs === 0 ? Infinity : Date.now() + limitMs;
    let stop = false;
    const interrupted = new Promise<void>((resolve) => {
      if (io.signal.aborted) { stop = true; resolve(); } else io.signal.addEventListener('abort', () => { stop = true; resolve(); }, { once: true });
    });
    const pause = (ms: number) => Promise.race([new Promise<void>((r) => setTimeout(r, ms)), interrupted]);
    const failed: { node: string; err: string }[] = [];
    for (const node of targets) {
      const plan = await Promise.race([run(['drain', node, ...flags.filter((a, i) => a !== '--selector' && a !== '-l' && flags[i - 1] !== '--selector' && flags[i - 1] !== '-l'), '--dry-run=client']), interrupted]);
      if (!plan || stop) return 130;
      const warn = plan.err.split('\n').filter((l) => l.startsWith('Warning:')).join('\n');
      if (warn) io.err(`${warn}\n`);
      if (plan.code !== 0) { const e = plan.err.split('\n').filter((l) => l && !l.startsWith('Warning:')).join('\n'); if (e) io.err(`${e}\n`); return plan.code; }
      type Victim = { ns: string; name: string; uid?: string; next: number; evicted: boolean; done: boolean };
      const pods: Victim[] = [...plan.out.matchAll(/^evicting pod (\S+)\/(\S+) \(dry run\)$/gm)].map((m) => ({ ns: m[1], name: m[2], next: 0, evicted: false, done: false }));
      let err = '';
      for (;;) {
        for (const p of pods.filter((x) => !x.done && !x.evicted && x.next <= Date.now())) {
          if (!p.uid) p.uid = (await this.tab.client.getOr(`/api/v1/namespaces/${p.ns}/pods/${p.name}`))?.metadata?.uid;
          io.out(`evicting pod ${p.ns}/${p.name}\n`);
          // KubeVirt's eviction webhook answers before the API server evicts anything.
          const refusal = await launcherEvictionRefusal(this.tab.client, p.ns, p.name);
          if (refusal) { io.err(`error when evicting pods/"${p.name}" -n "${p.ns}" (will retry after 5s): ${refusal}\n`); p.next = Date.now() + 5000; continue; }
          const r = await this.tab.client.raw('POST', `/api/v1/namespaces/${p.ns}/pods/${p.name}/eviction`, body(p.ns, p.name));
          if (r.status === 200 || r.status === 201) p.evicted = true;
          else if (r.status === 404) p.done = true;
          else if (r.status === 429) { io.err(`error when evicting pods/"${p.name}" -n "${p.ns}" (will retry after 5s): ${message(r.text)}\n`); p.next = Date.now() + 5000; }
          else { err = `error when evicting pods/"${p.name}" -n "${p.ns}": ${message(r.text)}`; break; }
        }
        if (!err) {
          for (const p of pods.filter((x) => x.evicted && !x.done)) {
            const now = await this.tab.client.getOr(`/api/v1/namespaces/${p.ns}/pods/${p.name}`);
            if (!now || now.metadata?.uid !== p.uid) { p.done = true; io.out(`pod/${p.name} evicted\n`); }
          }
        }
        if (stop) return 130;
        const left = pods.filter((x) => !x.done);
        if (!err && !left.length) { io.out(`node/${node} drained\n`); break; }
        if (!err && Date.now() >= end) {
          const p = left[0];
          err = p.evicted ? `error when waiting for pod "${p.name}" in namespace "${p.ns}" to terminate: context deadline exceeded` : `error when evicting pods/"${p.name}" -n "${p.ns}": global timeout reached: ${goDuration(limitMs)}`;
        }
        if (err) {
          io.err(`There are pending pods in node "${node}" when an error occurred: ${err}\n${left.map((x) => `pod/${x.name}\n`).join('')}error: unable to drain node "${node}" due to error: ${err}, continuing command...\n`);
          failed.push({ node, err });
          break;
        }
        await pause(1000);
        if (stop) return 130;
      }
    }
    if (!failed.length) return 0;
    io.err(`There are pending nodes to be drained:\n${failed.map((f) => ` ${f.node}\n`).join('')}${failed.map((f) => f.err).join('\n')}\n`);
    return 1;
  }

  /**
   * kubectl drain on the platform for an identity that is not a cluster
   * administrator (and with --disable-eviction), printed as it goes. The tab's kubectl gives
   * its output only when it ends, and it runs one at a time: a drain that
   * waited for a disruption budget printed nothing for minutes, held up every
   * other kubectl call of the tab, and Ctrl+C did not stop it (persona round
   * 24.12.2026). So the node is cordoned first (kubectl drain prints the same
   * line), and the real `kubectl drain` then runs in rounds of 5 s, as many
   * as the learner's --timeout allows (none: until it is done, as kubectl's
   * default 0s): each round's new lines are printed at once, the retries of
   * refused evictions every round as kubectl prints them every 5 s, a pod that
   * an earlier round evicted is reported evicted once it is gone, and Ctrl+C
   * ends the command at once. A round's own timeout messages are dropped unless
   * the learner's timeout ran out.
   */
  private async kubectlDrainRounds(args: string[], io: ShellIO): Promise<number> {
    const ti = args.findIndex((a) => a === '--timeout' || a.startsWith('--timeout='));
    const raw = ti < 0 ? '0s' : args[ti] === '--timeout' ? args[ti + 1] ?? '' : args[ti].slice(10);
    const limitMs = waitTimeoutMs(raw);
    if (limitMs === undefined) { io.err(`error: invalid argument "${raw}" for "--timeout" flag: time: invalid duration "${raw}"\n`); return 1; }
    const base = ti < 0 ? args : args.filter((_, i) => i !== ti && !(args[ti] === '--timeout' && i === ti + 1));
    const valued = new Set(['-n', '--namespace', '--selector', '-l', '--pod-selector', '--grace-period', '--skip-wait-for-delete-timeout', '--chunk-size', '-o', '--output']);
    const nodes = base.slice(1).filter((a, i) => !a.startsWith('-') && !valued.has(base[i]));
    const run = async (extra: string[]) => {
      const r = await this.tab.kubectl([...extra, ...this.asArgs()]);
      return { code: r.code, out: this.tidy(r.stdout, args), err: this.tidy(r.stderr, args) };
    };
    if (nodes.length) {
      const c = await run(['cordon', ...nodes, ...base.filter((a, i) => a === '--selector' || a === '-l' || base[i - 1] === '--selector' || base[i - 1] === '-l')]);
      if (c.out) io.out(c.out);
      if (c.code !== 0) { if (c.err) io.err(c.err); return c.code; }
    }
    const printed = new Set<string>();
    const pending = new Map<string, string>();
    const end = limitMs === 0 ? Infinity : Date.now() + limitMs;
    const reportGone = async () => {
      for (const [name, ns] of [...pending]) {
        if (await this.tab.client.getOr(`/api/v1/namespaces/${ns}/pods/${name}`)) continue;
        pending.delete(name);
        const line = `pod/${name} evicted`;
        if (!printed.has(line)) { printed.add(line); io.out(`${line}\n`); }
      }
    };
    // Ctrl+C ends the command at once, as SIGINT ends kubectl; a round already running finishes unseen.
    const interrupted = new Promise<null>((resolve) => {
      if (io.signal.aborted) resolve(null);
      else io.signal.addEventListener('abort', () => resolve(null), { once: true });
    });
    for (;;) {
      const left = end - Date.now();
      const round = Math.max(1, Math.min(5, Math.ceil(left / 1000)));
      const r = await Promise.race([run([...base, `--timeout=${round}s`]), interrupted]);
      if (!r) return 130;
      const [out, rest] = drainOrder(r.out, r.err);
      const timedOut = r.code !== 0 && /global timeout reached|drain did not complete within|context deadline exceeded/.test(r.err);
      const last = r.code === 0 || !timedOut || Date.now() >= end || io.signal.aborted;
      let text = '';
      for (const line of out.split('\n').filter(Boolean)) {
        if (/^node\/\S+ already cordoned$/.test(line) && nodes.length) continue;
        const evicting = /^evicting pod (\S+)\/(\S+)$/.exec(line);
        if (evicting) pending.set(evicting[2], evicting[1]);
        const evicted = /^pod\/(\S+) evicted$/.exec(line);
        if (evicted) pending.delete(evicted[1]);
        if (/^error when evicting /.test(line)) { text += `${line}\n`; continue; }
        if (printed.has(line)) continue;
        printed.add(line);
        text += `${line}\n`;
      }
      if (r.code === 0) await reportGone();
      if (text) io.out(text);
      if (last) {
        if (io.signal.aborted) return 130;
        if (rest && !(r.code === 0 && !rest.trim())) io.err(timedOut ? rest.replaceAll(`global timeout reached: ${goDuration(round * 1000)}`, `global timeout reached: ${goDuration(limitMs)}`).replaceAll(`within ${goDuration(round * 1000)}`, `within ${goDuration(limitMs)}`) : rest);
        return r.code;
      }
      await reportGone();
    }
  }

  /**
   * kubectl wait: kubectl's own wait holds the one in-process kubectl for as
   * long as it waits, and the emulators' kubectl calls (Helm applying the very
   * release the learner waits for) queue behind it until the timeout. The
   * condition is checked with `--timeout=0s`, which kubectl reads as «check
   * once», every second until it holds or the learner's --timeout (kubectl's
   * default 30s) runs out; the output is that of the last check.
   */
  private async kubectlWait(args: string[], io: ShellIO, target?: ClusterEndpoint): Promise<number> {
    const ti = args.findIndex((a) => a === '--timeout' || a.startsWith('--timeout='));
    const raw = ti < 0 ? '30s' : args[ti] === '--timeout' ? args[ti + 1] ?? '' : args[ti].slice(10);
    const timeoutMs = waitTimeoutMs(raw);
    if (timeoutMs === undefined) { io.err(`error: invalid argument "${raw}" for "--timeout" flag: time: invalid duration "${raw}"\n`); return 1; }
    const once = [...(ti < 0 ? args : args.filter((_, i) => i !== ti && !(args[ti] === '--timeout' && i === ti + 1))), '--timeout=0s'];
    const end = Date.now() + timeoutMs;
    for (;;) {
      const r = target ? await target.kubectl(once) : await this.tab.kubectl([...once, ...this.asArgs(once)]);
      // kubectl 1.37 says «condition not met» for a check with --timeout=0s.
      const timedOut = r.code !== 0 && /timed out waiting for the condition|condition not met/.test(r.stderr);
      if (!timedOut || Date.now() >= end || io.signal.aborted) {
        io.out(this.tidy(r.stdout, args));
        // The learner waited with a timeout: kubectl reports that as a timeout.
        const err = this.tidy(r.stderr.replace(/^error: condition not met for (.*)$/m, 'error: timed out waiting for the condition on $1'), args);
        if (err) io.err(err);
        return io.signal.aborted && timedOut ? 130 : r.code;
      }
      await sleep(Math.min(1000, Math.max(0, end - Date.now())), io.signal);
    }
  }

  /**
   * kubectl get -w: kubectl's own watch would hold the one in-process kubectl,
   * so the table is read again every 1.5 s and a row is printed when its
   * object changed, as kubectl prints a watch event. A row whose only change
   * is the growing AGE is the same object, and is not printed again.
   */
  private async kubectlWatch(args: string[], only: boolean, io: ShellIO, target?: ClusterEndpoint): Promise<number> {
    const seen = new Map<string, string>();
    let first = true;
    const wide = args.includes('-A') || args.includes('--all-namespaces');
    // The AGE column's value, wherever it is: 5s, 2m30s, 3h, 12d...
    const same = (row: string) => row.replace(/(^|\s)\d+(?:d\d+h|h\d+m|m\d+s|[smhd])(?=\s|$)/g, '$1~').replace(/\s+/g, ' ').trim();
    while (!io.signal.aborted) {
      const r = target ? await target.kubectl(args) : await this.tab.kubectl([...args, ...this.asArgs(args)]);
      if (r.code !== 0) {
        io.err(this.tidy(r.stderr || r.stdout, args));
        return r.code;
      }
      const lines = r.stdout.replace(/\n$/, '').split('\n');
      const [head, ...rows] = lines;
      if (first && !only && head) io.out(`${head}\n`);
      const now = new Map<string, string>();
      for (const row of rows) {
        const k = row.split(/\s+/).slice(0, wide ? 2 : 1).join(' ');
        now.set(k, same(row));
        if (seen.get(k) !== same(row) && (!first || !only)) io.out(`${row}\n`);
      }
      seen.clear();
      for (const [k, v] of now) seen.set(k, v);
      first = false;
      await sleep(1500, io.signal);
    }
    return 130;
  }

  private async watch(args: string[], io: ShellIO): Promise<number> {
    let every = 2;
    let i = 0;
    while (i < args.length && args[i].startsWith('-')) {
      if (args[i] === '-n') every = Math.max(1, Number(args[++i]) || 2);
      i++;
    }
    const line = args.slice(i).map((a) => (/\s/.test(a) ? `'${a}'` : a)).join(' ');
    if (!line || /^watch\b/.test(line)) {
      io.err('usage: watch [-n SEC] <command>\n');
      return 2;
    }
    while (!io.signal.aborted) {
      let buf = '';
      const cap: ShellIO = { ...io, out: (s) => { buf += s; }, err: (s) => { buf += s; }, clear: () => {} };
      const stages = splitPipes(line);
      await this.one(this.split(stages[0]), cap);
      for (const st of stages.slice(1)) buf = filter(this.split(st), buf) ?? buf;
      if (io.signal.aborted) break;
      io.clear();
      const clock = new Date().toLocaleTimeString();
      let head = `Every ${every.toFixed(1)}s: ${line}`;
      const room = Math.max(10, io.cols - clock.length - 2);
      if (head.length > room) head = `${head.slice(0, room - 1)}…`;
      io.out(`${DIM}${head}${' '.repeat(Math.max(1, io.cols - head.length - clock.length))}${clock}${OFF}\n\n`);
      io.out(buf.replace(/\n$/, '').split('\n').slice(0, Math.max(1, io.rows - 3)).map((r) => cut(r, io.cols)).join('\n') + '\n');
      await sleep(every * 1000, io.signal);
    }
    return 130;
  }

  /** kubectl exec <pod> -- psql: the API decides whether the identity may exec, then psql opens on the pod's cluster. */
  private async kubectlExec(args: string[], dash: number, io: ShellIO): Promise<number> {
    const ns = this.nsOf(args.slice(0, dash));
    const before = args.slice(1, dash);
    const pod = before.find((a, i) => !a.startsWith('-') && !['-n', '--namespace', '-c', '--container'].includes(before[i - 1] ?? '')) ?? '';
    if (!(await this.allowed({ verb: 'create', resource: 'pods', subresource: 'exec', namespace: ns, name: pod }))) {
      io.err(`Error from server (Forbidden): pods "${pod}" is forbidden: User "${this.identity().user}" cannot create resource "pods/exec" in API group "" in the namespace "${ns}"\n`);
      return 1;
    }
    // Keycloak's admin CLI inside the Keycloak pod (golden 09): kcadm.sh over the tab's realm model.
    if (/(^|\/)kcadm\.sh$/.test(args[dash + 1] ?? '') && ns === 'cozy-keycloak' && /^keycloak-\d+$/.test(pod)) {
      if (!(await this.tab.client.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`))) { io.err(`Error from server (NotFound): pods "${pod}" not found\n`); return 1; }
      const { kcadm } = await import('./keycloak');
      const r = kcadm(args.slice(dash + 2), this.identity().user);
      io.out(r.out);
      if (r.err) io.err(r.err);
      return r.code;
    }
    if (args[dash + 1] !== 'psql') {
      io.err(`error: ${t(bi('в подах этой платформы не работают контейнеры; приглашение открывает только `-- psql` (к Postgres кластера этого пода)', 'the pods of this platform run no containers; only `-- psql` opens a prompt (on the Postgres of the pod\'s cluster)'))}\n`);
      return 1;
    }
    const p = await this.tab.kubectl(['get', 'pod', pod, '-n', ns, '-o', 'jsonpath={.metadata.labels.cnpg\\.io/cluster}']);
    if (p.code !== 0 || !p.stdout.trim()) {
      io.err(p.stderr || `error: pod ${pod} is not an instance of a Postgres cluster\n`);
      return 1;
    }
    // psql's own flags after `--`: -d names the database, -c runs one command and exits, -t drops the header and the
    // row count, -A prints the columns unaligned with «|». Before, any arguments opened the prompt, and
    // `psql -d shop -Atc 'SELECT …'` left the learner at a psql prompt (persona round 29.12.2026, p31 Arvid).
    let db = 'postgres', command: string | undefined, tuples = false, unaligned = false;
    const rest = args.slice(dash + 2);
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '-d' || a === '--dbname') db = rest[++i] ?? db;
      else if (a.startsWith('--dbname=')) db = a.slice(9);
      else if (a === '-c' || a === '--command') command = rest[++i] ?? '';
      else if (a.startsWith('--command=')) command = a.slice(10);
      else if (a === '--tuples-only') tuples = true;
      else if (a === '--no-align') unaligned = true;
      else if (/^-[AtqXc]+$/.test(a)) {
        if (a.includes('t')) tuples = true;
        if (a.includes('A')) unaligned = true;
        if (a.endsWith('c')) command = rest[++i] ?? '';
      } else if (!a.startsWith('-')) db = a;
    }
    const cluster = `${ns}/${p.stdout.trim()}`;
    if (command === undefined) {
      await this.open(cluster, 'postgres', db, '/var/run/postgresql', io);
      return 0;
    }
    const r = await psqlSession(cluster, 'postgres', db, '/var/run/postgresql').line(/;\s*$/.test(command) || command.trim().startsWith('\\') ? command : `${command};`);
    if (/^ERROR:/m.test(r.out)) { io.err(r.out); return 1; }
    io.out(psqlLayout(r.out, tuples, unaligned));
    return 0;
  }

  private async psql(args: string[], io: ShellIO, env: Record<string, string> = {}): Promise<number> {
    let host = env.PGHOST ?? '';
    let port = 5432;
    // libpq: PGUSER, else the name of the operating-system user (the identity's name before @).
    let user = env.PGUSER ?? (this.o.trustDatabaseOwner ? 'app' : this.identity().user.split('@')[0]);
    let db = env.PGDATABASE ?? '';
    let password: string | undefined = env.PGPASSWORD;
    let command: string | undefined;
    let sslmode = env.PGSSLMODE;
    // libpq connection strings: 'host=… user=… dbname=… sslmode=…' as one argument or several words.
    const conninfo = (word: string) => {
      for (const kv of word.trim().split(/\s+/)) {
        const m = /^([a-z_]+)=(.*)$/.exec(kv);
        if (!m) return false;
        const [, k, v] = m;
        if (k === 'host' || k === 'hostaddr') host = v; else if (k === 'port') port = Number(v); else if (k === 'user') user = v;
        else if (k === 'dbname') db = v; else if (k === 'password') password = v; else if (k === 'sslmode') sslmode = v;
      }
      return true;
    };
    for (let i = 0; i < args.length; i++) {
      if (!args[i].startsWith('-') && !args[i].includes('://') && /^[a-z_]+=/.test(args[i]) && conninfo(args[i])) continue;
      const uri = /^postgres(?:ql)?:\/\/(?:([^:@/]+)(?::([^@/]*))?@)?([^:/?]+)(?::\d+)?(?:\/([^?]*))?/.exec(args[i]);
      if (uri) {
        sslmode = /[?&]sslmode=([a-z-]+)/.exec(args[i])?.[1] ?? sslmode;
        if (uri[1]) user = decodeURIComponent(uri[1]);
        if (uri[2] !== undefined) password = decodeURIComponent(uri[2]);
        host = uri[3];
        port = Number(new URL(args[i]).port || 5432);
        if (uri[4]) db = decodeURIComponent(uri[4]);
      } else if (args[i] === '-h' || args[i] === '--host') host = args[++i] ?? '';
      else if (args[i] === '-p' || args[i] === '--port') port = Number(args[++i]);
      else if (args[i].startsWith('--port=')) port = Number(args[i].slice(7));
      else if (args[i] === '-U' || args[i] === '--username') user = args[++i] ?? user;
      else if (args[i] === '-d' || args[i] === '--dbname') db = args[++i] ?? db;
      else if (args[i] === '-c' || args[i] === '--command') command = args[++i] ?? '';
      else if (args[i].startsWith('--command=')) command = args[i].slice(10);
      else if (args[i].startsWith('--username=')) user = args[i].slice(11);
      else if (args[i].startsWith('--host=')) host = args[i].slice(7);
      else if (!args[i].startsWith('-')) db = args[i];
    }
    if (!host) {
      io.err('psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n' + `(${t(bi('укажите сервис кластера ключом -h, например psql -h postgres-orders-rw.tenant-academy app', 'give the service of a cluster with -h, e.g. psql -h postgres-orders-rw.tenant-academy app'))})\n`);
      return 2;
    }
    const external = resolveName(host);
    const tcp = external ? findRoute(host, external, port)?.tcp : undefined;
    // An address of the pool that nothing serves any more (the external Service of a database was deleted) is not
    // announced by MetalLB in L2 mode, so the client gets no answer at all, as curl does in net/curl.ts.
    if (external && /^\d+\.\d+\.\d+\.\d+$/.test(host) && external.startsWith('192.168.100.') /* net/controller.ts POOL */ && !allRoutes().some((r) => r.ip === external)) {
      io.err(`psql: error: connection to server at "${host}", port ${port} failed: Connection timed out\n\tIs the server running on that host and accepting TCP/IP connections?\n`);
      return 2;
    }
    if ((external && tcp?.protocol !== 'postgres') || port !== 5432) {
      io.err(`psql: error: connection to server at "${host}" (${external ?? host}), port ${port} failed: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?\n`);
      return 2;
    }
    const [svcPart, nsPart] = host.split('.');
    const svc = tcp?.service ?? svcPart;
    // A bare Service name resolves in the namespace of the tenant the identity works in, as from a pod there (DNS search path).
    const ns = tcp?.ns ?? nsPart ?? this.identity().groups.find((g) => /^tenant-.*-(super-admin|admin|view|use)$/.test(g))?.replace(/-(super-admin|admin|view|use)$/, '') ?? 'tenant-root';
    const service = await this.tab.client.getOr(`/api/v1/namespaces/${ns}/services/${svc}`);
    if (tcp && (service?.metadata?.deletionTimestamp || service?.spec?.type !== 'LoadBalancer' || !service?.status?.loadBalancer?.ingress?.some((entry: { ip?: string }) => entry.ip === external))) {
      io.err(`psql: error: connection to server at "${host}" (${external}), port ${port} failed: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?\n`);
      return 2;
    }
    const cluster = service?.spec?.selector?.['cnpg.io/cluster'] ?? svc.replace(/-(rw|ro|r|external-write)$/, '');
    const c = await this.tab.kubectl(['get', 'clusters.postgresql.cnpg.io', cluster, '-n', ns, '-o', 'jsonpath={.status.readyInstances}']);
    if (c.code !== 0) {
      io.err(`psql: error: could not translate host name "${host}" to address: Name or service not known\n`);
      return 2;
    }
    const ip = external || (await this.tab.kubectl(['get', 'svc', svc, '-n', ns, '-o', 'jsonpath={.spec.clusterIP}'])).stdout.trim() || '10.96.0.10';
    if (!Number(c.stdout)) {
      io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?\n`);
      return 2;
    }
    // A user of the application's `users` is a managed role whose password lives in its account
    // (the credentials API). Every other name is refused as PostgreSQL refuses it under
    // scram-sha-256: the password is asked first, and an unknown role fails the same way as a
    // wrong password, so the answer does not tell which roles exist. The one exception is the
    // database owner `app`, which the tab lets in without a password (the lab text says so).
    // Cozystack v1.8.0 postgres/templates/db.yaml: with tls.required (on by default when external is true)
    // pg_hba is `hostssl all all all scram-sha-256` then `host all all all reject`, for every network client,
    // pods of the tenant included (values.yaml, tls.required). libpq's default sslmode=prefer uses TLS.
    const hrValues = (await this.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${cluster}`))?.spec?.values ?? {};
    const tlsRequired = hrValues.tls?.required ?? !!hrValues.external;
    const tls = sslmode !== 'disable';
    const appName = cluster.replace(/^postgres-/, '');
    const clientIp = tcp ? '192.168.100.1' : '10.244.0.1';
    if (tlsRequired && !tls) {
      const refusal = `FATAL:  pg_hba.conf rejects connection for host "${clientIp}", user "${user}", database "${db || user}", no encryption`;
      recordConnection({ ns, app: appName, kind: 'Postgres', user, result: refusal, tls, address: host });
      io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: ${refusal}\n`);
      return 2;
    }
    const template = await this.tab.client.getOr(`/apis/cozystack.io/v1alpha1/namespaces/${ns}/credentialtemplates/${cluster}.${accountName(user)}`);
    const managed = !!template || wasManagedAccount(ns, cluster, user);
    // libpq reads a password it was not given from ~/.pgpass: host:port:database:username:password, * matches anything.
    // An empty one counts as not given (connectOptions2: pgpass NULL or ""), so `export PGPASSWORD=` leaves the file in use.
    if (password === '') password = undefined;
    password ??= pgpass(this.files()['.pgpass'], host, port, db || user, user);
    if (user === 'app' && !managed && !this.o.trustDatabaseOwner) {
      // CloudNativePG's default pg_hba rule `host all all all scram-sha-256` (postgresql_conf, 1.30): the owner `app`
      // signs in with the password CloudNativePG keeps in the Secret <cluster>-app, which a tenant's roles do not
      // read (cozystack-basics clusterroles.yaml). A restored cluster keeps the roles of its source (physical copy).
      if (password === undefined) {
        if (this.oneLine || !(io.keys ?? io.onKey)) {
          recordConnection({ ns, app: cluster.replace(/^postgres-/, ''), kind: 'Postgres', user, result: 'fe_sendauth: no password supplied' });
          io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: fe_sendauth: no password supplied\n`);
          return 2;
        }
        io.out(`Password for user ${user}: `);
        const typed = await this.readSecret(io);
        io.out('\n');
        if (typed === null) return 130;
        password = typed;
      }
      if (!(await ownerPasswords(this.tab, ns, cluster)).includes(password)) {
        const error = `FATAL:  password authentication failed for user "${user}"`;
        recordConnection({ ns, app: cluster.replace(/^postgres-/, ''), kind: 'Postgres', user, result: error, tls, address: host });
        io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: ${error}\n`);
        return 2;
      }
    } else if (user !== 'app' || managed) {
      if (password === undefined) {
        if (this.oneLine || !(io.keys ?? io.onKey)) {
          recordConnection({ ns, app: cluster.replace(/^postgres-/, ''), kind: 'Postgres', user, result: 'fe_sendauth: no password supplied' });
          io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: fe_sendauth: no password supplied\n`);
          return 2;
        }
        io.out(`Password for user ${user}: `);
        const typed = await this.readSecret(io);
        io.out('\n');
        if (typed === null) return 130;
        password = typed;
      }
      const error = `FATAL:  password authentication failed for user "${user}"`;
      if (!(await checkPassword(this.tab.client, { ns, app: cluster.replace(/^postgres-/, ''), kind: 'Postgres', user, password: password ?? '', error, tls, address: host }))) {
        io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: FATAL:  password authentication failed for user "${user}"\n`);
        return 2;
      }
    }
    const database = db || user;
    const app = cluster.replace(/^postgres-/, '');
    // Cozystack postgres/templates/init-script.yaml: each declared database gets
    // <db>_admin/<db>_readonly roles and per-schema grants; CONNECT stays with
    // PUBLIC, so an unlisted user connects and is refused on the tables.
    const values = (await this.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${cluster}`))?.spec?.values ?? {};
    const declared = !!values.databases?.[database];
    if (!declared && !['app', 'postgres'].includes(database)) {
      io.err(`psql: error: connection to server at "${host}" (${ip}), port 5432 failed: FATAL:  database "${database}" does not exist\n`);
      return 2;
    }
    // A user of the application works with its own rights in whichever database it signs in to
    // (the owner's database app included), so its role must exist before the session starts.
    const ownRole = user !== 'app' && user !== 'postgres' && (declared || !!values.users?.[user]);
    if (declared || ownRole) await configurePostgres(`${ns}/${cluster}`, values);
    if (user === 'app' && !managed) recordConnection({ ns, app, kind: 'Postgres', user, result: 'ok', tls, address: host });
    if (command !== undefined) {
      // psql -c: one command, its result, and psql exits with 1 when the server returned an error.
      const session = psqlSession(`${ns}/${cluster}`, user, database, host, ownRole);
      const r = await session.line(/;\s*$/.test(command) || command.trim().startsWith('\\') ? command : `${command};`);
      if (/^ERROR:/m.test(r.out)) { io.err(r.out); return 1; }
      io.out(r.out);
      return 0;
    }
    // psql prints the TLS parameters of the session after its banner (shown when the learner chose an sslmode).
    await this.open(`${ns}/${cluster}`, user, database, host, io, ownRole, tls && !!sslmode);
    return 0;
  }

  /** A line typed without echo (a password prompt); null on Ctrl+C. */
  private readSecret(io: ShellIO): Promise<string | null> {
    const listen = (io.keys ?? io.onKey)!;
    return new Promise((resolve) => {
      let buf = '';
      const stop = listen((d: string) => {
        // A pasted password may come wrapped in the terminal's bracketed-paste marks.
        for (const ch of d.replace(/\x1b\[20[01]~/g, '')) {
          if (ch === '\r' || ch === '\n') { stop(); resolve(buf); return; }
          if (ch === '\x03') { stop(); resolve(null); return; }
          if (ch === '\x7f' || ch === '\b') buf = buf.slice(0, -1);
          else if (ch >= ' ') buf += ch;
        }
      });
      io.signal.addEventListener('abort', () => { stop(); resolve(null); }, { once: true });
    });
  }

  private async open(cluster: string, user: string, db: string, host: string, io: ShellIO, managed = false, ssl = false) {
    this.session = psqlSession(cluster, user, db, host, managed);
    io.out(`psql (18.1, server ${await serverVersion(this.tab, cluster)})\n${ssl ? 'SSL connection (protocol: TLSv1.3, cipher: TLS_AES_256_GCM_SHA384, compression: off, ALPN: postgresql)\n' : ''}Type "help" for help.\n\n`);
  }

  /** A nano-like full-screen editor on a home file (the gitops lab's editor); raw keys only, so not in the one-line Sandbox terminal. */
  /** sed on files of the home directory; -i writes the result back (a pipe goes through sedFilter). */
  private sed(args: string[], io: ShellIO): number {
    try {
      const a = sedArgs(args);
      if (!a.files.length) { io.err(`sed: no input files ${t(bi('(передайте sed вывод команды через конвейер или назовите файл)', '(pipe a command into sed, or name a file)'))}\n`); return 1; }
      for (const name of a.files) {
        const path = workspace.path(name);
        const text = this.files()[path];
        if (text === undefined) { io.err(`sed: can't read ${name}: No such file or directory\n`); return 2; }
        const result = sed(a.scripts, text, a);
        if (a.inPlace) this.files()[path] = result;
        else io.out(result);
      }
      return 0;
    } catch (e) {
      io.err(`${(e as Error).message}\n`);
      return 1;
    }
  }

  private async edit(cmd: string, args: string[], io: ShellIO): Promise<number> {
    const arg = args.find((a) => !a.startsWith('-'));
    const f = arg ? workspace.path(arg) : undefined;
    if (!f) { io.err(`usage: ${cmd} <file>\n`); return 1; }
    const listen = io.keys ?? io.onKey;
    if (!listen || this.oneLine) { io.err(`${cmd}: ${t(bi('в этом терминале полноэкранный редактор не запускается', 'this terminal cannot run a full-screen editor'))}\n`); return 1; }
    const files = this.files();
    const ed = new Editor(files[f] ?? '', f, io.cols, io.rows, files[f] === undefined);
    // GNU nano 8 starts with autoindent off (`set autoindent` turns it on), so
    // Enter starts the new line at its first column (final pass, 18.12.2026).
    ed.autoIndent = false;
    io.out('\x1b[?1049h\x1b[2J');
    io.out(ed.render());
    return new Promise<number>((resolve) => {
      const finish = () => { stop(); io.out('\x1b[2J\x1b[H\x1b[?1049l'); resolve(0); };
      const stop = listen((data) => {
        ed.cols = io.cols;
        ed.rows = io.rows;
        const r = ed.feed(data, (text) => { files[f] = text; });
        if (r) finish();
        else io.out(ed.render());
      });
      io.signal.addEventListener('abort', finish, { once: true });
    });
  }

  /** virtctl console: RBAC of subresources.kubevirt.io, the VMI's phase, then the guest's serial line on raw keys. */
  private async virtctl(args: string[], io: ShellIO): Promise<number> {
    const [sub, ...rest] = args;
    if (sub === 'version') {
      io.out('Client Version: version.Info{GitVersion:"v1.9.0", GoVersion:"go1.24.4", Compiler:"gc", Platform:"linux/amd64"}\nServer Version: version.Info{GitVersion:"v1.9.0", GoVersion:"go1.24.4", Compiler:"gc", Platform:"linux/amd64"}\n');
      return 0;
    }
    if (sub === 'start' || sub === 'stop' || sub === 'restart') return this.virtctlPower(sub, rest, io);
    if (sub !== 'console') {
      io.err(`virtctl ${sub ?? ''}: ${t(bi('здесь работают только virtctl console, start, stop и restart (список команд — help)', 'only virtctl console, start, stop and restart work in this platform (type help)'))}\n`);
      return 1;
    }
    const ns = this.nsOf(rest);
    const name = rest.find((a, i) => !a.startsWith('-') && !['-n', '--namespace'].includes(rest[i - 1] ?? '')) ?? '';
    if (!name) {
      io.err('argument validation failed\nUsage: virtctl console (VMI)\n');
      return 1;
    }
    if (!(await this.allowed({ verb: 'get', group: 'subresources.kubevirt.io', resource: 'virtualmachineinstances', subresource: 'console', namespace: ns, name }))) {
      io.err(`Can't access VMI ${name}: virtualmachineinstances.subresources.kubevirt.io "${name}" is forbidden: User "${this.identity().user}" cannot get resource "virtualmachineinstances/console" in API group "subresources.kubevirt.io" in the namespace "${ns}"\n`);
      return 1;
    }
    const vmi = await this.tab.client.getOr(`/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachineinstances/${name}`);
    if (!vmi) {
      io.err(`Can't access VMI ${name}: virtualmachineinstance.kubevirt.io "${name}" not found\n`);
      return 1;
    }
    if (vmi.status?.phase !== 'Running') {
      io.err(`Can't access VMI ${name}: Internal error occurred: Unable to connect to VM because phase is ${vmi.status?.phase ?? 'Pending'} instead of Running\n`);
      return 1;
    }
    const session = remember(this.record.vmSessions, { ns, vm: name, loggedIn: false, at: this.record.clock() });
    const g = await openVmConsole(this.tab, vmi, (user) => {
      session.loggedIn = true;
      session.user = user;
    });
    const outputStop = g.onOutput(text => io.out(text));
    io.out(g.start());
    await new Promise<void>((resolve) => {
      const listen = io.keys ?? io.onKey ?? (() => () => {});
      let stop = () => {};
      let stopClosed = () => {};
      const finish = () => {
        stop(); stopClosed();
        io.signal.removeEventListener('abort', finish);
        resolve();
      };
      stop = listen((d) => {
        const out = g.key(d);
        if (out) io.out(out);
        if (g.done) finish();
      });
      stopClosed = g.onClose(finish);
      io.signal.addEventListener('abort', finish, { once: true });
      if (io.signal.aborted || g.done) finish();
    });
    outputStop();
    g.close();
    return 0;
  }

  /**
   * GNU coreutils sleep: each operand is a number (fractions allowed) with an optional
   * suffix s, m, h or d, and sleep waits for their sum. The terminal caps the wait at
   * ten minutes; Ctrl+C ends it with 130, as SIGINT ends sleep.
   */
  private async sleepCmd(args: string[], io: ShellIO): Promise<number> {
    if (!args.length) { io.err("sleep: missing operand\nTry 'sleep --help' for more information.\n"); return 1; }
    let seconds = 0;
    for (const a of args) {
      const m = /^(\d+(?:\.\d*)?|\.\d+)([smhd]?)$/.exec(a);
      if (!m) { io.err(`sleep: invalid time interval '${a}'\nTry 'sleep --help' for more information.\n`); return 1; }
      seconds += Number(m[1]) * { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2] as '' | 's' | 'm' | 'h' | 'd'];
    }
    await sleep(Math.min(seconds, SLEEP_CAP_S) * 1000, io.signal);
    return io.signal.aborted ? 130 : 0;
  }

  /**
   * virtctl start|stop|restart <vm>: the PUT on subresources.kubevirt.io that virt-api
   * handles (KubeVirt v1.9.0 pkg/virt-api/rest/subresource.go). The tenant roles of
   * Cozystack v1.8.0 grant `update` on virtualmachines/start, stop and restart from the
   * use level up (cozystack-basics clusterroles.yaml). start sets runStrategy Always on a
   * halted machine, stop sets Halted (the VM controller then deletes the instance), and
   * restart deletes the running instance, so the controller boots a new one from the
   * current template: a changed disk order or a pending RestartRequired takes effect.
   */
  private async virtctlPower(sub: 'start' | 'stop' | 'restart', rest: string[], io: ShellIO): Promise<number> {
    const ns = this.nsOf(rest);
    const name = rest.find((a, i) => !a.startsWith('-') && !['-n', '--namespace'].includes(rest[i - 1] ?? '')) ?? '';
    const verb = { start: 'starting', stop: 'stopping', restart: 'restarting' }[sub];
    const fail = (why: string) => { io.err(`Error ${verb} VirtualMachine ${why}\n`); return 1; };
    if (!name) { io.err(`argument validation failed\nUsage: virtctl ${sub} (VM)\n`); return 1; }
    if (!(await this.allowed({ verb: 'update', group: 'subresources.kubevirt.io', resource: 'virtualmachines', subresource: sub, namespace: ns, name }))) {
      return fail(`virtualmachines.subresources.kubevirt.io "${name}" is forbidden: User "${this.identity().user}" cannot update resource "virtualmachines/${sub}" in API group "subresources.kubevirt.io" in the namespace "${ns}"`);
    }
    const vmPath = `/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachines/${name}`;
    const vmiPath = `/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachineinstances/${name}`;
    const vm = await this.tab.client.getOr(vmPath);
    if (!vm) return fail(`virtualmachine.kubevirt.io "${name}" not found`);
    const strategy: string = vm.spec?.runStrategy ?? (vm.spec?.running === false ? 'Halted' : 'Always');
    const vmi = await this.tab.client.getOr(vmiPath);
    const live = !!vmi && !vmi.metadata?.deletionTimestamp && !['Failed', 'Succeeded'].includes(vmi.status?.phase);
    const conflict = (why: string) => fail(`Operation cannot be fulfilled on virtualmachine.kubevirt.io "${name}": ${why}`);
    if (sub === 'start') {
      if (live) return conflict('VM is already running');
      if (strategy !== 'Always') await this.tab.client.merge(vmPath, { spec: { runStrategy: 'Always', running: null } });
    } else if (sub === 'stop') {
      if (strategy === 'Halted' && !live) return conflict('VM is not running');
      await this.tab.client.merge(vmPath, { spec: { runStrategy: 'Halted', running: null } });
    } else {
      if (strategy === 'Halted') return conflict('Halted does not support manual restart requests');
      if (!live) return conflict('VM is not running');
      await this.tab.client.merge(vmiPath, { metadata: { finalizers: null } }).catch(() => {});
      await this.tab.client.del(vmiPath).catch(() => {});
    }
    io.out(`VM ${name} was scheduled to ${sub}\n`);
    return 0;
  }

  private async node(args: string[], io: ShellIO): Promise<number> {
    const [action, name] = args;
    if (action === 'fail' && name && /^srv[1-3]$/.test(name)) {
      this.tab.nodes.fail(name);
      io.out(`${t(bi(`${name}: сервер выключен и больше не сообщает, что работает. Kubernetes пометит узел NotReady меньше чем через минуту после последнего сигнала.`, `${name}: powered off, it no longer sends heartbeats. Kubernetes marks the node NotReady in less than a minute after the last one.`))}\n`);
      return 0;
    }
    if (action === 'recover' && name && /^srv[1-3]$/.test(name)) {
      await this.tab.nodes.recover(name);
      io.out(`${t(bi(`${name}: сервер включён и снова отвечает.`, `${name}: powered on, it answers again.`))}\n`);
      return 0;
    }
    io.err(`${t(bi('как пользоваться: node fail|recover <srv1|srv2|srv3>', 'usage: node fail|recover <srv1|srv2|srv3>'))}\n`);
    return 2;
  }

  async facts(): Promise<Facts> {
    return { schema: 'dt.facts/v1', env: { kind: 'vm', machine: this.id, kernel: 'kube.wasm', at: new Date().toISOString() }, user: { name: 'learner', uid: 1000, gid: 1000 }, cwd: '~', hostname: 'cozystack', vars: {}, procs: [], files: {}, term: {} };
  }
  async snapshot(): Promise<unknown> {
    return null;
  }
  async restore(): Promise<void> {}
  on(): () => void {
    return () => {};
  }
  dispose(): void {}
}

/**
 * kubectl drain writes to two streams, and the tab gets each one whole once
 * the command ends. Its lines are put back in the order kubectl printed them:
 * the warning about DaemonSet pods right after the node is cordoned, and each
 * refused eviction ("will retry after 5s") before the line saying its pod
 * was evicted. Returns the merged output and the stderr lines left over.
 */
/** A kubectl --timeout value (Go duration, or a bare number of seconds) in ms; 0 checks once, negative waits a week. */
/**
 * A duration as Go's time.Duration.String prints it, the form kubectl's messages carry:
 * `--timeout=60s` gives «global timeout reached: 1m0s» (golden stand-luks-2026-12-24/05:62; r04 m8-10/11).
 */
export function goDuration(ms: number): string {
  if (ms === 0) return '0s';
  if (ms < 1000) return `${ms}ms`;
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000), sec = (ms % 60_000) / 1000;
  const s = `${Number.isInteger(sec) ? sec : String(Number(sec.toFixed(9)))}s`;
  return h ? `${h}h${m}m${s}` : m ? `${m}m${s}` : s;
}

export function waitTimeoutMs(raw: string): number | undefined {
  if (/^-?\d+$/.test(raw)) { const n = Number(raw); return n < 0 ? 7 * 86400_000 : n * 1000; }
  const m = /^(-)?((?:\d+(?:\.\d+)?(?:ms|s|m|h))+)$/.exec(raw);
  if (!m) return undefined;
  let ms = 0;
  for (const [, n, u] of m[2].matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h)/g)) ms += Number(n) * { ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[u as 'ms' | 's' | 'm' | 'h'];
  return m[1] ? 7 * 86400_000 : ms;
}

export function drainOrder(stdout: string, stderr: string): [string, string] {
  const out = stdout.replace(/\n$/, '').split('\n').filter((l, i, a) => l || i < a.length - 1);
  const rest: string[] = [];
  const warnings: string[] = [];
  const retries = new Map<string, string[]>();
  for (const l of stderr.replace(/\n$/, '').split('\n')) {
    if (!l) continue;
    const retry = /^error when evicting pods\/"([^"]+)"/.exec(l);
    if (retry) retries.set(retry[1], [...(retries.get(retry[1]) ?? []), l]);
    else if (/^Warning: (ignoring DaemonSet-managed Pods|deleting Pods that declare no controller)/.test(l)) warnings.push(l);
    else rest.push(l);
  }
  const merged: string[] = [];
  for (const l of out) {
    const evicted = /^pod\/(\S+) evicted$/.exec(l);
    if (evicted && retries.has(evicted[1])) {
      merged.push(...retries.get(evicted[1])!);
      retries.delete(evicted[1]);
    }
    merged.push(l);
    if (/^node\/\S+ cordoned$/.test(l)) merged.push(...warnings.splice(0));
  }
  for (const r of retries.values()) merged.push(...r);
  merged.unshift(...warnings);
  return [merged.length ? `${merged.join('\n')}\n` : '', rest.length ? `${rest.join('\n')}\n` : ''];
}

/**
 * A command's output as the lab keeps it for goals: the start and the end of
 * a long one, and the warning lines of the middle (a goal looks for one
 * refusal in the event list of a tenant that a whole course has filled).
 */
export function clip(out: string): string {
  if (out.length <= 40000) return out;
  const middle = out.slice(20000, -20000).split('\n').filter((l) => /\bWarning\b|forbidden|exceeded quota/.test(l)).join('\n').slice(-20000);
  return `${out.slice(0, 20000)}\n…\n${middle ? `${middle}\n…\n` : ''}${out.slice(-20000)}`;
}

/**
 * The PostgreSQL version the server reports: the tag of the image its
 * CloudNativePG Cluster runs (status.image, else spec.imageName), which the
 * postgres chart takes from files/versions.yaml (v1.8.0: v18 -> 18.7, image
 * ghcr.io/cloudnative-pg/postgresql:18.7-standard-trixie in the goldens'
 * cnpg-cluster-postgres-orders.yaml).
 */
export async function serverVersion(tab: CozystackTab, cluster: string): Promise<string> {
  const [ns, name] = cluster.split('/');
  const c = await Promise.resolve(tab.client?.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/${name}`)).catch(() => undefined);
  const image: string = c?.status?.image ?? c?.spec?.imageName ?? '';
  return /:(\d+(?:\.\d+)?)/.exec(image)?.[1] ?? '18.7';
}

/** The password libpq takes from a .pgpass file for this connection (the first matching line), if any. */
export function pgpass(text: string | undefined, host: string, port: number, db: string, user: string): string | undefined {
  for (const raw of (text ?? '').split('\n')) {
    if (!raw.trim() || raw.startsWith('#')) continue;
    const fields: string[] = [];
    let cur = '';
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '\\' && i + 1 < raw.length) { cur += raw[++i]; continue; }
      if (raw[i] === ':' && fields.length < 4) { fields.push(cur); cur = ''; continue; }
      cur += raw[i];
    }
    fields.push(cur);
    if (fields.length !== 5) continue;
    const [h, p, d, u, pw] = fields;
    const ok = (pattern: string, value: string) => pattern === '*' || pattern === value;
    if (ok(h, host) && ok(p, String(port)) && ok(d, db) && ok(u, user)) return pw;
  }
  return undefined;
}

/**
 * Passwords the owner `app` of a cluster signs in with: only its own Secret <cluster>-app.
 * A restored cluster does not keep the source's owner password: CloudNativePG creates the
 * Secret anew with a generated password and sets it on the recovered role (live run
 * workshop-2026-12-23/17-restore-owner-password.txt: the source password fails after the restore).
 */
async function ownerPasswords(tab: CozystackTab, ns: string, cluster: string): Promise<string[]> {
  const secret = await tab.client.getOr(`/api/v1/namespaces/${ns}/secrets/${cluster}-app`);
  return secret?.data?.password ? [atob(secret.data.password)] : [];
}

/**
 * A here-document on a command line: `cat > f.yaml <<EOF`, `kubectl apply -f - <<'EOF'`,
 * `<<-EOF` (leading tabs of the body dropped). Returns the command without the
 * redirection and the end word; undefined when the line has none outside quotes.
 */
export function hereDoc(line: string): { command: string; end: string; strip: boolean } | undefined {
  let q: string | null = null;
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c !== '<' || line[i + 1] !== '<' || line[i + 2] === '<') continue;
    const m = /^<<(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/.exec(line.slice(i));
    if (!m) return undefined;
    return { command: (line.slice(0, i) + line.slice(i + m[0].length)).trim(), end: m[3], strip: m[1] === '-' };
  }
  return undefined;
}

/**
 * Splits a command line at `;`, `&&` and `||` outside quotes and `$( … )`, as
 * bash separates a list; each part carries the operator that follows it.
 * A single `&` (a job in the background) and `|` (a pipe) stay in the part.
 */
export function splitList(line: string): { command: string; op: ';' | '&&' | '||' | '' }[] {
  const out: { command: string; op: ';' | '&&' | '||' | '' }[] = [];
  let cur = '';
  let q: string | null = null;
  let depth = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { cur += c; if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < line.length) cur += line[++i]; continue; }
    if (c === '\\' && i + 1 < line.length) { cur += c + line[++i]; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; }
    if (c === '$' && line[i + 1] === '(') { depth++; cur += '$('; i++; continue; }
    if (c === '(' && depth) { depth++; cur += c; continue; }
    if (c === ')' && depth) { depth--; cur += c; continue; }
    const two = line.slice(i, i + 2);
    if (!depth && (c === ';' || two === '&&' || two === '||')) {
      const op = c === ';' ? ';' : (two as '&&' | '||');
      if (cur.trim()) out.push({ command: cur.trim(), op });
      cur = '';
      if (op !== ';') i++;
      continue;
    }
    cur += c;
  }
  if (cur.trim()) out.push({ command: cur.trim(), op: '' });
  return out;
}

/**
 * psql's -t and -A applied to an aligned result: -t keeps the rows only (no header, no separator, no «(n rows)»), -A
 * joins the cells with «|» without padding. Text that is not a table (a command tag, a notice) passes as it is.
 */
export function psqlLayout(out: string, tuples: boolean, unaligned: boolean): string {
  if (!tuples && !unaligned) return out;
  const lines = out.replace(/\n$/, '').split('\n');
  const sep = lines.findIndex((l) => /^-+(\+-+)*$/.test(l));
  if (sep < 1) return out;
  const header = lines[sep - 1];
  let end = lines.length;
  while (end > sep + 1 && (lines[end - 1] === '' || /^\(\d+ rows?\)$/.test(lines[end - 1]))) end--;
  const footer = lines.slice(end).find((l) => /^\(\d+ rows?\)$/.test(l));
  const cells = (l: string) => l.split('|').map((c) => c.trim());
  const row = (l: string) => (unaligned ? cells(l).join('|') : l);
  const rows = lines.slice(sep + 1, end).map(row);
  const body = tuples ? rows : [row(header), ...(unaligned ? [] : [lines[sep]]), ...rows, ...(footer ? [footer] : [])];
  return `${body.join('\n')}\n`;
}
