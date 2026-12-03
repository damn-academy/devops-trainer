#!/usr/bin/env node
// The lab's own kernels (web/scripts/lab-kernels.lock.json): Alpine's
// linux-virt for x86 rebuilt from the same aports commit with a config
// fragment, published to the lab package store next to Alpine's packages.
// Shared by the image build (scripts/build-lab-image.mjs, which boots a
// profile on one of them when PROFILE_KERNELS says so) and the workflow
// "lab kernel" (.github/workflows/lab-kernel.yml), which builds, checks and
// publishes them:
//
//   node scripts/lab-kernel/kernels.mjs ids
//   node scripts/lab-kernel/kernels.mjs tag <id>             store:tag of the recipe
//   node scripts/lab-kernel/kernels.mjs env <id>             build.sh's input, for $GITHUB_ENV
//   node scripts/lab-kernel/kernels.mjs check <id> <stock.apk> <built.apk> [--run URL]
//        compares the built package with Alpine's (config: only the fragment and
//        what it pulls in; the same files) and prints the lock's `package` entry
//
// A recipe pins its inputs: the stock package it replaces (name and version,
// equal to the one lab-image.lock.json pins), the aports commit, Alpine's
// config file and the fragment, the builder image by digest, and build.sh;
// the store tag is derived from all of them, so a changed recipe is a new tag
// and a published tag is never overwritten.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apkChecksum, gzipMembers, parsePkgInfo, parseTar, sha256 } from '../build-lab-image.lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const KERNELS_LOCK_PATH = join(here, '..', 'lab-kernels.lock.json');
export const KERNELS_SCHEMA = 'dt.lab-kernels/v1';
const BUILD_SH = join(here, 'build.sh');

export function loadKernelsLock(path = KERNELS_LOCK_PATH) {
  const lock = JSON.parse(readFileSync(path, 'utf8'));
  if (lock.schema !== KERNELS_SCHEMA) throw new Error(`${path}: unknown schema ${lock.schema}`);
  return lock;
}

/**
 * Store tag of a recipe: its inputs and the build script, hashed. `derived`
 * only tells the check what olddefconfig may add, so it is not an input.
 */
export function recipeTag(id, recipe, buildScript = readFileSync(BUILD_SH)) {
  const { derived: _, ...inputs } = recipe;
  const h = createHash('sha256').update(JSON.stringify({ id, recipe: inputs })).update(buildScript).digest('hex');
  return `kernel-${id}-${recipe.base.version}-${h.slice(0, 12)}`;
}

/** A package's parts: .PKGINFO, the data entries, the checksum apk records (Q1, SHA-1 of the control segment). */
export function apkParts(buf) {
  const members = gzipMembers(buf);
  const control = parseTar(members[1].data);
  const info = parsePkgInfo(control.find((e) => e.name === '.PKGINFO')?.data.toString() ?? '');
  const data = members.length > 2 ? parseTar(members[2].data) : [];
  return { info, data, checksum: apkChecksum(members[1].raw) };
}

