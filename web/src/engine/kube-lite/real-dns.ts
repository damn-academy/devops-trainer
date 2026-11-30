// Cluster DNS for the real cluster in the tab. The node's kubelet sends pods
// to 10.96.0.10, but the tab's cluster has no CoreDNS: its image is 21 MB,
// and unpacking it on the emulated node takes many minutes. A Deployment
// named coredns in kube-system, like the one k3s and kubeadm install, runs
// busybox's static DNS server (dnsd) from the image already on the node,
// behind the Service kube-dns at the address the kubelet gives pods. The
// page writes the cluster's names into the ConfigMap coredns-hosts from the
// lists it reads after every command; the pod watches that ConfigMap and
// restarts dnsd when it changes. Scaling coredns to zero breaks name
// resolution as on any cluster.

import type { Obj } from './util';

export const DNS_MANIFEST = `apiVersion: v1
kind: ConfigMap
metadata: {name: coredns-hosts, namespace: kube-system}
data:
  hosts: ""
---
apiVersion: v1
kind: ServiceAccount
metadata: {name: coredns, namespace: kube-system}
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: {name: coredns-hosts, namespace: kube-system}
rules:
- {apiGroups: [""], resources: [configmaps], resourceNames: [coredns-hosts], verbs: [get, watch, list]}
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: {name: coredns-hosts, namespace: kube-system}
roleRef: {apiGroup: rbac.authorization.k8s.io, kind: Role, name: coredns-hosts}
subjects: [{kind: ServiceAccount, name: coredns, namespace: kube-system}]
---
apiVersion: v1
kind: Service
metadata: {name: kube-dns, namespace: kube-system, labels: {k8s-app: kube-dns}}
spec:
  clusterIP: 10.96.0.10
  selector: {k8s-app: kube-dns}
  ports: [{name: dns, port: 53, protocol: UDP}]
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: coredns, namespace: kube-system, labels: {k8s-app: kube-dns}}
spec:
  replicas: 1
  selector: {matchLabels: {k8s-app: kube-dns}}
  template:
    metadata: {labels: {k8s-app: kube-dns}}
    spec:
      serviceAccountName: coredns
      containers:
      - name: coredns
        image: busybox:1.37.0
        imagePullPolicy: IfNotPresent
        command: [sh, -c]
        args:
        - |
          T=/var/run/secrets/kubernetes.io/serviceaccount/token
          U=https://$KUBERNETES_SERVICE_HOST:$KUBERNETES_SERVICE_PORT/api/v1/namespaces/kube-system/configmaps
          load() { sed -n 's/.*"hosts": *"\\([^"]*\\)".*/\\1/p' | sed 's/\\\\n/\\n/g' > /tmp/h.new; if ! cmp -s /tmp/h.new /tmp/h; then mv /tmp/h.new /tmp/h; kill $(cat /tmp/dnsd.pid 2>/dev/null) 2>/dev/null; sleep 0.2; dnsd -c /tmp/h -t 5 -p 53 & echo $! > /tmp/dnsd.pid; echo "hosts: $(wc -l < /tmp/h)"; fi; }
          touch /tmp/h
          while true; do
            wget -q -O- --no-check-certificate --header "Authorization: Bearer $(cat $T)" "$U/coredns-hosts" | load
            wget -q -O- --no-check-certificate --header "Authorization: Bearer $(cat $T)" "$U?watch=1&fieldSelector=metadata.name%3Dcoredns-hosts&timeoutSeconds=300" | while read -r e; do echo "$e" | load; done
            sleep 1
          done
`;

/** dnsd's configuration ("name address" lines) for the Services and the named endpoints of headless Services. */
export function dnsHosts(objects: Obj[]): string {
  const lines = new Set<string>();
  const services = objects.filter((o) => o.kind === 'Service');
  for (const s of services) {
    const name = `${s.metadata.name}.${s.metadata.namespace}.svc.cluster.local`;
    const ip = s.spec?.clusterIP;
    if (ip && ip !== 'None') { lines.add(`${name} ${ip}`); continue; }
    for (const slice of objects.filter((o) => o.kind === 'EndpointSlice' && o.metadata.namespace === s.metadata.namespace && o.metadata.labels?.['kubernetes.io/service-name'] === s.metadata.name)) {
      for (const e of slice.endpoints ?? []) {
        if (e.conditions?.ready === false || !e.addresses?.[0]) continue;
        if (e.hostname) lines.add(`${e.hostname}.${name} ${e.addresses[0]}`);
        lines.add(`${name} ${e.addresses[0]}`);
      }
    }
  }
  return [...lines].sort().join('\n') + '\n';
}
