// Primary sources of module 5: the Kubernetes documentation (English and
// Russian where it exists), the CNI specification, the Gateway API site,
// MetalLB, CoreDNS and the Linux manual pages.

import type { SourceLink } from '../../../core/types';

const k8s = (path: string, title: string): SourceLink => ({ title: `${title} — Kubernetes`, url: `https://kubernetes.io/docs/${path}` });
const k8sRu = (path: string, title: string): SourceLink => ({ title: `${title} — Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });

export const N = {
  networking: k8s('concepts/services-networking/', 'Services, Load Balancing, and Networking'),
  networkingRu: k8sRu('concepts/cluster-administration/networking/', 'Сетевое взаимодействие в кластере'),
  networkPlugins: k8s('concepts/extend-kubernetes/compute-storage-net/network-plugins/', 'Network Plugins'),
  cniSpec: { title: 'CNI Specification', url: 'https://www.cni.dev/docs/spec/' },
  cniBridge: { title: 'bridge plugin — CNI', url: 'https://www.cni.dev/plugins/current/main/bridge/' },
  hostLocal: { title: 'host-local IP address management plugin — CNI', url: 'https://www.cni.dev/plugins/current/ipam/host-local/' },
  flannelBackends: { title: 'Backends — flannel', url: 'https://github.com/flannel-io/flannel/blob/master/Documentation/backends.md' },
  vxlanRfc: { title: 'RFC 7348: Virtual eXtensible Local Area Network (VXLAN)', url: 'https://www.rfc-editor.org/rfc/rfc7348' },
  ipLink: { title: 'ip-link(8) — Linux manual page', url: 'https://man7.org/linux/man-pages/man8/ip-link.8.html' },
  service: k8s('concepts/services-networking/service/', 'Service'),
  serviceRu: k8sRu('concepts/services-networking/service/', 'Service'),
  endpointSlices: k8s('concepts/services-networking/endpoint-slices/', 'EndpointSlices'),
  virtualIps: k8s('reference/networking/virtual-ips/', 'Virtual IPs and Service Proxies'),
  iptablesExt: { title: 'iptables-extensions(8) — Linux manual page', url: 'https://man7.org/linux/man-pages/man8/iptables-extensions.8.html' },
  networkPrereq: k8s('setup/production-environment/container-runtimes/#network-configuration', 'Container Runtimes: network configuration'),
  metallb: { title: 'MetalLB — Concepts', url: 'https://metallb.io/concepts/' },
  dns: k8s('concepts/services-networking/dns-pod-service/', 'DNS for Services and Pods'),
  dnsRu: k8sRu('concepts/services-networking/dns-pod-service/', 'DNS для сервисов и подов'),
  coredns: { title: 'kubernetes plugin — CoreDNS', url: 'https://coredns.io/plugins/kubernetes/' },
  resolvConf: { title: 'resolv.conf(5) — Linux manual page', url: 'https://man7.org/linux/man-pages/man5/resolv.conf.5.html' },
  netpol: k8s('concepts/services-networking/network-policies/', 'Network Policies'),
  netpolRu: k8sRu('concepts/services-networking/network-policies/', 'Сетевые политики'),
  ingress: k8s('concepts/services-networking/ingress/', 'Ingress'),
  gateway: k8s('concepts/services-networking/gateway/', 'Gateway API'),
  gatewayApi: { title: 'Gateway API — API Overview', url: 'https://gateway-api.sigs.k8s.io/concepts/api-overview/' },
  gatewayRoles: { title: 'Gateway API — Roles and personas', url: 'https://gateway-api.sigs.k8s.io/concepts/roles-and-personas/' },
};
