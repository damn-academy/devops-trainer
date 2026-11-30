// A real cluster in a headless tab, kept running for exploration: starts the
// dev server and Chromium, starts tabCluster() in a page, and answers
//   POST /kubectl  {"args": [...], "stdin": "..."}  → {code, stdout, stderr}
//   POST /eval     {"js": "async () => ..."}        → the value
// on 127.0.0.1:${REPL_PORT:-7801}. Development tool, not part of the site.
//
//   PLAYWRIGHT_BROWSERS_PATH=... node scripts/k8s-tab-repl.mjs
import { createServer as createHttp } from 'node:http';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { port: Number(process.env.PORT ?? 5198), hmr: false, watch: null }, logLevel: 'silent' });
await server.listen();
const base = `http://localhost:${server.config.server.port}/`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });
const page = await (await browser.newContext()).newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log(m.type(), m.text().slice(0, 300)); });
await page.goto(base);
// The dev server reloads the page once after optimizing dependencies.
await page.waitForTimeout(15_000);
await page.waitForLoadState('networkidle');
const t0 = Date.now();
await page.evaluate(async () => {
  const { tabCluster } = await import('/src/engine/kube-wasm/tab-cluster.ts');
  const c = tabCluster();
  c.subscribe((s) => console.warn('[status]', JSON.stringify({ phase: s.phase, nodeUp: s.nodeUp, marks: s.marks })));
  await c.start();
});
console.log(JSON.stringify({ ready_s: (Date.now() - t0) / 1000 }));

createHttp(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  try {
    const q = JSON.parse(body || '{}');
    let out;
    if (req.url === '/kubectl') {
      out = await page.evaluate(async ({ args, stdin }) => {
        const { tabCluster } = await import('/src/engine/kube-wasm/tab-cluster.ts');
        return tabCluster().kubectl(args, stdin ?? '');
      }, q);
    } else if (req.url === '/eval') {
      out = await page.evaluate(`(${q.js})()`);
    } else throw new Error('unknown path');
    res.end(JSON.stringify(out));
  } catch (e) {
    res.statusCode = 500;
    res.end(String(e));
  }
}).listen(Number(process.env.REPL_PORT ?? 7801), '127.0.0.1');
