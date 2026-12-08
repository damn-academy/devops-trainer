// Certificates of a kubeadm cluster in the simulator (module 9 of
// Kubernetes Deep Dive). Nothing here is real cryptography: a certificate is
// a record (subject, issuer, validity, SAN) kept with the node's state, and
// the PEM file on disk carries only its serial, so `cp` and `mv` keep it
// and `openssl x509` finds the record by it. The names, paths, subjects and
// lifetimes are those of kubeadm v1.36/v1.37 (deep/module-09/real/).

import { hex, sha256 } from '../util';

export const DAY = 86_400_000;
export const YEAR = 365 * DAY;

export interface Cert {
  /** kubeadm's name: apiserver, etcd-server, admin.conf…; kubelet-client:<node> for kubelet certificates. */
  name: string;
  /** Where the certificate lives: a .crt file, a kubeconfig or the kubelet's pem. */
  path: string;
  cn: string;
  o: string[];
  issuer: 'ca' | 'etcd-ca' | 'front-proxy-ca' | 'self';
  notBefore: number;
  notAfter: number;
  serial: string;
  san?: string[];
  ca?: boolean;
  /** The issuer's CN when it is not one of the cluster's authorities (the kubelet's self-signed CA). */
  issuerCn?: string;
}

/** The leaf certificates kubeadm issues and renews, in the order `kubeadm certs check-expiration` prints them. */
export const LEAVES: { name: string; path: string; cn: string; o?: string[]; issuer: Cert['issuer']; san?: string[] }[] = [
  { name: 'admin.conf', path: '/etc/kubernetes/admin.conf', cn: 'kubernetes-admin', o: ['kubeadm:cluster-admins'], issuer: 'ca' },
  {
    name: 'apiserver',
    path: '/etc/kubernetes/pki/apiserver.crt',
    cn: 'kube-apiserver',
    issuer: 'ca',
    san: ['DNS:cp-1', 'DNS:kubernetes', 'DNS:kubernetes.default', 'DNS:kubernetes.default.svc', 'DNS:kubernetes.default.svc.cluster.local', 'IP Address:10.96.0.1', 'IP Address:192.168.56.11', 'IP Address:127.0.0.1'],
  },
  { name: 'apiserver-etcd-client', path: '/etc/kubernetes/pki/apiserver-etcd-client.crt', cn: 'kube-apiserver-etcd-client', issuer: 'etcd-ca' },
  { name: 'apiserver-kubelet-client', path: '/etc/kubernetes/pki/apiserver-kubelet-client.crt', cn: 'kube-apiserver-kubelet-client', o: ['kubeadm:cluster-admins'], issuer: 'ca' },
  { name: 'controller-manager.conf', path: '/etc/kubernetes/controller-manager.conf', cn: 'system:kube-controller-manager', issuer: 'ca' },
  { name: 'etcd-healthcheck-client', path: '/etc/kubernetes/pki/etcd/healthcheck-client.crt', cn: 'kube-etcd-healthcheck-client', issuer: 'etcd-ca' },
  { name: 'etcd-peer', path: '/etc/kubernetes/pki/etcd/peer.crt', cn: 'cp-1', issuer: 'etcd-ca', san: ['DNS:cp-1', 'DNS:localhost', 'IP Address:192.168.56.11', 'IP Address:127.0.0.1', 'IP Address:0:0:0:0:0:0:0:1'] },
  { name: 'etcd-server', path: '/etc/kubernetes/pki/etcd/server.crt', cn: 'cp-1', issuer: 'etcd-ca', san: ['DNS:cp-1', 'DNS:localhost', 'IP Address:192.168.56.11', 'IP Address:127.0.0.1', 'IP Address:0:0:0:0:0:0:0:1'] },
  { name: 'front-proxy-client', path: '/etc/kubernetes/pki/front-proxy-client.crt', cn: 'front-proxy-client', issuer: 'front-proxy-ca' },
  { name: 'scheduler.conf', path: '/etc/kubernetes/scheduler.conf', cn: 'system:kube-scheduler', issuer: 'ca' },
  { name: 'super-admin.conf', path: '/etc/kubernetes/super-admin.conf', cn: 'kubernetes-super-admin', o: ['system:masters'], issuer: 'ca' },
];

