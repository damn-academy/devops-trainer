import { ApiError, type Cluster } from './cluster';
import { clone, mergePatch, strategicMerge, type Obj } from './util';
import { currentCall, serveCall, type CallTarget, type Session } from './audit';

export interface Identity { user: string; groups: string[] }
// Groups in the order kube-apiserver lists them: the user's own, then system:authenticated.
export const identity = (user = 'default', groups: string[] = []): Identity => ({ user, groups: [...groups, ...(['default', 'admin', 'kubernetes-admin', 'kubernetes-super-admin'].includes(user) ? ['system:masters'] : []), ...(user.startsWith('system:serviceaccount:') ? ['system:serviceaccounts', `system:serviceaccounts:${user.split(':')[2]}`] : []), 'system:authenticated'] });
export function rulesFor(c: Cluster, who: Identity, ns?: string): Obj[] {
  if (who.groups.includes('system:masters')) return [{ apiGroups: ['*'], resources: ['*'], verbs: ['*'] }];
  return [...c.list('ClusterRoleBinding'), ...(ns ? c.list('RoleBinding', ns) : [])].flatMap(b => {
    const matches = (b.subjects ?? []).some((s: Obj) => s.kind === 'User' ? s.name === who.user : s.kind === 'Group' ? who.groups.includes(s.name) : s.kind === 'ServiceAccount' && who.user === `system:serviceaccount:${s.namespace ?? b.metadata.namespace}:${s.name}`);
    return matches ? c.get(b.roleRef.kind, b.roleRef.kind === 'Role' ? b.metadata.namespace : undefined, b.roleRef.name)?.rules ?? [] : [];
  });
}
export function canI(c: Cluster, who: Identity, verb: string, resource: string, group = '', ns?: string, name?: string): boolean {
  const match = (xs: string[] = [], v: string) => xs.includes('*') || xs.includes(v);
  return rulesFor(c, who, ns).some(r => match(r.verbs, verb) && match(r.apiGroups, group) && (match(r.resources, resource) || (resource.includes('/') && (r.resources ?? []).includes(`*/${resource.split('/')[1]}`))) && (!(r.resourceNames?.length) || (!!name && !['create', 'deletecollection'].includes(verb) && r.resourceNames.includes(name))));
}
/**
 * The RBAC authorizer's reason for an allowed request, as the audit
 * annotation authorization.k8s.io/reason carries it (empty for
 * system:masters, which another authorizer allows).
 */
