import { bi, t } from '../../../core/i18n';
import { registerCommand, registerState } from '../ext';
import { allRoutes, droppingIPs, findRoute, resolveName, type HttpRequest, type HttpResponse } from './routes';

export interface NetworkRequestFact { url: string; status: number; from: string; at: number; who?: string; error?: string; /** HTTPS whose certificate the client checked (no -k). */ verified?: boolean }
export const networkRequests: NetworkRequestFact[] = [];
let observer: ((req: HttpRequest, response: HttpResponse) => void) | undefined;
export function observeRequests(fn: typeof observer): void { observer = fn; }
export interface RequestOptions { method?: string; headers?: Record<string, string>; resolve?: Record<string, string>; insecure?: boolean; who?: string; /** PEM of the CA file given with --cacert. */ cacert?: string }
export class CurlError extends Error { constructor(readonly code: number, message: string) { super(message); } }

/** Uses only the tab's registered network; no fetch to an external server. */
export async function requestHttp(input: string, options: RequestOptions = {}): Promise<HttpResponse> {
  const url = new URL(input.includes('://') ? input : `http://${input}`);
  const save = (fact: Omit<NetworkRequestFact, 'at'>) => {
    networkRequests.push({ ...fact, at: Date.now() });
    if (networkRequests.length > 1000) networkRequests.splice(0, networkRequests.length - 1000);
  };
  try {
    if (!['http:', 'https:'].includes(url.protocol)) throw new CurlError(1, `Protocol "${url.protocol.slice(0, -1)}" not supported`);
    const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
    const ip = options.resolve?.[`${url.hostname}:${port}`] ?? resolveName(url.hostname);
    if (!ip) throw new CurlError(6, `Could not resolve host: ${url.hostname}`);
    const headers = Object.fromEntries(Object.entries(options.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    const host = (headers.host ?? url.hostname).replace(/:\d+$/, '').toLowerCase();
    const route = findRoute(host, ip, port);
    if (!route?.http) {
      if (droppingIPs.has(ip)) throw new CurlError(28, `Failed to connect to ${url.hostname} port ${port}: Connection timed out`);
      if (allRoutes().some((r) => r.ip === ip)) throw new CurlError(7, `Failed to connect to ${url.hostname} port ${port}: Connection refused`);
      throw new CurlError(28, `Failed to connect to ${url.hostname} port ${port}: Connection timed out`);
    }
    const tls = url.protocol === 'https:' && route.tlsOf ? (await route.tlsOf()) ?? route.tls : route.tls;
    if (url.protocol === 'https:' && tls && !options.insecure) {
      // A certificate signed by a private CA verifies only with that CA (curl --cacert); the system store lacks it.
      if (tls.ca) { if (options.cacert?.trim() !== tls.ca.trim()) throw new CurlError(60, 'SSL certificate problem: unable to get local issuer certificate'); }
      else if (!tls.trusted) throw new CurlError(60, 'SSL certificate problem: self-signed certificate');
      const match = (h: string) => h === url.hostname || (h.startsWith('*.') && url.hostname.endsWith(h.slice(1)) && url.hostname.split('.').length === h.split('.').length);
      if (tls.hosts?.length && !tls.hosts.some(match)) throw new CurlError(60, `SSL: no alternative certificate subject name matches target hostname '${url.hostname}'`);
    }
    const req: HttpRequest = { method: options.method ?? 'GET', scheme: url.protocol === 'https:' ? 'https' : 'http', host, ip, port, path: url.pathname + url.search, headers };
    const response = await route.http(req);
    observer?.(req, response);
    save({ url: url.href, status: response.status, from: response.from, who: options.who, ...(url.protocol === 'https:' ? { verified: !options.insecure } : {}) });
    return response;
  } catch (error) {
    const e = error instanceof CurlError ? error : new CurlError(3, error instanceof Error ? error.message : String(error));
    save({ url: url.href, status: 0, from: '', who: options.who, error: e.message });
    throw e;
  }
}

const reasons: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Temporarily Unavailable' };
export const responseHeaders = (r: HttpResponse): string => `HTTP/1.1 ${r.status} ${reasons[r.status] ?? ''}\r\n${Object.entries({ ...r.headers, 'Content-Length': new TextEncoder().encode(r.body).length }).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`;

registerCommand({
  names: ['curl'],
  help: [['curl [-vkIs] [--cacert file] [-H "Host: name"] [--resolve host:port:ip] URL', t(bi('Запрос к сервису или ingress.', 'Request a Service or ingress.'))]], // ru-review
  run: async (ctx, args, io) => {
    let verbose = false, head = false, silent = false, insecure = false, discard = false, format = '', url = '', cacert: string | undefined;
    const headers: Record<string, string> = {};
    const resolve: Record<string, string> = {};
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--help') { io.out('Usage: curl [-v] [-k] [-I] [-s] [--cacert file] [-H "Host: name"] [--resolve host:port:ip] [-o /dev/null] [-w "%{http_code}"] [-m seconds] URL\n'); return 0; }
      if (arg === '-H' || arg === '--header') { const h = args[++i] ?? ''; const colon = h.indexOf(':'); if (colon > 0) headers[h.slice(0, colon).trim()] = h.slice(colon + 1).trim(); }
      else if (arg === '--resolve') { const value = args[++i] ?? ''; const match = /^([^:]+):(\d+):(.+)$/.exec(value); if (!match) { io.err(`curl: option --resolve: error encountered when parsing the argument '${value}'\n`); return 49; } resolve[`${match[1]}:${match[2]}`] = match[3]; }
      else if (arg === '-o' || arg === '--output') { const path = args[++i]; if (path !== '/dev/null') { io.err(t(bi('curl: поддерживается только -o /dev/null\n', 'curl: only -o /dev/null is supported\n'))); return 2; } discard = true; } // ru-review
      else if (arg === '-w' || arg === '--write-out') format = args[++i] ?? '';
      // The time limits change nothing here: the training network answers at once or never (a timed-out connection is reported at once).
      else if (arg === '-m' || arg === '--max-time' || arg === '--connect-timeout') { const v = args[++i] ?? ''; if (!/^\d+(\.\d+)?$/.test(v)) { io.err(`curl: option ${arg}: expected a proper numerical parameter\n`); return 2; } }
      else if (/^--(max-time|connect-timeout)=/.test(arg)) { /* as above */ }
      else if (arg === '--cacert' || arg.startsWith('--cacert=')) {
        const file = arg === '--cacert' ? args[++i] ?? '' : arg.slice(9);
        cacert = ctx.files()[file.replace(/^~\//, '').replace(/^\.\//, '')];
        if (cacert === undefined) { io.err(`curl: (77) error setting certificate file: ${file}\n`); return 77; }
      }
      else if (arg === '--verbose') verbose = true;
      else if (arg === '--insecure') insecure = true;
      else if (arg === '--head') head = true;
      else if (arg === '--silent') silent = true;
      else if (/^-[vkIsS]+$/.test(arg)) { verbose ||= arg.includes('v'); insecure ||= arg.includes('k'); head ||= arg.includes('I'); silent ||= arg.includes('s'); }
      else if (arg.startsWith('-')) { io.err(`curl: option ${arg}: is unknown\n`); return 2; }
      else url = arg;
    }
    if (!url) { io.err("curl: no URL specified!\n"); return 2; }
    try {
      const parsed = new URL(url.includes('://') ? url : `http://${url}`);
      const port = Number(parsed.port || (parsed.protocol === 'https:' ? 443 : 80));
      // curl prints the request only once the connection is made: a refused or timed-out
      // connection shows `Trying` and the error alone (personas C1 round 2, 18.12.2026).
      const addr = resolve[`${parsed.hostname}:${port}`] ?? resolveName(parsed.hostname) ?? parsed.hostname;
      if (verbose) io.err(`*   Trying ${addr}:${port}...\n`);
      const response = await requestHttp(url, { method: head ? 'HEAD' : 'GET', headers, resolve, insecure, cacert, who: ctx.identity().id });
      const hdr = responseHeaders(response);
      if (verbose) io.err(`* Connected to ${parsed.hostname} (${addr}) port ${port}\n> ${head ? 'HEAD' : 'GET'} ${parsed.pathname}${parsed.search} HTTP/1.1\n> Host: ${headers.Host ?? headers.host ?? parsed.host}\n> User-Agent: curl/8.10.1\n> Accept: */*\n>\n`);
      if (verbose) io.err(hdr.trimEnd().split('\r\n').map((l) => `< ${l}\n`).join('') + '<\n');
      if (!discard) io.out(head ? hdr : response.body);
      if (format) io.out(format.replace(/%\{http_code\}/g, String(response.status)).replace(/\\n/g, '\n'));
      return 0;
    } catch (e) {
      const error = e instanceof CurlError ? e : new CurlError(3, String(e));
      if (!silent) io.err(`curl: (${error.code}) ${error.message}\n`);
      if (format) io.out(format.replace(/%\{http_code\}/g, '000').replace(/\\n/g, '\n'));
      return error.code;
    }
  },
});

registerState('net', {
  save: async () => ({ requests: networkRequests }),
  load: async (data) => { networkRequests.splice(0); const d = data as { requests?: NetworkRequestFact[] }; networkRequests.push(...(d?.requests ?? []).slice(-1000)); },
});
