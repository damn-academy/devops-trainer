# sim-net: the netlab network simulator

English · [Русский](README.ru.md)

sim-net, called netlab in the course, is a small deterministic network model that runs in the browser. It joins hosts with interfaces, routing tables, ARP caches, netfilter and conntrack through simulated switches and cables, and walks every packet hop by hop the way the Linux kernel would. The network commands a learner types in the simulated Linux machine of the [terminal engine](../terminal/README.md) (`ip`, `ss`, `ping`, `curl`, `dig`, `tcpdump`, `iptables` and others) work on this model, and the checks of the networks block read its state as facts. sim-net exists so that routing, NAT, DNS, TCP, HTTP and TLS can be taught and debugged in the browser with the real commands and their real messages.

## What it can do

- **Packets through the kernel path.** A packet goes through PREROUTING (DNAT or the reverse of a translation), the routing decision, INPUT or FORWARD, OUTPUT, POSTROUTING (SNAT or MASQUERADE), ARP for the next hop and the wire. Hosts have interfaces, routes with longest-prefix match, neighbour tables, netfilter with the `filter` and `nat` tables, and conntrack.
- **Simulated time.** Time is counted in milliseconds since the course date, so a 127-second SYN timeout "passes" at once and every run is reproducible. Packet delay includes serialization at `Segment.bandwidthMbps` (100 by default).
- **DNS** (`dns.ts`): authoritative servers answer from zones, a recursive resolver walks root, TLD and authoritative servers and caches by TTL, a forwarder (the home router) passes questions up, and a host's stub resolver reads `/etc/hosts` and `/etc/resolv.conf` with `search` and `ndots`. Every question is a real UDP exchange through the network model, so a firewall, a missing route or a dead server breaks name resolution the way it would on Linux.
- **HTTP and an nginx reverse proxy** (`http.ts`): applications answer by route with a delay, and nginx follows the real defaults: `proxy_connect_timeout` and `proxy_read_timeout` of 60 s, `proxy_next_upstream error timeout`, `max_fails=1`, `fail_timeout=10s`, no retry of a non-idempotent request and one `error.log` line per failed attempt. TLS certificates are checked by the rules curl applies (name, dates, trust chain); certificates are records, and there is no cryptography.
- **Commands** with the output and error messages of the Debian 13 tools: `ip` (iproute2), `arp` (net-tools), `ss`, `sysctl` (`cmd-ip.ts`); `ping` (iputils-ping 20240905), `traceroute` (2.1), `nc` (netcat-openbsd) and `curl` (8.14) in `cmd-probe.ts`; `dig`, `nslookup` and `host` in `cmd-dns.ts`, where `dig` asks a server directly, ignores `/etc/hosts`, prints every section and with `+trace` walks the hierarchy from the root; `tcpdump` with pcap-style filters, `iptables`, `iptables-save`, `dhcpcd` and `nginx` in `cmd-tools.ts`. The versions reported are `nginx/1.26.3` and curl `8.14.1` (`NGINX_VERSION` and `CURL_VERSION` in `http.ts`).
- **Lab topologies** (`presets.ts`): `home`, `two-subnets`, `chain`, `lan`, `tcp`, `nat`, `proxy` and `office`, each with options. Addresses come from the documentation ranges (RFC 5737: `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`; RFC 2544 `198.18.0.0/15` for backbone links), private ranges (RFC 1918), the CGNAT range (RFC 6598) and the reserved TLD `.example` (RFC 2606), so nothing collides with real networks. The one exception is `a.root-servers.net`, whose real address (`198.41.0.4`) is used on purpose.
- **Probes for checks** (`probe.ts`): a lab declares ICMP, TCP, HTTP or DNS probes from a given host. The collector runs each probe on a copy of the world, so checking never changes the learner's network and never writes the local host's logs, and it reports the `stage` where a failed probe stopped.
- **IPv4 arithmetic** (`ip.ts`): parsing, prefixes, subnets and longest-prefix match as pure functions, also used by the subnet calculator widget of the networks block.

### Command behavior

- `nc` accepts numeric ports, comma-separated lists, and inclusive ranges. A
  scan succeeds when at least one port connects; invalid ports fail before traffic.
- `ssh` follows the simulated network and its TCP/firewall rules. Network presets
  model preauthorized `root` and `learner` accounts; localhost keeps the Linux
  simulator's key checks. Remote commands and interactive sessions use the remote
  host's files, and `exit` returns locally. Reset closes the session. Use v86 for
  full SSH authentication semantics.
- `nginx -s reload` and `systemctl reload nginx` load the same validated config.
- Packet delay includes serialization at `Segment.bandwidthMbps` (default 100).
  This is a deterministic network model, not a CPU benchmark. Shell `time` reports
  simulated elapsed time; CPU accounting is zero.
- `sysctl net.ipv4.ip_forward` and `/proc/sys/net/ipv4/ip_forward` share a value.
  `iptables -v` shows rule and filter-policy counters; `iptables-save -c` exports
  them and `iptables -Z` resets them.
- `dhcpcd -T` probes without configuring the interface, `-U` dumps the stored
  lease, and `ip addr` shows its remaining lifetime. The home preset includes
  `https://selfsigned.example/` for certificate validation exercises.

### Limits

sim-net models IPv4 with TCP, UDP and ICMP; the protocols above them are DNS, HTTP and a record-based TLS check. It is a deterministic model, not a packet-accurate emulator and not a benchmark. A command the lab topology does not support answers through `notSimulated` in `cmd-util.ts` instead of pretending. SSH authentication is modelled only on the local machine (see above); full SSH and real network stacks are available on the v86 machine.

