// curl and a load generator in the spirit of hey (github.com/rakyll/hey),
// both on the in-tab service network (lab.fetch). The load generator runs in
// the background so the dashboard can watch it, and prints hey's summary
// to the log pane when it finishes.

import type { CmdIO } from '../types';
import { MENU, POD_HEADER } from './runtime';
import { percentile, type StatsHub } from './model';

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export const DEFAULT_URL = 'http://duckeats.duckeats.svc/orders';

function curlError(url: string, e: unknown): { code: number; msg: string } {
  const m = e instanceof Error ? e.message : String(e);
  let host = url;
  try { host = new URL(url).hostname; } catch { /* keep the raw url */ }
  if (/resolve|not found|unknown host|no such host|ENOTFOUND/i.test(m)) return { code: 6, msg: `curl: (6) Could not resolve host: ${host}\n` };
  if (/timeout|timed out/i.test(m)) return { code: 28, msg: `curl: (28) Connection timed out\n` };
  return { code: 7, msg: `curl: (7) Failed to connect to ${host} port 80: ${m}\n` };
}

const CURL_USAGE = 'usage: curl [-s] [-i] [-X METHOD] [-H "Name: value"] [-d DATA] [-w "%{http_code}"] URL\n';

/** curl with the options the lab needs: -s, -S, -X, -d, -H, -i, -w, -o /dev/null, -m. */
export async function curl(args: string[], io: CmdIO, fetchFn: Fetch): Promise<number> {
  let method = '';
  let data: string | undefined;
  const headers: [string, string][] = [];
  let include = false;
  let silent = false;
  let write = '';
  let discard = false;
  let maxTime = 0;
  let url = '';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-s' || a === '--silent' || a === '-S' || a === '-sS' || a === '-L' || a === '-f' || a === '-v') { if (a.startsWith('-s')) silent = true; }
    else if (a === '-i' || a === '--include') include = true;
    else if (a === '-si' || a === '-is') { include = true; silent = true; }
    else if (a === '-X' || a === '--request') method = (args[++i] ?? '').toUpperCase();
    else if (a === '-d' || a === '--data' || a === '--data-raw' || a === '--data-binary') data = (data ? data + '&' : '') + (args[++i] ?? '');
    else if (a === '-H' || a === '--header') {
      const h = args[++i] ?? '';
      const c = h.indexOf(':');
      if (c > 0) headers.push([h.slice(0, c).trim(), h.slice(c + 1).trim()]);
    } else if (a === '-w' || a === '--write-out') write = args[++i] ?? '';
    else if (a === '-o' || a === '--output') discard = (args[++i] ?? '') === '/dev/null';
    else if (a === '-m' || a === '--max-time') maxTime = Number(args[++i] ?? 0);
    else if (a.startsWith('-')) { io.err(`curl: option ${a}: is unknown\n${CURL_USAGE}`); return 2; }
    else url = a;
  }
  if (!url) { io.err(`curl: no URL specified!\n${CURL_USAGE}`); return 2; }
  if (!/^https?:\/\//.test(url)) url = `http://${url}`;
  if (!method) method = data !== undefined ? 'POST' : 'GET';
  if (data !== undefined && !headers.some(([k]) => k.toLowerCase() === 'content-type')) headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  io.signal.addEventListener('abort', onAbort);
  const timer = maxTime > 0 ? setTimeout(() => ctrl.abort(), maxTime * 1000) : undefined;
  try {
    const r = await fetchFn(url, { method, headers, body: data, signal: ctrl.signal });
    const body = await r.text();
    if (include) {
      const lines = [`HTTP/1.1 ${r.status} ${r.statusText || statusText(r.status)}`];
      r.headers.forEach((v, k) => lines.push(`${k}: ${v}`));
      io.out(lines.join('\r\n').replace(/\r/g, '') + '\n\n');
    }
    if (!discard) io.out(body);
    if (write) io.out(write.replace(/%\{http_code\}/g, String(r.status)).replace(/%\{time_total\}/g, '0.000000').replace(/\\n/g, '\n'));
    return 0;
  } catch (e) {
    if (io.signal.aborted) return 130;
    if (ctrl.signal.aborted) { if (!silent) io.err(`curl: (28) Operation timed out after ${maxTime * 1000} milliseconds\n`); return 28; }
    const ce = curlError(url, e);
    if (!silent || args.includes('-sS') || args.includes('-S')) io.err(ce.msg);
    return ce.code;
  } finally {
    if (timer) clearTimeout(timer);
    io.signal.removeEventListener('abort', onAbort);
  }
}

