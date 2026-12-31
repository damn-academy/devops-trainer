// @vitest-environment jsdom
// Persona p31 Arvid (reviews/C2/round-2026-12-29/p31-arvid.ru.md): goals of the drain lab that
// waited for an order of steps, the free memory the capacity model showed and the check refused in
// silence, the console tab that showed the site's missing page, and `kubectl exec … -- psql -c`.
// Each case fails on the code before the fix (094eb140).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { resetFields, submit, type FieldSpec } from '../src/blocks/cozystack/c2/labs/field';
import { CAPACITY_PARTS, FREE_N1, capacityStage, emptyCap, type CapFacts } from '../src/blocks/cozystack/c2/sim/capacity';
import type { CozyFacts, CozyPart, CozyStepFacts, MigrationFact, TypedFact, VmFact } from '../src/engine/cozystack-kw/lab-types';
import * as consoleModule from '../src/engine/cozystack-kw/console';
import * as shellModule from '../src/engine/cozystack-kw/shell';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import { setLang, t } from '../src/core/i18n';

const NORDLINE = 'tenant-vellum-nordline';
const ORDERS = 'tenant-vellum-orders';
const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const typed = (line: string, out: string, at: number): TypedFact => ({ line, out, at, who: 'platform-admin', exit: 0 });
const goal = (id: string) => C2_LABS['c2.drain-vms'].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const step = (c: CozyFacts, done: string[] = []): CozyStepFacts => ({ c, done: new Map(done.map((d) => [d, 1])), since: 0 } as unknown as CozyStepFacts);
const spec = (key: string): FieldSpec => (C2_LABS['c2.drain-vms'].parts.flatMap((p: CozyPart) => p.body).find((b) => (b as { field?: { key: string } }).field?.key === key) as unknown as { field: { spec: FieldSpec } }).field.spec;
const vm = (ns: string, name: string, node: string): VmFact => ({ name, ns, uid: name, phase: 'Running', ready: true, node, migrations: 1, nodesSeen: ['srv2', node], interrupted: false });
const evacuation = (phase: string, conditions: string[] = []): MigrationFact => ({ name: 'kubevirt-evacuation-abc12', ns: NORDLINE, vmi: 'vm-instance-web', phase, sourceNode: 'srv2', targetNode: phase === 'Succeeded' ? 'srv3' : '', conditions, origin: 'evacuation' });
const manual: MigrationFact = { name: 'jobs-move-1', ns: ORDERS, vmi: 'vm-instance-jobs', phase: 'Succeeded', sourceNode: 'srv2', targetNode: 'srv1', conditions: [], origin: 'manual' };
const node = (name: string, unschedulable: boolean) => ({ name, ready: true, unschedulable, off: false });
/** The platform after the whole drain: both machines moved off srv2 by migration, Nordline's quota back at 12Gi, srv2 open. */
const afterAll = (): CozyFacts => ({ ...base(), nodes: [node('srv1', false), node('srv2', false), node('srv3', false)], vms: [vm(NORDLINE, 'web', 'srv3'), vm(ORDERS, 'jobs', 'srv1')], migrations: [manual, evacuation('Succeeded')] } as CozyFacts);

afterEach(() => { resetFields(); setLang('ru'); });

describe('drain-vms: the goals read the state and what the learner saw, in any order', () => {
  const WIDE_AFTER = `NAMESPACE              NAME               AGE   PHASE     IP            NODENAME   READY   LIVE-MIGRATABLE   PAUSED
${NORDLINE}   vm-instance-web    20m   Running   10.244.2.34   srv3       True    True
${ORDERS}     vm-instance-jobs   20m   Running   10.244.1.12   srv1       True    True
`;

  it('marks «listed» when the LIVE-MIGRATABLE column was read after the drain and the field answered later', () => {
    submit('c2-drain-unmovable', spec('c2-drain-unmovable'), '0', null);
    const c = afterAll();
    c.typed = [typed('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=120s', 'node/srv2 cordoned\n', 1), typed('kubectl get vmi -A -o wide', WIDE_AFTER, 2)];
    expect(goal('listed').check(step(c))).toBe(true);
  });

  it('says what is missing when the field is right but the column was never shown', () => {
    submit('c2-drain-unmovable', spec('c2-drain-unmovable'), '0', null);
    const c = afterAll();
    expect(goal('listed').check(step(c))).toBe(false);
    expect(t(goal('listed').why!(step(c))!)).toMatch(/LIVE-MIGRATABLE/);
  });

  it('marks «found» for a grep of the migration YAML that names Nordline but not the VMI', () => {
    const c = { ...base(), migrations: [evacuation('Pending', ['migrationRejectedByResourceQuota'])] } as CozyFacts;
    const grep = `5-  generateName: kubevirt-evacuation-
9-  namespace: ${NORDLINE}
--
31:  - type: migrationRejectedByResourceQuota
32-    status: "True"
`;
    c.typed = [typed("kubectl get vmim -A -o yaml | grep -n -B2 -A8 migrationRejected", grep, 3)];
    expect(goal('found').check(step(c))).toBe(true);
  });

  it('points at the events once the migration went through and the condition is gone', () => {
    const c = afterAll();
    expect(goal('found').check(step(c))).toBe(false);
    expect(t(goal('found').why!(step(c))!)).toMatch(/kubectl get events/);
    c.typed = [typed(`kubectl get events -n ${NORDLINE}`, `LAST SEEN   TYPE      REASON         OBJECT                                   MESSAGE\n2m          Warning   FailedCreate   virtualmachineinstance/vm-instance-web   Error creating pod: pods "virt-launcher-vm-instance-web-x" is forbidden: exceeded quota: tenant-quota-allocated\n`, 9)];
    expect(goal('found').check(step(c))).toBe(true);
  });

  it('marks «quota», «drained», «uncordoned» and «quota-back» after the quota went back and srv2 was opened', () => {
    const f = step(afterAll());
    for (const id of ['quota', 'drained', 'uncordoned', 'quota-back']) expect(goal(id).check(f), id).toBe(true);
  });

  it('keeps «drained» unmarked while a machine is still on srv2', () => {
    const c = afterAll();
    c.vms = [vm(NORDLINE, 'web', 'srv2'), vm(ORDERS, 'jobs', 'srv1')];
    c.migrations = [manual, evacuation('Pending', ['migrationRejectedByResourceQuota'])];
    expect(goal('drained').check(step(c))).toBe(false);
    expect(goal('quota').check(step(c))).toBe(false);
  });
});

