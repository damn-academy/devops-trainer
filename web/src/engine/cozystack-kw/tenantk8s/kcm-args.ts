/**
 * kube-controller-manager flags of a tenant cluster's kube.wasm. The virtual kubelet
 * (kubelet.ts) posts each worker's node status from the tab's main thread, on the tick
 * of the tenant-cluster controller; the node lifecycle controller runs in the
 * cluster's worker with its own clock. A tab whose main thread was held (a long
 * kubectl, a busy page: review round 24.12.2026, r05-c ПРА-6/3, pauses of 5–14 s
 * forty times in 15 minutes) missed the default 50 s grace, and the controller marked
 * the nodes NotReady: pods lost Ready, Deployments showed 0/2, Services had no
 * endpoints. A worker the platform stops is still reported NotReady at once by the
 * kubelet itself, so only the missed-heartbeat path waits longer, as for the
 * platform's own node in kube-wasm/node-engine.ts.
 */
export const TENANT_CONTROLLER_MANAGER_ARGS = ['--node-monitor-grace-period=5m'];
