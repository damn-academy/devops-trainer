// rabbitmqadmin v1 management API operations; topology permissions from the CRs.
import { apiPath, type Obj } from '../client';
import { registerCommand, registerState } from '../ext';
import { authenticate, option, recordConnection, target } from './common';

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
  const ok = await authenticate(ctx, t, user, password, u ? [{ name: u.spec.importCredentialsSecret.name, key: 'password' }] : []);
  // RabbitMQ management HTTP response bodies (401/403).
  if (!ok) { const error = '*** Access refused: /api/whoami'; recordConnection(t.ns, t.app, user, error); io.err(`${error}\n`); return 1; }
  const permissions: Obj[] = (await ctx.tab.client.get(apiPath('rabbitmq.com/v1beta1', 'permissions', t.ns))).items ?? [];
  const permission = permissions.find((p) => p.spec.rabbitmqClusterReference?.name === t.app && p.spec.user === user && p.spec.vhost === vhost);
  if (!permission) { const error = `*** Access refused: /api/queues/${encodeURIComponent(vhost)}`; recordConnection(t.ns, t.app, user, error); io.err(`${error}\n`); return 1; }
  recordConnection(t.ns, t.app, user, 'ok');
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
