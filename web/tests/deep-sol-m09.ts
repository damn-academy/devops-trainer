// Reference solutions of module 9: the lines a learner types, per lesson,
// terminal step and goal (tests/deep-m09-content.test.ts runs them).

type Steps = Record<string, Record<string, string[]>>;

const ETCD = '--endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key';

/** Drain, upgrade and uncordon each node in turn. */
function upgradeNodes(nodes: string[], v: string): string[] {
  return nodes.flatMap((n) => [`kubectl drain ${n} --ignore-daemonsets`, 'cluster ff 30s', `cluster upgrade-node ${n} ${v}`, `kubectl uncordon ${n}`]);
}

/** The restore of lesson 5: the API server out (unless already), etcdutl, the hostPath, the API server back. */
function restoreLines(snap: string, dir: string, stopApi: boolean): string[] {
  return [
    ...(stopApi ? ['mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/'] : []),
    `etcdutl snapshot restore ${snap} --data-dir ${dir}`,
    `sed -i 's#path: /var/lib/etcd$#path: ${dir}#' /etc/kubernetes/manifests/etcd.yaml`,
    'cluster ff 20s',
    'mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/',
    'cluster ff 20s',
    'kubectl get ns',
  ];
}

const RESTART_STATIC = [
  'mkdir -p /etc/kubernetes/manifests-off && mv /etc/kubernetes/manifests/*.yaml /etc/kubernetes/manifests-off/',
  'cluster ff 20s',
  'mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/',
  'cluster ff 20s',
];

