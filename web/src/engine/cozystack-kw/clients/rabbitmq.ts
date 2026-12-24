// rabbitmqadmin v1 management API operations; topology permissions from the CRs.
import { apiPath, type Obj } from '../client';
import { registerCommand, registerState, type CommandCtx } from '../ext';
import type { ShellIO } from '../../cloudlab/shell';
import { quantityBytes } from '../tenant';
import { authenticate, option, recordAttempt, target } from './common';

export const rabbitQueues = new Map<string, string[]>();
registerState('rabbitmq-data', { async save() { return [...rabbitQueues]; }, async load(data) { rabbitQueues.clear(); for (const [k, v] of data as [string, string[]][]) rabbitQueues.set(k, v); } });
registerCommand({ names: ['rabbitmqadmin'], async run(ctx, args, io) {
  const host = option(args, ['-H', '--host'], 'localhost'), user = option(args, ['-u', '--username'], 'guest'), password = option(args, ['-p', '--password']), vhost = option(args, ['-V', '--vhost'], '/');
  let t; try { t = await target(ctx, host); } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
  const resources: Obj[] = (await ctx.tab.client.get(apiPath('rabbitmq.com/v1beta1', 'users', t.ns))).items ?? [];
  let u: Obj | undefined;
  for (const resource of resources.filter((o) => o.spec.rabbitmqClusterReference?.name === t.app)) {
    const secret = await ctx.tab.client.getOr(apiPath('v1', 'secrets', t.ns, resource.spec.importCredentialsSecret?.name));
    if (secret?.data?.username && atob(secret.data.username) === user) { u = resource; break; }
  }
  // RabbitMQ management HTTP response bodies (401/403). The management API admits
  // only users with a management tag; the 1.8.0 chart gives the users of
  // spec.users no tags (rabbitmq/templates/rabbitmq.yaml, kind User), so the
  // broker answers them 401 "Not management user" even with the right password.
  const refused = '*** Access refused: /api/whoami';
  const ok = await authenticate(ctx, t, user, password, refused, u ? { name: u.spec.importCredentialsSecret.name, key: 'password', usernameKey: 'username' } : undefined);
  if (!ok || !(u?.spec?.tags ?? []).some((tag: string) => ['management', 'policymaker', 'monitoring', 'administrator'].includes(tag))) { io.err(`${refused}\n`); return 1; }
  const permissions: Obj[] = (await ctx.tab.client.get(apiPath('rabbitmq.com/v1beta1', 'permissions', t.ns))).items ?? [];
  const permission = permissions.find((p) => p.spec.rabbitmqClusterReference?.name === t.app && p.spec.user === user && p.spec.vhost === vhost);
  if (!permission) { io.err(`*** Access refused: /api/queues/${encodeURIComponent(vhost)}\n`); return 1; }
  const action = args.find((a) => ['publish', 'get', 'list', 'declare', 'delete'].includes(a));
  const at = args.indexOf(action ?? ''), subject = args[at + 1];
  const fields = Object.fromEntries(args.filter((a) => a.includes('=') && !a.startsWith('-')).map((a) => { const n = a.indexOf('='); return [a.slice(0, n), a.slice(n + 1)]; }));
  const queue = fields.queue ?? fields.routing_key ?? fields.name ?? '';
  const prefix = `${t.ns}/${t.app}/${vhost}/`, key = prefix + queue;
  const capability = action === 'declare' || action === 'delete' ? 'configure' : action === 'publish' ? 'write' : 'read';
  const pattern = permission.spec.permissions?.[capability];
  if (action !== 'list' && (!pattern || !new RegExp(pattern).test(queue))) { io.err('*** Access refused: /api/queues\n'); return 1; }
  if (action === 'list') {
    if (subject === 'vhosts') io.out(`${vhost}\n`);
    else { io.out('name\tmessages\n'); for (const [k, messages] of rabbitQueues) if (k.startsWith(prefix)) io.out(`${k.slice(prefix.length)}\t${messages.length}\n`); }
    return 0;
  }
  if (action === 'declare' && subject === 'queue') { if (!rabbitQueues.has(key)) rabbitQueues.set(key, []); io.out('queue declared\n'); return 0; }
  const messages = rabbitQueues.get(key);
  if (action === 'publish') {
    if (!permission.spec.permissions?.write || !new RegExp(permission.spec.permissions.write).test(queue)) { io.err('*** Access refused: /api/exchanges\n'); return 1; }
    if (messages) { messages.push(fields.payload ?? ''); io.out('Message published\n'); } else io.out('Message published but NOT routed\n');
  } else if (action === 'get') {
    if (!messages) { io.err('*** Not found: /api/queues\n'); return 1; }
    const count = Number(fields.count ?? 1), selected = messages.slice(0, count);
    for (const payload of selected) io.out(`${payload}\n`);
    if (!(fields.ackmode ?? 'ack_requeue_true').endsWith('true')) messages.splice(0, selected.length);
    if (!selected.length) io.out('No items\n');
  } else { io.err('*** Unrecognised command\n'); return 1; }
  return 0;
} });

