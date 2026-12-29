import { registerEmulator } from '../ext';

// Cozystack v1.8.0 packages/system/backup-controller/templates/tenant-clusterroles.yaml.
// These roles are absent from the in-tab bundle; Kubernetes aggregates
// cozy:backups:view into view (and so use, admin, super-admin) and
// cozy:backups:admin into admin and super-admin, which is how golden
// 09-access-levels.txt lets `admin` create backupjobs and refuses `use`.
const roles = [
  {
    name: 'cozy:backups:view', label: 'rbac.cozystack.io/aggregate-to-tenant-view',
    rules: [{ apiGroups: ['backups.cozystack.io'], resources: ['plans', 'backupjobs', 'restorejobs', 'backups', 'backupclasses'], verbs: ['get', 'list', 'watch'] }],
  },
  {
    name: 'cozy:backups:admin', label: 'rbac.cozystack.io/aggregate-to-tenant-admin',
    rules: [{ apiGroups: ['backups.cozystack.io'], resources: ['plans', 'backupjobs', 'restorejobs'], verbs: ['create', 'update', 'patch', 'delete'] }],
  },
];

export function backupClusterRoles() {
  return roles.map((r) => ({ apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'ClusterRole', metadata: { name: r.name, labels: { [r.label]: 'true' } }, rules: r.rules }));
}

// Cozystack v1.8.0 packages/system/dashboard/templates/rbac.yaml:1–55: every
// signed-in user reads ApplicationDefinitions, BackupClasses, StorageClasses and
// the backup CRDs, because the console lists them; golden
// workshop-labs-2026-12-24/01-backupjob-wrong-class.txt:26–29 (a tenant admin lists cozy-default).
export function dashboardReadonly() {
  return [
    {
      apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'ClusterRole', metadata: { name: 'cozystack-dashboard-readonly' },
      rules: [
        { apiGroups: ['cozystack.io'], resources: ['applicationdefinitions'], verbs: ['get', 'list', 'watch'] },
        { apiGroups: ['backups.cozystack.io'], resources: ['backupclasses'], verbs: ['get', 'list', 'watch'] },
        { apiGroups: ['storage.k8s.io'], resources: ['storageclasses'], verbs: ['get', 'list', 'watch'] },
        { apiGroups: ['apiextensions.k8s.io'], resources: ['customresourcedefinitions'], resourceNames: ['plans.backups.cozystack.io', 'backupjobs.backups.cozystack.io', 'restorejobs.backups.cozystack.io', 'backups.backups.cozystack.io', 'backupclasses.backups.cozystack.io'], verbs: ['get'] },
      ],
    },
    {
      apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'ClusterRoleBinding', metadata: { name: 'cozystack-dashboard-readonly-authenticated' },
      roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'ClusterRole', name: 'cozystack-dashboard-readonly' },
      subjects: [{ apiGroup: 'rbac.authorization.k8s.io', kind: 'Group', name: 'system:authenticated' }],
    },
  ];
}

registerEmulator('backup-rbac', ({ client, log }) => {
  for (const role of backupClusterRoles()) void client.ensure('/apis/rbac.authorization.k8s.io/v1/clusterroles', role).catch((e) => log(`backup RBAC: ${e}`));
  const [readonly, binding] = dashboardReadonly();
  void client.ensure('/apis/rbac.authorization.k8s.io/v1/clusterroles', readonly)
    .then(() => client.ensure('/apis/rbac.authorization.k8s.io/v1/clusterrolebindings', binding))
    .catch((e) => log(`dashboard read-only RBAC: ${e}`));
  return { name: 'backup-rbac', stop() {} };
});
