// The "outside" of a browser lab: the machines have no internet, so a lab
// that needs a host beyond its own machines (NAT out of a container network,
// curl to "a server on the internet") gets this one. It owns 10.0.0.1 on the
// lab network, answers ARP and ping, and serves HTTP on port 80 with a short
// text that names the address the request came from, so the learner sees
// whether NAT rewrote it.
//
//   curl -s http://10.0.0.1/      → hello from outside, you came from 10.0.0.11

import type { L2Switch } from '../v86/switch';
import { LabHost } from './host';
import { serveHttp, text } from './http';
import { ipToNum } from './wire';

export const OUTSIDE_ADDRESS = '10.0.0.1';

/** The body of the outside host's HTTP answer for a client address. */
export const outsideBody = (remote: string) => `hello from outside, you came from ${remote}\n`;

/** Plug the outside host into a lab's switch (access VLAN 1, 10.0.0.1/24); returns the unplug function. */
export function attachOutside(sw: L2Switch, o: { address?: string; prefix?: number } = {}): () => void {
  const host = new LabHost();
  host.addInterface(1, ipToNum(o.address ?? OUTSIDE_ADDRESS), o.prefix ?? 24);
  const stop = serveHttp(host, 80, (req) => text(200, outsideBody(req.remote.ip)));
  const detach = host.attach(sw, 'outside');
  return () => {
    stop();
    detach();
  };
}
