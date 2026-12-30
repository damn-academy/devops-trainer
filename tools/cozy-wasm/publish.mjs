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
//   NOTICE, LICENSES/              the upstream licences and what was changed
//                                  (tools/licenses/notice.mjs; Apache 2.0, section 4)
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
import { COMPONENTS, writeNotice } from '../licenses/notice.mjs';

const { values } = parseArgs({ options: {
  'cozy-wasm': { type: 'string' }, bundle: { type: 'string' }, 'kube-wasm': { type: 'string' }, 'wasm-exec': { type: 'string' },
  console: { type: 'string' }, out: { type: 'string' },
} });
for (const k of ['cozy-wasm', 'bundle', 'kube-wasm', 'wasm-exec', 'console', 'out']) if (!values[k]) throw new Error(`--${k} is required`);
const out = values.out;
// The notice names one Cozystack release; refuse a bundle of another one.
const release = JSON.parse(fs.readFileSync(values.bundle, 'utf8')).cozystack;
if (release !== COMPONENTS.cozystack.version) throw new Error(`the bundle is of Cozystack ${release}, tools/licenses/notice.mjs names ${COMPONENTS.cozystack.version}`);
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

writeNotice(out, { script: 'tools/cozy-wasm/publish.mjs', files: [
  { name: 'cozy.wasm', from: ['cozystack', 'go'],
    changes: 'cozystack-api built for GOOS=js with an entry point of this repository (tools/cozy-wasm/src, tools/kube-wasm/src/bridge_js.go); '
      + 'patches tools/cozy-wasm/patches/*.patch, the vendor/ parts of tools/kube-wasm/patches/0001-build-for-js-wasm.patch and '
      + 'tools/kube-wasm/patches/0002-go-cmp-no-reflect-method.patch; Helm v3.20.1 vendored; the Go standard library overlaid by '
      + 'tools/kube-wasm/overlay.py. Build: tools/cozy-wasm/build.sh. The Go modules it links keep the licences given in go.mod and vendor/ of the release.' },
  { name: 'cozystack-bundle.json', from: ['cozystack', 'kamaji', 'mariadb', 'rabbitmq'],
    changes: 'CRDs, ApplicationDefinitions and charts of the release collected into one file; CRD descriptions removed and embedded Kubernetes '
      + 'types trimmed; cozystack-basics rendered with Helm; Cluster API CRDs reduced to v1beta1. Build: tools/cozy-wasm/bundle.mjs, '
      + 'trim-schemas.mjs, tenant-bundle.mjs.' },
  { name: 'kube.wasm, wasm_exec.js', from: ['kubernetes', 'go'],
    changes: 'kube-apiserver with an in-memory etcd, a reduced kube-controller-manager and kubectl built for GOOS=js with an entry point of this repository '
      + '(tools/kube-wasm/src); patches tools/kube-wasm/patches/*.patch; the Go standard library overlaid by tools/kube-wasm/overlay.py. '
      + 'wasm_exec.js is unchanged. Build: tools/kube-wasm/build.sh.' },
  { name: 'console/', from: ['cozystack'],
    changes: 'the Cozystack console (packages/system/dashboard/images/console) built with base /cozystack-kw/console/; its router given '
      + 'that base in apps/console/src/main.tsx; kw-shim.js (tools/cozy-wasm/console-shim.js, this repository) added and loaded first '
      + 'by index.html. Build: tools/cozy-wasm/build.sh and this script. The npm packages it bundles keep the licences given in its pnpm-lock.yaml.' },
] });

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