// amqp-tools of rabbitmq-c (tools/{common,declare_queue,publish,get}.c): the
// clients an application in the tenant uses over AMQP 0-9-1 on port 5672.
// Broker replies: rabbit_reader / rabbit_access_control of RabbitMQ 4.x.
interface Amqp { host: string; port: string; vhost: string; user: string; password: string }
export function amqpTarget(args: string[], env: Record<string, string>): Amqp {
  const url = option(args, ['--url', '-u'], env.AMQP_URL ?? '');
  const parsed = /^amqps?:\/\/(?:([^:@/]*)(?::([^@/]*))?@)?([^:/?]+)(?::(\d+))?(?:\/([^?]*))?/.exec(url);
  const decode = (v: string | undefined) => v === undefined ? undefined : decodeURIComponent(v);
  return {
    host: option(args, ['--server', '-s'], parsed?.[3] ?? 'localhost'),
    port: option(args, ['--port'], parsed?.[4] ?? '5672'),
    // amqp_parse_url: an empty path is the vhost "/", "%2f" spells it explicitly.
    vhost: option(args, ['--vhost'], decode(parsed?.[5]) || '/'),
    user: option(args, ['--username'], decode(parsed?.[1]) || 'guest'),
    password: option(args, ['--password'], decode(parsed?.[2]) ?? 'guest'),
  };
}
/** Free bytes a formatted volume leaves: 1.9 GB of a 2Gi volume on the stand (filesystem overhead). */
const FREE_SHARE = 0.885, DISK_FREE_LIMIT = 2e9;
async function diskAlarm(ctx: CommandCtx, ns: string, app: string): Promise<boolean> {
  const cluster = await ctx.tab.client.getOr(apiPath('rabbitmq.com/v1beta1', 'rabbitmqclusters', ns, app));
  const size = cluster?.spec?.persistence?.storage;
  return !!size && quantityBytes(String(size)) * FREE_SHARE < DISK_FREE_LIMIT;
}
/** A blocked connection: no output until Ctrl+C (or the end of a one-line run). */
function blocked(io: ShellIO): Promise<void> {
  const listen = io.keys ?? io.onKey;
  return new Promise<void>((resolve) => {
    if (io.signal.aborted) { resolve(); return; }
    let stop = () => {};
    const done = () => { stop(); resolve(); };
    if (listen) stop = listen((d: string) => { if (d.includes('\x03') || d.includes('\x1d')) done(); });
    else { resolve(); return; }
    io.signal.addEventListener('abort', done, { once: true });
  });
}
const AMQP_REFUSED = 'ACCESS_REFUSED - Login was refused using authentication mechanism PLAIN. For details see the broker logfile.';
const access = (what: string, kind: string, name: string, vhost: string, user: string) => `ACCESS_REFUSED - ${what} access to ${kind} '${name}' in vhost '${vhost}' refused for user '${user}'`;
for (const tool of ['amqp-declare-queue', 'amqp-publish', 'amqp-get']) registerCommand({ names: [tool], complete: ['--url', '-q', '-r', '-b', '-d'], async run(ctx, args, io, env) {
  const c = amqpTarget(args, env);
  const queue = option(args, ['--queue', '-q']);
  if (tool !== 'amqp-publish' && !args.some((a) => ['-q', '--queue'].includes(a) || a.startsWith('--queue='))) { io.err(tool === 'amqp-get' ? 'queue not specified\n' : 'queue name not specified\n'); return 1; }
  const exchange = option(args, ['--exchange', '-e']), routingKey = option(args, ['--routing-key', '-r']);
  if (tool === 'amqp-publish' && !exchange && !routingKey) { io.err('neither exchange nor routing key specified\n'); return 1; }
  let t; try { t = await target(ctx, c.host); } catch { io.err(`opening socket to ${c.host}:${c.port}: a socket error occurred\n`); return 1; }
  if (c.port !== '5672') { io.err(`opening socket to ${c.host}:${c.port}: a socket error occurred\n`); return 1; }
  const list = async (plural: string): Promise<Obj[]> => ((await ctx.tab.client.get(apiPath('rabbitmq.com/v1beta1', plural, t.ns))).items ?? []).filter((o: Obj) => o.spec.rabbitmqClusterReference?.name === t.app && !o.metadata.deletionTimestamp);
  let u: Obj | undefined;
  for (const resource of await list('users')) {
    const secret = await ctx.tab.client.getOr(apiPath('v1', 'secrets', t.ns, resource.spec.importCredentialsSecret?.name));
    if (secret?.data?.username && atob(secret.data.username) === c.user) { u = resource; break; }
  }
  const die = (context: string, text: string, code: number, channel = false) => { io.err(`${context}: server ${channel ? 'channel' : 'connection'} error ${code}, message: ${text}\n`); return 1; };
  // An unknown user is refused the same way as a wrong password: SASL PLAIN tells neither apart.
  const ok = u && await authenticate(ctx, t, c.user, c.password, AMQP_REFUSED, { name: u.spec.importCredentialsSecret.name, key: 'password', usernameKey: 'username' });
  if (!ok) { if (!u) recordAttempt(t.ns, t.app, c.user, AMQP_REFUSED); return die('logging in to AMQP server', AMQP_REFUSED, 403); }
  if (!(await list('vhosts')).some((v) => (v.spec.name ?? v.metadata.name) === c.vhost)) {
    const text = `NOT_ALLOWED - vhost ${c.vhost} not found`;
    recordAttempt(t.ns, t.app, c.user, text); return die('logging in to AMQP server', text, 530);
  }
  const permission = (await list('permissions')).find((p) => p.spec.user === c.user && p.spec.vhost === c.vhost);
  if (!permission) {
    const text = `NOT_ALLOWED - access to vhost '${c.vhost}' refused for user '${c.user}'`;
    recordAttempt(t.ns, t.app, c.user, text); return die('logging in to AMQP server', text, 530);
  }
  const may = (what: 'configure' | 'write' | 'read', name: string) => { const p = permission.spec.permissions?.[what]; return !!p && new RegExp(p).test(name); };
  const prefix = `${t.ns}/${t.app}/${c.vhost}/`;
  if (tool === 'amqp-declare-queue') {
    if (!may('configure', queue)) { const text = access('configure', 'queue', queue, c.vhost, c.user); recordAttempt(t.ns, t.app, c.user, text); return die('queue.declare', text, 403, true); }
    if (!rabbitQueues.has(prefix + queue)) rabbitQueues.set(prefix + queue, []);
    recordAttempt(t.ns, t.app, c.user, 'ok');
    io.out(`${queue}\n`); return 0;
  }
  if (tool === 'amqp-publish') {
    const name = exchange || 'amq.default';
    if (!may('write', name)) { const text = access('write', 'exchange', name, c.vhost, c.user); recordAttempt(t.ns, t.app, c.user, text); return die('closing channel', text, 403, true); }
    // Disk free alarm (live run of 23.12.2026, goldens/1.8.0/workshop-2026-12-23/05-rabbitmq.txt):
    // the cluster operator sets disk_free_limit.absolute = 2GB, and a 2Gi volume leaves about
    // 1.9 GB free once formatted, so every node raises the alarm, the broker blocks publishing
    // connections, and amqp-publish waits with no output until it is interrupted.
    if (await diskAlarm(ctx, t.ns, t.app)) {
      recordAttempt(t.ns, t.app, c.user, 'blocked: disk free alarm');
      await blocked(io);
      return 130;
    }
    // The default exchange routes by queue name; an unroutable message is dropped (not mandatory).
    const body = option(args, ['--body', '-b'], io.stdin ?? '');
    if (!exchange) rabbitQueues.get(prefix + routingKey)?.push(body);
    recordAttempt(t.ns, t.app, c.user, 'ok');
    return 0;
  }
  if (!may('read', queue)) { const text = access('read', 'queue', queue, c.vhost, c.user); recordAttempt(t.ns, t.app, c.user, text); return die('basic.get', text, 403, true); }
  const messages = rabbitQueues.get(prefix + queue);
  if (!messages) { const text = `NOT_FOUND - no queue '${queue}' in vhost '${c.vhost}'`; recordAttempt(t.ns, t.app, c.user, text); return die('basic.get', text, 404, true); }
  recordAttempt(t.ns, t.app, c.user, 'ok');
  // basic.get with no_ack: the broker removes the message as it hands it out; copy_body adds no newline.
  const message = messages.shift();
  if (message === undefined) return 2;
  io.out(message); return 0;
} });
