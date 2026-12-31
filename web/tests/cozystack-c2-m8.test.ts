// Module 8 of «Оператор платформы Cozystack» (capacity): the module shape,
// the lesson order, the facts quoted from live-2026-12-17/claim2,
// stand-luks-2026-12-24/05 and 11 and v1.8.0, and the simulator lab
// c2.capacity: its registration, the numbers of its model and its goals
// checked on the model's state, including the hints of the typical wrong paths.

import { describe, expect, it } from 'vitest';
import { M8_CONCEPTS, M8_LESSONS, M8_MODULE, M8_QUIZ } from '../src/blocks/cozystack/c2/m8';
import { C2_SIM_LABS } from '../src/blocks/cozystack/c2/sim';
import {
  altairMachines, layout, placementShort,
  CAPACITY, CAPACITY_PARTS, CPU_RATIO, FREE_N1, FREE_NOW, NODE, NODE_NAMES, PODS, USED_MEMORY, after, cpuRequestRight, decisionRight, drainPlan, emptyCap, freeRight, headroomRight, machinesFor, num, smallQuota, smallerRight, sum, verdictRight, type CapFacts, type CapState,
} from '../src/blocks/cozystack/c2/sim/capacity';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

checkCourseModule(C2_SHAPE, 'C2 module 8', M8_LESSONS, M8_CONCEPTS, M8_QUIZ, {}, 'cozystack-platform-operator.m8-final', []);

