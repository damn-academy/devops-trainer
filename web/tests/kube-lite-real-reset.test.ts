// The real cluster's reset (real-reset.ts) for module 7: admission objects
// go first, certificate requests and learner-made cluster roles go, Pod
// Security labels come off the namespaces that stay, and `kubectl config`
// lines of a setup edit the learner's kubeconfig.

import { describe, expect, it } from 'vitest';
import { applySetup, clearExercises, clusterBaseline, type AdminKubectl } from '../src/engine/kube-lite/real-reset';
import { REAL_RESOURCES } from '../src/engine/kube-lite/real-facts';
import { Cluster } from '../src/engine/kube-lite/cluster';
import { clusterFacts } from '../src/engine/kube-lite/facts';
import type { Obj } from '../src/engine/kube-lite/util';

const KIND_OF: Record<string, string> = {
  namespaces: 'Namespace',
  'clusterroles.rbac.authorization.k8s.io': 'ClusterRole',
  'clusterrolebindings.rbac.authorization.k8s.io': 'ClusterRoleBinding',
  'certificatesigningrequests.certificates.k8s.io': 'CertificateSigningRequest',
  'validatingadmissionpolicies.admissionregistration.k8s.io': 'ValidatingAdmissionPolicy',
  'validatingadmissionpolicybindings.admissionregistration.k8s.io': 'ValidatingAdmissionPolicyBinding',
  'mutatingadmissionpolicies.admissionregistration.k8s.io': 'MutatingAdmissionPolicy',
  'mutatingadmissionpolicybindings.admissionregistration.k8s.io': 'MutatingAdmissionPolicyBinding',
  'validatingwebhookconfigurations.admissionregistration.k8s.io': 'ValidatingWebhookConfiguration',
  'mutatingwebhookconfigurations.admissionregistration.k8s.io': 'MutatingWebhookConfiguration',
};

/** A fake admin kubectl over a list of cluster-scoped objects; it records every write. */
function fakeCluster(objects: Obj[]) {
  const writes: string[] = [];
  const admin: AdminKubectl = async (line) => {
    const [verb, what] = line.split(' ');
    if (verb === 'get') {
      const kinds = what.split(',').map((r) => KIND_OF[r]).filter(Boolean);
      return { stdout: JSON.stringify({ items: objects.filter((o) => kinds.includes(o.kind)) }), stderr: '', code: 0 };
    }
    writes.push(line);
    if (verb === 'delete') {
      for (const ref of line.split(' ').slice(1).filter((w) => w.includes('/') && !w.startsWith('-'))) {
        const [kind, name] = ref.split('/');
        const i = objects.findIndex((o) => o.kind.toLowerCase() === kind && o.metadata.name === name);
        if (i >= 0) objects.splice(i, 1);
      }
    }
    return { stdout: '', stderr: '', code: 0 };
  };
  return { admin, writes };
}

const o = (kind: string, name: string, extra: Obj = {}): Obj => ({ kind, metadata: { name, ...extra } });

