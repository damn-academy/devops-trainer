import type { TenantRuntime } from './runtime';
import { readLogs } from '../obs/logs';
import { nginxPage } from './ingress';
import type { Obj } from '../client';
import type { KubectlResult } from '../../kube-wasm/loader';
/** logs and exec of tenant-cluster pods read the per-pod buffers of obs/logs (E2), keyed by cluster/namespace. */
export async function tenantKubectl(runtime: TenantRuntime, cluster: string, args: string[], stdin?: string): Promise<KubectlResult> {
  if (!['logs', 'exec'].includes(args[0])) return runtime.kubectl(args, stdin);
  let ns = 'default', container: string | undefined, pod: string | undefined, tail = -1;
  const dash = args.indexOf('--');
  const before = dash < 0 ? args.length : dash;
  for (let i = 1; i < before; i++) {
    const a = args[i];
    if (a === '-n' || a === '--namespace') ns = args[++i];
    else if (a.startsWith('--namespace=')) ns = a.slice(12);
    else if (a === '-c' || a === '--container') container = args[++i];
    else if (a === '--tail') tail = Number(args[++i]);
    else if (a.startsWith('--tail=')) tail = Number(a.slice(7));
    else if (!a.startsWith('-') && !pod) pod = a.replace(/^pods?\//, '');
  }
  const error = (stderr: string): KubectlResult => ({ code: 1, stdout: '', stderr: `${stderr}\n` });
  if (!pod) return error('error: expected a pod name');
  const object = await runtime.client.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
  if (!object) return error(`Error from server (NotFound): pods "${pod}" not found`);
  const c = container ? object.spec.containers.find((c: Obj) => c.name === container) : object.spec.containers[0];
  if (!c) return error(`error: container ${container} is not valid for pod ${pod}`);
  if (args[0] === 'logs') {
    const all = readLogs(`${cluster}/${ns}`, pod, c.name);
    const rows = tail >= 0 ? all.slice(all.length - Math.min(tail, all.length)) : all;
    return { code: 0, stderr: '', stdout: rows.map((r) => `${args.includes('--timestamps') ? r.at + ' ' : ''}${r.line}\n`).join('') };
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
