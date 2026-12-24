// The last module of «Cozystack для команд приложений»: the capstone lesson
// with lab c1.capstone, the closing lesson with its self-check, and the
// course exam (c1/exam.ts) with the weights, pools and required tasks of the
// design (C1-DESIGN.ru.md, «Итоговый проект и экзамен»). The capstone's goal
// checks are tried here on hand-made facts: the reference path ticks them,
// the wrong ones do not. The platform runs are in cozystack-c1-labs-e2e.

import { describe, expect, it } from 'vitest';
import { C1_ALL_MODULES, C1_BLOCK } from '../src/blocks/cozystack/c1';
import { C1_EXAM, QUIZ_POOLS } from '../src/blocks/cozystack/c1/exam';
import { FINAL_LESSONS, FINAL_QUIZ } from '../src/blocks/cozystack/c1/final';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { FRONT_HOST, NS, capstone, ordersDatabase, restoredAfterMistake } from '../src/blocks/cozystack/c1/labs/capstone';
import type { CozyFacts } from '../src/engine/cozystack-kw/lab-types';
import { lintExam, pickExplain, pickTasks, scoreExam } from '../src/engine/quiz/exam';
import { checkModule, ruStrings } from './cozystack-c1-shape';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

checkModule('C1 capstone and closing lesson', FINAL_LESSONS, [], FINAL_QUIZ, { 'cozystack-app-teams.capstone': 'c1.capstone' }, 'cozystack-app-teams.course-final');

describe('the last module in the course', () => {
  it('closes the course with the capstone, the closing lesson and the exam', () => {
    const last = C1_ALL_MODULES.at(-1)!;
    expect(last.lessons).toEqual(['cozystack-app-teams.capstone', 'cozystack-app-teams.course-final']);
    expect(last.exam).toBe('cozystack-app-teams.exam');
    expect(C1_BLOCK.lessons).toContain('cozystack-app-teams.capstone');
    expect(FINAL_LESSONS.map((l) => l.minutes)).toEqual([120, 15]);
  });

  it('registers the capstone on a platform of its own and the exam platform', () => {
    expect(C1_LABS['c1.capstone']).toBe(capstone);
    expect(capstone.platform).toBe('own');
    expect(C1_LABS['c1.exam'].parts).toEqual([]);
    expect(C1_EXAM.inTab).toMatchObject({ widget: 'cozystack.lab', props: { lab: 'c1.exam', mode: 'exam' } });
    // The platform team's part: the root tenant's SeaweedFS and the system bucket (backupstrategy-controller templates/bucket.yaml).
    expect(capstone.preparePatches?.[0]).toEqual({ resource: 'tenants.apps.cozystack.io', name: 'root', namespace: 'tenant-root', patch: { spec: { seaweedfs: true } } });
    // The root ingress at the address the sslip.io name of the frontend points to (lab c1.front-https does the same).
    expect(capstone.preparePatches?.[1]).toEqual({ resource: 'service', name: 'root-ingress-controller', namespace: 'tenant-root', patch: { metadata: { annotations: { 'metallb.io/loadBalancerIPs': '192.168.100.201' } } } });
    expect(capstone.prepare!.join('\n')).toContain('name: cozy-backups');
    // The final goal has a hint without a command line.
    const final = capstone.parts.at(-1)!.goals.at(-1)!;
    expect(final.id).toBe('restored');
    expect(final.hint.ru).not.toMatch(/kubectl|psql/);
  });
});

