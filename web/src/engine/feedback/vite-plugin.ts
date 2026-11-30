import type { Plugin } from 'vite';
import { appendFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { request } from 'node:http';
import { execFileSync } from 'node:child_process';
import { MAX_BYTES, categories } from './data.ts';
/** Development only: never installs a production receiver or reads stored reports over HTTP. */
export function feedbackPlugin(): Plugin {
  return {
    name: 'dt-feedback',
    config() {
      let commit = 'unknown';
      try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* Source archives lack git metadata. */ }
      return { define: { 'import.meta.env.VITE_BUILD_COMMIT': JSON.stringify(commit) } };
    },
    configureServer(server) {
      const transfers = new Map<string, Buffer>();
      server.middlewares.use('/api/feedback', async (req, res) => {
        if (process.env.FEEDBACK_SERVICE_URL) {
          const upstream = new URL('/api/feedback' + (req.url === '/' ? '' : req.url), process.env.FEEDBACK_SERVICE_URL);
          const proxy = request(upstream, { method: req.method, headers: req.headers }, response => { res.writeHead(response.statusCode ?? 502, response.headers); response.pipe(res); });
          proxy.on('error', () => { res.statusCode = 502; res.end('Feedback service unavailable'); });
          req.pipe(proxy); return;
        }
        // Transfer short codes live in memory for the development server's lifetime.
        if (req.url?.startsWith('/transfer')) {
          const id = req.url.slice('/transfer/'.length);
          if (req.method === 'GET' && transfers.has(id)) { res.setHeader('Content-Type', 'application/octet-stream'); res.end(transfers.get(id)); return; }
          if (req.method !== 'POST' || id) { res.statusCode = req.method === 'GET' ? 404 : 405; res.end(); return; }
          const chunks: Buffer[] = []; let length = 0;
          for await (const chunk of req) { length += chunk.length; if (length > MAX_BYTES) { res.statusCode = 413; res.end(); return; } chunks.push(Buffer.from(chunk)); }
          const code = Math.random().toString(36).slice(2, 12).padEnd(10, '0');
          transfers.set(code, Buffer.concat(chunks));
          res.statusCode = 201; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ id: code })); return;
        }
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) { res.statusCode = 403; res.end(); return; }
        try {
          const chunks: Buffer[] = []; let length = 0;
          for await (const chunk of req) { length += chunk.length; if (length > MAX_BYTES) throw new Error('Too large'); chunks.push(Buffer.from(chunk)); }
          const raw = Buffer.concat(chunks);
          const data = req.headers['content-encoding'] === 'gzip' ? gunzipSync(raw, { maxOutputLength: MAX_BYTES }) : raw;
          const report = JSON.parse(data.toString());
          if (report.schema !== 'dt.feedback/v1' || !categories.includes(report.category) || !report.message?.trim() || report.website || !report.id) throw new Error('Invalid report');
          const dir = resolve(server.config.root, '.feedback'); await mkdir(dir, { recursive: true });
          const { followToken: _secret, ...safeReport } = report;
          await appendFile(resolve(dir, 'reports.jsonl'), JSON.stringify(safeReport) + '\n', { mode: 0o600 });
          res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ id: report.id }));
        } catch { res.statusCode = 400; res.end('Invalid report'); }
      });
    },
  };
}
