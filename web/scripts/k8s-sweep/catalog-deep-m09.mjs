// The sweep catalog of module 9 of Kubernetes Deep Dive (nodes and the
// cluster lifecycle): every terminal runs as root on cp-1 of a kubeadm
// cluster in the simulator, and every task is sim-only on the real engines
// (the tab cluster has no kubeadm and no node files). The solutions are the
// reference solutions of web/tests/deep-sol-m09.ts, the wrong attempts the
// mistakes the lessons warn about.

const NEEDS = ['kubeadm-sim', 'cluster-cmd'];
const ETCD = '--endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key';
const step = (task, wrong, d, extra = {}) => ({ task, wrong, do: d, needs: NEEDS, ...extra });

const upgradeNodes = (nodes, v) => nodes.flatMap((n) => [`kubectl drain ${n} --ignore-daemonsets`, 'cluster ff 30s', `cluster upgrade-node ${n} ${v}`, `kubectl uncordon ${n}`]);
const restoreLines = (snap, dir, stopApi) => [
  ...(stopApi ? ['mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/'] : []),
  `etcdutl snapshot restore ${snap} --data-dir ${dir}`,
  `sed -i 's#path: /var/lib/etcd$#path: ${dir}#' /etc/kubernetes/manifests/etcd.yaml`,
  'cluster ff 20s',
  'mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/',
  'cluster ff 20s',
];
const RESTART_STATIC = [
  'mkdir -p /etc/kubernetes/manifests-off && mv /etc/kubernetes/manifests/*.yaml /etc/kubernetes/manifests-off/',
  'cluster ff 20s',
  'mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/',
  'cluster ff 20s',
];
const NEW_CONFIG = 'cp /etc/kubernetes/admin.conf /root/.kube/config';

