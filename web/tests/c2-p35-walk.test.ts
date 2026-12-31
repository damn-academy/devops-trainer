// @vitest-environment jsdom
// Persona p35 Рафаэль (reviews/C2/round-2026-12-29/p35-rafael.ru.md): checks that wanted one command instead of the
// found cause, the type-in test that echoed the answer like a reference, and the terminal's fidelity (a kubeconfig
// that is not one, jsonpath with an escaped dot). The cases marked «before the fix» fail on 094eb140.

import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { resetFields, submit, type FieldSpec } from '../src/blocks/cozystack/c2/labs/field';
import { LAB_TICKETS, ORDERS_NS, ANALYTICS_NS, NORDLINE } from '../src/blocks/cozystack/c2/labs/tickets/pool';
import type { TicketDef } from '../src/blocks/cozystack/c2/labs/tickets/kit';
import { JOURNAL_SAMPLE, STORM_PARTS, emptyStorm, journalMissing } from '../src/blocks/cozystack/c2/sim/alert-storm';
import { M7_FINAL_QUIZ } from '../src/blocks/cozystack/c2/m7/final';
import type { CozyFacts, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import { sarChecks } from '../src/engine/cozystack-kw/facts-c2';
import { Contexts } from '../src/engine/cozystack-kw/tenantk8s/contexts';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import { gradeFill } from '../src/engine/quiz/grade';
import { mountQuiz } from '../src/engine/quiz/render';
import { MemoryBackend, store } from '../src/core/store';
import type { FillCommandItem, QuizItem } from '../src/core/types';
import { setLang } from '../src/core/i18n';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const T0 = 1000;
const typed = (line: string, out: string, extra: Partial<TypedFact> = {}): TypedFact => ({ line, out, at: T0 + 10, exit: 0, who: 'vellum-super-admin', ...extra });
const def = (id: string): TicketDef => LAB_TICKETS.find((d) => d.id === id)!;
const fieldOf = (d: TicketDef): { key: string; spec: FieldSpec } => (d.blocks![0] as unknown as { field: { key: string; spec: FieldSpec } }).field;
const step = (c: CozyFacts): CozyStepFacts => ({ c, done: new Map(), now: 0 } as unknown as CozyStepFacts);
const tenant = (parentNs: string, name: string, cpu: string, extra: Record<string, unknown> = {}) => ({ name, parentNs, namespace: `${parentNs}-${name}`, ready: true, quotas: { cpu }, nsExists: true, nsLabels: {}, quotaObject: null, ...extra });

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(() => { resetFields(); setLang('ru'); });

describe('lab-tickets: a goal checks the state or the right answer, not one command', () => {
  it('ticket 1 (quota): the right remainder counts before the refusal, from the state (before the fix: «does not fit»)', () => {
    const d = def('t2-quota');
    const { key, spec } = fieldOf(d);
    const c = base();
    // The walk's numbers: orders has 4 CPUs, ci 2 and load 1 of them, its own pods take nothing.
    c.tenants = [tenant('tenant-vellum', 'orders', '4', { quotaUsed: { 'limits.cpu': '0' } }), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1')] as never;
    expect(spec.accept('1', step(c))).toBe(true);
    expect(spec.accept('2', step(c))).toBe(false);
    // The parent's own pods count, as quota.go:189 subtracts the pool's usage.
    const used = base();
    used.tenants = [tenant('tenant-vellum', 'orders', '4', { quotaUsed: { 'limits.cpu': '500m' } }), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1')] as never;
    expect(spec.accept('0.5', step(used))).toBe(true);
    expect(spec.accept('1', step(used))).toBe(false);
    // The right number in the field shows the cause was understood: no refusal needs to be typed after it.
    expect(d.read(c, T0)).toBe(false);
    expect(submit(key, spec, '1', step(c))).toBe(true);
    expect(d.read(c, T0)).toBe(true);
  });

  it('ticket 2 (console): any spelling of the manager counts, the OIDC name of Cozystack 1.8.0 too', () => {
    const d = def('t9-console');
    const view = `${NORDLINE}-view`;
    const review = (user: string, groups: string[]) => typed('kubectl create -f sar.json -o yaml', 'allowed: false', {
      who: 'platform-admin',
      reviews: [{ user, groups, resourceAttributes: { namespace: NORDLINE, verb: 'get', group: 'subresources.kubevirt.io', resource: 'virtualmachineinstances', subresource: 'console' }, allowed: false }],
    });
    for (const [user, groups] of [
      ['oskar', [view]],
      ['oskar@nordline.example.net', [view, 'system:authenticated']],
      ['https://keycloak.example.org/realms/cozy#oskar', [view]],
      ['someone-else', [view]],
      // Before the fix: an email-style OIDC name without the group was not recognised.
      ['https://keycloak.example.org/realms/cozy#oskar@nordline.example.net', []],
    ] as [string, string[]][]) {
      const c = base();
      c.typed = [review(user, groups)];
      c.accessChecks = sarChecks(c.typed);
      expect(d.read(c, T0), user).toBe(true);
    }
  });

  it('ticket 6 (domain): the right address in the field counts without the namespace label (before the fix: --show-labels was required)', () => {
    const d = def('t13-domain');
    const { key, spec } = fieldOf(d);
    const c = base();
    c.tenants = [{ ...tenant('tenant-vellum', 'nordline', '60'), nsLabels: { 'namespace.cozystack.io/ingress': 'tenant-root', 'namespace.cozystack.io/host': 'nordline.example.net' } }] as never;
    c.services = [{ ns: 'tenant-root', name: 'root-ingress-controller', type: 'LoadBalancer', addresses: ['192.168.100.100'] }] as never;
    // The walk: the address found straight from the controller's Service.
    c.typed = [typed('kubectl get svc -A | grep ingress', 'tenant-root   root-ingress-controller   LoadBalancer   10.96.0.20   192.168.100.100   80:31080/TCP,443:31443/TCP   1h', { who: 'platform-admin' })];
    expect(d.read(c, T0)).toBe(true);
    const field = base();
    field.tenants = c.tenants; field.services = c.services;
    expect(d.read(field, T0)).toBe(false);
    expect(submit(key, spec, '192.168.100.100', step(field))).toBe(true);
    expect(d.read(field, T0)).toBe(true);
  });

  it('ticket 7 (bucket): the story says where the keys are missing, and the COSI Secret is explained', () => {
    const d = def('t5-bucket');
    expect(d.message.en).not.toMatch(/could not find the user’s keys anywhere/);
    expect(d.message.en).toMatch(/console shows no keys/);
    expect(d.message.ru).toMatch(/В консоли у бакета нет ключей/);
    const ns = `${NORDLINE}-media`;
    const c = base();
    c.bucketKeys = [{ ns, bucket: 'assets', user: 'uploader', secret: 'bucket-assets-uploader-credentials', present: false }] as never;
    c.typed = [typed(`kubectl get secret -n ${ns} bucket-assets-uploader -o yaml`, 'apiVersion: v1\ndata:\n  BucketInfo: eyJzcGVjIjp7fX0=\nkind: Secret\nmetadata:\n  name: bucket-assets-uploader', { who: 'platform-admin' })];
    expect(d.why!(c, T0)?.en).toMatch(/COSI service Secret[\s\S]*does not show it to the tenant/);
  });

  it('ticket 12 (backup): the plan’s class next to the platform’s classes counts (before the fix: only BackupClassNotFound)', () => {
    const d = def('t7-backup');
    const c = base();
    c.typed = [
      typed(`kubectl get plan -n ${ANALYTICS_NS} reports-nightly -o yaml`, 'spec:\n  applicationRef:\n    kind: Postgres\n    name: reports\n  backupClassName: default\n'),
      typed('kubectl get backupclasses', 'NAME           AGE\ncozy-default   2h', { who: 'platform-admin' }),
    ];
    expect(d.read(c, T0)).toBe(true);
    // The class list alone does not show which class the plan wants.
    expect(d.read({ ...c, typed: [c.typed[1]] } as CozyFacts, T0)).toBe(false);
  });

  it('tickets 3 and 12: the goal lines do not name the cause before the diagnosis', () => {
    expect(def('t3-preflight').goal.en).not.toMatch(/quota refused the check job/);
    expect(def('t7-backup').goal.en).not.toMatch(/refers to the right class/);
  });
});

describe('m7-final, the LogsQL type-in test', () => {
  const item = M7_FINAL_QUIZ.find((q) => q.id === 'cozy.q.c2-m7f-fill') as FillCommandItem;

  it('accepts the value by meaning, also with the field name repeated (before the fix: log_source:log_source:kube_events)', async () => {
    expect((await gradeFill(item, 'kube_events')).correct).toBe(true);
    expect((await gradeFill(item, 'log_source:kube_events')).correct).toBe(true);
    expect((await gradeFill(item, '_time:6h log_source:kube_events metadata_namespace:cozy-keycloak')).correct).toBe(true);
  });

  it('names the right value after a wrong look-alike, and the explanation teaches all three', async () => {
    for (const v of ['events', 'log_source:events', 'kubernetes_events', 'k8s-events', 'event', 'kube-events']) {
      const g = await gradeFill(item, v);
      expect(g.correct, v).toBe(false);
      expect(g.feedback.map((b) => b.en).join(' '), v).toMatch(/`kube_events`/);
    }
    expect(item.explain!.en).toMatch(/container_log[\s\S]*kube_events[\s\S]*audit_log/);
  });

  it('prints the whole line only under a right answer (before the fix: the echo of a wrong answer looked like the reference)', async () => {
    setLang('en');
    const answer = async (v: string) => {
      const root = document.createElement('div');
      document.body.append(root);
      mountQuiz(root, item as unknown as QuizItem, { context: 'lesson' });
      const input = root.querySelector<HTMLInputElement>('input.q-fill')!;
      input.value = v;
      input.dispatchEvent(new Event('input'));
      root.querySelector<HTMLButtonElement>('button.btn.primary')!.click();
      for (let i = 0; i < 50 && !root.querySelector('.q-feedback, .q-result, [class*="feedback"]'); i++) await new Promise((r) => setTimeout(r, 10));
      await new Promise((r) => setTimeout(r, 20));
      return root;
    };
    const wrong = await answer('events');
    expect(wrong.querySelector('pre.q-term')).toBeNull();
    const right = await answer('kube_events');
    expect(right.querySelector('pre.q-term')?.textContent).toContain('log_source:kube_events');
  });
});

describe('the terminal as kubectl and bash have it', () => {
  it('an empty kubeconfig is no «invalid kubeconfig»: kubectl v1.35 falls back to localhost:8080 (before the fix)', () => {
    const k = new Contexts();
    const at = (text: string) => { try { k.select(['get', 'nodes', '--kubeconfig', 'front.conf'], {}, { 'front.conf': text }); return ''; } catch (e) { return String((e as Error).message); } };
    expect(at('')).toBe('The connection to the server localhost:8080 was refused - did you specify the right host or port?');
    expect(at('{}')).toBe('The connection to the server localhost:8080 was refused - did you specify the right host or port?');
    expect(at('not: [yaml')).toMatch(/^error: error loading config file "front\.conf": yaml: /);
    expect(at('apiVersion: v1\nkind: Secret\n')).toBe('error: error loading config file "front.conf": no kind "Secret" is registered for version "v1" in scheme "k8s.io/client-go/tools/clientcmd/api/latest/latest.go:50"');
  });

  it('splits a jsonpath with an escaped dot as bash does: quoted it keeps the backslash, unquoted bash removes it', () => {
    // Checked on bash with kubectl v1.35.0: unquoted the template reaches kubectl as {.data.super-admin.conf} and prints nothing.
    expect(splitArgs("kubectl get secret x -o jsonpath='{.data.super-admin\\.conf}'")[5]).toBe('jsonpath={.data.super-admin\\.conf}');
    expect(splitArgs('kubectl get secret x -o jsonpath="{.data.super-admin\\.conf}"')[5]).toBe('jsonpath={.data.super-admin\\.conf}');
    expect(splitArgs('kubectl get secret x -o jsonpath={.data.super-admin\\.conf}')[5]).toBe('jsonpath={.data.super-admin.conf}');
  });
});

describe('lab-alert-storm, the shift log', () => {
  it('does not count an entry for work the model does not show (before the fix: passed with no action set)', () => {
    const g = STORM_PARTS.flatMap((p) => p.goals).find((x) => x.id === 'journal')!;
    const s = { ...emptyStorm(), journal: JOURNAL_SAMPLE.en };
    expect(journalMissing(s.journal)).toEqual([]);
    expect(g.check({ s } as never)).toBe(false);
    expect(g.why!({ s } as never)?.en).toMatch(/work the model does not show yet/);
  });
});
