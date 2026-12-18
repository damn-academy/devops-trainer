// `flux install` without a tenant cluster's kubeconfig goes to the platform's
// API server, where a tenant administrator's roles do not reach the cluster
// scope: flux fails on its first CRD as fluxcd/pkg/ssa words a dry-run
// refusal (final pass, 18.12.2026). The refusal comes from the platform's RBAC.
import { describe, expect, it } from 'vitest';
import { extensionCommand, type CommandCtx } from '../src/engine/cozystack-kw/ext';
import '../src/engine/cozystack-kw/gitops/flux';

describe('flux on the platform', () => {
  it('fails flux install with the API server refusal when the tenant role cannot patch CRDs', async () => {
    const asked: unknown[] = [];
    const ctx = { identity: () => ({ id: 'academy-admin', user: 'erin@example.org' }), files: () => ({}), allowed: async (a: unknown) => { asked.push(a); return false; } } as unknown as CommandCtx;
    let out = '', err = '';
    const code = await extensionCommand('flux')!.run(ctx, ['install', '--components=source-controller,kustomize-controller'], { out: (s: string) => { out += s; }, err: (s: string) => { err += s; } } as never, {});
    expect(code).toBe(1);
    expect(asked).toEqual([expect.objectContaining({ verb: 'patch', resource: 'customresourcedefinitions', group: 'apiextensions.k8s.io' })]);
    expect(out).toContain('► installing components in flux-system namespace');
    expect(err).toBe('✗ install failed: CustomResourceDefinition/gitrepositories.source.toolkit.fluxcd.io dry-run failed (Forbidden): customresourcedefinitions.apiextensions.k8s.io "gitrepositories.source.toolkit.fluxcd.io" is forbidden: User "erin@example.org" cannot patch resource "customresourcedefinitions" in API group "apiextensions.k8s.io" at the cluster scope\n');
  });
});