describe('the course exam', () => {
  it('passes the exam frame lint and weighs the areas as the design does', () => {
    expect(lintExam(C1_EXAM)).toEqual([]);
    expect(C1_EXAM.pass).toBe(0.7);
    expect(C1_EXAM.retakeHours).toBe(24);
    const area: Record<string, string> = {
      lifecycle: 'life', 'q-lifecycle-state': 'life', 'q-lifecycle-change': 'life',
      cluster: 'cluster', 'q-cluster-order': 'cluster', 'q-cluster-git': 'cluster',
      redis: 'data', kafka: 'data',
      vm: 'vm', 'q-machines': 'vm',
      publish: 'publish', 'q-publish': 'publish',
      backup: 'backup', 'q-backups': 'backup',
      obs: 'obs', 'q-obs': 'obs',
    };
    for (const seed of ['a', 'b', 'c', 'retake']) {
      const tasks = pickTasks(C1_EXAM, seed);
      const sum: Record<string, number> = {};
      for (const t of tasks) sum[area[t.pool!]] = (sum[area[t.pool!]] ?? 0) + t.weight;
      expect(sum).toEqual({ life: 20, cluster: 20, data: 15, vm: 15, publish: 10, backup: 10, obs: 10 });
      expect(tasks.filter((t) => t.critical).map((t) => t.pool).sort()).toEqual(['backup', 'cluster', 'lifecycle']);
      expect(pickExplain(C1_EXAM, seed)).toHaveLength(2);
    }
  });

  it('draws every quiz item from the questions written for the exam', () => {
    // Only questions written for the exam: the lessons never show them (re-check 24.12.2026, ЗАД-3/2).
    for (const ids of Object.values(QUIZ_POOLS)) {
      expect(ids.length).toBeGreaterThanOrEqual(2);
      for (const id of ids) expect(id.startsWith('cozy.q.c1-exam-'), id).toBe(true);
    }
    expect(C1_EXAM.tasks.filter((t) => t.kind === 'quiz')).toHaveLength(Object.values(QUIZ_POOLS).flat().length);
  });

  it('fails without the required tasks even with every other point', () => {
    const tasks = pickTasks(C1_EXAM, 'x');
    const all = new Map(tasks.map((t) => [t.id, 1]));
    expect(scoreExam(C1_EXAM, tasks, all).passed).toBe(true);
    const noBackup = new Map(tasks.map((t) => [t.id, t.pool === 'backup' ? 0 : 1]));
    const s = scoreExam(C1_EXAM, tasks, noBackup);
    expect(s.score).toBeGreaterThanOrEqual(0.9);
    expect(s.passed).toBe(false);
  });

  it('has Russian text with no style findings', () => {
    const texts = [C1_EXAM.intro.ru, C1_EXAM.story!.ru, ...C1_EXAM.tasks.flatMap((t) => (t.kind === 'real' ? [t.real.prompt.ru, ...(t.real.goals ?? []).map((g) => g.label.ru)] : [])), ...(C1_EXAM.explain ?? []).flatMap((e) => [e.prompt.ru, ...e.keyPoints.map((k) => k.ru)])];
    const findings = texts.flatMap((ru) => lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`));
    expect(findings).toEqual([]);
    expect(ruStrings(FINAL_LESSONS, FINAL_QUIZ, []).length).toBeGreaterThan(10);
  });

  it('writes the capstone and the exam platform in Russian without style findings', () => {
    const labs = [C1_LABS['c1.capstone'], C1_LABS['c1.exam']];
    const texts = labs.flatMap((l) => [l.title.ru, l.intro.ru, ...l.parts.flatMap((p) => [p.title.ru, ...p.body.map((b) => (b as { ru: string }).ru), ...p.goals.flatMap((g) => [g.text.ru, g.hint.ru])])]);
    const findings = texts.flatMap((ru) => [
      ...lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`),
      ...(/выпуск|(^|[^а-яё])молча|(^|[^а-яё])против([^а-яё]|$)/i.test(ru) ? [`forbidden form: ${ru.slice(0, 80)}`] : []),
      ...(/\d (ГиБ|процессор|мин)/.test(ru) ? [`no non-breaking space: ${ru.slice(0, 80)}`] : []),
    ]);
    expect(findings).toEqual([]);
  });
});

// ── the capstone's checks on hand-made facts ──

