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
import { LOGISTICS, NOTE_KEY, NOTE_SPEC, PEOPLE, capstoneLab, firstCopy, nightly, peopleChecked, peoplePlaced, treeBuilt } from '../src/blocks/cozystack/c2/labs/capstone';
import { examLab } from '../src/blocks/cozystack/c2/labs/exam-lab';
import { EXAM_PRACTICE, EXAM_TICKET_ROWS, examPrep } from '../src/blocks/cozystack/c2/labs/exam-tasks';
import { EXAM_TICKETS } from '../src/blocks/cozystack/c2/labs/tickets/pool';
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

  it('draws two tickets that do not touch the same thing, never rows 1, 6 and 9', () => {
    expect(EXAM_TICKET_ROWS).not.toContain(1);
    expect(EXAM_TICKET_ROWS).not.toContain(6);
    expect(EXAM_TICKET_ROWS).not.toContain(9);
    for (let i = 0; i < 60; i++) {
      const tasks = pickTasks(C2_EXAM, `seed-${i}`);
      const tickets = tasks.filter((t) => t.pool === 'ticket');
      const [a, b] = tickets.map((t) => EXAM_TICKETS.find((d) => d.id === t.id)!);
      expect(a.touches.filter((x) => b.touches.includes(x)), `seed-${i}`).toEqual([]);
      // No two drawn tasks share an apart tag.
      const tags = tasks.flatMap((t) => t.apart ?? []);
      expect(new Set(tags).size, `seed-${i}: ${tags.join(' ')}`).toBe(tags.length);
    }
  });

  it('gives a retake other names in every practical pool with two variants', () => {
    let n = 0;
    const fresh = () => `retake-${n++}`;
    const first = pickTasks(C2_EXAM, 'learner-1');
    const again = pickTasks(C2_EXAM, retakeSeed(C2_EXAM, [{ mode: 'exam', seed: 'learner-1' }], fresh));
    for (const pool of ['onboard', 'package', 'restore', 'catalog', 'fleet']) {
      expect(again.find((t) => t.pool === pool)!.id, pool).not.toBe(first.find((t) => t.pool === pool)!.id);
    }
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

  it('prepares only the drawn tasks, the package fault last', () => {
    const tasks = pickTasks(C2_EXAM, 'prep').map((t) => t.id);
    const p = examPrep(tasks);
    const drawnLab = examLab.drawn!(tasks);
    expect(drawnLab.prepare!.length).toBe((examLab.prepare ?? []).length + p.prepare.length);
    const onboard = EXAM_PRACTICE.find((x) => x.task.pool === 'onboard' && tasks.includes(x.task.id))!;
    expect(Object.keys(p.files)).toContain('users.yaml');
    expect(String(p.files['users.yaml'])).toContain('KeycloakRealmUser');
    expect(onboard.prep.files).toBeDefined();
    const pkg = EXAM_PRACTICE.find((x) => x.task.pool === 'package')!;
    expect(pkg.prep.last).toBe(true);
    // A variant without the restore task does not order its database.
    const other = EXAM_PRACTICE.filter((x) => x.task.pool === 'restore').map((x) => x.task.id).find((id) => !tasks.includes(id))!;
    expect(p.prepare.join('\n')).not.toContain(other.replace('restore-', 'name: '));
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
    c.accessChecks = PEOPLE.map((p, i) => ({ via: 'can-i' as const, user: p.user, groups: [], verb: 'create', resource: 'postgreses', namespace: LOGISTICS, allowed: true, who: 'platform-admin', at: i }));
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
    // Numbers and names without what they belong to do not count.
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('Сделал тенанты warehouse (4 CPU) и routing (2 CPU).', 'Сделал тенанты warehouse и routing. Квоты 4 и 2.'), null)).toBe(false);
    expect(submit(NOTE_KEY, NOTE_SPEC, full.replace('Узел srv2 возвращён в работу.', 'Про srv2 не забыть.'), null)).toBe(false);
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

  it('counts the onboarding only with the child under the new tenant', () => {
    const c = base();
    c.tenants.push(tenant('tenant-vellum-kestrel', 'tenant-vellum', { cpu: '8' }), tenant('tenant-vellum-kestrel-qa', 'tenant-vellum-kestrel', { cpu: '2' }));
    expect(goal('onboard-kestrel', 'tree').check.when(asFacts(c))).toBe(true);
    c.tenants[1] = tenant('tenant-vellum-qa', 'tenant-vellum', { cpu: '2' });
    expect(goal('onboard-kestrel', 'tree').check.when(asFacts(c))).toBe(false);
  });

  it('does not count the package fix done with ignoreDependencies', () => {
    const c = base();
    c.releases = [{ ns: 'cozy-keycloak', name: 'keycloak', ready: { status: 'True' } }, { ns: 'cozy-system', name: 'cozystack-api', ready: { status: 'True' } }] as unknown as CozyFacts['releases'];
    expect(goal('package-signin', 'ready').check.when(asFacts(c))).toBe(true);
    c.typed.push({ line: 'kubectl patch package cozystack.keycloak --type merge -p \'{"spec":{"ignoreDependencies":true}}\'', at: 1, exit: 0, out: 'package.cozystack.io/cozystack.keycloak patched', who: 'platform-admin' } as CozyFacts['typed'][number]);
    expect(goal('package-signin', 'ready').check.when(asFacts(c))).toBe(false);
  });

  it('switches a catalog kind off only through the disabled list with the Package gone', () => {
    const c = base();
    c.bundles = { enabled: [], disabled: ['cozystack.clickhouse-application'] };
    c.packages = [{ name: 'cozystack.clickhouse-application', keep: true } as unknown as NonNullable<CozyFacts['packages']>[number]];
    c.catalog = { kinds: ['ClickHouse'], instanceTypes: [], images: [] };
    expect(goal('catalog-clickhouse', 'off').check.when(asFacts(c))).toBe(true);
    expect(goal('catalog-clickhouse', 'gone').check.when(asFacts(c))).toBe(false);
    c.packages = [];
    c.catalog.kinds = [];
    expect(goal('catalog-clickhouse', 'gone').check.when(asFacts(c))).toBe(true);
  });
});