describe('capacity, part 1: the free memory with a node freed', () => {
  const free = CAPACITY_PARTS[0].goals.find((g) => g.id === 'free')!;
  const facts = (freeN1: string): CapFacts => ({ done: new Map(), now: 0, s: { ...emptyCap(), freeNow: '190', freeN1 } } as unknown as CapFacts);

  it('takes N-1 headroom as KubeMemoryOvercommit counts it', () => {
    expect(FREE_N1).toBe(70);
    expect(free.check(facts('70'))).toBe(true);
  });

  it('explains 80, the free memory the model shows on the five other nodes', () => {
    expect(free.check(facts('80'))).toBe(false);
    const why = t(free.why!(facts('80'))!);
    expect(why).toMatch(/DaemonSet/);
    expect(why).toMatch(/KubeMemoryOvercommit/);
  });

  it('shows both numbers in the model when srv2 is freed', async () => {
    localStorage.clear();
    const stage = capacityStage(() => {}, CAPACITY_PARTS.flatMap((p) => p.goals.map((g) => g.id)));
    const root = stage.mount();
    document.body.append(root);
    await stage.attached();
    const drain = [...root.querySelectorAll<HTMLSelectElement>('select')].find((s) => /узел|node/i.test(s.getAttribute('aria-label') ?? ''))!;
    drain.value = 'srv2';
    drain.dispatchEvent(new Event('change'));
    const line = root.querySelector('.csim-freeline')?.textContent ?? '';
    expect(line).toMatch(/80\u00a0ГиБ/);
    expect(line).toMatch(/70\u00a0ГиБ/);
    root.remove();
  });
});

describe('the console tab without a console build', () => {
  const tab = {} as CozystackTab;
  const who = () => ({ id: 'platform-admin', user: 'admin', groups: [] } as unknown as Identity);
  beforeEach(() => { document.body.innerHTML = ''; });
  afterEach(() => vi.unstubAllGlobals());

  it('shows a notice instead of the site page in the frame', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html><html><head><title>damn.academy</title></head><body><div id="app"></div></body></html>', { status: 200, headers: { 'content-type': 'text/html' } })));
    const box = document.createElement('div');
    document.body.append(box);
    const view = consoleModule.mountConsole(box, tab, who);
    expect(await (view as unknown as { missing: Promise<boolean> }).missing).toBe(true);
    expect(box.querySelector('iframe')).toBeNull();
    expect(box.textContent).toMatch(/Терминал/);
    view.dispose();
  });

  it('loads the console when the build is there', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html><html><head><script src="/cozystack-kw/console/kw-shim.js"></script></head><body></body></html>', { status: 200 })));
    const box = document.createElement('div');
    document.body.append(box);
    const view = consoleModule.mountConsole(box, tab, who);
    expect(await (view as unknown as { missing: Promise<boolean> }).missing).toBe(false);
    expect(box.querySelector('iframe')?.getAttribute('src')).toBe('/cozystack-kw/console/index.html');
    view.dispose();
  });
});

describe('kubectl exec … -- psql with -t and -A', () => {
  const layout = (shellModule as unknown as { psqlLayout?: (out: string, t: boolean, a: boolean) => string }).psqlLayout;
  const OUT = ' item  | n \n-------+---\n lamp  | 1\n desk  | 2\n chair | 3\n(3 rows)\n\n';
  it('prints the rows only, unaligned, for -At', () => {
    expect(layout?.(OUT, true, true)).toBe('lamp|1\ndesk|2\nchair|3\n');
  });
  it('keeps the header and the row count for -A alone', () => {
    expect(layout?.(OUT, false, true)).toBe('item|n\nlamp|1\ndesk|2\nchair|3\n(3 rows)\n');
  });
});