## How it works

- `world.ts` is the network itself: hosts, interfaces, routes, netfilter, conntrack, segments and the packet walk. It is pure TypeScript without the DOM, used by the commands, the facts provider and the tests.
- `state.ts` attaches a `NetState` to a simulated machine (`machine.ext('net')`). It is `Snapshotable`, so "reset this screen" and saved sessions bring the whole network back. Files of the local host live in the machine's VFS and are reached through `FileIo`.
- `presets.ts` builds a world from a preset name and options and returns the files of the local host (`/etc/hosts`, `/etc/resolv.conf`, the nginx config).
- `dns.ts`, `http.ts` and `ip.ts` hold the DNS, HTTP/nginx/TLS and address models.
- `cmd-ip.ts`, `cmd-probe.ts`, `cmd-dns.ts`, `cmd-tools.ts` and `cmd-util.ts` are the commands and their helpers.
- `probe.ts` runs the probes declared by a lab.
- `ssh.ts` implements `remoteSsh`, which the terminal engine's `ssh` (`src/engine/terminal/commands/system.ts`) calls for hosts of the network lab; it opens a separate simulated machine for the remote host.
- `module.ts` registers the commands, the `net` setup hook and two fact scopes.

The terminal engine's `bridge.ts` publishes programs that listen on the simulated machine (`web-demo`, `nginx` from apt, `sshd`) as services of the local host right before a network command runs, so `curl localhost:8080` reaches a program started in a Linux lesson.

### Setup and facts

`TerminalSetup.ext.net` (`NetSetup` in `module.ts`):

```ts
{ preset: string; opts?: Record<string, unknown>; probes?: Probe[]; prime?: { from?: string; icmp: string; count?: number }[] }
```

`preset` and `opts` choose the topology, `probes` declares what the `reach` facts try, and `prime` sends ICMP traffic on the live world right after setup, so that `tcpdump` and `ip neigh` have something to show. The hook also writes `/proc/sys/net/ipv4/ip_forward` and, on a host that runs nginx, puts the `nginx` binary on `PATH`.

The fact scopes:

- `net`: the local host as `ip`, `ss`, `iptables -S` and `sysctl` would report it, with interfaces, addresses, routes, neighbours, listening sockets, the `filter` and `nat` rules, `net.ipv4.ip_forward` and the conntrack entry count.
- `reach`: the results of the declared probes (`sent`, `received`, `connected`, `status`, `answer`, `rcode`, `stage`, `tlsError` and others).

### How the module plugs in

`module.ts` exports `defineModule({ commands, setup, facts })`. Engine modules are discovered automatically by `src/core/registry.ts` (before block modules); the contracts are in [`web/CONTRACTS.md`](../../../CONTRACTS.md) and the types in `src/core/types.ts`. Its `ip`, `ss`, `curl`, `ping` and `nginx` replace the terminal engine's fallback versions. The design source is [`design/03-networks.md`](../../../../design/03-networks.md) §8.

## Using it on its own

Run the course locally from `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

The simulator has its own page in the site's Sandbox section: [https://damn.academy/#/sandbox/sim-net](https://damn.academy/#/sandbox/sim-net). The lessons of the networks block use it too.

From code, register the module next to the terminal's commands and create a machine with an `ext.net` setup, as `tests/networks-explore.test.ts` does:

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';
import netMod from './src/engine/sim-net/module';

const reg = createTerminalRegistry();
for (const c of [...ALL_COMMANDS, ...(netMod.commands ?? [])]) reg.commands.add(c);
reg.facts.push(...(netMod.facts ?? []));
reg.setup.push(...(netMod.setup ?? []));

const m = await createSimMachine({ user: 'root', hostname: 'laptop', ext: { net: { preset: 'home' } } }, { registry: reg });
console.log(stripAnsi((await m.exec('ip route')).out));
const facts = await m.facts();   // facts.net.routes, facts.net.listen …
```

The model can be used without a machine as well: `buildPreset(name, opts)` from `presets.ts` returns a `World`, and `icmpEcho`, `tcpConnect` and `cloneWorld` from `world.ts`, `recurse` and `stubResolve` from `dns.ts`, `parseNginx`, `serveHttp` and `checkCert` from `http.ts`, `runProbe` from `probe.ts` and the functions of `ip.ts` work on it directly.

## Tests

All of these run with `npm test`; none of them is gated by an environment variable.

- `tests/networks-explore.test.ts`: IPv4 arithmetic, packets through routers, TCP, NAT and conntrack, DNS, the nginx model, TLS certificate checks, commands, probes and snapshots, pcap-style filters and the explainers that compute from the model.
- `tests/networks-debug.test.ts`: netlab inside the full build; the network commands are found on the `PATH` of every lab machine and they are this engine's commands.
- `tests/simulator-depth.test.ts`: the command behaviour listed above (`nc` ranges, `sysctl` and `/proc` in sync, rule counters, remote SSH, self-signed TLS, DHCP leases, nginx reload).
- `tests/networks-exam.test.ts`: the `office` topology and the networks block exam.
- `tests/networks-persona-round2.test.ts`, `tests/networks-lintdump.test.ts`: fixes after learner walk-throughs, and every networks lab task is solvable by its reference solution.
- `tests/marketing-v2-trainers.test.ts`: the DNS lab of the marketing track uses `dig` from this engine.

## Contributing

The code lives in `web/src/engine/sim-net/`. Before sending a change, run from `web/`:

```sh
npm run typecheck
npm test
npm run lint:explainers
```

Output and error messages should follow the Debian 13 tools named in the file headers, because reading those messages is the skill the lessons teach. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the workflow.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
