// @vitest-environment jsdom
// Personas p34 Горан and p36 Ханна (reviews/C2/round-2026-12-29): the offboarding order and its messages, a leaver who
// regains access after the goal ticked, the capstone note judged against the platform, the drain hint that names the
// quota which refuses, and the capacity model after a decision got worse.

import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { NOTE_KEY, NOTE_SPEC } from '../src/blocks/cozystack/c2/labs/capstone';
import { resetFields, submit } from '../src/blocks/cozystack/c2/labs/field';
import type { WatchWidget } from '../src/blocks/cozystack/c2/labs/watch';
import { CAPACITY_PARTS, capacityStage } from '../src/blocks/cozystack/c2/sim/capacity';
import type { CozyFacts, CozyPart, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], identities: [], roleBindings: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const typed = (line: string, out: string, at: number, extra: Partial<TypedFact> = {}): TypedFact => ({ line, out, at, exit: 0, who: 'platform-admin', ...extra });
const step = (c: CozyFacts, done: Record<string, number> = {}): CozyStepFacts => ({ c, done: new Map(Object.entries(done)), now: 0 } as unknown as CozyStepFacts);
const parts = (lab: string) => C2_LABS[lab].parts as CozyPart[];
const goal = (lab: string, id: string) => parts(lab).flatMap((p) => p.goals).find((g) => g.id === id)!;

beforeAll(async () => { await store.init(new MemoryBackend()); });
afterEach(() => { resetFields(); setLang('ru'); });

describe('offboard (p34 Горан 1, 2, 4)', () => {
  it('teaches the order of lesson 12: the label comes off last, just before the deletion', () => {
    expect(parts('c2.offboard').map((p) => p.id)).toEqual(['stop', 'backup', 'save', 'label', 'delete']);
  });

  it('ticks the saved step by the two right answers, without asking for the YAML they came from', () => {
    const g = goal('c2.offboard', 'saved');
    expect(g.check(step(base()))).toBe(false);
    const where = parts('c2.offboard').find((p) => p.id === 'save')!.body.filter((b) => typeof b === 'object' && 'field' in (b as object)) as unknown as { field: { key: string; spec: Parameters<typeof submit>[1] } }[];
    expect(submit(where[0].field.key, where[0].field.spec, 's3://bucket-x/tenant-vellum-pilot/db/', step(base()))).toBe(true);
    expect(submit(where[1].field.key, where[1].field.spec, 'Объект Backup лежит в пространстве имён tenant-vellum-pilot-dev и удаляется вместе с тенантом.', step(base()))).toBe(true);
    expect(g.check(step(base()))).toBe(true);
  });

  it('asks to put the label back when it came off before the refusal was seen', () => {
    const c = base();
    c.apps = [{ kind: 'Postgres', name: 'db', ns: 'tenant-vellum-pilot', spec: {}, labels: {}, ready: { status: 'True' } }] as never;
    c.tenants = [{ name: 'pilot', namespace: 'tenant-vellum-pilot', parentNs: 'tenant-vellum', nsExists: true }] as never;
    c.typed = [typed('kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-', 'postgres.apps.cozystack.io/db unlabeled', 10)];
    expect(goal('c2.offboard', 'unlabelled').why!(step(c))?.ru).toMatch(/Верните метку командой `kubectl label postgres -n tenant-vellum-pilot db platform\.cozystack\.io\/no-delete=true`/);
  });

  it('says that an earlier step can no longer be done once the tenant is gone', () => {
    const why = goal('c2.offboard', 'stopped').why!(step(base()));
    expect(why?.ru).toMatch(/Тенант `pilot` уже удалён/);
    expect(why?.en).toMatch(/Start from a clean platform/);
  });
});

describe('onboard-team (p36 Ханна 1, 4)', () => {
  const tomasRb = { ns: 'tenant-vellum-analytics', name: 'tomas-view', role: 'cozy:tenant:view', subjects: [{ kind: 'User', name: 'https://keycloak.example.org/realms/cozy#tomas' }] };
  const watcher = () => (parts('c2.onboard-team').flatMap((p) => p.body) as unknown as WatchWidget[]).find((b) => typeof b === 'object' && b && 'watch' in b)!.watch;

  it('does not tick the leaver while a RoleBinding still names tomas', () => {
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: true, groups: [] }] as never;
    c.roleBindings = [tomasRb];
    const g = goal('c2.onboard-team', 'leaver');
    expect(g.check(step(c))).toBe(false);
    expect(g.why!(step(c, { groups: 1, checked: 2, contractor: 3 }))?.en).toMatch(/tomas-view/);
  });

  it('warns after the tick when tomas regains access by a RoleBinding or a group', () => {
    const { test } = watcher();
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: true, groups: [] }] as never;
    expect(test(step(c, { leaver: 5 }))).toBeUndefined();
    c.roleBindings = [tomasRb];
    expect(test(step(c))).toBeUndefined();
    expect(test(step(c, { leaver: 5 }))?.ru).toMatch(/RoleBinding `tomas-view`/);
    c.roleBindings = [];
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: true, groups: ['tenant-vellum-analytics-use'] }] as never;
    expect(test(step(c, { leaver: 5 }))?.en).toMatch(/the group `tenant-vellum-analytics-use`/);
  });
});

