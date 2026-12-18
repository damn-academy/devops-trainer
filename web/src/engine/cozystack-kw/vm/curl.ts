// E5 supplies curl until E2 registers its general network client. All
// responses come from routes; never turn a missing guest service into success.
import { extensionCommand, registerCommand, type CommandRun } from '../ext';
import { findRoute, resolveName } from '../net/routes';

export const vmCurl: CommandRun = async (_ctx, args, io) => {
  let address = '';
  let method: string | undefined;
  let body: string | undefined;
  let include = false;
  let fail = false;
  const headers: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-X' || a === '--request') method = args[++i] ?? '';
    else if (a === '-d' || a === '--data') body = args[++i] ?? '';
    else if (a === '-H' || a === '--header') {
      const h = args[++i] ?? '';
      const colon = h.indexOf(':');
      if (colon > 0) headers[h.slice(0, colon).trim()] = h.slice(colon + 1).trim();
    } else if (a === '--include') include = true;
    else if (a === '--fail') fail = true;
    else if (a === '--silent' || a === '--show-error') { /* No progress meter. */ }
    else if (/^-[sSif]+$/.test(a)) { include ||= a.includes('i'); fail ||= a.includes('f'); }
    else if (a.startsWith('-')) { io.err(`curl: option ${a}: is unknown\n`); return 2; }
    else address = a;
  }
  let url: URL;
  try {
    url = new URL(address.includes('://') ? address : `http://${address}`);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('unsupported protocol');
  } catch { io.err('curl: (3) URL rejected: Bad hostname\n'); return 3; }
  const host = url.hostname;
  const ip = resolveName(host);
  if (!ip) { io.err(`curl: (6) Could not resolve host: ${host}\n`); return 6; }
  const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
  const route = findRoute(host, ip, port);
  try {
    if (!route?.http) throw new Error('connection refused');
    const response = await route.http({ method: method ?? (body === undefined ? 'GET' : 'POST'), scheme: url.protocol === 'https:' ? 'https' : 'http', host, ip, port, path: url.pathname + url.search, headers, body });
    if (fail && response.status >= 400) { io.err(`curl: (22) The requested URL returned error: ${response.status}\n`); return 22; }
    if (include) io.out(`HTTP/1.1 ${response.status}\r\n${Object.entries(response.headers ?? {}).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`);
    io.out(response.body);
    return 0;
  } catch { io.err(`curl: (7) Failed to connect to ${host} port ${port}\n`); return 7; }
};

if (!extensionCommand('curl')) registerCommand({ names: ['curl'], run: vmCurl });
