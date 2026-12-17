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

registerEmulator('backup-rbac', ({ client, log }) => {
  for (const role of backupClusterRoles()) void client.ensure('/apis/rbac.authorization.k8s.io/v1/clusterroles', role).catch((e) => log(`backup RBAC: ${e}`));
  return { name: 'backup-rbac', stop() {} };
});
