// The labs of the course `deep` and its module exams end to end on the real
// emulator: every lab boots its machines in-process (profile lab-deep, and
// lab-node for the outside target), runs its setup, then the reference
// solution is TYPED into the learner's terminal line by line, as a learner
// would (interactive shells included), and after the lines of each goal that
// goal must pass (earlier goals stay done, as in the widgets), judged exactly as the widget does
// (goalFacts + evaluateCheck). Before the solution no goal may pass.
//
// Needs `npm run fetch:v86` and `npm run build:lab-image` with the lab-deep
// profile, and takes many minutes, so it runs only on request, in CI or in a
// pod on the workshop cluster, never on a laptop:
//
//   V86_DEEP=1 npx vitest run tests/deep-reallab-v86.test.ts --silent=false
//   V86_DEEP=ns,pid1 …   only these labs (lab ids)
//
// It prints a line per goal: pass, or FAIL with the check's message;
// V86_TRACE=1 adds the screens and the probes' output.

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { goalFacts, goalMachine, goalPredicates } from '../src/blocks/linux/reallab/spec';
import { attachOutside } from '../src/engine/labhost/outside';
import { createHost } from '../src/engine/v86/host';
import { V86Lab } from '../src/engine/v86/lab';
import type { MachineAssets, TransportFactory } from '../src/engine/v86/machine';
import type { Section } from '../src/core/types';
import { DEEP_LESSONS } from '../src/blocks/deep';
import { EXAM_LAB } from '../src/blocks/deep/m01/exam';
import { EXAM_LAB as EXAM_LAB_M02 } from '../src/blocks/deep/m02/exam';
import { EXAM_LAB as EXAM_LAB_M05 } from '../src/blocks/deep/m05/exam';
import type { DeepGoal, DeepLabProps } from '../src/blocks/deep/lab';
import { SOL_A } from './deep-sol-a';
import { SOL_B } from './deep-sol-b';
import { SOL_C } from './deep-sol-c';
import { SOL_HW } from './deep-sol-hw';
import { SOL_EXAM } from './deep-sol-exam';
import { SOL_M02 } from './deep-sol-m02';
import { SOL_M05 } from './deep-sol-m05';
import { SOL_M06 } from './deep-sol-m06';
import { SOL_M09_REAL } from './deep-sol-m09';

/** waitMs: wait at least this long after each line; maxMs: give a line this long to finish (default a minute). */
type Sol = { goal: string; lines: string[]; waitMs?: number; maxMs?: number }[];
const SOLUTIONS: Record<string, Sol> = { ...SOL_A, ...SOL_B, ...SOL_C, ...SOL_HW, ...SOL_EXAM, ...SOL_M02, ...SOL_M05, ...SOL_M06, ...SOL_M09_REAL };

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = `${root}public/v86/lab/`;
/** The kernel and initramfs the image's manifest names for a profile (lab-deep boots the lab kernel with cpu.max). */
type Boot = { kernel?: { file: string }; initrd?: { file: string } };
const manifest = existsSync(`${dir}manifest.json`) ? (JSON.parse(readFileSync(`${dir}manifest.json`, 'utf8')) as Boot & { profiles: Record<string, Boot> }) : null;
const bootFile = (profile: string, what: 'kernel' | 'initrd', fallback: string): string => manifest?.profiles[profile]?.[what]?.file ?? manifest?.[what]?.file ?? fallback;
const assets = (profile: string): MachineAssets => ({
  wasm: `${root}node_modules/v86/build/v86.wasm`,
  bios: `${root}public/v86/seabios.bin`,
  vgaBios: `${root}public/v86/vgabios.bin`,
  bzimage: `${dir}${bootFile(profile, 'kernel', 'vmlinuz-virt')}`,
  initrd: `${dir}${bootFile(profile, 'initrd', 'initramfs-lab')}`,
  fsJson: `${dir}${profile}.fs.json`,
  filesBase: `${dir}files/`,
  cmdline: 'rw root=host9p rootfstype=9p console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on psi=1',
  kernelSha: 'test',
});
const want = (process.env.V86_DEEP ?? '').split(',');
/** V86_TRACE=1 prints the screen after every typed line and the probes' output of a failing goal. */
const TRACE = !!process.env.V86_TRACE;
const enabled = !!process.env.V86_DEEP && existsSync(`${dir}lab-deep.fs.json`);
const on = (id: string) => enabled && (want.includes('1') || want.includes(id));

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};
const cleanup: (() => void)[] = [];
// A failed lab must not leave its machine running: the next lab on the
// runner would share the CPU with it.
const drain = () => cleanup.splice(0).forEach((f) => f());
afterEach(drain);
afterAll(drain);

/** Every distinct lab of the course and of its module exams, by id (a theory lesson's steps share its lab). */
function allLabs(): Map<string, DeepLabProps> {
  const labs = new Map<string, DeepLabProps>();
  const add = (s: Section) => {
    if (s.kind !== 'widget') return;
    const p = s.props as Record<string, unknown>;
    const lab = (s.widget === 'deep.step' ? p.lab : s.widget === 'linux.lab' ? p : null) as DeepLabProps | null;
    if (lab?.id && !labs.has(lab.id)) labs.set(lab.id, lab);
  };
  for (const l of DEEP_LESSONS) l.sections.forEach(add);
  labs.set(EXAM_LAB.id, EXAM_LAB);
  labs.set(EXAM_LAB_M02.id, EXAM_LAB_M02);
  labs.set(EXAM_LAB_M05.id, EXAM_LAB_M05);
  return labs;
}

