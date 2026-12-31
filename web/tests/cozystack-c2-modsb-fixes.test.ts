// Fixes of the review round of 29.12.2026 in modules 6–11 and the tickets lab,
// checked without the platform: each case fails on the code before the fix.

import { describe, expect, it } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { daily } from '../src/blocks/cozystack/c2/labs/backup-policy';
import { resetFields, submit } from '../src/blocks/cozystack/c2/labs/field';
import { QUEUE } from '../src/blocks/cozystack/c2/labs/tickets-lab';
import { LAB_TICKETS } from '../src/blocks/cozystack/c2/labs/tickets/pool';
import { M11_LESSONS, M11_QUIZ } from '../src/blocks/cozystack/c2/m11';
import type { Bi } from '../src/core/i18n';
import type { CozyFacts, CozyPart, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const NORDLINE = 'tenant-vellum-nordline';
const facts = (c: Partial<CozyFacts>): CozyStepFacts => ({ c: { typed: [], tenants: [], apps: [], nodes: [], ...c } as unknown as CozyFacts, done: new Map(), now: 0, since: 0 });
const goal = (lab: string, id: string) => C2_LABS[lab].parts.flatMap((p: CozyPart) => p.goals).find((g) => g.id === id)!;

describe('backup-policy: the schedule is judged by the time of the next run (r05 ПРА-4/2)', () => {
  it('counts a plain schedule and CRON_TZ=UTC, and no other zone, which the backup controller cannot load (stand-c2-2026-12-30/09)', () => {
    expect(daily('0 23 * * *')).toEqual({ hour: 23, minute: 0 });
    expect(daily('CRON_TZ=UTC 0 23 * * *')).toEqual({ hour: 23, minute: 0 });
    expect(daily('CRON_TZ=Etc/GMT-3 0 2 * * *')).toBeUndefined();
    expect(daily('TZ=Europe/Istanbul 0 2 * * *')).toBeUndefined();
    expect(daily('0 2 * * *')).toEqual({ hour: 2, minute: 0 });
  });
  it('tells a plan with a zone that it never fires, and the answer gives the UTC schedule only', () => {
    const g = goal('c2.backup-policy', 'plans');
    const plan = { namespace: NORDLINE, name: 'shop-nightly', kind: 'Postgres', app: 'shop', backupClassName: 'cozy-default', scheduleType: 'cron', cron: 'CRON_TZ=Etc/GMT-3 0 2 * * *' };
    const f = facts({ plans: [plan] } as never);
    expect(g.check(f)).toBe(false);
    expect((g.why!(f) as Bi).en).toMatch(/never fire[\s\S]*unknown time zone Etc\/GMT-3/);
    expect((g.answer as Bi).ru).not.toMatch(/Подойдёт и расписание с поясом/);
  });
  it('keeps the value out of the first hint and gives it on the second (r05 ПРА-13/1)', () => {
    const g = goal('c2.backup-policy', 'plans');
    expect((g.hint as Bi).ru).not.toContain('0 23');
    expect((g.answer as Bi).ru).toContain('0 23 * * *');
  });
  it('says any user reads the backup class (r04 ФАК-1/m6-1)', () => {
    const body = JSON.stringify(C2_LABS['c2.backup-policy'].parts[0].body);
    expect(body).not.toMatch(/прочесть его может только администратор/);
    expect(body).toContain('kubectl get backupclass cozy-default -o yaml');
  });
});

describe('restore-deleted: a larger volume is a valid target (r03 ЭКС/6)', () => {
  const why = goal('c2.restore-deleted', 'shop-restored').why!;
  const shop = (spec: Record<string, unknown>) => facts({ apps: [{ kind: 'Postgres', name: 'shop', ns: NORDLINE, spec, ready: { status: 'True' } } as never] });
  it('accepts 5Gi, refuses another major version and a smaller volume', () => {
    expect(why(shop({ size: '5Gi' }))).toBeUndefined();
    expect(why(shop({ size: '1Gi', version: 'v17' }))?.en).toMatch(/MajorVersionMismatch/);
    expect(why(shop({ size: '512Mi' }))?.en).toMatch(/no smaller than before/);
  });
  it('takes a reason only when it names the missing target (r05 ПРА-5/6)', () => {
    resetFields();
    const part = C2_LABS['c2.restore-deleted'].parts.find((p: CozyPart) => p.id === 'shop')!;
    const w = part.body.find((b) => (b as { field?: { key: string } }).field?.key === 'c2-restore-reason') as unknown as { field: { key: string; spec: Parameters<typeof submit>[1] } } | undefined;
    expect(w, 'the reason field').toBeTruthy();
    const f = facts({ restoreJobs: [{ namespace: NORDLINE, name: 'shop-back', backup: 'shop-1', target: 'shop', recoveryTime: '', phase: 'Failed', message: `target Postgres application not found: ${NORDLINE}/shop (deploy it before requesting a copy restore)` }] as never });
    expect(submit(w!.field.key, w!.field.spec, 'нет', f)).toBe(false);
    expect(submit(w!.field.key, w!.field.spec, 'целевой базы shop нет, её удалили', f)).toBe(true);
  });
});

describe('drain-vms (r05 ПРА-5/2, r03 ЭКС/47, r04 ФАК m8-10/12)', () => {
  it('has the goals of listing the stuck machines first and of returning the quota', () => {
    const ids = C2_LABS['c2.drain-vms'].parts.flatMap((p: CozyPart) => p.goals.map((g) => g.id));
    expect(ids).toContain('listed');
    expect(ids).toContain('quota-back');
    expect(JSON.stringify(C2_LABS['c2.drain-vms'].parts.at(-1)!.body)).not.toContain('kubectl uncordon');
  });
  it('judges the raised quota by the room the target pod has', () => {
    const g = goal('c2.drain-vms', 'quota');
    const at = (hard: string, used: string) => {
      const f = facts({
        tenants: [{ name: 'nordline', namespace: NORDLINE, parentNs: 'tenant-vellum', quotas: { memory: hard }, quotaObject: { 'requests.memory': hard, 'limits.memory': hard }, quotaUsed: { 'requests.memory': used, 'limits.memory': used } } as never],
        tenantTree: [{ name: 'nordline', namespace: NORDLINE, parentNs: 'tenant-vellum', quota: { memory: hard }, pool: null, children: [], childrenSum: {} }],
        migrations: [],
      });
      f.done.set('found', 1);
      return f;
    };
    // web is a u1.medium (p36 Ханна): its target pod needs 4342Mi (4Gi and the launcher's overhead). Above the 12Gi of
    // the starting quota, 13Gi with 9000Mi used leaves 4312Mi and the pod does not fit; 14Gi leaves 5336Mi, and it does.
    expect(g.check(at('13Gi', '9000Mi'))).toBe(false);
    expect(g.why!(at('13Gi', '9000Mi'))?.en).toMatch(/target pod of web needs about/);
    expect(g.check(at('14Gi', '9000Mi'))).toBe(true);
  });
});

describe('cluster-upgrade (r04 ФАК m8-10/9, m8-10/10, r03 ЭКС/28)', () => {
  it('waits for the new node to be Ready and names the application, not a not-ready KamajiControlPlane', () => {
    const body = JSON.stringify(C2_LABS['c2.cluster-upgrade'].parts.map((p: CozyPart) => p.body));
    expect(body).toContain('её узел станет Ready');
    expect(body).toContain('одну минорную версию за шаг');
    const why = goal('c2.cluster-upgrade', 'cp').why!;
    const f = facts({ clusters: [{ name: 'front', ns: NORDLINE, versions: { app: 'v1.35', controlPlane: 'v1.35.6', controlPlaneReady: false, pools: [] }, nodes: [], machines: [] }] as never, releases: [] });
    expect(why(f)?.en).toMatch(/application `front` is not ready yet/);
  });
});

describe('the tickets queue (r02 МЕТ-16/1, МЕТ-9/1)', () => {
  const lab = C2_LABS['c2.tickets'];
  it('does not follow the order of the lesson table, and ends with the OVN alert', () => {
    expect(QUEUE.slice().sort()).toEqual(LAB_TICKETS.map((d) => d.id).sort());
    expect(lab.parts.map((p: CozyPart) => p.id)).toEqual(QUEUE);
    expect(QUEUE).not.toEqual(LAB_TICKETS.map((d) => d.id));
    expect(QUEUE.at(-1)).toBe('t11-ovn');
    expect(QUEUE.indexOf('t3-preflight')).toBeLessThan(QUEUE.indexOf('t7-backup'));
  });
  it('words no ticket title as the row of the lesson table', () => {
    const table = M11_LESSONS.find((l) => l.id.endsWith('.ten-tickets'))!.sections.find((s) => s.id === 'table')!;
    const rows = JSON.stringify(table);
    for (const d of LAB_TICKETS) expect(rows, d.id).not.toContain(d.title.ru.replace(/^«|»$/g, ''));
  });
  it('gives every ticket a second hint', () => {
    for (const p of lab.parts) for (const g of p.goals.filter((x) => !x.id.endsWith('-read') && !x.id.includes('/'))) expect(g.answer, `${p.id}/${g.id}`).toBeTruthy();
  });
});

describe('module 11 (r03 ЭКС/33–35, ЭКС/48–49, r04 f5/2)', () => {
  const all = JSON.stringify(M11_LESSONS) + JSON.stringify(M11_QUIZ);
  it('escalates to the platform administrator and names the Cozystack operator as a component', () => {
    const own = all.replace(/администратор(а|у)? серверов по эскалации/g, '');
    expect(own).not.toMatch(/в самом операторе платформы|сам оператор платформы не отвечает/);
    expect(own).toContain('оператор Cozystack (`cozystack-operator`)');
  });
  it('checks a right as the user with his group', () => {
    const fill = M11_QUIZ.find((q) => q.id === 'cozy.q.c2-m11f-fill') as { template: string };
    expect(fill.template).toContain('--as-group=tenant-vellum-nordline-admin');
  });
  it('keeps the quota for the future machine and takes its numbers from the lab tree', () => {
    expect(all).not.toContain('вернуть в понедельник');
    expect(all).not.toContain('с 8 до 10');
  });
});
