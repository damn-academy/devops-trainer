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

registerCommand({ names: ['redis-cli'], complete: ['-h', '-p', '-a', 'PING', 'SET', 'GET', 'DEL', 'EXPIRE', 'TTL', 'KEYS', 'INFO', 'SENTINEL'], async run(ctx, args, io, env) {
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
  const run = async (words: string[]) => {
    const command = words[0]?.toUpperCase();
    if (command === 'QUIT' || command === 'EXIT') return false;
    if (command === 'AUTH') { io.out(await login(words.at(-1) ?? '') ? 'OK\n' : '(error) WRONGPASS invalid username-password pair or user is disabled.\n'); return true; }
    if (!authenticated) { recordAttempt(t.ns, t.app, 'default', 'NOAUTH Authentication required.'); io.out('(error) NOAUTH Authentication required.\n'); return true; }
    if (command === 'INFO' || command === 'SENTINEL') {
      const pods: Obj[] = (await ctx.tab.client.get(apiPath('v1', 'pods', t.ns))).items ?? [];
      const data = pods.filter((p) => p.metadata.labels?.['app.kubernetes.io/name'] === t.app && p.metadata.labels?.['app.kubernetes.io/component'] === 'redis' && !p.metadata.deletionTimestamp);
      const master = data.find((p) => p.metadata.labels?.['redisfailovers-role'] === 'master');
      if (command === 'SENTINEL') io.out(words[1]?.toLowerCase() === 'get-master-addr-by-name' && words[2] === 'mymaster' && master ? `1) "${master.status?.podIP}"\n2) "6379"\n` : '(nil)\n');
      else io.out(`# Replication\nrole:${t.service.metadata.name.startsWith('rfrs-') ? 'slave' : 'master'}\nconnected_slaves:${Math.max(0, data.length - 1)}\nmaster_replid:${'0'.repeat(40)}\nmaster_repl_offset:0\n`);
      return true;
    }
    io.out(redisCommand(key, words)); return true;
  };
  if (args.slice(i).length) await run(args.slice(i)); else await lines(io, `${host}:${port}> `, (line) => run(line.match(/"[^"]*"|'[^']*'|\S+/g)?.map((w) => w.replace(/^['"]|['"]$/g, '')) ?? []));
  return 0;
} });
