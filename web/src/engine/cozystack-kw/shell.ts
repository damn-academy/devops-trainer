// The terminal of the in-tab Cozystack: kubectl against kube.wasm as the
// chosen identity, a psql prompt on PGlite for the emulated Postgres
// clusters, and the node controls (fail and recover a server).

import type { ExecResult, Facts, Machine } from '../../core/types';
import type { CozystackTab, Identity } from './platform';
import { psqlSession, type PsqlSession } from './psql';

const HELP = `kubectl <args>          kubectl against the platform, as the identity chosen above
                        e.g. kubectl get postgreses -n tenant-root, kubectl get nodes -o wide
psql [-h <host>] [dbname]
                        a psql prompt on the Postgres of an application (PGlite);
                        the host is <cluster>-rw, e.g. psql -h postgres-db-rw app
kubectl exec -it <pod> -- psql
                        the same, through an instance pod of the cluster
node fail <name>        the server stops answering (no more heartbeats)
node recover <name>     the server comes back
clear                   clear the screen
`;

export class CozyShell implements Machine {
  readonly kind = 'vm' as const;
  readonly id = 'cozystack-kw';
  private session: PsqlSession | null = null;

  constructor(private tab: CozystackTab, private identity: () => Identity, private split: (line: string) => string[]) {}

  prompt(): string {
    if (this.session) return this.session.prompt();
    return `\x1b[32m${this.identity().user.split('@')[0]}@cozystack\x1b[0m:\x1b[34m~\x1b[0m$ `;
  }

  complete(line: string): string[] {
    const word = line.split(/\s+/).pop() ?? '';
    return ['kubectl', 'psql', 'node', 'help', 'clear', 'postgreses', 'tenants', 'tenant-root', 'srv1', 'srv2', 'srv3'].filter((w) => w.startsWith(word) && word.length > 0);
  }

  async exec(line: string): Promise<ExecResult> {
    if (this.session) {
      const r = await this.session.line(line);
      if (r.quit) this.session = null;
      return { out: r.out, exit: 0 };
    }
    const args = this.split(line.trim());
    const [cmd, ...rest] = args;
    if (!cmd) return { out: '', exit: 0 };
    if (cmd === 'help') return { out: HELP, exit: 0 };
    if (cmd === 'clear') return { out: '', exit: 0, effects: [{ kind: 'clear' }] };
    if (cmd === 'node') return this.node(rest);
    if (cmd === 'psql') return this.psql(rest);
    if (cmd !== 'kubectl') return { out: `${cmd}: command not found (type help)\n`, exit: 127 };
    const dash = rest.indexOf('--');
    if (rest[0] === 'exec' && dash > 0 && rest[dash + 1] === 'psql') {
      const nsAt = rest.slice(0, dash).findIndex((a) => a === '-n' || a === '--namespace');
      const ns = nsAt >= 0 ? rest[nsAt + 1] : 'default';
      const pod = rest.slice(1, dash).find((a, i, all) => !a.startsWith('-') && all[i - 1] !== '-n' && all[i - 1] !== '--namespace') ?? '';
      const p = await this.tab.kubectl(['get', 'pod', pod, '-n', ns, '-o', 'jsonpath={.metadata.labels.cnpg\\.io/cluster}']);
      if (p.code !== 0 || !p.stdout) return { out: p.stderr || `error: pod ${pod} is not an instance of a Postgres cluster\n`, exit: 1 };
      return this.open(`${ns}/${p.stdout.trim()}`, 'postgres', 'postgres', '/var/run/postgresql');
    }
    const who = this.identity();
    const as = who.groups.includes('system:masters') ? [] : [`--as=${who.user}`, ...who.groups.filter((g) => g !== 'system:authenticated').map((g) => `--as-group=${g}`)];
    const r = await this.tab.kubectl([...rest, ...as]);
    return { out: r.stdout + r.stderr, exit: r.code };
  }

  private async psql(args: string[]): Promise<ExecResult> {
    let host = '';
    let user = 'app';
    let db = '';
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-h') host = args[++i] ?? '';
      else if (args[i] === '-U') user = args[++i] ?? user;
      else if (args[i] === '-d') db = args[++i] ?? db;
      else if (!args[i].startsWith('-')) db = args[i];
    }
    if (!host) return { out: 'psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n(give the service of a cluster with -h, e.g. psql -h postgres-db-rw app)\n', exit: 2 };
    const cluster = host.split('.')[0].replace(/-(rw|ro|r)$/, '');
    const ns = host.split('.')[1] ?? 'tenant-root';
    const c = await this.tab.kubectl(['get', 'clusters.postgresql.cnpg.io', cluster, '-n', ns, '-o', 'jsonpath={.status.readyInstances}']);
    if (c.code !== 0) return { out: `psql: error: could not translate host name "${host}" to address: Name or service not known\n`, exit: 2 };
    if (!Number(c.stdout)) return { out: `psql: error: connection to server at "${host}" (10.96.0.0), port 5432 failed: Connection refused\n`, exit: 2 };
    return this.open(`${ns}/${cluster}`, user, db || user, host);
  }

  private open(cluster: string, user: string, db: string, host: string): ExecResult {
    this.session = psqlSession(cluster, user, db, host);
    return { out: `psql (18.1, server 18.1)\nType "help" for help.\n\n`, exit: 0 };
  }

  private async node(args: string[]): Promise<ExecResult> {
    const [action, name] = args;
    if (action === 'fail' && name) {
      this.tab.nodes.fail(name);
      return { out: `${name}: stopped answering. The node lifecycle controller marks it NotReady after about 40 seconds without a heartbeat.\n`, exit: 0 };
    }
    if (action === 'recover' && name) {
      await this.tab.nodes.recover(name);
      return { out: `${name}: answering again.\n`, exit: 0 };
    }
    return { out: 'usage: node fail|recover <srv1|srv2|srv3>\n', exit: 2 };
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