it('lists the module 8 lessons in order', () => {
  expect(M8_MODULE.lessons).toEqual(['node-load', 'instance-load', 'lab-capacity', 'm8-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M8_MODULE.title.ru).toBe('Модуль 8. Ёмкость');
  expect(M8_LESSONS.map((l) => l.minutes)).toEqual([25, 20, 45, 15]);
});

it('runs the lab lesson on the registered simulator lab', () => {
  const lab = M8_LESSONS.find((l) => l.id.endsWith('.lab-capacity'))!;
  const w = lab.sections.find((s) => s.kind === 'widget');
  expect(w && w.kind === 'widget' && w.widget).toBe('cozystack.sim');
  expect(w && w.kind === 'widget' && (w.props as { lab: string }).lab).toBe('c2.capacity');
  expect(C2_SIM_LABS['c2.capacity']).toBe(CAPACITY as unknown);
});

it('uses the story customers, not ACME', () => {
  expect(JSON.stringify(M8_LESSONS) + JSON.stringify(M8_QUIZ) + JSON.stringify(CAPACITY_PARTS)).not.toMatch(/ACME/i);
});

it('quotes the ratios and the recorded quotas verbatim', () => {
  const all = JSON.stringify(M8_LESSONS) + JSON.stringify(M8_QUIZ);
  // packages/core/platform/values.yaml:942–945
  expect(all).toContain('  cpuAllocationRatio: 10\\n  memoryAllocationRatio: 1');
  // live-2026-12-17/claim2-vm-memory-growth.txt
  expect(all).toContain('  memory                         8608Mi (82%)     1356958208Ki (12688%)');
  // stand-luks-2026-12-24/05
  expect(all).toContain('tenant-quota   requests.cpu: 200m/400m, requests.memory: 4632Mi/6442450944, requests.storage: 1073741824/20Gi   limits.cpu: 2/4, limits.memory: 4632Mi/6Gi   9m32s');
  // stand-luks-2026-12-24/11
  expect(all).toContain('tenant-quota   requests.cpu: 1150m/1200m, requests.memory: 1280Mi/30064771072, requests.storage: 4Gi/60Gi   limits.cpu: 4858m/12, limits.memory: 4864Mi/28Gi   24m');
  expect(all).toContain('limits.cpu: 16508m/30, limits.memory: 13492643Ki/40Gi   43m');
});

describe('the capacity model', () => {
  it('keeps every node within its memory and adds up to the numbers the lab expects', () => {
    for (const n of NODE_NAMES) expect(sum(PODS.filter((p) => p.node === n), 'memory'), n).toBeLessThanOrEqual(NODE.memory);
    expect(USED_MEMORY).toBe(530);
    expect(FREE_NOW).toBe(190);
    expect(FREE_N1).toBe(70);
    for (const p of PODS) if (p.tenant !== 'tenant-root') expect(p.cpuRequest).toBeCloseTo(p.cpuLimit / CPU_RATIO);
    expect(sum(PODS, 'cpuRequest')).toBeLessThan((NODE.cpu * NODE_NAMES.length) / 6);
  });

  it('fits the pods of any one freed node on the others before the order', () => {
    for (const n of NODE_NAMES) expect(drainPlan(n).stuck, n).toEqual([]);
  });

  it('reads the numbers a learner types', () => {
    expect(num('4')).toBe(4);
    expect(num('4000m')).toBe(4);
    expect(num('190 ГиБ')).toBe(190);
    expect(num('70Gi')).toBe(70);
    expect(num('4,5')).toBe(4.5);
    expect(num('много')).toBeNull();
  });

  const solved = (): CapState => ({ ...emptyCap(), cpuRequest: '4', freeNow: '190', freeN1: '70', verdictCpu: 'yes', verdictMemory: 'no', quotaCpu: '44', quotaMemory: '176', decision: 'nodes', nodes: 1 });
  const facts = (s: CapState): CapFacts => ({ done: new Map(), now: 0, s });
  const goal = (id: string) => CAPACITY_PARTS.flatMap((p) => p.goals).find((g) => g.id === id)!;

  it('passes every goal on the solved state', () => {
    const s = solved();
    expect(cpuRequestRight(s) && freeRight(s) && verdictRight(s) && headroomRight(s) && decisionRight(s)).toBe(true);
    for (const p of CAPACITY_PARTS) for (const g of p.goals) expect(g.check(facts(s)), g.id).toBe(true);
  });

  it('accepts every decision that leaves room for one node, and only those', () => {
    expect(decisionRight({ ...solved(), quotaMemory: '200', nodes: 1 })).toBe(false);
    expect(decisionRight({ ...solved(), quotaMemory: '200', nodes: 2 })).toBe(true);
    expect(decisionRight({ ...solved(), decision: 'move', move: 'tenant-vellum-analytics' })).toBe(true);
    expect(decisionRight({ ...solved(), decision: 'move', move: 'tenant-vellum-nordline' })).toBe(true);
    expect(decisionRight({ ...solved(), decision: 'move', move: 'tenant-vellum-orders' })).toBe(false);
    expect(decisionRight({ ...solved(), decision: 'move', move: '' })).toBe(false);
    // A smaller quota of the customer's tenant: 16 CPUs and 64 GiB fit with one node freed (530 + 64 <= 600).
    expect(decisionRight({ ...solved(), decision: 'smaller', smallCpu: '16', smallMemory: '64' })).toBe(true);
    expect(decisionRight({ ...solved(), decision: 'smaller', smallCpu: '20', smallMemory: '70' })).toBe(true);
    expect(decisionRight({ ...solved(), decision: 'smaller', smallCpu: '20', smallMemory: '80' })).toBe(false);
    // The quota of part 2 is not a reduction, and a quota without room for one machine and its migration pod is no decision.
    expect(smallerRight({ ...solved(), smallCpu: '44', smallMemory: '200' })).toBe(false);
    expect(smallerRight({ ...solved(), smallCpu: '4', smallMemory: '64' })).toBe(false);
    expect(smallerRight({ ...solved(), smallCpu: '16', smallMemory: '' })).toBe(false);
    expect(after({ ...solved(), decision: 'nodes', nodes: 2 }).n1).toBe(840);
  });

  it('explains the typical wrong paths', () => {
    expect(goal('cpu').why!(facts({ ...solved(), cpuRequest: '40' }))!.ru).toMatch(/лимиты квоты/);
    expect(goal('free').why!(facts({ ...solved(), freeN1: '190' }))!.ru).toMatch(/120\u00a0ГиБ/);
    expect(goal('verdict').why!(facts({ ...solved(), verdictMemory: 'yes' }))!.ru).toMatch(/освободить не получится/);
    expect(goal('headroom').why!(facts({ ...solved(), quotaCpu: '40' }))!.ru).toMatch(/migrationRejectedByResourceQuota/);
    expect(goal('decision').why!(facts({ ...solved(), quotaMemory: '200', nodes: 1 }))!.ru).toMatch(/не хватает 10\u00a0ГиБ/);
    expect(headroomRight({ ...solved(), quotaMemory: '160' })).toBe(false);
    expect(goal('decision').why!(facts({ ...solved(), decision: 'smaller', smallCpu: '44', smallMemory: '176' }))!.ru).toMatch(/176\u00a0ГиБ больше/);
    expect(goal('decision').why!(facts({ ...solved(), decision: 'smaller', smallCpu: '4', smallMemory: '16' }))!.ru).toMatch(/не помещается даже одна машина/);
  });

  it('shows what a reduced quota of the customer holds', () => {
    // u1.xlarge is 4 CPUs and 16 GiB; one machine's worth stays free for the target pod of a migration.
    expect(machinesFor(44, 176)).toBe(10);
    expect(machinesFor(16, 64)).toBe(3);
    expect(machinesFor(8, 64)).toBe(1);
    expect(machinesFor(4, 16)).toBe(0);
    expect(smallQuota({ ...solved(), smallCpu: '16', smallMemory: '64Gi' })).toEqual({ cpu: 16, memory: 64, machines: 3 });
    expect(after({ ...solved(), decision: 'smaller', smallCpu: '16', smallMemory: '64' })).toMatchObject({ quota: 64, fits: true, used: USED_MEMORY });
  });
});

describe('the capacity model places pods (review round 29.12.2026)', () => {
  const solved = (): CapState => ({ ...emptyCap(), cpuRequest: '4', freeNow: '190', freeN1: '70', verdictCpu: 'yes', verdictMemory: 'no', quotaCpu: '44', quotaMemory: '176', decision: 'nodes', nodes: 1 });
  it('shows a shortage when a node is freed with the customer’s machines and no decision (СХЕ-2/4)', () => {
    const s = { ...solved(), decision: '' as const };
    expect(altairMachines(s)).toBe(10);
    const l = layout({ drain: 'srv2', altair: altairMachines(s) });
    expect(l.stuck.length).toBeGreaterThan(0);
    expect(l.stuck.some((p) => p.tenant === 'tenant-vellum-altair')).toBe(true);
  });
  it('fits every drain with the decisions the lab accepts', () => {
    for (const s of [solved(), { ...solved(), quotaMemory: '200', nodes: 2 }, { ...solved(), decision: 'move' as const, move: 'tenant-vellum-analytics' }, { ...solved(), decision: 'smaller' as const, smallCpu: '16', smallMemory: '64' }]) expect(placementShort(s), JSON.stringify(s)).toBeNull();
  });
  it('agrees with the sum check: every decision that fits by the sum also places every pod on every drain', () => {
    const base = solved();
    const tries: CapState[] = [];
    for (const q of ['176', '192', '200', '216']) {
      for (const nodes of [1, 2]) tries.push({ ...base, quotaMemory: q, decision: 'nodes', nodes });
      for (const move of ['tenant-vellum-analytics', 'tenant-vellum-nordline', 'tenant-vellum-orders', 'tenant-vellum-front']) tries.push({ ...base, quotaMemory: q, decision: 'move', move });
    }
    for (const c of [8, 12, 16, 20, 24]) for (const m of [32, 48, 64, 70]) tries.push({ ...base, decision: 'smaller', smallCpu: String(c), smallMemory: String(m) });
    for (const s of tries) if (after(s).fits) expect(placementShort(s), JSON.stringify(s)).toBeNull();
  });
  it('lets DaemonSet pods leave with a freed node instead of moving (СХЕ-1/3)', () => {
    const plan = drainPlan('srv2');
    expect(plan.gone.map((p) => p.name)).toEqual(['ds-srv2']);
    expect(plan.placed.map(([p]) => p.name)).not.toContain('ds-srv2');
    expect(plan.placed.map(([p]) => p.name)).toContain('platform-srv2');
  });
});

it('writes the simulator lab texts in plain Russian', () => {
  const texts = [CAPACITY.title.ru, CAPACITY.intro.ru, ...(CAPACITY.note ? [CAPACITY.note.ru] : []), ...CAPACITY_PARTS.flatMap((p) => [p.title.ru, ...p.body.flatMap((b) => ('ru' in b ? [b.ru] : [])), ...p.goals.flatMap((g) => [g.text.ru, g.hint.ru])])];
  const findings = texts.flatMap((ru) => lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`));
  expect(findings).toEqual([]);
  for (const ru of texts) expect(ru).not.toMatch(/(^|[^а-яё])(молча|против|плоскост[а-яё]*|сервер API|планировщик|выпуск|еще|все равно)(?=[^а-яё]|$)/i);
});

it('does not claim a quota fires KubeMemoryOvercommit and marks N-1 as a simplification (r04 m8-10/2, r03 ЭКС/26–27)', () => {
  const text = (lessonEnd: string, id: string) => {
    const l = M8_LESSONS.find((x) => x.id.endsWith(lessonEnd))!;
    const s = l.sections.find((x) => x.id === id);
    return s && s.kind === 'text' ? s.body.ru : '';
  };
  const sawNext = text('.lab-capacity', 'saw-next');
  expect(sawNext).toContain('«не помещаются»');
  expect(sawNext).toContain('через десять минут');
  expect(sawNext).not.toContain('сразу после выдачи квоты');
  expect(text('.node-load', 'n1')).toContain('не достаточное');
  expect(text('.node-load', 'headroom-read')).toContain('storage/linstor');
});
