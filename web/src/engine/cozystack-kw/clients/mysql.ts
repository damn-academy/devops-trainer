import { registerCommand } from '../ext';
import { sqlClient } from './sql';
registerCommand({ names: ['mysql'], complete: ['-h', '-u', '-p', '-D', '-e'], run: (ctx, args, io, env) => sqlClient('mariadb', ctx, args, io, env) });
