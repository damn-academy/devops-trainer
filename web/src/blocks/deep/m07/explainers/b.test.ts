// @vitest-environment jsdom
// Living models of module 7, part B: the admission conveyor (both parts), the
// Pod Security bars and the audit book. Model rules first, then the checks
// every deep explainer passes.
import { describe, expect, it } from 'vitest';
import { NO_SUCH_KEY, VAP_TYPO, WEBHOOK_GONE } from './msg';
import { evaluate, SAMPLES, sieveScene, stamp } from './sieve';
import { details, fieldsAt, psaScene } from './psa';
import { auditScene, levelOf, partsOf } from './audit';
import { EV_BOB } from './audit-events';
import { commonChecks, defaults } from './common.test-util';
import { m07Explainers } from '.';

const sv = (p: Record<string, unknown>, b: string[] = []) => sieveScene.run({ ...defaults(sieveScene), ...p } as never, new Set(b));
const sample = (id: string) => SAMPLES.find((s) => s.id === id)!;
const termOf = (f: { state: { term: string[] } }[]) => f.at(-1)!.state.term.join('\n');

describe('deep.stamp-sieve model', () => {
  it('replicas <= 5 refuses big in shop with the recorded message and leaves blog alone', () => {
    const f = sv({});
    expect(termOf(f)).toContain(`error: failed to create deployment: deployments.apps "big" is forbidden: ValidatingAdmissionPolicy 'replicas-limit' with binding 'replicas-limit-shop' denied request: no more than 5 replicas`);
    expect(termOf(f)).toContain('deployment.apps/big created');
    expect(f.at(-1)!.state.items.find((x) => x.s.id === 'd-blog')!.fate).toBe('stored');
  });
  it('the registry rule refuses hub with the recorded text and passes lab', () => {
    const t = termOf(sv({ expr: 'registry' }));
    expect(t).toContain(`Error from server (Forbidden): pods "hub" is forbidden: ValidatingAdmissionPolicy 'our-registry' with binding 'our-registry-shop' denied request: images must come from registry.lab`);
    expect(t).toContain('pod/lab created');
  });
  it("labels.team != '' gives the recorded evaluation error, has() a clean message", () => {
    expect(evaluate('teamNe', sample('d-small'))).toBe('error');
    expect(termOf(sv({ expr: 'teamNe' }))).toContain(NO_SUCH_KEY);
    expect(termOf(sv({ expr: 'teamHas' }))).toContain('deployment small has no team label');
  });
  it('Warn admits with the recorded warning before the created line; Audit admits silently with an annotation', () => {
    const t = termOf(sv({ action: 'Warn' }));
    expect(t).toContain("Warning: Validation failed for ValidatingAdmissionPolicy 'replicas-limit' with binding 'replicas-limit-shop': no more than 5 replicas\ndeployment.apps/big created");
    const a = sv({ action: 'Audit' }).at(-1)!.state;
    expect(a.term.join('\n')).not.toContain('Warning');
    expect(a.audit[0]).toContain('validation.policy.admission.k8s.io/validation_failure');
  });
  it('the stamp runs before the sieve: the sieve sees team=shop, and team=blog is overwritten', () => {
    expect(stamp(sample('p-other'), true).s.labels.team).toBe('shop');
    const on = sv({ part: 'all' });
    expect(on.map((x) => x.id)).toEqual(['belt', 'stamp', 'schema', 'sieve', 'webhook', 'etcd']);
    expect(on.at(-1)!.state.items.find((x) => x.s.id === 'p-lab')!.fate).toBe('stored');
    const off = sv({ part: 'all', stamp: false });
    expect(termOf(off)).toContain(`pods "lab" is forbidden: ValidatingAdmissionPolicy 'need-team' with binding 'need-team-shop' denied request: pods need a team label`);
  });
  it('a webhook with failurePolicy Fail and no service stops every Deployment, Ignore lets them through', () => {
    const f = sv({ part: 'all', webhook: 'fail' });
    expect(f.find((x) => x.id === 'webhook')!.stop!.tool).toContain(WEBHOOK_GONE);
    expect(f.at(-1)!.state.items.filter((x) => x.s.kind === 'deployment').every((x) => x.fate !== 'stored')).toBe(true);
    expect(termOf(sv({ part: 'all', webhook: 'ignore' }))).not.toContain('failed calling webhook');
  });
  it('a syntax error is caught when the policy is applied', () => {
    expect(sv({}, ['typo']).at(-1)!.stop!.tool).toContain(VAP_TYPO);
  });
});

