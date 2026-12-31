// Kubeconfig selection follows client-go: --kubeconfig, KUBECONFIG, ~/.kube/config.
// Endpoint credentials are capabilities issued by the in-tab cluster registry.
import { parse, stringify } from 'yaml';
import type { KubectlResult } from '../../kube-wasm/loader';
import type { Kube } from '../client';

export interface ClusterEndpoint {
  server: string;
  token: string;
  client: Kube;
  kubectl(args: string[], stdin?: string): Promise<KubectlResult>;
}
export const endpoints = new Map<string, ClusterEndpoint>();
/**
 * The server of a kubeconfig context that means "the platform, as the identity chosen in the stage"
 * (what `kubectl` without a kubeconfig reaches). Lets ~/.kube/config hold the platform and a tenant
 * cluster side by side, so `kubectl --context front` and plain `kubectl` both work.
 */
export const PLATFORM_SERVER = 'https://platform.tab.invalid';
export const homePath = (p: string): string => p.replace(/^~\//, '').replace(/^\/home\/student\//, '').replace(/^\.\//, '');

/** ~/.kube/config with the platform (current) and the contexts of other kubeconfig files. */
export function mergedConfig(others: string[]): string {
  const merged: Record<string, any> = { apiVersion: 'v1', kind: 'Config', clusters: [{ name: 'management', cluster: { server: PLATFORM_SERVER } }], users: [{ name: 'stage-identity', user: {} }], contexts: [{ name: 'management', context: { cluster: 'management', user: 'stage-identity' } }], 'current-context': 'management' };
  for (const text of others) {
    const c = parse(text);
    for (const k of ['clusters', 'users', 'contexts']) for (const item of c?.[k] ?? []) if (!merged[k].some((x: any) => x.name === item.name)) merged[k].push(item);
  }
  return stringify(merged);
}

export function clusterConfig(name: string, server: string, token: string): string {
  return stringify({ apiVersion: 'v1', kind: 'Config', clusters: [{ name, cluster: { server } }], users: [{ name: `${name}-admin`, user: { token } }], contexts: [{ name, context: { cluster: name, user: `${name}-admin` } }], 'current-context': name });
}

export class Contexts {
  current = 'management';
  constructor(private changed: (context: string) => void = () => {}, private resolvePath: (path: string) => string = homePath) {}

  select(args: string[], env: Record<string, string>, files: Record<string, string>): { args: string[]; endpoint?: ClusterEndpoint; namespace?: string; config?: Record<string, any>; path?: string } {
    const rest: string[] = [];
    let file = env.KUBECONFIG;
    let context: string | undefined;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--kubeconfig') { file = args[++i]; if (!file || file.startsWith('-')) throw new Error('error: --kubeconfig requires a file'); }
      else if (args[i].startsWith('--kubeconfig=')) { file = args[i].slice(13); if (!file) throw new Error('error: --kubeconfig requires a file'); }
      else if (args[i] === '--context') { context = args[++i]; if (!context || context.startsWith('-')) throw new Error('error: --context requires a name'); }
      else if (args[i].startsWith('--context=')) { context = args[i].slice(10); if (!context) throw new Error('error: --context requires a name'); }
      else rest.push(args[i]);
    }
    const path = file ? this.resolvePath(file) : '.kube/config';
    const text = files[path];
    if (text === undefined && file) throw new Error(`error: stat ${file}: no such file or directory`);
    if (text === undefined) {
      if (context && context !== 'management') throw new Error(`error: context "${context}" does not exist`);
      this.set('management');
      return { args: rest };
    }
    // kubectl v1.35 on a kubeconfig that is not one (checked on the real binary, reviews/C2/round-2026-12-29/edits-fx-p35.ru.md):
    // YAML it cannot read and an object of another kind fail with «error loading config file», while an empty file
    // or an empty object loads as an empty config, and kubectl then knocks at localhost:8080. That is what an
    // unquoted jsonpath with an escaped dot leaves after `base64 -d` (p35 Рафаэль: the tab said «invalid kubeconfig»).
    let config: Record<string, any> | null | undefined;
    try { config = parse(text); } catch (e) { throw new Error(`error: error loading config file "${file ?? path}": yaml: ${String((e as Error).message).split('\n')[0]}`); }
    if (config && typeof config === 'object' && config.kind !== undefined && config.kind !== 'Config') throw new Error(`error: error loading config file "${file ?? path}": no kind "${config.kind}" is registered for version "${config.apiVersion ?? ''}" in scheme "k8s.io/client-go/tools/clientcmd/api/latest/latest.go:50"`);
    if (!config || typeof config !== 'object' || (!config.clusters && !config.contexts && !config['current-context'])) throw new Error('The connection to the server localhost:8080 was refused - did you specify the right host or port?');
    if (rest[0] === 'config') return { args: rest, config, path };
    const name = context ?? config['current-context'];
    const entry = config.contexts?.find((c: any) => c.name === name)?.context;
    if (!entry) throw new Error(`error: context "${name ?? ''}" does not exist`);
    const cluster = config.clusters?.find((c: any) => c.name === entry.cluster)?.cluster;
    const user = config.users?.find((u: any) => u.name === entry.user)?.user;
    if (cluster?.server === PLATFORM_SERVER) {
      if (rest.some((a) => /^(--as(?:-group|-uid)?|--server|--token)(=|$)/.test(a))) throw new Error('error: credential and server overrides are not supported for an in-tab kubeconfig');
      this.set(name);
      return { args: rest, namespace: entry.namespace };
    }
    const server = endpoints.get(cluster?.server);
    if (!server) throw new Error(`Unable to connect to the server: ${cluster?.server ?? 'no server configured'}`);
    // One server, several credentials: a token of its own endpoint (platform.ts serviceAccountKubeconfig) selects that identity.
    const endpoint = user?.token && user.token !== server.token ? endpoints.get(`${cluster?.server}#${user.token}`) : server;
    if (!endpoint || !user?.token || user.token !== endpoint.token) throw new Error('error: You must be logged in to the server (Unauthorized)');
    if (rest.some((a) => /^(--as(?:-group|-uid)?|--server|--token|--username|--password|--client-certificate|--client-key)(=|$)/.test(a) || a === '-s')) throw new Error('error: credential and server overrides are not supported for an in-tab kubeconfig');
    this.set(name);
    return { args: rest, endpoint, namespace: entry.namespace };
  }

  config(args: string[], config: Record<string, any> | undefined, path: string | undefined, files: Record<string, string>): KubectlResult {
    const ok = (stdout: string): KubectlResult => ({ stdout, stderr: '', code: 0 });
    const c = config ?? { contexts: [{ name: 'management', context: { cluster: 'management', user: 'selected-identity' } }], 'current-context': 'management' };
    if (args[1] === 'current-context') return ok(`${c['current-context']}\n`);
    if (args[1] === 'get-contexts') {
      const rows = c.contexts ?? [];
      if (args.includes('-o') && args.includes('name')) return ok(rows.map((r: any) => `${r.name}\n`).join(''));
      // kubectl config get-contexts printer columns (client-go kubeconfig model).
      return ok('CURRENT   NAME   CLUSTER   AUTHINFO   NAMESPACE\n' + rows.map((r: any) => `${r.name === c['current-context'] ? '*' : ' '}   ${r.name}   ${r.context.cluster}   ${r.context.user ?? ''}   ${r.context.namespace ?? ''}\n`).join(''));
    }
    if (args[1] === 'use-context') {
      if (!(c.contexts ?? []).some((r: any) => r.name === args[2])) throw new Error(`error: no context exists with the name: "${args[2]}"`);
      c['current-context'] = args[2];
      if (path) files[path] = stringify(c);
      this.set(args[2]);
      return ok(`Switched to context "${args[2]}".\n`);
    }
    if (args[1] === 'rename-context') {
      const [from, to] = [args[2], args[3]];
      const entry = (c.contexts ?? []).find((r: any) => r.name === from);
      if (!entry || !to) throw new Error(`error: cannot rename the context "${from ?? ''}", it's not in ${path ?? 'the kubeconfig'}`);
      if ((c.contexts ?? []).some((r: any) => r.name === to)) throw new Error(`error: cannot rename the context "${from}", the context "${to}" already exists in ${path ?? 'the kubeconfig'}`);
      entry.name = to;
      if (c['current-context'] === from) c['current-context'] = to;
      if (path) files[path] = stringify(c);
      // client-go kubectl config rename-context output.
      return ok(`Context "${from}" renamed to "${to}".\n`);
    }
    if (args[1] === 'view') return ok(stringify(c));
    throw new Error(`error: unsupported config command "${args[1] ?? ''}"`);
  }
  private set(name: string): void { this.current = name; this.changed(name); }
}
