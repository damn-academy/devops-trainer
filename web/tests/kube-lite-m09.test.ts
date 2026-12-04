// Module 9 of Kubernetes Deep Dive: the control-plane node of a kubeadm
// cluster in the simulator (engine/kube-lite/nodeops). Every scenario the
// lessons and the exam use runs here end to end: bootstrap tokens, reading
// certificates, a year without renewal, an etcd snapshot and restore, a
// kubeadm upgrade and the version skew rules.

import { describe, expect, it } from 'vitest';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import { FILE_COMMANDS } from '../src/engine/terminal/commands/files';
import { TEXT_COMMANDS } from '../src/engine/terminal/commands/text';
import kubeModule from '../src/engine/kube-lite/module';
import { k8sState } from '../src/engine/kube-lite/state';
import { nodeOps } from '../src/engine/kube-lite/nodeops/state';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, ...FILE_COMMANDS, ...TEXT_COMMANDS, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));
registry.facts.push(...(kubeModule.facts ?? []));

const node = (nodeops: Record<string, unknown> = {}, k8s: Record<string, unknown> = {}) =>
  createSimMachine({ hostname: 'cp-1', user: 'root', cwd: '/root', ext: { k8s: { kubeadmVersion: 'v1.36.7', controlPlaneTaint: true, ...k8s }, nodeops: { version: 'v1.36.7', ...nodeops } } }, { registry });

const ETCD = '--endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key';