export function statusText(code: number): string {
  return ({ 200: 'OK', 201: 'Created', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' } as Record<number, string>)[code] ?? '';
}

export interface LoadSpec {
  url: string;
  method: string;
  body?: string;
  headers: [string, string][];
  /** Requests per second, all workers together. */
  rate: number;
  /** Run for this long (ms); 0 means until stopped or `count` is reached. */
  durationMs: number;
  /** Stop after this many requests; 0 means no limit. */
  count: number;
}

export interface LoadStatus {
  running: boolean;
  spec?: LoadSpec;
  startedAt?: number;
  sent: number;
  done: number;
  codes: Record<string, number>;
  summary?: string;
}

/** Parses a hey duration: 30s, 3m, 1h, 500ms. */
export function parseDuration(s: string): number {
  const m = /^(\d+(?:\.\d+)?)(ms|s|m|h)?$/.exec(s.trim());
  if (!m) return NaN;
  const n = Number(m[1]);
  return n * ({ ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[m[2] ?? 's'] as number);
}

export const HEY_USAGE = `usage: hey [options] <url>
  -z  duration of the test, e.g. 30s, 3m (default: until "load stop")
  -n  number of requests to send (default 0: no limit)
  -q  rate limit in requests per second, per worker (default 10)
  -c  number of workers (default 50, as in the real hey)
  -m  HTTP method: GET, POST (default GET)
  -d  request body
  -H  custom header, e.g. -H "Content-Type: application/json"
  -T  content type
The load runs in the background: watch it with "dashboard", stop it with "load stop".
A POST to /orders without -d orders a random dish from the menu.
`;

export function parseHey(args: string[]): LoadSpec | string {
  let duration = 0;
  let count = 0;
  let q = 10;
  // As in the real hey, 50 workers unless -c says otherwise.
  let c = 50;
  let method = 'GET';
  let body: string | undefined;
  const headers: [string, string][] = [];
  let url = '';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const v = () => args[++i] ?? '';
    if (a === '-z') { duration = parseDuration(v()); if (!(duration > 0)) return 'hey: -z needs a duration such as 30s or 3m'; }
    else if (a === '-n') count = Number(v());
    else if (a === '-q') q = Number(v());
    else if (a === '-c') c = Number(v());
    else if (a === '-m') method = v().toUpperCase();
    else if (a === '-d') body = v();
    else if (a === '-T') headers.push(['Content-Type', v()]);
    else if (a === '-H') { const h = v(); const k = h.indexOf(':'); if (k > 0) headers.push([h.slice(0, k).trim(), h.slice(k + 1).trim()]); }
    else if (a === '-h' || a === '--help') return HEY_USAGE;
    else if (a.startsWith('-')) return `hey: unknown option ${a}\n${HEY_USAGE}`;
    else url = a;
  }
  if (!url) return HEY_USAGE;
  if (!/^https?:\/\//.test(url)) url = `http://${url}`;
  if (!(q > 0) || !(c > 0) || !Number.isFinite(count) || count < 0) return 'hey: -q, -c and -n must be positive numbers';
  const rate = q * c;
  if (rate > 500) return `hey: ${rate} requests per second is more than the lab's network carries; use at most 500 (-q × -c)`;
  return { url, method, body, headers, rate, durationMs: duration, count };
}

/** One background load at a time. */
export class LoadGen {
  private timer: ReturnType<typeof setInterval> | undefined;
  private latencies: number[] = [];
  private st: LoadStatus = { running: false, sent: 0, done: 0, codes: {} };
  private onDone: ((summary: string) => void) | undefined;

  constructor(private fetchFn: Fetch, private now: () => number, private stats: StatsHub) {}

  status(): LoadStatus {
    return { ...this.st, codes: { ...this.st.codes } };
  }

  start(spec: LoadSpec, onDone: (summary: string) => void): void {
    this.stop(false);
    this.latencies = [];
    this.st = { running: true, spec, startedAt: this.now(), sent: 0, done: 0, codes: {} };
    this.onDone = onDone;
    const tickMs = 50;
    this.timer = setInterval(() => {
      const st = this.st;
      if (!st.running || !st.spec || st.startedAt === undefined) return;
      const elapsed = this.now() - st.startedAt;
      if ((st.spec.durationMs && elapsed >= st.spec.durationMs) || (st.spec.count && st.sent >= st.spec.count)) {
        if (st.done >= st.sent || elapsed >= (st.spec.durationMs || elapsed) + 5000) this.stop(true);
        return;
      }
      let due = Math.floor((elapsed / 1000) * st.spec.rate) - st.sent;
      // Do not pile up a burst after the tab was in the background.
      due = Math.min(due, Math.ceil(st.spec.rate / 2));
      if (st.spec.count) due = Math.min(due, st.spec.count - st.sent);
      for (let i = 0; i < due; i++) this.one(st.spec);
    }, tickMs);
  }

  private one(spec: LoadSpec): void {
    this.st.sent++;
    const st = this.st;
    const t0 = this.now();
    let body = spec.body;
    const headers = [...spec.headers];
    if (body === undefined && spec.method === 'POST' && /\/orders\/?$/.test(spec.url)) {
      body = JSON.stringify({ item: MENU[Math.floor(Math.random() * MENU.length)].id });
      if (!headers.some(([k]) => k.toLowerCase() === 'content-type')) headers.push(['Content-Type', 'application/json']);
    }
    this.fetchFn(spec.url, { method: spec.method, headers, body }).then(
      async (r) => {
        await r.arrayBuffer().catch(() => undefined);
        const lat = this.now() - t0;
        // Answers that never reached a DuckEats pod (no endpoints, refused) count as errors of the service.
        if (!r.headers.get(POD_HEADER)) this.stats.record(lat, r.status < 500);
        this.finish(st, String(r.status), lat);
      },
      () => {
        const lat = this.now() - t0;
        this.stats.record(lat, false);
        this.finish(st, 'error', lat);
      },
    );
  }

  private finish(st: LoadStatus, code: string, lat: number): void {
    if (st !== this.st) return;
    st.done++;
    st.codes[code] = (st.codes[code] ?? 0) + 1;
    if (this.latencies.length < 200_000) this.latencies.push(lat);
  }

  /** Stops the load; with report, builds the summary and hands it to the callback of start(). */
  stop(report = true): string | undefined {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    if (!this.st.running) return undefined;
    this.st.running = false;
    const summary = this.summary();
    this.st.summary = summary;
    if (report) this.onDone?.(summary);
    return summary;
  }

  summary(): string {
    const st = this.st;
    const total = ((this.now() - (st.startedAt ?? this.now())) / 1000);
    const l = this.latencies.map((x) => x / 1000);
    const f = (x: number) => x.toFixed(4);
    const lines = [
      'Summary:',
      `  Total:\t${f(total)} secs`,
      `  Slowest:\t${f(l.length ? Math.max(...l) : 0)} secs`,
      `  Fastest:\t${f(l.length ? Math.min(...l) : 0)} secs`,
      `  Average:\t${f(l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0)} secs`,
      `  Requests/sec:\t${(total > 0 ? st.done / total : 0).toFixed(4)}`,
      '',
      'Latency distribution:',
      ...[10, 25, 50, 75, 90, 95, 99].map((p) => `  ${p}% in ${f(percentile(l, p))} secs`),
      '',
      'Status code distribution:',
      ...Object.entries(st.codes).sort().map(([k, v]) => (k === 'error' ? `  [error]\t${v} requests failed to connect` : `  [${k}]\t${v} responses`)),
      '',
    ];
    return lines.join('\n');
  }
}
