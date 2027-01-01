// The network of module 19 (csintro): the weather station of module 2 sends
// its readings to a server in another country. Three subnets joined by two
// routers, built for the sim-net engine and registered as the preset
// `csintro-weather`, so a lesson names it in TerminalSetup.ext.net like the
// presets of the Networks block (engine/sim-net/presets.ts).
//
//   station 192.0.2.10 ── r1 ── 198.51.100.0/24 ── r2 ── server 203.0.113.10 (HTTP :80)
//        192.0.2.0/24     .1/.1                  .2/.1      ns 203.0.113.53 (DNS weather.example)
//
// Addresses come from the documentation ranges of RFC 5737 and the reserved
// name .example of RFC 2606. The options choose the host the terminal is on
// and plant one fault for the lessons and the exam.
//
// The preset is registered when this module loads, before any lesson of the
// course mounts a terminal; the engine's list of presets is a plain record.

import { PRESETS, type Built } from '../../../engine/sim-net/presets';
import type { TerminalSetup } from '../../../core/types';
import { COURSE_DATE, emptyNf, type DnsRR, type Host, type Route, type Service, type World } from '../../../engine/sim-net/world';
import type { Probe } from '../../../engine/sim-net/state';

export type WeatherFault =
  /** r1 does not know the server's subnet (lesson 19.2). */
  | 'r1-no-route'
  /** The station has no default route (exam). */
  | 'station-no-gw'
  /** The station's default route points at an address nobody has (exam). */
  | 'station-wrong-gw'
  /** r2 has no route back to the station's subnet (exam). */
  | 'r2-no-return'
  /** The web server program is stopped (exam). */
  | 'server-down';

export interface WeatherOpts {
  /** The host whose terminal the learner gets (default: the station). */
  local?: 'station' | 'r1' | 'r2';
  fault?: WeatherFault;
}

export const NET = {
  station: '192.0.2.10',
  r1a: '192.0.2.1',
  r1b: '198.51.100.1',
  r2a: '198.51.100.2',
  r2b: '203.0.113.1',
  server: '203.0.113.10',
  ns: '203.0.113.53',
  name: 'weather.example',
  body: 'station 7: +4.5 C, wind 3 m/s, rain 0 mm\n',
} as const;

const rr = (name: string, type: string, data: string, ttl = 300): DnsRR => ({ name, type, ttl, data });

export function weatherNet(o: WeatherOpts = {}): Built {
  const local = o.local ?? 'station';
  const w: World = { hosts: {}, segs: {}, clock: COURSE_DATE, capture: [], local, counter: 40 };
  let mac = 0x30;
  const seg = (id: string, latency: number, kind: 'lan' | 'wan' | 'core') => (w.segs[id] = { id, latency, kind });
  const host = (id: string, role: string, forward = false): Host => {
    const h: Host = { id, name: id, role, ifaces: [{ name: 'lo', mac: '00:00:00:00:00:00', addrs: ['127.0.0.1/8'], up: true, mtu: 65536 }], routes: [], neigh: [], ipForward: forward, nf: emptyNf(), conntrack: [], services: [], files: {} };
    w.hosts[id] = h;
    return h;
  };
  const nic = (h: Host, name: string, segId: string, addr: string) => {
    h.ifaces.push({ name, mac: `02:00:00:00:00:${(mac++).toString(16).padStart(2, '0')}`, addrs: [addr], up: true, mtu: 1500, seg: segId });
  };
  const route = (h: Host, dst: string, via: string, dev: string) => h.routes.push({ dst, via, dev, proto: 'static' } satisfies Route);
  const svc = (h: Host, s: Omit<Service, 'pid'>) => h.services.push({ pid: 400 + h.services.length * 37 + Object.keys(w.hosts).length * 5, ...s } as Service);

  seg('home', 0.3, 'lan');
  seg('transit', 14, 'core');
  seg('dc', 0.3, 'lan');

  const station = host('station', 'host');
  nic(station, 'eth0', 'home', `${NET.station}/24`);
  if (o.fault === 'station-wrong-gw') route(station, 'default', '192.0.2.254', 'eth0');
  else if (o.fault !== 'station-no-gw') route(station, 'default', NET.r1a, 'eth0');

  const r1 = host('r1', 'router', true);
  nic(r1, 'eth0', 'home', `${NET.r1a}/24`);
  nic(r1, 'eth1', 'transit', `${NET.r1b}/24`);
  if (o.fault !== 'r1-no-route') route(r1, '203.0.113.0/24', NET.r2a, 'eth1');

  const r2 = host('r2', 'router', true);
  nic(r2, 'eth0', 'transit', `${NET.r2a}/24`);
  nic(r2, 'eth1', 'dc', `${NET.r2b}/24`);
  if (o.fault !== 'r2-no-return') route(r2, '192.0.2.0/24', NET.r1b, 'eth0');

  const server = host('server', 'web');
  nic(server, 'eth0', 'dc', `${NET.server}/24`);
  route(server, 'default', NET.r2b, 'eth0');
  svc(server, {
    proto: 'tcp', port: 80, bind: '0.0.0.0', proc: 'nginx', kind: 'http',
    ...(o.fault === 'server-down' ? { down: true } : {}),
    http: { server: 'nginx/1.26.3', routes: { '/': { status: 200, body: NET.body }, '/today': { status: 200, body: NET.body } } },
  });

  const ns = host('ns', 'dns-auth');
  nic(ns, 'eth0', 'dc', `${NET.ns}/24`);
  route(ns, 'default', NET.r2b, 'eth0');
  svc(ns, {
    proto: 'udp', port: 53, bind: '0.0.0.0', proc: 'nsd', kind: 'dns',
    dns: { mode: 'auth', zones: [{ origin: 'weather.example.', negTtl: 300, records: [rr('weather.example.', 'SOA', 'ns.weather.example. hostmaster.weather.example. 2026123101 7200 3600 1209600 300', 3600), rr('weather.example.', 'NS', 'ns.weather.example.', 86400), rr('ns.weather.example.', 'A', NET.ns), rr('weather.example.', 'A', NET.server)] }] },
  });

  const self = w.hosts[local];
  return {
    world: w,
    files: {
      '/etc/hosts': `127.0.0.1\tlocalhost\n127.0.1.1\t${self.name}\n`,
      '/etc/resolv.conf': `nameserver ${NET.ns}\n`,
    },
  };
}

PRESETS['csintro-weather'] = weatherNet as (o: never) => Built;

/** A terminal on the weather network. */
export function weatherLab(opts: WeatherOpts = {}, probes: Probe[] = []): TerminalSetup {
  return { user: 'root', hostname: opts.local ?? 'station', ext: { net: { preset: 'csintro-weather', opts, probes } } };
}

/** The probes the checks of module 19 read: can the station reach the server, and does the page open. */
export const PROBE_PING: Probe = { id: 'ping', kind: 'icmp', from: 'station', to: NET.server, count: 3 };
export const PROBE_WEB: Probe = { id: 'web', kind: 'http', from: 'station', to: `http://${NET.server}/` };
