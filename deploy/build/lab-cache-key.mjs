#!/usr/bin/env node
// Prints the cache key of web/public/v86/lab/: the Alpine lab image
// (scripts/build-lab-image.mjs) and the boot snapshots
// (scripts/build-lab-snapshots.mjs). The build Job (deploy/build/build.sh)
// reuses both from the node-local registry while this key is unchanged.
//
// The key is a SHA-256 over every input the two scripts read:
//   - the scripts themselves and what they import or read: the lab image
//     library, iac.mjs, fetch-tofu.mjs, fetch-v86.mjs (BIOS pins), the locks
//     and the overlay directories lab-editors, lab-deep, lab-kube, lab-kernel;
//   - the guest-side code the snapshot script loads in Chromium: machine.ts,
//     boot-snapshot.ts and every module they reach by relative import or
//     `new URL('./…')` (the worker, host, kernel boot, protocol…);
//   - the v86 package as package-lock.json pins it (version and integrity);
//   - the OpenTofu provider binary the tools stage built (so a Go upgrade
//     that changes its bytes rebuilds the image);
//   - LAB_PROFILE_KERNELS, which changes the kernels of the profiles.
// SCHEMA is bumped by hand when the cache layout or a hidden input changes.
//
// Usage: node lab-cache-key.mjs <repo root> [--list]
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const SCHEMA = 'lab-cache/v1';
const repo = resolve(process.argv[2] ?? '.');
const web = join(repo, 'web');
const files = new Set();

function addTree(path) {
  if (statSync(path).isDirectory()) {
    for (const e of readdirSync(path).sort()) if (e !== 'dist' && e !== 'node_modules') addTree(join(path, e));
  } else files.add(path);
}

for (const p of [
  'build-lab-image.mjs', 'build-lab-image.lib.mjs', 'build-lab-snapshots.mjs', 'iac.mjs', 'fetch-tofu.mjs', 'fetch-v86.mjs',
  'lab-image.lock.json', 'lab-kernels.lock.json', 'lab-editors', 'lab-deep', 'lab-kube', 'lab-kernel',
]) addTree(join(web, 'scripts', p));

// The module graph of the machine code that runs while the snapshots are taken.
const RESOLVE = ['', '.ts', '.mts', '.js', '.mjs', '/index.ts'];
const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+|new URL\(\s*)['"](\.{1,2}\/[^'"?]+)['"]/g;
const queue = ['src/engine/v86/machine.ts', 'src/engine/v86/boot-snapshot.ts'].map((p) => join(web, p));
while (queue.length) {
  const file = queue.pop();
  if (files.has(file)) continue;
  files.add(file);
  if (!/\.[cm]?[jt]s$/.test(file)) continue;
  for (const [, spec] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const base = resolve(dirname(file), spec);
    const hit = RESOLVE.map((ext) => base + ext).find((p) => existsSync(p) && statSync(p).isFile());
    if (!hit) throw new Error(`${relative(repo, file)}: cannot resolve ${spec}`);
    queue.push(hit);
  }
}

const providerVersion = /^export const PROVIDER_VERSION = '(.*)';$/m.exec(readFileSync(join(web, 'scripts', 'iac.mjs'), 'utf8'))?.[1];
const provider = join(repo, 'tools', 'terraform-provider-lab', 'dist', 'linux_386', `terraform-provider-lab_v${providerVersion}`);
if (!existsSync(provider)) throw new Error(`no provider build at ${relative(repo, provider)} (the tools stage builds it)`);
files.add(provider);

const v86 = JSON.parse(readFileSync(join(web, 'package-lock.json'), 'utf8')).packages?.['node_modules/v86'];
if (!v86?.version) throw new Error('package-lock.json pins no v86');

const sorted = [...files].map((f) => relative(repo, f)).sort();
const h = createHash('sha256');
h.update(`${SCHEMA}\nv86 ${v86.version} ${v86.integrity ?? ''}\nLAB_PROFILE_KERNELS=${process.env.LAB_PROFILE_KERNELS ?? ''}\n`);
for (const f of sorted) h.update(`${f}\0${createHash('sha256').update(readFileSync(join(repo, f))).digest('hex')}\n`);
if (process.argv.includes('--list')) for (const f of sorted) console.error(f);
console.log(h.digest('hex'));
