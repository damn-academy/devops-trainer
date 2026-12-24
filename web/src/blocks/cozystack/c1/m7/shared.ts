// Helpers of modules 7, 8 and 9 of the course «Cozystack для команд
// приложений»: the section builders and quiz helpers of C0 (they carry no
// block id), the block id of C1 and the sources these modules cite.

import type { SourceLink } from '../../../../core/types';
import { S as S_C0 } from '../../c0/m3/shared';

export { after, callout, figure, finalTitle, howto, lab, look, mcq, more, moduleQuiz, options, quiz, src, summary, text } from '../../c0/m3/shared';

export const BLOCK = 'cozystack-app-teams';
export const VERIFIED = 'Cozystack 1.8.0';

const DOCS = 'https://cozystack.io/docs/v1.8';
const GH = 'https://github.com/cozystack/cozystack/tree/v1.8.0';
const docs = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack documentation v1.8`, url: `${DOCS}/${path}` });
const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `${GH}/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  ...S_C0,
  // backups
  postgresBackups: gh('Postgres chart: backups and bootstrap (README)', 'packages/apps/postgres/README.md'),
  backupExamples: gh('Backup and restore examples for Postgres', 'examples/backups/postgres'),
  backupVmExamples: gh('Backup and restore examples for VMInstance', 'examples/backups/vmi'),
  backupApi: gh('The backups.cozystack.io API (BackupJob, Plan, RestoreJob, Backup)', 'api/backups/v1alpha1'),
  srcVeleroRestore: gh('The Velero backup strategy: VM restore in place and into another namespace', 'internal/backupcontroller/velerostrategy_controller.go'),
  kubevirtVelero: ext('KubeVirt: virt-freezer, the freeze hook Velero runs before a VM backup (v1.9.0)', 'https://github.com/kubevirt/kubevirt/blob/v1.9.0/cmd/virt-freezer/virt-freezer.go'),
  backupStrategies: gh('The platform backup strategies and the BackupClass cozy-default', 'packages/system/backupstrategy-controller/templates'),
  cnpgBackup: ext('CloudNativePG 1.30 (shipped with Cozystack 1.8.0, barman-cloud plugin 0.13): Backup', 'https://cloudnative-pg.io/docs/1.30/backup/'),
  cnpgRecovery: ext('CloudNativePG 1.30 (shipped with Cozystack 1.8.0): Recovery', 'https://cloudnative-pg.io/docs/1.30/recovery/'),
  velero: ext('Velero 1.18 documentation (shipped with Cozystack 1.8.0)', 'https://velero.io/docs/v1.18/'),
  bucket: docs('Bucket', 'applications/bucket/'),
  seaweedfs: docs('SeaweedFS', 'operations/services/seaweedfs/'),
  // virtual machines
  vmInstance: docs('Virtual Machine Instance', 'virtualization/vm-instance/'),
  vmDisk: docs('Virtual Machine Disk', 'virtualization/vm-disk/'),
  vmImage: docs('Virtual Machine Images', 'virtualization/vm-image/'),
  vmResources: docs('Instance types and resources', 'virtualization/resources/'),
  srcVmDisk: gh('The vm-disk chart', 'packages/apps/vm-disk'),
  srcVmInstance: gh('The vm-instance chart', 'packages/apps/vm-instance'),
  srcVmImages: gh('The default image collection', 'packages/system/vm-default-images/values.yaml'),
  srcKubevirt: gh('The KubeVirt CR (vmRolloutStrategy: LiveUpdate)', 'packages/system/kubevirt/templates/kubevirt-cr.yaml'),
  kubevirtLiveUpdate: ext('KubeVirt user guide: VM rollout strategies', 'https://kubevirt.io/user-guide/user_workloads/vm_rollout_strategies/'),
  kubevirtMigration: ext('KubeVirt user guide: Live migration', 'https://kubevirt.io/user-guide/compute/live_migration/'),
  cloudInit: ext('cloud-init documentation: cloud config examples', 'https://cloudinit.readthedocs.io/en/latest/reference/examples.html'),
  // tenant Kubernetes
  kubernetes: docs('Managed Kubernetes', 'kubernetes/'),
  srcKubernetes: gh('The kubernetes chart', 'packages/apps/kubernetes'),
  srcKubernetesNodes: gh('The kubernetes-nodes chart', 'packages/apps/kubernetes-nodes'),
  srcTenantRoles: gh('Tenant roles (cozy:tenant:admin)', 'packages/system/cozystack-basics/templates/clusterroles.yaml'),
  kamaji: ext('Kamaji documentation', 'https://kamaji.clastix.io/'),
  clusterApi: ext('The Cluster API Book', 'https://cluster-api.sigs.k8s.io/'),
  mhc: ext('Cluster API: MachineHealthCheck', 'https://cluster-api.sigs.k8s.io/user/guide/lifecycle/healthchecking.html'),
  kubectlContexts: ext('Kubernetes: configure access to multiple clusters', 'https://kubernetes.io/docs/tasks/access-application-cluster/configure-access-multiple-clusters/'),
} satisfies Record<string, SourceLink>;
