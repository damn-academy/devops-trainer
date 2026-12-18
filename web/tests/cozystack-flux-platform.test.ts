// `flux install` without a tenant cluster's kubeconfig goes to the platform's
// API server. flux2 v2.8.0 first reads the CRD gitrepositories.source.toolkit.fluxcd.io
// (cmd/flux/cluster_info.go:60-73) and stops with "cluster info unavailable: <error>"
// (cmd/flux/install.go:221-225) when the API server refuses it; the refusal text is the
// platform's own (final pass, 18.12.2026).
import { describe, expect, it } from 'vitest';
import { extensionCommand, type CommandCtx } from '../src/engine/cozystack-kw/ext';
import '../src/engine/cozystack-kw/gitops/flux';

const REFUSAL = 'customresourcedefinitions.apiextensions.k8s.io "gitrepositories.source.toolkit.fluxcd.io" is forbidden: User "erin@example.org" cannot get resource "customresourcedefinitions" in API group "apiextensions.k8s.io" at the cluster scope';

describe('flux on the platform', () => {
  it('stops flux install with the platform API server refusal of the CRD read', async () => {
    const asked: string[][] = [];
    const ctx = {
      identity: () => ({ id: 'academy-admin', user: 'erin@example.org' }), files: () => ({}),
      kubectl: async (args: string[], io: { err(s: string): void }) => { asked.push(args); io.err(`Error from server (Forbidden): ${REFUSAL}\n`); return 1; },
    } as unknown as CommandCtx;
    let out = '', err = '';
    const code = await extensionCommand('flux')!.run(ctx, ['install', '--components=source-controller,kustomize-controller'], { out: (s: string) => { out += s; }, err: (s: string) => { err += s; } } as never, {});
    expect(code).toBe(1);
    expect(asked).toEqual([['get', 'customresourcedefinitions.apiextensions.k8s.io', 'gitrepositories.source.toolkit.fluxcd.io']]);
    expect(out).toBe('✚ generating manifests\n✔ manifests build completed\n► installing components in flux-system namespace\n');
    expect(err).toBe(`✗ cluster info unavailable: ${REFUSAL}\n`);
  });
});
