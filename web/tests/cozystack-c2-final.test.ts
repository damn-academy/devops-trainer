// The last module of «Оператор платформы Cozystack»: the capstone lesson with
// lab c2.capstone, the closing lesson with its self-check, and the course
// exam (c2/exam.ts) with the weights, pools and critical tasks of the design
// (C2-DESIGN «Итоговый проект», «Итоговый урок и экзамен»). The goal checks of
// the capstone and of the exam tasks are tried on hand-made facts.

import { describe, expect, it } from 'vitest';
import { C2_BLOCK, C2_EXAMS, C2_MODULES } from '../src/blocks/cozystack/c2';
import { C2_EXAM, EXAM_QUIZ, QUIZ_POOLS } from '../src/blocks/cozystack/c2/exam';
import { FINAL_LESSONS, FINAL_QUIZ } from '../src/blocks/cozystack/c2/final';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { COPY, LOGISTICS, NOTE_KEY, NOTE_SPEC, PEOPLE, capstoneLab, clusterUp, firstCopy, nightly, peopleChecked, peoplePlaced, restoreChecked, treeBuilt } from '../src/blocks/cozystack/c2/labs/capstone';
import { examLab } from '../src/blocks/cozystack/c2/labs/exam-lab';
import { EXAM_PRACTICE, examPrep, KEYCLOAK_ON } from '../src/blocks/cozystack/c2/labs/exam-tasks';
import { BEYOND_TICKETS } from '../src/blocks/cozystack/c2/labs/tickets/beyond';
import { filled, resetFields, submit } from '../src/blocks/cozystack/c2/labs/field';
import type { Facts } from '../src/core/types';
import type { CozyFacts } from '../src/engine/cozystack-kw/lab-types';
import { lintExam, pickExplain, pickTasks, retakeSeed, scoreExam } from '../src/engine/quiz/exam';
import { FORBIDDEN, checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

checkCourseModule(C2_SHAPE, 'C2 capstone and closing lesson', FINAL_LESSONS, [], FINAL_QUIZ, { 'cozystack-platform-operator.capstone': 'c2.capstone' }, 'cozystack-platform-operator.course-final');

describe('the last module in the course', () => {
  it('closes the course with the capstone, the closing lesson and the exam', () => {
    const last = C2_MODULES.at(-1)!;
    expect(last.lessons).toEqual(['cozystack-platform-operator.capstone', 'cozystack-platform-operator.course-final']);
    expect(last.exam).toBe('cozystack-platform-operator.exam');
    expect(C2_BLOCK.lessons).toContain('cozystack-platform-operator.capstone');
    expect(FINAL_LESSONS.map((l) => l.minutes)).toEqual([150, 15]);
    expect(C2_EXAMS).toEqual([C2_EXAM]);
  });

  it('registers the capstone on a platform of its own and the exam platform', () => {
    expect(C2_LABS['c2.capstone']).toBe(capstoneLab);
    expect(capstoneLab.platform).toBe('own');
    expect(C2_LABS['c2.exam']).toBe(examLab);
    expect(examLab.parts).toEqual([]);
    expect(C2_EXAM.inTab).toMatchObject({ widget: 'cozystack.lab', props: { lab: 'c2.exam', mode: 'exam' } });
    expect(capstoneLab.prepare!.join('\n')).toContain('name: cozy-backups');
    // The capstone gives no commands in its goals' hints.
    for (const p of capstoneLab.parts) for (const g of p.goals) expect(g.hint.ru, g.id).not.toMatch(/kubectl (patch|create|apply|drain|cordon)/);
  });
});

describe('the course exam', () => {
  const area: Record<string, string> = {
    onboard: 'onboard', 'q-tree': 'onboard', 'q-access': 'onboard',
    package: 'package', 'q-packages': 'package',
    restore: 'backup', 'q-backups': 'backup',
    catalog: 'catalog', 'q-catalog': 'catalog',
    fleet: 'fleet', 'q-fleet': 'fleet',
    ticket: 'tickets',
    'q-health': 'ops', 'q-capacity': 'ops',
  };

  it('passes the exam frame lint and weighs the areas as the design does', () => {
    expect(lintExam(C2_EXAM)).toEqual([]);
    expect(C2_EXAM.id).toBe('cozystack-platform-operator.exam');
    expect(C2_EXAM.minutes).toBe(120);
    expect(C2_EXAM.pass).toBe(0.7);
    expect(C2_EXAM.retakeHours).toBe(24);
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'retake', 'x1', 'x2']) {
      const tasks = pickTasks(C2_EXAM, seed);
      const sum: Record<string, number> = {};
      for (const t of tasks) sum[area[t.pool!]] = (sum[area[t.pool!]] ?? 0) + t.weight;
      expect(sum, seed).toEqual({ onboard: 24, package: 12, backup: 15, catalog: 13, fleet: 15, tickets: 16, ops: 5 });
      expect(tasks.filter((t) => t.critical).map((t) => t.pool).sort()).toEqual(['onboard', 'package', 'restore']);
      expect(tasks.filter((t) => t.pool === 'ticket')).toHaveLength(2);
      expect(tasks.filter((t) => t.kind === 'real')).toHaveLength(7);
      expect(pickExplain(C2_EXAM, seed)).toHaveLength(2);
    }
  });

  it('draws two tickets beyond the course that do not touch the same thing, and reaches every ticket', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const tasks = pickTasks(C2_EXAM, `seed-${i}`);
      const tickets = tasks.filter((t) => t.pool === 'ticket');
      for (const t of tickets) { expect(t.beyond, t.id).toBe(true); seen.add(t.id); }
      const [a, b] = tickets.map((t) => BEYOND_TICKETS.find((d) => d.id === t.id)!);
      expect(a.touches.filter((x) => b.touches.includes(x)), `seed-${i}`).toEqual([]);
      // No two drawn tasks share an apart tag.
      const tags = tasks.flatMap((t) => t.apart ?? []);
      expect(new Set(tags).size, `seed-${i}: ${tags.join(' ')}`).toBe(tags.length);
    }
    expect([...seen].sort()).toEqual(BEYOND_TICKETS.map((d) => d.id).sort());
    // Every practical task of every pool is reachable too.
    const drawn = new Set<string>();
    for (let i = 0; i < 400; i++) for (const t of pickTasks(C2_EXAM, `r-${i}`)) drawn.add(t.id);
    for (const x of EXAM_PRACTICE) expect(drawn.has(x.task.id), x.task.id).toBe(true);
  });

  it('has three variants that differ in more than names in every practical pool', () => {
    for (const pool of ['onboard', 'package', 'restore', 'catalog', 'fleet']) {
      const list = EXAM_PRACTICE.filter((x) => x.task.pool === pool);
      expect(list.length, pool).toBeGreaterThanOrEqual(3);
      for (const x of list) expect(x.task.weight).toBe(list[0].task.weight);
    }
    // The package pool plants three different faults, none of them the missing default storage class of lab c2.stuck-package.
    const pkg = EXAM_PRACTICE.filter((x) => x.task.pool === 'package');
    expect(new Set(pkg.map((x) => (x.task.kind === 'real' ? x.task.real.goals![0].label.en : ''))).size).toBe(3);
    for (const x of pkg) expect(JSON.stringify(x.prep.prepare ?? []) + String(x.prep.setup), x.task.id).not.toMatch(/is-default-class|storageclass/i);
  });

  it('gives a retake another variant in every practical pool, and a third attempt one neither earlier attempt had', () => {
    let n = 0;
    const fresh = () => `retake-${n++}`;
    const pools = ['onboard', 'package', 'restore', 'catalog', 'fleet'];
    const id = (tasks: ReturnType<typeof pickTasks>, pool: string) => tasks.find((t) => t.pool === pool)!.id;
    const first = pickTasks(C2_EXAM, 'learner-1');
    const s2 = retakeSeed(C2_EXAM, [{ mode: 'exam', seed: 'learner-1' }], fresh);
    const again = pickTasks(C2_EXAM, s2);
    for (const pool of pools) expect(id(again, pool), pool).not.toBe(id(first, pool));
    const third = pickTasks(C2_EXAM, retakeSeed(C2_EXAM, [{ mode: 'exam', seed: 'learner-1' }, { mode: 'exam', seed: s2 }], fresh));
    for (const pool of pools) expect([id(first, pool), id(again, pool)], pool).not.toContain(id(third, pool));
  });

  it('draws every quiz item from the questions written for the exam', () => {
    for (const p of Object.values(QUIZ_POOLS)) {
      expect(p.ids.length).toBe(3);
      for (const id of p.ids) expect(id.startsWith('cozy.q.c2-exam-'), id).toBe(true);
    }
    expect(C2_EXAM.tasks.filter((t) => t.kind === 'quiz')).toHaveLength(24);
  });

  it('fails without a critical task even with every other point', () => {
    const tasks = pickTasks(C2_EXAM, 'x');
    expect(scoreExam(C2_EXAM, tasks, new Map(tasks.map((t) => [t.id, 1]))).passed).toBe(true);
    const s = scoreExam(C2_EXAM, tasks, new Map(tasks.map((t) => [t.id, t.pool === 'package' ? 0 : 1])));
    expect(s.score).toBeGreaterThanOrEqual(0.85);
    expect(s.passed).toBe(false);
  });

  it('prepares only the drawn tasks on a base with Keycloak on, the package fault last', () => {
    const tasks = pickTasks(C2_EXAM, 'prep').map((t) => t.id);
    const p = examPrep(tasks);
    const drawnLab = examLab.drawn!(tasks);
    expect(drawnLab.prepare!.length).toBe((examLab.prepare ?? []).length + p.prepare.length);
    // Onboarding and the restore do not wait for the package task: the base signs in through Keycloak (СЕР-1/1).
    for (const step of KEYCLOAK_ON) expect(examLab.prepare).toContainEqual(step);
    const onboard = EXAM_PRACTICE.find((x) => x.task.pool === 'onboard' && tasks.includes(x.task.id))!;
    expect(Object.keys(p.files)).toContain('users.yaml');
    expect(String(p.files['users.yaml'])).toContain('KeycloakRealmUser');
    expect(onboard.prep.files).toBeDefined();
    for (const pkg of EXAM_PRACTICE.filter((x) => x.task.pool === 'package')) expect(pkg.prep.last, pkg.task.id).toBe(true);
    // A variant without a restore task does not order its database.
    const app: Record<string, string> = { 'restore-copy-receipts': 'receipts', 'restore-copy-ledger': 'ledger', 'restore-major-cases': 'cases' };
    for (const other of Object.keys(app).filter((id) => !tasks.includes(id))) expect(p.prepare.join('\n'), other).not.toContain(`name: ${app[other]}\n`);
  });

  it('has Russian text with no style findings', () => {
    const texts = [C2_EXAM.intro.ru, C2_EXAM.story!.ru, ...C2_EXAM.tasks.flatMap((t) => (t.kind === 'real' ? [t.real.prompt.ru, ...(t.real.goals ?? []).map((g) => g.label.ru)] : [])), ...(C2_EXAM.explain ?? []).flatMap((e) => [e.prompt.ru, ...e.keyPoints.map((k) => k.ru)])];
    const findings = texts.flatMap((ru) => [
      ...lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`),
      ...(/выпуск|(^|[^а-яё])молча|(^|[^а-яё])против([^а-яё]|$)/i.test(ru) ? [`forbidden form: ${ru.slice(0, 80)}`] : []),
      ...(/\d (ГиБ|процессор|мин)/.test(ru) ? [`no non-breaking space: ${ru.slice(0, 80)}`] : []),
    ]);
    expect(findings).toEqual([]);
  });

  // The exam questions were not linted before the review of 29.12.2026; they are now, with the rules of the modules.
  it('writes the exam questions in Russian without style findings', () => {
    const texts = EXAM_QUIZ.flatMap((q) => [q.prompt.ru, ...('options' in q ? (q.options ?? []).flatMap((o) => [typeof o.text === 'string' ? o.text : o.text.ru, o.why?.ru ?? '']) : [])]);
    const findings = texts.flatMap((raw) => {
      const ru = raw.replace(/```[\s\S]*?```/g, 'код');
      return [
        ...lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`),
        ...FORBIDDEN.filter(([re]) => re.test(ru)).map(([, rule]) => `${rule}: ${ru.slice(0, 80)}`),
      ];
    });
    expect(findings).toEqual([]);
  });

  it('writes the capstone and the exam platform in Russian without style findings', () => {
    const labs = [capstoneLab, examLab];
    const texts = labs.flatMap((l) => [l.title.ru, l.intro.ru, ...l.parts.flatMap((p) => [p.title.ru, ...p.body.filter((b) => typeof (b as { ru?: string }).ru === 'string').map((b) => (b as { ru: string }).ru), ...p.goals.flatMap((g) => [g.text.ru, g.hint.ru])])]);
    const findings = texts.flatMap((ru) => [
      ...lintRuStyle(ru.replace(/`[^`]*`/g, 'код')).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`),
      ...(/выпуск|(^|[^а-яё])молча|(^|[^а-яё])против([^а-яё]|$)/i.test(ru) ? [`forbidden form: ${ru.slice(0, 80)}`] : []),
      ...(/\d (ГиБ|процессор|мин|под)/.test(ru) ? [`no non-breaking space: ${ru.slice(0, 80)}`] : []),
    ]);
    expect(findings).toEqual([]);
  });
});

