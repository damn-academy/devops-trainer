// @vitest-environment jsdom
// Living models of module 7, part A: the passport desk (authentication) and
// the can-i grid (RBAC). Model rules first, then the checks every deep
// explainer passes.
import { describe, expect, it } from 'vitest';
import { FORBIDDEN_ALICE, FORBIDDEN_CI, UNAUTHORIZED } from './msg';
import { oidcGroups, passportScene, valid } from './passport';
import { canI, grid, gridScene, ROWS, type GrantId } from './grid';
import { commonChecks, defaults } from './common.test-util';

const pp = (p: Record<string, unknown>, b: string[] = []) => passportScene.run({ ...defaults(passportScene), ...p } as never, new Set(b));

describe('deep.passport-control model', () => {
  it('a client certificate gives alice in devs, then 403 at the rights window with the recorded text', () => {
    const f = pp({});
    const card = f.find((x) => x.state.card)!.state.card!;
    expect(card).toEqual({ user: 'alice', groups: ['devs', 'system:authenticated'] });
    const stop = f.at(-1)!;
    expect(stop.state.verdict).toBe('403');
    expect(stop.stop!.tool).toContain(FORBIDDEN_ALICE);
  });
  it('a ServiceAccount token carries the uid; a re-created account with the same name gets 401', () => {
    const ok = pp({ doc: 'sa' });
    expect(ok.find((x) => x.state.card)!.state.card!.uid).toMatch(/^4a5906c8/);
    expect(ok.at(-1)!.stop!.tool).toContain(FORBIDDEN_CI);
    const again = pp({ doc: 'sa', recreated: true });
    expect(again.at(-1)!.state.verdict).toBe('401');
    expect(again.at(-1)!.stop!.tool).toContain(UNAUTHORIZED);
    expect(again.some((x) => x.state.card)).toBe(false);
  });
  it('the expiry is checked on every request by the server clock', () => {
    expect(valid('sa', 'now')).toBe(true);
    expect(valid('sa', 'min20')).toBe(false);
    expect(valid('cert', 'min20')).toBe(true);
    expect(valid('cert', 'days2')).toBe(false);
    expect(pp({ doc: 'sa', clock: 'min20' }).at(-1)!.stop!.tool).toContain(UNAUTHORIZED);
  });
  it('OIDC: a wrong audience is 401, the prefix renames the group so a binding for devs no longer matches', () => {
    expect(pp({ doc: 'oidc', aud: 'grafana' }).at(-1)!.state.verdict).toBe('401');
    expect(oidcGroups('oidc')).toContain('oidc:devs');
    const f = pp({ doc: 'oidc', prefix: 'oidc' });
    expect(f.at(-1)!.state.card!.groups).toEqual(['oidc:devs', 'system:authenticated']);
    expect(f.at(-1)!.stop).toBeUndefined();
  });
  it('no document: the server writes an anonymous card, and the authorization desk answers 403', () => {
    const f = pp({ doc: 'none' });
    expect(f.at(-1)!.state.card).toEqual({ user: 'system:anonymous', groups: ['system:unauthenticated'] });
    expect(f.at(-1)!.state.verdict).toBe('403');
    expect(f.at(-1)!.stop!.tool).toContain('User \\"system:anonymous\\" cannot list resource \\"pods\\"');
    expect(pp({ doc: 'oidc', prefix: 'none' }).at(-1)!.state.verdict).toBe('403');
  });
  it('a made-up token and a forged signature stop at the passport desk with 401, before any identity card', () => {
    for (const f of [pp({ doc: 'fake' }), pp({}, ['forged']), pp({ doc: 'sa' }, ['forged'])]) {
      expect(f.at(-1)!.stop!.tool).toContain(UNAUTHORIZED);
      expect(f.some((x) => x.state.card)).toBe(false);
    }
  });
});

describe('deep.can-i-grid model', () => {
  it('without grants every cell is red: RBAC allows only what a binding grants', () => {
    for (const ns of ['shop', 'blog']) for (const r of ROWS) expect(grid([], ns).get(r.id)!.every((c) => !c.yes)).toBe(true);
  });
  it('a Role and RoleBinding in shop colour only shop, with the recorded reason', () => {
    expect(canI(['g1'], 'shop', 'alice', 'list-pods')?.reason).toBe('RBAC: allowed by RoleBinding "alice-reads/shop" of Role "pod-reader" to User "alice"');
    expect(canI(['g1'], 'shop', 'alice', 'delete-pods')).toBeNull();
    expect(canI(['g1'], 'blog', 'alice', 'list-pods')).toBeNull();
  });
  it('ClusterRole view via a RoleBinding works in blog only, via a ClusterRoleBinding everywhere, and never gives secrets', () => {
    expect(canI(['g2'], 'blog', 'devs', 'list-configmaps')).not.toBeNull();
    expect(canI(['g2'], 'shop', 'devs', 'list-configmaps')).toBeNull();
    expect(canI(['g3'], 'shop', 'devs', 'list-configmaps')).not.toBeNull();
    for (const g of [['g2'], ['g3'], ['g2', 'g3']] as GrantId[][]) for (const ns of ['shop', 'blog']) expect(canI(g, ns, 'devs', 'get-secrets')).toBeNull();
  });
  it('the deployer Role lets shop:ci create deployments in shop and nothing else', () => {
    expect(canI(['g4'], 'shop', 'ci', 'create-deployments')?.reason).toContain('ServiceAccount "ci/shop"');
    expect(canI(['g4'], 'shop', 'ci', 'delete-pods')).toBeNull();
  });
  it('escalation bounces with the recorded message', () => {
    const f = gridScene.run({ ...defaults(gridScene), events: 'escalate' }, new Set());
    expect(f.at(-1)!.stop!.tool).toContain('is attempting to grant RBAC permissions not currently held:\n{APIGroups:[""], Resources:["pods"], Verbs:["delete"]}');
  });
});

describe('module 7 explainers, part A', () => {
  commonChecks(passportScene, {}, [
    { p: { ...defaults(passportScene), doc: 'oidc', prefix: 'oidc', aud: 'grafana' }, b: new Set() },
    { p: { ...defaults(passportScene), doc: 'oidc', clock: 'days2' }, b: new Set(['forged']) },
    { p: { ...defaults(passportScene), doc: 'sa', recreated: true, clock: 'min20' }, b: new Set() },
  ]);
  commonChecks(gridScene, {}, [
    { p: { ...defaults(gridScene), grants: 'g1,g2,g3,g4', ns: 'blog', events: 'escalate' }, b: new Set() },
  ]);
});
