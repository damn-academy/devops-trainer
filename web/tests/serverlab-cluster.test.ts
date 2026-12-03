// The cluster on the company's server (engine/serverlab/cluster.ts): how
// kubectl's own requests become authorization decisions, the learner's
// kubeconfig, and which tasks run on the server.

import { describe, expect, it } from 'vitest';
import { learnerKubeconfig, RELAXED_PSA, requestAttributes, splitVerbose, withoutRelaxed } from '../src/engine/serverlab/cluster';
import { offersReal, taskOnReal } from '../src/app/real-engine';
import { bi } from '../src/core/i18n';
import type { Task } from '../src/core/types';

const VERBOSE = `I1130 15:22:35.069054    2367 loader.go:408] Config loaded from file:  /root/.kube/config
I1130 15:22:35.078560    2367 round_trippers.go:632] "Response" verb="GET" url="https://kr-1:6443/api/v1/namespaces/kube-system/pods?limit=500" status="403 Forbidden" milliseconds=4
I1130 15:22:35.078756    2367 helpers.go:247] server response object: {
  "kind": "Status",
  "code": 403
}
Error from server (Forbidden): pods is forbidden: User "developer" cannot list resource "pods" in API group "" in the namespace "kube-system"
W1130 15:22:35.080000    2367 warnings.go:70] a warning the learner sees`;

describe('the cluster on the company’s server', () => {
  it('keeps what kubectl prints for the learner and reads the requests it made', () => {
    const v = splitVerbose(VERBOSE);
    expect(v.stderr).toBe('Error from server (Forbidden): pods is forbidden: User "developer" cannot list resource "pods" in API group "" in the namespace "kube-system"\nW1130 15:22:35.080000    2367 warnings.go:70] a warning the learner sees');
    expect(v.requests).toEqual([{ method: 'GET', url: 'https://kr-1:6443/api/v1/namespaces/kube-system/pods?limit=500', status: 403 }]);
  });

  it('derives the verb, resource and namespace of a request as the API server does', () => {
    expect(requestAttributes('GET', 'https://kr-1:6443/api/v1/namespaces/prod/pods?limit=500')).toEqual({ verb: 'list', resource: 'pods', group: '', namespace: 'prod', name: undefined });
    expect(requestAttributes('GET', 'https://kr-1:6443/api/v1/namespaces/prod/pods/web-1/log')).toMatchObject({ verb: 'get', resource: 'pods/log', name: 'web-1' });
    expect(requestAttributes('PATCH', 'https://kr-1:6443/apis/apps/v1/namespaces/prod/deployments/web')).toMatchObject({ verb: 'patch', resource: 'deployments', group: 'apps', namespace: 'prod' });
    expect(requestAttributes('DELETE', 'https://kr-1:6443/api/v1/namespaces/prod/pods')).toMatchObject({ verb: 'deletecollection' });
    expect(requestAttributes('GET', 'https://kr-1:6443/api/v1/pods?watch=true')).toMatchObject({ verb: 'watch', namespace: undefined });
    expect(requestAttributes('GET', 'https://kr-1:6443/api/v1/namespaces/prod')).toMatchObject({ verb: 'get', resource: 'namespaces', name: 'prod', namespace: undefined });
    expect(requestAttributes('GET', 'https://kr-1:6443/api/v1')).toBeUndefined();
  });

  it('gives the learner the tab’s contexts and impersonated users over the admin’s credentials', () => {
    const admin = { clusters: [{ name: 'kuberoot', cluster: { server: 'https://kr-1:6443' } }], users: [{ name: 'kuberoot-admin', user: { 'client-certificate-data': 'C' } }] };
    const k = learnerKubeconfig(admin, 'staging', { prod: 'prod' });
    expect(k['current-context']).toBe('default');
    expect(k.users.find((u: { name: string }) => u.name === 'developer').user).toEqual({ 'client-certificate-data': 'C', as: 'developer' });
    expect(k.contexts.map((c: { name: string; context: { namespace: string } }) => `${c.name}:${c.context.namespace}`)).toEqual(['default:staging', 'prod:prod', 'developer:staging', 'deployer:staging']);
  });

  it('runs on the server the tasks marked onServer, and keeps the others in the simulator with their reason', () => {
    const why = bi('Причина, по которой задание остаётся в симуляторе.', 'The reason why the task stays in the simulator.');
    const serverWhy = bi('Своя причина для сервера компании, по которой задание остаётся в симуляторе.', 'A reason of its own for the company’s server.');
    const task = (real: Task['real']) => ({ id: 't', prompt: bi('', ''), check: {}, real }) as Task;
    expect(taskOnReal(task({ simOnly: why, onServer: true }), 'server')).toEqual({ runs: true });
    expect(taskOnReal(task({ simOnly: why, onServer: true }), 'real')).toEqual({ runs: false, why });
    expect(taskOnReal(task({ simOnly: why }), 'server')).toEqual({ runs: false, why });
    expect(taskOnReal(task({ simOnly: why, onServer: { simOnly: serverWhy } }), 'server')).toEqual({ runs: false, why: serverWhy });
    expect(taskOnReal(task({ images: ['postgres:17'] }), 'server')).toEqual({ runs: true });
    expect(taskOnReal(task({ onServer: { simOnly: serverWhy } }), 'server')).toEqual({ runs: false, why: serverWhy });
    expect(taskOnReal(task({ onServer: { simOnly: serverWhy } }), 'real')).toEqual({ runs: true });
    expect(offersReal([task({ simOnly: why, onServer: true })], {}, 'server')).toBe(true);
    expect(offersReal([task({ simOnly: why, onServer: true })], {})).toBe(false);
  });

  it('shows the checks only the Pod Security labels the learner or the setup set, not the ones the trainer relaxed', () => {
    const ns = { metadata: { name: 'shop', annotations: { [RELAXED_PSA]: 'warn,audit' }, labels: {
      'kubernetes.io/metadata.name': 'shop',
      'pod-security.kubernetes.io/enforce': 'restricted',
      'pod-security.kubernetes.io/warn': 'privileged',
      'pod-security.kubernetes.io/audit': 'privileged' } } };
    expect(withoutRelaxed(ns)).toEqual({ 'kubernetes.io/metadata.name': 'shop', 'pod-security.kubernetes.io/enforce': 'restricted' });
    expect(withoutRelaxed({ metadata: { name: 'x', labels: { 'pod-security.kubernetes.io/enforce': 'privileged' } } })).toEqual({ 'pod-security.kubernetes.io/enforce': 'privileged' });
  });
});
