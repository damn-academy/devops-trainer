// Helpers of the lessons of course C2 «Оператор платформы Cozystack»: the
// section builders and single-answer items of course C0 (c0/m3/shared.ts)
// with this course's block id, and the sources the lessons cite. Every
// statement about the platform in this course is checked on Cozystack 1.8.0:
// the goldens in ~/projects/damn-academy/cozystack/goldens/1.8.0 (the C2 runs
// in stand-c2-2026-12-24/, cited as «эталон NN» in the code comments) and the
// v1.8.0 source, cited by path and line next to the text that rests on it.

import { bi } from '../../../core/i18n';
import type { Concept, SourceLink } from '../../../core/types';
import { S as C1_SOURCES } from '../c1/m1/shared';

export { after, callout, figure, finalTitle, howto, lab, look, mcq, moduleQuiz, more, options, quiz, src, summary, text } from '../c0/m3/shared';

export const BLOCK = 'cozystack-platform-operator';
export const VERIFIED = 'Cozystack 1.8.0';

/** A lesson of this course by its slug. */
export const lessonId = (slug: string) => `${BLOCK}.${slug}`;
/** A link to a lesson of this course by its slug. */
export const c2Link = (slug: string) => `#/lesson/${BLOCK}.${slug}`;
/** A link to a lesson of course C1 «Cozystack для команд приложений». */
export const c1Link = (slug: string) => `#/lesson/cozystack-app-teams.${slug}`;
/** A link to a lesson of course C0 «Основы Cozystack». */
export const c0Link = (slug: string) => `#/lesson/cozystack-fundamentals.${slug}`;

/** A concept of this course: introduced in a lesson of this block, not scanned by the glossary linker. */
export const concept = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: lessonId(introducedIn),
  scan: false,
  ...(forms ? { forms } : {}),
});