// ── goal checks on hand-made facts ──

const base = (): CozyFacts => ({
  nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [],
  console: { requests: [] }, vmConsole: { sessions: [] },
} as unknown as CozyFacts);
const tenant = (namespace: string, parentNs: string, quotas: Record<string, string>) => ({ name: namespace.split('-').at(-1)!, namespace, parentNs, ready: true, quotas } as unknown as CozyFacts['tenants'][number]);
const asFacts = (c: CozyFacts) => ({ cozy: c } as unknown as Facts);

describe('the capstone goals', () => {
  it('needs both children under logistics with their quotas and the pod limit', () => {
    const c = base();
    c.tenants.push(tenant(`${LOGISTICS}-warehouse`, LOGISTICS, { cpu: '4', memory: '8Gi', storage: '40Gi' }));
    c.tenants.push(tenant(`${LOGISTICS}-routing`, LOGISTICS, { cpu: '2', memory: '4Gi', storage: '20Gi' }));
    expect(treeBuilt(c)).toBe(false);
    c.tenants[1] = tenant(`${LOGISTICS}-routing`, LOGISTICS, { cpu: '2', memory: '4Gi', storage: '20Gi', pods: '10' });
    expect(treeBuilt(c)).toBe(true);
    // r06 ЗАД-3/1: memory and storage are part of the quota asked.
    c.tenants[0] = tenant(`${LOGISTICS}-warehouse`, LOGISTICS, { cpu: '4', memory: '4Gi', storage: '40Gi' });
    expect(treeBuilt(c)).toBe(false);
    c.tenants[0] = tenant(`${LOGISTICS}-warehouse`, LOGISTICS, { cpu: '4', memory: '8Gi', storage: '400Gi' });
    expect(treeBuilt(c)).toBe(false);
    c.tenants[0] = tenant('tenant-vellum-warehouse', 'tenant-vellum', { cpu: '4' });
    expect(treeBuilt(c)).toBe(false);
  });

  it('places each person in exactly one group and wants a can-i check for each', () => {
    const c = base();
    c.identities = PEOPLE.map((p) => ({ realm: 'cozy', username: p.user, enabled: true, groups: [p.group] }));
    expect(peoplePlaced(c)).toBe(true);
    expect(peopleChecked(c)).toBe(false);
    c.accessChecks = PEOPLE.map((p, i) => ({ via: 'can-i' as const, user: p.user, groups: [], verb: 'create', resource: 'postgreses', namespace: LOGISTICS, allowed: false, who: 'platform-admin', at: i }));
    // Asked as the person but without the group, the API server answers no at any level (f5/2).
    expect(peopleChecked(c)).toBe(false);
    // With the group but in default, every answer is no and says nothing about the department (r05 ПРА-5/5).
    c.accessChecks = PEOPLE.map((p, i) => ({ via: 'can-i' as const, user: p.user, groups: [p.group], verb: 'list', resource: 'pods', namespace: 'default', allowed: false, who: 'platform-admin', at: i }));
    expect(peopleChecked(c)).toBe(false);
    // Kemal asked only about routing, where he may act: whether he sees the rest of the department is not checked (r05 ПРА-5/5).
    c.accessChecks = PEOPLE.map((p, i) => ({ via: 'can-i' as const, user: p.user, groups: [p.group], verb: 'create', resource: 'postgreses', namespace: p.user === 'kemal' ? `${LOGISTICS}-routing` : LOGISTICS, allowed: true, who: 'platform-admin', at: i }));
    expect(peopleChecked(c)).toBe(false);
    c.accessChecks = PEOPLE.map((p, i) => ({ via: 'can-i' as const, user: p.user, groups: [p.group], verb: 'create', resource: 'postgreses', namespace: LOGISTICS, allowed: p.user !== 'kemal', who: 'platform-admin', at: i }));
    expect(peopleChecked(c)).toBe(true);
    // The contractor in the department's group sees the whole department.
    c.identities[3] = { realm: 'cozy', username: 'kemal', enabled: true, groups: [`${LOGISTICS}-admin`] };
    expect(peoplePlaced(c)).toBe(false);
  });

  it('wants the plan at 23:00 UTC in cozy-default and a first backup that went through', () => {
    const c = base();
    c.plans = [{ namespace: LOGISTICS, name: 'ledger-nightly', kind: 'Postgres', app: 'ledger', backupClassName: 'cozy-default', scheduleType: 'cron', cron: '0 2 * * *' }];
    expect(nightly(c)).toBe(false);
    c.plans[0].cron = '0 23 * * *';
    expect(nightly(c)).toBe(true);
    c.backupJobs = [{ namespace: LOGISTICS, name: 'ledger-first', kind: 'Postgres', app: 'ledger', backupClassName: 'cozy-default', phase: 'Succeeded', plan: '' }];
    expect(firstCopy(c)).toBe(true);
  });

  it('wants the cluster ordered by the learner and a restore into the copy with the live database untouched (r05 ПРА-1/2)', () => {
    expect(capstoneLab.prepare!.join('\n')).not.toContain('kind: Kubernetes\n');
    const c = base();
    expect(clusterUp(c)).toBe(false);
    c.clusters = [{ name: 'routes', ns: LOGISTICS, versions: { app: 'v1.34', controlPlane: 'v1.34.9', controlPlaneReady: true, pools: [{ name: 'routes-workers', version: 'v1.34', machineDeployment: 'v1.34.9', ready: 1, replicas: 1 }] } }] as unknown as CozyFacts['clusters'];
    expect(clusterUp(c)).toBe(true);
    c.apps = [{ kind: 'Postgres', name: COPY, ns: LOGISTICS, ready: { status: 'True' }, spec: {}, deleting: false }] as unknown as CozyFacts['apps'];
    c.sql = { [`${LOGISTICS}/postgres-${COPY}`]: { entries: 3 } };
    c.restoreJobs = [{ namespace: LOGISTICS, name: 'check', backup: 'ledger-first', target: COPY, recoveryTime: '', phase: 'Succeeded' }];
    expect(restoreChecked(c)).toBe(true);
    c.restoreJobs.push({ namespace: LOGISTICS, name: 'over', backup: 'ledger-first', target: 'ledger', recoveryTime: '', phase: 'Succeeded' });
    expect(restoreChecked(c)).toBe(false);
  });

  it('accepts the handover note only with every key point tied to its value', () => {
    resetFields();
    const partial = 'Сделал тенанты warehouse (4 CPU) и routing (2 CPU), доступ irina, mark, leo, kemal.';
    expect(submit(NOTE_KEY, NOTE_SPEC, partial, null)).toBe(false);
    // r06 ЗАД-11/1: the refusal names the topic, never the line to paste.
    const said = (NOTE_SPEC.wrong as (v: string, f: null) => { ru: string })(partial, null).ru;
    expect(said).toMatch(/копируется база/);
    expect(said).not.toMatch(/cozy-default|23:00/);
    const people = 'Доступ: irina admin всей Логистики, mark admin склада, leo use, kemal admin только в routing.';
    const rest = 'Кластер routes обновлён до v1.35. Узел srv2 возвращён в работу.';
    const full = `Сделал тенанты warehouse (4 CPU) и routing (2 CPU). ${people} База ledger копируется каждую ночь в 23:00 UTC в классе cozy-default. ${rest}`;
    expect(submit(NOTE_KEY, NOTE_SPEC, full, null)).toBe(true);
    expect(filled(NOTE_KEY)).toBe(true);
    resetFields();
    // A bare 02:00 is not the time of the plan; with its zone it is.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('23:00 UTC', '02:00'), null)).toBe(false);
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('23:00 UTC', '02:00 по UTC+3'), null)).toBe(true);
    resetFields();
    // A CRON_TZ= zone other than UTC never fires on v1.8.0 (stand-c2-2026-12-30/09), so the note may not give it as the plan.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('в 23:00 UTC', 'по расписанию CRON_TZ=Etc/GMT-3 0 2 * * *'), null)).toBe(false);
    resetFields();
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('в 23:00 UTC', 'по расписанию 0 23 * * *'), null)).toBe(true);
    resetFields();
    // Numbers and names without what they belong to do not count.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('Сделал тенанты warehouse (4 CPU) и routing (2 CPU).', 'Сделал тенанты warehouse и routing. Квоты 4 и 2.'), null)).toBe(false);
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('Узел srv2 возвращён в работу.', 'Про srv2 не забыть.'), null)).toBe(false);
    // v02-06 Н-6: the point about backups names the database, not only the class.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('База ledger копируется', 'База копируется'), null)).toBe(false);
    // v09-13 Н-3: «снова» alone may mean the node failed again.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('Узел srv2 возвращён в работу.', 'Узел srv2 снова упал.'), null)).toBe(false);
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace(people, 'Доступ получили irina, mark, leo, kemal.'), null)).toBe(false);
    resetFields();
  });
});

