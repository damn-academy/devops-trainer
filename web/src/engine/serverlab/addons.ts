// What the cluster on the company's server adds to a kuberoot node so that
// the Kubernetes lessons find there what the simulator's cluster has
// (kube-lite/addons.ts): a NetworkPolicy agent (lab-netpol), since
// kuberoot's own pod network does not enforce policies, and the CSI hostpath driver with its
// StorageClass csi-hostpath-sc. kuberoot brings CoreDNS, metrics-server and
// the local-path provisioner itself; local-path stops being the default
// class, as a cluster of the lessons has no default class but csi-hostpath-sc.
//
// The base (agent, driver, their RBAC) is applied once, before the cluster's
// baseline is taken, so resets between exercises leave it alone. Images are
// pinned; tools/server-lab/images/build.sh carries the same tags in the
// node's archive (ADDON_IMAGES) for a lab without internet.

/**
 * The NetworkPolicy agent (tools/server-lab/netpol): kuberoot's kernel has
 * nftables but no NFQUEUE, which the usual agents (kube-network-policies)
 * need, so policies become plain nftables filter rules.
 */
export const NETPOL_IMAGE = 'ghcr.io/damn-academy/lab-netpol:0.4.0';
export const CSI_IMAGES = {
  plugin: 'registry.k8s.io/sig-storage/hostpathplugin:v1.19.0',
  provisioner: 'registry.k8s.io/sig-storage/csi-provisioner:v6.4.1',
  registrar: 'registry.k8s.io/sig-storage/csi-node-driver-registrar:v2.18.1',
};

/** lab-netpol on every node, reading pods, namespaces and policies. */
const NETPOL = `apiVersion: v1
kind: ServiceAccount
metadata: {name: lab-netpol, namespace: kube-system}
---
kind: ClusterRole
apiVersion: rbac.authorization.k8s.io/v1
metadata: {name: lab-netpol}
rules:
- apiGroups: [""]
  resources: [pods, namespaces]
  verbs: [list]
- apiGroups: [networking.k8s.io]
  resources: [networkpolicies]
  verbs: [list]
---
kind: ClusterRoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata: {name: lab-netpol}
roleRef: {apiGroup: rbac.authorization.k8s.io, kind: ClusterRole, name: lab-netpol}
subjects: [{kind: ServiceAccount, name: lab-netpol, namespace: kube-system}]
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: lab-netpol
  namespace: kube-system
  labels: {app: lab-netpol, tier: node}
spec:
  selector: {matchLabels: {app: lab-netpol}}
  template:
    metadata:
      labels: {app: lab-netpol, tier: node}
    spec:
      hostNetwork: true
      tolerations: [{operator: Exists}]
      serviceAccountName: lab-netpol
      containers:
      - name: lab-netpol
        image: ${NETPOL_IMAGE}
        resources: {requests: {cpu: 20m, memory: 20Mi}}
        securityContext: {privileged: true, capabilities: {add: [NET_ADMIN]}}
`;

/**
 * The CSI hostpath driver (kubernetes-csi/csi-driver-host-path) with the
 * sidecars a provisioning-only driver needs, named as upstream deploys it
 * and as the simulator has it: StatefulSet default/csi-hostpathplugin (pod
 * csi-hostpathplugin-0, ServiceAccount csi-hostpathplugin-sa, the upstream
 * labels) with a container "hostpath". The reset keeps objects labelled
 * app.kubernetes.io/part-of=csi-driver-host-path in namespace default.
 */