async function boot(props: DeepLabProps): Promise<V86Lab> {
  const l = new V86Lab({
    transport: inProcess,
    assets: assets(props.machines[0].profile ?? 'lab-node'),
    nodes: props.machines.map((m, i) => ({ name: m.name, profile: m.profile ?? 'lab-node', ip: m.ip ?? `10.0.0.${11 + i}/24`, memoryMB: m.memoryMB, disks: m.disks })),
  });
  cleanup.push(() => l.dispose());
  if (props.outside) cleanup.push(attachOutside(l.switch));
  const t0 = performance.now();
  await l.start();
  for (const m of props.machines) for (const cmd of m.setup ?? []) {
    const r = await l.exec(m.name, cmd);
    if (r.exit) throw new Error(`setup on ${m.name} failed (${r.exit}): ${cmd}\n${r.out}`);
  }
  for (const m of props.machines) {
    const mm = l.machine(m.name);
    mm.watchPredicates(props.tasks.filter((g) => goalMachine(props, g) === m.name).flatMap(goalPredicates));
    for (const g of props.tasks) if (goalMachine(props, g) === m.name) mm.watchPaths((props.watch?.[g.id] ?? []).filter((w) => w.startsWith('/')));
  }
  console.log(`[${props.id}] boot + setup ${Math.round(performance.now() - t0)} ms`);
  return l;
}

async function judge(l: V86Lab, props: DeepLabProps): Promise<{ passed: Set<string>; say: Record<string, string>; reach: unknown[] }> {
  const passed = new Set<string>();
  const say: Record<string, string> = {};
  const reach: unknown[] = [];
  for (const m of props.machines) {
    const gs = props.tasks.filter((g) => goalMachine(props, g) === m.name);
    if (!gs.length) continue;
    const f = await goalFacts(props, m.name, l.machine(m.name), gs);
    reach.push(f.reach);
    for (const g of gs) {
      const r = evaluateCheck(g.check, f);
      if (r.pass) passed.add(g.id);
      else if (r.say) say[g.id] = r.say.en;
    }
  }
  return { passed, say, reach };
}

/** Type a line into the learner's terminal and wait until the screen is quiet at a prompt. */
async function type(l: V86Lab, name: string, line: string, waitMs = 0, maxMs = 60_000): Promise<string> {
  const m = l.machine(name);
  let screen = '';
  let last = performance.now();
  const off = m.onOutput((t) => {
    screen += t;
    last = performance.now();
  });
  m.write(`${line}\r`);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = setInterval(() => {
      const quiet = performance.now() - last > 600;
      const prompt = /[#$>] ?$/.test(screen.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').trimEnd() + ' ');
      if ((quiet && prompt && performance.now() - t0 > waitMs) || performance.now() - t0 > Math.max(waitMs, maxMs)) {
        clearInterval(tick);
        resolve();
      }
    }, 100);
  });
  off();
  return screen;
}

const labs = enabled ? allLabs() : new Map<string, DeepLabProps>();
/** Half an hour a lab, an hour for a lab on the Kubernetes node (module 2) and two hours for a module exam, which chains many steps and already takes 40-50 minutes on CI runners. */
const labTimeout = (id: string): number =>
  id.startsWith('exam.') ? 7_200_000 : labs.get(id)?.machines.some((m) => m.profile?.startsWith('lab-kube')) ? 3_600_000 : 1_800_000;

describe.skipIf(!enabled)('deep labs and module exams on the real emulator', () => {
  it('has a reference solution for every lab', () => {
    const missing = [...labs.keys()].filter((id) => !SOLUTIONS[id]);
    expect(missing).toEqual([]);
  });

  for (const [id, sol] of Object.entries(SOLUTIONS)) {
    if (id.startsWith('sim:')) continue;
    it.skipIf(!on(id))(`lab ${id}`, async () => {
      const props = labs.get(id);
      expect(props, `no lab with id ${id}`).toBeTruthy();
      const l = await boot(props!);
      const first = await judge(l, props!);
      console.log(`  before the solution: ${[...first.passed].join(', ') || 'nothing passes'}`);
      // Goals that pass on an absence ("the process is gone") are judged only in their turn.
      expect([...first.passed].filter((g) => !(props!.tasks as DeepGoal[]).find((t) => t.id === g)?.after)).toEqual([]);
      const done: string[] = [];
      // The widgets keep a goal done once it has passed (store.state.tasks), so
      // a later step may undo an earlier goal's state (`rm` removes what
      // `second` built): every goal must have passed at some point by now.
      const ever = new Set<string>();
      const term = props!.machines[0].name;
      for (const s of sol) {
        for (const line of s.lines) {
          const screen = await type(l, term, line, s.waitMs, s.maxMs);
          if (TRACE) console.log(`  $ ${line}\n${screen.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')}`);
        }
        done.push(s.goal);
        // A probe may fail once on a busy emulated node (a kubectl whose TLS
        // handshake timed out); the page asks again every few seconds, and so
        // does the test, a few times, before it calls a goal failed.
        let j = await judge(l, props!);
        for (const g of j.passed) ever.add(g);
        let bad = done.filter((g) => !ever.has(g));
        for (let i = 0; bad.length && i < 3; i++) {
          await new Promise((res) => setTimeout(res, 20_000));
          j = await judge(l, props!);
          for (const g of j.passed) ever.add(g);
          bad = done.filter((g) => !ever.has(g));
        }
        if (TRACE && bad.length) console.log(JSON.stringify(j.reach, null, 1));
        console.log(`  ${s.goal}: ${bad.length ? `FAIL ${bad.map((g) => `${g} (${j.say[g] ?? ''})`).join('; ')}` : 'pass'}`);
        expect(bad).toEqual([]);
      }
      l.dispose();
    }, labTimeout(id));
  }
});