describe('deep.psa-bars model', () => {
  const run = (p: Record<string, unknown>) => psaScene.run({ ...defaults(psaScene), ...p } as never, new Set());
  it('baseline refuses priv, caps and host with the recorded texts and admits the plain pod with a restricted warning', () => {
    const f = run({});
    expect(f.find((x) => x.id === 'priv')!.stop!.tool).toContain('violates PodSecurity "baseline:latest": privileged (container "priv" must not set securityContext.privileged=true)');
    expect(f.find((x) => x.id === 'caps')!.stop!.tool).toContain('non-default capabilities (container "caps" must not include "NET_ADMIN" in securityContext.capabilities.add)');
    expect(f.find((x) => x.id === 'host')!.stop!.tool).toContain('host namespaces (hostPID=true)');
    const another = f.find((x) => x.id === 'another')!;
    expect(another.stop).toBeUndefined();
    expect(another.state.term).toContain('Warning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "another"');
  });
  it('restricted refuses the plain pod and admits only the prepared one; running pods only bring a warning', () => {
    const f = run({ enforce: 'restricted' });
    expect(f.find((x) => x.id === 'another')!.stop).toBeTruthy();
    expect(f.find((x) => x.id === 'web')!.stop).toBeUndefined();
    expect(f.find((x) => x.id === 'label')!.state.term).toContain('Warning: existing pods in namespace "legacy" violate the new PodSecurity enforce level "restricted:latest"');
    expect(f.at(-1)!.state.inside).toContain('root');
  });
  it('the restricted capabilities check replaces the baseline one', () => {
    expect(details('caps', 'restricted')).not.toContain('non-default capabilities');
    expect(details('caps', 'restricted')).toContain('must set securityContext.capabilities.drop=["ALL"]; container "caps" must not include "NET_ADMIN"');
    expect(fieldsAt('web', 'restricted')).toEqual([]);
  });
  it('a Deployment is never refused; under restricted its ReplicaSet fails with FailedCreate', () => {
    const f = run({ enforce: 'restricted', events: 'deploy' });
    expect(f.find((x) => x.id === 'deploy')!.stop).toBeUndefined();
    expect(f.find((x) => x.id === 'deploy')!.state.term).toContain('deployment.apps/api created');
    expect(f.find((x) => x.id === 'rs')!.stop!.tool).toContain('FailedCreate   replicaset/api-7f98bcb695');
    expect(run({ enforce: 'baseline', events: 'deploy' }).find((x) => x.id === 'rs')!.stop).toBeUndefined();
  });
  it('audit admits and annotates', () => {
    const f = run({ enforce: 'none', warn: 'none', audit: 'restricted' });
    expect(f.find((x) => x.id === 'another')!.state.audit).toContain('pod-security.kubernetes.io/audit-violations: would violate PodSecurity "restricted:latest"');
  });
});

describe('deep.audit-book model', () => {
  const run = (p: Record<string, unknown>) => auditScene.run({ ...defaults(auditScene), ...p } as never, new Set());
  it('the first matching rule wins and sets what the entry holds', () => {
    expect(levelOf('selfsubjectaccessreviews', { secrets: 'Metadata', rest: 'None' }).level).toBe('RequestResponse');
    expect(levelOf('secrets', { secrets: 'Metadata', rest: 'RequestResponse' }).level).toBe('Metadata');
    expect(partsOf('Metadata')).toEqual(['metadata']);
    expect(partsOf('RequestResponse')).toEqual(['metadata', 'requestObject', 'responseObject']);
    expect(partsOf('None')).toEqual([]);
  });
  it('the recorded entry answers who deleted settings and by which binding', () => {
    const ev = JSON.parse(EV_BOB);
    expect(ev.user.username).toBe('admin');
    expect(ev.impersonatedUser.username).toBe('bob');
    expect(ev.annotations['authorization.k8s.io/reason']).toBe('RBAC: allowed by RoleBinding "bob-edit/shop" of ClusterRole "edit" to User "bob"');
    expect(run({}).at(-1)!.state.hot).toContain('impersonatedUser');
  });
  it('level None leaves no trace; RequestReceived doubles the stages', () => {
    const none = run({ rest: 'None' });
    expect(none.at(-1)!.state.entries.map((e) => e.req)).toEqual(['review', 'secret']);
    expect(run({ received: true }).at(-1)!.state.entries[0].stages).toEqual(['RequestReceived', 'ResponseComplete']);
  });
});

describe('module 7 explainers, part B', () => {
  it('registers the five models with their concepts', () => {
    expect(m07Explainers.map((e) => e.id)).toEqual(['deep.passport-control', 'deep.can-i-grid', 'deep.stamp-sieve', 'deep.psa-bars', 'deep.audit-book']);
    for (const e of m07Explainers) expect(e.concepts!.length).toBeGreaterThan(0);
  });
  commonChecks(sieveScene, { part: 'vap' });
  commonChecks(sieveScene, { part: 'all' }, [
    { p: { ...defaults(sieveScene, { part: 'all' }), webhook: 'fail', stamp: false, exprAll: 'teamNe', action: 'Warn' }, b: new Set() },
  ]);
  commonChecks(psaScene, {}, [
    { p: { ...defaults(psaScene), enforce: 'restricted', warn: 'none', audit: 'baseline', events: 'deploy' }, b: new Set() },
  ]);
  commonChecks(auditScene);
});