const CSI = `apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata: {name: hostpath.csi.k8s.io, labels: {app.kubernetes.io/instance: hostpath.csi.k8s.io, app.kubernetes.io/part-of: csi-driver-host-path, app.kubernetes.io/name: hostpath.csi.k8s.io, app.kubernetes.io/component: csi-driver}}
spec:
  attachRequired: false
  podInfoOnMount: true
  fsGroupPolicy: File
  volumeLifecycleModes: [Persistent, Ephemeral]
---
apiVersion: v1
kind: ServiceAccount
metadata: {name: csi-hostpathplugin-sa, namespace: default, labels: {app.kubernetes.io/instance: hostpath.csi.k8s.io, app.kubernetes.io/part-of: csi-driver-host-path, app.kubernetes.io/name: csi-hostpathplugin, app.kubernetes.io/component: serviceaccount}}
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata: {name: csi-hostpath-provisioner}
rules:
- apiGroups: [""]
  resources: [persistentvolumes]
  verbs: [get, list, watch, create, delete, patch]
- apiGroups: [""]
  resources: [persistentvolumeclaims]
  verbs: [get, list, watch, update, patch]
- apiGroups: [""]
  resources: [persistentvolumeclaims/status]
  verbs: [patch, update]
- apiGroups: [storage.k8s.io]
  resources: [storageclasses, csinodes, volumeattachments, volumeattributesclasses]
  verbs: [get, list, watch]
- apiGroups: [""]
  resources: [events]
  verbs: [list, watch, create, update, patch]
- apiGroups: [""]
  resources: [nodes, pods]
  verbs: [get, list, watch]
- apiGroups: [snapshot.storage.k8s.io]
  resources: [volumesnapshots, volumesnapshotcontents]
  verbs: [get, list]
- apiGroups: [coordination.k8s.io]
  resources: [leases]
  verbs: [get, watch, list, delete, update, create]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata: {name: csi-hostpath-provisioner}
roleRef: {apiGroup: rbac.authorization.k8s.io, kind: ClusterRole, name: csi-hostpath-provisioner}
subjects: [{kind: ServiceAccount, name: csi-hostpathplugin-sa, namespace: default}]
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: csi-hostpathplugin
  namespace: default
  labels: {app.kubernetes.io/instance: hostpath.csi.k8s.io, app.kubernetes.io/part-of: csi-driver-host-path, app.kubernetes.io/name: csi-hostpathplugin, app.kubernetes.io/component: plugin}
spec:
  serviceName: csi-hostpathplugin
  replicas: 1
  selector: {matchLabels: {app.kubernetes.io/instance: hostpath.csi.k8s.io, app.kubernetes.io/part-of: csi-driver-host-path, app.kubernetes.io/name: csi-hostpathplugin, app.kubernetes.io/component: plugin}}
  template:
    metadata:
      labels: {app.kubernetes.io/instance: hostpath.csi.k8s.io, app.kubernetes.io/part-of: csi-driver-host-path, app.kubernetes.io/name: csi-hostpathplugin, app.kubernetes.io/component: plugin}
    spec:
      serviceAccountName: csi-hostpathplugin-sa
      tolerations: [{operator: Exists, effect: NoSchedule}]
      containers:
      - name: hostpath
        image: ${CSI_IMAGES.plugin}
        args: [--drivername=hostpath.csi.k8s.io, --v=2, --endpoint=unix:///csi/csi.sock, --nodeid=$(KUBE_NODE_NAME)]
        env: [{name: KUBE_NODE_NAME, valueFrom: {fieldRef: {fieldPath: spec.nodeName}}}]
        securityContext: {privileged: true}
        ports: [{containerPort: 9898, name: healthz}]
        volumeMounts:
        - {name: socket-dir, mountPath: /csi}
        - {name: mountpoint-dir, mountPath: /var/lib/kubelet/pods, mountPropagation: Bidirectional}
        - {name: plugins-dir, mountPath: /var/lib/kubelet/plugins, mountPropagation: Bidirectional}
        - {name: csi-data-dir, mountPath: /csi-data-dir}
        - {name: dev-dir, mountPath: /dev}
      - name: node-driver-registrar
        image: ${CSI_IMAGES.registrar}
        args: [--v=2, --csi-address=/csi/csi.sock, --kubelet-registration-path=/var/lib/kubelet/plugins/csi-hostpath/csi.sock]
        securityContext: {privileged: true}
        volumeMounts:
        - {name: socket-dir, mountPath: /csi}
        - {name: registration-dir, mountPath: /registration}
      - name: csi-provisioner
        image: ${CSI_IMAGES.provisioner}
        args: [--v=2, --csi-address=/csi/csi.sock, --feature-gates=Topology=true, --node-deployment=false]
        volumeMounts: [{name: socket-dir, mountPath: /csi}]
      volumes:
      - {name: socket-dir, hostPath: {path: /var/lib/kubelet/plugins/csi-hostpath, type: DirectoryOrCreate}}
      - {name: mountpoint-dir, hostPath: {path: /var/lib/kubelet/pods, type: DirectoryOrCreate}}
      - {name: registration-dir, hostPath: {path: /var/lib/kubelet/plugins_registry, type: DirectoryOrCreate}}
      - {name: plugins-dir, hostPath: {path: /var/lib/kubelet/plugins, type: DirectoryOrCreate}}
      - {name: csi-data-dir, hostPath: {path: /var/lib/csi-hostpath-data, type: DirectoryOrCreate}}
      - {name: dev-dir, hostPath: {path: /dev, type: Directory}}
`;

/** The StorageClass of the csi-hostpath add-on, as kube-lite/addons.ts has it. */
export const CSI_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: csi-hostpath-sc
  annotations: {storageclass.kubernetes.io/is-default-class: "true"}
provisioner: hostpath.csi.k8s.io
reclaimPolicy: Delete
volumeBindingMode: Immediate
allowVolumeExpansion: true
`;

/** What the server's cluster gets once, before its baseline. */
export const BASE_ADDONS = `${NETPOL}---\n${CSI}`;

/**
 * Traefik with the Gateway API, as the simulator's traefik add-on has it:
 * IngressClass traefik (the default), GatewayClass traefik, Gateway
 * traefik/traefik-gateway with listener web on 8000 for routes of every
 * namespace, and Service traefik/traefik of type LoadBalancer. The same
 * chart and definitions the lesson k8s-2.single-node installs (and the lab
 * keeps copies of for a space without internet).
 */
export const GATEWAY_API = 'https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.7.0/standard-install.yaml';
export const TRAEFIK = {
  repo: 'https://traefik.github.io/charts',
  version: '43.0.0',
  set: ['providers.kubernetesGateway.enabled=true', 'gateway.listeners.web.namespacePolicy.from=All', 'ingressClass.isDefaultClass=true'],
};

/** Add-ons of a K8sSetup the server's cluster has without installing anything. */
export const BUILT_IN = new Set(['metrics-server']);
