# Lab host

English · [Русский](README.ru.md)

The lab host is a network host written in TypeScript that plugs into `dt-switch` like any machine. It gives the real Linux machines of a browser lab the services they would find on a real network: an address to ping and route through, DHCP, DNS for the `.lab` zone, HTTP services, a package mirror and a Git server. Everything runs inside the tab with no internet behind it, so `curl`, `apk`, `git clone` and `git push` in the guest talk to code on the page. The cloud in the tab (`src/engine/cloud`) is built on it, and the v86, rv64 and kube-wasm engines connect their machines to it.

## What it can do

- `host.ts` — `LabHost` owns `10.0.0.1` on the default network and the gateway address of every cloud subnet (one interface per VLAN on a trunk port). It answers ARP and ping, routes between subnets of one network with an optional forwarding filter, serves UDP and TCP, and opens TCP connections to machines itself (the load balancer and webhooks use this).
- `dhcp.ts` — `DhcpServer` covers a subset of RFC 2131/2132: DISCOVER → OFFER, REQUEST → ACK or NAK, RELEASE and INFORM, with fixed leases (a VM's MAC → its address) and dynamic pools per VLAN.
- `dns.ts` — `DnsServer` is authoritative for `.lab` and the reverse zone of the lab networks over UDP (a subset of RFC 1035). Records come from a resolver callback, so names can be added at runtime. Names outside the lab get SERVFAIL, the way a resolver without an upstream answers.
- `tcp.ts` — `TcpConn`, a small TCP (a subset of RFC 9293) with passive and active open, a send queue that respects the peer's window, retransmission on timeout and an orderly close.
- `http.ts` — an incremental HTTP/1.1 parser (Content-Length, chunked, close-delimited, `Expect: 100-continue`), a server loop with keep-alive and pipelining (`serveHttp`), a client (`httpRequest`) and a virtual-host router (`HttpMux`) that matches by Host header or by the local address.
- `mirror.ts` — `mirror.lab`, a package mirror for installers. It serves only files that a `StaticSource` has: in the browser the page's own origin, in Node tests a directory.
- `git/` — `git.lab`, Git's smart HTTP protocol (v0/v1; a client asking for v2 falls back). `upload-pack` serves clone and fetch with `multi_ack_detailed` and `side-band-64k`; `receive-pack` takes pushes including thin packs and deltas, checks fast-forward and updates refs. Pushing to a repository that does not exist creates it. After every push, webhooks fire and in-page listeners run (the CI bridge).

Limits, as engineering facts: TCP has no window scaling, SACK or timestamps, because the host never offers them and the guest kernel then does not use them; out-of-order segments are dropped and re-acknowledged. The HTTP body limit is 64 MiB (`MAX_BODY`). The Git server writes objects and packs as stored (uncompressed) zlib, since compression is not worth it on a link inside one tab. The store of `git.lab` lives in memory and is filled again from a persistence backend (IndexedDB in the browser) on the next visit.

## How it works

Frames come in through `LabHost.input(frame)` and leave through the `output` callback; `attach(switch, portId = 'labhost')` wires both to an `L2Switch` from `../v86/switch.ts`. The class knows nothing about v86. Its MAC is `02:64:74:ff:00:01` (`LABHOST_MAC`).

- `wire.ts` holds the wire formats as pure functions over `Uint8Array`: Ethernet II with 802.1Q, ARP, IPv4, ICMP, UDP and TCP, plus address helpers (`ipToNum`, `parseCidr`, `inCidr`). IPv4 addresses are numbers and MACs are `aa:bb:cc:dd:ee:ff` strings, as in the switch.
- `LabHost.bindUdp(port, handler)` registers a UDP service; `DhcpServer` binds port 67 and `DnsServer` port 53 in their constructors.
- `LabHost.listen({ port, accept?, onConn })` accepts TCP connections; `serveHttp(host, port, handler)` runs the HTTP loop on top of it.
- `git/objects.ts` stores Git objects as Git does (SHA-1 of `<type> <size>\0<body>`, binary trees, text commits); `git/pack.ts` reads and writes packfile version 2 (`OFS_DELTA`, `REF_DELTA`, thin packs); `git/zlib.ts` is a synchronous inflate that reports how many input bytes it consumed, since a packfile is a row of zlib streams without lengths; `git/store.ts` keeps the bare repositories (`GitStore`, names matching `REPO_NAME`); `git/server.ts` is `GitServer` with its `handle` HTTP handler, `onPush` listeners and events.
- Every component reports what it does on an event bus (`on(listener)`), which is how lab pages show DHCP leases, DNS queries, HTTP requests and pushes.

In the cloud (`src/engine/cloud/lab.ts`) one `LabHost` carries `DhcpServer`, `DnsServer`, `GitServer` and an `HttpMux` that routes `api.cloud.lab`, `s3.cloud.lab`, `git.lab` and `mirror.lab`.

### How it plugs into the platform

This directory is a library, not a module: it has no `module.ts` and registers no widgets. Engines import it directly. The platform contracts are in [web/CONTRACTS.md](../../../CONTRACTS.md).

## Using it on its own

The lab host has no page of its own; it runs behind the real-Linux labs, whose sandbox page is https://damn.academy/#/sandbox/v86. The quickest way to see it is the multi-machine lab and the cloud lessons from `npm run dev` in `web/` (see [../v86/README.md](../v86/README.md) for the assets).

From code, the minimal rig is the one the tests use:

```ts
import { L2Switch } from '../v86/switch';
import { LabHost } from './host';
import { DhcpServer } from './dhcp';
import { DnsServer } from './dns';
import { HttpMux, serveHttp, text } from './http';
import { ipToNum } from './wire';

const sw = new L2Switch();
const host = new LabHost();
host.addInterface(1, ipToNum('10.0.0.1'), 24);   // VLAN 1, 10.0.0.1/24
host.attach(sw);                                  // now a port of the switch

const dhcp = new DhcpServer(host);
dhcp.setPool({ vlan: 1, from: ipToNum('10.0.0.100'), to: ipToNum('10.0.0.199'), prefix: 24,
  gateway: ipToNum('10.0.0.1'), dns: [ipToNum('10.0.0.1')], domain: 'lab' });

new DnsServer(host, (name) => (name === 'web.lab' ? [{ name, type: 'A', ttl: 60, value: '10.0.0.11' }] : []));

const mux = new HttpMux();
mux.add({ hosts: ['hello.lab'], handler: () => text(200, 'hello\n') });
serveHttp(host, 80, mux.handle);
```

Plug v86 machines into the same `sw` with `connectMachine` from `../v86/fabric.ts` (or use `V86Lab` with `switch: sw`). For `git.lab`, create `new GitServer(new GitStore())` (the store takes an optional `GitPersistence`) and route `git.lab` to its `handle`; `onPush(listener)` receives every push.

## Tests

- `tests/labhost-stack.test.ts` — the network stack over raw Ethernet frames through the real `L2Switch`: ARP, ping, VLANs on a trunk, DHCP, DNS, TCP and HTTP. A second `LabHost` plays the guest where a TCP client is needed, so both directions of the TCP code run against each other.
- `tests/labhost-git.test.ts` — `git.lab` against the real Git client of the computer: a small Node HTTP bridge hands requests to `GitServer.handle`, and `git clone`, `push` and `fetch` run for real. It is skipped when `git` is not installed; inflate and packs are also tested against Node's zlib.
- The cloud and CI built on it are covered by `tests/iac-cloudlab.test.ts`, `tests/terraform-provider-lab.test.ts` and the `tests/git-cicd-*.test.ts` files; on real machines by `V86_CLOUDLAB=1` (`tests/iac-cloudlab-v86.test.ts`), `V86_TF=1` (`tests/terraform-v86.test.ts`) and `V86_NETWORK=1` (`tests/v86-network-regression.test.ts`).

All of them except the env-gated ones run with `npm test` in `web/`.

## Contributing

The code lives in `web/src/engine/labhost`. Keep it independent of v86: frames in, frames out, clocks injectable through `Clock` for tests. Before sending a change, `npm run typecheck` and `npm test` must pass, and a change that affects guests should also be run with the real-emulator tests above. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
