// Module 7 of Kubernetes Deep Dive (access, identity, admission) in the
// kube-lite simulator, compared line by line with the reference transcripts
// recorded on the real kube-apiserver 1.37 in kube.wasm
// (fixtures/kube-wasm-m07, tools/kube-wasm/test/record-m07.mjs). Only the
// volatile parts are normalised: UIDs, timestamps, ages, tokens,
// resourceVersions, generated name suffixes, credential ids, ClusterIPs.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FILES } from '../src/blocks/deep/m07/files';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import kubeModule from '../src/engine/kube-lite/module';
import { base64 } from '../src/engine/terminal/commands/base64';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, base64, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));

const DIR = path.join(__dirname, 'fixtures/kube-wasm-m07');

interface Step { line: string; code: number; stdout: string; stderr: string; loose?: string; audit?: boolean }

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** The terminal text with its volatile parts replaced; column padding collapses with them. */
export function normalise(text: string): string {
  const table = /^\S.*\s(AGE|LAST SEEN)(\s|$)/.test(text.split('\n')[0] ?? '');
  let s = text
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '<token>')
    .replace(/X509SHA256=[0-9a-f]+/g, 'X509SHA256=<id>')
    .replace(UUID, '<uid>')
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, '<time>')
    .replace(/resourceVersion: "\d+"/g, 'resourceVersion: "<rv>"')
    .replace(/kube-api-access-[a-z0-9]{5}/g, 'kube-api-access-<x>')
    .replace(/\b([a-z][a-z0-9-]*?)-[a-f0-9]{8,10}-[a-z0-9]{5}\b/g, '$1-<rs>-<x>')
    .replace(/\b([a-z][a-z0-9-]*?)-[a-f0-9]{8,10}\b/g, '$1-<rs>')
    .replace(/\b10\.\d+\.\d+\.\d+\b/g, '<ip>');
  if (table) s = s.replace(/(^|\s)\d+[smhd](\d+[smh])?(?=\s|$)/gm, '$1<age>');
  return s.split('\n').map((l) => l.replace(/(\S) {2,}/g, '$1 ').trimEnd()).join('\n');
}

/** The fields of an audit event the comparison looks at (see the module 7 brief). */
function auditKey(e: Record<string, any>): Record<string, unknown> {
  const ann: Record<string, string> = e.annotations ?? {};
  const values: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(ann)) {
    if (k === 'authorization.k8s.io/decision' || k.startsWith('pod-security.kubernetes.io/')) values[k] = v;
    else if (k === 'validation.policy.admission.k8s.io/validation_failure') values[k] = JSON.parse(v);
    else values[k] = '<present>';
  }
  return {
    verb: e.verb,
    requestURI: String(e.requestURI).split('?')[0],
    objectRef: e.objectRef,
    user: e.user?.username,
    impersonated: e.impersonatedUser?.username,
    code: e.responseStatus?.code,
    annotations: values,
  };
}

const indent = (s: string) => s.replace(/\n$/, '').split('\n').map((l) => '    | ' + l).join('\n');

const scenarios = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

describe('module 7 in kube-lite matches the real API server', () => {
  it.each(scenarios)('%s', async (file) => {
    const rec = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')) as { steps: Step[] };
    const script = fs.readFileSync(path.join(DIR, file.replace(/\.json$/, '.sh')), 'utf8');
    const m = await createSimMachine({ ext: { k8s: {} } }, { registry });
    const home = m.user().home;
    let i = 0;
    const diffs: string[] = [];
    for (const raw of script.split('\n')) {
      const line = raw.trim();
      if (!line || (line.startsWith('#') && !line.startsWith('#file '))) continue;
      if (line.startsWith('#file ')) {
        const name = line.slice(6).trim();
        m.rootFs.writeFile(`${home}/${name}`, FILES[name]);
        continue;
      }
      const step = rec.steps[i++];
      expect(step.line, 'scenario and recording are in step').toBe(line);
      if (line.startsWith('sleep ')) {
        expect((await m.exec(`cluster ff ${line.slice(6)}s`)).exit).toBe(0);
        continue;
      }
      const r = await m.exec(line);
      if (r.exit !== step.code) diffs.push(`${line}\n  exit ${r.exit}, recorded ${step.code}\n${indent(r.out)}`);
      if (step.audit) {
        const want = step.stdout.split('\n').filter(Boolean).map((l) => auditKey(JSON.parse(l)));
        const got = r.out.split('\n').filter(Boolean).map((l) => { try { return auditKey(JSON.parse(l)); } catch { return { notJson: l }; } });
        if (JSON.stringify(got) !== JSON.stringify(want)) diffs.push(`${line}\n  audit\n${indent(want.map((e) => JSON.stringify(e)).join('\n'))}\n  got\n${indent(got.map((e) => JSON.stringify(e)).join('\n'))}`);
      } else if (step.loose) {
        if (!new RegExp(step.loose).test(r.out)) diffs.push(`${line}\n  does not match /${step.loose}/\n${indent(r.out)}`);
      } else {
        const want = normalise(step.stdout + step.stderr);
        const got = normalise(r.out);
        if (got !== want) diffs.push(`${line}\n  recorded\n${indent(want)}\n  got\n${indent(got)}`);
      }
    }
    if (diffs.length && process.env.M07_DEBUG) console.log(`=== ${file}\n${diffs.join('\n\n')}`);
    expect(diffs.join('\n\n')).toBe('');
    expect(i).toBe(rec.steps.length);
  });
});

describe('a kubeconfig user without credentials', () => {
  it('makes kubectl ask for a user name on an https cluster, as kubectl 1.37 does, and stays the named user elsewhere', async () => {
    const m = await createSimMachine({ ext: { k8s: {} } }, { registry });
    await m.exec('kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true');
    await m.exec('kubectl config set-credentials nobody');
    await m.exec('kubectl config set-context nobody --cluster=tls --user=nobody');
    const r = await m.exec('kubectl --context=nobody get pods');
    expect(r.exit).toBe(1);
    expect(r.out).toContain('Please enter Username: ');
    expect(r.out).toContain('error: EOF');
    // A context whose user the kubeconfig does not list stays the trainer's user of that name.
    await m.exec('kubectl config set-context reader --user=reader');
    expect((await m.exec('kubectl --context=reader get pods')).out).toContain('User "reader" cannot list resource "pods"');
  });
});
