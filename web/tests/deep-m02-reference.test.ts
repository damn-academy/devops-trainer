// Module 2 of Kubernetes Deep Dive on any real lab-kube node, without the
// emulator: for every lab of the module (the theory lessons' labs, the
// practice labs, the exam) it resets the node, runs the lab's setup, then the
// reference solution of tests/deep-sol-m02.ts goal by goal, collects the
// lab's probes and evaluates each goal's own check, as the widget does. The
// same solutions run on the real emulator in deep-reallab-v86.test.ts; this
// test is the quick way to try them on a node prepared like the lab image
// (scripts/lab-kube), for example a privileged i386 Alpine pod entered
// through nsenter. The node is reached through the command in DEEP_M02_EXEC
// (a JSON array; the script goes to its stdin):
//
//   DEEP_M02_EXEC='["kubectl","exec","-i","node","--","sh","-s"]' \
//     npx vitest run tests/deep-m02-reference.test.ts --silent=false
//
// DEEP_M02_ONLY=<lab id>,… runs only those labs; DEEP_M02_REPORT=<file>
// writes the PASS/FAIL lines there. It takes about forty minutes.

import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import type { Facts, Section } from '../src/core/types';
import type { LabProbe } from '../src/blocks/linux/reallab/spec';
import type { DeepLabProps } from '../src/blocks/deep/lab';
import { M02_LESSONS } from '../src/blocks/deep/m02';
import { EXAM_LAB } from '../src/blocks/deep/m02/exam';
import { SOL_M02 } from './deep-sol-m02';

const prefix: string[] | null = process.env.DEEP_M02_EXEC ? JSON.parse(process.env.DEEP_M02_EXEC) : null;
const only = process.env.DEEP_M02_ONLY ? new Set(process.env.DEEP_M02_ONLY.split(',')) : null;
const report = process.env.DEEP_M02_REPORT;

function sh(script: string, timeoutMs = 600_000): { out: string; exit: number } {
  const r = spawnSync(prefix![0], prefix!.slice(1), { input: script, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 << 20 });
  return { out: `${r.stdout ?? ''}${r.stderr ?? ''}`, exit: r.status ?? -1 };
}

/** Back to a freshly booted node: no pods, no lesson files, the kubelet standalone (a lab's setup brings the API back). */
const RESET = [
  'kill $(cat /run/lab-logger.pid 2>/dev/null) 2>/dev/null; rm -f /run/lab-logger.pid',
  'rm -f /etc/kubernetes/manifests/*',
  'if [ -f /etc/kubernetes/kubelet.kubeconfig ]; then kubectl delete pod --all --force --grace-period=0 >/dev/null 2>&1; kubectl delete cm --all >/dev/null 2>&1; kubectl delete secret --all >/dev/null 2>&1; fi',
  'pkill -f "lab-api up" 2>/dev/null; lab-api down >/dev/null 2>&1; pkill -9 -x etcd 2>/dev/null; pkill -9 -x kube-apiserver 2>/dev/null; true',
  'rm -rf /root/* /root/.logger-spec.json /var/log/shipped.log /var/log/lab-logger-stop /var/log/lab-logger-codes /tmp/ship.log',
  'for i in $(seq 1 40); do [ -z "$(crictl pods -q 2>/dev/null)" ] && break; crictl rmp -af >/dev/null 2>&1; sleep 3; done',
  // Containers whose sandbox containerd no longer knows (a restarted containerd keeps its shims).
  'pkill -9 -f containerd-shim 2>/dev/null; pkill -9 -f "^/pause" 2>/dev/null; true',
].join('\n');

function labsOfModule(): Map<string, DeepLabProps> {
  const labs = new Map<string, DeepLabProps>();
  const add = (s: Section) => {
    if (s.kind !== 'widget') return;
    const p = s.props as Record<string, unknown>;
    const lab = (s.widget === 'deep.step' ? p.lab : s.widget === 'linux.lab' ? p : null) as DeepLabProps | null;
    if (lab?.id && !labs.has(lab.id)) labs.set(lab.id, lab);
  };
  for (const l of M02_LESSONS) l.sections.forEach(add);
  labs.set(EXAM_LAB.id, EXAM_LAB);
  return labs;
}

const log = (line: string) => {
  console.log(line);
  if (report) appendFileSync(report, `${line}\n`);
};

describe.skipIf(!prefix)('module 2 on a real Kubernetes node', () => {
  const labs = labsOfModule();

  it('has a reference solution for every lab of the module', () => {
    expect([...labs.keys()].filter((id) => !SOL_M02[id])).toEqual([]);
  });

  for (const [id, sol] of Object.entries(SOL_M02)) {
    if (only && !only.has(id)) continue;
    it(`lab ${id}: every goal passes its own check right after its lines`, () => {
      const lab = labs.get(id)!;
      const s = sh([RESET, ...(lab.machines[0].setup ?? [])].join('\n'), 900_000);
      log(`## ${id} (setup exit ${s.exit})`);
      const failed: string[] = [];
      // Before the solution no goal passes, except those read after the lab.
      const reach0: Record<string, { exit: number; out: string }> = {};
      for (const p of (lab.probes ?? []) as LabProbe[]) reach0[p.id] = sh(p.cmd, 120_000);
      const f0 = { reach: reach0, term: { main: [] } } as unknown as Facts;
      const early = lab.tasks.filter((g) => !(g as { after?: boolean }).after && evaluateCheck(g.check, f0).pass).map((g) => g.id);
      if (early.length) {
        log(`FAIL ${id}: passes before the solution: ${early.join(', ')}`);
        failed.push(...early.map((g) => `before:${g}`));
      }
      const term: { cmd: string; out: string }[] = [];
      const ever = new Set<string>();
      for (const step of sol) {
        const t0 = Date.now();
        const r = sh(step.lines.join('\n'));
        term.push({ cmd: step.lines.join('\n'), out: r.out });
        const reach: Record<string, { exit: number; out: string }> = {};
        for (const p of (lab.probes ?? []) as LabProbe[]) reach[p.id] = sh(p.cmd, 120_000);
        const f = { reach, term: { main: term.slice(-12) } } as unknown as Facts;
        for (const g of lab.tasks) if (evaluateCheck(g.check, f).pass) ever.add(g.id);
        const pass = ever.has(step.goal);
        log(`${pass ? 'PASS' : 'FAIL'} ${id}/${step.goal} (${Math.round((Date.now() - t0) / 1000)} s)`);
        if (!pass) {
          failed.push(step.goal);
          log(r.out.trimEnd().split('\n').slice(-30).map((x) => `  | ${x}`).join('\n'));
          for (const [k, v] of Object.entries(reach)) log(`  probe ${k} (exit ${v.exit}): ${v.out.slice(0, 2000).replace(/\n/g, '⏎')}`);
        }
      }
      expect(failed, id).toEqual([]);
    }, 3_600_000);
  }
});