describe('the exam task checks', () => {
  const task = (id: string) => C2_EXAM.tasks.find((t) => t.id === id)!;
  const goal = (id: string, g: string) => {
    const t = task(id);
    if (t.kind !== 'real') throw new Error(id);
    const x = t.real.goals!.find((y) => y.id === g)!;
    return { check: { when: x.check!.when as (f: Facts) => boolean } };
  };

  it('counts the onboarding only with the child under the new tenant and the whole quota', () => {
    const c = base();
    c.tenants.push(tenant('tenant-vellum-kestrel', 'tenant-vellum', { cpu: '8', memory: '16Gi', storage: '80Gi' }), tenant('tenant-vellum-kestrel-qa', 'tenant-vellum-kestrel', { cpu: '2', memory: '4Gi', storage: '20Gi' }));
    expect(goal('onboard-kestrel', 'tree').check.when(asFacts(c))).toBe(true);
    c.tenants[0] = tenant('tenant-vellum-kestrel', 'tenant-vellum', { cpu: '8' });
    expect(goal('onboard-kestrel', 'tree').check.when(asFacts(c))).toBe(false);
    c.tenants[0] = tenant('tenant-vellum-kestrel', 'tenant-vellum', { cpu: '8', memory: '16Gi', storage: '80Gi' });
    c.tenants[1] = tenant('tenant-vellum-qa', 'tenant-vellum', { cpu: '2', memory: '4Gi', storage: '20Gi' });
    expect(goal('onboard-kestrel', 'tree').check.when(asFacts(c))).toBe(false);
  });

  it('counts a can-i check only with the person’s group', () => {
    const c = base();
    const people = [['anna', 'tenant-vellum-kestrel-admin'], ['boris', 'tenant-vellum-kestrel-use'], ['sven', 'tenant-vellum-kestrel-qa-view']];
    c.identities = people.map(([u, g]) => ({ realm: 'cozy', username: u, enabled: true, groups: [g] }));
    c.accessChecks = people.map(([u], i) => ({ via: 'can-i' as const, user: `${u}@kestrel.example.net`, groups: [], verb: 'get', resource: 'pods', namespace: 'tenant-vellum-kestrel', allowed: false, who: 'platform-admin', at: i }));
    expect(goal('onboard-kestrel', 'checked').check.when(asFacts(c))).toBe(false);
    // Acting as the person in the terminal: the user name the API server builds from the token, with the person's groups.
    c.accessChecks = people.map(([u, g], i) => ({ via: 'can-i' as const, user: `https://keycloak.example.org/realms/cozy#${u}`, groups: [g, 'system:authenticated'], verb: 'get', resource: 'pods', namespace: 'tenant-vellum-kestrel', allowed: true, who: 'platform-admin', at: i }));
    expect(goal('onboard-kestrel', 'checked').check.when(asFacts(c))).toBe(true);
  });

  it('does not count a package fix done with ignoreDependencies', () => {
    const c = base();
    c.releases = [{ ns: 'cozy-keycloak', name: 'keycloak', ready: { status: 'True' } }, { ns: 'cozy-system', name: 'cozystack-api', ready: { status: 'True' } }] as unknown as CozyFacts['releases'];
    c.packages = [{ name: 'cozystack.kubevirt-cdi', variant: 'default', ready: { status: 'True' } }, { name: 'cozystack.vm-disk-application', variant: 'default', ready: { status: 'True' } }] as unknown as CozyFacts['packages'];
    expect(goal('package-variant', 'ready').check.when(asFacts(c))).toBe(true);
    c.typed.push({ line: 'kubectl patch package cozystack.vm-disk-application --type merge -p \'{"spec":{"ignoreDependencies":true}}\'', at: 1, exit: 0, out: 'package.cozystack.io/cozystack.vm-disk-application patched', who: 'platform-admin' } as CozyFacts['typed'][number]);
    expect(goal('package-variant', 'ready').check.when(asFacts(c))).toBe(false);
  });

  it('keeps the truststore: removing the entry does not fix the Keycloak package', () => {
    const c = base();
    c.releases = [{ ns: 'cozy-keycloak', name: 'keycloak', ready: { status: 'True' } }] as unknown as CozyFacts['releases'];
    c.packages = [{ name: 'cozystack.keycloak', variant: 'default', ready: { status: 'True' }, values: {} }] as unknown as CozyFacts['packages'];
    expect(goal('package-truststore', 'ready').check.when(asFacts(c))).toBe(false);
    c.packages![0].values = { keycloak: { truststores: [{ configMapName: 'vellum-corp-ca' }] } };
    expect(goal('package-truststore', 'ready').check.when(asFacts(c))).toBe(true);
  });

  it('counts a copy restore only into the copy, with the live database untouched', () => {
    const c = base();
    const ns = 'tenant-vellum-billing';
    c.apps = [
      { kind: 'Postgres', name: 'receipts', ns, ready: { status: 'True' }, spec: {}, deleting: false },
      { kind: 'Postgres', name: 'receipts-check', ns, ready: { status: 'True' }, spec: {}, deleting: false },
    ] as unknown as CozyFacts['apps'];
    c.sql = { [`${ns}/postgres-receipts`]: { orders: 4 }, [`${ns}/postgres-receipts-check`]: { orders: 3 } };
    c.restoreJobs = [{ namespace: ns, name: 'check', backup: 'receipts-nightly', target: 'receipts-check', recoveryTime: '', phase: 'Succeeded' }];
    expect(goal('restore-copy-receipts', 'copy').check.when(asFacts(c))).toBe(true);
    expect(goal('restore-copy-receipts', 'live').check.when(asFacts(c))).toBe(true);
    c.restoreJobs.push({ namespace: ns, name: 'oops', backup: 'receipts-nightly', target: 'receipts', recoveryTime: '', phase: 'Succeeded' });
    expect(goal('restore-copy-receipts', 'live').check.when(asFacts(c))).toBe(false);
  });

  it('wants the drained machine moved by evacuation and, in the cordon variant, the firmware node left closed', () => {
    const c = base();
    const ns = 'tenant-vellum-atlas';
    c.vms = [{ name: 'proxy', ns, ready: true, node: 'srv3', interrupted: false }] as unknown as CozyFacts['vms'];
    c.migrations = [{ name: 'm', ns, vmi: 'vm-instance-proxy', phase: 'Succeeded', origin: 'evacuation', sourceNode: 'srv2', targetNode: 'srv3', conditions: [] }] as unknown as CozyFacts['migrations'];
    c.nodes = [{ name: 'srv1', unschedulable: true }, { name: 'srv2', unschedulable: false }, { name: 'srv3', unschedulable: false }] as unknown as CozyFacts['nodes'];
    expect(goal('fleet-drain-proxy', 'back').check.when(asFacts(c))).toBe(true);
    c.nodes[0] = { name: 'srv1', unschedulable: false } as unknown as CozyFacts['nodes'][number];
    expect(goal('fleet-drain-proxy', 'back').check.when(asFacts(c))).toBe(false);
  });

  it('counts the machine moved by any live migration off srv2, while a database of another task still holds the drain', () => {
    const c = base();
    const ns = 'tenant-vellum-foundry';
    const moved = goal('fleet-drain-gateway', 'moved');
    c.vms = [{ name: 'gateway', ns, ready: true, node: 'srv3', interrupted: false }] as unknown as CozyFacts['vms'];
    // srv2 still carries a one-instance postgres pod; the old check wanted the whole node drained.
    c.migrations = [{ name: 'm', ns, vmi: 'vm-instance-gateway', phase: 'Succeeded', origin: 'manual', sourceNode: 'srv2', targetNode: 'srv3', conditions: [] }] as unknown as CozyFacts['migrations'];
    expect(moved.check.when(asFacts(c))).toBe(true);
    c.migrations![0] = { ...c.migrations![0], origin: 'workload-update' };
    expect(moved.check.when(asFacts(c))).toBe(false);
    c.migrations![0] = { ...c.migrations![0], origin: 'evacuation', sourceNode: 'srv1' };
    expect(moved.check.when(asFacts(c))).toBe(false);
  });

  // v02-06 Н-1 (30.12.2026): the router variant frees srv3, and the move needs the taint forgotten on srv2 gone while srv1 keeps its own.
  it('frees srv3 in the taint variant and wants the machine learning team’s taint on srv1 kept', () => {
    const c = base();
    const ns = 'tenant-vellum-harbor';
    const ml = { key: 'vellum.example.org/dedicated', value: 'ml', effect: 'NoSchedule' };
    c.vms = [{ name: 'router', ns, ready: true, node: 'srv2', interrupted: false }] as unknown as CozyFacts['vms'];
    c.migrations = [{ name: 'm', ns, vmi: 'vm-instance-router', phase: 'Succeeded', origin: 'evacuation', sourceNode: 'srv3', targetNode: 'srv2', conditions: [] }] as unknown as CozyFacts['migrations'];
    c.nodes = [{ name: 'srv1', unschedulable: false, taints: [ml] }, { name: 'srv2', unschedulable: false, taints: [] }, { name: 'srv3', unschedulable: false, taints: [] }] as unknown as CozyFacts['nodes'];
    expect(goal('fleet-drain-router', 'moved').check.when(asFacts(c))).toBe(true);
    expect(goal('fleet-drain-router', 'back').check.when(asFacts(c))).toBe(true);
    // A move off srv2 is not the task's move.
    c.migrations![0] = { ...c.migrations![0], sourceNode: 'srv2', targetNode: 'srv1' };
    expect(goal('fleet-drain-router', 'moved').check.when(asFacts(c))).toBe(false);
    c.migrations![0] = { ...c.migrations![0], sourceNode: 'srv3', targetNode: 'srv1' };
    c.vms![0] = { ...c.vms![0], node: 'srv1' };
    c.nodes[0] = { name: 'srv1', unschedulable: false, taints: [] } as unknown as CozyFacts['nodes'][number];
    expect(goal('fleet-drain-router', 'back').check.when(asFacts(c))).toBe(false);
  });

  // v02-06 Н-2 (30.12.2026): one situation, three ways by the catalog rule; the prompt names neither the type nor the size.
  it('wants the catalog rule applied: a new type, a standard type, a size in the order', () => {
    const vendor = { 'instancetype.kubevirt.io/vendor': 'kubevirt.io' };
    const types = [{ name: 'u1.large', cpu: 2, memory: '8Gi', labels: vendor }, { name: 'u1.xlarge', cpu: 4, memory: '16Gi', labels: vendor }];
    const vm = (ns: string, name: string, spec: Record<string, unknown>) => {
      const c = base();
      c.catalog = { instanceTypes: [...types], images: [] } as unknown as CozyFacts['catalog'];
      c.apps = [{ kind: 'VMInstance', name, ns, ready: { status: 'True' }, spec, deleting: false }] as unknown as CozyFacts['apps'];
      c.vms = [{ name, ns, ready: true, node: 'srv1', interrupted: false }] as unknown as CozyFacts['vms'];
      return c;
    };
    let c = vm('tenant-vellum-render', 'encoder', { instanceType: 'render.c4' });
    expect(goal('catalog-type-render', 'vm').check.when(asFacts(c))).toBe(false);
    c.catalog!.instanceTypes.push({ name: 'render.c4', cpu: 4, memory: '6Gi', labels: {} });
    expect(goal('catalog-type-render', 'vm').check.when(asFacts(c))).toBe(true);
    c.catalog!.instanceTypes.at(-1)!.memory = '8Gi';
    expect(goal('catalog-type-render', 'size').check.when(asFacts(c))).toBe(false);
    c = vm('tenant-vellum-research', 'notebook', { instanceType: 'u1.large' });
    expect(goal('catalog-type-lab', 'vm').check.when(asFacts(c))).toBe(true);
    c.catalog!.instanceTypes.push({ name: 'notebook.c2', cpu: 2, memory: '8Gi', labels: {} });
    c.apps[0].spec = { instanceType: 'notebook.c2' };
    expect(goal('catalog-type-lab', 'size').check.when(asFacts(c))).toBe(false);
    c = vm('tenant-vellum-batch', 'worker', { instanceType: '', resources: { cpu: 3, sockets: 1, memory: '5Gi' } });
    expect(goal('catalog-type-batch', 'vm').check.when(asFacts(c))).toBe(true);
    c.apps[0].spec = { instanceType: 'u1.xlarge' };
    expect(goal('catalog-type-batch', 'size').check.when(asFacts(c))).toBe(false);
  });
});