export function allowedBy(c: Cluster, who: Identity, verb: string, resource: string, group = '', ns?: string, name?: string): string {
  if (who.groups.includes('system:masters')) return '';
  const match = (xs: string[] = [], v: string) => xs.includes('*') || xs.includes(v);
  for (const b of [...c.list('ClusterRoleBinding'), ...(ns ? c.list('RoleBinding', ns) : [])]) {
    const subject = (b.subjects ?? []).find((s: Obj) => s.kind === 'User' ? s.name === who.user : s.kind === 'Group' ? who.groups.includes(s.name) : s.kind === 'ServiceAccount' && who.user === `system:serviceaccount:${s.namespace ?? b.metadata.namespace}:${s.name}`);
    if (!subject) continue;
    const rules: Obj[] = c.get(b.roleRef.kind, b.roleRef.kind === 'Role' ? b.metadata.namespace : undefined, b.roleRef.name)?.rules ?? [];
    const ok = rules.some(r => match(r.verbs, verb) && match(r.apiGroups, group) && (match(r.resources, resource) || (resource.includes('/') && (r.resources ?? []).includes(`*/${resource.split('/')[1]}`))) && (!(r.resourceNames?.length) || (!!name && !['create', 'deletecollection'].includes(verb) && r.resourceNames.includes(name))));
    if (!ok) continue;
    const bindingName = b.kind === 'RoleBinding' ? `${b.metadata.name}/${b.metadata.namespace}` : b.metadata.name;
    const to = subject.kind === 'ServiceAccount' ? `${subject.name}/${subject.namespace ?? b.metadata.namespace}` : subject.name;
    return `RBAC: allowed by ${b.kind} "${bindingName}" of ${b.roleRef.kind} "${b.roleRef.name}" to ${subject.kind} "${to}"`;
  }
  return '';
}
export function authorize(c: Cluster, who: Identity, verb: string, kind: string, ns?: string, name?: string, subresource?: string): void {
  const k = c.kinds.byKind(kind)!;
  const resource = k.plural + (subresource ? `/${subresource}` : '');
  const allowed = canI(c, who, verb, resource, k.group, k.namespaced ? ns : undefined, name);
  c.authorizationDecisions.push({ user: who.user, groups: who.groups, verb, resource, group: k.group, namespace: ns, name, allowed });
  if (c.authorizationDecisions.length > 200) c.authorizationDecisions.shift();
  const call = currentCall(c);
  if (allowed && call) call.annotations['authorization.k8s.io/reason'] = allowedBy(c, who, verb, resource, k.group, k.namespaced ? ns : undefined, name);
  if (!allowed) throw new ApiError(403, 'Forbidden', `${k.plural}${k.group ? '.' + k.group : ''}${name ? ` "${name}"` : ''} is forbidden: User "${who.user}" cannot ${verb} resource "${resource}" in API group "${k.group}" ${k.namespaced && ns ? `in the namespace "${ns}"` : 'at the cluster scope'}`);
}
const clients = new WeakMap<Cluster, Cluster>();
export const trustedCluster = (c: Cluster): Cluster => clients.get(c) ?? c;
function preventEscalation(c: Cluster, who: Identity, o: Obj, ns?: string): void {
  if (who.groups.includes('system:masters')) return;
  // The rules the user does not hold, each with only its missing verbs, as kube-apiserver lists them.
  const missing = (rules: Obj[]) => rules.flatMap(r => {
    if (r.nonResourceURLs?.length) return [r];
    const verbs = (r.verbs ?? []).filter((verb: string) => !(r.apiGroups ?? []).every((g: string) => (r.resources ?? []).every((resource: string) => (r.resourceNames?.length ? r.resourceNames : [undefined]).every((name: string | undefined) => canI(c, who, verb, resource, g, ns, name)))));
    return verbs.length ? [{ ...r, verbs }] : [];
  });
  const covers = (rules: Obj[]) => !missing(rules).length;
  const q = (xs: string[] = []) => `[${xs.map(x => JSON.stringify(x)).join(', ')}]`;
  const held = (rules: Obj[]) => `user ${JSON.stringify(who.user)} (groups=[${who.groups.map(g => JSON.stringify(g)).join(' ')}]) is attempting to grant RBAC permissions not currently held:\n${missing(rules).map(r => `{${r.nonResourceURLs?.length ? `NonResourceURLs:${q(r.nonResourceURLs)}` : `APIGroups:${q(r.apiGroups)}, Resources:${q(r.resources)}${r.resourceNames?.length ? `, ResourceNames:${q(r.resourceNames)}` : ''}`}, Verbs:${q(r.verbs)}}`).join('\n')}`;
  if (['Role', 'ClusterRole'].includes(o.kind) && !canI(c, who, 'escalate', c.kinds.byKind(o.kind)!.plural, 'rbac.authorization.k8s.io', ns, o.metadata.name) && !covers(o.rules ?? [])) throw new ApiError(403, 'Forbidden', `${c.pluralOf(o.kind)} "${o.metadata.name}" is forbidden: ${held(o.rules ?? [])}`);
  if (['RoleBinding', 'ClusterRoleBinding'].includes(o.kind) && o.roleRef) {
    const ref = o.roleRef;
    const role = c.get(ref.kind, ref.kind === 'Role' ? ns : undefined, ref.name);
    if (!canI(c, who, 'bind', c.kinds.byKind(ref.kind)?.plural ?? '', 'rbac.authorization.k8s.io', ns, ref.name) && (!role || !covers(role.rules ?? []))) throw new ApiError(403, 'Forbidden', `${c.pluralOf(o.kind)} "${o.metadata.name}" is forbidden: ${held(role?.rules ?? [])}`);
  }
}
/** What an API call of the client touches, for its audit event (null: not a resource request the log knows). */
function callTarget(c: Cluster, prop: string, args: any[]): CallTarget | null {
  const byObj = (o: Obj) => (o?.kind ? c.kinds.byKind(o.kind, o.apiVersion) ?? c.kinds.byKind(o.kind) : undefined);
  const info = ['create', 'replace', 'apply'].includes(prop) ? byObj(args[0]) : c.kinds.byKind(args[0]);
  if (!info) return null;
  const o: Obj | undefined = ['create', 'replace', 'apply'].includes(prop) ? args[0] : undefined;
  const ns = info.namespaced ? (o ? o.metadata?.namespace ?? args[1]?.namespace ?? 'default' : args[1]) : undefined;
  const name = o ? o.metadata?.name : args[2];
  const verb = prop === 'replace' ? 'update' : prop === 'apply' ? (c.get(info.kind, ns, name ?? '') ? 'patch' : 'create') : prop;
  const subresource = prop === 'patch' ? args[4]?.subresource ?? (args[4]?.status ? 'status' : undefined) : undefined;
  return { verb, resource: info.plural, group: info.group, version: info.version, ...(ns ? { namespace: ns } : {}), ...(name ? { name } : {}), ...(subresource ? { subresource } : {}) };
}
const API_CALLS = new Set(['get', 'list', 'create', 'replace', 'apply', 'patch', 'delete']);

