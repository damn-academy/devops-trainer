#!/usr/bin/env node
// Writes the platform chart (packages/core/platform of the release) as the
// in-tab helm-controller loads it: every runtime file of the chart, base64,
// keyed by its path in the chart. The cozystack-operator emulator
// (web/src/engine/cozystack-kw/packages.ts) installs the HelmRelease
// cozy-system/cozystack-platform from it, so that a change of the platform
// Package (bundles.disabledPackages, bundles.enabledPackages,
// authentication.oidc.enabled) is rendered by real Helm in cozy.wasm.
//
// The published bundles before C2 do not carry this chart, so the result is
// also kept in the web tree (web/src/engine/cozystack-kw/platform-chart.json,
// loaded on first use); bundle.mjs puts the same files into
// charts['cozy-platform'] of new bundles.
//
//   node tools/cozy-wasm/platform-chart.mjs --src <cozystack checkout at the tag> \
//     --out web/src/engine/cozystack-kw/platform-chart.json
//
// templates/repository.yaml is left out: it looks up the installer's
// OCIRepository, which the tab does not have (bundle.mjs renders the chart
// without it for the same reason).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { src: { type: 'string' }, out: { type: 'string' } } });
if (!values.src || !values.out) throw new Error('usage: platform-chart.mjs --src <cozystack checkout> --out <file.json>');

/** The chart files a render needs: no tests, no image build contexts, no documentation. */
export function platformChartFiles(dir, prefix = '') {
  return Object.fromEntries(fs.readdirSync(dir).sort().flatMap((name) => {
    const relative = prefix + name;
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) {
      if (['tests', 'ci', '.git', 'images', 'hack'].includes(name)) return [];
      return Object.entries(platformChartFiles(file, `${relative}/`));
    }
    if (/^(README|LICENSE|Makefile)|\.md$/.test(name) || relative === 'templates/repository.yaml') return [];
    return [[relative, fs.readFileSync(file).toString('base64')]];
  }));
}

const files = platformChartFiles(path.join(values.src, 'packages/core/platform'));
// The chart's version as helm-controller reports it on the release
// (goldens/1.8.0/stand-c2-2026-12-24/07-bundles-disable-enable.txt:
// "with chart cozy-platform@0.0.0+17515699007d").
const chart = { prefix: '', chart: 'cozy-platform', version: '0.0.0+17515699007d', manifest: '', files };
fs.writeFileSync(values.out, `${JSON.stringify(chart, null, 0)}\n`);
console.log(`${values.out}: ${Object.keys(files).length} files, ${fs.statSync(values.out).size} bytes`);
