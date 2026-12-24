// Redis 8 (chart version v8) command replies: src/{networking,server,t_string,db,expire}.c.
import { apiPath, type Obj } from '../client';
import { registerCommand, registerState } from '../ext';
import { authenticate, lines, option, recordAttempt, target } from './common';

interface Entry { value: string; expires?: number }
export const redisData = new Map<string, Map<string, Entry>>();
export function redisKeys(key: string): Record<string, string> {
  const db = redisData.get(key) ?? new Map();
  for (const [k, v] of db) if (v.expires !== undefined && v.expires <= Date.now()) db.delete(k);
  return Object.fromEntries([...db].map(([k, v]) => [k, v.value]));
}
registerState('redis-data', { async save() { return [...redisData].map(([k, v]) => [k, [...v]]); }, async load(data) { redisData.clear(); for (const [k, v] of data as [string, [string, Entry][]][]) redisData.set(k, new Map(v)); } });

export function redisCommand(key: string, args: string[], now = Date.now()): string {
  let db = redisData.get(key); if (!db) { db = new Map(); redisData.set(key, db); }
  for (const [k, v] of db) if (v.expires !== undefined && v.expires <= now) db.delete(k);
  const [cmd0, name, ...rest] = args, cmd = cmd0?.toUpperCase();
  const integer = (v: number) => `(integer) ${v}\n`;
  const quoted = (v: string | undefined) => v === undefined ? '(nil)\n' : `${JSON.stringify(v)}\n`;
  const arity = () => `(error) ERR wrong number of arguments for '${cmd0?.toLowerCase()}' command\n`;
  switch (cmd) {
    case 'PING': return args.length > 2 ? arity() : name === undefined ? 'PONG\n' : quoted(name);
    case 'SET': {
      if (args.length < 3) return arity();
      let expires: number | undefined;
      if (rest.length > 1) {
        const ttl = Number(rest[2]);
        if (!['EX', 'PX'].includes(rest[1]?.toUpperCase()) || !Number.isInteger(ttl) || ttl <= 0) return '(error) ERR syntax error\n';
        expires = now + ttl * (rest[1].toUpperCase() === 'EX' ? 1000 : 1);
      }
      db.set(name, { value: rest[0], ...(expires !== undefined ? { expires } : {}) }); return 'OK\n';
    }
    case 'GET': return args.length === 2 ? quoted(db.get(name)?.value) : arity();
    case 'DEL': return args.length < 2 ? arity() : integer(args.slice(1).reduce((n, k) => n + Number(db!.delete(k)), 0));
    case 'EXPIRE': {
      if (args.length !== 3) return arity();
      if (!/^-?\d+$/.test(rest[0])) return '(error) ERR value is not an integer or out of range\n';
      const item = db.get(name); if (!item) return integer(0);
      if (Number(rest[0]) <= 0) db.delete(name); else item.expires = now + Number(rest[0]) * 1000;
      return integer(1);
    }
    case 'TTL': {
      if (args.length !== 2) return arity();
      const item = db.get(name); return integer(!item ? -2 : item.expires === undefined ? -1 : Math.round((item.expires - now) / 1000));
    }
    case 'KEYS': {
      if (args.length !== 2) return arity();
      const pattern = new RegExp(`^${name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`);
      const matches = [...db.keys()].filter((k) => pattern.test(k)).sort();
      return matches.length ? matches.map((k, i) => `${i + 1}) ${JSON.stringify(k)}\n`).join('') : '(empty array)\n';
    }
    default: return `(error) ERR unknown command '${cmd0 ?? ''}'\n`;
  }
}

