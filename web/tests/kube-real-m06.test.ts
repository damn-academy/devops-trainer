// Module 6 of Kubernetes Deep Dive on the real cluster: fixtures recorded
// from kube.wasm (tools/kube-wasm/test/record-facts.mjs, suite m06, in CI by
// .github/workflows/kube-wasm.yml) are mapped to facts.k8s, and the very
// checks of the lessons and the exam judge them as they judge the
// simulator: after the wrong attempt a task does not pass, after the
// solution it does. The fixtures' setups must stay those of the lessons.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { registry } from '../src/core/registry';
import type { Facts, Section, Task, TerminalSetup } from '../src/core/types';
import { auditDecisions, realK8sFacts, withRealNodeNames } from '../src/engine/kube-lite/real-facts';
import type { K8sSetup } from '../src/engine/kube-lite/state';
import type { Obj } from '../src/engine/kube-lite/util';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';

interface Fixture {
  note?: string;
  setup: { manifests: string[]; kubectl?: string[]; files?: Record<string, string> };
  list: Obj;
  audit: Obj[];
  transcript: { line: string; stdout: string; stderr: string; code: number }[];
}
const DIR = new URL('./fixtures/kube-real/', import.meta.url);
const fixture = (name: string): Fixture => JSON.parse(readFileSync(new URL(`${name}.json`, DIR), 'utf8'));

function facts(f: Fixture): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'vm', machine: 'laptop', kernel: '', at: '' },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/home/learner',
    hostname: 'laptop',
    vars: {},
    procs: [],
    files: {},
    term: { main: f.transcript.map((x) => ({ line: `kubectl ${x.line}`, exit: x.code, out: x.stdout + x.stderr })) },
    k8s: realK8sFacts(f.list, auditDecisions(f.audit.map((e) => JSON.stringify(e)).join('\n'))),
  };
}

function terminal(lessonId: string, sectionId: string): { setup: TerminalSetup; tasks: Task[] } {
  const s = registry.lessons.get(lessonId)!.sections.find((x) => x.id === sectionId) as Section & { kind: 'terminal' };
  return { setup: s.setup, tasks: s.tasks };
}
function examTask(id: string): { setup: TerminalSetup; tasks: Task[] } {
  const x = registry.exams.get('deep.exam.m06')!.tasks.find((t) => t.id === id)!;
  if (x.kind !== 'task') throw new Error(id);
  return { setup: x.setup, tasks: [x.task] };
}

// terminal, task, the fixture after the wrong attempt, the fixture after the solution
const CASES: [string, () => { setup: TerminalSetup; tasks: Task[] }, string, string, string][] = [
  ['deep.pv-pvc/try-bind', () => terminal('deep.pv-pvc', 'try-bind'), 'bind', 'm06-bind-wrong', 'm06-bind-right'],
  ['deep.pv-pvc/try-access', () => terminal('deep.pv-pvc', 'try-access'), 'access', 'm06-access-wrong', 'm06-access-right'],
  ['deep.pv-pvc/try-release', () => terminal('deep.pv-pvc', 'try-release'), 'release', 'm06-release-wrong', 'm06-release-right'],
  ['deep.pv-pvc/try-release', () => terminal('deep.pv-pvc', 'try-release'), 'reuse', 'm06-release-right', 'm06-reuse-right'],
  ['deep.volume-topology/try-topology', () => terminal('deep.volume-topology', 'try-topology'), 'why', 'm06-why-wrong', 'm06-why-right'],
  ['deep.volume-snapshots/try-crd', () => terminal('deep.volume-snapshots', 'try-crd'), 'explain', 'm06-crd-explain-wrong', 'm06-crd-explain-right'],
  ['deep.volume-snapshots/try-crd', () => terminal('deep.volume-snapshots', 'try-crd'), 'reject', 'm06-crd-explain-right', 'm06-crd-reject-right'],
  ['deep.volume-snapshots/try-crd', () => terminal('deep.volume-snapshots', 'try-crd'), 'fix', 'm06-crd-reject-right', 'm06-crd-fix-right'],
  ['deep.exam.m06/pending-mode', () => examTask('pending-mode'), 'pending', 'm06-exam-pending-mode-wrong', 'm06-exam-pending-mode-right'],
  ['deep.exam.m06/pending-size', () => examTask('pending-size'), 'pending', 'm06-exam-pending-size-wrong', 'm06-exam-pending-size-right'],
  ['deep.exam.m06/pending-selector', () => examTask('pending-selector'), 'pending', 'm06-exam-pending-selector-wrong', 'm06-exam-pending-selector-right'],
  ['deep.exam.m06/beyond-reserve', () => examTask('beyond-reserve'), 'beyond', 'm06-exam-beyond-reserve-wrong', 'm06-exam-beyond-reserve-right'],
];

