import { L2Switch } from '../v86/switch';
import { LabHost } from '../labhost/host';
import { DhcpServer } from '../labhost/dhcp';
import { DnsServer } from '../labhost/dns';
import { serveHttp } from '../labhost/http';
import { mirrorHandler, type StaticSource } from '../labhost/mirror';
import { registryHandler, type RegistryEvent } from '../labhost/registry';
import { ipToNum } from '../labhost/wire';

/** The same isolated Ethernet services in Chromium and the native runner.
 * Sources must be local assets: this network has no upstream or Internet NAT.
 * With a registry source, HTTP requests for /v2/ (registry.lab, the node's
 * containerd mirror) are answered from it; everything else from the mirror. */
export function createRV64Network(source: StaticSource, network = new L2Switch(),
  registry?: { source: StaticSource; onServe?: (e: RegistryEvent) => void }) {
  const host = new LabHost();
  const gateway = ipToNum('10.0.0.1');
  host.addInterface(1, gateway, 24);
  const dhcp = new DhcpServer(host);
  dhcp.setPool({ vlan: 1, from: ipToNum('10.0.0.10'), to: ipToNum('10.0.0.99'),
    prefix: 24, gateway, dns: [gateway], domain: 'lab' });
  const dns = new DnsServer(host, name => ['mirror.lab', 'registry.lab', 'gateway.lab'].includes(name)
    ? [{ name, type: 'A', ttl: 60, value: '10.0.0.1' }] : []);
  const mirror = mirrorHandler(source);
  const images = registry && registryHandler(registry.source, registry.onServe);
  const stopHttp = serveHttp(host, 80, (req) => images && /^\/v2(\/|$)/.test(req.path) ? images(req) : mirror(req));
  const detach = host.attach(network, 'rv64-labhost');
  return { network, host, dhcp, dns, dispose() { stopHttp(); detach(); } };
}
