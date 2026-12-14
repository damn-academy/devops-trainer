import { registerCommand } from '../ext';
import { sqlClient } from './sql';
registerCommand({ names: ['clickhouse-client'], complete: ['--host', '--user', '--password', '--database', '--query'], run: (ctx, args, io, env) => sqlClient('clickhouse', ctx, args, io, env) });
