// Module 8 of Kubernetes Deep Dive (custom resources) in the kube-lite
// simulator, compared line by line with the reference transcripts recorded
// on the real kube-apiserver 1.37 in kube.wasm (fixtures/kube-wasm-m08,
// tools/kube-wasm/test/record-m08.mjs). Only the volatile parts are
// normalised: UIDs, timestamps, ages, resourceVersions, ClusterIPs.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FILES } from '../src/blocks/deep/m08/files';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import kubeModule from '../src/engine/kube-lite/module';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));

const DIR = path.join(__dirname, 'fixtures/kube-wasm-m08');

interface Step { line: string; code: number; stdout: string; stderr: string; loose?: string }

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** The terminal text with its volatile parts replaced; column padding collapses with them. */
function normalise(text: string): string {
  const table = /^\S.*\s(AGE|CREATED AT)(\s|$)/m.test(text);
  let s = text
    .replace(UUID, '<uid>')
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, '<time>')
    .replace(/resourceVersion: "\d+"/g, 'resourceVersion: "<rv>"')
    .replace(/\b10\.\d+\.\d+\.\d+\b/g, '<ip>');
  if (table) s = s.replace(/(^|\s)(\d+[smhd](\d+[smh])?|<invalid>)(?=\s|$)/gm, '$1<age>');
  return s.split('\n').map((l) => l.replace(/(\S) {2,}/g, '$1 ').replace(/\t/g, ' ').trimEnd()).join('\n');
}

const indent = (s: string) => s.replace(/\n$/, '').split('\n').map((l) => '    | ' + l).join('\n');

const scenarios = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

describe('module 8 in kube-lite matches the real API server', () => {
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
      if (step.loose) {
        if (!new RegExp(step.loose).test(r.out)) diffs.push(`${line}\n  does not match /${step.loose}/\n${indent(r.out)}`);
      } else {
        const want = normalise(step.stdout + step.stderr);
        const got = normalise(r.out);
        if (got !== want) diffs.push(`${line}\n  recorded\n${indent(want)}\n  got\n${indent(got)}`);
      }
    }
    if (diffs.length && process.env.M08_DEBUG) console.log(`=== ${file}\n${diffs.join('\n\n')}`);
    expect(diffs.join('\n\n')).toBe('');
    expect(i).toBe(rec.steps.length);
  });
});