describe('kubeadm node in the simulator', () => {
  it('has the files and the programs of a kubeadm control-plane node', async () => {
    const m = await node();
    const ls = await m.exec('ls /etc/kubernetes/manifests');
    expect(ls.out).toContain('kube-apiserver.yaml');
    expect(ls.out).toContain('etcd.yaml');
    const nodes = await m.exec('kubectl get nodes');
    expect(nodes.exit).toBe(0);
    expect(nodes.out).toMatch(/cp-1\s+Ready\s+control-plane\s+\S+\s+v1\.36\.7/);
    expect((await m.exec('kubectl version')).out).toContain('Server Version: v1.36.7');
    const subj = await m.exec('openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject');
    expect(subj.out).toBe('subject=O=system:nodes, CN=system:node:cp-1\n');
    const pods = await m.exec('kubectl get pods -n kube-system');
    expect(pods.out).toContain('kube-apiserver-cp-1');
    expect(pods.out).toContain('etcd-cp-1');
  });

  it('creates and lists bootstrap tokens', async () => {
    const m = await node();
    const join = await m.exec('kubeadm token create --ttl 2h --print-join-command');
    expect(join.exit).toBe(0);
    expect(join.out).toMatch(/^kubeadm join 192\.168\.56\.11:6443 --token [a-z0-9]{6}\.[a-z0-9]{16} --discovery-token-ca-cert-hash sha256:[0-9a-f]{64} \n$/);
    const list = await m.exec('kubeadm token list');
    expect(list.out).toMatch(/TOKEN\s+TTL\s+EXPIRES/);
    expect(list.out).toMatch(/\s1h\s/);
    expect((await m.exec('kubectl get secrets -n kube-system')).out).toMatch(/bootstrap-token-[a-z0-9]{6}\s+bootstrap\.kubernetes\.io\/token/);
  });

  it('a year without renewal: x509 errors, renew, restart, new admin.conf', async () => {
    const m = await node({ age: 300 });
    expect((await m.exec('kubeadm certs check-expiration')).out).toMatch(/apiserver\s+\S+ \d\d, \d{4} \d\d:\d\d UTC\s+64d\s+ca\s+no/);
    await m.exec('cluster ff 70d');
    const broken = await m.exec('kubectl get nodes');
    expect(broken.exit).toBe(1);
    expect(broken.out).toContain('x509: certificate has expired or is not yet valid');
    expect((await m.exec('kubeadm certs renew all')).out).toContain('Done renewing certificates');
    // The API server still serves the certificate it loaded.
    expect((await m.exec('kubectl get nodes')).exit).toBe(1);
    await m.exec('mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/');
    const down = await m.exec('kubectl get nodes');
    expect(down.out).toContain('was refused');
    await m.exec('mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/');
    const old = await m.exec('kubectl get nodes');
    expect(old.out).toContain('You must be logged in to the server');
    await m.exec('cp /etc/kubernetes/admin.conf /root/.kube/config');
    const ok = await m.exec('kubectl get nodes');
    expect(ok.exit).toBe(0);
    expect(ok.out).toMatch(/worker-1\s+Ready/);
  });

  it('restores etcd from a snapshot into a new data directory', async () => {
    const m = await node();
    await m.exec('kubectl create namespace shop');
    await m.exec('kubectl create deployment web --image=nginx:1.27 --replicas=2 -n shop');
    await m.exec('cluster ff 30s');
    const save = await m.exec(`etcdctl ${ETCD} snapshot save /var/backups/etcd.db`);
    expect(save.out).toContain('Snapshot saved at /var/backups/etcd.db');
    expect((await m.exec('etcdutl snapshot status /var/backups/etcd.db -w table')).out).toContain('TOTAL KEYS');
    await m.exec('kubectl delete namespace shop');
    await m.exec('cluster ff 30s');
    expect((await m.exec('kubectl get deploy -n shop')).out).not.toContain('web');
    const restore = await m.exec('etcdutl snapshot restore /var/backups/etcd.db --data-dir /var/lib/etcd-restore');
    expect(restore.out).toContain('restored snapshot');
    await m.exec('mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/');
    await m.exec("sed -i 's#path: /var/lib/etcd$#path: /var/lib/etcd-restore#' /etc/kubernetes/manifests/etcd.yaml");
    await m.exec('mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/');
    await m.exec('cluster ff 30s');
    const back = await m.exec('kubectl get deploy -n shop');
    expect(back.exit).toBe(0);
    expect(back.out).toMatch(/web\s+2\/2/);
    expect(nodeOps(m)!.dataDir).toBe('/var/lib/etcd-restore');
  });

  it('etcdctl without certificates times out', async () => {
    const m = await node();
    const r = await m.exec('etcdctl member list');
    expect(r.exit).toBe(1);
    expect(r.out).toContain('context deadline exceeded');
    expect((await m.exec(`etcdctl ${ETCD} member list -w table`)).out).toContain('IS LEARNER');
  });

  it('upgrades the control plane, then a worker, keeping the skew rules', async () => {
    const m = await node({ kubeadm: 'v1.37.3' });
    const plan = await m.exec('kubeadm upgrade plan');
    expect(plan.out).toContain('kubeadm upgrade apply v1.37.3');
    expect((await m.exec('kubeadm upgrade apply v1.37.3')).exit).toBe(1);
    const apply = await m.exec('kubeadm upgrade apply v1.37.3 -y');
    expect(apply.out).toContain('[upgrade] SUCCESS!');
    expect((await m.exec('kubectl version')).out).toContain('Server Version: v1.37.3');
    expect((await m.exec('kubectl get nodes')).out).toMatch(/worker-1\s+Ready\s+<none>\s+\S+\s+v1\.36\.7/);
    const c = k8sState(m).cluster!;
    expect(c.components.apiserver).toBe(true);
  });

  it('upgrades a worker after a drain, and counts pods lost without one', async () => {
    const m = await node({ kubeadm: 'v1.37.3' });
    await m.exec('kubectl create deployment web --image=nginx:1.27 --replicas=4');
    await m.exec('cluster ff 30s');
    const early = await m.exec('cluster upgrade-node worker-1 v1.37.3');
    expect(early.exit).toBe(1);
    expect(early.out).toContain('would be newer than kube-apiserver v1.36.7');
    expect((await m.exec('kubeadm upgrade apply v1.37.3 -y')).exit).toBe(0);
    expect((await m.exec('kubectl drain worker-1 --ignore-daemonsets')).exit).toBe(0);
    await m.exec('cluster ff 30s');
    const up = await m.exec('cluster upgrade-node worker-1 v1.37.3');
    expect(up.exit).toBe(0);
    expect(up.out).not.toContain('went down');
    await m.exec('kubectl uncordon worker-1');
    expect((await m.exec('kubectl get nodes')).out).toMatch(/worker-1\s+Ready\s+<none>\s+\S+\s+v1\.37\.3/);
    const rough = await m.exec('cluster upgrade-node worker-2 v1.37.3');
    expect(rough.out).toContain('went down with it');
    const facts = await m.facts();
    expect((facts as any).node.abrupt).toEqual(['worker-2']);
  });

  it('runs the kubelet of cp-1 as a systemd service that reads its configuration', async () => {
    const m = await node();
    expect((await m.exec('systemctl status kubelet')).out).toContain('Active: active (running)');
    await m.exec('systemctl stop kubelet');
    await m.exec('cluster ff 60s');
    expect((await m.exec('kubectl get nodes')).out).toMatch(/cp-1\s+NotReady/);
    // The static pods keep running without the kubelet.
    expect((await m.exec('kubectl get pods -n kube-system')).out).toContain('kube-apiserver-cp-1');
    await m.exec("sed -i 's#containerd/containerd.sock#containerd/containerd.socket#' /var/lib/kubelet/config.yaml");
    await m.exec('systemctl start kubelet');
    const st = await m.exec('systemctl status kubelet');
    expect(st.out).toContain('activating (auto-restart)');
    expect((await m.exec('journalctl -u kubelet -n 5')).out).toContain('validate CRI v1 runtime API for endpoint \\"unix:///var/run/containerd/containerd.socket\\"');
    await m.exec("sed -i 's#containerd/containerd.socket#containerd/containerd.sock#' /var/lib/kubelet/config.yaml");
    await m.exec('systemctl restart kubelet');
    await m.exec('cluster ff 20s');
    expect((await m.exec('kubectl get nodes')).out).toMatch(/cp-1\s+Ready/);
  });

  it('starts a scenario with a broken kubelet configuration', async () => {
    const m = await node({ kubeletConfig: 'apiVersion: kubelet.config.k8s.io/v1beta1\nkind: KubeletConfiguration\nstaticPodPath: /etc/kubernetes/manifests\nauthentication:\n  x509:\n    clientCAFile: /etc/kubernetes/pki/ca.pem\n' });
    expect((await m.exec('kubectl get nodes')).out).toMatch(/cp-1\s+NotReady/);
    expect((await m.exec('journalctl -u kubelet')).out).toContain('unable to load client CA file /etc/kubernetes/pki/ca.pem');
  });

  it('refuses to skip a minor version', async () => {
    const m = await node({ version: 'v1.35.11', kubeadm: 'v1.37.3' }, { kubeadmVersion: 'v1.35.11' });
    const r = await m.exec('kubeadm upgrade apply v1.37.3 -y');
    expect(r.exit).toBe(1);
    expect(r.out).toContain('kubeadm can upgrade only 1 minor version at a time');
  });
});