/** `CONFIG_X=value` / `# CONFIG_X is not set` of a kernel .config as a map (unset → 'n'). */
export function parseConfig(text) {
  const out = new Map();
  for (const line of text.split('\n')) {
    let m = line.match(/^(CONFIG_\w+)=(.*)$/);
    if (m) out.set(m[1], m[2]);
    else if ((m = line.match(/^# (CONFIG_\w+) is not set$/))) out.set(m[1], 'n');
  }
  return out;
}

export function configDiff(a, b) {
  const out = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(k) ?? 'n';
    const y = b.get(k) ?? 'n';
    if (x !== y) out.push({ key: k, stock: x, built: y });
  }
  return out.sort((p, q) => p.key.localeCompare(q.key));
}

/**
 * What the built package may differ in from Alpine's: the fragment's options,
 * the options the recipe lists as following from them (`derived`), and the
 * path of the module signing key (each build has its own).
 */
export function checkAgainstStock(recipe, stockBuf, builtBuf) {
  const stock = apkParts(stockBuf);
  const built = apkParts(builtBuf);
  const problems = [];
  const v = (info) => `${info.pkgname?.[0]}-${info.pkgver?.[0]}`;
  if (v(built.info) !== `${recipe.base.name}-${recipe.base.version}`) problems.push(`built ${v(built.info)}, the recipe replaces ${recipe.base.name}-${recipe.base.version}`);
  if (v(stock.info) !== v(built.info)) problems.push(`stock ${v(stock.info)} vs built ${v(built.info)}`);
  const configOf = (p) => p.data.find((e) => /^boot\/config-/.test(e.name));
  const cs = configOf(stock);
  const cb = configOf(built);
  if (!cs || !cb) problems.push('a package has no boot/config-*');
  if (cs && cb && cs.name !== cb.name) problems.push(`kernel release differs: ${cs.name} vs ${cb.name}`);
  const diff = cs && cb ? configDiff(parseConfig(cs.data.toString()), parseConfig(cb.data.toString())) : [];
  const fragment = parseConfig(recipe.fragment.join('\n'));
  const allowed = new Set([...fragment.keys(), ...(recipe.derived ?? []), 'CONFIG_MODULE_SIG_KEY']);
  for (const d of diff) if (!allowed.has(d.key)) problems.push(`config ${d.key}: ${d.stock} → ${d.built} is not in the recipe`);
  const built_ = cb ? parseConfig(cb.data.toString()) : new Map();
  for (const [k, val] of fragment) if ((built_.get(k) ?? 'n') !== val) problems.push(`config ${k} is ${built_.get(k) ?? 'n'}, the fragment asks ${val}`);
  // The same files: every module Alpine ships is there, nothing else is added or lost.
  const paths = (p) => new Set(p.data.filter((e) => e.type !== 'd').map((e) => e.name));
  const ps = paths(stock);
  const pb = paths(built);
  const lost = [...ps].filter((x) => !pb.has(x));
  const added = [...pb].filter((x) => !ps.has(x));
  if (lost.length) problems.push(`files missing from the built package: ${lost.slice(0, 20).join(' ')}${lost.length > 20 ? ` (+${lost.length - 20})` : ''}`);
  if (added.length) problems.push(`files only in the built package: ${added.slice(0, 20).join(' ')}${added.length > 20 ? ` (+${added.length - 20})` : ''}`);
  const vmlinuz = (p) => p.data.find((e) => e.name === 'boot/vmlinuz-virt')?.data.length ?? 0;
  return {
    problems,
    diff,
    files: pb.size,
    sizes: { vmlinuzStock: vmlinuz(stock), vmlinuzBuilt: vmlinuz(built), apkStock: stockBuf.length, apkBuilt: builtBuf.length },
    release: cb?.name.replace(/^boot\/config-/, ''),
    checksum: built.checksum,
    config: cb ? sha256(cb.data) : null,
  };
}

function main(argv) {
  const [cmd, id] = argv;
  const lock = loadKernelsLock();
  if (cmd === 'ids') return console.log(Object.keys(lock.kernels).join('\n'));
  const k = lock.kernels[id];
  if (!k) throw new Error(`no kernel ${id} in ${KERNELS_LOCK_PATH}`);
  const tag = recipeTag(id, k.recipe);
  if (cmd === 'tag') return console.log(`${lock.store}:${tag}`);
  if (cmd === 'env') {
    const r = k.recipe;
    const lines = [`KERNEL_TAG=${tag}`, `KERNEL_REF=${lock.store}:${tag}`, `APORTS_COMMIT=${r.aports}`, `BASE_NAME=${r.base.name}`, `BASE_VERSION=${r.base.version}`, `CONFIG_NAME=${r.config}`, `BUILDER=${r.builder}`, `FRAGMENT<<EOF_FRAGMENT`, ...r.fragment, 'EOF_FRAGMENT'];
    return console.log(lines.join('\n'));
  }
  if (cmd === 'check') {
    const [stockPath, builtPath] = argv.slice(2, 4);
    const run = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : undefined;
    const builtBuf = readFileSync(builtPath);
    const r = checkAgainstStock(k.recipe, readFileSync(stockPath), builtBuf);
    console.error(`config differences from Alpine's ${k.recipe.base.name}-${k.recipe.base.version}:`);
    for (const d of r.diff) console.error(`  ${d.key}: ${d.stock} → ${d.built}`);
    console.error(`files ${r.files}; vmlinuz ${r.sizes.vmlinuzStock} → ${r.sizes.vmlinuzBuilt} bytes; package ${r.sizes.apkStock} → ${r.sizes.apkBuilt} bytes`);
    if (r.problems.length) {
      for (const p of r.problems) console.error(`PROBLEM: ${p}`);
      process.exit(1);
    }
    const entry = {
      tag,
      package: { file: `${k.recipe.base.name}-${k.recipe.base.version}.apk`, sha256: sha256(builtBuf), size: builtBuf.length, checksum: r.checksum, release: r.release, config: r.config },
      ...(run ? { build: run } : {}),
    };
    const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : null;
    if (out) writeFileSync(out, JSON.stringify(entry, null, 2) + '\n');
    return console.log(JSON.stringify(entry, null, 2));
  }
  throw new Error(`unknown command ${cmd}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(`lab-kernel: ${e.message}`);
    process.exit(1);
  }
}
