import { parseAllDocuments } from 'yaml';
import { FluxControllers } from '../../cloudlab/gitops/controllers';
import { FluxCli } from '../../cloudlab/gitops/flux-cli';
import { CRDS, FLUX_NS } from '../../cloudlab/gitops/crds';
import { Contexts, endpoints, type ClusterEndpoint } from '../tenantk8s/contexts';
import { registerCommand } from '../ext';
import { workspace } from './repository';
import type { Obj } from '../client';

const controllers = new Map<ClusterEndpoint, FluxControllers>();
export function startFlux(endpoint: ClusterEndpoint, log: (s: string) => void): FluxControllers {
  const ctl = new FluxControllers(endpoint.client, workspace.server, Date.now, log, async (k: Obj) => {
    const ref = k.spec?.kubeConfig?.secretRef;
    if (!ref) return endpoint.client;
    const secret = await endpoint.client.get(`/api/v1/namespaces/${k.metadata.namespace}/secrets/${ref.name}`);
    // kustomize-controller reads `value`, then `value.yaml`, unless secretRef.key names another key.
    const encoded = ref.key ? secret.data?.[ref.key] : secret.data?.value ?? secret.data?.['value.yaml'];
    if (!encoded) throw new Error(`kubeconfig Secret ${ref.name} has no key ${ref.key ?? 'value'}`);
    const selected = new Contexts().select(['--kubeconfig', 'remote'], {}, { remote: atob(encoded) });
    if (!selected.endpoint) throw new Error('remote kubeconfig has no endpoint');
    return selected.endpoint.client;
  });
  controllers.set(endpoint, ctl); ctl.start(); return ctl;
}
export function stopFlux(endpoint: ClusterEndpoint): void { controllers.get(endpoint)?.stop(); controllers.delete(endpoint); }
/** The flux CLI against a tenant cluster's endpoint (the terminal command and lab setups). */
export async function fluxOn(bundleCrds: string, endpoint: ClusterEndpoint, args: string[], io: { out(s: string): void; err(s: string): void }): Promise<number> {
  const ctl = controllers.get(endpoint);
  if (!ctl) throw new Error('Flux reconciler is not running for this cluster');
  if (args[0] === 'install') {
    // Real CRDs shipped by Cozystack 1.8 packages/core/flux-aio/manifests/fluxcd.yaml.
    const crds = parseAllDocuments(bundleCrds).map((d) => d.toJS()).filter((o) => ['gitrepositories.source.toolkit.fluxcd.io', 'kustomizations.kustomize.toolkit.fluxcd.io'].includes(o?.metadata?.name));
    if (crds.length !== 2) throw new Error('published platform lacks Flux CRDs; rebuild its bundle');
    for (const crd of crds) await endpoint.client.ensure('/apis/apiextensions.k8s.io/v1/customresourcedefinitions', crd);
  }
  return new FluxCli(endpoint.client, ctl).run(args, io as never);
}
registerCommand({ names: ['flux'], run: async (ctx, args, io, env) => {
  try {
    await workspace.ready();
    const selected = new Contexts(undefined, (path) => workspace.path(path)).select(args, env, ctx.files());
    const endpoint = selected.endpoint;
    // Without a tenant cluster's kubeconfig `flux install` goes to the platform's API server, where
    // the tenant's roles do not reach the cluster scope. flux applies the CRDs first with server-side
    // apply (a PATCH), dry-run before the change, and fails on the first one as fluxcd/pkg/ssa
    // validationError words it ("<Kind>/<name> dry-run failed (<Reason>): <API error>"); install.go
    // wraps it in "install failed". The refusal itself is the platform's RBAC (a SubjectAccessReview).
    if (!endpoint && selected.args[0] === 'install') {
      const crd = CRDS[0].metadata.name as string;
      if (!(await ctx.allowed({ verb: 'patch', group: 'apiextensions.k8s.io', resource: 'customresourcedefinitions', namespace: '', name: crd }))) {
        io.out(`✚ generating manifests\n✔ manifests build completed\n► installing components in ${FLUX_NS} namespace\n`);
        io.err(`✗ install failed: CustomResourceDefinition/${crd} dry-run failed (Forbidden): customresourcedefinitions.apiextensions.k8s.io "${crd}" is forbidden: User "${ctx.identity().user}" cannot patch resource "customresourcedefinitions" in API group "apiextensions.k8s.io" at the cluster scope\n`);
        return 1;
      }
    }
    if (!endpoint || !endpoints.has(endpoint.server)) throw new Error('select a tenant cluster kubeconfig before running flux');
    return await fluxOn(ctx.tab.bundle.crds, endpoint, selected.args, io);
  } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
} });