export const SOL_M09: Record<string, Steps> = {
  'deep.node-anatomy': {
    inside: {
      'read-config': ['cat /var/lib/kubelet/config.yaml'],
      versions: ['kubectl get nodes -o wide'],
      stop: ['systemctl stop kubelet', 'cluster ff 60s', 'kubectl get nodes'],
      'still-running': ['kubectl get pods -n kube-system'],
      start: ['systemctl start kubelet', 'cluster ff 30s', 'kubectl get nodes'],
    },
    outage: {
      notready: ['cluster power off worker-1', 'cluster ff 60s', 'kubectl get nodes'],
      moved: ['cluster ff 6m', 'kubectl get pods -o wide'],
    },
  },
  'deep.node-join': {
    tokens: {
      create: ['kubeadm token create --ttl 2h --print-join-command'],
      list: ['kubeadm token list'],
      secret: ['kubectl get secrets -n kube-system'],
    },
    'node-cert': {
      subject: ['openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject'],
      dates: ['openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates'],
    },
  },
  'deep.cluster-certs': {
    expiry: {
      left: ['kubeadm certs check-expiration'],
      san: ['openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName'],
    },
    renew: {
      see: ['kubectl get nodes'],
      files: ['kubeadm certs renew all'],
      back: [...RESTART_STATIC, 'cp /etc/kubernetes/admin.conf /root/.kube/config', 'kubectl get nodes'],
    },
    rotate: {
      on: ['grep rotateCertificates /var/lib/kubelet/config.yaml'],
      rotated: ['cluster ff 300d', 'ls -l /var/lib/kubelet/pki'],
    },
  },
  'deep.cluster-upgrade': {
    'control-plane': {
      'nodes-first': ['cluster upgrade-node worker-1 v1.37.3'],
      plan: ['kubeadm upgrade plan'],
      apply: ['kubeadm upgrade apply v1.37.3 -y'],
    },
    nodes: {
      drain: ['kubectl drain worker-1 --ignore-daemonsets', 'cluster ff 30s'],
      'worker-1': ['cluster upgrade-node worker-1 v1.37.3', 'kubectl uncordon worker-1'],
      all: [...upgradeNodes(['worker-2', 'cp-1'], 'v1.37.3'), 'kubectl get nodes'],
    },
  },
  'deep.etcd-backup': {
    save: {
      members: [`etcdctl ${ETCD} member list -w table`],
      save: [`etcdctl ${ETCD} snapshot save /var/backups/etcd-snap.db`],
      status: ['etcdutl snapshot status /var/backups/etcd-snap.db -w table'],
    },
    restore: {
      'apiserver-off': ['mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/', 'cluster ff 20s', 'kubectl get ns'],
      back: restoreLines('/var/backups/etcd-snap.db', '/var/lib/etcd-restore', false),
      kubelet: ['systemctl restart kubelet', 'cluster ff 20s', 'kubectl get pod etcd-cp-1 -n kube-system'],
    },
  },
  'deep.immutable-nodes': {
    replace: {
      image: ['kubectl get nodes -o wide'],
      'worker-1': ['kubectl drain worker-1 --ignore-daemonsets', 'cluster ff 30s', 'cluster replace-node worker-1 v1.37.3'],
      'worker-2': ['kubectl drain worker-2 --ignore-daemonsets', 'cluster ff 30s', 'cluster replace-node worker-2 v1.37.3', 'cluster ff 60s', 'kubectl get deploy web'],
    },
  },
  'deep.m09.lab-node': {
    lab: {
      cause: ['journalctl -u kubelet'],
      fixed: ["sed -i 's#containerd.socket#containerd.sock#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s', 'kubectl get nodes'],
    },
  },
  'deep.m09.lab-upgrade': {
    lab: {
      'control-plane': ['kubeadm upgrade apply v1.37.3 -y'],
      nodes: [...upgradeNodes(['worker-1', 'worker-2', 'cp-1'], 'v1.37.3'), 'cluster ff 30s'],
    },
  },
  'deep.m09.lab-etcd': {
    lab: {
      restored: restoreLines('/var/backups/nightly.db', '/var/lib/etcd-restore', true),
      healthy: ['systemctl restart kubelet', 'cluster ff 20s'],
    },
  },
  'deep.m09.lab-certs': {
    lab: { access: ['kubeadm certs renew all', ...RESTART_STATIC, 'cp /etc/kubernetes/admin.conf /root/.kube/config', 'kubectl get nodes'] },
  },
};

export const SOL_M09_EXAM: Record<string, string[]> = {
  'upgrade-finish': ['kubectl uncordon worker-1', ...upgradeNodes(['worker-2', 'cp-1'], 'v1.37.3'), 'cluster ff 30s'],
  'upgrade-older': ['kubeadm upgrade apply v1.36.7 -y', ...upgradeNodes(['worker-1', 'worker-2', 'cp-1'], 'v1.36.7'), 'cluster ff 30s'],
  'etcd-payments': [...restoreLines('/root/backup/etcd-0300.db', '/var/lib/etcd-from-backup', true), 'systemctl restart kubelet', 'cluster ff 20s'],
  'etcd-config': [...restoreLines('/var/backups/etcd-daily.db', '/var/lib/etcd-restore', true), 'systemctl restart kubelet', 'cluster ff 20s'],
  'certs-not-restarted': [...RESTART_STATIC, 'cp /etc/kubernetes/admin.conf /root/.kube/config', 'kubectl get nodes'],
  'certs-old-kubeconfig': ['cp /etc/kubernetes/admin.conf /root/.kube/config', 'kubectl get nodes'],
  'node-ca': ['journalctl -u kubelet', "sed -i 's#ca.pem#ca.crt#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s'],
  'node-static': ['journalctl -u kubelet', "sed -i 's#staticPodPath: /etc/kubernetes/manifest$#staticPodPath: /etc/kubernetes/manifests#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s', 'kubectl get nodes'],
  'tokens-forever': ['kubeadm token list', 'kubeadm token delete k7x2qa p0m9n8'],
  'tokens-named': ['kubeadm token delete a1b2c3 q1w2e3'],
};

/**
 * The lab-kube step of lesson 1 on the real emulator (deep-reallab-v86.test.ts):
 * the lines typed into the node's terminal, per goal. A line that waits for the
 * kubelet or a container waits in the shell, for at most three minutes.
 */
const wait = (cond: string) => `end=$(($(date +%s) + 180)); until ${cond} || [ $(date +%s) -ge $end ]; do sleep 3; done`;
const KUBELET_ALIVE = 'p=$(cat /run/kubelet.pid 2>/dev/null); [ -n "$p" ] && kill -0 "$p" 2>/dev/null';
export const SOL_M09_REAL: Record<string, { goal: string; lines: string[]; waitMs?: number }[]> = {
  'm09-kubelet-real': [
    { goal: 'config', lines: ['cat /var/lib/kubelet/config.yaml'] },
    {
      goal: 'stopped',
      lines: [wait('crictl ps --name web --state running -q | grep -q .'), 'kill $(cat /run/kubelet.pid)', wait(`! { ${KUBELET_ALIVE}; }`), 'crictl ps'],
    },
    { goal: 'back', lines: ['/usr/libexec/dt/lab-kube/kubelet-start', wait(KUBELET_ALIVE), 'crictl ps'], waitMs: 3000 },
  ],
};