/** API client boundary: controller/store calls stay bound to the trusted cluster; with a session, every call is audited. */
export function apiClient(c: Cluster, who: Identity, session?: Session): Cluster {
  c = trustedCluster(c);
  const client = new Proxy(c, { get(target, prop) {
    const value = Reflect.get(target, prop);
    if (typeof value !== 'function') return value;
    return (...args: any[]) => {
      if (!session || !API_CALLS.has(String(prop))) return serve(args, () => {});
      const opts = ['create', 'apply'].includes(String(prop)) ? args[1] : prop === 'replace' ? args[1] : prop === 'patch' ? args[4] : prop === 'delete' ? args[3] : undefined;
      return serveCall(c, session, callTarget(c, String(prop), args), !!opts?.dryRun, (authorized) => serve(args, authorized));
    };
    function serve(args: any[], authorized: () => void) {
      if (['get', 'list', 'patch', 'delete'].includes(String(prop))) authorize(c, who, String(prop), args[0], args[1], args[2]);
      if (['create', 'replace', 'apply'].includes(String(prop))) {
        const o = args[0]; c.resolveManifest(o); const ns = o.metadata?.namespace ?? args[1]?.namespace ?? 'default';
        const verb = prop === 'replace' ? 'update' : prop === 'apply' && c.get(o.kind, ns, o.metadata?.name) ? 'patch' : 'create';
        authorize(c, who, verb, o.kind, ns, verb === 'create' ? undefined : o.metadata?.name);
        authorized();
        preventEscalation(c, who, prop === 'apply' ? mergePatch(c.get(o.kind, ns, o.metadata?.name) ?? {}, o) as Obj : o, c.kinds.byKind(o.kind)?.namespaced ? ns : undefined);
      }
      if (['get', 'list', 'patch', 'delete'].includes(String(prop))) authorized();
      if (prop === 'patch') {
        const live = c.get(args[0], args[1], args[2]);
        if (live) preventEscalation(c, who, (args[4]?.strategic ? strategicMerge : mergePatch)(live, args[3]) as Obj, args[1]);
      }
      const result = value.apply(target, args);
      return ['get', 'list'].includes(String(prop)) && result !== undefined ? clone(result) : result;
    }
  } });
  clients.set(client, c);
  return client;
}
export function bootstrapRbac(c: Cluster): void {
  const apiVersion = 'rbac.authorization.k8s.io/v1';
  c.put({ apiVersion, kind: 'ClusterRole', metadata: { name: 'system:basic-user' }, rules: [
    { apiGroups: ['authorization.k8s.io'], resources: ['selfsubjectaccessreviews', 'selfsubjectrulesreviews'], verbs: ['create'] },
    { apiGroups: ['authentication.k8s.io'], resources: ['selfsubjectreviews'], verbs: ['create'] },
  ] });
  c.put({ apiVersion, kind: 'ClusterRoleBinding', metadata: { name: 'system:basic-user' }, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'ClusterRole', name: 'system:basic-user' }, subjects: [{ kind: 'Group', apiGroup: 'rbac.authorization.k8s.io', name: 'system:authenticated' }] });
  const read = ['get', 'list', 'watch'];
  const resources = ['pods', 'pods/log', 'services', 'endpoints', 'configmaps', 'persistentvolumeclaims', 'serviceaccounts'];
  for (const name of ['cluster-admin', 'admin', 'edit', 'view']) {
    const verbs = name === 'view' ? read : ['*'];
    const rules = name === 'cluster-admin' ? [{ apiGroups: ['*'], resources: ['*'], verbs }] : [{ apiGroups: [''], resources: [...resources, ...(name === 'view' ? [] : ['secrets', 'pods/exec'])], verbs }, { apiGroups: ['apps', 'batch', 'networking.k8s.io', 'autoscaling'], resources: ['*'], verbs }, ...(name === 'admin' ? [{ apiGroups: ['rbac.authorization.k8s.io'], resources: ['roles', 'rolebindings'], verbs }] : [])];
    c.put({ apiVersion, kind: 'ClusterRole', metadata: { name }, rules });
  }
  c.put({ apiVersion, kind: 'ClusterRoleBinding', metadata: { name: 'cluster-admin' }, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'ClusterRole', name: 'cluster-admin' }, subjects: [{ kind: 'Group', apiGroup: 'rbac.authorization.k8s.io', name: 'system:masters' }] });
}