describe('the real cluster reset for module 7', () => {
  it('removes admission objects first, then CSRs and cluster roles, and Pod Security labels of the namespaces that stay', async () => {
    const objects = [
      o('Namespace', 'default', { labels: { 'kubernetes.io/metadata.name': 'default' } }),
      o('Namespace', 'kube-system', { labels: { 'pod-security.kubernetes.io/enforce': 'privileged' } }),
      o('ClusterRole', 'admin'),
      o('CertificateSigningRequest', 'csr-node'),
    ];
    const { admin, writes } = fakeCluster(objects);
    const baseline = await clusterBaseline(admin);
    objects.push(
      o('ValidatingWebhookConfiguration', 'guard'),
      o('ValidatingAdmissionPolicy', 'replicas-limit'),
      o('ValidatingAdmissionPolicyBinding', 'replicas-limit-shop'),
      o('MutatingAdmissionPolicy', 'team-stamp'),
      o('MutatingAdmissionPolicyBinding', 'team-stamp'),
      o('MutatingWebhookConfiguration', 'stamp'),
      o('CertificateSigningRequest', 'alice'),
      o('ClusterRole', 'learner-made'),
      o('ClusterRoleBinding', 'learner-made'),
    );
    objects[0].metadata.labels['pod-security.kubernetes.io/enforce'] = 'restricted';
    objects[0].metadata.labels['pod-security.kubernetes.io/warn'] = 'restricted';
    await clearExercises(admin, baseline);
    const admission = writes.findIndex((w) => w.startsWith('delete validatingwebhookconfiguration/guard'));
    expect(admission).toBe(0);
    expect(writes[0]).toContain('mutatingwebhookconfiguration/stamp');
    expect(writes[0]).toContain('validatingadmissionpolicy/replicas-limit');
    expect(writes[0]).toContain('mutatingadmissionpolicybinding/team-stamp');
    const clusterWide = writes.find((w) => w.includes('certificatesigningrequest/alice'));
    expect(clusterWide).toContain('clusterrole/learner-made');
    expect(clusterWide).toContain('clusterrolebinding/learner-made');
    expect(clusterWide).not.toContain('csr-node');
    expect(clusterWide).not.toContain('clusterrole/admin ');
    expect(writes).toContain('label namespace default pod-security.kubernetes.io/enforce- pod-security.kubernetes.io/warn-');
    // kube-system started with its level: it keeps it.
    expect(writes.some((w) => w.startsWith('label namespace kube-system'))).toBe(false);
  });

  it('sends kubectl config lines of a setup to the learner kubeconfig and the rest to the admin', async () => {
    const admin: string[] = [];
    const learner: string[] = [];
    const ok = { stdout: '', stderr: '', code: 0 };
    await applySetup(async (l) => (admin.push(l), ok), {
      kubectl: [
        'kubectl create namespace shop',
        'kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true',
        'kubectl config set-context ci --cluster=tls --user=ci',
        'kubectl -n shop create serviceaccount ci',
      ],
    }, async (l) => (learner.push(l), ok));
    expect(admin).toEqual(['create namespace shop', '-n shop create serviceaccount ci']);
    expect(learner).toEqual(['config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true', 'config set-context ci --cluster=tls --user=ci']);
  });
});

describe('module 7 kinds in facts.k8s.objects', () => {
  it('reads them on the real cluster', () => {
    for (const r of ['certificatesigningrequests.certificates.k8s.io', 'validatingadmissionpolicies.admissionregistration.k8s.io', 'validatingadmissionpolicybindings.admissionregistration.k8s.io', 'mutatingadmissionpolicies.admissionregistration.k8s.io', 'mutatingadmissionpolicybindings.admissionregistration.k8s.io', 'validatingwebhookconfigurations.admissionregistration.k8s.io', 'mutatingwebhookconfigurations.admissionregistration.k8s.io'])
      expect(REAL_RESOURCES.split(',')).toContain(r);
  });

  it('has them on the simulator', () => {
    const c = new Cluster();
    c.apply({ apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'p' }, spec: { matchConstraints: { resourceRules: [{ apiGroups: ['apps'], apiVersions: ['v1'], operations: ['CREATE'], resources: ['deployments'] }] }, validations: [{ expression: 'true' }] } });
    c.apply({ apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicyBinding', metadata: { name: 'b' }, spec: { policyName: 'p', validationActions: ['Deny'] } });
    c.apply({ apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingWebhookConfiguration', metadata: { name: 'w' }, webhooks: [{ name: 'w.example.com', clientConfig: { service: { name: 's', namespace: 'default' } }, sideEffects: 'None', admissionReviewVersions: ['v1'], rules: [] }] });
    const kinds = clusterFacts(c).objects.map((x) => x.kind);
    expect(kinds).toEqual(expect.arrayContaining(['ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicyBinding', 'ValidatingWebhookConfiguration']));
    const vap = clusterFacts(c).objects.find((x) => x.kind === 'ValidatingAdmissionPolicy')!;
    expect(vap.spec.failurePolicy).toBe('Fail');
    expect(vap.spec.matchConstraints.resourceRules[0].scope).toBe('*');
  });
});
