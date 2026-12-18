import { parseAllDocuments } from 'yaml';
import { FluxControllers } from '../../cloudlab/gitops/controllers';
import { FluxCli } from '../../cloudlab/gitops/flux-cli';
import { FLUX_NS } from '../../cloudlab/gitops/crds';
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
    // Without a tenant cluster's kubeconfig `flux install` goes to the platform's API server.
    // flux2 v2.8.0 (the CLI of the controllers Cozystack 1.8.0 ships: kustomize-controller v1.8.0,
    // packages/core/flux-aio/manifests/fluxcd.yaml):
    //   cmd/flux/install.go:154 logger.Generatef("generating manifests")
    //   cmd/flux/install.go:212-213 logger.Successf("manifests build completed"),
    //     logger.Actionf("installing components in %s namespace", …)
    //   cmd/flux/install.go:221-225 getFluxClusterInfo; an error other than NotFound returns
    //     fmt.Errorf("cluster info unavailable: %w", err) before anything is applied
    //   cmd/flux/cluster_info.go:60-73 the first request: GET of the CRD gitrepositories.source.toolkit.fluxcd.io
    //   cmd/flux/main.go:201 logger.Failuref("%v", err); cmd/flux/log.go: the marks ✚ ✔ ► ✗
    // The refusal text is the platform kube-apiserver's own answer to that GET as the learner
    // (kubectl prints it after "Error from server (Forbidden): ").
    if (!endpoint && selected.args[0] === 'install') {
      const crd = 'gitrepositories.source.toolkit.fluxcd.io';
      let said = '';
      const capture = { out: (s: string) => { said += s; }, err: (s: string) => { said += s; }, clear: () => {}, signal: io.signal, cols: io.cols, rows: io.rows } as typeof io;
      const code = await ctx.kubectl(['get', 'customresourcedefinitions.apiextensions.k8s.io', crd], capture);
      const forbidden = /^Error from server \(Forbidden\): (.*)$/m.exec(said);
      if (code !== 0 && forbidden) {
        io.out(`✚ generating manifests\n✔ manifests build completed\n► installing components in ${FLUX_NS} namespace\n`);
        io.err(`✗ cluster info unavailable: ${forbidden[1]}\n`);
        return 1;
      }
    }
    if (!endpoint || !endpoints.has(endpoint.server)) throw new Error('select a tenant cluster kubeconfig before running flux');
    return await fluxOn(ctx.tab.bundle.crds, endpoint, selected.args, io);
  } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
} });