export const CATALOG_DEEP_M09 = {
  'deep.node-anatomy/inside': [
    step('read-config', ['cat /etc/kubernetes/kubelet.conf'], ['cat /var/lib/kubelet/config.yaml'], { look: 'cat /var/lib/kubelet/config.yaml' }),
    step('versions', ['kubectl get nodes'], ['kubectl get nodes -o wide'], { look: 'kubectl get nodes -o wide' }),
    step('stop', ['systemctl status kubelet'], ['systemctl stop kubelet', 'cluster ff 60s']),
    step('still-running', ['systemctl status kubelet'], ['kubectl get pods -n kube-system'], { look: 'kubectl get pods -n kube-system' }),
    step('start', ['systemctl status kubelet'], ['systemctl start kubelet', 'cluster ff 30s']),
  ],
  'deep.node-anatomy/outage': [
    step('notready', ['kubectl cordon worker-1'], ['kubectl uncordon worker-1', 'cluster power off worker-1', 'cluster ff 60s']),
    step('moved', ['kubectl get pods -o wide'], ['cluster ff 6m']),
  ],
  'deep.node-join/tokens': [
    step('create', ['kubeadm token create --ttl 2h'], ['kubeadm token create --ttl 2h --print-join-command'], { look: 'kubeadm token create --ttl 2h --print-join-command' }),
    step('list', ['kubeadm token create --ttl 1h'], ['kubeadm token list'], { look: 'kubeadm token list' }),
    step('secret', ['kubectl get secrets'], ['kubectl get secrets -n kube-system'], { look: 'kubectl get secrets -n kube-system' }),
  ],
  'deep.node-join/node-cert': [
    step('subject', ['openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -subject'], ['openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject'], { look: 'openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject' }),
    step('dates', ['openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -issuer'], ['openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates'], { look: 'openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates' }),
  ],
  'deep.cluster-certs/expiry': [
    step('left', ['kubeadm certs check-expiration --help'], ['kubeadm certs check-expiration'], { look: 'kubeadm certs check-expiration' }),
    step('san', ['openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -subject'], ['openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName'], { look: 'openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName' }),
  ],
  'deep.cluster-certs/renew': [
    step('see', ['kubeadm version'], ['kubectl get nodes'], { look: 'kubectl get nodes' }),
    step('files', ['kubeadm certs check-expiration'], ['kubeadm certs renew all']),
    step('back', ['kubectl get nodes'], [...RESTART_STATIC, NEW_CONFIG]),
  ],
  'deep.cluster-certs/rotate': [
    step('on', ['grep rotate /etc/kubernetes/kubelet.conf'], ['grep rotateCertificates /var/lib/kubelet/config.yaml'], { look: 'grep rotateCertificates /var/lib/kubelet/config.yaml' }),
    step('rotated', ['ls -l /var/lib/kubelet/pki'], ['cluster ff 300d', 'ls -l /var/lib/kubelet/pki'], { look: 'ls -l /var/lib/kubelet/pki' }),
  ],
  'deep.cluster-upgrade/control-plane': [
    step('nodes-first', ['kubeadm version'], ['cluster upgrade-node worker-1 v1.37.3'], { look: 'cluster upgrade-node worker-1 v1.37.3' }),
    step('plan', ['kubeadm upgrade plan --help'], ['kubeadm upgrade plan'], { look: 'kubeadm upgrade plan' }),
    step('apply', ['kubeadm upgrade apply v1.37.3'], ['kubeadm upgrade apply v1.37.3 -y']),
  ],
  'deep.cluster-upgrade/nodes': [
    step('drain', ['kubectl cordon worker-1'], ['kubectl drain worker-1 --ignore-daemonsets', 'cluster ff 30s']),
    step('worker-1', ['kubectl get nodes'], ['cluster upgrade-node worker-1 v1.37.3', 'kubectl uncordon worker-1']),
    step('all', ['kubectl get nodes'], upgradeNodes(['worker-2', 'cp-1'], 'v1.37.3')),
  ],
  'deep.etcd-backup/save': [
    step('members', ['etcdctl member list'], [`etcdctl ${ETCD} member list -w table`], { look: `etcdctl ${ETCD} member list -w table` }),
    step('save', ['ls /var/backups'], [`etcdctl ${ETCD} snapshot save /var/backups/etcd-snap.db`]),
    step('status', ['ls -l /var/backups'], ['etcdutl snapshot status /var/backups/etcd-snap.db -w table'], { look: 'etcdutl snapshot status /var/backups/etcd-snap.db -w table' }),
  ],
  'deep.etcd-backup/restore': [
    step('apiserver-off', ['kubectl get ns'], ['mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/', 'cluster ff 20s'], { look: 'kubectl get ns' }),
    step('back', ['etcdutl snapshot status /var/backups/etcd-snap.db -w table'], restoreLines('/var/backups/etcd-snap.db', '/var/lib/etcd-restore', false)),
    step('kubelet', ['kubectl get pod etcd-cp-1 -n kube-system'], ['systemctl restart kubelet', 'cluster ff 20s']),
  ],
  'deep.immutable-nodes/replace': [
    step('image', ['kubectl get nodes'], ['kubectl get nodes -o wide'], { look: 'kubectl get nodes -o wide' }),
    step('worker-1', ['kubectl cordon worker-1'], ['kubectl drain worker-1 --ignore-daemonsets', 'cluster ff 30s', 'cluster replace-node worker-1 v1.37.3']),
    step('worker-2', ['kubectl cordon worker-2'], ['kubectl drain worker-2 --ignore-daemonsets', 'cluster ff 30s', 'cluster replace-node worker-2 v1.37.3', 'cluster ff 60s']),
  ],
  'deep.m09.lab-node/lab': [
    step('cause', ['kubectl get nodes'], ['journalctl -u kubelet'], { look: 'journalctl -u kubelet' }),
    step('fixed', ['systemctl restart kubelet'], ["sed -i 's#containerd.socket#containerd.sock#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s']),
  ],
  'deep.m09.lab-upgrade/lab': [
    step('control-plane', ['kubeadm upgrade plan'], ['kubeadm upgrade apply v1.37.3 -y']),
    step('nodes', ['kubectl get nodes'], [...upgradeNodes(['worker-1', 'worker-2', 'cp-1'], 'v1.37.3'), 'cluster ff 30s']),
  ],
  'deep.m09.lab-etcd/lab': [
    step('restored', ['etcdutl snapshot status /var/backups/nightly.db -w table'], restoreLines('/var/backups/nightly.db', '/var/lib/etcd-restore', true)),
    step('healthy', ['kubectl get pod etcd-cp-1 -n kube-system'], ['systemctl restart kubelet', 'cluster ff 20s']),
  ],
  'deep.m09.lab-certs/lab': [
    step('access', ['kubeadm certs renew all'], [...RESTART_STATIC, NEW_CONFIG]),
  ],
  'deep.exam.m09/upgrade-finish': [
    step('upgrade', ['kubectl uncordon worker-1'], [...upgradeNodes(['worker-2', 'cp-1'], 'v1.37.3'), 'cluster ff 30s']),
  ],
  'deep.exam.m09/upgrade-older': [
    step('upgrade', ['kubeadm upgrade apply v1.36.7 -y'], [...upgradeNodes(['worker-1', 'worker-2', 'cp-1'], 'v1.36.7'), 'cluster ff 30s']),
  ],
  'deep.exam.m09/etcd-payments': [
    step('etcd', ['etcdutl snapshot status /root/backup/etcd-0300.db -w table'], [...restoreLines('/root/backup/etcd-0300.db', '/var/lib/etcd-from-backup', true), 'systemctl restart kubelet', 'cluster ff 20s']),
  ],
  'deep.exam.m09/etcd-config': [
    step('etcd', ['etcdutl snapshot status /var/backups/etcd-daily.db -w table'], [...restoreLines('/var/backups/etcd-daily.db', '/var/lib/etcd-restore', true), 'systemctl restart kubelet', 'cluster ff 20s']),
  ],
  'deep.exam.m09/certs-not-restarted': [
    step('certs', [NEW_CONFIG], [...RESTART_STATIC, NEW_CONFIG]),
  ],
  'deep.exam.m09/certs-old-kubeconfig': [
    step('certs', ['kubeadm certs check-expiration'], [NEW_CONFIG]),
  ],
  'deep.exam.m09/node-ca': [
    step('node', ['systemctl restart kubelet'], ["sed -i 's#ca.pem#ca.crt#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s']),
  ],
  'deep.exam.m09/node-static': [
    step('node', ['systemctl restart kubelet'], ["sed -i 's#staticPodPath: /etc/kubernetes/manifest$#staticPodPath: /etc/kubernetes/manifests#' /var/lib/kubelet/config.yaml", 'systemctl restart kubelet', 'cluster ff 30s']),
  ],
  'deep.exam.m09/tokens-forever': [
    step('tokens', ['kubeadm token delete k7x2qa'], ['kubeadm token delete p0m9n8']),
  ],
  'deep.exam.m09/tokens-named': [
    step('tokens', ['kubeadm token delete a1b2c3'], ['kubeadm token delete q1w2e3']),
  ],
};
