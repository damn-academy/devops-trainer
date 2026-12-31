// @vitest-environment jsdom
// Persona p32 Нино (reviews/C2/round-2026-12-29/p32-nino.ru.md): checks that refused
// right actions, the disabled Keycloak user and the quota given beyond the agreement.
// Each case fails on the code before the fix (b45525ae).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { resetFields, submit, type FieldSpec } from '../src/blocks/cozystack/c2/labs/field';
import type { CozyFacts, CozyPart, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import { ensureRealm, realmIdentities, resetKeycloak } from '../src/engine/cozystack-kw/keycloak';
import { findIdentity } from '../src/engine/cozystack-kw/platform';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import { CozyShell } from '../src/engine/cozystack-kw/shell';
import { identityLabel } from '../src/engine/cozystack-kw/widget';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import { setLang } from '../src/core/i18n';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const typed = (line: string, out: string, who = 'platform-admin', at = 1, extra: Partial<TypedFact> = {}): TypedFact => ({ line, out, who, at, exit: 0, ...extra });
const goal = (lab: string, id: string) => C2_LABS[lab].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const step = (c: CozyFacts): CozyStepFacts => ({ c, done: new Map() } as unknown as CozyStepFacts);
const spec = (lab: string, key: string): FieldSpec => (C2_LABS[lab].parts.flatMap((p: CozyPart) => p.body).find((b) => (b as { field?: { key: string } }).field?.key === key) as unknown as { field: { spec: FieldSpec } }).field.spec;

afterEach(() => { resetFields(); resetKeycloak(); setLang('ru'); });

describe('onboard-team, part 4: a user switched off with enabled: false', () => {
  const PATCH = "kubectl patch keycloakrealmuser -n cozy-keycloak tomas --type merge -p '{\"spec\":{\"groups\":[],\"enabled\":false}}'";
  const leaver = goal('c2.onboard-team', 'leaver');

  it('stays in the role list, marked disabled, and is found by id', () => {
    const r = ensureRealm('cozy');
    r.users.push({ id: 'u1', username: 'tomas', enabled: false, emailVerified: true, createdTimestamp: 0, groups: [], by: 'test' });
    const me = realmIdentities().find((i) => i.id === 'kc:tomas');
    expect(me?.disabled).toBe(true);
    expect(findIdentity('kc:tomas')?.disabled).toBe(true);
    expect(identityLabel(me!)).toMatch(/выключен \(enabled: false\)/);
  });

  it('gets no access in the terminal: kubectl fails at the login and never reaches the API server', async () => {
    const kubectl = vi.fn(async () => ({ code: 0, stdout: 'NAME      READY\nreports   True\n', stderr: '' }));
    const tomas = (): Identity => ({ id: 'kc:tomas', user: 'https://keycloak.example.org/realms/cozy#tomas', name: 'tomas', groups: ['system:authenticated'], disabled: true });
    const s = new CozyShell({ kubectl } as unknown as CozystackTab, tomas, splitArgs, { files: () => ({}) });
    const r = await s.exec('kubectl get postgreses -n tenant-vellum-analytics');
    expect(r.exit).toBe(1);
    expect(r.out).toMatch(/Account is disabled, contact your administrator\./);
    expect(r.out).toMatch(/getting credentials: exec: executable kubectl failed with exit code 1/);
    expect(kubectl).not.toHaveBeenCalled();
  });

  it('the goal counts the refused login of the disabled user', () => {
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: false, groups: [] }];
    c.typed = [typed(PATCH, 'keycloakrealmuser.v1.edp.epam.com/tomas patched', 'platform-admin', 5),
      typed('kubectl get postgreses -n tenant-vellum-analytics', 'error: get-token: authentication error: Keycloak: Account is disabled, contact your administrator.\nUnable to connect to the server: getting credentials: exec: executable kubectl failed with exit code 1\n', 'kc:tomas', 9, { exit: 1 })];
    expect(leaver.check(step(c))).toBe(true);
  });

  it('the goal counts the cluster administrator’s --as=tomas without an Analytics group', () => {
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: false, groups: [] }];
    c.typed = [typed(PATCH, 'keycloakrealmuser.v1.edp.epam.com/tomas patched', 'platform-admin', 5),
      typed('kubectl get postgreses -n tenant-vellum-analytics --as=tomas', 'Error from server (Forbidden): postgreses.apps.cozystack.io is forbidden: User "tomas" cannot list resource "postgreses" in API group "apps.cozystack.io" in the namespace "tenant-vellum-analytics"\n', 'platform-admin', 9, { exit: 1 })];
    expect(leaver.check(step(c))).toBe(true);
    // With the Analytics group impersonated, a refusal would prove nothing.
    c.typed[1] = typed('kubectl get postgreses -n tenant-vellum-analytics --as=tomas --as-group=tenant-vellum-analytics-view', 'Error from server (Forbidden): …cannot list…', 'platform-admin', 9, { exit: 1 });
    expect(leaver.check(step(c))).toBe(false);
  });

  it('a disabled user who kept the group is told to empty the groups as well', () => {
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'tomas', enabled: false, groups: ['tenant-vellum-analytics-use'] }];
    expect(leaver.check(step(c))).toBe(false);
    expect(leaver.why?.(step(c))?.ru).toMatch(/пустой список `spec.groups`/);
  });
});

