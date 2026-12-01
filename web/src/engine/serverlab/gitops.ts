// Argo CD in the kuberoot cluster of a server-lab space, for the lessons
// whose setup says `ext.gitops` (the simulator's controller is
// blocks/k8s-code/gitops.ts). It is Argo CD's own core install (the
// application controller, the repository server and Redis, no web UI),
// pinned to the version whose images kuberoot-host carries
// (tools/server-lab/images/build.sh, ARGOCD_VERSION), installed on the first
// exercise that needs it and kept by later resets. Its repository server
// reaches the space's training forge (https://forge.edu) at the media pod,
// whose CA it trusts; the forge's objects are the learner's commits
// (forge.ts). A real Argo CD looks at a repository every few minutes; here
// it is asked to look again after every push, as a forge's webhook would.

import type { Obj } from '../kube-lite/util';
import type { KubectlResult } from '../kube-lite/real-reset';
import type { Exec } from './forge';

export const ARGOCD_VERSION = 'v3.1.9';
export const ARGOCD_INSTALL = `https://raw.githubusercontent.com/argoproj/argo-cd/${ARGOCD_VERSION}/manifests/core-install.yaml`;
/** Argo CD's objects carry this label, and resets between exercises keep them. */
export const ARGOCD_PART_OF = 'argocd';

