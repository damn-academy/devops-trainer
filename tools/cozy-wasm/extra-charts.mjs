#!/usr/bin/env node
// Writes the charts of the applications the published bundles do not carry
// (C2: NATS, packages/apps/nats and packages/system/nats of the release) as
// the in-tab helm-controller loads them: every runtime file of a chart,
// base64, keyed by its path in the chart. helm.ts loads the file on first use
// (ensureExtraCharts), so that an order of kind NATS is rendered by real Helm
// in cozy.wasm, as bundle.mjs puts the same charts into new bundles.
//
//   node tools/cozy-wasm/extra-charts.mjs --src <cozystack checkout at the tag> \
//     --out web/src/engine/cozystack-kw/apps/extra-charts.json
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { src: { type: 'string' }, out: { type: 'string' } } });
if (!values.src || !values.out) throw new Error('usage: extra-charts.mjs --src <cozystack checkout> --out <file.json>');

/** The chart files a render needs (platform-chart.mjs): no tests, no documentation; symlinked dependencies (charts/cozy-lib) followed. */
function chartFiles(dir, prefix = '') {
  return Object.fromEntries(fs.readdirSync(dir).sort().flatMap((name) => {
    const relative = prefix + name;
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) return ['tests', 'ci', '.git', 'images', 'hack'].includes(name) ? [] : Object.entries(chartFiles(file, `${relative}/`));
    if (/^(README|LICENSE|Makefile)|\.md$/.test(name)) return [];
    return [[relative, fs.readFileSync(file).toString('base64')]];
  }));
}

// The chart revisions helm-controller reports. NATS: the VERSION column of the
// order in goldens/1.8.0/stand-c2-2026-12-24/07-bundles-disable-enable.txt
// ("events Unknown True 90s 20700842f428"); the WorkloadMonitor and the
// release carry the same digest (postgres: 746fab0ad290 in both, transcript 03).
const charts = {
  nats: { prefix: 'nats-', chart: 'nats', version: '0.0.0+20700842f428', manifest: '', files: chartFiles(path.join(values.src, 'packages/apps/nats')) },
  'nats-system': { prefix: '', chart: 'cozy-nats', manifest: '', files: chartFiles(path.join(values.src, 'packages/system/nats')) },
};
fs.writeFileSync(values.out, `${JSON.stringify(charts, null, 0)}\n`);
console.log(`${values.out}: ${Object.entries(charts).map(([k, c]) => `${k} ${Object.keys(c.files).length} files`).join(', ')}, ${fs.statSync(values.out).size} bytes`);
