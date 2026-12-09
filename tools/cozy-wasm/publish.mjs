#!/usr/bin/env node
// Lays out the files the Sandbox route #/sandbox/cozystack loads, in the
// directory the site serves at /cozystack-kw/ (web/public/cozystack-kw in
// development):
//
//   cozy.wasm (+ .gz)              cozystack-api for GOOS=js (build.sh)
//   cozystack-bundle.json (+ .gz)  CRDs, ApplicationDefinitions, charts (bundle.mjs)
//   kube.wasm, wasm_exec.js (+ .gz) used when the site has no published node
//   console/                       the Cozystack console built with base /cozystack-kw/console/,
//                                  its index.html loading console-shim.js first
//
//   node tools/cozy-wasm/publish.mjs --cozy-wasm out/cozy.wasm --bundle out/cozystack-bundle.json \
//     --kube-wasm out/kube.wasm --wasm-exec out/wasm_exec.js --console <console>/apps/console/dist \
//     --out web/public/cozystack-kw
//
// The .gz copies are what nginx sends (gzip_static on); sizes are printed.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  'cozy-wasm': { type: 'string' }, bundle: { type: 'string' }, 'kube-wasm': { type: 'string' }, 'wasm-exec': { type: 'string' },
  console: { type: 'string' }, out: { type: 'string' },
} });
for (const k of ['cozy-wasm', 'bundle', 'kube-wasm', 'wasm-exec', 'console', 'out']) if (!values[k]) throw new Error(`--${k} is required`);
const out = values.out;
fs.mkdirSync(out, { recursive: true });

const sizes = [];
const put = (src, name) => {
  const data = fs.readFileSync(src);
  fs.writeFileSync(path.join(out, name), data);
  const gz = zlib.gzipSync(data, { level: 9 });
  fs.writeFileSync(path.join(out, `${name}.gz`), gz);
  const br = zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
  sizes.push({ name, raw: data.length, gzip: gz.length, brotli: br.length });
};
put(values['cozy-wasm'], 'cozy.wasm');
put(values.bundle, 'cozystack-bundle.json');
put(values['kube-wasm'], 'kube.wasm');
put(values['wasm-exec'], 'wasm_exec.js');

const dst = path.join(out, 'console');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(values.console, dst, { recursive: true });
fs.copyFileSync(new URL('./console-shim.js', import.meta.url), path.join(dst, 'kw-shim.js'));
const index = path.join(dst, 'index.html');
const html = fs.readFileSync(index, 'utf8');
if (!html.includes('<head>')) throw new Error('console index.html has no <head>');
fs.writeFileSync(index, html.replace('<head>', '<head>\n    <script src="/cozystack-kw/console/kw-shim.js"></script>'));

// What a first visit of the console downloads: everything but the lazy Monaco languages and workers.
let consoleAll = 0;
let consoleGzip = 0;
const walk = (d) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else {
      const data = fs.readFileSync(p);
      consoleAll += data.length;
      consoleGzip += zlib.gzipSync(data, { level: 9 }).length;
    }
  }
};
walk(dst);
sizes.push({ name: 'console/ (all files)', raw: consoleAll, gzip: consoleGzip, brotli: NaN });
const mb = (n) => (Number.isNaN(n) ? '–' : (n / 1e6).toFixed(2));
console.log('| file | raw MB | gzip MB | brotli q9 MB |\n|---|---|---|---|');
for (const s of sizes) console.log(`| ${s.name} | ${mb(s.raw)} | ${mb(s.gzip)} | ${mb(s.brotli)} |`);
