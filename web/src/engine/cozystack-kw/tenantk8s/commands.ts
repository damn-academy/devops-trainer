import type { TenantRuntime } from './runtime';
import { readLogs } from '../obs/logs';
import { nginxPage } from './ingress';
import type { Obj } from '../client';
import type { KubectlResult } from '../../kube-wasm/loader';
/** logs and exec of tenant-cluster pods read the per-pod buffers of obs/logs (E2), keyed by cluster/namespace. */
export async function tenantKubectl(runtime: TenantRuntime, cluster: string, args: string[], stdin?: string): Promise<KubectlResult> {
  if (!['logs', 'exec'].includes(args[0])) return runtime.kubectl(args, stdin);
  let ns = 'default', container: string | undefined, pod: string | undefined, tail = -1, found = '', selector: string | undefined, maxRequests = 5;
  const dash = args.indexOf('--');
  const before = dash < 0 ? args.length : dash;
  for (let i = 1; i < before; i++) {
    const a = args[i];
    if (a === '-n' || a === '--namespace') ns = args[++i];
    else if (a.startsWith('--namespace=')) ns = a.slice(12);
    else if (a === '-c' || a === '--container') container = args[++i];
    else if (a === '--tail') tail = Number(args[++i]);
    else if (a.startsWith('--tail=')) tail = Number(a.slice(7));
    else if (a === '-l' || a === '--selector') selector = args[++i];
    else if (a.startsWith('--selector=')) selector = a.slice(11);
    else if (/^-l./.test(a)) selector = a.slice(2);
    else if (a === '--max-log-requests') maxRequests = Number(args[++i]);
    else if (a.startsWith('--max-log-requests=')) maxRequests = Number(a.slice(19));
    else if (!a.startsWith('-') && !pod) pod = a.replace(/^pods?\//, '');
  }
  const error = (stderr: string): KubectlResult => ({ code: 1, stdout: '', stderr: `${stderr}\n` });
  const stamp = (r: { at: string; line: string }) => `${args.includes('--timestamps') ? `${r.at} ` : ''}${r.line}\n`;
  if (args[0] === 'logs' && selector !== undefined) {
    // kubectl logs -l: the logs of every pod the selector picks, one after another (k8s.io/kubectl
    // pkg/cmd/logs: --tail defaults to 10 with a selector, -f follows at most --max-log-requests (5)
    // pods, --prefix names each line's pod and container).
    if (pod) return error('error: only one of a pod name or a selector (-l) may be given');
    const list = await runtime.client.getOr(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(selector)}`);
    const pods: Obj[] = (list?.items ?? []).filter((p: Obj) => !p.metadata.deletionTimestamp)
      .sort((a: Obj, b: Obj) => String(a.metadata.name).localeCompare(String(b.metadata.name)));
    if (!pods.length) return { code: 0, stdout: '', stderr: `No resources found in ${ns} namespace.\n` };
    if ((args.includes('-f') || args.includes('--follow')) && pods.length > maxRequests) return error(`error: you are attempting to follow ${pods.length} log streams, but maximum allowed concurrency is ${maxRequests}, use --max-log-requests to increase the limit`);
    const limit = args.some((a) => a === '--tail' || a.startsWith('--tail=')) ? tail : 10;
    let stdout = '';
    for (const p of pods) {
      const cs: Obj[] = args.includes('--all-containers') || args.includes('--all-containers=true') ? p.spec.containers : [container ? p.spec.containers.find((c: Obj) => c.name === container) : p.spec.containers[0]].filter(Boolean);
      for (const c of cs) {
        const all = readLogs(`${cluster}/${ns}`, p.metadata.name, c.name);
        const rows = limit >= 0 ? all.slice(all.length - Math.min(limit, all.length)) : all;
        stdout += rows.map((r) => `${args.includes('--prefix') || args.includes('--prefix=true') ? `[pod/${p.metadata.name}/${c.name}] ` : ''}${stamp(r)}`).join('');
      }
    }
    return { code: 0, stdout, stderr: '' };
  }
  if (!pod) return error('error: expected a pod name');
  // kubectl logs/exec deployment/<name> (or deploy/, rs/, statefulset/): the first pod its selector picks, as kubectl does.
  const owner = /^(deployment|deploy|deployments|replicaset|rs|statefulset|sts|daemonset|ds)(?:\.apps)?\/(.+)$/.exec(pod);
  if (owner) {
    const plural = { deployment: 'deployments', deploy: 'deployments', deployments: 'deployments', replicaset: 'replicasets', rs: 'replicasets', statefulset: 'statefulsets', sts: 'statefulsets', daemonset: 'daemonsets', ds: 'daemonsets' }[owner[1]]!;
    const workload = await runtime.client.getOr(`/apis/apps/v1/namespaces/${ns}/${plural}/${owner[2]}`);
    if (!workload) return error(`Error from server (NotFound): ${plural}.apps "${owner[2]}" not found`);
    const selector = Object.entries(workload.spec?.selector?.matchLabels ?? {}).map(([k, v]) => `${k}=${v}`).join(',');
    const pods = ((await runtime.client.getOr(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(selector)}`))?.items ?? []).filter((p: Obj) => !p.metadata.deletionTimestamp);
    if (!pods.length) return error(`error: timed out waiting for the condition`);
    pod = pods.sort((a: Obj, b: Obj) => String(a.metadata.creationTimestamp).localeCompare(String(b.metadata.creationTimestamp)))[0].metadata.name;
    // kubectl polymorphichelpers: "Found N pods, using pod/<name>" on stderr.
    if (pods.length > 1) found = `Found ${pods.length} pods, using pod/${pod}\n`;
  }
  const object = await runtime.client.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
  if (!object) return error(`Error from server (NotFound): pods "${pod}" not found`);
  const c = container ? object.spec.containers.find((c: Obj) => c.name === container) : object.spec.containers[0];
  if (!c) return error(`error: container ${container} is not valid for pod ${pod}`);
  if (args[0] === 'logs') {
    const all = readLogs(`${cluster}/${ns}`, pod, c.name);
    const rows = tail >= 0 ? all.slice(all.length - Math.min(tail, all.length)) : all;
    return { code: 0, stderr: found, stdout: rows.map((r) => `${args.includes('--timestamps') ? r.at + ' ' : ''}${r.line}\n`).join('') };
  }
  if (dash < 0) return error('error: you must specify at least one command for the container');
  const cmd = args.slice(dash + 1);
  if (cmd[0] === 'echo') return { code: 0, stderr: '', stdout: cmd.slice(1).join(' ') + '\n' };
  if (cmd[0] === 'cat' && cmd[1] === '/usr/share/nginx/html/index.html') {
    let stdout = nginxPage;
    for (const mount of c.volumeMounts ?? []) {
      if (!String(mount.mountPath).startsWith('/usr/share/nginx/html')) continue;
      const v = object.spec.volumes?.find((v: Obj) => v.name === mount.name);
      if (v?.configMap) stdout = (await runtime.client.getOr(`/api/v1/namespaces/${ns}/configmaps/${v.configMap.name}`))?.data?.['index.html'] ?? stdout;
    }
    return { code: 0, stderr: '', stdout };
  }
  return error(`exec: ${cmd[0]} is not implemented by the virtual container`);
}
