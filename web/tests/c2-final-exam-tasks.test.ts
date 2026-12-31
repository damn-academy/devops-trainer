// The practical tasks of the C2 exam after the persona round of 29.12.2026 (reviews/C2/round-2026-12-29):
// - p35 №12, task e-audit: auditing set up by hand (pgaudit in the preload list, pgaudit.log and log_connections in
//   postgresql.parameters) gives the same server configuration as audit.enabled in the v1.8.0 chart
//   (packages/apps/postgres/templates/db.yaml:396–427), and the exam refused it without saying why;
// - p36 №22, task catalog-type-batch: «Either instanceType or resources (cpu, sockets, memory) must be specified» is the
//   v1.8.0 chart's own message for a resources block without sockets (packages/apps/vm-instance/templates/vm.yaml:19–21);
//   the goal now asks for a complete block, and the failing explanation points at the fields the message lists;
// - p36 №23, task e-redis-tls: the release said «no matches for kind VMServiceScrape», because the tab registers no
//   VictoriaMetrics CRDs, while a real platform has them and reports only the RedisFailover refusal (golden
//   stand-c2-2026-12-30/09-redis-backup-plan-tls.txt:173).

import { describe, expect, it } from 'vitest';
import { auditTicket } from '../src/blocks/cozystack/c2/labs/tickets/beyond';
import { ticketTask } from '../src/blocks/cozystack/c2/labs/tickets/pool';
import { EXAM_PRACTICE } from '../src/blocks/cozystack/c2/labs/exam-tasks';
import { evaluateCheck } from '../src/core/check';
import { helmApplyError } from '../src/engine/cozystack-kw/helm';
import type { CozyFacts } from '../src/engine/cozystack-kw/lab-types';
import type { Facts, RealTask } from '../src/core/types';

const EMPTY: CozyFacts = { nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } };
const facts = (c: Partial<CozyFacts>): Facts => ({ cozy: { ...EMPTY, ...c } } as unknown as Facts);
const app = (kind: string, name: string, ns: string, spec: Record<string, unknown>, ready = true) => ({ kind, name, ns, spec, ready: { status: ready ? 'True' : 'False' } }) as unknown as CozyFacts['apps'][number];
const typed = (line: string, out: string) => ({ line, exit: 0, out, at: 1 }) as unknown as CozyFacts['typed'][number];

describe('exam task e-audit accepts auditing set up by hand', () => {
  const def = auditTicket({ id: 'e-audit', tenant: 'treasury', app: 'journal', who: { ru: 'Казначейство', en: 'Treasury' } });
  const ns = 'tenant-vellum-treasury';
  const explainPreload = typed('kubectl explain postgres.spec.postgresql', 'sharedPreloadLibraries\t<[]string>\n  Libraries loaded at server start, restricted to an allowlist');
  const explainAudit = typed('kubectl explain postgres.spec.audit', 'Enable PostgreSQL auditing. Loads the pgaudit extension');

  it('counts audit.enabled with the default classes', () => {
    const c = { ...EMPTY, apps: [app('Postgres', 'journal', ns, { audit: { enabled: true } })], typed: [explainAudit] };
    expect(def.fixed(c, 0) && def.read(c, 0)).toBe(true);
  });

  it('counts the same audit set up through the preload list and the server parameters (Rafael’s path)', () => {
    const c = { ...EMPTY, apps: [app('Postgres', 'journal', ns, { postgresql: { sharedPreloadLibraries: ['pgaudit'], parameters: { 'pgaudit.log': 'ddl,role', log_connections: 'on', log_disconnections: 'on' } } })], typed: [explainPreload] };
    expect(def.fixed(c, 0)).toBe(true);
    expect(def.read(c, 0)).toBe(true);
  });

  it('refuses classes without pgaudit loaded, and says so', () => {
    const c = { ...EMPTY, apps: [app('Postgres', 'journal', ns, { postgresql: { parameters: { log_connections: 'on' } } })], typed: [explainPreload] };
    expect(def.fixed(c, 0)).toBe(false);
    expect(def.why!(c, 0)!.ru).toMatch(/модуль pgaudit не загружается при старте/);
  });

  it('refuses an audit that misses connections or schema changes', () => {
    const noConn = { ...EMPTY, apps: [app('Postgres', 'journal', ns, { audit: { enabled: true }, postgresql: { parameters: { log_connections: 'off' } } })] };
    expect(def.fixed(noConn, 0)).toBe(false);
    expect(def.why!(noConn, 0)!.ru).toMatch(/журнал подключений выключен/);
    const noDdl = { ...EMPTY, apps: [app('Postgres', 'journal', ns, { audit: { enabled: true, log: 'read' } })] };
    expect(def.fixed(noDdl, 0)).toBe(false);
  });

  it('tells, in the exam task, which half of the goal was missing', () => {
    const task = ticketTask(def, 8);
    const goal = (task as unknown as { real: RealTask }).real.goals![0];
    const stateOnly = facts({ apps: [app('Postgres', 'journal', ns, { audit: { enabled: true } })] });
    expect(evaluateCheck(goal.check, stateOnly).say?.ru).toMatch(/набранные команды не показывают, где вы нашли/);
    const readOnly = facts({ apps: [app('Postgres', 'journal', ns, {})], typed: [explainAudit] });
    expect(evaluateCheck(goal.check, readOnly).say?.ru).toMatch(/Причину вы нашли, но к концу попытки/);
    expect((task as unknown as { real: RealTask }).real.solution?.ru).toMatch(/audit\.enabled: true/);
  });
});

