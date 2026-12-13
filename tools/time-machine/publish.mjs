#!/usr/bin/env node
// Turns Time Machine builds into the files the site serves at
// /rv64/time-machine/ (see web/src/engine/time-machine/README.md):
//
//   node tools/time-machine/publish.mjs --in <dir> --out <dir> [--encoding zstd|gzip] [--only v0.4,v1.5]
//
// <in>   tm-<version>.wasm builds (tools/time-machine/build.sh) and their
//        wasm_exec.js: tm-<version>.wasm_exec.js when a build carries its
//        own, otherwise one shared wasm_exec.js (every build uses the same Go)
// <out>/objects/<sha256>.zstd   every wasm, zstd -19 with its checksum (or
//                               .gzip, gzip -9); the name is the SHA-256 of
//                               the decoded bytes
// <out>/objects/<sha256>.js     every wasm_exec.js, as is
// <out>/time-machine.json       version → wasm object, wasm_exec object,
//                               bytes, era; the only mutable file
// <out>/SHA256SUMS              of every other file, for `sha256sum -c`
//
// Publishing into the same <out> again keeps the objects already there and
// the versions of the old manifest that this run does not rebuild, so builds
// can be published one at a time. Needs Node.js 22.15 or newer for zstd.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

export const FORMAT = 'dt.time-machine/v1';
const gzip = promisify(zlib.gzip);
const zstd = zlib.zstdCompress && promisify(zlib.zstdCompress);

/** The era of a version (design/k8s-time-machine/DESIGN.ru.md; web/src/blocks/time-machine/data/versions.ts). */
export function eraOf(version) {
  const m = /^v(\d+)\.(\d+)$/.exec(version);
  if (!m) throw new Error(`not a minor version: ${version}`);
  const n = Number(m[1]) * 1000 + Number(m[2]);
  if (n <= 4) return 'A';
  if (n <= 9) return 'B';
  if (n <= 1005) return 'C';
  return 'D';
}

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

export async function publish({ input, out, encoding = 'zstd', only, log = console.log }) {
  if (!['gzip', 'zstd'].includes(encoding)) throw new Error(`unknown encoding ${encoding}`);
  if (encoding === 'zstd' && !zstd) throw new Error('zstd needs Node.js 22.15 or newer');
  const encode = (data) => encoding === 'gzip' ? gzip(data, { level: 9 })
    : zstd(data, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19, [zlib.constants.ZSTD_c_checksumFlag]: 1 } });
  const objects = path.join(out, 'objects');
  fs.mkdirSync(objects, { recursive: true });
  let added = 0, kept = 0;
  const put = async (data, ext) => {
    const sha = sha256(data);
    const file = path.join(objects, `${sha}.${ext}`);
    if (fs.existsSync(file)) { kept++; return { sha256: sha, bytes: data.length }; }
    const body = ext === 'js' ? data : await encode(data);
    // A temporary name first: an interrupted run never leaves a truncated object behind.
    fs.writeFileSync(`${file}.tmp`, body);
    fs.renameSync(`${file}.tmp`, file);
    added++;
    return { sha256: sha, bytes: data.length };
  };

  const manifestFile = path.join(out, 'time-machine.json');
  const old = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : null;
  if (old && old.encoding !== encoding) throw new Error(`${manifestFile} uses ${old.encoding}; publish with --encoding ${old.encoding} or into a new directory`);
  const versions = { ...(old?.versions ?? {}) };

  const builds = fs.readdirSync(input).map((f) => /^tm-(v\d+\.\d+)\.wasm$/.exec(f)?.[1]).filter(Boolean)
    .filter((v) => !only || only.includes(v))
    .sort((a, b) => { const [x, y] = [a, b].map((v) => v.slice(1).split('.').map(Number)); return x[0] - y[0] || x[1] - y[1]; });
  if (!builds.length) throw new Error(`no tm-<version>.wasm in ${input}`);
  for (const v of builds) {
    const wasm = fs.readFileSync(path.join(input, `tm-${v}.wasm`));
    if (wasm.subarray(0, 4).toString('hex') !== '0061736d') throw new Error(`tm-${v}.wasm is not WebAssembly`);
    const own = path.join(input, `tm-${v}.wasm_exec.js`);
    const execFile = fs.existsSync(own) ? own : path.join(input, 'wasm_exec.js');
    if (!fs.existsSync(execFile)) throw new Error(`no wasm_exec.js for ${v} in ${input}`);
    const meta = path.join(input, `tm-${v}.json`);
    const extra = fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta, 'utf8')) : {};
    versions[v] = {
      era: extra.era ?? eraOf(v),
      ...(extra.tag ? { tag: extra.tag } : {}),
      wasm: await put(wasm, encoding),
      wasmExec: await put(fs.readFileSync(execFile), 'js'),
    };
    log(`${v}: era ${versions[v].era}, ${(wasm.length / 1e6).toFixed(1)} MB -> ${versions[v].wasm.sha256.slice(0, 12)}`);
  }

  const manifest = { format: FORMAT, objects: 'objects/', encoding, versions };
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + '\n');
  const sums = fs.readdirSync(objects).filter((f) => !f.endsWith('.tmp')).sort()
    .map((f) => `${sha256(fs.readFileSync(path.join(objects, f)))}  objects/${f}`);
  fs.writeFileSync(path.join(out, 'SHA256SUMS'), sums.join('\n') + '\n');
  return { manifest, added, kept };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = {};
  for (let i = 2; i < process.argv.length; i += 2) {
    const key = process.argv[i].replace(/^--/, '');
    if (!['in', 'out', 'encoding', 'only'].includes(key) || process.argv[i + 1] === undefined) {
      console.error(`usage: ${path.basename(process.argv[1])} --in <dir> --out <dir> [--encoding zstd|gzip] [--only v0.4,v1.5]`);
      process.exit(2);
    }
    args[key] = process.argv[i + 1];
  }
  if (!args.in || !args.out) { console.error('--in and --out are required'); process.exit(2); }
  try {
    const r = await publish({ input: path.resolve(args.in), out: path.resolve(args.out), encoding: args.encoding, only: args.only?.split(',') });
    console.log(JSON.stringify({ versions: Object.keys(r.manifest.versions), objects: { added: r.added, kept: r.kept } }));
  } catch (e) {
    console.error(`publish: ${e.message}`);
    process.exit(1);
  }
}
