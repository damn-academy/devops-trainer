import { apiPath, type Obj } from '../client';
import { checkPassword, recordConnection, type PasswordCheck } from '../credentials';
import type { CommandCtx } from '../ext';
import type { ShellIO } from '../../cloudlab/shell';

// Application kinds by chart prefix (ApplicationDefinition spec.release.prefix).
const KINDS: Record<string, string> = { mariadb: 'MariaDB', clickhouse: 'ClickHouse', redis: 'Redis', rabbitmq: 'RabbitMQ', kafka: 'Kafka', mongodb: 'MongoDB', bucket: 'Bucket' };
/** Kind and unprefixed application name of a release (`mariadb-orders` -> MariaDB, orders). */
export function appOf(release: string): { kind: string; app: string } {
  const prefix = Object.keys(KINDS).find((k) => release.startsWith(`${k}-`));
  return prefix ? { kind: KINDS[prefix], app: release.slice(prefix.length + 1) } : { kind: '', app: release };
}
/** A connection outcome for stream E2's credentialConnections facts. */
export function recordAttempt(ns: string, release: string, user: string, result: string): void {
  recordConnection({ ns, ...appOf(release), user, result });
}

export function option(args: string[], names: string[], fallback = ''): string {
  for (let i = 0; i < args.length; i++) for (const name of names) {
    if (args[i] === name) return args[i + 1] ?? fallback;
    if (args[i].startsWith(`${name}=`)) return args[i].slice(name.length + 1);
    if (name.length === 2 && args[i].startsWith(name) && args[i].length > 2) return args[i].slice(2);
  }
  return fallback;
}
export interface Target { ns: string; app: string; service: Obj }
export async function target(ctx: CommandCtx, host: string): Promise<Target> {
  const clean = host.replace(/^https?:\/\//, '').split(':')[0];
  const [name, explicit] = clean.split('.');
  const ns = explicit && !/^\d+$/.test(explicit) ? explicit : ctx.identity().id.startsWith('academy-') ? 'tenant-academy' : 'tenant-root';
  const services: Obj[] = (await ctx.tab.client.get('/api/v1/services')).items ?? [];
  const svc = services.find((s) => (s.metadata.name === name && s.metadata.namespace === ns) || s.spec.clusterIP === clean || s.status?.loadBalancer?.ingress?.some((ip: Obj) => ip.ip === clean || ip.hostname === clean));
  if (!svc) throw new Error(`Could not connect to ${host}: Name or service not known`);
  const labels = svc.spec.selector ?? {};
  const app = labels['strimzi.io/cluster'] ?? labels['clickhouse.altinity.com/chi'] ?? labels['app.kubernetes.io/instance'] ?? labels['app.kubernetes.io/name'];
  if (!app) throw new Error(`Could not connect to ${host}: Connection refused`);
  const pods: Obj[] = (await ctx.tab.client.get(apiPath('v1', 'pods', svc.metadata.namespace))).items ?? [];
  if (!pods.some((p) => !p.metadata.deletionTimestamp && Object.entries(labels).every(([k, v]) => p.metadata.labels?.[k] === v) && p.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True'))) throw new Error(`Could not connect to ${host}: Connection refused`);
  return { ns: svc.metadata.namespace, app, service: svc };
}

/** Checks the password against the chart's Secret as it is now (E2 checkPassword records the attempt). */
export async function authenticate(ctx: CommandCtx, t: Target, user: string, password: string | undefined, error: string, secret?: PasswordCheck['secret']): Promise<boolean> {
  return checkPassword(ctx.tab.client, { ns: t.ns, ...appOf(t.app), user, password: password ?? '', error, ...(secret ? { secret } : {}) });
}

export async function application(ctx: CommandCtx, t: Target): Promise<Obj> {
  return await ctx.tab.client.get(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', t.ns, t.app));
}

/** Line input shared by native-looking client prompts; Ctrl-D/Ctrl-C closes the client. */
export async function lines(io: ShellIO, prompt: string, run: (line: string) => Promise<boolean>): Promise<void> {
  if (io.stdin !== undefined) { for (const line of io.stdin.split('\n')) if (line && !await run(line)) break; return; }
  const keys = io.keys ?? io.onKey;
  if (!keys) return;
  await new Promise<void>((resolve, reject) => {
    let buffer = '', chain = Promise.resolve(), done = false;
    const finish = () => { if (done) return; done = true; off(); io.signal.removeEventListener('abort', finish); resolve(); };
    const off = keys((input) => {
      for (const char of input) {
        if (char === '\x04' || char === '\x03') { finish(); return; }
        if (char === '\r' || char === '\n') {
          const line = buffer; buffer = ''; io.out('\r\n');
          chain = chain.then(async () => { if (!await run(line)) finish(); else if (!done) io.out(prompt); }).catch((e) => { finish(); reject(e); });
        } else if (char === '\x7f') { if (buffer) { buffer = buffer.slice(0, -1); io.out('\b \b'); } }
        else { buffer += char; io.out(char); }
      }
    });
    io.signal.addEventListener('abort', finish, { once: true });
    io.out(prompt);
  });
}