const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  ...C1_SOURCES,
  packageTypes: gh('The Package API', 'api/v1alpha1/package_types.go'),
  packageSourceTypes: gh('The PackageSource API', 'api/v1alpha1/packagesource_types.go'),
  packageReconciler: gh('cozystack-operator: Package to HelmRelease', 'internal/operator/package_reconciler.go'),
  platformValues: gh('The platform package: values', 'packages/core/platform/values.yaml'),
  platformHelpers: gh('The platform package: bundles and resource-policy keep', 'packages/core/platform/templates/_helpers.tpl'),
  appRest: gh('cozystack-api: an application becomes a HelmRelease', 'pkg/registry/apps/application/rest.go'),
  tenantRd: gh('The ApplicationDefinition of the Tenant kind', 'packages/system/tenant-rd/cozyrds/tenant.yaml'),
  tenantValues: gh('The tenant chart: values', 'packages/apps/tenant/values.yaml'),
  tenantNamespace: gh('The tenant chart: the namespace and its labels', 'packages/apps/tenant/templates/namespace.yaml'),
  schedulingPolicy: gh('The SchedulingClass admission policy', 'packages/system/cozystack-basics/templates/scheduling-class-policy.yaml'),
  noDelete: gh('The deletion guardrail', 'packages/core/platform/templates/deletion-protection.yaml'),
  quotaCheck: gh('cozystack-api: the hierarchical quota check', 'pkg/registry/apps/application/quota.go'),
  quotaController: gh('cozystack-controller: the tenant quota pool', 'internal/controller/tenantquota/reconciler.go'),
  keycloakGroups: gh('The tenant chart: Keycloak groups', 'packages/apps/tenant/templates/keycloakgroups.yaml'),
  // Module 4: Keycloak, groups and access.
  keycloakConfigure: gh('keycloak-configure: realm cozy, client kubernetes and the groups scope', 'packages/system/keycloak-configure/templates/configure-kk.yaml'),
  oidcValues: gh('The platform package: authentication.oidc', 'packages/core/platform/values.yaml'),
  rbacTpl: gh('cozy-lib: the subjects of the tenant RoleBindings', 'packages/library/cozy-lib/templates/_rbac.tpl'),
  tenantRbac: gh('The tenant chart: RoleBindings', 'packages/apps/tenant/templates/tenant.yaml'),
  kubernetesValues: gh('The Kubernetes application: oidc.mode', 'packages/apps/kubernetes/values.yaml'),
  keycloakOperator: ext('EDP Keycloak Operator 1.32.0: KeycloakRealmUser and KeycloakRealmGroup', 'https://github.com/epam/edp-keycloak-operator/tree/v1.32.0'),
  keycloakAdmin: ext('Managing users and groups — Keycloak Server Administration Guide', 'https://www.keycloak.org/docs/latest/server_admin/#assigning-permissions-using-roles-and-groups'),
  sar: ext('SubjectAccessReview — Kubernetes API reference', 'https://kubernetes.io/docs/reference/kubernetes-api/authorization-resources/subject-access-review-v1/'),
  impersonation: ext('User impersonation — Kubernetes documentation', 'https://kubernetes.io/docs/reference/access-authn-authz/authentication/#user-impersonation'),
  auditDocs: ext('Auditing — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/'),
  monitoringAgents: gh('monitoring-agents: the audit log input of fluent-bit', 'packages/system/monitoring-agents/values.yaml'),
  oidcDocs: { title: 'OIDC: users and roles — Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/operations/oidc/users_and_roles/' },
  // Module 5: the catalog.
  extraInstancetypes: gh('KubeVirt instance types: extra series', 'packages/system/kubevirt-instancetypes/templates/extra-instancetypes.yaml'),
  vmDefaultImages: gh('vm-default-images: the image list', 'packages/system/vm-default-images/values.yaml'),
  vmDefaultImagesDv: gh('vm-default-images: a DataVolume per image', 'packages/system/vm-default-images/templates/dv.yaml'),
  vmDiskValues: gh('The VMDisk application: source.image', 'packages/apps/vm-disk/values.yaml'),
  iaasBundle: gh('The platform package: the iaas bundle', 'packages/core/platform/templates/bundles/iaas.yaml'),
  migration39: gh('Migration 39: legacy preset names', 'packages/core/platform/images/migrations/migrations/39'),
  instancetypeDocs: ext('Instance types and preferences — KubeVirt user guide', 'https://kubevirt.io/user-guide/user_workloads/instancetypes/'),
  // Module 6: backups as a service.
  backupClassDefault: gh('backupstrategy-controller: the BackupClass cozy-default', 'packages/system/backupstrategy-controller/templates/backupclass-default.yaml'),
  backupClassTypes: gh('The BackupClass API', 'api/backups/v1alpha1/backupclass_types.go'),
  backupJobTypes: gh('The BackupJob API', 'api/backups/v1alpha1/backupjob_types.go'),
  restoreJobTypes: gh('The RestoreJob API', 'api/backups/v1alpha1/restorejob_types.go'),
  planController: gh('backup-controller: Plan', 'internal/backupcontroller/plan_controller.go'),
  veleroStrategy: gh('backupstrategy-controller: the Velero strategy', 'internal/backupcontroller/velerostrategy_controller.go'),
  redisStrategy: gh('backupstrategy-controller: the Redis strategy', 'internal/backupcontroller/redisstrategy_controller.go'),
  rabbitmqStrategy: gh('backupstrategy-controller: the RabbitMQ strategy', 'internal/backupcontroller/rabbitmqstrategy_controller.go'),
  backupDocs: { title: 'Backup classes — Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/operations/services/backup-classes/' },
  cronUtc: ext('CronJob schedule syntax — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/#schedule-syntax'),
  velero: ext('Velero documentation', 'https://velero.io/docs/'),
  fluxDependsOn: ext('HelmRelease dependencies — Flux helm-controller v1.5.5, the API version Cozystack 1.8.0 is built with', 'https://github.com/fluxcd/helm-controller/blob/v1.5.5/docs/spec/v2/helmreleases.md#dependencies'),
  helmKeep: ext('Tell Helm not to uninstall a resource — Helm documentation', 'https://helm.sh/docs/howto/charts_tips_and_tricks/#tell-helm-not-to-uninstall-a-resource'),
  vap: ext('Validating Admission Policy — Kubernetes documentation', 'https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/'),
  storageClassDefault: ext('Default StorageClass — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/storage/storage-classes/#default-storageclass'),
  installGuide: { title: 'Install Cozystack — Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/getting-started/install-cozystack/' },
};
