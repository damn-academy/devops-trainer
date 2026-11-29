// A real-machine exam (`Exam.real`) as a backend-neutral lab spec
// (design/13-lab-contract.md). The exam names machines by role and a
// collector; what runs them — the learner's cloud, dtlab, a company's
// Kubernetes or its own servers — is the provider's business. An exam
// whose collector is the Kubernetes one (trainer-check.sh) needs a cluster
// the learner builds with kubeadm: three Ubuntu nodes, the first of which
// is the control plane the check runs on.

import type { LabSpec } from '../../core/lab-spec';
import type { RealLab } from '../../core/types';

const KUBEADM_NODES = 3;

export function labSpecOfExam(lab: RealLab, id: string): LabSpec {
  const kubernetes = lab.collector?.name === 'trainer-check.sh';
  const machines = lab.machines.map((m) => ({ name: m.id, role: m.role, os: 'ubuntu' as const, needs: { kernel: true } }));
  return {
    id,
    machines,
    ...(kubernetes ? { cluster: { flavour: 'kubeadm' as const, nodes: Math.max(KUBEADM_NODES, machines.length), client: machines[0]?.name } } : {}),
    facts: { collector: lab.collector?.name ?? 'trainer-check-host.sh' },
  };
}