type Admin = (line: string, stdin?: string) => Promise<KubectlResult>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ServerGitops {
  constructor(private admin: Admin, private exec: Exec, private adminConfig: string) {}

  /** Argo CD's objects, kept by resets. */
  static kept(o: Obj): boolean {
    return o.metadata?.labels?.['app.kubernetes.io/part-of'] === ARGOCD_PART_OF;
  }

  /** Installs Argo CD once and points it at the space's forge; waits until it runs. */
  async ensure(): Promise<void> {
    const have = await this.admin('-n argocd get statefulset argocd-application-controller -o name');
    const script = `cd / && export KUBECONFIG=${this.adminConfig}
set -e
${have.code ? `kubectl create namespace argocd --dry-run=client -o yaml | kubectl label --local -f - app.kubernetes.io/part-of=argocd -o yaml | kubectl apply -f - >/dev/null
kubectl apply --server-side --force-conflicts -n argocd -f ${ARGOCD_INSTALL} >/dev/null
# The install's own policies are written for a cluster that enforces them the upstream way; the simulator's Argo CD has none.
kubectl -n argocd delete networkpolicy --all >/dev/null
kubectl -n argocd scale deployment argocd-applicationset-controller --replicas=0 >/dev/null` : ':'}
# The forge is the media pod, the node's registry mirror: its address is on the node's kernel command line.
ip=$(kubectl -n kube-system exec ds/lab-netpol -- cat /proc/cmdline | tr ' ' '\\n' | sed -n 's|^kuberoot.registry-mirror=http://\\([0-9.]*\\):.*|\\1|p' | head -1)
[ -n "$ip" ] || { echo "the space's forge has no address on the node" >&2; exit 1; }
kubectl -n argocd create configmap argocd-tls-certs-cm --from-file=forge.edu=/etc/dt/space-ca.crt --dry-run=client -o yaml | kubectl label --local -f - app.kubernetes.io/part-of=argocd app.kubernetes.io/name=argocd-tls-certs-cm -o yaml | kubectl apply -f - >/dev/null
# Argo CD's API server makes its signing key too; the controller wants one to look up the in-cluster destination.
kubectl -n argocd get secret argocd-secret -o jsonpath='{.data.server\\.secretkey}' | grep -q . ||
  kubectl -n argocd patch secret argocd-secret --type merge -p "{\\"stringData\\":{\\"server.secretkey\\":\\"$(head -c 32 /dev/urandom | base64)\\"}}" >/dev/null
# The project every Application of the lessons names: Argo CD's API server makes it, and the core install has none.
kubectl apply -f - >/dev/null <<'YAML'
apiVersion: argoproj.io/v1alpha1
kind: AppProject
metadata: {name: default, namespace: argocd, labels: {app.kubernetes.io/part-of: argocd}}
spec:
  sourceRepos: ['*']
  destinations: [{namespace: '*', server: '*'}]
  clusterResourceWhitelist: [{group: '*', kind: '*'}]
YAML
kubectl -n argocd patch configmap argocd-cm --type merge -p '{"data":{"timeout.reconciliation":"15s"}}' >/dev/null
kubectl -n argocd patch deployment argocd-repo-server --type merge -p "{\\"spec\\":{\\"template\\":{\\"spec\\":{\\"hostAliases\\":[{\\"ip\\":\\"$ip\\",\\"hostnames\\":[\\"forge.edu\\"]}]}}}}" >/dev/null
${have.code ? 'kubectl -n argocd rollout restart statefulset argocd-application-controller >/dev/null' : ':'}
# Started again after a reset stopped it (clear()); the ApplicationSet controller is not used.
kubectl -n argocd scale deployment argocd-redis argocd-repo-server --replicas=1 >/dev/null
kubectl -n argocd scale statefulset argocd-application-controller --replicas=1 >/dev/null
kubectl -n argocd rollout status deployment argocd-redis --timeout=5m >/dev/null
kubectl -n argocd rollout status deployment argocd-repo-server --timeout=5m >/dev/null
kubectl -n argocd rollout status statefulset argocd-application-controller --timeout=5m >/dev/null`;
    const r = await this.exec(script, '', 300);
    if (r.exit) throw new Error(`Argo CD: ${r.err || r.out}`);
  }

  /**
   * Removes the Applications of the earlier exercise (before the reset
   * removes what they deployed) and stops Argo CD until an exercise asks for
   * it again (ensure()): a one-node cluster has little memory to spare.
   */
  async clear(): Promise<void> {
    await this.admin('delete applications.argoproj.io -A --all --wait=false --ignore-not-found');
    // An Application with Argo CD's finalizer would wait for its resources: the reset removes them anyway.
    const left = await this.admin('get applications.argoproj.io -A -o name');
    for (const name of left.stdout.split('\n').filter(Boolean)) await this.admin(`-n argocd patch ${name} --type merge -p {"metadata":{"finalizers":null}}`);
    await this.admin('-n argocd scale deployment,statefulset --all --replicas=0');
  }

  /** Asks Argo CD to look at the repositories now, as a forge's webhook does, and waits until it has. */
  async refresh(seconds = 90): Promise<void> {
    const apps = await this.admin('-n argocd get applications.argoproj.io -o name');
    if (apps.code || !apps.stdout.trim()) return;
    const t0 = new Date(Date.now() - 1000).toISOString();
    await this.admin('-n argocd annotate applications.argoproj.io --all argocd.argoproj.io/refresh=normal --overwrite');
    await this.settle(seconds, t0);
  }

  /**
   * Waits until every Application was compared after `since` and none is
   * syncing: Argo CD removes the refresh annotation once it compared, and an
   * automated sync it starts then runs to its end.
   */
  async settle(seconds = 90, since = ''): Promise<void> {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const r = await this.admin('-n argocd get applications.argoproj.io -o json');
      const items = (JSON.parse(r.stdout || '{"items":[]}').items ?? []) as Obj[];
      const busy = items.filter((a) => {
        const st = a.status ?? {};
        if (a.metadata?.annotations?.['argocd.argoproj.io/refresh']) return true;
        if (!st.sync?.status || !st.reconciledAt || (since && st.reconciledAt < since)) return true;
        if (a.operation || st.operationState?.phase === 'Running') return true;
        // An automated policy syncs what is out of sync; a failed or erroring source does not.
        const auto = a.spec?.syncPolicy?.automated;
        return !!auto && st.sync.status === 'OutOfSync' && st.operationState?.syncResult?.revision !== st.sync.revision && !(st.conditions ?? []).length;
      });
      if (!busy.length) return;
      await sleep(2000);
    }
  }
}
