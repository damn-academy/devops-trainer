// What a kubelet of a given version did, read from the tags' trees in
// github.com/kubernetes/kubernetes. The node emulators follow this profile,
// so a v0.4 node behaves like a v0.4 kubelet and a v1.20 node like a v1.20 one.
//
//   manifests  where the kubelet found the pods bound to it:
//     etcd-hosts      v0.2–v0.4  pkg/kubelet/config/etcd.go: /registry/hosts/<host>/kubelet, a ContainerManifestList
//     etcd-boundpods  v0.5–v0.12 the same file: /registry/nodes/<host>/boundpods, a BoundPods object
//     api             v0.13+     pkg/kubelet/config/apiserver.go: pods from the apiserver, selected by host
//   podInfo    how the apiserver learned pod status by polling the kubelet (pkg/client/kubelet.go):
//     dockerMap       v0.2–v0.3  GET /podInfo, a PodInfo map of Docker containers (docker.Container:
//                                State.Running, NetworkSettings.IPAddress of the "net" container)
//     map             v0.4–v0.6  GET /podInfo, a PodInfo map (container name → ContainerStatus)
//     containerInfo   v0.7–v0.8  GET /api/v1beta1/podInfo, a v1beta1 PodContainerInfo
//     statusResult    v0.9–v0.13 GET /api/v1beta1/podInfo, a v1beta1 PodStatusResult
//     none            v0.14+     the kubelet writes pod status itself (pkg/kubelet/status_manager.go)
//   nodeStatus how the kubelet reported its node: none before v0.14; Nodes().Update (PUT the object)
//              in v0.14–v0.15; Nodes().UpdateStatus (PUT .../status) from v0.16
//   registers  the kubelet creates its Node object itself from v0.18 (registerWithApiserver);
//              before, the -machines flag of the apiserver or controller-manager made the minions
//   lease      a node Lease in kube-node-lease from v1.14 (NodeLease, beta and on by default in 1.14)

import { compareVersions } from '../../../blocks/time-machine/data/versions';

export type ManifestSource = 'etcd-hosts' | 'etcd-boundpods' | 'api';
export type PodInfoShape = 'dockerMap' | 'map' | 'containerInfo' | 'statusResult' | 'none';

export interface NodeProfile {
  version: string;
  manifests: ManifestSource;
  podInfo: PodInfoShape;
  nodeStatus: 'none' | 'update' | 'status';
  registers: boolean;
  lease: boolean;
  /** Condition status of a ready node: "Full" until v0.13, "True" from v0.14 (pkg/api/types.go). */
  conditionTrue: 'Full' | 'True';
  /** Graceful deletion: the kubelet confirms a pod's deletion (deletionTimestamp) from v1.1. */
  confirmsDeletion: boolean;
  /** The API versions the node tries, in order, before it asks the apiserver. */
  apiPreference: string[];
}

export function nodeProfile(version: string): NodeProfile {
  const at = (v: string) => compareVersions(version, v);
  return {
    version,
    manifests: at('v0.4') <= 0 ? 'etcd-hosts' : at('v0.12') <= 0 ? 'etcd-boundpods' : 'api',
    podInfo: at('v0.3') <= 0 ? 'dockerMap' : at('v0.6') <= 0 ? 'map' : at('v0.8') <= 0 ? 'containerInfo' : at('v0.13') <= 0 ? 'statusResult' : 'none',
    nodeStatus: at('v0.13') <= 0 ? 'none' : at('v0.15') <= 0 ? 'update' : 'status',
    registers: at('v0.18') >= 0,
    lease: at('v1.14') >= 0,
    conditionTrue: at('v0.13') <= 0 ? 'Full' : 'True',
    confirmsDeletion: at('v1.1') >= 0,
    // v1beta1 stays on by default until v0.18; v1 is on by default from v0.19.
    apiPreference: at('v0.18') <= 0 ? ['v1beta1', 'v1beta3'] : ['v1', 'v1beta3'],
  };
}
