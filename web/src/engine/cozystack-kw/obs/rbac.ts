import { registerEmulator } from '../ext';

// Cozystack v1.8.0 packages/system/observability-proxy/templates/tenant-clusterroles.yaml.
// This proxy-only role is absent from the C0 bundle; Kubernetes aggregates it
// into view, use, admin and super-admin. It grants no pods/log access.
registerEmulator('observability-rbac', ({ client, log }) => {
  void client.ensure('/apis/rbac.authorization.k8s.io/v1/clusterroles', {
    apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'ClusterRole',
    metadata: { name: 'cozy:observability:view', labels: { 'rbac.cozystack.io/aggregate-to-tenant-view': 'true' } },
    rules: [{ apiGroups: ['cozystack.io'], resources: ['logs', 'metrics'], verbs: ['list'] }],
  }).catch((e) => log(`observability RBAC: ${e}`));
  return { name: 'observability-rbac', stop() {} };
});