registerCommand({ names: ['redis-cli'], complete: ['-h', '-p', '-a', '--raw', 'PING', 'SET', 'GET', 'DEL', 'EXPIRE', 'TTL', 'KEYS', 'INFO', 'ROLE', 'SENTINEL'], async run(ctx, args, io, env) {
  const host = option(args, ['-h'], '127.0.0.1'), port = option(args, ['-p'], '6379');
  let t; try { t = await target(ctx, host); } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
  const key = `${t.ns}/${t.app}`;
  const secret = await ctx.tab.client.getOr(apiPath('v1', 'secrets', t.ns, `${t.app}-auth`));
  let authenticated = !secret;
  const password = option(args, ['-a', '--pass'], env.REDISCLI_AUTH);
  const login = async (pw: string) => {
    authenticated = await authenticate(ctx, t, 'default', pw, 'WRONGPASS invalid username-password pair or user is disabled.');
    return authenticated;
  };
  // redis-cli.c prints this warning to stderr whenever -a is used (REDISCLI_AUTH avoids it).
  if (option(args, ['-a', '--pass'])) io.err('Warning: Using a password with \'-a\' or \'-u\' option on the command line interface may not be safe.\n');
  if (password) { if (!await login(password)) io.err('AUTH failed: WRONGPASS invalid username-password pair or user is disabled.\n'); }
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) { if (['-h', '-p', '-a', '--pass'].includes(args[i])) i += 2; else i++; }
  const dataPods = async (): Promise<Obj[]> => ((await ctx.tab.client.get(apiPath('v1', 'pods', t.ns))).items ?? [])
    .filter((p: Obj) => p.metadata.labels?.['app.kubernetes.io/name'] === t.app && p.metadata.labels?.['app.kubernetes.io/component'] === 'redis' && !p.metadata.deletionTimestamp);
  // The Service sends the connection to one pod: rfrm to the pod the operator labels
  // master, rfrs to a replica. The connection stays with that pod until it goes away.
  const selected = (pods: Obj[]) => pods.find((p) => Object.entries(t.service.spec.selector ?? {}).every(([k, v]) => p.metadata.labels?.[k] === v));
  let peer = selected(await dataPods())?.metadata.uid as string | undefined;
  const run = async (words: string[]) => {
    const command = words[0]?.toUpperCase();
    if (command === 'QUIT' || command === 'EXIT') return false;
    const pods = await dataPods();
    if (peer && !pods.some((p) => p.metadata.uid === peer)) {
      // redis-cli.c cliReadReply: the server closed the socket; the next command reconnects (and re-sends AUTH).
      io.out('Error: Server closed the connection\n');
      peer = selected(pods)?.metadata.uid;
      return true;
    }
    if (!peer) peer = selected(pods)?.metadata.uid;
    if (command === 'AUTH') { io.out(await login(words.at(-1) ?? '') ? 'OK\n' : '(error) WRONGPASS invalid username-password pair or user is disabled.\n'); return true; }
    if (!authenticated) { recordAttempt(t.ns, t.app, 'default', 'NOAUTH Authentication required.'); io.out('(error) NOAUTH Authentication required.\n'); return true; }
    const me = pods.find((p) => p.metadata.uid === peer);
    const master = pods.find((p) => p.metadata.labels?.['redisfailovers-role'] === 'master');
    const replicas = pods.filter((p) => p !== master);
    // Without data pods to tell (a test double) the Service's name decides.
    const isMaster = me ? me === master : !t.service.metadata.name.startsWith('rfrs-');
    if (command === 'SENTINEL') { io.out(words[1]?.toLowerCase() === 'get-master-addr-by-name' && words[2] === 'mymaster' && master ? `1) "${master.status?.podIP}"\n2) "6379"\n` : '(nil)\n'); return true; }
    // The replication offset both INFO replication and ROLE report (the replicas are in step: lag 0).
    const offset = Object.keys(redisKeys(key)).length * 87 + 1024;
    if (command === 'ROLE') {
      // Redis 8.4 src/replication.c roleCommand; redis-cli prints it as on a terminal (--no-raw), or raw
      // with --raw, one element per line (live run goldens 1.8.0 workshop-labs-2026-12-24/03-redis-role.txt).
      const raw = args.includes('--raw');
      if (isMaster) {
        if (raw) io.out(`master\n${offset}\n${replicas.map((p) => `${p.status?.podIP ?? ''}\n6379\n${offset}\n`).join('')}`);
        else io.out(`1) "master"\n2) (integer) ${offset}\n${replicas.length ? replicas.map((p, n) => `${n ? '   ' : '3) '}${n + 1}) 1) "${p.status?.podIP ?? ''}"\n      2) "6379"\n      3) "${offset}"\n`).join('') : '3) (empty array)\n'}`);
      } else {
        const host = master?.status?.podIP ?? '';
        const state = master ? 'connected' : 'connect';
        if (raw) io.out(`slave\n${host}\n6379\n${state}\n${master ? offset : -1}\n`);
        else io.out(`1) "slave"\n2) "${host}"\n3) (integer) 6379\n4) "${state}"\n5) (integer) ${master ? offset : -1}\n`);
      }
      return true;
    }
    if (command === 'INFO') {
      // Redis 8 src/server.c genRedisInfoString, section "replication".
      io.out(isMaster
        ? `# Replication\nrole:master\nconnected_slaves:${replicas.length}\n${replicas.map((p, n) => `slave${n}:ip=${p.status?.podIP ?? ''},port=6379,state=online,offset=${offset},lag=0\n`).join('')}master_failover_state:no-failover\nmaster_replid:${(master?.metadata.uid ?? '').replace(/-/g, '').padEnd(40, '0').slice(0, 40)}\nmaster_replid2:0000000000000000000000000000000000000000\nmaster_repl_offset:${offset}\nsecond_repl_offset:-1\nrepl_backlog_active:1\nrepl_backlog_size:1048576\nrepl_backlog_first_byte_offset:1\nrepl_backlog_histlen:${offset}\n`
        : `# Replication\nrole:slave\nmaster_host:${master?.status?.podIP ?? ''}\nmaster_port:6379\nmaster_link_status:${master ? 'up' : 'down'}\nslave_read_only:1\nslave_repl_offset:${offset}\nconnected_slaves:0\n`);
      return true;
    }
    // A replica refuses writes (src/server.c processCommand, shared.roslaveerr).
    if (!isMaster && ['SET', 'DEL', 'EXPIRE'].includes(command ?? '')) { io.out("(error) READONLY You can't write against a read only replica.\n"); return true; }
    io.out(redisCommand(key, words)); return true;
  };
  if (args.slice(i).length) await run(args.slice(i)); else await lines(io, `${host}:${port}> `, (line) => run(line.match(/"[^"]*"|'[^']*'|\S+/g)?.map((w) => w.replace(/^['"]|['"]$/g, '')) ?? []));
  return 0;
} });
