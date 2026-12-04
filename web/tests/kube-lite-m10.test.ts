// Module 10 of Kubernetes Deep Dive (lesson 6, the ValidatingAdmissionPolicy
// that wants images from registry.lab pinned by a digest) in the kube-lite
// simulator, compared line by line with the reference transcript recorded on
// the real kube-apiserver 1.37 in kube.wasm (fixtures/kube-wasm-m10,
// tools/kube-wasm/test/record-m10.mjs). The comparison is the one of module 7
// (tests/kube-lite-m07.test.ts): volatile parts are normalised, `#loose`
// lines need only match their pattern.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FILES } from '../src/blocks/deep/m10/files';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import kubeModule from '../src/engine/kube-lite/module';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));

const DIR = path.join(__dirname, 'fixtures/kube-wasm-m10');

interface Step { line: string; code: number; stdout: string; stderr: string; loose?: string }

function normalise(text: string): string {
  const table = /^\S.*\s(AGE|LAST SEEN)(\s|$)/.test(text.split('\n')[0] ?? '');
  let s = text.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<uid>').replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, '<time>');
  if (table) s = s.replace(/(^|\s)\d+[smhd](\d+[smh])?(?=\s|$)/gm, '$1<age>');
  return s.split('\n').map((l) => l.replace(/(\S) {2,}/g, '$1 ').trimEnd()).join('\n');
}

const indent = (s: string) => s.replace(/\n$/, '').split('\n').map((l) => '    | ' + l).join('\n');
const scenarios = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

describe('module 10 in kube-lite matches the real API server', () => {
  it('has a recording for every scenario', () => {
    const sh = fs.readdirSync(DIR).filter((f) => f.endsWith('.sh')).map((f) => f.replace(/\.sh$/, '.json'));
    expect(scenarios).toEqual(sh.sort());
  });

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
    expect(diffs.join('\n\n')).toBe('');
    expect(i).toBe(rec.steps.length);
  });
});