describe('capstone note (p34 Горан 19)', () => {
  const people = 'Доступ: irina admin всей Логистики, mark admin склада, leo use, kemal admin только в routing.';
  const full = `Сделал тенанты warehouse (4 CPU) и routing (2 CPU). ${people} База ledger копируется каждую ночь в 23:00 UTC в классе cozy-default. Кластер routes обновлён до v1.35. Узел srv2 возвращён в работу.`;
  const all = { tree: 1, placed: 2, plan: 3, upgraded: 4, back: 5 };

  it('accepts a right note only when the platform holds what it says', () => {
    expect(submit(NOTE_KEY, NOTE_SPEC, full, step(base(), all))).toBe(true);
    resetFields();
    expect(submit(NOTE_KEY, NOTE_SPEC, full, step(base()))).toBe(false);
    const said = (NOTE_SPEC.wrong as (v: string, f: CozyStepFacts) => { ru: string; en: string })(full, step(base(), { tree: 1, placed: 2, plan: 3 }));
    expect(said.ru).toMatch(/Запись описывает то, чего на платформе пока нет: кластер `routes` на версии v1\.35, узел `srv2`/);
    expect(said.ru).not.toMatch(/не сказано|неверно/);
  });

  it('tells a point that is wrong from a point that is missing', () => {
    const v = full.replace('в 23:00 UTC', 'в 02:00').replace(' Узел srv2 возвращён в работу.', '');
    const said = (NOTE_SPEC.wrong as (v: string, f: CozyStepFacts) => { ru: string })(v, step(base(), all)).ru;
    expect(said).toMatch(/В записи не сказано, /);
    expect(said).toMatch(/В записи неверно указано, /);
  });
});

describe('drain-vms (p36 Ханна 16, 17)', () => {
  it('names tenant-quota-allocated when the pool refuses, not the quota', () => {
    const ns = 'tenant-vellum-nordline';
    const c = base();
    c.tenants = [
      { name: 'nordline', namespace: ns, parentNs: 'tenant-vellum', quotas: { memory: '12500Mi' }, quotaObject: { 'requests.memory': '12500Mi', 'limits.memory': '12500Mi' }, quotaUsed: { 'requests.memory': '4342Mi', 'limits.memory': '4342Mi' }, allocatedQuota: { 'limits.memory': '8404Mi' }, allocatedUsed: { 'limits.memory': '4342Mi' } },
      { name: 'dev', namespace: `${ns}-dev`, parentNs: ns, quotas: { memory: '4Gi' } },
    ] as never;
    c.tenantTree = [{ name: 'nordline', namespace: ns, parentNs: 'tenant-vellum', quota: { memory: '12500Mi' }, pool: { memory: '8404Mi' }, children: ['dev'], childrenSum: { memory: '4Gi' } }] as never;
    // 12500Mi less dev's 4Gi leaves 8404Mi in the pool, 4062Mi of it free: the 4342Mi target pod of web does not fit.
    const g = goal('c2.drain-vms', 'quota');
    expect(g.check(step(c, { found: 1 }))).toBe(false);
    expect(g.why!(step(c, { found: 1 }))?.ru).toMatch(/tenant-quota-allocated/);
  });
});

describe('capacity (p34 Горан 7)', () => {
  beforeEach(() => localStorage.clear());

  it('says so when the decision got worse after its goal ticked', async () => {
    const stage = capacityStage(() => {}, CAPACITY_PARTS.flatMap((p) => p.goals.map((g) => g.id)));
    const root = stage.mount();
    document.body.append(root);
    await stage.attached();
    const radio = root.querySelector<HTMLInputElement>('input[name=csim-decision][value=nodes]')!;
    radio.checked = true;
    radio.dispatchEvent(new Event('change'));
    expect(root.querySelector('.csim-warn')).toBeNull();
    await stage.facts(new Map([['decision', 1]]));
    expect(root.querySelector('.csim-warn')?.textContent).toMatch(/прежнее решение|earlier decision/);
    stage.dispose();
  });
});

describe('the lab terminal: ls -l (p34 Горан 22)', () => {
  it('reads the flag instead of taking it for a folder, and lists one entry per line', async () => {
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const files: Record<string, string> = { 'sar.yaml': 'kind: SubjectAccessReview\n', 'team/front/web.yaml': 'x\n' };
    const shell = new CozyShell({ kubectl: async () => ({ code: 0, stdout: '', stderr: '' }) } as never, (() => ({ id: 'a', user: 'a', groups: [] })) as never, splitArgs, { files: () => files });
    const long = await shell.exec('ls -l');
    expect(long.exit).toBe(0);
    expect(long.out).toMatch(/^total 2\n/);
    expect(long.out).toMatch(/^-rw-r--r-- 1 student student +26 sar\.yaml$/m);
    expect(long.out).toMatch(/^drwxr-xr-x .* team\/$/m);
    expect((await shell.exec('ls -la team/front')).out).toMatch(/web\.yaml/);
    expect((await shell.exec('ls')).out).toBe('sar.yaml  team/\n');
    expect((await shell.exec('ls sar.yaml')).out).toBe('sar.yaml\n');
    expect((await shell.exec('ls nothere')).exit).toBe(2);
  });
});