describe('module 6 on the real cluster: the checks judge recorded facts', () => {
  for (const [where, get, id, wrong, right] of CASES) {
    it(`${where}/${id}`, () => {
      const t = get().tasks.find((x) => x.id === id)!;
      expect(t.real && 'simOnly' in t.real, 'the task runs on the real clusters').toBeFalsy();
      expect(evaluateCheck(t.check, facts(fixture(wrong))).pass, `${wrong} must not pass`).toBe(false);
      expect(evaluateCheck(t.check, facts(fixture(right))).pass, `${right} must pass`).toBe(true);
    });
  }

  it('records the lessons’ own setups, with the real node names', () => {
    const names = readdirSync(DIR).filter((n) => n.startsWith('m06-')).map((n) => n.replace(/\.json$/, ''));
    expect(names.length).toBeGreaterThanOrEqual(CASES.length);
    for (const [where, get, , wrong, right] of CASES)
      for (const name of [wrong, right]) {
        const k = get().setup.ext!.k8s as K8sSetup;
        const recorded = fixture(name).setup;
        expect(recorded.manifests.map((m) => m.trim()), `${where}: ${name}`).toEqual((k.manifests ?? []).map((m) => withRealNodeNames(m).trim()));
        expect(recorded.kubectl ?? [], `${where}: ${name}`).toEqual((k.kubectl ?? []).map(withRealNodeNames));
      }
  });

  it('gives the simulator the API server’s words for the snapshot CRDs', async () => {
    const { setup } = terminal('deep.volume-snapshots', 'try-crd');
    const real = [...fixture('m06-crd-reject-right').transcript, ...fixture('m06-crd-fix-right').transcript];
    const realOut = (re: RegExp) => real.map((x) => x.stdout + x.stderr).find((o) => re.test(o)) ?? '';
    const m = await createSimMachine(setup);
    const sim = async (line: string) => stripAnsi((await m.exec(line)).out);
    const refusal = /The VolumeSnapshot "orders-snap" is invalid: spec\.source: Invalid value: exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set/;
    expect(realOut(refusal)).toMatch(refusal);
    expect(await sim('kubectl apply -f snapshot.yaml')).toMatch(refusal);
    const immutable = /spec\.source\.persistentVolumeClaimName: Invalid value: "other": persistentVolumeClaimName is immutable/;
    expect(realOut(immutable)).toMatch(immutable);
    await sim("sed -i '/volumeSnapshotContentName/d' snapshot.yaml");
    await sim('kubectl apply -f snapshot.yaml');
    expect(await sim(`kubectl patch volumesnapshot orders-snap --type merge -p '{"spec":{"source":{"persistentVolumeClaimName":"other"}}}'`)).toMatch(immutable);
  });

  it('shows the scheduler’s event of the node conflict in the real words', () => {
    const out = fixture('m06-why-right').transcript.map((x) => x.stdout).join('\n');
    expect(out).toMatch(/didn't match PersistentVolume's node affinity/);
    expect(out).toMatch(/kuberoot-000001/);
  });
});