describe('exam task catalog-type-batch points at the incomplete resources block', () => {
  const task = EXAM_PRACTICE.find((x) => x.task.id === 'catalog-type-batch')!.task as unknown as { real: RealTask };
  const size = task.real.goals!.find((g) => g.id === 'size')!;
  it('asks for a complete block in the goal and explains a block without sockets', () => {
    expect(size.label.ru).toContain('полным блоком `resources`');
    expect(size.label.en).toContain('complete `resources` block');
    const f = facts({ apps: [app('VMInstance', 'worker', 'tenant-vellum-batch', { instanceType: '', resources: { cpu: 3, memory: '5Gi' } }, false)] });
    const r = evaluateCheck(size.check, f);
    expect(r.pass).toBe(false);
    expect(r.say?.ru).toMatch(/не все поля, которые перечисляет сообщение чарта/);
    const ok = facts({ apps: [app('VMInstance', 'worker', 'tenant-vellum-batch', { instanceType: '', resources: { cpu: 3, sockets: 1, memory: '5Gi' } })] });
    expect(evaluateCheck(size.check, ok).pass).toBe(true);
  });
});

describe('a refused object of a release reads as Helm reports it', () => {
  it('drops the «no matches» lines of CRDs the tab does not register and kubectl’s prefix', () => {
    const stderr = [
      'error: resource mapping not found for name: "redis-tokens" namespace: "tenant-vellum-sessions" from "STDIN": no matches for kind "VMServiceScrape" in version "operator.victoriametrics.com/v1beta1"',
      'ensure CRDs are installed first',
      'Error from server (Invalid): RedisFailover.databases.spotahome.com "redis-tokens" is invalid: spec: Invalid value: "object": TLS cannot be enabled or disabled on an existing RedisFailover; create a new one',
    ].join('\n');
    expect(helmApplyError(stderr)).toBe('RedisFailover.databases.spotahome.com "redis-tokens" is invalid: spec: Invalid value: "object": TLS cannot be enabled or disabled on an existing RedisFailover; create a new one');
    expect(helmApplyError('Error from server (Forbidden): admission webhook denied the request')).toBe('admission webhook denied the request');
    // The aggregate line kubectl prints for several errors of one apply.
    const aggregate = '[resource mapping not found for name: "redis-tokens" namespace: "tenant-vellum-sessions" from "STDIN": no matches for kind "VMServiceScrape" in version "operator.victoriametrics.com/v1beta1"\nensure CRDs are installed first, Error from server (Invalid): RedisFailover.databases.spotahome.com "redis-tokens" is invalid: spec: Invalid value: "object": TLS cannot be enabled or disabled on an existing RedisFailover; create a new one]';
    expect(helmApplyError(aggregate)).toMatch(/^RedisFailover\.databases\.spotahome\.com "redis-tokens" is invalid: .*create a new one$/);
    expect(helmApplyError('error: [no matches for kind "VMServiceScrape" in version "operator.victoriametrics.com/v1beta1", Error from server (Invalid): X is invalid]')).toBe('X is invalid');
  });
});
