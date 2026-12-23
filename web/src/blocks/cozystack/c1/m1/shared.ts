// Helpers of the lessons of modules 1–3 of the course «Cozystack для команд
// приложений»: the section builders and single-answer items of course C0
// (c0/m3/shared.ts) with this course's block id, and the sources the lessons
// cite. Every fact of these modules is checked on Cozystack 1.8.0: the
// goldens in ~/projects/damn-academy/cozystack/goldens/1.8.0 and the v1.8.0
// source (charts in packages/apps, the console in the in-tab build).

import { bi } from '../../../../core/i18n';
import type { Concept, SourceLink, TextSection } from '../../../../core/types';
import { S as C0_SOURCES } from '../../c0/m3/shared';

export { after, callout, figure, finalTitle, howto, lab, look, mcq, moduleQuiz, more, options, quiz, src, summary, text } from '../../c0/m3/shared';

export const BLOCK = 'cozystack-app-teams';
export const VERIFIED = 'Cozystack 1.8.0';
/** The CloudNativePG operator that Cozystack 1.8.0 installs (packages/system/postgres-operator/charts/cloudnative-pg/Chart.yaml); the CloudNativePG links below point at its documentation. */
export const CNPG_VERSION = '1.30';

/** A lesson of this course by its slug. */
export const lessonId = (slug: string) => `${BLOCK}.${slug}`;
/** A link to a lesson of this course by its slug. */
export const c1Link = (slug: string) => `#/lesson/${BLOCK}.${slug}`;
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
  ...C0_SOURCES,
  rolesCode: gh('Tenant roles: the cozy:tenant ClusterRoles', 'packages/system/cozystack-basics/templates/clusterroles.yaml'),
  releaseNotes: gh('Release notes v1.8.0', 'docs/changelogs/v1.8.0.md'),
  infoChart: gh('The info chart: tenant kubeconfig and service account token', 'packages/extra/info/templates'),
  tenantQuotaTpl: gh('The tenant chart: ResourceQuota and LimitRange', 'packages/apps/tenant/templates/quota.yaml'),
  presets: gh('cozy-lib: resource presets', 'packages/library/cozy-lib/templates/_resourcepresets.tpl'),
  resourcesTpl: gh('cozy-lib: requests and limits', 'packages/library/cozy-lib/templates/_resources.tpl'),
  instancetypes: gh('KubeVirt instance types', 'packages/system/kubevirt-instancetypes/templates/instancetypes.yaml'),
  vmInstanceChart: gh('The vm-instance chart', 'packages/apps/vm-instance'),
  postgresHooks: gh('The postgres chart: upgrade hooks', 'packages/apps/postgres/templates/hooks'),
  postgresDb: gh('The postgres chart: users, databases and roles', 'packages/apps/postgres/templates/db.yaml'),
  postgresCredentials: gh('The postgres chart: CredentialTemplate per user', 'packages/apps/postgres/templates/credentials.yaml'),
  credentialsRest: gh('The credentials API: mint and revoke', 'pkg/registry/core/credential/subresources.go'),
  tenantSecretsRest: gh('The tenantsecrets API', 'pkg/registry/core/tenantsecret/rest.go'),
  kubelogin: ext('kubelogin (kubectl oidc-login)', 'https://github.com/int128/kubelogin'),
  saTokens: ext('Service account tokens — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/security/service-accounts/'),
  limitRange: ext('Limit Ranges — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/policy/limit-range/'),
  tfManifest: ext('kubernetes_manifest — Terraform Kubernetes provider', 'https://registry.terraform.io/providers/hashicorp/kubernetes/latest/docs/resources/manifest'),
  helmHooks: ext('Chart Hooks — Helm documentation', 'https://helm.sh/docs/topics/charts_hooks/'),
  jobTtl: ext('Automatic Cleanup for Finished Jobs — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/workloads/controllers/ttlafterfinished/'),
  hrRemediation: ext('HelmRelease: install and upgrade remediation — Flux documentation', 'https://fluxcd.io/flux/components/helm/helmreleases/#upgrade-configuration'),
  cnpgRolling: ext('CloudNativePG: Rolling updates', 'https://cloudnative-pg.io/documentation/1.30/rolling_update/'),
  cnpgStorage: ext('CloudNativePG: Storage (volume expansion)', 'https://cloudnative-pg.io/documentation/1.30/storage/'),
  cnpgFailover: ext('CloudNativePG: Failover', 'https://cloudnative-pg.io/documentation/1.30/failover/'),
  cnpgRoles: ext('CloudNativePG: Database role management', 'https://cloudnative-pg.io/documentation/1.30/declarative_role_management/'),
  cnpgServices: ext('CloudNativePG: Service management', 'https://cloudnative-pg.io/documentation/1.30/service_management/'),
  pgPrivileges: ext('PostgreSQL: Privileges', 'https://www.postgresql.org/docs/current/ddl-priv.html'),
  pgConnString: ext('PostgreSQL: Connection strings', 'https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNSTRING'),
  pgAlterRole: ext('PostgreSQL: ALTER ROLE', 'https://www.postgresql.org/docs/current/sql-alterrole.html'),
  rolloutRestart: ext('kubectl rollout restart — Kubernetes documentation', 'https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_restart/'),
};

/**
 * A rights matrix of transcript 09 (access-matrix.sh: one SubjectAccessReview
 * per cell) as a table that becomes one card per row on a phone. As a code
 * block its four level columns went beyond the right edge of a phone screen
 * (personas C1 round 2, 18.12.2026).
 */
export function matrix(id: string, out: string): TextSection {
  const rows = out.split('\n').map((l) => /^(\S+) (\S+) \(([^)]+)\)\s+(yes|no)\s+(yes|no)\s+(yes|no)\s+(yes|no)\s*$/.exec(l)).filter((m): m is RegExpExecArray => !!m);
  const table = (head: string, yes: string, no: string, where: string) => ['<!-- table: cards -->', `| ${head} | view | use | admin | super-admin |`, '|---|---|---|---|---|',
    ...rows.map(([, verb, res, ns, ...cells]) => `| \`${verb} ${res}\` ${where} \`${ns}\` | ${cells.map((c) => (c === 'yes' ? yes : no)).join(' | ')} |`)].join('\n');
  return { id, kind: 'text', step: 'explain', body: bi(table('Запрос', 'да', 'нет', 'в'), table('Request', 'yes', 'no', 'in')) };
}