const base = (): CozyFacts => ({
  nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [],
  console: { requests: [] }, vmConsole: { sessions: [] },
});
const cond = { status: 'True' as const };
const orders = (spec: Record<string, unknown>) => ({ kind: 'Postgres', name: 'orders', ns: NS, ready: cond, workloadsReady: cond, spec, managers: [], deleting: false });
const fullSpec = { replicas: 2, users: { web: {}, report: {} }, databases: { orders: { roles: { admin: ['web'], readonly: ['report'] } } }, backup: { enabled: true, useSystemBucket: true } };

describe('the capstone goals', () => {
  it('needs both users with their roles and backups to the system bucket', () => {
    const c = base();
    c.apps.push(orders(fullSpec));
    expect(ordersDatabase(c)).toBe(true);
    c.apps[0] = orders({ ...fullSpec, users: { web: {} } });
    expect(ordersDatabase(c)).toBe(false);
    c.apps[0] = orders({ ...fullSpec, backup: { enabled: true } });
    expect(ordersDatabase(c)).toBe(false);
  });

  it('counts the restore only after the mistake, into a new database, read by the learner', () => {
    const c = base();
    c.restores = [{ source: `${NS}/postgres-orders`, target: `${NS}/postgres-orders-back`, dataMatched: true }];
    c.sql = { [`${NS}/postgres-orders`]: { orders: 0 }, [`${NS}/postgres-orders-back`]: { 'db_orders.orders': 3 } };
    expect(restoredAfterMistake(c)).toBe(false);
    c.typed.push({ line: 'psql -h postgres-orders-back-rw.tenant-academy -U web orders -c "SELECT * FROM orders"', at: 1, exit: 0, out: ' id | item\n(3 rows)\n', who: 'academy-admin' });
    expect(restoredAfterMistake(c)).toBe(true);
    // Read in an interactive psql connected to the restored database (the e2e and most learners).
    c.typed = [];
    expect(restoredAfterMistake(c)).toBe(false);
    c.typed.push({ line: 'psql -h postgres-orders-back-rw.tenant-academy -U web orders', at: 1, exit: 0, out: 'psql (18.1, server 18.1)\n', who: 'academy-admin' });
    c.typed.push({ line: 'psql> SELECT * FROM orders;', at: 2, exit: 0, out: ' id | item\n(3 rows)\n', who: 'academy-admin' });
    expect(restoredAfterMistake(c)).toBe(true);
    // Variables for one command before psql (PGPASSWORD=… psql …, persona report 14-alexey).
    c.typed = [{ line: 'PGPASSWORD=s3cret psql -h postgres-orders-back-rw.tenant-academy -U web orders', at: 1, exit: 0, out: '', who: 'academy-admin' }, { line: 'psql> SELECT * FROM orders;', at: 2, exit: 0, out: ' id | item\n(3 rows)\n', who: 'academy-admin' }];
    expect(restoredAfterMistake(c)).toBe(true);
    // The same SELECT in a session to the working database does not count.
    c.typed = [{ line: 'psql -h postgres-orders-rw.tenant-academy -U web orders', at: 1, exit: 0, out: '', who: 'academy-admin' }, { line: 'psql> SELECT * FROM orders;', at: 2, exit: 0, out: '(0 rows)\n', who: 'academy-admin' }];
    expect(restoredAfterMistake(c)).toBe(false);
    c.typed.push({ line: 'psql -h postgres-orders-back-rw.tenant-academy -U web orders -c "SELECT * FROM orders"', at: 3, exit: 0, out: ' id | item\n(3 rows)\n', who: 'academy-admin' });
    // A restore taken before anything was deleted: the working database has the same rows.
    c.sql[`${NS}/postgres-orders`].orders = 3;
    expect(restoredAfterMistake(c)).toBe(false);
    // A restore over the working database does not count.
    c.sql[`${NS}/postgres-orders`].orders = 0;
    c.restores = [{ source: `${NS}/postgres-orders`, target: `${NS}/postgres-orders`, dataMatched: true }];
    expect(restoredAfterMistake(c)).toBe(false);
  });

  it('publishes the frontend at the name of module 10', () => {
    expect(FRONT_HOST).toBe('front.academy.192-168-100-201.sslip.io');
  });
});