export const AUTHORITIES: { name: Cert['issuer']; path: string; cn: string }[] = [
  { name: 'ca', path: '/etc/kubernetes/pki/ca.crt', cn: 'kubernetes' },
  { name: 'etcd-ca', path: '/etc/kubernetes/pki/etcd/ca.crt', cn: 'etcd-ca' },
  { name: 'front-proxy-ca', path: '/etc/kubernetes/pki/front-proxy-ca.crt', cn: 'front-proxy-ca' },
];

export const serialOf = (seed: string) => hex(sha256(`serial:${seed}`)).slice(0, 16);

const wrap = (b64: string) => b64.match(/.{1,64}/g)!.join('\n');
const b64 = (s: string) => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'));
const unb64 = (s: string) => (typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'));

/** The PEM text of a certificate: a body that names the serial, padded to look like DER. */
export function pem(c: Cert): string {
  const body = `0\x82\x03kube-lite-x509 serial=${c.serial} cn=${c.cn} ` + hex(sha256(c.serial + c.cn)).repeat(6);
  return `-----BEGIN CERTIFICATE-----\n${wrap(b64(body))}\n-----END CERTIFICATE-----\n`;
}

export function keyPem(c: Cert): string {
  const body = `0\x82\x04kube-lite-key serial=${c.serial} ` + hex(sha256('key' + c.serial)).repeat(10);
  return `-----BEGIN RSA PRIVATE KEY-----\n${wrap(b64(body))}\n-----END RSA PRIVATE KEY-----\n`;
}

/** The serial a PEM text (or the base64 of one, as in a kubeconfig) names, or ''. */
export function serialIn(text: string): string {
  const find = (s: string) => /kube-lite-x509 serial=([0-9a-f]+)/.exec(s)?.[1] ?? '';
  const direct = (t: string) => {
    const m = /-----BEGIN CERTIFICATE-----\s*([A-Za-z0-9+/=\s]+?)\s*-----END CERTIFICATE-----/.exec(t);
    if (!m) return '';
    try {
      return find(unb64(m[1].replace(/\s+/g, '')));
    } catch {
      return '';
    }
  };
  const d = direct(text);
  if (d) return d;
  try {
    return direct(unb64(text.replace(/\s+/g, '')));
  } catch {
    return '';
  }
}

/** The common name a certificate of this engine names, or ''. */
export function cnIn(text: string): string {
  const m = /-----BEGIN CERTIFICATE-----\s*([A-Za-z0-9+/=\s]+?)\s*-----END CERTIFICATE-----/.exec(text);
  if (!m) return '';
  try {
    return / cn=(\S+) /.exec(unb64(m[1].replace(/\s+/g, '')))?.[1] ?? '';
  } catch {
    return '';
  }
}

export const b64pem = (text: string) => b64(text);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/** openssl's date: `Nov 18 09:00:30 2027 GMT`. */
export function opensslDate(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, ' ')} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())} ${d.getUTCFullYear()} GMT`;
}

/** kubeadm's date: `Nov 18, 2027 09:00 UTC`. */
export function kubeadmDate(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${two(d.getUTCDate())}, ${d.getUTCFullYear()} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}

/** k8s.io/apimachinery duration.ShortHumanDuration, as kubeadm prints the residual time. */
export function shortHuman(ms: number): string {
  if (ms < -1000) return '<invalid>';
  const s = Math.floor(ms / 1000);
  if (s < 0) return '0s';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h`;
  if (h < 24 * 365 * 2) return `${Math.floor(h / 24)}d`;
  if (h < 24 * 365 * 8) return `${Math.floor(h / 24 / 365)}y`;
  return `${Math.floor(h / 24 / 365)}y`;
}

/** The subject as openssl 3 prints it: `subject=O=system:nodes, CN=system:node:cp-1`. */
export const subject = (c: { cn: string; o?: string[] }) => [...(c.o ?? []).map((o) => `O=${o}`), `CN=${c.cn}`].join(', ');
