// The published lab engine carries the upstream licences and a notice of
// changes (Apache License 2.0, section 4): tools/cozy-wasm/publish.mjs and
// tools/kube-wasm/publish-node.mjs run here on small stand-in inputs, and
// the output must hold NOTICE and LICENSES/ with every text it names.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');
const sha256 = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');
const run = (script: string, args: string[]) => spawnSync(process.execPath, [path.join(ROOT, script), ...args], { encoding: 'utf8' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'publish-licenses-'));

/** The licence files NOTICE points to exist and are the vendored texts. */
function checkNotice(out: string, names: string[]) {
  const notice = fs.readFileSync(path.join(out, 'NOTICE'), 'utf8');
  const refs = [...new Set([...notice.matchAll(/LICENSES\/(\w[\w.-]*\w)/g)].map((m) => m[1]))].sort();
  expect(refs).toEqual([...names].sort());
  for (const n of names) {
    expect(fs.readFileSync(path.join(out, 'LICENSES', n))).toEqual(fs.readFileSync(path.join(ROOT, 'tools/licenses/texts', n)));
  }
  expect(fs.readdirSync(path.join(out, 'LICENSES')).sort()).toEqual([...names].sort());
  return notice;
}

describe('licences of the published lab engine', () => {
  it('names the versions the build scripts build', () => {
    const notice = fs.readFileSync(path.join(ROOT, 'tools/licenses/notice.mjs'), 'utf8');
    const def = (file: string, v: string) => new RegExp(`${v}=\\$\\{${v}:-([^}]+)\\}`).exec(fs.readFileSync(path.join(ROOT, file), 'utf8'))?.[1];
    expect(notice).toContain(`version: '${def('tools/cozy-wasm/build.sh', 'COZYSTACK_VERSION')}', url: 'https://github.com/cozystack/cozystack/tree/`);
    expect(notice).toContain(`version: '${def('tools/kube-wasm/build.sh', 'K8S_VERSION')}', url: 'https://github.com/kubernetes/kubernetes/tree/`);
  });

  it('publish.mjs writes NOTICE and the licences next to cozy.wasm and the console', () => {
    const dir = tmp();
    const inp = path.join(dir, 'in');
    const out = path.join(dir, 'out');
    fs.mkdirSync(path.join(inp, 'console/assets'), { recursive: true });
    for (const f of ['cozy.wasm', 'kube.wasm', 'wasm_exec.js']) fs.writeFileSync(path.join(inp, f), `stand-in ${f}`);
    fs.writeFileSync(path.join(inp, 'bundle.json'), JSON.stringify({ format: 'dt.cozystack-bundle/v1', cozystack: 'v1.8.0' }));
    fs.writeFileSync(path.join(inp, 'console/index.html'), '<html><head></head><body></body></html>');
    fs.writeFileSync(path.join(inp, 'console/assets/app.js'), 'console.log(1)');
    const args = ['--cozy-wasm', `${inp}/cozy.wasm`, '--bundle', `${inp}/bundle.json`, '--kube-wasm', `${inp}/kube.wasm`,
      '--wasm-exec', `${inp}/wasm_exec.js`, '--console', `${inp}/console`, '--out', out];
    const r = run('tools/cozy-wasm/publish.mjs', args);
    expect(r.status, r.stderr).toBe(0);
    const notice = checkNotice(out, ['cozystack.LICENSE', 'go.LICENSE', 'kamaji.LICENSE', 'kamaji.NOTICE', 'kubernetes.LICENSE', 'mariadb-operator.LICENSE', 'rabbitmq-cluster-operator.LICENSE']);
    for (const f of ['cozy.wasm', 'cozystack-bundle.json', 'kube.wasm, wasm_exec.js', 'console/']) expect(notice).toContain(`\n${f}\n`);
    for (const p of ['tools/cozy-wasm/patches/*.patch', 'tools/kube-wasm/patches/*.patch', 'https://github.com/cozystack/cozystack/tree/v1.8.0', 'Kamaji']) expect(notice).toContain(p);
    // Every path of this repository the notice names exists.
    for (const m of notice.matchAll(/\b(tools\/[\w./*-]+[\w*])/g)) {
      const p = m[1].replace(/\/\*\.patch$/, '');
      expect(fs.existsSync(path.join(ROOT, p)), p).toBe(true);
    }

    fs.writeFileSync(path.join(inp, 'bundle.json'), JSON.stringify({ format: 'dt.cozystack-bundle/v1', cozystack: 'v1.9.0' }));
    const wrong = run('tools/cozy-wasm/publish.mjs', args.map((a) => (a === out ? `${out}-2` : a)));
    expect(wrong.status).not.toBe(0);
    expect(wrong.stderr).toContain('the bundle is of Cozystack v1.9.0');
  });

  it('publish-node.mjs writes NOTICE and the licences and lists them in SHA256SUMS', () => {
    const dir = tmp();
    const cp = path.join(dir, 'cp');
    fs.mkdirSync(cp);
    const core = path.join(dir, 'core.wasm');
    fs.writeFileSync(core, 'stand-in core');
    const image = Buffer.alloc(300 * 1024, 7);
    fs.writeFileSync(path.join(dir, 'disk.img'), image);
    const obj = (text: string) => {
      const data = Buffer.from(text);
      fs.writeFileSync(path.join(cp, `${sha256(data)}.bin`), data);
      return { sha256: sha256(data), bytes: data.length };
    };
    const smp = { format: 'dt.rv64.smp/v1', wasmSha256: sha256(fs.readFileSync(core)), disk: { version: sha256(image), bytes: image.length },
      cpus: [obj('cpu0')], device: obj('device'), control: obj('control'), mail: obj('mail'), ram: [{ object: obj('ram0') }] };
    fs.writeFileSync(path.join(cp, 'smp.json'), JSON.stringify(smp));
    fs.writeFileSync(path.join(cp, 'kube-state.json'), '{}');
    fs.writeFileSync(path.join(dir, 'media.json'), JSON.stringify({ version: sha256(image), bytes: image.length, join: { offset: 0, bytes: 512 }, source: 'f'.repeat(64) }));
    fs.writeFileSync(path.join(dir, 'kube.wasm'), 'stand-in kube.wasm');
    fs.writeFileSync(path.join(dir, 'wasm_exec.js'), 'stand-in wasm_exec');
    const out = path.join(dir, 'out');
    const r = run('tools/kube-wasm/publish-node.mjs', ['--checkpoint', cp, '--media', `${dir}/media.json`, '--image', `${dir}/disk.img`,
      '--kube-wasm', `${dir}/kube.wasm`, '--wasm-exec', `${dir}/wasm_exec.js`, '--core', core, '--out', out, '--encoding', 'gzip']);
    expect(r.status, r.stderr).toBe(0);
    const notice = checkNotice(out, ['go.LICENSE', 'kubernetes.LICENSE']);
    expect(notice).toContain('https://github.com/kubernetes/kubernetes/tree/v1.37.2');
    expect(notice).toContain('tools/kube-wasm/patches/*.patch');
    expect(notice.replace(/\s+/g, " ")).toContain(`the kuberoot RV64 worker medium ${sha256(image)}`);
    const sums = fs.readFileSync(path.join(out, 'SHA256SUMS'), 'utf8');
    for (const f of ['NOTICE', 'LICENSES/go.LICENSE', 'LICENSES/kubernetes.LICENSE']) expect(sums).toContain(`  ${f}\n`);
  });
});