describe('onboard-team, part 2: a SubjectAccessReview through a pipe', () => {
  const checked = goal('c2.onboard-team', 'checked');
  const canI = (user: string, group: string) => [
    typed(`kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-vellum-analytics --as=${user} --as-group=${group}`, user === 'kai' ? 'yes\n' : 'no\n'),
    typed(`kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-analytics --as=${user} --as-group=${group}`, 'no\n'),
  ];
  const review = (user: string, group: string, allowed: boolean) => ({ user, groups: [group, 'system:authenticated'], resourceAttributes: { namespace: 'tenant-vellum-analytics', verb: 'get', group: 'subresources.kubevirt.io', resource: 'virtualmachineinstances', subresource: 'console' }, allowed });

  it('counts the answers the shell remembered for `sed … | kubectl create -f -` and `… | grep allowed`', () => {
    const c = base();
    c.typed = [
      ...canI('mira', 'tenant-vellum-analytics-view'), ...canI('tomas', 'tenant-vellum-analytics-use'), ...canI('kai', 'tenant-vellum-analytics-admin'),
      typed('kubectl create -f sar.yaml -o yaml | grep allowed', '  allowed: false\n', 'platform-admin', 2, { reviews: [review('mira', 'tenant-vellum-analytics-view', false)] }),
      typed("sed 's/mira/tomas/; s/-view/-use/' sar.yaml | kubectl create -f - -o yaml | grep allowed", '  allowed: true\n', 'platform-admin', 3, { reviews: [review('tomas', 'tenant-vellum-analytics-use', true)] }),
      typed("sed 's/mira/kai/; s/-view/-admin/' sar.yaml | kubectl create -f - -o yaml | grep allowed", '  allowed: true\n', 'platform-admin', 4, { reviews: [review('kai', 'tenant-vellum-analytics-admin', true)] }),
    ];
    expect(checked.check(step(c))).toBe(true);
  });

  it('the hint names what is missing for whom', () => {
    const c = base();
    c.typed = [...canI('mira', 'tenant-vellum-analytics-view'), ...canI('tomas', 'tenant-vellum-analytics-use'), ...canI('kai', 'tenant-vellum-analytics-admin'),
      typed('kubectl create -f sar.yaml -o yaml | grep allowed', '  allowed: false\n', 'platform-admin', 2, { reviews: [review('mira', 'tenant-vellum-analytics-view', false)] })];
    expect(checked.check(step(c))).toBe(false);
    const why = checked.why?.(step(c))?.ru ?? '';
    expect(why).toMatch(/`tomas` — SubjectAccessReview о консоли с группой `tenant-vellum-analytics-use`/);
    expect(why).toMatch(/`kai`/);
    expect(why).not.toMatch(/`mira`/);
  });
});

describe('offboard, part 4: why no backup of the machine is left, checked by content', () => {
  const s = () => spec('c2.offboard', 'c2-offboard-why');
  it.each([
    'Копия лежит в Velero, и финализатор объекта Backup удалит её вместе с тенантом',
    'Объект Backup лежит в tenant-vellum-pilot-dev и удалится вместе с тенантом, а его финализатор удалит копию в Velero',
    'The Backup object lives in the namespace tenant-vellum-pilot-dev and goes with the tenant',
  ])('takes «%s»', (answer) => {
    expect(submit('c2-offboard-why', s(), answer, null)).toBe(true);
  });
  it.each(['потому что тенант удалят', 'Копию удалят вместе с тенантом', 'Копия в Velero не удалится'])('refuses «%s» and says what is missing', (answer) => {
    expect(submit('c2-offboard-why', s(), answer, null)).toBe(false);
    const wrong = s().wrong;
    expect(typeof wrong === 'function' ? wrong(answer, null).ru : '').not.toBe('');
  });
});

describe('quota-tickets, ticket 2: Nordline gets the one agreed CPU, not more', () => {
  const g = goal('c2.quota-tickets', 'disk-loaded');
  const loaded = (cpu: string) => {
    const c = base();
    c.dataVolumes = [{ ns: 'tenant-vellum-nordline', name: 'vm-disk-legacy', phase: 'Succeeded', progress: '100.0%' } as never];
    c.apps = [{ kind: 'Postgres', name: 'shop', ns: 'tenant-vellum-nordline', ready: { type: 'Ready', status: 'True', reason: '', message: '' }, workloadsReady: null, spec: { replicas: 2, resourcesPreset: 't1.medium' }, managers: [], deleting: false } as never];
    c.tenants = [{ name: 'nordline', parentNs: 'tenant-vellum', namespace: 'tenant-vellum-nordline', ready: true, quotas: { cpu }, nsExists: true, nsLabels: {}, quotaObject: null } as never];
    return c;
  };
  it('six CPUs more than agreed do not count, and the hint names the agreed quota', () => {
    expect(g.check(step(loaded('12')))).toBe(false);
    expect(g.why?.(step(loaded('12')))?.ru).toMatch(/квоту 7/);
  });
  it('the agreed seventh CPU counts', () => {
    expect(g.check(step(loaded('7')))).toBe(true);
  });
});
